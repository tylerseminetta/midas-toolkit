# Midas Touch - Daily Automator

Midas Touch looks at how you actually work, spots the things you keep doing by hand, and suggests the few your AI could take over. You get a short ranked list, easy wins first, with how each one would run and how much time it saves. It never sets anything up until you pick one and say yes. See a [sample list](https://github.com/tylerseminetta/midas-toolkit/blob/main/examples/midas-touch/sample-suggestions.md).

## Install

1. Download [midas-touch.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/midas-touch.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from midas-touch.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Find the busywork I keep doing that you could take over."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

In Claude Code the skill lands in `~/.claude/skills/midas-touch/`. If it doesn't show up right away, start a new session.

The first time, it asks six quick questions (what your work is, what it may look at, how far back, anything off limits, how hands on, how often to check), each with a default you can accept with "yes". Then it tells you exactly what it's about to read and waits for your OK. In Claude Code you'll see a few permission prompts: to run the scanner, to save your settings and report, and to copy the agent if you said yes to it. Each shows exactly what's about to happen. The scan takes a second on a light history and a minute or two on a heavy one.

## What you need

* **Python 3**, to scan your history. Most Macs and Linux machines already have it; check with `python3 --version`. If it's missing: on a Mac run `xcode-select --install`, on Windows get it from python.org or the Microsoft Store, on Linux use your package manager.
* No Python, or no history to scan? It still works: it offers a ten minute chat about your week instead.
* No accounts, no API keys, nothing to pay for.

## What it touches

* **Reads, only after you say OK:**
  * In Claude Code: what you typed and the commands that ran, with dates and times; the `/insights` summary if you've run it; your git commit messages; and what you've already automated (the names and descriptions of your skills and agents, your hook commands, scheduled tasks and cron jobs, plus the CLAUDE.md it would add a line to) so it never suggests something twice.
  * Only if you say yes: your shell history, and your calendar or email (subjects and timing only) if those tools are already connected.
  * In Claude.ai or ChatGPT: the data export you choose to upload (`conversations.json`), or just your answers in the chat.
  * Never: file contents, tool output, attachments, `.env` files, keychains, password managers, SSH keys or browser data.
* **Writes:** a `~/.midas-touch/` folder with your settings, a ledger of what it suggested and built, and each report. In Claude Code, the agent file in `~/.claude/agents/` if you say yes to it. Nothing else until you say yes to a suggestion.
* **Sends over the internet:** nothing. The scanner is one small Python file you can read, and it makes no network calls. It hides anything that looks like a password, key, token or email address before the AI sees it, and tells you where it found one (like "shell history, line 28") so you can clean it out.
* **Never does without asking:** read anything, or set up, schedule, install or change anything. Each suggestion needs its own yes, and it shows you exactly what it will create first. Anything that sends messages, spends money, deletes things or deploys only ever comes as a draft, a reminder, or something that stops and asks first.

## Where it works

| App | How well |
|---|---|
| Claude Code | Best. Reads your Claude Code sessions, git and (with a yes) shell history, and can set up skills, hooks, scheduled tasks and CLAUDE.md rules for you. |
| Claude.ai | Works from your Claude.ai data export or a short interview about your week. Suggestions lean on projects, saved prompts, skills and reminders. |
| ChatGPT | Same as Claude.ai, using your ChatGPT data export or the interview. |
| Codex | Reads git, what you've already automated and (with a yes) shell history, then asks a few questions to fill in the rest. Suggests AGENTS.md lines, skills, scripts and aliases. |

## Remove it

1. Ask Midas Touch to *"remove everything you set up."* It reads its ledger, shows you each thing it built and where (including the agent file if you added it), removes what you confirm, and offers to delete its `~/.midas-touch/` folder.
2. Delete the `midas-touch` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT.

That's everything. It doesn't install anything else.

## If something goes wrong

| What you see | What it means |
|---|---|
| `python3: command not found` | Python isn't installed. See What you need, or ask for the interview instead. |
| "No Claude Code history at ..." | You haven't used Claude Code on this computer, or your history lives somewhere else. Tell it where, or pick other sources. |
| A short list, or "not enough to go on" | There isn't much history yet. Try again after a few more weeks of work. |
| A suggestion that's wrong for you | Say no. It's noted, and it won't come back unless the evidence grows a lot. |
