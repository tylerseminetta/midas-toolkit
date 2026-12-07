#!/usr/bin/env python3
"""Watchtower: the scanner and builder for a personal command center page.

Reads this computer (never changes anything outside the output file) and builds
one self contained HTML page from templates/dashboard.html.

  python3 scan.py --check                          what this computer has, in plain words
  python3 scan.py --discover                       what was found, as JSON, for the setup chat
  python3 scan.py --config ~/watchtower/watchtower.json
                                                   scan, then write index.html next to the config
  python3 scan.py --config c.json --no-scan        build only from the config (chat apps, or no git)

Other flags: --home DIR (pretend DIR is the home folder, for testing), --offline (skip
GitHub lookups), --out FILE, --force (replace an index.html this script didn't build),
--print (also print the data as JSON).

Read only rules this script keeps:
  * git runs with GIT_OPTIONAL_LOCKS=0 and only read commands (status, log, rev-list, remote).
  * Connector settings are read for their names only. Commands, arguments, env values,
    headers and tokens are never read into the page.
  * Remote URLs have any user name or token stripped before they are used.
Standard library only, Python 3.8 or newer.
"""

import sys

if sys.version_info < (3, 8):
    sys.stderr.write("Watchtower needs Python 3.8 or newer. This is Python %d.%d.\n" % sys.version_info[:2])
    sys.exit(3)

import argparse
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE.parent / "templates" / "dashboard.html"
MARKER = "<!-- Built by the watchtower skill"
AGENTS = [("claude", "Claude"), ("codex", "Codex")]

DEFAULT_ROOTS = [
    "~/Git", "~/git", "~/GitHub", "~/github", "~/Projects", "~/projects", "~/code", "~/Code",
    "~/dev", "~/Dev", "~/Developer", "~/src", "~/repos", "~/workspace", "~/Sites",
    "~/Documents/GitHub", "~/Documents/Projects", "~/Documents/Code", "~/Desktop",
]
SKIP_DIRS = {"node_modules", "Library", "Applications", "Pictures", "Music", "Movies", "venv", ".venv",
             "__pycache__", "dist", "build", "target", "vendor", "Pods", "DerivedData"}
SAFE_LINK = re.compile(r"^(https?:|mailto:|obsidian:|vscode:|slack:|notion:|zoommtg:)", re.I)
ALL_MODULES = ["needs", "focus", "projects", "launchpad", "toolbox", "usage"]

HOME = Path.home()
NOTES = []


# ---------------------------------------------------------------- helpers

def expand(p):
    p = str(p)
    if p == "~" or p.startswith("~/") or p.startswith("~\\"):
        p = str(HOME) + p[1:]
    return Path(p)


def git(repo, *args, timeout=10):
    env = dict(os.environ, GIT_OPTIONAL_LOCKS="0", GIT_TERMINAL_PROMPT="0", LC_ALL="C")
    try:
        r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True,
                           timeout=timeout, env=env, errors="replace")
    except (OSError, subprocess.TimeoutExpired):
        return None
    return r.stdout.strip() if r.returncode == 0 else None


def read_json(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def frontmatter(path):
    """Read name and description from a markdown file's frontmatter."""
    out = {}
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            first = f.readline()
            if first.strip() != "---":
                return out
            for _ in range(60):
                line = f.readline()
                if not line or line.strip() == "---":
                    break
                m = re.match(r"^(name|description):\s*(.*)$", line.rstrip("\n"))
                if m:
                    out[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    except OSError:
        pass
    if "description" in out and len(out["description"]) > 160:
        out["description"] = out["description"][:157].rstrip() + "..."
    return out


def web_url(remote):
    """Turn a git remote into a browsable https link, with any credentials removed."""
    if not remote:
        return ""
    r = remote.strip()
    m = re.match(r"^(?:ssh://)?git@([^:/]+)[:/](.+?)(?:\.git)?/?$", r)
    if m:
        return "https://%s/%s" % (m.group(1), m.group(2))
    m = re.match(r"^https?://(?:[^@/]+@)?([^/]+)/(.+?)(?:\.git)?/?$", r)
    if m:
        return "https://%s/%s" % (m.group(1), m.group(2))
    return ""


def local_today():
    return dt.datetime.now().astimezone().date()


def days_since(ts):
    return max(0.0, (time.time() - ts) / 86400.0)


# ---------------------------------------------------------------- Claude Code folders

def claude_dir():
    return HOME / ".claude"


def transcript_files(window_days):
    root = claude_dir() / "projects"
    if not root.is_dir():
        return []
    cutoff = time.time() - window_days * 86400
    files = []
    for p in root.rglob("*.jsonl"):
        try:
            st = p.stat()
        except OSError:
            continue
        if st.st_mtime >= cutoff:
            files.append((st.st_mtime, p))
    files.sort(reverse=True)
    return [p for _, p in files]


def recent_claude_cwds(window_days=30):
    """Folders the person has worked in with Claude Code lately."""
    seen = []
    for p in transcript_files(window_days)[:400]:
        try:
            with open(p, "r", encoding="utf-8", errors="replace") as f:
                for i, line in enumerate(f):
                    if i > 40:
                        break
                    if '"cwd"' not in line:
                        continue
                    try:
                        cwd = json.loads(line).get("cwd")
                    except ValueError:
                        continue
                    if cwd and cwd not in seen:
                        seen.append(cwd)
                    break
        except OSError:
            continue
    return seen


# ---------------------------------------------------------------- repos

def repo_root(path):
    """The main checkout for a folder, so worktrees count as their repo."""
    top = git(path, "rev-parse", "--show-toplevel", timeout=5)
    if not top:
        return None
    common = git(top, "rev-parse", "--path-format=absolute", "--git-common-dir", timeout=5)
    if common and common.endswith(".git"):
        main = str(Path(common).parent)
        if Path(main).is_dir():
            return main
    return top


def walk_roots(roots, depth=3):
    found = []

    def visit(d, level):
        try:
            if (d / ".git").exists():
                found.append(str(d))
                return
            if level >= depth:
                return
            for child in sorted(d.iterdir()):
                if not child.is_dir() or child.is_symlink():
                    continue
                if child.name.startswith(".") or child.name in SKIP_DIRS:
                    continue
                visit(child, level + 1)
        except (PermissionError, OSError):
            return

    for r in roots:
        p = expand(r)
        if p.is_dir():
            visit(p, 0)
    return found


def listed(entries, path):
    """True when a pin or hide entry names this project, by folder name or by path."""
    p = Path(path)
    for e in entries or []:
        e = str(e).strip()
        if not e:
            continue
        if e == p.name:
            return True
        q = expand(e)
        try:
            if q.exists() and os.path.samefile(q, p):
                return True
        except OSError:
            continue
    return False


def discover_repos(cfg):
    pcfg = cfg.get("projects") or {}
    roots = cfg.get("roots") or DEFAULT_ROOTS
    paths = []
    for p in walk_roots(roots):
        paths.append(p)
    for cwd in recent_claude_cwds():
        if Path(cwd).is_dir():
            root = repo_root(cwd)
            if root:
                paths.append(root)
    for p in pcfg.get("include") or []:
        q = expand(p)
        if q.is_dir():
            paths.append(repo_root(q) or str(q))
    out, seen = [], set()
    for p in paths:
        rp = str(Path(p).resolve())
        if "/.claude/worktrees/" in rp or "\\.claude\\worktrees\\" in rp:
            continue
        try:
            st = os.stat(rp)
        except OSError:
            continue
        # Folder names can differ only in case on Mac and Windows, so compare the folder itself.
        ident = (st.st_dev, st.st_ino)
        if ident in seen or listed(pcfg.get("hide"), rp):
            continue
        seen.add(ident)
        out.append(rp)
    return out


def gh_ready(offline):
    if offline or not shutil.which("gh"):
        return False
    try:
        r = subprocess.run(["gh", "auth", "status"], capture_output=True, text=True, timeout=8)
        return r.returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def scan_repo(path, use_gh):
    p = Path(path)
    info = {"name": p.name, "path": str(p)}
    branch = git(p, "rev-parse", "--abbrev-ref", "HEAD")
    info["branch"] = branch if branch and branch != "HEAD" else (branch or "")

    status = git(p, "status", "--porcelain", timeout=20)
    changed = [l for l in (status or "").splitlines() if l.strip()]
    info["uncommitted"] = len(changed)
    oldest = None
    for line in changed[:300]:
        rel = line[3:].split(" -> ")[-1].strip().strip('"')
        try:
            m = (p / rel).stat().st_mtime
        except OSError:
            continue
        oldest = m if oldest is None else min(oldest, m)
    info["changesAgeDays"] = round(days_since(oldest), 1) if oldest else None

    remotes = (git(p, "remote") or "").split()
    info["hasRemote"] = bool(remotes)
    remote_name = "origin" if "origin" in remotes else (remotes[0] if remotes else None)
    url = web_url(git(p, "remote", "get-url", remote_name)) if remote_name else ""
    info["url"] = url
    info["upstream"] = bool(git(p, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}", timeout=5))
    if remotes and git(p, "rev-parse", "--verify", "-q", "HEAD", timeout=5):
        n = git(p, "rev-list", "--count", "HEAD", "--not", "--remotes")
        info["unpushed"] = int(n) if n and n.isdigit() else 0
    else:
        info["unpushed"] = 0

    last = git(p, "log", "-1", "--format=%ct%x1f%s")
    if last and "\x1f" in last:
        ts, subj = last.split("\x1f", 1)
        try:
            info["lastCommit"] = {"daysAgo": round(days_since(int(ts)), 1), "subject": subj[:140]}
        except ValueError:
            pass
    wk = git(p, "rev-list", "--count", "--since=7.days", "HEAD")
    info["commits7"] = int(wk) if wk and wk.isdigit() else 0

    info["prs"] = []
    if use_gh and "github.com/" in url:
        try:
            r = subprocess.run(["gh", "pr", "list", "--author", "@me", "--state", "open", "--limit", "5",
                                "--json", "number,title,url,isDraft"], cwd=str(p), capture_output=True,
                               text=True, timeout=15)
            if r.returncode == 0:
                info["prs"] = [{"number": x["number"], "title": x["title"][:120], "url": x["url"],
                                "draft": x.get("isDraft", False)} for x in json.loads(r.stdout or "[]")]
        except (OSError, ValueError, subprocess.TimeoutExpired):
            pass
    return info


# ---------------------------------------------------------------- toolbox

def scan_toolbox(cfg, repo_paths):
    c = claude_dir()
    box = {"skills": [], "commands": [], "agents": [], "connectors": [], "plugins": [], "scheduled": []}

    seen_skills = set()
    for base, where in [(c / "skills", "Claude Code"), (HOME / ".agents" / "skills", "Codex and other agents"),
                        (HOME / ".codex" / "skills", "Codex")]:
        for d in sorted(base.glob("*/SKILL.md")):
            fm = frontmatter(d)
            name = fm.get("name") or d.parent.name
            if name in seen_skills:
                continue
            seen_skills.add(name)
            desc = fm.get("description", "")
            box["skills"].append({"name": name, "description": ("%s. %s" % (where, desc)) if desc else where})
    for d in sorted((c / "commands").glob("*.md")):
        fm = frontmatter(d)
        box["commands"].append({"name": d.stem, "description": fm.get("description", "")})
    for d in sorted((c / "agents").glob("*.md")):
        fm = frontmatter(d)
        box["agents"].append({"name": fm.get("name") or d.stem, "description": fm.get("description", "")})
    for d in sorted((c / "scheduled-tasks").glob("*/SKILL.md")):
        fm = frontmatter(d)
        box["scheduled"].append({"name": fm.get("name") or d.parent.name, "description": fm.get("description", "")})

    plugins = read_json(c / "plugins" / "installed_plugins.json") or {}
    for key in sorted((plugins.get("plugins") or {}).keys()):
        box["plugins"].append({"name": key.split("@")[0], "description": key})

    # Connectors: names only, from every place Claude keeps them.
    names = {}

    def add(name, where):
        if isinstance(name, str) and name and name not in names:
            names[name] = where

    user_cfg = read_json(HOME / ".claude.json") or {}
    for n in (user_cfg.get("mcpServers") or {}):
        add(n, "Claude Code, every project")
    for proj, pc in (user_cfg.get("projects") or {}).items():
        if isinstance(pc, dict):
            for n in (pc.get("mcpServers") or {}):
                add(n, "Claude Code, " + Path(proj).name)
    for desk in [HOME / "Library/Application Support/Claude/claude_desktop_config.json",
                 HOME / "AppData/Roaming/Claude/claude_desktop_config.json",
                 HOME / ".config/Claude/claude_desktop_config.json"]:
        for n in ((read_json(desk) or {}).get("mcpServers") or {}):
            add(n, "Claude desktop app")
    try:
        toml = (HOME / ".codex" / "config.toml").read_text(encoding="utf-8", errors="replace")
        for m in re.finditer(r'^\s*\[mcp_servers\.("?)([^"\]\.]+)\1\]', toml, re.M):
            add(m.group(2), "Codex")
    except OSError:
        pass
    for rp in repo_paths:
        for n in ((read_json(Path(rp) / ".mcp.json") or {}).get("mcpServers") or {}):
            add(n, "Project " + Path(rp).name)
    for n in cfg.get("connectors") or []:
        if isinstance(n, dict):
            add(n.get("name"), n.get("where") or "Claude")
        else:
            add(n, "Claude")
    box["connectors"] = [{"name": n, "where": w} for n, w in names.items()]
    return box


def installed_apps():
    apps = []
    places = [HOME / "Applications"] if HOME != Path.home() else [Path("/Applications"), HOME / "Applications"]
    for d in places:
        try:
            for a in sorted(d.iterdir()):
                if a.suffix == ".app":
                    apps.append(a.stem)
        except OSError:
            continue
    return apps[:200]


# ---------------------------------------------------------------- usage

_DEC = json.JSONDecoder()


def _field(line, key, last=True):
    k = b'"' + key + b'":"'
    j = line.rfind(k) if last else line.find(k)
    if j < 0:
        return None
    j += len(k)
    return line[j:line.find(b'"', j)].decode("utf-8", "replace")


def usage_record(line):
    """Pull only the fields we need from one transcript line.

    Lines can be megabytes of message text, so the quick path decodes just the usage
    object and a few plain fields. If anything looks off it falls back to a full parse.
    """
    try:
        i = line.rfind(b'"usage":{')
        u, _ = _DEC.raw_decode(line[i + 8:].decode("utf-8", "replace"))
        rec = {"usage": u, "timestamp": _field(line, b"timestamp"), "cwd": _field(line, b"cwd"),
               "sessionId": _field(line, b"sessionId"), "requestId": _field(line, b"requestId"),
               "model": _field(line, b"model", last=False), "id": _field(line, b"id", last=False)}
        if isinstance(u, dict) and "output_tokens" in u and rec["timestamp"]:
            return rec
    except (ValueError, IndexError):
        pass
    try:
        full = json.loads(line)
    except ValueError:
        return None
    msg = full.get("message") if isinstance(full.get("message"), dict) else {}
    if full.get("type") != "assistant" or not isinstance(msg.get("usage"), dict):
        return None
    return {"usage": msg["usage"], "timestamp": full.get("timestamp"), "cwd": full.get("cwd"),
            "sessionId": full.get("sessionId"), "requestId": full.get("requestId"),
            "model": msg.get("model"), "id": msg.get("id")}


def scan_usage(window_days, project_paths, budget_s=60):
    files = transcript_files(window_days)
    if not files:
        return None
    start_day = local_today() - dt.timedelta(days=window_days - 1)
    per_day = {(start_day + dt.timedelta(days=i)).isoformat(): 0 for i in range(window_days)}
    by_proj, by_model, sessions, seen = {}, {}, set(), set()
    tot = {"input": 0, "output": 0, "cacheWrite": 0, "cacheRead": 0}
    roots = sorted(project_paths, key=len, reverse=True)
    began = time.time()
    partial = False

    def project_for(cwd):
        if not cwd:
            return "Other"
        for r in roots:
            if cwd == r or cwd.startswith(r + os.sep):
                return Path(r).name
        return Path(cwd).name or "Other"

    for p in files:
        if time.time() - began > budget_s:
            partial = True
            break
        try:
            f = open(p, "rb")
        except OSError:
            continue
        with f:
            for line in f:
                if b'"usage"' not in line or b'"assistant"' not in line:
                    continue
                rec = usage_record(line)
                if not rec:
                    continue
                u = rec["usage"]
                key = (rec.get("id"), rec.get("requestId"))
                if key != (None, None):
                    if key in seen:
                        continue
                    seen.add(key)
                try:
                    when = dt.datetime.fromisoformat(str(rec.get("timestamp", "")).replace("Z", "+00:00")).astimezone()
                except ValueError:
                    continue
                day = when.date().isoformat()
                if day not in per_day:
                    continue
                parts = {
                    "input": int(u.get("input_tokens") or 0),
                    "output": int(u.get("output_tokens") or 0),
                    "cacheWrite": int(u.get("cache_creation_input_tokens") or 0),
                    "cacheRead": int(u.get("cache_read_input_tokens") or 0),
                }
                n = parts["input"] + parts["output"] + parts["cacheWrite"]
                for k, v in parts.items():
                    tot[k] += v
                per_day[day] += n
                proj = project_for(rec.get("cwd"))
                by_proj[proj] = by_proj.get(proj, 0) + n
                model = rec.get("model") or "unknown"
                if not model.startswith("<"):
                    by_model[model] = by_model.get(model, 0) + n
                if rec.get("sessionId"):
                    sessions.add(rec["sessionId"])
    total = tot["input"] + tot["output"] + tot["cacheWrite"]
    if not total and not tot["cacheRead"]:
        return None
    if partial:
        NOTES.append("Usage stopped early to stay fast, so the totals are a floor")

    def top(d):
        return [{"name": k, "tokens": v} for k, v in sorted(d.items(), key=lambda x: -x[1])[:8]]

    return {
        "windowDays": window_days, "total": total, "sessions": len(sessions),
        "input": tot["input"], "output": tot["output"], "cacheWrite": tot["cacheWrite"], "cacheRead": tot["cacheRead"],
        "days": [{"date": d, "tokens": v} for d, v in per_day.items()],
        "byProject": top(by_proj), "byModel": top(by_model),
    }


# ---------------------------------------------------------------- needs

def build_needs(projects, deadlines, stale_days, gh=False):
    needs = []
    for p in projects:
        if p.get("manual"):
            continue
        q = p["path"]
        if p.get("hasRemote") is False and p.get("lastCommit"):
            if gh:
                cmd, label = 'cd "%s" && gh repo create --private --source . --push' % q, "Copy: back it up"
            else:
                cmd, label = 'git -C "%s" remote add origin <your empty repo URL> && git -C "%s" push -u origin HEAD' % (q, q), "Copy: add a remote"
            needs.append({"level": "risk", "project": p["name"],
                          "text": "Only on this computer, with no remote to back it up",
                          "command": cmd, "actionLabel": label})
        age = p.get("changesAgeDays")
        if p.get("uncommitted") and age is not None and age >= stale_days:
            needs.append({"level": "risk", "project": p["name"],
                          "text": "%d changes sitting uncommitted for %d days" % (p["uncommitted"], int(age)),
                          "command": 'cd "%s" && git status' % q, "actionLabel": "Copy: see them"})
        if p.get("unpushed") and p.get("hasRemote"):
            cmd = 'git -C "%s" push' % q if p.get("upstream") else 'git -C "%s" push -u origin "%s"' % (q, p.get("branch") or "HEAD")
            needs.append({"level": "warn", "project": p["name"],
                          "text": "%d commit%s not pushed on %s" % (p["unpushed"], "" if p["unpushed"] == 1 else "s", p.get("branch") or "this branch"),
                          "command": cmd, "actionLabel": "Copy: push"})
        for pr in p.get("prs") or []:
            needs.append({"level": "info", "project": p["name"],
                          "text": "PR #%s is open%s: %s" % (pr["number"], " as a draft" if pr.get("draft") else "", pr["title"]),
                          "url": pr["url"], "actionLabel": "Open PR"})
    for d in deadlines:
        left = d["daysLeft"]
        if left < 0:
            needs.append({"level": "warn", "project": d.get("project", ""), "text": "Past due: %s. Move the date or mark it done." % d["title"]})
        elif left <= 7:
            needs.append({"level": "risk" if left <= 2 else "warn", "project": d.get("project", ""),
                          "text": "%s %s" % (d["title"], "is due today" if left == 0 else "is due in %d day%s" % (left, "" if left == 1 else "s"))})
    rank = {"risk": 0, "warn": 1, "info": 2}
    needs.sort(key=lambda n: rank.get(n["level"], 3))
    return needs


def headline(needs, projects):
    if not needs:
        if projects:
            return "All clear. Everything you're tracking is committed and pushed."
        return "Your command center is ready."
    first = needs[0]
    lead = "%s need%s you." % ("One thing" if len(needs) == 1 else "%d things" % len(needs), "s" if len(needs) == 1 else "")
    where = (", " + first["project"]) if first.get("project") else ""
    return "%s First up%s: %s." % (lead, where, first["text"].rstrip("."))


# ---------------------------------------------------------------- build

def build(cfg, config_path, args):
    scan = not args.no_scan
    modules = [m for m in (cfg.get("modules") or ALL_MODULES) if m in ALL_MODULES]
    pcfg = cfg.get("projects") or {}
    stale_days = int(cfg.get("staleDays") or 7)
    window = int(cfg.get("usageDays") or 14)

    projects, repo_paths, use_gh = [], [], False
    if scan and ("projects" in modules or "needs" in modules or "usage" in modules):
        if not shutil.which("git"):
            NOTES.append("Git is not installed, so projects were not scanned")
        else:
            repo_paths = discover_repos(cfg)
            use_gh = ("projects" in modules or "needs" in modules) and gh_ready(args.offline)
            if not use_gh:
                NOTES.append("Open PRs not checked (GitHub CLI missing or signed out)" if not args.offline else "Open PRs not checked (offline)")
            for rp in repo_paths:
                info = scan_repo(rp, use_gh)
                info["pinned"] = listed(pcfg.get("pin"), rp)
                projects.append(info)
    for m in cfg.get("manualProjects") or []:
        if isinstance(m, dict) and m.get("name"):
            projects.append({"name": m["name"], "url": m.get("url", ""), "note": m.get("note", ""),
                             "manual": True, "pinned": bool(m.get("pinned"))})

    def sort_key(p):
        last = (p.get("lastCommit") or {}).get("daysAgo", 9999)
        return (0 if p.get("pinned") else 1, last)

    projects.sort(key=sort_key)
    limit = int(cfg.get("maxProjects") or 30)
    if len(projects) > limit:
        NOTES.append("Showing the %d most recent of %d projects" % (limit, len(projects)))
        projects = projects[:limit]
    for p in projects:
        if p.get("manual"):
            p["level"] = "info"
        elif (p.get("hasRemote") is False and p.get("lastCommit")) or (p.get("uncommitted") and (p.get("changesAgeDays") or 0) >= stale_days):
            p["level"] = "risk"
        elif p.get("uncommitted") or p.get("unpushed"):
            p["level"] = "warn"
        else:
            p["level"] = "ok"

    today = local_today()
    deadlines = []
    for d in cfg.get("deadlines") or []:
        try:
            due = dt.date.fromisoformat(str(d.get("date")))
        except (ValueError, AttributeError):
            continue
        deadlines.append({"title": d.get("title", "Deadline"), "date": due.isoformat(),
                          "project": d.get("project", ""), "daysLeft": (due - today).days})
    deadlines.sort(key=lambda d: d["daysLeft"])

    needs = build_needs(projects, deadlines, stale_days, use_gh) if "needs" in modules else []
    toolbox = scan_toolbox(cfg, repo_paths) if scan and "toolbox" in modules else {
        "connectors": [{"name": (n.get("name") if isinstance(n, dict) else n), "where": "Claude"} for n in cfg.get("connectors") or []]}
    usage = scan_usage(window, repo_paths) if scan and "usage" in modules else None
    if scan and "usage" in modules and not usage:
        NOTES.append("No Claude Code usage found in the last %d days" % window)

    focus = dict(cfg.get("focus") or {})
    if cfg.get("goals"):
        focus["goals"] = cfg["goals"]

    links = []
    for l in cfg.get("links") or []:
        if isinstance(l, dict) and l.get("name") and SAFE_LINK.match(str(l.get("url") or "")):
            links.append({"name": l["name"], "url": l["url"], "group": l.get("group", "")})

    script = Path(__file__).resolve()
    data = {
        "version": 1,
        "title": cfg.get("title") or "Watchtower",
        "agent": pick_agent(cfg),
        "generatedAt": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "user": {"name": cfg.get("name") or "there"},
        "look": {"colorway": cfg.get("colorway", "midas"), "layout": cfg.get("layout", "cockpit"), "mode": cfg.get("mode", "auto")},
        "modules": modules,
        "headline": cfg.get("headline") or headline(needs, projects),
        "focus": focus,
        "deadlines": deadlines,
        "needs": needs,
        "projects": projects,
        "totals": {
            "uncommitted": sum(p.get("uncommitted") or 0 for p in projects),
            "unpushed": sum(p.get("unpushed") or 0 for p in projects),
            "active7": sum(1 for p in projects if (p.get("commits7") or 0) > 0),
            "scanned": sum(1 for p in projects if not p.get("manual")),
        },
        "launchpad": links,
        "toolbox": toolbox,
        "usage": usage,
        "refreshCommand": 'python3 "%s" --config "%s"' % (script, config_path) if scan else "",
        "notes": NOTES,
    }
    return data


def pick_agent(cfg):
    """Which command the Open buttons copy: the config's choice, else whichever agent is installed."""
    want = str(cfg.get("agent") or "").strip().lower()
    for cmd, name in AGENTS:
        if want == cmd:
            return {"name": name, "command": cmd}
    for cmd, name in AGENTS:
        if shutil.which(cmd):
            return {"name": name, "command": cmd}
    return {"name": "Claude", "command": "claude"}


class Refused(Exception):
    pass


def write_html(data, out_path, force=False):
    if out_path.exists() and not force:
        try:
            head = out_path.read_text(encoding="utf-8", errors="replace")[:2000]
        except OSError:
            head = ""
        if MARKER not in head:
            raise Refused("%s already exists and wasn't built by Watchtower, so it was left alone. "
                          "Pick another folder, or run again with --force to replace it." % out_path)
    tpl = TEMPLATE.read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    payload = payload.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    html = tpl.replace("__CC_DATA__", payload, 1)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_path.with_name(out_path.name + ".tmp")
    try:
        tmp.write_text(html, encoding="utf-8")
        os.replace(tmp, out_path)
    finally:
        if tmp.exists():
            tmp.unlink()


def discover(args):
    cfg = {}
    repos = discover_repos(cfg) if shutil.which("git") else []
    projects = []
    for rp in repos[:60]:
        last = git(rp, "log", "-1", "--format=%ct")
        status = git(rp, "status", "--porcelain", timeout=20) or ""
        projects.append({"name": Path(rp).name, "path": rp,
                         "lastCommitDaysAgo": round(days_since(int(last)), 1) if last and last.isdigit() else None,
                         "uncommitted": len([l for l in status.splitlines() if l.strip()]),
                         "hasRemote": bool(git(rp, "remote"))})
    projects.sort(key=lambda p: p["lastCommitDaysAgo"] if p["lastCommitDaysAgo"] is not None else 9999)
    box = scan_toolbox(cfg, repos)
    return {
        "home": str(HOME),
        "git": bool(shutil.which("git")),
        "githubCli": gh_ready(args.offline),
        "projects": projects,
        "toolbox": {k: [x["name"] for x in v] for k, v in box.items()},
        "claudeCodeUsage": bool(transcript_files(14)),
        "agents": [cmd for cmd, _ in AGENTS if shutil.which(cmd)],
        "apps": installed_apps(),
    }


def check(args):
    """A plain report of what this computer has, for the first run."""
    ok = True
    lines = ["Python %d.%d: fine (needs 3.8 or newer)" % sys.version_info[:2]]
    if shutil.which("git"):
        lines.append("git: found, so projects can be scanned")
    else:
        lines.append("git: not found. Projects can't be scanned until it's installed. On a Mac run "
                     "`xcode-select --install`; on Windows get it from git-scm.com; on Linux use your package manager. "
                     "Everything else still works.")
    if args.offline:
        lines.append("GitHub CLI: not checked (offline)")
    elif gh_ready(False):
        lines.append("GitHub CLI: signed in, so open PRs will show")
    elif shutil.which("gh"):
        lines.append("GitHub CLI: installed but signed out, so open PRs won't show (optional: `gh auth login`)")
    else:
        lines.append("GitHub CLI: not installed, so open PRs won't show (optional: cli.github.com)")
    found = [name for cmd, name in AGENTS if shutil.which(cmd)]
    lines.append("Agents on this computer: " + (", ".join(found) if found else "none found on the PATH"))
    lines.append("Claude Code usage logs: " + ("found" if transcript_files(14) else "none in the last 14 days, so the usage panel stays hidden"))
    if not TEMPLATE.is_file():
        ok = False
        lines.append("Template: missing at %s. Copy the whole watchtower folder, not just SKILL.md." % TEMPLATE)
    print("\n".join(lines))
    print("\nWhat it reads: your project folders (git status and history only), your agents' skill, agent and "
          "connector names, and Claude Code's usage logs. What it writes: only the page and its config, in the "
          "folder you choose. What it sends: nothing, except asking GitHub's CLI for your open PRs when it's signed in.")
    return 0 if ok else 4


def main():
    global HOME
    ap = argparse.ArgumentParser(description="Build a personal command center page.")
    ap.add_argument("--config", help="path to watchtower.json")
    ap.add_argument("--out", help="where to write the page (default: index.html next to the config)")
    ap.add_argument("--home", help="treat this folder as the home folder (for testing)")
    ap.add_argument("--discover", action="store_true", help="print what was found, then stop")
    ap.add_argument("--check", action="store_true", help="say what this computer has and what's missing, then stop")
    ap.add_argument("--force", action="store_true", help="replace an index.html that Watchtower didn't build")
    ap.add_argument("--no-scan", action="store_true", help="build only from the config")
    ap.add_argument("--offline", action="store_true", help="skip GitHub lookups")
    ap.add_argument("--print", action="store_true", help="also print the data as JSON")
    args = ap.parse_args()
    if args.home:
        HOME = Path(args.home).expanduser().resolve()

    if args.check:
        return check(args)
    if args.discover:
        print(json.dumps(discover(args), indent=2))
        return 0
    if not args.config:
        ap.error("--config is required unless you use --discover")

    config_path = expand(args.config).resolve()
    if not TEMPLATE.is_file():
        print("The page template is missing at %s. Copy the whole watchtower folder, not just SKILL.md." % TEMPLATE,
              file=sys.stderr)
        return 4
    if not config_path.is_file():
        print("There's no config at %s yet. Ask your agent to set up Watchtower first." % config_path, file=sys.stderr)
        return 2
    cfg = read_json(config_path)
    if not isinstance(cfg, dict):
        print("The config at %s isn't valid JSON, so nothing was built. Fix it, or restore %s.bak if there is one."
              % (config_path, config_path.name), file=sys.stderr)
        return 2
    started = time.time()
    data = build(cfg, config_path, args)
    if args.out:
        out = expand(args.out).resolve()
        # A folder (or a path ending in a slash) means "put index.html in there".
        if out.is_dir() or str(args.out).endswith(("/", "\\")):
            out = out / "index.html"
    else:
        out = config_path.parent / "index.html"
    try:
        write_html(data, out, args.force)
    except Refused as e:
        print(str(e), file=sys.stderr)
        return 5
    if args.print:
        print(json.dumps(data, indent=2))
    n = len(data["needs"])
    say = sys.stderr if args.print else sys.stdout

    def short(x):
        return "%.1fB" % (x / 1e9) if x >= 1e9 else "%.1fM" % (x / 1e6) if x >= 1e6 else "{:,}".format(x)

    np_ = len(data["projects"])
    print("Built %s in %.1fs: %d project%s, %d thing%s need%s you%s." % (
        out, time.time() - started, np_, "" if np_ == 1 else "s", n, "" if n == 1 else "s", "s" if n == 1 else "",
        ", %s Claude tokens in %d days" % (short(data["usage"]["total"]), data["usage"]["windowDays"]) if data.get("usage") else ""), file=say)
    return 0


if __name__ == "__main__":
    sys.exit(main())
