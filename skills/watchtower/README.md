# Watchtower: Command Center

One page on your own computer that shows what needs you and where all your projects stand. It covers work you haven't committed or pushed, open PRs, deadlines, your focus, the apps you open every day, and the skills and connectors your agent has. You pick from six colorways and four layouts. See [the screenshots](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/watchtower).

## What you need

* An agent that can run commands on your computer: Claude Code, Codex or similar. Chat apps work too, with less to show (see below).
* Python 3.8 or newer. Most Macs and Linux machines have it already. On a Mac, `xcode-select --install` gets you Python and git together.
* Optional: git, so your projects can be scanned. Also optional: GitHub's `gh` command, signed in, so your open PRs show.

The skill checks all of this for you on the first run and tells you plainly what's missing.

## Install

Grab this whole `watchtower` folder, not just SKILL.md. Either clone the repo, or use the green Code button on GitHub to download it as a zip and unzip it.

**Claude Code:** copy the folder into `~/.claude/skills/`, so you end up with `~/.claude/skills/watchtower/SKILL.md`. That makes it work in every project. To use it in just one project, copy it into that project's `.claude/skills/` instead. Start a new session (skills load when a session starts) and say "set up my command center." Claude Code will ask before running the skill's script the first time. That's expected.

**Codex:** copy the folder into `~/.agents/skills/` (older Codex versions use `~/.codex/skills/`). Restart Codex and say "set up my command center."

**Claude.ai or ChatGPT:** zip the folder, so the zip holds `watchtower/` at the top. On a Mac, right click the folder and choose Compress. Upload it where the app adds skills, make sure code running is on, and ask for your command center. A chat app can't see your computer, so it builds the page from your answers and hands you the file.

## What it touches

* **Reads:** your project folders (git status and history only, never file contents), the names of your skills, agents and connectors (never their settings or keys), and Claude Code's usage logs if you have them.
* **Writes:** files in one folder only, `~/watchtower/` unless you pick another. That's the page `index.html`, its settings `watchtower.json`, and a backup of the settings, `watchtower.json.bak`, which your agent makes before changing them. The script won't replace a page it didn't make.
* **Sends:** nothing. The only exception is asking GitHub's `gh` command for your open PRs, if it's already signed in. The page itself loads nothing from the internet.
* **Changes elsewhere:** nothing, unless you say yes to a daily refresh. In that case it tells you exactly what it added.

## Remove it

1. Delete `~/watchtower/` (or the folder you chose).
2. Delete the `watchtower` skill folder.
3. If you turned on the daily refresh, delete that scheduled task or `crontab` line.

That's everything.
