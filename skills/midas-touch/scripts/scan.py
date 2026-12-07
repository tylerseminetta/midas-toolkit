#!/usr/bin/env python3
"""Midas Touch scan: counts repeated work in local history and prints a small JSON summary.
Reads only what you typed, commands that were run, commit subjects and timestamps.
Never reads tool output or file contents. Hides anything that looks like a secret.
Plain Python 3.8+, nothing to install, nothing leaves this computer."""
import argparse, collections, glob, json, os, re, statistics, subprocess, time
from datetime import datetime

SECRET_PATTERNS = [
    (re.compile(r"-----BEGIN [A-Z ]+-----.*?(-----END [A-Z ]+-----|$)", re.S), "[secret]"),
    (re.compile(r"\b(sk|pk|rk)[-_][A-Za-z0-9_\-]{12,}"), "[secret]"),
    (re.compile(r"\b(ghp|gho|ghu|ghs|ghr|github_pat|glpat|xox[abprs])[-_A-Za-z0-9]{10,}"), "[secret]"),
    (re.compile(r"\bAKIA[0-9A-Z]{12,}\b"), "[secret]"),
    (re.compile(r"\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]*"), "[secret]"),
    (re.compile(r"(?i)\b(bearer|basic|token)\s+[A-Za-z0-9._~+/=\-]{8,}"), r"\1 [secret]"),
    (re.compile(r"(?i)([A-Za-z0-9_]*(key|token|secret|passw(or)?d|pwd|auth|credential|session|cookie)[A-Za-z0-9_]*)\s*[=:]\s*(\"[^\"]*\"|'[^']*'|\S+)"), r"\1=[secret]"),
    (re.compile(r"(?i)(--password|--pass|--token|--api-key)[= ]\S+"), r"\1 [secret]"),
    (re.compile(r"://[^/\s:@]+:[^/\s@]+@"), "://[secret]@"),
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"), "[email]"),  # keep identical to EMAIL
    (re.compile(r"\b[A-Fa-f0-9]{32,}\b"), "[secret]"),
    (re.compile(r"\b(?=[A-Za-z0-9+_\-]*\d)(?=[A-Za-z0-9+_\-]*[A-Za-z])[A-Za-z0-9+_\-]{40,}={0,2}"), "[secret]"),
]
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
HIDDEN = {}  # where secrets turned up, so the person can go clean them out


def note_secrets(source, where, text):
    """Count lines that held something secret looking (not counting plain email addresses)."""
    t = EMAIL.sub("", text)
    if any(p.search(t) for p, _ in SECRET_PATTERNS if p.pattern != EMAIL.pattern):
        entry = HIDDEN.setdefault(source, {"count": 0, "where": []})
        entry["count"] += 1
        if where not in entry["where"] and len(entry["where"]) < 5:
            entry["where"].append(where)


SENSITIVE_WORDS = re.compile(r"(?i)\b(password|passcode|ssn|social security|credit card|card number|routing number|seed phrase|private key)\b")


def scrub(text):
    for pat, rep in SECRET_PATTERNS:
        text = pat.sub(rep, text)
    return text


def shape(text, words=12):
    """Turn a line into a pattern so near repeats group together."""
    t = scrub(text).lower()
    t = re.sub(r"https?://\S+", "<url>", t)
    t = re.sub(r"(~|\.{0,2})?/[\w.\-/]+", "<path>", t)
    t = re.sub(r"\b\d[\d.,:\-]*\b", "<n>", t)
    t = re.sub(r"[^\w<>\[\]\s'-]", " ", t)
    return " ".join(t.split()[:words])


def short(text, n=110):
    text = " ".join(scrub(text).split())
    return text if len(text) <= n else text[: n - 1] + "…"


def stem(w):
    for suffix in ("'s", "ing", "ed", "es", "s"):
        if w.endswith(suffix) and len(w) - len(suffix) >= 3:
            return w[: -len(suffix)]
    return w


def tokens(s):
    return set(stem(w) for w in s.split() if len(w) > 2 and w not in STOP)


STOP = set("the and for you can this that that's with please just then from into what can't your our are was have has whatever anything".split())
QUICK = re.compile(r"(?i)^(y|n|yes|yep|yeah|no|nope|ok|okay|sure|go|ship|merge|lgtm|looks good|sounds good|thanks|thank you|continue|proceed|do it|great|perfect|approved|go ahead|nice|done)\b")


def cluster(items, threshold=0.6):
    """items: list of (shape, record). Exact shapes first, then merge near matches."""
    exact = collections.OrderedDict()
    for s, rec in items:
        exact.setdefault(s, []).append(rec)
    groups = []
    for s, recs in sorted(exact.items(), key=lambda kv: -len(kv[1])):
        ts = tokens(s)
        for g in groups:
            gs = g["tokens"]
            if ts and gs and len(ts & gs) / len(ts | gs) >= threshold:
                g["records"].extend(recs)
                g["shapes"].append(s)
                break
        else:
            groups.append({"tokens": ts, "records": list(recs), "shapes": [s]})
    return groups


def when_pattern(stamps):
    if not stamps:
        return {}
    days = collections.Counter(datetime.fromtimestamp(t).strftime("%a") for t in stamps)
    hours = collections.Counter(datetime.fromtimestamp(t).hour for t in stamps)
    top_day, nday = days.most_common(1)[0]
    top_hour, nhour = hours.most_common(1)[0]
    out = {"distinct_days": len(set(datetime.fromtimestamp(t).date() for t in stamps)),
           "first": datetime.fromtimestamp(min(stamps)).strftime("%Y-%m-%d"),
           "last": datetime.fromtimestamp(max(stamps)).strftime("%Y-%m-%d")}
    if len(stamps) >= 3 and nday / len(stamps) >= 0.6:
        out["usual_day"] = top_day
    if len(stamps) >= 3 and nhour / len(stamps) >= 0.5:
        out["usual_hour"] = top_hour
    return out


def parse_ts(v):
    if isinstance(v, (int, float)):
        return v / 1000 if v > 1e12 else v
    try:
        return datetime.fromisoformat(str(v).replace("Z", "+00:00")).timestamp()
    except Exception:
        return None


def typed_text(msg):
    c = msg.get("content")
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        if any(isinstance(b, dict) and b.get("type") == "tool_result" for b in c):
            return None
        parts = [b.get("text", "") for b in c if isinstance(b, dict) and b.get("type") == "text"]
        return "\n".join(parts) if parts else None
    return None


def strip_cd(cmd):
    """Drop a leading 'cd somewhere &&' and env settings so the real command shows."""
    prev = None
    while prev != cmd:
        prev = cmd
        cmd = re.sub(r"""^\s*cd\s+("[^"]*"|'[^']*'|\S+)\s*(&&|;)\s*""", "", cmd)
        cmd = re.sub(r"^\s*[A-Za-z_][A-Za-z0-9_]*=\S+?(\s+|\s*;\s*|\s*&&\s*)", "", cmd)
    return cmd


# one off helper commands an assistant writes on the fly; not routines a person repeats
SCRATCH = re.compile(r"^((for|while|if|echo|printf|sleep|true|cat|ls|head|tail|wc|pwd|which|sed|awk|grep|rg|find|test|\[|python3?|node|bash|sh)(\s|$)|[A-Za-z_][A-Za-z0-9_]*=\S*$)")


CORRECTION = re.compile(r"(?i)^(no[,. ]|nope|don't|do not|stop|never|always|again|i said|i told you|remember|please don't|you forgot|not like that|wrong)")


def scan_claude(root, cutoff, out, cwds):
    prompts, cmds, slash, seqs, quick = [], [], collections.Counter(), collections.Counter(), collections.Counter()
    sessions = 0
    if not os.path.isdir(root):
        out["claude_code"] = {"skipped": "no Claude Code history at " + root}
        return
    for f in glob.glob(os.path.join(root, "**", "*.jsonl"), recursive=True):
        if "/subagents/" in f or os.path.getmtime(f) < cutoff:
            continue
        events, last_seen = [], 0
        for line in open(f, errors="ignore"):
            if '"user"' not in line and '"assistant"' not in line:
                continue
            try:
                d = json.loads(line)
            except Exception:
                continue
            if d.get("isSidechain") or d.get("isMeta"):
                continue
            ts = parse_ts(d.get("timestamp"))
            if ts is None or ts < cutoff:
                continue
            last_seen = max(last_seen, ts)
            if d.get("cwd"):
                cwds.add(d["cwd"])
            project = os.path.basename(d.get("cwd") or os.path.dirname(f)).strip("-")
            if d.get("type") == "user":
                origin = (d.get("origin") or {}).get("kind")
                if (origin and origin != "human") or d.get("turnOrigin") not in (None, "human"):
                    continue  # scheduled runs, notifications and other agents, not the person
                text = typed_text(d.get("message") or {})
                if not text:
                    continue
                m = re.search(r"<command-name>/?([\w:\-]+)</command-name>", text)
                if m:
                    slash[m.group(1)] += 1
                    events.append(("prompt", ts, None, project))
                    continue
                if d.get("isCompactSummary") or text.lstrip().startswith(("<", "This session is being continued", "[Request interrupted")):
                    continue
                if len(text.split()) <= 4 and QUICK.match(text.strip()):
                    quick[shape(text, 4)] += 1  # short replies like "yes, ship it" are approvals, not routines
                    events.append(("quick", ts, None, project))
                    continue
                note_secrets("Claude Code: things you typed", "a session in %s on %s" % (project, datetime.fromtimestamp(ts).strftime("%Y-%m-%d")), text)
                events.append(("prompt", ts, text, project))
            elif d.get("type") == "assistant":
                for b in (d.get("message") or {}).get("content") or []:
                    if isinstance(b, dict) and b.get("type") == "tool_use" and b.get("name") == "Bash":
                        c = str((b.get("input") or {}).get("command", "")).strip().splitlines()
                        line = strip_cd(c[0]) if c else ""
                        if line:
                            note_secrets("Claude Code: commands that ran", "a session in %s on %s" % (project, datetime.fromtimestamp(ts).strftime("%Y-%m-%d")), line)
                        if line and not (SCRATCH.match(line) and not re.match(r"(python3?|node|bash|sh) +[\w./-]+\.(py|js|mjs|sh)\b", line)):
                            events.append(("cmd", ts, line, project))
        if not any(e[0] in ("prompt", "quick") for e in events):
            continue
        sessions += 1
        events.sort(key=lambda e: e[1])
        ptimes = [e[1] for e in events if e[0] in ("prompt", "quick")]
        heads = []
        for kind, ts, text, project in events:
            if kind == "prompt" and text:
                later = [t for t in ptimes if t > ts]
                end = later[0] if later else last_seen
                minutes = min((end - ts) / 60, 60) if end > ts else None
                prompts.append((shape(text), {"ts": ts, "text": text, "project": project, "minutes": minutes}))
            elif kind == "cmd":
                s = shape(text, 6)
                cmds.append((s, {"ts": ts, "text": text, "project": project}))
                if not heads or heads[-1] != s:
                    heads.append(s)
        for i in range(len(heads) - 2):
            seqs[tuple(heads[i:i + 3])] += 1

    def summarize(groups, min_count, extra=None, limit=25):
        rows = []
        for g in groups:
            recs = g["records"]
            if len(recs) < min_count:
                continue
            stamps = [r["ts"] for r in recs]
            row = {"count": len(recs), "example": short(recs[0]["text"]),
                   "projects": sorted(set(r["project"] for r in recs))[:5]}
            row.update(when_pattern(stamps))
            mins = [r["minutes"] for r in recs if r.get("minutes")]
            if mins:
                row["median_minutes_until_next_ask"] = round(statistics.median(mins), 1)
            if SENSITIVE_WORDS.search(" ".join(r["text"] for r in recs)):
                row["touches_sensitive_info"] = True
            rows.append(row)
        rows.sort(key=lambda r: (-r.get("distinct_days", 0), -r["count"]))
        return rows[:limit]

    corrections = [p for p in prompts if CORRECTION.search(p[1]["text"].strip())]
    out["claude_code"] = {
        "sessions": sessions, "typed_asks": len(prompts),
        "repeated_asks": summarize(cluster(prompts), 3),
        "repeated_corrections": summarize(cluster(corrections, 0.5), 2, limit=10),
        "slash_commands_used": dict(slash.most_common(15)),
        "quick_replies": [{"count": n, "reply": k} for k, n in quick.most_common(8) if n >= 5],
        "repeated_commands_claude_ran": summarize(cluster(cmds, 0.9), 5, limit=15),
        "repeated_command_chains": [{"count": n, "chain": list(k)} for k, n in seqs.most_common(10) if n >= 3],
    }


def scan_shell(path, cutoff, out):
    if not os.path.exists(path):
        out["shell"] = {"skipped": "no history file at " + path}
        return
    rows, last_ts = [], None
    raw = open(path, "rb").read().decode("utf-8", "ignore")
    for number, line in enumerate(raw.splitlines(), 1):
        m = re.match(r"^: (\d+):\d+;(.*)$", line)
        ts, cmd = (int(m.group(1)), m.group(2)) if m else (None, line)
        if ts and ts < cutoff:
            continue
        cmd = cmd.strip()
        if not cmd or cmd.startswith("#"):
            continue
        note_secrets("shell history", "%s line %d" % (path, number), cmd)
        rows.append((ts, strip_cd(cmd)))
    items = [(shape(c, 6), {"ts": t or 0, "text": c, "project": "-", "minutes": None}) for t, c in rows]
    groups = cluster(items, 0.95)
    reps = []
    for g in groups:
        recs = g["records"]
        if len(recs) < 5:
            continue
        stamps = [r["ts"] for r in recs if r["ts"]]
        row = {"count": len(recs), "example": short(recs[0]["text"], 90)}
        row.update(when_pattern(stamps))
        reps.append(row)
    reps.sort(key=lambda r: -r["count"])
    chains = collections.Counter()
    for i in range(len(rows) - 2):
        a, b, c = rows[i:i + 3]
        if a[0] and c[0] and c[0] - a[0] <= 600:
            chains[tuple(shape(x[1], 4) for x in (a, b, c))] += 1
    out["shell"] = {"commands_seen": len(rows), "timestamps": any(t for t, _ in rows),
                    "repeated_commands": reps[:20],
                    "repeated_chains": [{"count": n, "chain": list(k)} for k, n in chains.most_common(10) if n >= 3]}


def scan_git(roots, cutoff, out):
    repos = set()
    for root in roots:
        root = os.path.expanduser(root)
        for dirpath, dirnames, _ in os.walk(root):
            if ".git" in dirnames:
                repos.add(dirpath)
                dirnames[:] = []
                continue
            if dirpath[len(root):].count(os.sep) >= 3:
                dirnames[:] = []
            dirnames[:] = [d for d in dirnames if not d.startswith(".") and d not in ("node_modules", "vendor", "build", "dist")]
    items = []
    for repo in sorted(repos):
        try:
            log = subprocess.run(["git", "-C", repo, "log", "--since=@%d" % int(cutoff), "--format=%at%x09%s", "--no-merges"],
                                 capture_output=True, text=True, timeout=20).stdout
        except Exception:
            continue
        for line in log.splitlines():
            ts, _, subj = line.partition("\t")
            note_secrets("git commit messages", os.path.basename(repo), subj)
            items.append((shape(subj, 6), {"ts": int(ts), "text": subj, "project": os.path.basename(repo), "minutes": None}))
    rows = []
    for g in cluster(items, 0.8):
        recs = g["records"]
        if len(recs) < 3:
            continue
        row = {"count": len(recs), "example": short(recs[0]["text"], 90), "repos": sorted(set(r["project"] for r in recs))[:5]}
        row.update(when_pattern([r["ts"] for r in recs]))
        rows.append(row)
    rows.sort(key=lambda r: -r["count"])
    out["git"] = {"repos": len(repos), "commits": len(items), "repeated_commit_subjects": rows[:15]}
    if not repos:
        out.setdefault("problems", []).append("git: no repos found. Pass --git-roots with the folders your projects live in")


def scan_existing(claude_home, out, machine=True):
    def names(pattern):
        return sorted(set(os.path.splitext(os.path.basename(p.rstrip("/")))[0] for p in glob.glob(pattern)))
    def described(pattern):
        """name: one line description, from each file's frontmatter, so the agent knows what's covered."""
        found = {}
        for path in sorted(glob.glob(pattern)):
            try:
                head = open(path, errors="ignore").read(2000)
            except Exception:
                continue
            m = re.search(r"^description:\s*(.+)$", head, re.M)
            name = os.path.basename(os.path.dirname(path)) if path.endswith("SKILL.md") else os.path.splitext(os.path.basename(path))[0]
            found[name] = short(m.group(1).strip("\"' "), 140) if m else ""
        return found
    ex = {"skills": described(os.path.join(claude_home, "skills", "*", "SKILL.md")),
          "agents": described(os.path.join(claude_home, "agents", "*.md")),
          "commands": names(os.path.join(claude_home, "commands", "*.md")),
          "scheduled_tasks": names(os.path.join(claude_home, "scheduled-tasks", "*"))}
    try:
        hooks = json.load(open(os.path.join(claude_home, "settings.json"))).get("hooks", {})
        ex["hooks"] = {event: [short(" ".join(h.get("command", "") for h in (m.get("hooks") or [])), 100) for m in v]
                       for event, v in hooks.items()}
    except Exception:
        ex["hooks"] = {}
    if not machine:
        ex["cron_and_launch_agents"] = "not checked, because a different Claude home was given"
        out["already_automated"] = ex
        return
    try:
        cron = subprocess.run(["crontab", "-l"], capture_output=True, text=True, timeout=5).stdout
        ex["cron_jobs"] = [short(l, 80) for l in cron.splitlines() if l.strip() and not l.startswith("#")][:10]
    except Exception:
        ex["cron_jobs"] = []
    ex["launch_agents"] = names(os.path.expanduser("~/Library/LaunchAgents/*.plist"))[:20]
    out["already_automated"] = ex


def scan_insights(claude_home, out):
    base = os.path.join(claude_home, "usage-data", "facets")
    files = glob.glob(os.path.join(base, "*.json"))
    if not files:
        out["insights"] = {"skipped": "no /insights summary found (it only exists if you've run /insights in Claude Code)"}
        return
    goals, friction, kinds = collections.Counter(), collections.Counter(), collections.Counter()
    for f in files:
        try:
            d = json.load(open(f))
        except Exception:
            continue
        goals.update(d.get("goal_categories") or {})
        friction.update(d.get("friction_counts") or {})
        if d.get("session_type"):
            kinds[d["session_type"]] += 1
    out["insights"] = {"sessions_summarized": len(files), "goal_categories": dict(goals.most_common(10)),
                       "friction": dict(friction.most_common(10)), "session_types": dict(kinds.most_common(8))}


def export_messages(conv):
    """Yield (timestamp, text) for what the person typed, from a Claude.ai or ChatGPT export."""
    if "chat_messages" in conv:  # Claude.ai
        for m in conv["chat_messages"]:
            if m.get("sender") == "human":
                yield parse_ts(m.get("created_at")), m.get("text") or ""
    for node in (conv.get("mapping") or {}).values():  # ChatGPT
        m = (node or {}).get("message") or {}
        if (m.get("author") or {}).get("role") == "user":
            parts = (m.get("content") or {}).get("parts") or []
            yield parse_ts(m.get("create_time")), " ".join(p for p in parts if isinstance(p, str))


def scan_chat_export(path, cutoff, out):
    """A chat app's data export: conversations.json from Claude.ai or ChatGPT."""
    data = json.load(open(path))
    items = []
    for conv in data:
        title = conv.get("name") or conv.get("title") or "chat"
        for ts, text in export_messages(conv):
            if ts and ts >= cutoff:
                note_secrets("chat export", path, text)
            if ts and ts >= cutoff and len(text.split()) > 4:
                items.append((shape(text), {"ts": ts, "text": text, "project": title, "minutes": None}))
    rows = []
    for g in cluster(items):
        recs = g["records"]
        if len(recs) < 3:
            continue
        row = {"count": len(recs), "example": short(recs[0]["text"])}
        row.update(when_pattern([r["ts"] for r in recs]))
        rows.append(row)
    rows.sort(key=lambda r: (-r.get("distinct_days", 0), -r["count"]))
    out["chat_export"] = {"asks": len(items), "repeated_asks": rows[:25]}


def main():
    home = os.path.expanduser("~")
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--sources", default="claude,existing,insights", help="any of: claude,existing,insights,git,shell,export")
    ap.add_argument("--claude-home", default=os.path.join(home, ".claude"))
    ap.add_argument("--projects-dir", default=None)
    ap.add_argument("--shell-history", default=None, help="defaults to the first of zsh, bash or PowerShell history that exists")
    ap.add_argument("--git-roots", default="", help="comma separated folders to look for repos in")
    ap.add_argument("--export", default="", help="path to conversations.json from a Claude.ai or ChatGPT data export")
    a = ap.parse_args()
    started = time.time()
    cutoff = started - a.days * 86400
    src = set(s.strip() for s in a.sources.split(","))
    out = {"window_days": a.days, "sources": sorted(src)}
    cwds = set()
    def run(name, fn, *args):
        try:
            fn(*args)
        except Exception as e:  # say what broke and keep going with the other sources
            out.setdefault("problems", []).append("%s: %s" % (name, short(str(e), 160)))

    if "claude" in src:
        run("claude", scan_claude, a.projects_dir or os.path.join(a.claude_home, "projects"), cutoff, out, cwds)
    if "insights" in src:
        run("insights", scan_insights, a.claude_home, out)
    if "existing" in src:
        run("existing", scan_existing, a.claude_home, out, os.path.realpath(a.claude_home) == os.path.realpath(os.path.join(home, ".claude")))
    if "shell" in src:
        candidates = [a.shell_history] if a.shell_history else [
            os.environ.get("HISTFILE") or "", os.path.join(home, ".zsh_history"), os.path.join(home, ".bash_history"),
            os.path.join(os.environ.get("APPDATA", ""), "Microsoft", "Windows", "PowerShell", "PSReadLine", "ConsoleHost_history.txt")]
        found = [c for c in candidates if c and os.path.exists(os.path.expanduser(c))]
        run("shell", scan_shell, os.path.expanduser(found[0] if found else "~/.zsh_history"), cutoff, out)
    if "git" in src:
        # with no folders named, check the repos the person worked in with Claude Code
        roots = a.git_roots.split(",") if a.git_roots else sorted(c for c in cwds if os.path.isdir(os.path.join(c, ".git")))[:40]
        run("git", scan_git, roots, cutoff, out)
    if "export" in src:
        if not a.export or not os.path.exists(a.export):
            out.setdefault("problems", []).append("export: no conversations.json found at %r" % a.export)
        else:
            run("export", scan_chat_export, a.export, cutoff, out)
    if HIDDEN:
        out["secrets_hidden"] = HIDDEN
    out["scan_seconds"] = round(time.time() - started, 1)
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
