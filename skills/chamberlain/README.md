# Chamberlain - Chief of Staff

A chief of staff for your projects. It tells you what matters today and your top three moves, writes daily and weekly briefs (emailed on your schedule if you want), preps and wraps up your work sessions, and keeps an eye on news and competitors. It only advises. It never changes your projects.

## Install

1. Download [chamberlain.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/chamberlain.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from chamberlain.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Chamberlain, set me up."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

If it doesn't answer as Chamberlain, start a new session so your app picks up the new skill.

Setup is a short chat. It asks what you're working on, where your projects are, and what you want from it, with a suggested answer for each question so you can mostly say yes. After that, ask it things like "what should I work on?", "daily brief", "brief me on my store", "wrap up" or "what's new with my competitors?". To change anything later, tell it what changed.

## What you need

Nothing else to get started. A few extras turn on more:

* **Project tracking from your folders** needs an AI that can see your computer: Claude Code, Codex or a similar coding agent. Git helps it say more about each project but isn't required.
* **Open pull requests** show up if you have GitHub's `gh` tool installed and signed in.
* **Email briefs** need a mail app connected to your AI, like Gmail under Settings, then Connectors in Claude.
* **A brief every morning** needs your computer awake at that time, and a scheduler: the Claude desktop app's scheduled tasks, or a cron line Chamberlain writes for you.
* **Research** needs web access. Some coding agents, Codex included, block it by default; allow it in your agent's settings.

## What it touches

* **Reads:** the project folders you pick, only to look (files and git history). It also checks the dates on Claude Code's own session files, to show when you last worked on each project. At setup, and only if you say yes, it looks for project folders near your home folder to suggest.
* **Writes:** only its own folder, `Chamberlain` in your home folder. Plain text files you can open, edit or delete any time. In Claude.ai and ChatGPT it writes nothing on your computer; it hands you the files to keep.
* **Sends over the internet:** web searches for the research you turn on, email to you if you turn that on, and, if you use `gh`, a request to GitHub for your open pull requests. Like anything you do with your AI, what it reads goes to that AI to work on. It never sends your files to anyone else.
* **Never does without asking:** set up a scheduled brief, send email, add the Claude Code agent, or replace its scan script. It never changes, commits, pushes or deletes anything in your projects, opens secret files like `.env`, emails anyone but you, or changes your settings.

Those are instructions to the AI. What enforces them is your app's permission prompts: nothing gets read outside the folder you're in, written or run without your app asking you first, unless you chose to always allow it. The first time, expect prompts to look for your projects (only if you said yes), create the `Chamberlain` folder and save a few small files, run its scan script, and lock that script so nothing edits it by accident. When your app asks about the scan script or about edits in the `Chamberlain` folder, choosing the option that says not to ask again keeps later runs quiet. Scheduled runs can only run the scan, write in the `Chamberlain` folder and search the web.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything: scans your project folders, briefs, session briefs and wrap ups, research, email and scheduled briefs. Can also run as an agent. |
| Claude.ai | Briefs, research, session briefs and wrap ups from what you tell it. It can't see your folders, so you paste what changed and save the files it hands back in a Project. |
| ChatGPT | Same as Claude.ai. |
| Codex | Everything except the agent and the Claude only extras. Open Codex in the folder that holds your projects and install it there, and allow web access for research. |

## Remove it

Delete the `chamberlain` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then:

* delete `~/.claude/agents/chamberlain.md` if you added the agent;
* delete the `Chamberlain` folder in your home folder, which holds your setup and history (if your computer asks about a locked file, say yes: that's the scan script, locked so nothing edits it by accident);
* remove any scheduled task or cron line you set up for it;
* if you chose always allow for any of its prompts, remove the rules that mention Chamberlain from `~/.claude/settings.json` or your project's `.claude/settings.local.json`.

Nothing else on your computer was changed.

## If something's off

* **It doesn't seem to know about Chamberlain:** start a new session so your app picks up the skill.
* **Lots of permission prompts:** when your app asks about the scan script or about edits in the `Chamberlain` folder, choose the option that says not to ask again.
* **No morning brief:** your computer may have been asleep, or the scheduled run hit a permission prompt with nobody there to answer it. Run the same command by hand once to see what it says.

See a real Monday brief in the [example](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/chamberlain).
