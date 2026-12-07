#!/usr/bin/env python3
"""Sluice: the polite web scraper script from the Midas Toolkit.

Standard library only, so it runs anywhere Python 3.8 or newer does.
It reads only the pages you point it at, writes only inside its output
folder (scrapes/ by default), and sends nothing anywhere else.

Commands:
  check [URL]              Check Python, the output folder and, with a URL,
                           whether this machine can reach that site.
  look URL                 Check robots.txt, fetch one page, and describe it:
                           tables, embedded data, repeated blocks, next links,
                           and signs of JavaScript, logins or CAPTCHAs.
  run SPEC.json            Scrape using a small spec (see SKILL.md), follow
                           next links, then check and save the rows.
  save ROWS.json           Check and save rows you already have (from a
                           browser tool or a web fetch tool) as CSV and JSON.

Every request: checks robots.txt, sends an honest user agent, waits between
requests to the same site, backs off when the site says slow down, and stops
at login walls, CAPTCHAs and access errors. It never tries to get around them.
"""

import argparse
import csv
import gzip
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

VERSION = "1.0"
BOT_NAME = "Sluice"
HOME = "https://github.com/tylerseminetta/midas-toolkit"
SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SETTINGS_PATH = os.path.join(SKILL_DIR, "settings.json")

DEFAULTS = {
    "contact": "",          # optional email or site added to the user agent
    "delay_seconds": 2,     # wait between requests to the same site
    "max_pages": 10,        # pages per run unless the spec says otherwise
    "formats": ["csv", "json"],
    "out_dir": "scrapes",   # everything the script writes goes in here
}

# Signs that the page is a bot check, not content. These look for the widget
# or challenge page itself, not the word "captcha" in some config.
CAPTCHA_SIGNS = re.compile(
    r"""class=["'][^"']*\b(?:g-recaptcha|h-captcha|cf-turnstile)\b"""
    r"""|<iframe[^>]+src=["'][^"']*(?:recaptcha|hcaptcha|challenges\.cloudflare)"""
    r"""|<title>\s*(?:just a moment|attention required|are you a robot|access denied)"""
    r"""|cf_chl_opt|captcha-delivery|px-captcha|verify you are human""",
    re.I)


class Stop(Exception):
    """A reason to stop politely. The message is shown to the user."""


# ---------------------------------------------------------------- settings

def load_settings():
    settings = dict(DEFAULTS)
    if os.path.exists(SETTINGS_PATH):
        try:
            with open(SETTINGS_PATH, encoding="utf-8") as f:
                settings.update(json.load(f))
        except (OSError, ValueError) as e:
            print(f"note: could not read settings.json ({e}), using defaults", file=sys.stderr)
    return settings


def user_agent(settings):
    extra = f"; contact: {settings['contact']}" if settings.get("contact") else ""
    return f"{BOT_NAME}/{VERSION} (+{HOME}{extra})"


# ---------------------------------------------------------------- fetching

class Fetcher:
    def __init__(self, settings, cache_dir="", own_site=False):
        self.settings = settings
        self.ua = user_agent(settings)
        self.cache_dir = cache_dir
        self.own_site = own_site
        self.last_hit = {}
        self.robots = {}
        self.crawl_delay = {}
        self.requests = 0
        self.cache_hits = 0

    def _wait(self, host):
        delay = max(float(self.settings["delay_seconds"]), self.crawl_delay.get(host) or 0)
        gap = time.time() - self.last_hit.get(host, 0)
        if gap < delay:
            time.sleep(delay - gap)
        self.last_hit[host] = time.time()

    def _raw_get(self, url):
        """One GET with backoff on 429 and 503. Returns (status, headers, bytes, final_url)."""
        host = urlparse(url).netloc
        for attempt in range(4):
            self._wait(host)
            req = urllib.request.Request(url, headers={
                "User-Agent": self.ua,
                "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
                "Accept-Encoding": "gzip",
            })
            self.requests += 1
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    body = resp.read()
                    if resp.headers.get("Content-Encoding") == "gzip":
                        body = gzip.decompress(body)
                    return resp.status, resp.headers, body, resp.geturl()
            except urllib.error.HTTPError as e:
                if e.code in (429, 503) and attempt < 3:
                    wait = _retry_after(e.headers.get("Retry-After"), default=5 * 2 ** attempt)
                    print(f"site asked us to slow down ({e.code}), waiting {wait}s", file=sys.stderr)
                    time.sleep(wait)
                    continue
                return e.code, e.headers, e.read() or b"", url
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                if attempt == 0:
                    print(f"network hiccup reaching {host}, trying once more in 5s", file=sys.stderr)
                    time.sleep(5)
                    continue
                raise Stop(
                    f"Could not reach {host} ({getattr(e, 'reason', e)}). If this runs in a sandbox "
                    "without web access (Claude.ai, ChatGPT and Codex can be), read the pages with "
                    "your own web tool instead and save the rows with the save command. SKILL.md "
                    "has the steps under \"When the script can't reach the web\".")
        raise Stop(f"{host} kept asking us to slow down. Stopping. Try again later with a longer delay.")

    def allowed(self, url):
        """Check robots.txt for this URL. Returns (ok, note)."""
        parts = urlparse(url)
        host = parts.netloc
        if host not in self.robots:
            robots_url = f"{parts.scheme}://{host}/robots.txt"
            status, _, body, _ = self._raw_get(robots_url)
            rp = urllib.robotparser.RobotFileParser()
            if status in (401, 403):
                rp.disallow_all = True
                note = f"robots.txt returned {status}, which means no bots"
            elif status >= 400 and status < 500:
                rp.allow_all = True
                note = "no robots.txt, so everything is allowed"
            elif status >= 500:
                rp.disallow_all = True
                note = f"robots.txt gave a server error ({status}), treating the site as off limits for now"
            else:
                rp.parse(body.decode("utf-8", "replace").splitlines())
                note = "robots.txt found and read"
                delay = rp.crawl_delay(BOT_NAME)
                if delay:
                    self.crawl_delay[host] = float(delay)
                    note += f", it asks for {delay}s between requests"
            self.robots[host] = (rp, note)
        rp, note = self.robots[host]
        if self.own_site:
            return True, note + " (skipped because you said you run this site)"
        return rp.can_fetch(BOT_NAME, url), note

    def get(self, url):
        """Polite GET for a page. Returns (final_url, html_text). Raises Stop."""
        ok, note = self.allowed(url)
        if not ok:
            raise Stop(f"robots.txt on {urlparse(url).netloc} does not allow bots on {url}. "
                       "Stopping. Look for an official download or API instead.")
        cached = self._cache_read(url)
        if cached is not None:
            self.cache_hits += 1
            return url, cached
        status, headers, body, final = self._raw_get(url)
        if final != url:
            if _site(final) != _site(url):
                raise Stop(f"{url} sent us to another site ({urlparse(final).netloc}). Stopping, "
                           "check that site's rules first if you want it.")
            ok, _ = self.allowed(final)
            if not ok:
                raise Stop(f"{url} redirected to {final}, which robots.txt does not allow. Stopping.")
        if status in (401, 403):
            raise Stop(f"{url} returned {status}: the site is refusing access. "
                       "This skill does not get around that.")
        if status == 404:
            raise Stop(f"{url} was not found (404).")
        if status >= 400:
            raise Stop(f"{url} returned an error ({status}).")
        text = _decode(body, headers)
        if CAPTCHA_SIGNS.search(text):
            raise Stop(f"{url} is showing a CAPTCHA or bot check. Stopping here, "
                       "this skill never tries to get past those.")
        self._cache_write(url, text)
        return final, text

    def _cache_path(self, url):
        return os.path.join(self.cache_dir, hashlib.sha256(url.encode()).hexdigest()[:24] + ".html")

    def _cache_read(self, url):
        path = self._cache_path(url)
        if self.cache_dir and os.path.exists(path) and time.time() - os.path.getmtime(path) < 86400:
            with open(path, encoding="utf-8") as f:
                return f.read()
        return None

    def _cache_write(self, url, text):
        if not self.cache_dir:
            return
        os.makedirs(self.cache_dir, exist_ok=True)
        with open(self._cache_path(url), "w", encoding="utf-8") as f:
            f.write(text)


def _site(url):
    host = urlparse(url).netloc.lower()
    return host[4:] if host.startswith("www.") else host


def _retry_after(value, default):
    try:
        return min(int(value), 120)
    except (TypeError, ValueError):
        return default


def _decode(body, headers):
    charset = None
    ctype = headers.get("Content-Type", "") if headers else ""
    m = re.search(r"charset=([\w-]+)", ctype)
    if m:
        charset = m.group(1)
    else:
        m = re.search(rb'<meta[^>]+charset=["\']?([\w-]+)', body[:4000], re.I)
        if m:
            charset = m.group(1).decode()
    try:
        return body.decode(charset or "utf-8", "replace")
    except LookupError:
        return body.decode("utf-8", "replace")


# ---------------------------------------------------------------- tiny DOM

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
        "param", "source", "track", "wbr"}


class Node:
    __slots__ = ("tag", "attrs", "children", "parent")

    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.children, self.parent = tag, attrs, [], parent

    def text(self, skip=("script", "style", "noscript")):
        out = []
        self._text(out, skip)
        joined = re.sub(r"[\u200b-\u200f\u2060\ufeff\u00ad]", "", "".join(out))
        return re.sub(r"\s+", " ", joined).strip()

    @property
    def hidden(self):
        style = self.attrs.get("style", "").replace(" ", "").lower()
        return "display:none" in style or "hidden" in self.attrs or self.attrs.get("aria-hidden") == "true"

    # These use a loop and a stack rather than recursion, so broken pages with
    # thousands of unclosed tags can't hit Python's recursion limit.
    def _text(self, out, skip):
        stack = list(reversed(self.children))
        while stack:
            c = stack.pop()
            if isinstance(c, str):
                out.append(c)
            elif c.tag not in skip and not c.hidden and not (c.tag == "sup" and "reference" in c.classes):
                if c.tag in ("br", "p", "div", "li", "td", "th", "tr"):
                    out.append(" ")
                stack.extend(reversed(c.children))

    def raw_text(self):
        out, stack = [], list(reversed(self.children))
        while stack:
            c = stack.pop()
            if isinstance(c, str):
                out.append(c)
            else:
                stack.extend(reversed(c.children))
        return "".join(out)

    def walk(self):
        stack = [c for c in reversed(self.children) if isinstance(c, Node)]
        while stack:
            n = stack.pop()
            yield n
            stack.extend(c for c in reversed(n.children) if isinstance(c, Node))

    @property
    def classes(self):
        return self.attrs.get("class", "").split()


class TreeBuilder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", {}, None)
        self.cur = self.root

    # Tags HTML lets you leave open: a new one closes the old one.
    CLOSES = {"p": {"p"}, "li": {"li"}, "dt": {"dt", "dd"}, "dd": {"dt", "dd"},
              "tr": {"tr", "td", "th"}, "td": {"td", "th"}, "th": {"td", "th"},
              "option": {"option"}}
    BLOCKS = {"div", "ul", "ol", "table", "section", "article", "h1", "h2", "h3",
              "h4", "h5", "h6", "form", "header", "footer", "nav", "blockquote", "pre"}
    STOP_AT = {"ul", "ol", "table", "tbody", "thead", "dl", "select", "#root"}

    def _implied_close(self, tag):
        if (tag in self.BLOCKS or tag == "p") and self.cur.tag == "p":
            self.cur = self.cur.parent
        closes = self.CLOSES.get(tag)
        if not closes:
            return
        n, target = self.cur, None
        while n is not None and n.tag not in self.STOP_AT:
            if n.tag in closes:
                target = n
                if tag != "tr" or n.tag == "tr":
                    break
            elif not (tag == "tr" and n.tag in ("td", "th")):
                break
            n = n.parent
        if target is not None:
            self.cur = target.parent

    def handle_starttag(self, tag, attrs):
        self._implied_close(tag)
        node = Node(tag, {k: (v or "") for k, v in attrs}, self.cur)
        self.cur.children.append(node)
        if tag not in VOID:
            self.cur = node

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, {k: (v or "") for k, v in attrs}, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.children.append(data)


def parse_html(text):
    b = TreeBuilder()
    b.feed(text)
    b.close()
    return b.root


# ---------------------------------------------------------------- selectors
# A small CSS subset: tag, .class, #id, [attr], [attr=value], descendant
# (space) and child (>). Enough for nearly every listing page.

_COMPOUND = re.compile(r"^([a-zA-Z][\w-]*|\*)?((?:[.#][\w-]+|\[[^\]]+\])*)$")
_PART = re.compile(r"([.#])([\w-]+)|\[([\w-]+)(?:([*^$~]?=)[\"']?([^\"'\]]*)[\"']?)?\]")


def _parse_selector(sel):
    tokens = re.findall(r">|[^\s>]+", sel.strip())
    steps, comb = [], " "
    for t in tokens:
        if t == ">":
            comb = ">"
            continue
        m = _COMPOUND.match(t)
        if not m:
            raise ValueError(f"selector part not supported: {t!r}")
        tag = m.group(1) if m.group(1) and m.group(1) != "*" else None
        tests = []
        for p in _PART.finditer(m.group(2) or ""):
            if p.group(1) == ".":
                tests.append(("class", p.group(2)))
            elif p.group(1) == "#":
                tests.append(("id", p.group(2)))
            else:
                tests.append(("attr", p.group(3), p.group(4), p.group(5)))
        steps.append((comb, tag, tests))
        comb = " "
    return steps


def _matches(node, tag, tests):
    if tag and node.tag != tag.lower():
        return False
    for t in tests:
        if t[0] == "class" and t[1] not in node.classes:
            return False
        if t[0] == "id" and node.attrs.get("id") != t[1]:
            return False
        if t[0] == "attr":
            _, name, op, val = t
            if name not in node.attrs:
                return False
            have = node.attrs[name]
            if op == "=" and have != val:
                return False
            if op == "*=" and val not in have:
                return False
            if op == "^=" and not have.startswith(val):
                return False
            if op == "$=" and not have.endswith(val):
                return False
            if op == "~=" and val not in have.split():
                return False
    return True


def _match_steps(node, steps, i, memo):
    # memo remembers (node, step) answers, so long selectors on deep pages stay
    # fast instead of trying every combination of ancestors.
    key = (id(node), i)
    if key in memo:
        return memo[key]
    comb, tag, tests = steps[i]
    if not _matches(node, tag, tests):
        result = False
    elif i == 0:
        result = True
    elif comb == ">":
        p = node.parent
        result = p is not None and p.tag != "#root" and _match_steps(p, steps, i - 1, memo)
    else:
        result, p = False, node.parent
        while p is not None and p.tag != "#root":
            if _match_steps(p, steps, i - 1, memo):
                result = True
                break
            p = p.parent
    memo[key] = result
    return result


def select(root, sel):
    steps = _parse_selector(sel)
    memo = {}
    return [n for n in root.walk() if _match_steps(n, steps, len(steps) - 1, memo)]


# ---------------------------------------------------------------- fields

def _number(v):
    m = re.search(r"-?\d[\d,]*(?:\.\d+)?", v)
    return m.group(0).replace(",", "") if m else ""


TRANSFORMS = {
    "number": _number,
    "last": lambda v: v.split()[-1] if v.split() else "",
    "first": lambda v: v.split()[0] if v.split() else "",
    "lower": str.lower,
    "strip": str.strip,
}


def _split_field(spec):
    """'h3 a@title|strip' -> ('h3 a', 'title', ['strip'], all_matches)."""
    parts = spec.split("|")
    base, transforms = parts[0].strip(), [p.strip() for p in parts[1:]]
    many = base.endswith("[]")
    if many:
        base = base[:-2].strip()
    attr = "text"
    if "@" in base:
        base, attr = base.rsplit("@", 1)
    return base.strip(), attr.strip(), transforms, many


def _value(node, attr, page_url):
    if attr == "text":
        return node.text()
    v = node.attrs.get(attr, "")
    if attr in ("href", "src") and v:
        v = urljoin(page_url, v)
    return v.strip()


def _apply(v, transforms):
    for t in transforms:
        if t not in TRANSFORMS:
            raise ValueError(f"unknown transform {t!r}, use one of {', '.join(TRANSFORMS)}")
        v = TRANSFORMS[t](v)
    return v


def extract_items(root, spec, page_url):
    rows = []
    for item in select(root, spec["items"]):
        row = {}
        for name, fspec in spec["fields"].items():
            sel, attr, transforms, many = _split_field(fspec)
            nodes = select(item, sel) if sel else [item]
            if not many:
                nodes = nodes[:1]
            vals = [_apply(_value(n, attr, page_url), transforms) for n in nodes]
            row[name] = "; ".join(v for v in vals if v)
        rows.append(row)
    return rows


def extract_table(root, spec, page_url=""):
    """Rows of an HTML table as dicts keyed by header.

    In fields, the value is a header name, optionally with ' :: selector@attr'
    to read something inside the cell and '|transform' steps, like
    "Location :: a" or "Price|number".
    """
    tables = select(root, spec["table"])
    idx = int(spec.get("index", 0))
    if idx >= len(tables):
        return []
    headers, rows = None, []
    for tr in (n for n in tables[idx].walk() if n.tag == "tr"):
        cells = [c for c in tr.children if isinstance(c, Node) and c.tag in ("td", "th")]
        if not cells:
            continue
        if headers is None:
            headers = _unique_headers([c.text() for c in cells])
            continue
        if all(c.tag == "th" for c in cells) and not rows:
            continue
        rows.append({h: (cells[i] if i < len(cells) else None) for i, h in enumerate(headers)})
    out = []
    for r in rows:
        if spec.get("fields"):
            row = {}
            for name, fspec in spec["fields"].items():
                head, _, inner = fspec.partition("::")
                head, *transforms = [x.strip() for x in head.split("|")]
                cell = r.get(head)
                if cell is None:
                    row[name] = ""
                    continue
                if inner.strip():
                    sel, attr, more, many = _split_field(inner)
                    nodes = select(cell, sel) if sel else [cell]
                    nodes = nodes if many else nodes[:1]
                    val = "; ".join(_apply(_value(n, attr, page_url), more) for n in nodes)
                else:
                    val = cell.text()
                row[name] = _apply(val, transforms)
        else:
            row = {h: (c.text() if c is not None else "") for h, c in r.items()}
        out.append(row)
    return out


def _unique_headers(texts):
    seen, out = {}, []
    for t in texts:
        t = re.sub(r"\[\w+\]", "", t).strip() or "column"
        n = seen.get(t, 0)
        seen[t] = n + 1
        out.append(t if n == 0 else f"{t}_{n + 1}")
    return out


# ---------------------------------------------------------------- embedded data

def find_embedded(root, html):
    """Return {name: parsed_json} for data the page ships inside itself."""
    found = {}
    for n in root.walk():
        if n.tag != "script":
            continue
        typ = n.attrs.get("type", "").lower()
        body = n.raw_text().strip()
        if not body:
            continue
        if typ == "application/ld+json":
            try:
                found[f"jsonld{len([k for k in found if k.startswith('jsonld')])}"] = json.loads(body)
            except ValueError:
                pass
        elif typ == "application/json":
            try:
                found[n.attrs.get("id") or f"json{len(found)}"] = json.loads(body)
            except ValueError:
                pass
        elif typ in ("", "text/javascript", "module"):
            for m in re.finditer(r"(?:var|let|const|window\.)\s*([A-Za-z_$][\w$]*)\s*=\s*([\[{])", body):
                blob = _balanced(body, m.start(2))
                if blob:
                    try:
                        found[m.group(1)] = json.loads(blob)
                    except ValueError:
                        pass
    return found


def _balanced(s, start):
    pairs = {"[": "]", "{": "}"}
    stack, i, in_str, esc = [], start, None, False
    while i < len(s):
        ch = s[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == in_str:
                in_str = None
        elif ch in "\"'":
            in_str = ch
        elif ch in pairs:
            stack.append(pairs[ch])
        elif ch in "]}":
            if not stack or stack.pop() != ch:
                return None
            if not stack:
                return s[start:i + 1]
        i += 1
    return None


def _dig(obj, path):
    for key in [p for p in path.split(".") if p]:
        if isinstance(obj, dict):
            obj = obj.get(key)
        elif isinstance(obj, list) and key.isdigit():
            obj = obj[int(key)] if int(key) < len(obj) else None
        else:
            return None
    return obj


def _flat(v):
    if v is None:
        return ""
    if isinstance(v, list):
        return "; ".join(_flat(x) for x in v if x is not None)
    if isinstance(v, dict):
        return json.dumps(v, ensure_ascii=False)
    return str(v)


def extract_embedded(root, html, spec, page_url):
    data = find_embedded(root, html).get(spec["embedded"])
    if data is None:
        return []
    items = _dig(data, spec.get("path", "")) if spec.get("path") else data
    if isinstance(items, dict):
        items = [items]
    rows = []
    for it in items or []:
        if spec.get("fields"):
            row = {}
            for name, path in spec["fields"].items():
                path, transforms = path.split("|")[0].strip(), [t.strip() for t in path.split("|")[1:]]
                row[name] = _apply(_flat(_dig(it, path)), transforms)
        else:
            row = {k: _flat(v) for k, v in it.items()} if isinstance(it, dict) else {"value": _flat(it)}
        rows.append(row)
    return rows


# ---------------------------------------------------------------- checks and saving

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?<![\w/])(?:\+\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,4}"
                   r"|\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})(?![\w/])")


def _looks_personal(v):
    v = str(v)
    if v.startswith("mailto:") or v.startswith("tel:"):
        return True
    if v.startswith(("http://", "https://")):
        return False
    return bool(EMAIL.search(v) or PHONE.search(v))


def check_rows(rows):
    """Remove exact duplicates and report problems. Returns (rows, notes)."""
    notes, seen, clean = [], set(), []
    for r in rows:
        key = json.dumps({k: v for k, v in r.items() if k != "source_url"}, sort_keys=True)
        if key in seen:
            continue
        seen.add(key)
        clean.append(r)
    if len(clean) < len(rows):
        notes.append(f"removed {len(rows) - len(clean)} duplicate rows")
    if not clean:
        notes.append("no rows found. The selectors may be wrong, or the page builds its content with JavaScript")
        return clean, notes
    cols = _columns(clean)
    for c in cols:
        empty = sum(1 for r in clean if not str(r.get(c, "")).strip())
        if empty == len(clean):
            notes.append(f"column '{c}' is empty in every row, check its selector")
        elif empty > len(clean) / 2:
            notes.append(f"column '{c}' is empty in {empty} of {len(clean)} rows")
    personal = [c for c in cols if c != "source_url"
                and any(_looks_personal(r.get(c, "")) for r in clean[:500])]
    if personal:
        notes.append("columns " + ", ".join(personal) + " look like emails or phone numbers. Keep only "
                     "business contact details a business published itself, never private people")
    return clean, notes


def _columns(rows):
    cols = []
    for r in rows:
        for k in r:
            if k not in cols:
                cols.append(k)
    if "source_url" in cols:
        cols.remove("source_url")
        cols.append("source_url")
    return cols


def _csv_safe(v):
    """Stop spreadsheet apps from running a cell as a formula.

    Plain numbers and phone numbers like -5 or +1 (555) 123-4567 are left alone.
    """
    s = "" if v is None else str(v)
    if not s:
        return s
    if s[0] in "=@\t\r":
        return "'" + s
    if s[0] in "+-" and not re.fullmatch(r"[+-][\d\s().,/-]*", s):
        return "'" + s
    return s


def save(rows, out, meta, settings):
    rows, notes = check_rows(rows)
    base = out
    if not os.path.dirname(base):
        base = os.path.join(settings["out_dir"], base)
    base = re.sub(r"\.(csv|json)$", "", base)
    os.makedirs(os.path.dirname(base) or ".", exist_ok=True)
    written = []
    if "csv" in settings["formats"]:
        cols = _columns(rows)
        with open(base + ".csv", "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(cols)
            for r in rows:
                w.writerow([_csv_safe(r.get(c, "")) for c in cols])
        written.append(base + ".csv")
    meta = dict(meta, rows=len(rows), checks=notes,
                scraped_at=datetime.now(timezone.utc).replace(microsecond=0).isoformat())
    if "json" in settings["formats"]:
        with open(base + ".json", "w", encoding="utf-8") as f:
            json.dump({"about": meta, "rows": rows}, f, ensure_ascii=False, indent=2)
        written.append(base + ".json")
    return rows, notes, written


# ---------------------------------------------------------------- commands

def cmd_check(args, settings):
    """Say plainly what's ready and what's missing. Sends nothing unless given a URL."""
    good, web_ok = True, None
    print(f"python: {sys.version.split()[0]} (needs 3.8 or newer) ok")
    out = os.path.abspath(settings["out_dir"])
    existing = out
    while not os.path.isdir(existing):
        existing = os.path.dirname(existing)
    try:
        probe = os.path.join(existing, ".sluice_write_test")
        with open(probe, "w") as fh:
            fh.write("ok")
        os.remove(probe)
        made = "" if os.path.isdir(out) else ", it will be made on the first save"
        print(f"output folder: {out} ok{made}")
    except OSError as e:
        good = False
        print(f"output folder: can't write to {out} ({e}). Run from a folder you can write to, "
              "or set out_dir in settings.json")
    where = SETTINGS_PATH if os.path.exists(SETTINGS_PATH) else "none yet, using defaults"
    print(f"settings: {where}")
    print(f"user agent: {user_agent(settings)}")
    if args.url:
        f = Fetcher(settings, cache_dir="")
        parts = urlparse(args.url)
        try:
            status, _, _, _ = f._raw_get(f"{parts.scheme}://{parts.netloc}/robots.txt")
            web_ok = True
            print(f"web access: reached {parts.netloc} ok (robots.txt answered {status})")
        except Stop as e:
            web_ok = False
            print(f"web access: no. {e}")
    else:
        print("web access: not tested. Add a URL to test it (only that site's robots.txt is requested)")
    if not good:
        print("not ready, see above")
        return 1
    if web_ok is False:
        print("ready to save rows, but this machine can't fetch pages. Use the fallback in SKILL.md")
        return 3
    print("ready")
    return 0


def cmd_look(args, settings):
    f = Fetcher(settings, cache_dir=args.cache, own_site=args.own_site)
    ok, note = f.allowed(args.url)
    print(f"robots.txt: {note}")
    print(f"allowed for bots: {'yes' if ok else 'NO, stop here'}")
    if not ok:
        return 2
    url, html = f.get(args.url)
    root = parse_html(html)
    title = next((n.text() for n in root.walk() if n.tag == "title"), "")
    body = next((n for n in root.walk() if n.tag == "body"), root)
    words = len(body.text().split())
    scripts = sum(1 for n in root.walk() if n.tag == "script")
    print(f"title: {title}")
    print(f"visible words: {words}, scripts: {scripts}")
    if words < 80 and scripts > 0:
        print("hint: very little text and lots of scripts, so the content is probably built with "
              "JavaScript. Check the embedded data below first, then a browser tool.")
    if any(n.tag == "input" and n.attrs.get("type") == "password" for n in root.walk()):
        print("note: this page has a login form. Only scrape what shows without logging in.")

    tables = [t for t in root.walk() if t.tag == "table"]
    if tables:
        print(f"\ntables: {len(tables)}")
        for i, t in enumerate(tables[:8]):
            first = next((tr for tr in t.walk() if tr.tag == "tr"), None)
            heads = [c.text()[:25] for c in (first.children if first else []) if isinstance(c, Node)]
            rows = sum(1 for tr in t.walk() if tr.tag == "tr")
            cls = ".".join(t.classes)
            print(f"  [{i}] table{('.' + cls) if cls else ''}: {rows} rows, columns: {heads[:8]}")

    emb = find_embedded(root, html)
    if emb:
        print("\nembedded data:")
        for k, v in emb.items():
            kind = f"list of {len(v)}" if isinstance(v, list) else "object with keys " + ", ".join(list(v)[:8]) if isinstance(v, dict) else type(v).__name__
            print(f"  {k}: {kind}")

    counts, first = {}, {}
    for n in body.walk():
        if n.classes and n.tag not in ("a", "span", "i", "b", "img", "svg", "path", "use", "option",
                                       "meta", "link", "small", "strong", "em"):
            key = f"{n.tag}.{'.'.join(n.classes[:2])}"
            counts[key] = counts.get(key, 0) + 1
            first.setdefault(key, n)
    # Most items first, and among equals the block holding the most inside it,
    # which is usually the whole item rather than one field of it.
    repeated = sorted(((c, sum(1 for _ in first[k].walk()), k) for k, c in counts.items() if c >= 3),
                      reverse=True)[:10]
    if repeated:
        print("\nrepeated blocks (likely items):")
        for c, size, k in repeated:
            print(f"  {k} x{c}")
        best = max(repeated, key=lambda r: (r[0] >= 3, r[1] if r[1] < 400 else 0))
        print(f"\ninside the first {best[2]} (field ideas):")
        for line in _field_hints(first[best[2]], url):
            print(f"  {line}")

    nexts = []
    for a in root.walk():
        if a.tag != "a" or not a.attrs.get("href"):
            continue
        label = a.text().lower()
        rel = a.attrs.get("rel", "").lower()
        parent_cls = " ".join(a.parent.classes) if a.parent else ""
        if rel == "next" or label in ("next", "next ›", "next »", "next →", "›", "»") or "next" in parent_cls \
                or label.startswith("next"):
            nexts.append(urljoin(url, a.attrs["href"]))
    if nexts:
        print("\nnext page links:")
        for n in list(dict.fromkeys(nexts))[:3]:
            print(f"  {n}")
    if f.cache_dir:
        print(f"\npage source saved at: {f._cache_path(url)}")
    print(f"user agent: {f.ua}")
    return 0


def _field_hints(item, page_url, limit=14):
    """Short lines like 'span.text: "The world as..."' for building a spec."""
    def short(n):
        return n.tag + "".join("." + c for c in n.classes[:2])

    out, seen = [], set()
    for n in item.walk():
        if n.tag in ("script", "style", "svg", "path"):
            continue
        sel = short(n)
        if n.parent is not None and n.parent is not item:
            sel = f"{short(n.parent)} {sel}"
        attrs = [a for a in ("href", "src", "title", "content", "datetime") if n.attrs.get(a)]
        direct = re.sub(r"\s+", " ", "".join(c for c in n.children if isinstance(c, str))).strip()
        leaf = not any(isinstance(c, Node) for c in n.children)
        if not direct and not attrs and not (leaf and n.classes):
            continue
        if sel in seen:
            continue
        seen.add(sel)
        bits = []
        if direct:
            bits.append(json.dumps(direct[:50] + ("..." if len(direct) > 50 else ""), ensure_ascii=False))
        for a in attrs[:2]:
            bits.append(f"@{a}={_value(n, a, page_url)[:60]}")
        if not bits:
            bits.append(f"@class={n.attrs.get('class', '')}")
        out.append(f"{sel}: " + "  ".join(bits))
        if len(out) >= limit:
            break
    return out


def cmd_run(args, settings):
    with open(args.spec, encoding="utf-8") as fh:
        spec = json.load(fh)
    modes = [m for m in ("items", "table", "embedded") if m in spec]
    if len(modes) != 1:
        raise SystemExit("spec needs exactly one of: items, table, embedded")
    if "items" in spec and not spec.get("fields"):
        raise SystemExit("items mode needs fields")
    max_pages = int(spec.get("max_pages", settings["max_pages"]))
    f = Fetcher(settings, cache_dir=args.cache, own_site=args.own_site)
    queue = spec["start"] if isinstance(spec["start"], list) else [spec["start"]]
    queue = list(queue)
    visited, rows, stopped = [], [], None
    while queue and len(visited) < max_pages:
        url = queue.pop(0)
        if url in visited:
            continue
        try:
            url, html = f.get(url)
        except Stop as e:
            stopped = str(e)
            break
        visited.append(url)
        root = parse_html(html)
        if "items" in spec:
            page_rows = extract_items(root, spec, url)
        elif "table" in spec:
            page_rows = extract_table(root, spec, url)
        else:
            page_rows = extract_embedded(root, html, spec, url)
        for r in page_rows:
            r["source_url"] = url
        rows.extend(page_rows)
        print(f"page {len(visited)}: {url} -> {len(page_rows)} rows", file=sys.stderr)
        if not page_rows and len(visited) == 1:
            stopped = "the first page gave no rows. Check the spec with the look command."
            break
        if spec.get("next"):
            sel, attr, _, _ = _split_field(spec["next"])
            link = select(root, sel)
            if link:
                nxt = _value(link[0], attr if attr != "text" else "href", url)
                if nxt and nxt not in visited and _site(nxt) == _site(url):
                    queue.append(nxt)
    if not rows and stopped:
        print(f"stopped: {stopped}")
        print("nothing saved, because no rows were collected before the stop")
        return 2
    hit_limit = bool(queue) and len(visited) >= max_pages
    meta = {"source": spec["start"], "pages": len(visited), "user_agent": f.ua,
            "requests": f.requests, "pages_from_cache": f.cache_hits, "stopped_early": stopped,
            "more_pages_left": hit_limit}
    rows, notes, written = save(rows, args.out or spec.get("name", "scrape"), meta, settings)
    _report(rows, notes, written, len(visited), stopped, hit_limit, max_pages)
    return 0 if rows else 1


def cmd_save(args, settings):
    with open(args.rows, encoding="utf-8") as fh:
        data = json.load(fh)
    rows = data["rows"] if isinstance(data, dict) and "rows" in data else data
    if not isinstance(rows, list):
        raise SystemExit("rows file must be a JSON list of objects, or {\"rows\": [...]}")
    rows = [{k: _flat(v) for k, v in r.items()} for r in rows]
    meta = {"source": args.source or "collected by the agent", "user_agent": user_agent(settings)}
    rows, notes, written = save(rows, args.out, meta, settings)
    _report(rows, notes, written, None, None, False, None)
    return 0 if rows else 1


def _report(rows, notes, written, pages, stopped, hit_limit, max_pages):
    print(f"rows: {len(rows)}" + (f" from {pages} pages" if pages is not None else ""))
    for p in written:
        print(f"saved: {p}")
    for n in notes:
        print(f"check: {n}")
    if stopped:
        print(f"stopped: {stopped}")
    if hit_limit:
        print(f"limit: got the {max_pages} pages you set. The site has more, raise max_pages if you want them.")
    if rows:
        print("first row: " + json.dumps(rows[0], ensure_ascii=False)[:400])


def main(argv=None):
    ap = argparse.ArgumentParser(description="Sluice, a polite web scraper.")
    ap.add_argument("--cache", help="folder for cached pages, kept 24 hours. Default: .cache inside the output "
                                    "folder. An empty string turns caching off")
    ap.add_argument("--own-site", action="store_true",
                    help="skip robots.txt. Only when the user runs this site themselves")
    ap.add_argument("--delay", type=float, help="seconds between requests to one site (never below 1)")
    ap.add_argument("--formats", help="comma list: csv,json")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("check")
    p.add_argument("url", nargs="?")
    p = sub.add_parser("look")
    p.add_argument("url")
    p = sub.add_parser("run")
    p.add_argument("spec")
    p.add_argument("--out")
    p = sub.add_parser("save")
    p.add_argument("rows")
    p.add_argument("--out", required=True)
    p.add_argument("--source", help="where the rows came from")
    args = ap.parse_args(argv)

    settings = load_settings()
    if args.delay is not None:
        settings["delay_seconds"] = args.delay
    settings["delay_seconds"] = max(1.0, float(settings["delay_seconds"]))
    if args.formats:
        settings["formats"] = [x.strip() for x in args.formats.split(",") if x.strip()]
    if args.cache is None:
        args.cache = os.path.join(settings["out_dir"], ".cache")
    try:
        return {"check": cmd_check, "look": cmd_look, "run": cmd_run, "save": cmd_save}[args.cmd](args, settings)
    except Stop as e:
        print(f"stopped: {e}")
        return 2


if __name__ == "__main__":
    if sys.version_info < (3, 8):
        sys.exit("Sluice needs Python 3.8 or newer. You have " + sys.version.split()[0] +
                 ". Get a newer one from python.org, then run this again.")
    sys.exit(main())
