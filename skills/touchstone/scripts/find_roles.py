#!/usr/bin/env python3
"""
find_roles.py: read companies' own careers sites and pull every open role with
its full description, so roles can be judged on the work, not the title.

Reads the public job feeds of Greenhouse, Lever, Ashby, Workday and
SmartRecruiters boards. Uses only the Python standard library.

Usage:
    python3 find_roles.py boards.txt --days 14 --where Denver --where CO --where Remote \
        --remote-in "United States" --remote-in US --terms fit_terms.txt --out roles.json

boards.txt has one board per line. Any of these work:
    greenhouse stripe
    Stripe | greenhouse stripe                    (a company name before a bar)
    lever palantir
    ashby openai
    smartrecruiters BoschGroup
    workday https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite
    https://jobs.lever.co/palantir                (the system is worked out from the address)
Lines starting with # are ignored.

Big Workday and SmartRecruiters boards can list thousands of roles. Use
--search to ask the board itself for matching roles first, for example
--search "supply planner" --search "demand planner". Each search is read
separately and the results are combined.

--terms takes a file with one fit term per line, or a comma separated list.
Each role gets the list of terms found in its title and description, and a
fit share (terms found / all terms). That's a starting signal for reading
the role, not a decision.

Be polite: this waits at least one second between requests to the same site
and stops reading a board that answers "too many requests".
"""

import argparse
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser

USER_AGENT = "midas-toolkit-touchstone/1.0 (job search helper; reads public job feeds)"
DELAY = 1.0
_last_hit = {}


class Stop(Exception):
    """Raised when a site asks us to slow down or refuses."""


def fetch(url, data=None, timeout=25):
    host = urllib.parse.urlparse(url).netloc
    wait = DELAY - (time.time() - _last_hit.get(host, 0))
    if wait > 0:
        time.sleep(wait)
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    body = None
    if data is not None:
        body = json.dumps(data).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=body, headers=headers, method="POST" if body else "GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            _last_hit[host] = time.time()
            return json.loads(r.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as e:
        _last_hit[host] = time.time()
        if e.code in (429, 503):
            raise Stop(f"{host} asked us to slow down (HTTP {e.code}). Stopped reading this board.")
        if e.code == 404:
            raise Stop(f"Board not found at {url} (HTTP 404). Check the board name.")
        raise Stop(f"{host} answered HTTP {e.code}.")
    except (urllib.error.URLError, TimeoutError) as e:
        raise Stop(f"Couldn't reach {host}: {getattr(e, 'reason', e)}")


class _Text(HTMLParser):
    BLOCK = {"p", "div", "br", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "tr", "section"}

    def __init__(self):
        super().__init__()
        self.out = []

    def handle_starttag(self, tag, attrs):
        if tag == "li":
            self.out.append("\n• ")
        elif tag in self.BLOCK:
            self.out.append("\n")

    def handle_endtag(self, tag):
        if tag in self.BLOCK:
            self.out.append("\n")

    def handle_data(self, data):
        self.out.append(data)


def to_text(markup):
    if not markup:
        return ""
    p = _Text()
    p.feed(html.unescape(markup))
    text = "".join(p.out)
    text = re.sub(r"[ \t ]+", " ", text)
    text = re.sub(r"\n\s*\n+", "\n\n", text)
    return text.strip()


def parse_iso(value):
    if not value:
        return None
    try:
        v = value.replace("Z", "+00:00")
        d = datetime.fromisoformat(v)
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except ValueError:
        try:
            return datetime.strptime(value[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            return None


def workday_relative(text, now):
    """'Posted Today', 'Posted Yesterday', 'Posted 3 Days Ago', 'Posted 30+ Days Ago'."""
    t = (text or "").lower()
    if "today" in t:
        return now, False
    if "yesterday" in t:
        return now - timedelta(days=1), False
    m = re.search(r"(\d+)\+?\s*day", t)
    if m:
        return now - timedelta(days=int(m.group(1))), "+" in t
    return None, False


def role(company, source, title, location, remote, posted, posted_kind, url, description, pay=None):
    return {
        "company": company, "source": source, "title": (title or "").strip(),
        "location": location or "", "remote": bool(remote),
        "posted": posted.date().isoformat() if posted else None,
        "posted_kind": posted_kind if posted else "unknown",
        "url": url, "pay": pay, "description": description or "",
    }


# ---------------------------------------------------------------- readers

def read_greenhouse(company, board, args, now):
    d = fetch(f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true")
    out = []
    for j in d.get("jobs", []):
        first = parse_iso(j.get("first_published"))
        posted, kind = (first, "first posted") if first else (parse_iso(j.get("updated_at")), "updated")
        loc = (j.get("location") or {}).get("name", "")
        offices = ", ".join(o.get("name", "") for o in j.get("offices", []) if o.get("name"))
        location = loc if not offices or offices in loc else f"{loc} ({offices})"
        r = role(company or j.get("company_name") or board, "greenhouse", j.get("title"), location,
                 "remote" in location.lower(), posted, kind, j.get("absolute_url"), to_text(j.get("content")))
        r["reported_company"] = j.get("company_name")
        out.append(r)
    return out


def read_lever(company, board, args, now):
    d = fetch(f"https://api.lever.co/v0/postings/{board}?mode=json")
    out = []
    for j in d if isinstance(d, list) else []:
        cats = j.get("categories") or {}
        locs = cats.get("allLocations") or [cats.get("location", "")]
        location = "; ".join(x for x in locs if x)
        posted = datetime.fromtimestamp(j["createdAt"] / 1000, tz=timezone.utc) if j.get("createdAt") else None
        parts = [j.get("descriptionPlain") or to_text(j.get("description"))]
        for lst in j.get("lists") or []:
            parts.append(f"{lst.get('text', '')}\n{to_text(lst.get('content'))}")
        parts.append(j.get("additionalPlain") or "")
        wt = (j.get("workplaceType") or "").lower()
        out.append(role(company or board, "lever", j.get("text"), f"{location} ({wt})" if wt else location,
                        wt == "remote" or "remote" in location.lower(), posted, "created",
                        j.get("hostedUrl"), "\n\n".join(p for p in parts if p)))
    return out


def read_ashby(company, board, args, now):
    d = fetch(f"https://api.ashbyhq.com/posting-api/job-board/{board}?includeCompensation=true")
    out = []
    for j in d.get("jobs", []):
        if j.get("isListed") is False:
            continue
        locs = [j.get("location", "")] + [s.get("location", "") for s in j.get("secondaryLocations") or []]
        location = "; ".join(x for x in locs if x)
        wt = (j.get("workplaceType") or "").lower()
        pay = ((j.get("compensation") or {}).get("compensationTierSummary")
               or (j.get("compensation") or {}).get("scrapeableCompensationSalarySummary"))
        out.append(role(company or board, "ashby", j.get("title"), f"{location} ({wt})" if wt else location,
                        (wt == "remote") if wt else bool(j.get("isRemote")), parse_iso(j.get("publishedAt")), "published",
                        j.get("jobUrl"), j.get("descriptionPlain") or to_text(j.get("descriptionHtml")), pay))
    return out


def read_smartrecruiters(company, board, args, now):
    out, offset = [], 0
    listed = []
    while True:
        q = ("&q=" + urllib.parse.quote(" ".join(args.search))) if args.search else ""
        d = fetch(f"https://api.smartrecruiters.com/v1/companies/{board}/postings?limit=100&offset={offset}{q}")
        listed += d.get("content", [])
        offset += 100
        if offset >= min(d.get("totalFound", 0), args.max_list):
            break
    for j in listed:
        posted = parse_iso(j.get("releasedDate"))
        loc = j.get("location") or {}
        location = loc.get("fullLocation") or ", ".join(x for x in (loc.get("city"), loc.get("region"), loc.get("country")) if x)
        remote = bool(loc.get("remote"))
        r = role(company or (j.get("company") or {}).get("name") or board, "smartrecruiters", j.get("name"),
                 location + (" (remote)" if remote else ""), remote, posted, "released", None, "")
        r["_detail"] = j.get("ref")
        r["reported_company"] = (j.get("company") or {}).get("name")
        out.append(r)
    return out


def smartrecruiters_detail(r):
    d = fetch(r["_detail"])
    del r["_detail"]
    sections = (d.get("jobAd") or {}).get("sections") or {}
    parts = []
    for key in ("jobDescription", "qualifications", "additionalInformation", "companyDescription"):
        s = sections.get(key) or {}
        if s.get("text"):
            parts.append(f"{s.get('title', '')}\n{to_text(s['text'])}")
    r["description"] = "\n\n".join(parts)
    r["url"] = d.get("postingUrl") or d.get("applyUrl")


def parse_workday(url):
    u = urllib.parse.urlparse(url if "://" in url else "https://" + url)
    host = u.netloc
    tenant = host.split(".")[0]
    segs = [s for s in u.path.split("/") if s]
    segs = [s for s in segs if not re.fullmatch(r"[a-z]{2}-[A-Z]{2}", s)]
    if not segs:
        raise Stop(f"Couldn't find the site name in {url}. Use the address of the careers list page.")
    return host, tenant, segs[0]


def read_workday(company, board, args, now):
    host, tenant, site = parse_workday(board)
    api = f"https://{host}/wday/cxs/{tenant}/{site}"
    out, seen = [], set()
    for query in (args.search or [""]):
        offset, total = 0, None
        while offset < args.max_list:
            try:
                d = fetch(f"{api}/jobs", data={"appliedFacets": {}, "limit": 20, "offset": offset, "searchText": query})
            except Stop as e:
                if "HTTP 422" in str(e) or "HTTP 404" in str(e):
                    raise Stop(f"{e} The Workday address looks wrong. Open the company's careers page, click into "
                               "a job, and copy the myworkdayjobs.com address up to the site name "
                               "(for example https://acme.wd5.myworkdayjobs.com/External).")
                raise
            # Workday only reports the total on the first page; later pages say 0.
            if total is None:
                total = d.get("total") or 0
            posts = d.get("jobPostings", [])
            if not posts:
                break
            too_old = 0
            for j in posts:
                path = j.get("externalPath", "")
                if path in seen:
                    continue
                seen.add(path)
                posted, plus = workday_relative(j.get("postedOn"), now)
                if args.days and posted and (now - posted).days > args.days:
                    too_old += 1
                loc = j.get("locationsText") or ""
                r = role(company or tenant, "workday", j.get("title"), loc, "remote" in loc.lower(), posted,
                         "posted (Workday rounds this)", f"https://{host}/{site}{path}", "")
                r["_detail"] = f"{api}{path}"
                # "3 Locations" hides the cities until the description is read.
                r["_place_unknown"] = bool(re.fullmatch(r"\d+ Locations?", loc.strip()))
                out.append(r)
            offset += 20
            if offset >= total or (args.days and too_old == len(posts)):
                break
    return out


def workday_detail(r):
    d = fetch(r["_detail"])
    del r["_detail"]
    info = d.get("jobPostingInfo") or {}
    r["description"] = to_text(info.get("jobDescription"))
    start = parse_iso(info.get("startDate"))
    if start:
        r["posted"], r["posted_kind"] = start.date().isoformat(), "start date"
    locs = [info.get("location", "")] + (info.get("additionalLocations") or [])
    if any(locs):
        r["location"] = "; ".join(x for x in locs if x)
        r["remote"] = r["remote"] or "remote" in r["location"].lower()
    r["url"] = info.get("externalUrl") or r["url"]
    r.pop("_place_unknown", None)


READERS = {"greenhouse": read_greenhouse, "lever": read_lever, "ashby": read_ashby,
           "smartrecruiters": read_smartrecruiters, "workday": read_workday}
DETAIL = {"smartrecruiters": smartrecruiters_detail, "workday": workday_detail}


def parse_board_line(line):
    company = None
    if "|" in line:
        company, line = [x.strip() for x in line.split("|", 1)]
    parts = line.split()
    if parts and parts[0].lower() in READERS:
        return company, parts[0].lower(), " ".join(parts[1:]).strip()
    url = line.strip()
    pats = [
        (r"greenhouse\.io/(?:embed/job_board\?for=)?([\w-]+)", "greenhouse"),
        (r"jobs\.(?:eu\.)?lever\.co/([\w-]+)", "lever"),
        (r"jobs\.ashbyhq\.com/([\w.%-]+)", "ashby"),
        (r"smartrecruiters\.com/([\w-]+)", "smartrecruiters"),
    ]
    for pat, src in pats:
        m = re.search(pat, url)
        if m:
            return company, src, m.group(1)
    if "myworkdayjobs.com" in url or "myworkdaysite.com" in url:
        return company, "workday", url
    return company, None, url


# ---------------------------------------------------------------- filters

def load_terms(value):
    if not value:
        return []
    try:
        with open(value, encoding="utf-8") as f:
            raw = f.read().splitlines()
    except OSError:
        raw = value.split(",")
    return [t.strip() for t in raw if t.strip() and not t.strip().startswith("#")]


def _word(term, text):
    return re.search(r"(?<![a-z0-9])" + re.escape(term) + r"(?![a-z0-9])", text) is not None


def place_ok(r, wheres, remote_in=()):
    """Whole word match, so 'NY' doesn't match 'Sunnyvale' or 'Germany'."""
    if not wheres or r.get("_place_unknown"):
        return True
    loc = r["location"].lower()
    for w in wheres:
        w = w.lower().strip()
        if w == "remote" and (r["remote"] or _word("remote", loc)):
            if not remote_in:
                return True
            # Keep a remote role only if it names one of these places, or names no place at all.
            bare = re.sub(r"[^a-z]", "", loc) in ("", "remote", "fullyremote", "remoteanywhere")
            if bare or any(_word(x.lower().strip(), loc) for x in remote_in):
                return True
            continue
        if w and _word(w, loc):
            return True
    return False


PAY_RE = re.compile(
    r"(?:US\$|\$|USD\s?)\s?\d{2,3}(?:,\d{3})*(?:\.\d+)?\s?[kK]?"
    r"\s*(?:-|–|—|to)\s*"
    r"(?:US\$|\$|USD\s?)?\s?\d{2,3}(?:,\d{3})*(?:\.\d+)?\s?[kK]?(?:\s?(?:USD|per year|/year|annually))?")


def find_pay(r):
    if r.get("pay") or not r["description"]:
        return
    m = PAY_RE.search(r["description"])
    if m:
        r["pay"] = m.group(0).strip()
        r["pay_source"] = "from the description"


def _norm(name):
    return re.sub(r"[^a-z0-9]", "", (name or "").lower())


SUFFIXES = {"inc", "llc", "ltd", "limited", "corp", "corporation", "co", "company", "financial", "technologies",
            "technology", "labs", "group", "holdings", "hq", "the", "plc", "gmbh", "ag", "sa", "bv"}


def _core(name):
    words = re.findall(r"[a-z0-9]+", (name or "").lower())
    return "".join(w for w in words if w not in SUFFIXES)


def identity_warning(company, roles):
    """Board names collide, so check the board looks like the company we meant."""
    if not company or not roles:
        return None
    want = _norm(company)
    reported = {r.get("reported_company") for r in roles if r.get("reported_company")}
    if reported:
        if any(_core(x) == _core(company) for x in reported):
            return None
        return f"this board says it belongs to {', '.join(sorted(reported))}, not {company}. Check it's the right board"
    described = [r for r in roles if r.get("description")]
    if not described:
        return None
    sample = " ".join(r["description"][:3000].lower() for r in described[:5])
    if company.lower() in sample or want in _norm(sample):
        return None
    return f"the first few descriptions never mention {company}. Open one and check it's the right board"


def merge_repeats(roles):
    """One role posted in several cities becomes one row with all its places."""
    merged, order = {}, []
    for r in roles:
        key = (r["company"].lower(), r["title"].lower(), _norm(r["description"][:400]))
        if key not in merged:
            r["postings"] = 1
            r["other_urls"] = []
            merged[key] = r
            order.append(key)
            continue
        m = merged[key]
        m["postings"] += 1
        places = [x.strip() for x in m["location"].split(";")]
        for x in r["location"].split(";"):
            if x.strip() and x.strip() not in places:
                places.append(x.strip())
        m["location"] = "; ".join(places)
        m["remote"] = m["remote"] or r["remote"]
        if r["url"] and r["url"] != m["url"]:
            m["other_urls"].append(r["url"])
        if r["posted"] and (not m["posted"] or r["posted"] < m["posted"]):
            m["posted"] = r["posted"]
    return [merged[k] for k in order]


def date_ok(r, days, now):
    if not days:
        return True
    if not r["posted"]:
        return True  # unknown dates are kept and flagged
    posted = datetime.fromisoformat(r["posted"]).replace(tzinfo=timezone.utc)
    return (now - posted).days <= days


def score_terms(r, terms):
    hay = f"{r['title']}\n{r['description']}".lower()
    found = [t for t in terms if re.search(r"(?<![a-z0-9])" + re.escape(t.lower()) + r"(?![a-z0-9])", hay)]
    r["matched_terms"] = found
    r["fit"] = round(len(found) / len(terms), 2) if terms else None


def main():
    ap = argparse.ArgumentParser(description="Read companies' careers sites and pull open roles with full descriptions.")
    ap.add_argument("boards", help="text file with one board per line (see the top of this script)")
    ap.add_argument("--days", type=int, default=14, help="keep roles posted in the last N days (0 keeps all). Default 14")
    ap.add_argument("--where", action="append", default=[],
                    help="keep roles whose location contains this as whole words, for example 'New York'. "
                         "Repeat it. 'remote' keeps every remote role, in any country")
    ap.add_argument("--remote-in", action="append", default=[],
                    help="with --where remote, keep only remote roles that name one of these places, "
                         "for example 'United States' and 'US'. Repeat it")
    ap.add_argument("--terms", help="fit terms: a file with one per line, or a comma separated list")
    ap.add_argument("--skip-title", action="append", default=[],
                    help="drop roles whose title contains this word, for example intern. Repeat it")
    ap.add_argument("--search", action="append", default=[],
                    help="ask Workday and SmartRecruiters boards for roles matching these words first, "
                         "for example 'supply planner'. Repeat it. Other systems always list every role")
    ap.add_argument("--min-fit", type=float, default=0.0, help="drop roles under this fit share (0 to 1)")
    ap.add_argument("--max-list", type=int, default=400, help="most roles to list per Workday or SmartRecruiters board")
    ap.add_argument("--max-detail", type=int, default=60,
                    help="most descriptions to fetch per Workday or SmartRecruiters board, after filtering")
    ap.add_argument("--max-chars", type=int, default=15000, help="trim each description to this many characters")
    ap.add_argument("--out", default="roles.json", help="where to save the results. Default roles.json")
    args = ap.parse_args()

    now = datetime.now(timezone.utc)
    terms = load_terms(args.terms)
    skips = [s.lower() for s in args.skip_title]
    with open(args.boards, encoding="utf-8") as f:
        lines = [ln.strip() for ln in f if ln.strip() and not ln.strip().startswith("#")]

    report, kept = [], []
    for line in lines:
        company, source, board = parse_board_line(line)
        entry = {"line": line, "company": company, "source": source, "board": board}
        report.append(entry)
        if not source:
            entry["error"] = "Unknown system. Read this careers page directly instead."
            print(f"skip  {line}: {entry['error']}", file=sys.stderr)
            continue
        try:
            roles = READERS[source](company, board, args, now)
        except Stop as e:
            entry["error"] = str(e)
            print(f"error {line}: {e}", file=sys.stderr)
            continue
        entry["open_roles"] = len(roles)
        all_roles = list(roles)
        said = sorted({r.get("reported_company") for r in all_roles if r.get("reported_company")})
        funnel = {"read": len(roles)}
        roles = [r for r in roles if not any(s in r["title"].lower() for s in skips)]
        roles = [r for r in roles if date_ok(r, args.days, now)]
        funnel["after_date"] = len(roles)
        roles = [r for r in roles if place_ok(r, args.where, args.remote_in)]
        funnel["after_place"] = len(roles)
        if source in DETAIL:
            for r in roles[: args.max_detail]:
                try:
                    DETAIL[source](r)
                except Stop as e:
                    entry["error"] = str(e)
                    break
            roles = [r for r in roles[: args.max_detail] if "_detail" not in r]
            roles = [r for r in roles if date_ok(r, args.days, now) and place_ok(r, args.where, args.remote_in)]
            funnel["after_reading_descriptions"] = len(roles)
        warn = identity_warning(company, all_roles)
        if warn:
            entry["warning"] = warn
        roles = merge_repeats(roles)
        funnel["after_merging_repeats"] = len(roles)
        for r in roles:
            score_terms(r, terms)
            find_pay(r)
            r["description"] = r["description"][: args.max_chars]
        if terms and args.min_fit:
            roles = [r for r in roles if (r["fit"] or 0) >= args.min_fit]
        funnel["kept"] = len(roles)
        entry["funnel"] = funnel
        kept += roles
        name = company or board
        sample = f", for example \"{all_roles[0]['title'][:50]}\"" if all_roles else ""
        print(f"read  {name} ({source}{', board says ' + ', '.join(said) if said else ''}): "
              f"{funnel['read']} open{sample}. {funnel['after_date']} recent, {funnel['after_place']} in place, "
              + (f"{funnel['after_reading_descriptions']} still in place after reading descriptions, "
                 if "after_reading_descriptions" in funnel else "")
              + f"{funnel['kept']} kept after merging repeats", file=sys.stderr)
        if entry.get("error"):
            print(f"error {name}: {entry['error']} Some descriptions weren't read; run it again later "
                  "or read the rest of this board directly.", file=sys.stderr)
        if warn:
            print(f"WARN  {name}: {warn}", file=sys.stderr)

    kept.sort(key=lambda r: (r["fit"] or 0), reverse=True)
    result = {
        "generated": now.isoformat(timespec="seconds"),
        "settings": {"days": args.days, "where": args.where, "remote_in": args.remote_in, "search": args.search, "terms": terms, "skip_title": args.skip_title},
        "boards": report,
        "roles": kept,
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

    print(f"\n{len(kept)} roles kept from {len(lines)} boards. Saved to {args.out}\n")
    for r in kept[:40]:
        fit = f"{int(r['fit'] * 100)}%" if r["fit"] is not None else "n/a"
        print(f"{fit:>5}  {r['company'][:22]:22}  {r['title'][:55]:55}  {r['location'][:30]:30}  {r['posted'] or '?'}")
    if len(kept) > 40:
        print(f"... and {len(kept) - 40} more in {args.out}")


if __name__ == "__main__":
    main()
