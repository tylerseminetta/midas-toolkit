# Herald: ad campaign manager

Herald plans and runs ad campaigns for a small business on a small budget. Tell it what you sell and what you can spend, and you get a one page plan, ads ready to paste, tracking links, a launch checklist, and a weekly review that says what to keep, pause or change.

It only plans and advises. You do every click in your ad accounts yourself.

See it work on a made up business: [examples/herald](../../examples/herald/).

## What to grab

| Where you use AI | What to copy |
|---|---|
| Claude Code | this `herald` folder (simplest), or the agent file `agents/herald.md` if you want Herald locked to reading and writing files only |
| Claude.ai | this `herald` folder, zipped |
| ChatGPT | this `herald` folder, zipped |
| Codex | this `herald` folder |
| Anything else | just `SKILL.md`, uploaded as a file in a project or at the start of a chat |

To get the files, click the green Code button on the repo's main page and pick Download ZIP. Unzip it and you'll find this folder at `skills/herald` and the agent file at `agents/herald.md`. You don't need anything else from the repo.

## Install

**Claude Code, as a skill.** Copy the `herald` folder into `~/.claude/skills/` so it works in every project, or into `.claude/skills/` inside one project. Start a new session.

Or skip the download and run this in a terminal on a Mac or Linux. It puts the skill in your home folder:

```bash
mkdir -p ~/.claude/skills/herald && curl -fsSL https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/skills/herald/SKILL.md -o ~/.claude/skills/herald/SKILL.md
```

**Claude Code, as an agent.** Copy `agents/herald.md` into `~/.claude/agents/` or `.claude/agents/`, or run this:

```bash
mkdir -p ~/.claude/agents && curl -fsSL https://raw.githubusercontent.com/tylerseminetta/midas-toolkit/main/agents/herald.md -o ~/.claude/agents/herald.md
```

Then start a session with Herald in charge:

```bash
claude --agent herald
```

**Claude.ai.** Zip the `herald` folder so the zip has the folder at the top and `SKILL.md` inside it. On a Mac, right click the folder and pick Compress. On Windows, right click and pick Send to, then Compressed folder. In Claude.ai, open Settings, find Skills, and upload the zip. Code execution needs to be on.

**ChatGPT.** Zip the folder the same way. In ChatGPT, open Skills, pick Create, then Upload from your computer. Work accounts may need an admin to allow skill uploads. If your plan doesn't have skills, upload `SKILL.md` as a file in a project instead. It's too long for the custom instructions box.

**Codex.** Copy the `herald` folder into `.agents/skills/` in your project, or `~/.agents/skills/` for every project. Restart Codex if it doesn't show up.

## What it needs

Nothing to install, and no accounts beyond the AI app you already use. Web reading is optional: when it's available, Herald uses it to check your landing page and look up public benchmarks. Without it, Herald gives you a quick phone test to do instead.

## Your first run

Type something like "I want to run ads for my business" or "Help me plan a Google Ads campaign."

Herald first tells you what it reads, writes and sends. Then it asks about:

* what you sell, where, and the page ads will send people to
* your prices, profit margin and how often customers come back
* the one result you want (bookings, sales, calls, leads)
* how many new customers you can take a week
* your monthly budget and for how long
* who buys and what they say before they buy
* your offer, what you have set up already, and what you've tried

Then it offers a few choices: how often to review, how you'll bring results in, how bold to be, and extras like video scripts or a free channels plan. Plan on about ten minutes of questions. Then it writes the plan.

A good first plan has the math showing what a customer is worth and what you can pay for one, a pass or fix on five readiness checks, one or two channels with the reasons the others lost, every ad written out, a tracking link for every ad, rules for when to pause or scale, and a numbered launch checklist. See the [example plan](../../examples/herald/ads/plan.md).

In Claude Code you'll see a permission prompt the first time Herald writes a file or opens a web page, unless you've already allowed those. Say yes to file writes in the `ads/` folder. Web pages are up to you.

## What it reads, writes and sends

* **Reads:** the files in your `ads/` folder, and any export, screenshot or notes you give it.
* **Writes:** only inside an `ads/` folder in your project. In chat apps that can't save files, it hands you each file to save yourself.
* **Sends:** only web searches and public pages it chooses to read. Never your numbers, your customers or your files.
* **Never:** spends money, launches or changes ads, logs into ad accounts, or asks for a password. The Claude Code agent version can't even reach a browser or an ad account connector, because its tools don't include them.

There are no scripts, no keys and nothing hidden. `SKILL.md` is plain text you can read in one sitting.

## If something goes wrong

* **Herald doesn't show up.** Check that the folder is named `herald` and that `SKILL.md` is directly inside it, not one folder deeper. Then start a new session.
* **ChatGPT or Claude.ai won't accept the zip.** Zip the folder itself, not its contents, so the zip opens to a `herald` folder.
* **It can't read your export.** Paste the numbers into the chat, or send a screenshot.
* **The numbers look wrong.** Ask Herald to show its working. It shows every calculation in a table, so you can check each step.
* **It forgot your business.** In chat apps, make sure the files it handed you are saved in the project. In Claude Code, check that the `ads/` folder is in the project you opened.

## Remove it

Delete the `herald` folder (or `herald.md` from your agents folder). In Claude.ai or ChatGPT, delete it from your Skills list. Your `ads/` folder is yours to keep or delete. Herald leaves nothing anywhere else.
