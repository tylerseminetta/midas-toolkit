# Sluice

A polite web scraper for your AI agent. Ask for data from a public website, like prices, listings, a table or a list of articles, and get back a clean CSV and JSON file.

This whole folder is the skill. Grab the `sluice` folder, not the files inside it. `SKILL.md` is what your agent reads. `scripts/scrape.py` does the fetching and saving.

## What you need

* Python 3.8 or newer. Macs and most Linux machines already have it. On Windows, get it free from python.org.
* Nothing else. No packages to install, no API keys, no accounts.

## Install

The quickest way to get just this folder is to download the repo and copy it out. In a terminal:

```bash
git clone --depth 1 https://github.com/tylerseminetta/midas-toolkit.git ~/midas-toolkit
```

No git? Use the green Code button on the repo page, choose Download ZIP, and unzip it. The folder you want is `skills/sluice`.

**Claude Code.** Copy the folder into your skills folder, then start a new session.

```bash
mkdir -p ~/.claude/skills && cp -R ~/midas-toolkit/skills/sluice ~/.claude/skills/
```

To use it in one project only, copy it into that project's `.claude/skills/` folder instead.

**Claude.ai.** Zip the folder so `sluice` sits at the top of the zip, then upload it in Settings, under Skills. Code execution needs to be on.

```bash
cd ~/midas-toolkit/skills && zip -r ~/Desktop/sluice.zip sluice
```

**Codex.** Copy the folder into `~/.agents/skills/` for every project, or `.agents/skills/` inside one project.

```bash
mkdir -p ~/.agents/skills && cp -R ~/midas-toolkit/skills/sluice ~/.agents/skills/
```

**ChatGPT.** If your ChatGPT app has a Skills area, add the folder or the zip above there. Its code sandbox usually can't reach websites, so Sluice reads pages with ChatGPT's browsing instead. That's fine for small jobs. For big ones, use Claude Code or Codex.

**Any other agent.** Point it at `SKILL.md`, or paste that file into its instructions.

## First run

Ask for something like:

> Use Sluice to get every book title, price and rating from books.toscrape.com into a spreadsheet.

books.toscrape.com is a practice site made for this. The first time, your agent checks that Python works, then asks four quick setup questions. "Defaults are fine" is a fine answer. Your app may ask permission to run the script with Python and to save a small job file in `scrapes/`. Those are all it needs. Expect about 7 or 8 steps for a first job.

A good result: `scrapes/books.csv` and `scrapes/books.json` in your current folder, with 1000 rows from 50 pages. That takes about 2 minutes, because Sluice waits 2 seconds between pages to be polite.

## What it touches

* **Reads** only the pages the job needs, plus each site's robots.txt.
* **Writes** only inside `scrapes/` where you run it (results, job specs and a one day page cache), plus `settings.json` in this folder if you agree during setup.
* **Sends** ordinary page requests to the sites you name, with an ID that says it's Sluice and links back here. Nothing else, nowhere else.
* **Never** logs in, gets past CAPTCHAs or bot checks, or collects personal details about private people.

## When something goes wrong

* **"robots.txt does not allow bots"**: the site asked bots to stay off those pages, so Sluice stops. Look for an official download or API instead.
* **"could not reach"**: your agent's sandbox can't get to the web. It switches to reading pages with its own web tool.
* **"CAPTCHA or bot check"**: the site wants a human. Sluice stops and won't try to get past it.
* **No rows**: the page probably builds itself with JavaScript. Your agent tries the page's built in data, then a browser tool if it has one.

## Remove it

Delete the `sluice` folder from wherever you copied it, and any `scrapes/` folders it made. Nothing else was installed.
