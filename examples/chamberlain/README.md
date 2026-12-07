# Chamberlain: install it, then see what you get

Chamberlain is a chief of staff for your projects. It tells you what matters today, writes your daily and weekly briefs, preps and wraps up work sessions, and keeps an eye on news and competitors. It only advises. It never changes your projects.

Pick the app you use, follow the steps, and you'll have it running in about five minutes. A real example of what it writes is at the bottom.

## Before you install: what it can touch

Chamberlain is one plain text file. You can read every word of it first: [the agent](../../agents/chamberlain.md) or [the skill](../../skills/chamberlain/SKILL.md).

Here's what it's told to do, in full:

* **It reads** the project folders you pick, only to look. It also checks the dates on Claude Code's own session files, to show when you last worked on each project. At setup, and only if you say yes, it looks for project folders near your home folder to suggest.
* **It writes** only in its own folder, `Chamberlain` in your home folder. Plain text files you can open, edit or delete any time.
* **It goes online** for research you turn on, to email you if you turn that on, and, if you use GitHub's `gh` tool, to list open pull requests on your repos. It never sends your files to anyone.
* **It never** changes, commits, pushes or deletes anything in your projects, opens secret files like `.env`, emails anyone but you, or changes your settings.

Those are instructions to the AI. What enforces them is Claude's permission prompts: nothing gets read outside the folder you're in, written, or run without Claude asking you first, unless you've chosen to always allow it.

## Claude Code

This installs Chamberlain as an agent, so Claude can hand work to it in any project.

1. **Get the file.** Pick whichever is easiest for you:
   * **Ask Claude.** Open Claude Code and paste this:
     > Install the Chamberlain agent by running exactly this command, then tell me if it worked: `mkdir -p ~/.claude/agents && curl -fsSL https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/agents/chamberlain.md -o ~/.claude/agents/chamberlain.md`

     Claude asks before it runs the command. Say yes. It downloads the file exactly as published, so nothing gets rewritten on the way.
   * **Use a terminal.** On a Mac or Linux, paste this one line:
     ```bash
     mkdir -p ~/.claude/agents && curl -fsSL https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/agents/chamberlain.md -o ~/.claude/agents/chamberlain.md
     ```
     On Windows, in PowerShell:
     ```powershell
     New-Item -ItemType Directory -Force "$HOME\.claude\agents" | Out-Null; Invoke-WebRequest https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/agents/chamberlain.md -OutFile "$HOME\.claude\agents\chamberlain.md"
     ```
   * **By hand.** Open [agents/chamberlain.md](../../agents/chamberlain.md) on GitHub and click the download button at the top right of the file. Move it into the `.claude/agents` folder in your home folder (create it if it isn't there). On a Mac that folder is hidden: in Finder press Cmd+Shift+G and type `~/.claude/agents`. On Windows it's `C:\Users\<you>\.claude\agents`. Make sure the file is named `chamberlain.md`, not `chamberlain.md.txt`.
2. **Start a new Claude Code session**, to be sure Claude has picked up the new agent.
3. **Say hi.** Type "Chamberlain, set me up". It asks a few short questions, each with a suggested answer, so you can mostly say yes. In a terminal, the smoothest way is to start Claude with `claude --agent chamberlain`, so you're talking with Chamberlain directly. In the desktop app, Claude passes its questions to you and your answers back.
4. **Expect permission prompts the first time.** Each one says what Chamberlain wants to do, and Chamberlain tells you in plain words why. During setup that's roughly:
   * looking for your project folders (only if you said yes to that),
   * creating its `Chamberlain` folder and saving four small files there,
   * running its scan script, which reads your projects' git status and dates,
   * locking that script so it can't be edited by accident.

   Choose to always allow the scan script and edits in the `Chamberlain` folder, and later runs stay quiet.
5. **Use it.** "What should I work on?", "daily brief", "brief me on <project>", "wrap up", "what's new with <competitor>". To change anything later, just tell it what changed.

**Optional: a brief every morning.** Ask Chamberlain to set up a schedule. In the Claude desktop app it walks you through a scheduled task. In a terminal it gives you a cron line to add, then asks you to run it once by hand so you know it works. Your computer has to be awake at that time.

**Optional: email.** Connect Gmail or another mail app in Claude (Settings, then Connectors) and ask Chamberlain to email your briefs. It only ever emails you, and it shows you the first one before sending.

## Claude.ai

In Claude.ai, Chamberlain can't see the folders on your computer, so you tell it what changed in plain words (or paste what `git status` says, if you use git) and it keeps your files for you to save. Briefs, research, session briefs and wrap ups all work.

1. **Make the zip.** On the [repo page](https://github.com/tylerseminetta/midas-toolkit), click the green Code button, then Download ZIP. Unzip it, open `skills`, and zip the `chamberlain` folder by itself (on a Mac, right click it and choose Compress; on Windows, right click, Send to, Compressed folder).
2. **Upload it.** In Claude.ai, open Settings, find Skills, and upload the zip. Make sure code execution is turned on.
3. **Start in a Project** so your files stay in one place. Say "Chamberlain, set me up".
4. **Save what it hands back.** At the end of a run it gives you `SETUP.md`, `PROJECTS.md` and new lines for `LOG.md`. Add them to the Project's files, replacing the old ones.

## ChatGPT

Works like Claude.ai: you tell it what changed, it hands back files to keep.

1. If your plan supports skills, make the zip as in the Claude.ai steps and add it as a skill.
2. If not, make a Project, upload `SKILL.md` and `formats.md` from the `skills/chamberlain` folder as project files, and set the Project's instructions to: "You are Chamberlain. Follow SKILL.md in this project's files." The skill is too long to paste in as instructions, so upload it as a file instead.
3. Say "Chamberlain, set me up", and save the files it hands back into the Project.

## Codex and other coding agents

1. Pick the folder that holds your projects. You'll open your agent there.
2. Copy the `skills/chamberlain` folder into your agent's skills folder inside it. For Codex, that's `.agents/skills/` in that same folder.
3. Research needs web access. Some agents, Codex included, block the network by default, so allow it in your agent's settings if you want research.
4. Open your agent in that folder and say "Chamberlain, set me up". If it can only save files inside that folder, Chamberlain keeps its own folder there and tells you.

## Updating and removing

* **Update:** get the file or folder again the same way. Your `Chamberlain` folder, with your setup and history, stays as it is. Chamberlain refreshes its scan script on its own.
* **Remove:** delete the agent file (or the skill), delete the `Chamberlain` folder, and remove any scheduled task or cron line you set up for it. If you chose always allow for any of its prompts, those rules live in your Claude Code settings: remove the ones that mention Chamberlain from `~/.claude/settings.json` or your project's `.claude/settings.local.json`. Nothing else on your computer was changed.

## If something's off

* **Claude doesn't seem to know about Chamberlain:** start a new session, and check the file is at `~/.claude/agents/chamberlain.md` with exactly that name.
* **Too many permission prompts:** choose always allow for the scan script and for edits in the `Chamberlain` folder.
* **No morning brief:** your computer may have been asleep, or the scheduled run hit a permission prompt with nobody there to answer it. Run the same command by hand once to see what it says.

## The example

A real run of Chamberlain on Monday, December 7, 2026, against a folder of made up projects for a made up solo founder named Sam.

* [SETUP.md](SETUP.md) is what Chamberlain saved after Sam's setup chat: goals, which jobs it does, weekly research topics, and how it should act.
* [monday-brief.md](monday-brief.md) is the Monday brief it wrote next, with the week ahead and one research item.

| Project | What it is | What the scan found |
| --- | --- | --- |
| Lantern Candles | An online candle shop, the main business | A preorder page committed but never pushed, and two changes sitting on `main` for 19 days, one of them a price change its rules say needs Sam's yes |
| Tide Tracker | An iPhone habit app | No remote at all, and a file uncommitted for 23 days |
| Field Notes | A newsletter | Clean and pushed |
| Maker grant | A grant application, due Friday | Not under git, budget barely started |
| Wholesale pitch | A folder added after setup | Picked up and tracked on its own |

What to notice:

* **One focus.** The grant is the only hard date this week, so it takes the focus over the main business.
* **Three strikes.** The Tide Tracker backup move had shown up in the last three briefs and reviews with no progress, so Chamberlain stopped listing it and asked once: do it, park it, or drop it.
* **Project rules ride along.** The price change is flagged as Sam's call because Lantern's own `CLAUDE.md` says so.
* **Research only when it matters.** One item made the cut. The rest of the week's news wasn't worth Sam's time, and the brief says so.
* **It changed nothing.** Every project folder was only read.
