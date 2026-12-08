# Midas Touch - Daily Automator

Midas Touch looks at how you actually work, finds the things you keep doing by hand, and hands you a short ranked list of what your AI could take over.

![Midas Touch's ranked list of busywork to hand off, next to the message where it asks before reading anything](../../examples/midas-touch/hero.png)

**[Download midas-touch.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/midas-touch.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | Your OK to look at how you work: your Claude Code sessions and git commits, and with a yes your shell history. No history? A ten minute chat about your week. |
|:---|:---|
| **You get back** | A ranked list of up to ten things to hand off, easy wins first. Each one says what it saw, how it would run, how long setup takes and how many minutes a month it saves. |
| **Best for** | Anyone who works with an AI every day and suspects they keep asking for the same things. |
| **Time** | About five minutes, plus a minute or two of scanning on a heavy history. |
| **Needs** | Python 3 to scan your history, which most computers already have. Without it, the interview still works. |

## Get started

1. Download [midas-touch.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/midas-touch.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from midas-touch.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Find the busywork I keep doing that you could take over."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([How you work]) --> B[Quick questions]
  B --> C{Your OK}
  C --> D[Local scan]
  D --> E[Score and rank]
  E --> F([Ranked list])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **The first time, it asks six short questions:** what fills your week, what it may look at, how far back, anything off limits, how hands on you want things, and how often to check. Each has a default you can accept with "yes".
2. **It tells you exactly what it's about to read and waits for your OK.** Nothing is read before that.
3. **A small scanner on your computer counts what repeats:** the things you ask for again and again, the same commands, the same corrections, the same commits. It hides anything that looks like a password or key before your AI sees it.
4. **It scores each routine honestly:** how often it happens, how much of your time it really takes, and how long the fix takes to set up. Every number shows its math and says whether it was measured or guessed.
5. **It hands back a ranked list,** easy wins first, then big wins, then later, plus what it left out and why.
6. **You pick a number.** It shows you exactly what it would set up, where, and how to undo it, and builds only after your yes. One at a time.

## See it in action

A real test run on a made up person. Sam runs a small bakery's website and an invoicing app with Claude Code. The person, the business and the 30 days of history are all invented, and the history even has fake keys planted in it to check they stay hidden.

The words in: *"Find the busywork I keep doing that you could take over."* It asked its six questions, showed what it would read, and waited for "OK". The scan took a tenth of a second. Out came eight suggestions.

| The ranked list | Asking first, on a phone |
|:---:|:---:|
| <img src="../../examples/midas-touch/gallery/list-laptop.png" width="560" alt="The top of Midas Touch's ranked list for Sam: easy wins with what it saw, how each would run, setup time and minutes saved"> | <img src="../../examples/midas-touch/gallery/consent-phone.png" width="160" alt="Midas Touch telling Sam exactly what it will read and asking OK to go, before reading anything"> |

What it suggested, straight from that run:

| # | Routine it spotted | How it would run | Setup | Saves a month |
|---|---|---|---|---|
| 1 | "Only comment where the code isn't obvious", said on 3 days | A line in the project's CLAUDE.md | 2 min | 9 min |
| 2 | Pull, install and start the bakery site every morning, on 22 days | A shell function | 5 min | 18 min |
| 3 | "Use pnpm, not npm", said on 2 days | A line in the global CLAUDE.md | 2 min | 6 min |
| 4 | Resize new product photos, usually Thursdays | A shell function | 5 min | 12 min |
| 5 | "Run the tests and fix anything that fails", 9 times | A skill | 10 min | 14 min |
| 6 | Monday status update for the team | A scheduled task that drafts it, never sends it | 10 min | 13 min |
| 7 | Friday order totals from a spreadsheet export | A small script | 20 min | 26 min |
| 8 | Version bump, changelog and release notes | A skill with a script | 20 min | 24 min |

It left out the production deploy (it would have to stop and ask, and it saves too little), told Sam where the three hidden secrets were without showing them, and skipped the three things Sam had already automated.

The full list, what the scanner handed the AI, and the script that builds Sam's history: [Midas Touch example](../../examples/midas-touch/README.md).

## Options

* **What it looks at:** your Claude Code sessions, the `/insights` summary, what you've already automated and your git commits by default. Shell history, and calendar or email through tools you've already connected, only if you say yes.
* **How far back:** 30 days unless you pick another window.
* **Off limits:** name folders, projects or topics to skip.
* **How hands on:** use the full features of the tool you're in (skills, hooks, scheduled tasks), or keep it simple (saved prompts, reminders, plain scripts).
* **How often:** just this once, or a check every day or week that only reports what's new. A recurring check is set up like any other suggestion, after your yes.
* **Change your answers:** say *"redo my Midas Touch settings"*, or edit `~/.midas-touch/settings.md`.
* **Take something back:** say *"undo number 3"* or *"remove everything you set up"*.
* **No history to scan:** in Claude.ai or ChatGPT, upload your data export (`conversations.json`) or do the ten minute interview.

## What it touches

* **Reads:** only after your OK. In Claude Code, what you typed and the commands that ran, with dates and times; the `/insights` summary if you've run it; your git commit messages; and what you've already automated (your skills and agents, hook commands, scheduled tasks and cron jobs, plus the CLAUDE.md it would add a line to) so it never suggests something twice. With a yes, your shell history, and calendar or email subjects and timing. In Claude.ai or ChatGPT, the export you upload or your answers in the chat.
* **Writes:** a `~/.midas-touch/` folder with your settings, a ledger of what it suggested and built, and each report. In Claude Code, the agent file in `~/.claude/agents/` if you say yes to it. Nothing else until you say yes to a suggestion.
* **Sends over the internet:** nothing. The scanner is one small Python file you can read, and it makes no network calls.
* **Never does without asking:** read anything, or set up, schedule, install or change anything. Each suggestion needs its own yes, and it shows you exactly what it will create first.
* **Never does at all:** read file contents, tool output, attachments, `.env` files, keychains, password managers, SSH keys or browser data; show you a secret it found (it only says where it was); or set up anything that sends messages, spends money, deletes things or deploys on its own. Those only ever come as a draft, a reminder, or something that stops and asks first.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Reads your Claude Code sessions, git and (with a yes) shell history, and can set up skills, hooks, scheduled tasks and CLAUDE.md lines for you. |
| Claude.ai | Good. Works from your Claude.ai data export or a short interview about your week. Suggestions lean on projects, saved prompts, skills and reminders. |
| ChatGPT | Good. Same as Claude.ai, using your ChatGPT data export or the interview. |
| Codex | Good. Reads git, what you've already automated and (with a yes) shell history, then asks a few questions to fill in the rest. Suggests AGENTS.md lines, skills, scripts and aliases. |

### What you need

* **Python 3**, to scan your history. Most Macs and Linux machines already have it; check with `python3 --version`. If it's missing: on a Mac run `xcode-select --install`, on Windows get it from python.org or the Microsoft Store, on Linux use your package manager.
* No Python, or no history to scan? It still works: it offers a ten minute chat about your week instead.
* No accounts, no API keys, nothing to pay for.

### What to expect

The first time, it asks its six questions, then shows you exactly what it's about to read and waits. In Claude Code you'll see a few permission prompts: to run the scanner, to save your settings and report, and to copy the agent if you said yes to it. Each shows exactly what's about to happen. The scan takes a second on a light history and a minute or two on a heavy one. If there isn't much history yet, it says so plainly instead of padding the list. In Claude Code the skill lives in `~/.claude/skills/midas-touch/`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude Code, the folder should be `~/.claude/skills/midas-touch` with `SKILL.md` inside. |
| `python3: command not found` | Python isn't installed. See What you need, or ask for the interview instead. |
| "No Claude Code history at ..." | You haven't used Claude Code on this computer, or your history lives somewhere else. Tell it where, or pick other sources. |
| A short list, or "not enough to go on" | There isn't much history yet. Try again after a few more weeks of work. |
| A suggestion that's wrong for you | Say no. It's noted, and it won't come back unless the evidence grows a lot. |

### Remove it

1. Ask Midas Touch to *"remove everything you set up."* It reads its ledger, shows you each thing it built and where (including the agent file if you added it), removes what you confirm, and offers to delete its `~/.midas-touch/` folder.
2. Delete the `midas-touch` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT.

That's everything. It doesn't install anything else.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows: setup, asking first, scanning, scoring, the list, building on a yes, and undo. Works in any app. |
| [`agent.md`](agent.md) | The same job as a Claude Code agent, with its own copy of the scanner so it works as a single file. |
| [`scripts/scan.py`](scripts/scan.py) | The scanner. Counts what repeats in your history, hides secrets, and prints a small summary. Plain Python with nothing to install and no network calls. |
| [`README.md`](README.md) | This page. |
