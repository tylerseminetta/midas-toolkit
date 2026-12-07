# Watchtower - Command Center

One page on your own computer that shows what needs you and where all your projects stand: work you haven't committed or pushed, open PRs, deadlines, your focus, the apps you open every day, and the skills and connectors your agent has. You pick from six colorways and four layouts, and you end up with a page you can bookmark. See [the screenshots](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/watchtower).

## Install

1. Download [watchtower.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/watchtower.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from watchtower.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Set up my command center."*

If you'd rather install it yourself, unzip it into `~/.claude/skills/` for Claude Code or `~/.agents/skills/` for Codex, so you end up with a `watchtower` folder there. In Claude Code, start a new session after installing, since skills load when a session starts. The first time the skill runs its script, Claude Code asks before running it. That's expected.

## What you need

* Python 3.8 or newer. Most Macs and Linux machines have it already. On a Mac, `xcode-select --install` gets you Python and git together. On Windows, get it from python.org or the Microsoft Store.
* Optional: git, so your projects can be scanned. Also optional: GitHub's `gh` command, signed in, so your open PRs show.

The skill checks all of this for you on the first run and tells you plainly what's missing. There's nothing to install from the internet and no account to make.

## What it touches

* **Reads:** your project folders (git status and history only, never file contents), the names of your skills, agents and connectors (never their settings or keys), and Claude Code's usage logs if you have them.
* **Writes:** files in one folder only, `~/watchtower/` unless you pick another. That's the page `index.html`, its settings `watchtower.json`, and a backup of the settings, `watchtower.json.bak`, which your agent makes before changing them. The script won't replace a page it didn't make.
* **Sends over the internet:** nothing, except asking GitHub's `gh` command for your open PRs, if it's already signed in. The page itself loads nothing from the internet.
* **Never does without asking:** set up a daily refresh. If you say yes to one, it tells you exactly what it added and where.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything. It scans your projects, skills, connectors and usage, and builds the page on your computer. |
| Claude.ai | Builds the page from your answers and hands you the file. It can't see your computer, so there's no project scan or usage. |
| ChatGPT | Same as Claude.ai: the page comes from your answers, with no project scan. |
| Codex | Everything. The Open buttons copy a Codex command, and Claude usage shows only if you also use Claude Code. |

## Remove it

Delete the `watchtower` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then:

1. Delete `~/watchtower/` (or the folder you chose), which holds the page and its settings.
2. If you turned on the daily refresh, delete that scheduled task or `crontab` line.

That's everything.
