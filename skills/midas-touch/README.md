# Midas Touch: Daily Automator

Midas Touch looks at how you actually work, spots the things you keep doing by hand, and suggests the few your AI could take over. You get a short ranked list, easy wins first, with how each one would run and how much time it saves. It never sets anything up until you pick one and say yes.

See a full sample list in [examples/midas-touch](../../examples/midas-touch/sample-suggestions.md).

## What it reads, and what it never reads

It asks before it reads anything, and tells you exactly what it's about to look at.

* **By default:** what you typed to Claude Code and the commands that ran (with dates and times), the `/insights` summary if you've run it, your git commit messages, and what you've already automated (the names and descriptions of your skills and agents, your hook commands, scheduled tasks and cron jobs) so it never suggests something twice.
* **Only if you say yes:** your shell history, and your calendar or email (subjects and timing only) if those tools are already connected.
* **Never:** file contents, tool output, attachments, `.env` files, keychains, password managers, SSH keys or browser data. The scanner hides anything that looks like a password, key, token or email address before the AI sees it, and tells you where it found one (like "shell history, line 28") so you can clean it out.
* **Nothing leaves your computer.** The scanner is one small Python file you can read. It makes no network calls.

## Which file do I grab?

| You use | Grab | Put it in |
|---|---|---|
| Claude Code (desktop app, or you want to type `/midas-touch` in any chat) | this whole `skills/midas-touch` folder | `~/.claude/skills/` |
| Claude Code in a terminal, as its own session | [`agents/midas-touch.md`](../../agents/midas-touch.md), one file with everything built in | `~/.claude/agents/` |
| Claude.ai | this whole `skills/midas-touch` folder, zipped | Settings, then Skills |
| ChatGPT | this whole `skills/midas-touch` folder | Skills, under Plugins |
| Codex | this whole `skills/midas-touch` folder | `~/.agents/skills/` |

Both Claude Code options work on their own, so you only need one. Not sure? Take the skill: it chats with you right in your normal session.

## Install

### Claude Code, the skill

Download the repo (green Code button, then Download ZIP) and unzip it, or clone it. Then from the repo's folder:

```bash
mkdir -p ~/.claude/skills && cp -R skills/midas-touch ~/.claude/skills/
```

To use it in one project only, copy it into that project's `.claude/skills/` folder instead. Start a new session and type `/midas-touch`, or just ask "what could I automate?"

### Claude Code, the agent (one file)

```bash
mkdir -p ~/.claude/agents && curl -fsSL https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/agents/midas-touch.md -o ~/.claude/agents/midas-touch.md
```

Then start it in a terminal so it can ask you its setup questions:

```bash
claude --agent midas-touch
```

You can also ask in any Claude Code session: "Use midas-touch to find busywork I could hand off." When Claude hands the job to it that way, it can't stop to ask you things, so it uses the safe defaults (nothing opt in) and lists its setup questions at the end.

### Claude.ai

1. Download the repo zip and unzip it.
2. Zip just the `midas-touch` folder from `skills/` (on a Mac, right click it and choose Compress). The zip should have the `midas-touch` folder at the top with `SKILL.md` inside.
3. In Claude.ai, open Settings, find Skills, and upload the zip. Make sure code execution is on.
4. In a chat, ask "what could I automate?"

Claude.ai can't see your computer, so Midas Touch will offer two ways in: upload your Claude.ai data export (`conversations.json`, from Settings, then Privacy, then Export data), or a ten minute chat about your week.

### ChatGPT

Download and unzip the repo, then in ChatGPT open Plugins in the sidebar, go to Skills, and upload the `skills/midas-touch` folder. The menu names move around a bit, so look for Skills if they don't match. Like Claude.ai, it works from your ChatGPT data export or a short interview about your week.

### Codex

Copy the `skills/midas-touch` folder into `~/.agents/skills/` (older Codex versions use `~/.codex/skills/`), restart Codex, and ask "use midas-touch to find busywork I could hand off." In Codex it reads your git commits, what you've already automated and, if you say yes, your shell history. It can't read Codex's own session logs yet, so it asks you a few questions to fill that gap.

## What you need

* **Python 3** to scan your history. Most Macs and Linux machines already have it. To check, run `python3 --version`. If it's missing: on a Mac run `xcode-select --install`, on Windows get it from python.org or the Microsoft Store, on Linux use your package manager.
* No Python? It still works. Midas Touch will offer the ten minute interview instead.
* No accounts, no API keys, nothing to pay for.

## Your first run

1. Start it (see above) and say something like "find busywork I could hand off."
2. It asks six short questions: what your work is, what it may look at, how far back, anything off limits, how hands on you want things, and how often it should check. Each one has a default you can accept with "yes".
3. It shows you exactly what it's about to read and waits for your OK.
4. In Claude Code you'll get a few permission prompts: running the scanner and saving your settings and report (the agent version also asks to save the scanner first, since it carries its own copy). Each prompt shows exactly what's about to happen.
5. The scan takes a second on a light history and a minute or two on a heavy one.
6. You get the list. Pick a number, and it shows you exactly what it would set up, where, and how to undo it, before it touches anything.

Your settings, its list of past suggestions and every report live in `~/.midas-touch/`.

## If something goes wrong

| What you see | What it means |
|---|---|
| `python3: command not found` | Python isn't installed. See What you need, or ask for the interview instead. |
| "No Claude Code history at ..." | You haven't used Claude Code on this computer, or your history lives somewhere else. Tell it where, or pick other sources. |
| A short list, or "not enough to go on" | There isn't much history yet. Try again after a few more weeks of work. |
| The agent doesn't show up in Claude Code | Check the file is at `~/.claude/agents/midas-touch.md`, then restart Claude Code. |
| A suggestion that's wrong for you | Say no. It's noted, and it won't come back unless the evidence grows a lot. |

## Removing it

1. Ask Midas Touch to "remove everything you set up." It reads its ledger, shows you each thing it built and where, removes what you confirm, and offers to delete its own `~/.midas-touch/` folder.
2. Delete the `midas-touch` skill folder or `~/.claude/agents/midas-touch.md`, wherever you put it.

That's everything. It doesn't install anything else.
