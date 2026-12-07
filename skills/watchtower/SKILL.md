---
name: watchtower
description: Watchtower sets up a personal command center, one dashboard page shaped around the user's own projects, tools, connectors and everyday apps, in a colorway and layout they pick. It shows what needs them first (work not committed or pushed, open PRs, deadlines), then their projects, focus, a launchpad of their apps, their agent toolbox and their Claude usage. Use when someone asks to set up, build, refresh or restyle a command center, dashboard, start page, home base, mission control or watchtower for their work, or wants one page that shows where all their projects stand.
---

# Watchtower: Command Center

Watchtower builds the user a command center: one HTML page on their own computer that shows, at a glance, what needs them and where everything stands. It finds what it can on its own, asks a few questions to fill in the rest, and writes the page in the colorway and layout they pick. It needs no server and no account. Refreshing it later takes one sentence.

It works in Claude Code, Codex and other coding agents that run commands on the computer. It also works, with less to show, in chat apps like Claude.ai and ChatGPT. The parts that only work with Claude are in their own section near the end.

## Tell the user this first

Before you run anything, tell the user in a few plain lines:

* **What it reads.** Their project folders: git status and history only, never file contents. Also the names of their skills, agents and connectors (never their settings or keys), and Claude Code's usage logs if they have any.
* **What it writes.** Only files in one folder they choose (`~/watchtower/` unless they say otherwise): the page `index.html`, its settings `watchtower.json`, and a backup `watchtower.json.bak` whenever the settings change.
* **What it changes elsewhere.** Nothing. It never edits a project or their agent's settings. A daily refresh is only set up if they say yes, and you'll say exactly what it adds.
* **What it sends over the internet.** Nothing, except asking GitHub's own `gh` tool for their open PRs, and only if `gh` is already signed in.
* **How to remove it.** Delete that folder and the skill's folder. That's all of it.

## When to use this

* The user asks to set up a command center, dashboard, start page, home base, mission control or watchtower for their projects.
* They ask to refresh it, or to change its colors, layout or what it shows.
* They want one place to see which projects have work that isn't committed or pushed.

Don't use it for charts of business data, analytics for a product, or a dashboard inside an app they are building. Those are different jobs.

## What the page shows

The page has six modules, and they're all on unless the user turns some off.

* **Needs you:** things to act on, worst first. Projects that only exist on this computer, changes sitting uncommitted for a week or more, commits not pushed, open PRs, and deadlines inside a week. Each item comes with a command to copy, which the user runs themselves.
* **Focus:** what they're working toward right now, up to three goals, and their deadlines with days left.
* **Projects:** every project with its branch, uncommitted changes, unpushed commits, last commit, open PRs, and a button that copies the command to open it in their agent.
* **Launchpad:** the apps and sites they open every day, in groups.
* **Toolbox:** their skills, slash commands, agents, connectors, plugins and scheduled tasks. It reads Claude's (see "Only in Claude"), Codex's skills in `~/.agents/skills` or `~/.codex/skills` and its connectors in `~/.codex/config.toml`, and any project's `.mcp.json`.
* **Claude usage:** tokens by day, project and model, from Claude Code's logs. This module is Claude only, so it hides itself when there are no logs.

There are six colorways, and each one has a dark side and a light side:

| Colorway | Feel |
|---|---|
| Midas | Near black with gold |
| Evergreen | Charcoal with green |
| Paper | Warm off white, ink black, a red accent |
| Harbor | Deep navy with sky blue and coral |
| Ember | Smoky charcoal with orange |
| Orchid | Plum dark and lavender light |

And there are four layouts:

| Layout | Feel |
|---|---|
| Cockpit | A dense grid with a top bar, a side rail and number tiles |
| Briefing | One calm column that reads top to bottom like a morning paper |
| Bento | One big focus tile with glanceable boxes around it |
| Console | Monospace and flat, for people who live in a terminal |

The page has a **Look** button, so the user can switch colorway, layout and dark or light whenever they like. That pick is saved in their browser until the next time the config's look changes.

## Files in this folder

* `scripts/scan.py` checks the computer, reads it and builds the page. It needs Python 3.8 or newer and uses only Python's standard library, so there's nothing to install.
* `templates/dashboard.html` is the page itself, holding every colorway and layout. The script fills in the data.
* `README.md` is the skill's page for people: how to install it, what it touches and how to remove it.

The user needs this whole folder, not only SKILL.md. The script and the template have to sit next to it.

## Steps

Run the script by its full path. It lives in `scripts/scan.py` inside this skill's folder, which is the folder this SKILL.md is in. For example: `python3 "<this skill's folder>/scripts/scan.py" --check`. Your working folder is usually the user's project, so a short relative path won't work. Use `python3`, or `python` on Windows if `python3` isn't found.

The agent may ask the user for permission before each new kind of command (check, discover, build). Say that's expected, that the script only reads until it writes the page, and that allowing `python3` for the session saves them clicks. The commands below write `scripts/scan.py` for short.

### 1. Check the computer

```
python3 scripts/scan.py --check
```

It says, in plain words, what's there and what's missing:

* **Python.** If Python itself isn't found or is too old, tell the user it's the one thing Watchtower needs, and how to get it. On a Mac, run `xcode-select --install`, which also brings git. On Windows, get it from python.org or the Microsoft Store. On Linux, use the package manager. Then stop until they have it.
* **git.** If git is missing, projects can't be scanned, but everything else still works. Offer to carry on with projects typed in by hand.
* **GitHub CLI.** If `gh` is missing or signed out, open PRs won't show. That's optional, so just mention it.
* **Template missing.** If it says the template is missing, the user copied only SKILL.md. Ask them to copy the whole folder.

### 2. Look for an existing setup

Look for `~/watchtower/watchtower.json`. If it isn't there but the user says they set one up before, ask which folder it's in.

* **If it's there and they asked for a refresh,** jump to step 6. Don't ask the questions again, and skip step 8.
* **If they want a different look or different modules,** copy the config to `watchtower.json.bak`, change those fields, and jump to step 6. Skip step 8, and afterwards just say what changed. A new look in the config replaces whatever they picked with the Look button.
* **Otherwise,** carry on.

### 3. Find what's already there

```
python3 scripts/scan.py --discover
```

The script prints JSON listing:

* the git projects it found, from the usual code folders and from the folders the user has worked in with Claude Code;
* their skills, agents, commands, plugins, scheduled tasks and connectors (names only);
* which agent commands are installed (`claude`, `codex`);
* the apps installed on a Mac.

Also look at the connectors in your own tool list, such as Gmail, Calendar or Notion. The scan can't see those. Name each by the service a person would recognize (Gmail, not a server id), and confirm with the user that these are theirs before you add them to the config's `connectors` list. Connectors the scan already found get added on their own, so don't repeat them. A service can be in both places: in `connectors`, so the toolbox lists it, and in the launchpad, if the user wants a link that opens it.

### 4. Ask a few questions, in one message

Put what you found in front of them as ready answers, so most replies can be "yes" or "you pick." Keep it to these:

1. **Name:** what should the page call them?
2. **Projects:** show the ten most recent projects found, by folder name. Ask which to pin to the top, which to hide, and whether any folder is missing. The folder name is enough for pinning and hiding.
3. **Focus:** what are they working toward right now, in one line, and why? Ask for up to three goals, and any deadlines with dates.
4. **Launchpad:** which apps and sites they open every day.
   * Suggest the web addresses of apps you saw installed and of their connectors. For example, the Gmail connector suggests `https://mail.google.com`, and an installed Figma suggests `https://www.figma.com`.
   * For anything else they name, use the service's main web address, the one they'd type to open it in a browser. If you're not sure of it, ask rather than guess.
   * Let them group the links, such as "Every day," "Build" and "Money."
5. **Look:** a colorway and a layout from the tables above, plus dark, light or matching their system. Say they can change this later with the Look button.

Turn every module on by default. Only ask about modules if they bring it up.

### 5. Write the config

Save their answers to `~/watchtower/watchtower.json`, or to a folder they name. Create the folder first if it doesn't exist.

**Never overwrite their files without asking:**

* If the folder already holds other files, ask before using it.
* If `watchtower.json` already exists, copy it to `watchtower.json.bak` before you change it.
* The script also refuses to replace an `index.html` it didn't build.

Use only these fields:

```json
{
  "name": "Sam",
  "colorway": "midas",
  "layout": "cockpit",
  "mode": "auto",
  "modules": ["needs", "focus", "projects", "launchpad", "toolbox", "usage"],
  "agent": "claude",
  "roots": ["~/code"],
  "projects": { "pin": ["shop"], "hide": ["old-thing"], "include": ["~/Desktop/side-project"] },
  "manualProjects": [{ "name": "Spring launch", "url": "https://...", "note": "Waiting on copy", "pinned": false }],
  "focus": { "title": "Ship the new checkout", "why": "Holiday traffic starts next week." },
  "goals": ["Ship checkout by Friday", "Answer the support backlog"],
  "deadlines": [{ "title": "Checkout live", "date": "2026-12-12", "project": "shop" }],
  "connectors": ["Gmail", "Google Calendar"],
  "links": [{ "name": "Gmail", "url": "https://mail.google.com", "group": "Every day" }],
  "staleDays": 7,
  "usageDays": 14,
  "maxProjects": 30
}
```

Every field is optional:

* Leave out `roots` to search the usual folders (`~/Git`, `~/Projects`, `~/code`, `~/Developer` and similar).
* `mode` is `auto`, `dark` or `light`.
* `agent` is `claude` or `codex`. It sets which command the Open buttons copy. Leave it out to use whichever is installed.
* `projects.pin` and `projects.hide` take a folder name or a full path. `projects.include` takes a path.
* `manualProjects` holds work that isn't a git repo on this computer.
* `staleDays` is how old uncommitted changes must be before they count as a risk.
* Links must start with `https://`, `http://` or `mailto:`, or be an app link starting with `slack:`, `notion:`, `obsidian:`, `vscode:` or `zoommtg:`. Anything else is dropped.

Never put tokens, passwords, keys or private notes in the config. It sits in a plain file.

### 6. Build it

```
python3 scripts/scan.py --config ~/watchtower/watchtower.json
```

It writes `index.html` next to the config and prints one line, with the project count and what needs them. Most builds take a few seconds. A computer with months of heavy Claude Code use can take up to a minute the first time.

### 7. Check it, then open it

Do this after every build, refreshes included.

* Read the line the script printed. If it says 0 projects when they have projects, their folders are somewhere unusual. Add them to `roots` or `projects.include`, then build again.
* If a number looks wrong, build again with `--print` added. The page data comes out as JSON on standard output (the one line summary goes to standard error), so you can check the module in question.
* Then open the page with `open` on a Mac, `xdg-open` on Linux or `start` on Windows.

After a first setup, tell them, briefly:

* the headline at the top of the page;
* the top item under Needs you;
* where the file lives;
* to bookmark it or set it as their browser's start page;
* to use the Look button to try other colorways and layouts;
* that saying "refresh my command center" updates it.

After a refresh, just give the new headline and the top item under Needs you.

### 8. Offer a daily refresh, at first setup only

Ask once, at the end of the first setup, whether they'd like it to refresh itself every morning. Only set it up if they say yes, and tell them exactly what you're adding and how to remove it:

* **If your agent can make scheduled tasks,** make one that runs the build command each weekday morning. Name it something like "Watchtower refresh," so it's easy to find and delete.
* **Otherwise,** give them a line to add themselves, and let them add it. On a Mac or Linux that's a `crontab` entry. On Windows it's a Task Scheduler task.

## In chat apps (Claude.ai and ChatGPT)

A chat app can't see the user's computer, so the page runs on their answers. To use it, they upload `watchtower.zip` from the repo's latest release, as its README says. Code execution needs to be turned on.

1. Tell them the "Tell the user this first" points, adjusted: in a chat app it reads only what they tell you and any connectors they let you use.
2. Ask the same questions as step 4. For projects, ask what they're working on and where each one lives, such as a GitHub link or a doc.
3. If they have connectors like Calendar or GitHub, you may read them to suggest deadlines or open PRs. Only read, and only with their OK.
4. Put their projects in `manualProjects` and their connectors in `connectors`. Write the config in the code environment.
5. Build with `python3 scripts/scan.py --config watchtower.json --no-scan --out watchtower.html`.
6. Give them the HTML file to download and open in their browser. To refresh it later, they come back to the chat with the config.

## Only in Claude

These parts depend on Claude. Everywhere else they quietly do nothing.

* **Claude usage panel:** it reads Claude Code's logs in `~/.claude/projects`. Cache reads are shown on their own, since they are cheap and would swamp the rest. Other agents' usage isn't counted.
* **Claude's side of the toolbox:** Claude Code's skills, slash commands, agents, plugins and scheduled tasks under `~/.claude`, and connectors set up for Claude Code or the Claude desktop app.
* **Scheduled refresh:** the Claude desktop app can make the scheduled task in step 8 itself.

## When something goes wrong

| What the user sees | What to do |
|---|---|
| "Watchtower needs Python 3.8 or newer" | Install a newer Python (step 1), then try again |
| "There's no config at ..." | Set it up first, or ask which folder it's in |
| "The config ... isn't valid JSON" | Fix the file, or copy `watchtower.json.bak` back over it |
| "... already exists and wasn't built by Watchtower" | Pick another folder. Only use `--force` if the user says that file can go |
| "Template missing" | The whole skill folder wasn't copied. Copy all of it |
| 0 projects | Add their code folders to `roots` or `projects.include` |
| "Open PRs not checked" | Optional. They can run `gh auth login` to see PRs |
| The page looks out of date | Build again. The top bar says when it was last built |
| The refresh command on the page stopped working | The skill folder moved. Build once from its new place and the page picks up the new command |

## Removing it

Everything Watchtower adds lives in two places, so removing it takes three steps:

1. Delete the output folder, `~/watchtower/` unless they chose another. It holds the page, the settings and any backup.
2. Delete the skill's folder from wherever they copied it.
3. If they said yes to a daily refresh, delete that scheduled task or `crontab` line too.

Nothing else on the computer was changed.

## Rules

* **Read only.** The script and you only read projects. Never run the fix commands from Needs you for the user. They're there for the user to copy.
* **Nothing leaves the computer.** The page loads nothing from the internet. The only network call is `gh pr list` when GitHub's CLI is already signed in, and `--offline` skips it.
* **No secrets.** Connector settings are read for names only. Never copy tokens, keys, headers or environment values into the config or the page. Remote URLs have user names and tokens stripped.
* **No surprises.** Back up the config before changing it, ask before using a folder that holds other files, and never pass `--force` on your own.
* **The config is the source of truth.** A refresh reads it again and never asks the questions twice. Change the config when the user changes their mind.
* **Facts come from the scan.** Don't type numbers into the config that the scan works out, such as counts, days and tokens.

## Examples

**The user says:** "Set up a command center for my projects."

**What happens:**

1. The agent says what Watchtower reads, writes and sends, then runs the check and the discovery.
2. It shows the eight projects it found, plus the eleven skills and four connectors, and asks five questions in one message.
3. The user pins two projects, picks Harbor and Bento, and adds Gmail, Linear and Vercel to the launchpad.
4. The agent writes the config, builds the page, checks it and opens it. It reports that two projects have commits that aren't pushed.

**The user says:** "Refresh my command center."

**What happens:** The agent builds with the saved config, checks the result and opens the page. It reads back the new headline and the top item under Needs you.

**The user says:** "Make my dashboard lighter and simpler."

**What happens:** The agent backs up the config, then sets `mode` to `light` and `layout` to `briefing`. It builds again and mentions that the Look button can flip it back anytime.
