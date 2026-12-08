# Watchtower - Command Center

One page on your own computer that shows what needs you first and where every project stands, in the colors and layout you pick.

![Watchtower's command center for a made up freelancer, in the Midas colorway on a laptop and Harbor light on a phone](../../examples/watchtower/hero.png)

**[Download watchtower.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/watchtower.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | One sentence, like "set up my command center," then short answers to five questions. Most answers can be "yes" or "you pick." |
|:---|:---|
| **You get back** | A single web page you can bookmark: what needs you, your focus and deadlines, every project, your everyday apps, your agent's tools and your Claude usage. |
| **Best for** | Anyone juggling several projects with an AI coding agent who wants one place to see what's unfinished. |
| **Time** | About five minutes the first time. A refresh takes a few seconds. |
| **Needs** | Python 3.8 or newer, which most Macs and Linux machines already have. Git and GitHub's `gh` make it better. |

## Get started

1. Download [watchtower.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/watchtower.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from watchtower.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Set up my command center."*

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your computer]) --> B[Check and look]
  B --> C{Your answers}
  C --> D[Save settings]
  D --> E[Build the page]
  E --> F([Your command center])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It tells you what it reads, writes and sends** before it runs anything.
2. **It checks your computer:** Python, git, GitHub's `gh`, and which agents you have. Anything missing comes with how to get it.
3. **It looks around:** your git projects, your skills, agents and connectors (names only), and the apps on your Mac.
4. **It asks five questions in one message:** your name, which projects to pin or hide, your focus and deadlines, the apps you open every day, and a colorway and layout. What it found is there as ready answers. This is the only stop.
5. **It saves your answers** to one settings file, `watchtower.json`.
6. **It builds the page, checks it and opens it,** then tells you the headline and the first thing that needs you. At the end of a first setup it asks once whether you'd like a daily refresh.

## See it in action

A real run on a made up freelancer, Jordan, with five projects: a bakery's website, a newsletter tool, a client dashboard, a portfolio and a recipe app. The projects, names and numbers are all invented. The page is the real one the skill built.

What went in: *"Set up my command center."* Then Jordan's answers: pin the bakery site, a focus of "Launch the bakery's new site before the holiday rush" with three goals and two deadlines, nine everyday links in three groups, and Midas in the Cockpit layout.

What came out: a page that leads with *"4 things need you. First up, `newsletter-tool`: Only on this computer, with no remote to back it up."* Below that are the recipe app's changes sitting uncommitted for 12 days, the bakery launch due in 2 days, and 2 commits not pushed. The build said *"5 projects, 4 things need you, 8.7M Claude tokens in 14 days."*

| Cockpit on a laptop | Bento on a phone |
|:---:|:---:|
| <img src="../../examples/watchtower/gallery/colorway-midas-dark.png" width="560" alt="Cockpit layout in Midas dark, with what needs you, the focus and the deadlines"> | <img src="../../examples/watchtower/gallery/phone-bento-harbor-light.png" width="160" alt="Bento layout in Harbor light on a phone, with the greeting, focus and number tiles"> |

Every colorway in dark and light, every layout and a full length phone view: [Watchtower examples](../../examples/watchtower/README.md).

## Options

Six colorways, each with a dark side and a light side:

| Midas, dark | Paper, light |
|:---:|:---:|
| <img src="../../examples/watchtower/gallery/colorway-midas-dark.png" width="400" alt="Midas colorway, near black with gold"> | <img src="../../examples/watchtower/gallery/colorway-paper-light.png" width="400" alt="Paper colorway, warm off white with a red accent"> |
| **Evergreen, dark** | **Harbor, light** |
| <img src="../../examples/watchtower/gallery/colorway-evergreen-dark.png" width="400" alt="Evergreen colorway, charcoal with green"> | <img src="../../examples/watchtower/gallery/colorway-harbor-light.png" width="400" alt="Harbor colorway in light, with sky blue"> |
| **Ember, dark** | **Orchid, light** |
| <img src="../../examples/watchtower/gallery/colorway-ember-dark.png" width="400" alt="Ember colorway, smoky charcoal with orange"> | <img src="../../examples/watchtower/gallery/colorway-orchid-light.png" width="400" alt="Orchid colorway in light, with lavender"> |

Four layouts:

| Cockpit | Briefing |
|:---:|:---:|
| <img src="../../examples/watchtower/gallery/layout-cockpit.png" width="400" alt="Cockpit layout: a dense grid with a top bar, a side rail and number tiles"> | <img src="../../examples/watchtower/gallery/layout-briefing.png" width="400" alt="Briefing layout: one calm column like a morning paper"> |
| **Bento** | **Console** |
| <img src="../../examples/watchtower/gallery/layout-bento.png" width="400" alt="Bento layout: one big focus tile with boxes around it"> | <img src="../../examples/watchtower/gallery/layout-console.png" width="400" alt="Console layout: monospace and flat"> |

* **The Look button** on the page switches colorway, layout and dark or light whenever you like. Your browser remembers the pick until you change the look in your settings.
* **Dark, light or automatic,** which follows your computer's setting.
* **Six modules,** all on unless you turn some off: Needs you, Focus, Projects, Launchpad, Toolbox and Claude usage.
* **Pin, hide or add projects** by folder name or path, and add work that isn't a git project, like a doc or a design file, by hand.
* **Refresh** by saying *"refresh my command center."* It uses your saved answers and never asks the questions twice.
* **Restyle** by asking, like *"make my dashboard lighter and simpler."* It backs up your settings first.
* **A daily refresh,** offered once at first setup and only set up if you say yes.
* **Claude or Codex:** the Open buttons on each project copy the command for whichever agent you use.
* **When things count:** how old uncommitted changes must be before they need you (7 days unless you change it), and how many days of usage to show (14).

## What it touches

* **Reads:** your project folders (git status and history only, never file contents), the names of your skills, agents and connectors (never their settings or keys), the apps on your Mac, and Claude Code's usage logs if you have them.
* **Writes:** files in one folder only, `~/watchtower/` unless you pick another. That's the page `index.html`, its settings `watchtower.json`, and a backup, `watchtower.json.bak`, made before any change.
* **Sends over the internet:** nothing, except asking GitHub's `gh` command for your open PRs, if it's already signed in. The page itself loads nothing from the internet.
* **Never does without asking:** set up a daily refresh, use a folder that already holds other files, or replace a page it didn't build.
* **Never does at all:** change your projects, run the fix commands it suggests (those are for you to copy), change your agent's settings, or copy tokens, keys or passwords into the page or its settings.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. It scans your projects, tools and usage and builds the page on your computer. |
| Claude.ai | Good. It can't see your computer, so it builds the page from your answers and hands you the file. No project scan or usage. |
| ChatGPT | Good. The same as Claude.ai: the page comes from your answers, with no project scan. |
| Codex | Best. Everything Claude Code gets, with Codex commands on the Open buttons. Claude usage shows only if you also use Claude Code. |
| Other coding agents | Good, if they can run commands. Point them at `SKILL.md`. |

### What you need

* **Python 3.8 or newer.** Most Macs and Linux machines have it. On a Mac, `xcode-select --install` gets you Python and git together. On Windows, get it from python.org or the Microsoft Store.
* **Git,** optional, so your projects can be scanned. Without it you can type projects in by hand.
* **GitHub's `gh`,** optional and signed in, so your open PRs show.

The skill checks all of this on the first run and tells you plainly what's missing. There's nothing to install from the internet and no account to make.

### What to expect

It says what it's about to do, checks your computer, and asks its five questions. Most builds take a few seconds. A computer with months of heavy Claude Code use can take up to a minute the first time. In Claude Code you'll be asked to allow its script to run, once for each kind of step (check, look around, build). That's expected, and allowing `python3` for the session saves clicks. In Claude Code it installs to `~/.claude/skills/watchtower`, and in Codex to `~/.agents/skills/watchtower`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude Code, the folder should be `~/.claude/skills/watchtower` with `SKILL.md` inside. |
| "Watchtower needs Python 3.8 or newer" | Install a newer Python, then try again. |
| "Template missing" | Only `SKILL.md` was copied. Install the whole zip. |
| It found 0 projects | Your code lives somewhere unusual. Tell it which folders to look in. |
| "Open PRs not checked" | That's optional. Run `gh auth login` if you want PRs to show. |
| "... already exists and wasn't built by Watchtower" | Pick another folder, or say that file can go. |
| The page looks out of date | Say "refresh my command center." The top bar says when it was last built. |

### Remove it

Delete the `watchtower` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then:

1. Delete `~/watchtower/` (or the folder you chose), which holds the page and its settings.
2. If you turned on the daily refresh, delete that scheduled task or `crontab` line.

Nothing else on your computer was changed.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, from what to tell you first to building the page and the daily refresh. |
| [`scripts/scan.py`](scripts/scan.py) | Checks your computer, finds your projects and tools, and builds the page. Standard library Python only, and it only reads until it writes the page. |
| [`templates/dashboard.html`](templates/dashboard.html) | The page itself, with every colorway and layout. The script fills in your data, and it loads nothing from the internet. |
