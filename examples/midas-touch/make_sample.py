#!/usr/bin/env python3
"""Builds a made up work history for testing Midas Touch.

Sam is a pretend person who runs a small bakery's website and an invoicing app with Claude Code.
Everything here is invented. Dates are relative to today so the 30 day window always fits.

Usage: python3 make_sample.py OUTPUT_FOLDER
Makes OUTPUT_FOLDER/claude-home (sessions, skills, settings), OUTPUT_FOLDER/zsh_history
and OUTPUT_FOLDER/code (two small git repos).
"""
import json, os, random, subprocess, sys, uuid
from datetime import datetime, timedelta, timezone

random.seed(7)
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "sample")
HOME = os.path.join(OUT, "claude-home")
TODAY = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
DAYS = [TODAY - timedelta(days=d) for d in range(29, -1, -1)]
SITE, APP = "/home/sam/code/bakery-site", "/home/sam/code/invoice-app"


def at(day, hour, minute=0):
    return day + timedelta(hours=hour, minutes=minute)


sessions = []  # each: (cwd, start, [steps]) where a step is ("ask", text, minutes) or ("cmd", text) or raw events


def session(cwd, start, steps):
    sessions.append((cwd, start, steps))


weekdays = [d for d in DAYS if d.weekday() < 5]

# Routine A: Monday status update for the team
for d in [d for d in DAYS if d.weekday() == 0]:
    session(SITE, at(d, 9, random.randint(0, 15)), [
        ("ask", random.choice([
            "Summarize what changed in bakery-site last week and draft a short status update for the team",
            "summarize what changed in bakery-site last week and draft the status update for the team",
            "Summarize last week's changes in bakery-site and draft a short status update for the team"]), 12),
        ("cmd", "git log --since='1 week ago' --oneline"),
        ("ask", "looks good, thanks", 1)])

# Routine B: run the tests and fix failures
for d in random.sample(weekdays, 9):
    cwd = random.choice([SITE, APP])
    steps = [("ask", random.choice([
        "Run the tests and fix anything that fails",
        "run the tests and fix whatever fails",
        "Can you run the tests and fix anything that's failing"]), random.choice([6, 9, 11])),
        ("cmd", "pnpm test"), ("cmd", "pnpm test -- --run")]
    if d.day % 3 == 0:
        steps.append(("ask", "No, use pnpm not npm. We never use npm in this repo", 2))
    session(cwd, at(d, random.choice([10, 11, 14, 15]), random.randint(0, 50)), steps)

# Routine C: a repeated correction about comments
for d, feature in zip(random.sample(weekdays, 3), [
        "Add a due date filter to the invoices list page", "Add an overdue badge to unpaid invoices",
        "Let me export a client's invoices as a PDF"]):
    session(APP, at(d, 13, 5), [
        ("ask", feature, 14),
        ("cmd", "pnpm test"),
        ("ask", "Don't add a comment to every line, only where the code is not obvious", 3)])

# Routine D: product photos, usually Thursday
for d in [d for d in DAYS if d.weekday() == 3] + [random.choice(weekdays)]:
    session(SITE, at(d, 16, random.randint(0, 20)), [
        ("ask", random.choice([
            "Resize the new product photos in photos/incoming to 1200px wide and compress them",
            "resize the new product photos in photos/incoming to 1200 px wide and compress them for the shop"]), 7),
        ("cmd", "ls photos/incoming"),
        ("cmd", "magick mogrify -resize 1200x -quality 82 -path public/products photos/incoming/*.jpg")])

# Routine E: release notes
for d in random.sample(weekdays, 3):
    session(APP, at(d, 17, 0), [
        ("ask", "Write release notes from the commits since the last tag", 8),
        ("cmd", "git describe --tags --abbrev=0"),
        ("cmd", "git log v1.4.0..HEAD --oneline")])

# Routine F: deploy chain Claude runs by hand
for d in random.sample(weekdays, 6):
    session(SITE, at(d, 11, 30), [
        ("ask", random.choice(["Ship the site changes to production", "deploy the site", "Push the latest site to production please"]), 5),
        ("cmd", "pnpm build"), ("cmd", "npx wrangler deploy"), ("cmd", "curl -sI https://bakery.example.com"),
        ("ask", "yes", 1)])

# Routine G: Friday order totals
for d in [d for d in DAYS if d.weekday() == 4]:
    session(APP, at(d, 15, random.randint(0, 30)), [
        ("ask", random.choice([
            "Pull this week's orders from exports/orders.csv and total them by product",
            "pull this weeks orders from exports/orders.csv and total them by product, biggest first"]), 15),
        ("cmd", "head -5 exports/orders.csv")])

# One offs that should not become suggestions
one_offs = [
    "Why is the hero image blurry on mobile?", "Add a gluten free tag to the menu items",
    "Help me write the privacy page in plain words", "Migrate the invoice table to add a currency column",
    "What does this regex in parse_order.ts do?", "Switch the font to something warmer",
    "Find out why the contact form sends two emails", "Make the footer stick to the bottom",
    "Rename customer_id to client_id everywhere", "Set up a 404 page that matches the site",
    "Explain the difference between our two pricing functions", "Draft an apology note for the late holiday orders",
]
for i, text in enumerate(one_offs):
    session(random.choice([SITE, APP]), at(random.choice(weekdays), random.randint(9, 18), 0),
            [("ask", text, random.randint(5, 25)), ("ask", random.choice(["ok, commit it", "yes", "looks good, commit it"]), 1)])

# A pasted secret (must come out hidden) and a secret inside tool output (must never be read)
session(APP, at(weekdays[4], 10, 0), [
    ("ask", "The stripe key is sk-example-not-a-real-key-000111222, add it to the env file for local testing", 4),
    ("tool_result", "STRIPE_SECRET_KEY=sk-example-not-a-real-key-000111222 written to .env.local")])

# A scheduled run, which is already automated and must not count as Sam typing
session(SITE, at(weekdays[2], 7, 0), [("scheduled", "Check the inbox for new wholesale orders and list them", 3)])


def write_sessions():
    for cwd, start, steps in sessions:
        sid = str(uuid.uuid4())
        folder = os.path.join(HOME, "projects", cwd.replace("/", "-"))
        os.makedirs(folder, exist_ok=True)
        t, parent, lines = start, None, []

        def add(obj):
            nonlocal parent
            obj.update({"uuid": str(uuid.uuid4()), "parentUuid": parent, "sessionId": sid, "cwd": cwd,
                        "timestamp": t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"), "isSidechain": False})
            parent = obj["uuid"]
            lines.append(json.dumps(obj))

        for step in steps:
            kind = step[0]
            if kind == "ask":
                add({"type": "user", "origin": {"kind": "human"}, "message": {"role": "user", "content": step[1]}})
                t += timedelta(minutes=step[2])
            elif kind == "scheduled":
                add({"type": "user", "origin": {"kind": "task-notification", "subkind": "scheduled-trigger"},
                     "turnOrigin": "scheduled", "message": {"role": "user", "content": step[1]}})
                t += timedelta(minutes=step[2])
            elif kind == "cmd":
                tid = "toolu_" + uuid.uuid4().hex[:12]
                add({"type": "assistant", "message": {"role": "assistant", "content": [
                    {"type": "tool_use", "id": tid, "name": "Bash", "input": {"command": step[1]}}]}})
                add({"type": "user", "message": {"role": "user", "content": [
                    {"type": "tool_result", "tool_use_id": tid, "content": "ok"}]}})
            elif kind == "tool_result":
                add({"type": "user", "message": {"role": "user", "content": [
                    {"type": "tool_result", "tool_use_id": "toolu_x", "content": step[1]}]}})
        add({"type": "assistant", "message": {"role": "assistant", "content": [{"type": "text", "text": "Done."}]}})
        with open(os.path.join(folder, sid + ".jsonl"), "w") as f:
            f.write("\n".join(lines) + "\n")


def write_existing():
    os.makedirs(os.path.join(HOME, "skills", "commit-message"), exist_ok=True)
    open(os.path.join(HOME, "skills", "commit-message", "SKILL.md"), "w").write(
        "---\nname: commit-message\ndescription: Writes commit messages.\n---\n")
    os.makedirs(os.path.join(HOME, "scheduled-tasks", "wholesale-inbox"), exist_ok=True)
    json.dump({"hooks": {"PostToolUse": [{"matcher": "Edit", "hooks": [{"type": "command", "command": "pnpm prettier --write"}]}]}},
              open(os.path.join(HOME, "settings.json"), "w"))


def write_shell():
    rows = []
    for d in weekdays:
        t = at(d, 8, random.randint(30, 55))
        for c in ["cd ~/code/bakery-site", "git pull", "pnpm install", "pnpm dev"]:
            rows.append((t, c))
            t += timedelta(seconds=random.randint(5, 40))
        for _ in range(random.randint(2, 5)):
            rows.append((at(d, random.randint(10, 18), random.randint(0, 59)),
                         random.choice(["git status", "code .", "docker compose up -d", "pnpm lint", "open http://localhost:3000"])))
    rows.append((at(weekdays[3], 12), "export STRIPE_SECRET_KEY=sk-example-not-a-real-key-999888777"))
    rows.append((at(weekdays[6], 12), 'curl -H "Authorization: Bearer example-token-not-real-0123456789" https://api.example.com/orders'))
    rows.sort()
    with open(os.path.join(OUT, "zsh_history"), "w") as f:
        for t, c in rows:
            f.write(": %d:0;%s\n" % (int(t.timestamp()), c))


def write_git():
    for name, subjects in [("bakery-site", ["Update menu prices", "Fix footer on mobile", "Add holiday hours"]),
                           ("invoice-app", ["Add due date filter", "Fix rounding in totals"])]:
        repo = os.path.join(OUT, "code", name)
        os.makedirs(repo, exist_ok=True)
        git = lambda *a, **kw: subprocess.run(["git", "-C", repo] + list(a), check=True, capture_output=True, **kw)
        git("init", "-q")
        git("config", "user.name", "Sam Sample")
        git("config", "user.email", "sam@example.com")
        plan = []
        for i, d in enumerate(random.sample(weekdays, 5)):
            plan += [(d, "Bump version to 1.4.%d" % (i + 1)), (d + timedelta(minutes=2), "Update changelog")]
        plan += [(random.choice(weekdays), s) for s in subjects]
        for d, subject in sorted(plan):
            open(os.path.join(repo, "CHANGELOG.md"), "a").write(subject + "\n")
            git("add", "-A")
            stamp = (d + timedelta(hours=17)).strftime("%Y-%m-%dT%H:%M:%S")
            env = dict(os.environ, GIT_AUTHOR_DATE=stamp, GIT_COMMITTER_DATE=stamp)
            git("commit", "-q", "-m", subject, env=env)


write_sessions()
write_existing()
write_shell()
write_git()
print("Made %d sessions in %s" % (len(sessions), OUT))
