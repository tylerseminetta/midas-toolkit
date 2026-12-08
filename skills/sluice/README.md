# Sluice - Web Scraper

Ask your AI for data from a public website, like prices, listings, a table or a list of articles, and get back a clean spreadsheet, gathered politely.

![Sluice turned 50 pages of book listings into one clean spreadsheet of 1000 rows](../../examples/sluice/hero.png)

**[Download sluice.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sluice.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | A public website and what you want from it, like "every book's title, price and rating from books.toscrape.com." |
|:---|:---|
| **You get back** | A CSV spreadsheet and a JSON file, every row tagged with the page it came from, plus a short note on anything skipped or stopped. |
| **Best for** | Prices, product listings, job posts, articles, directory entries and tables, from one page or hundreds. |
| **Time** | About a minute for a few pages. Bigger jobs take about 2 seconds a page, because it waits between pages on purpose. |
| **Needs** | Python 3.8 or newer, which most computers already have. Nothing to install, no keys, no accounts. |

## Get started

1. Download [sluice.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sluice.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from sluice.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Use Sluice to get every book title, price and rating from the first 3 pages of books.toscrape.com into a spreadsheet."*

books.toscrape.com is a practice site made for scraping, so it's a safe first try. If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([A site and what you want]) --> B[Check the rules]
  B --> C[Test one page]
  C --> D{Your OK past the limit}
  D --> E[Fetch, check, save]
  E --> F([Clean CSV and JSON])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **The first time, it checks it's ready and asks four quick questions:** a contact to add to its ID if you want one, how long to wait between pages, how many pages before it checks in with you, and CSV, JSON or both. "Defaults are fine" is a fine answer.
2. **It checks the rules.** It reads the site's robots.txt and stops if bots aren't allowed. For jobs over 10 pages, or anything you'll use commercially, it also reads the site's terms.
3. **It looks at one page and picks the easiest way in:** a table, data the page carries inside itself, or blocks that repeat. Only if none of those work does it reach for a browser tool.
4. **It tests on one page and shows you the first rows,** fixing anything empty or messy before the real run.
5. **It asks before going past your page limit,** which is 10 pages unless you change it. Ask for "all pages" and it tells you roughly how many there are and how long that takes.
6. **It fetches every page politely, then checks and saves the rows.** It waits between pages, removes duplicates, flags empty columns and anything that looks like personal contact details, and hands back the files with a short preview.

## See it in action

Two real runs, start to finish, on public sites that allow scraping.

**Pages of listings.** One message in: *"Use Sluice to get every book's title, price, rating and stock from books.toscrape.com into a spreadsheet. All 50 pages."* Out came `books.csv` with 1000 rows from 50 pages, in about two minutes, with no warnings.

| The site | What Sluice saved |
|:---:|:---:|
| <img src="../../examples/sluice/gallery/books-page.png" width="400" alt="The books.toscrape.com listing page with book covers, prices and ratings"> | <img src="../../examples/sluice/gallery/books-csv.png" width="400" alt="The books.csv spreadsheet with title, price, rating, stock and link columns"> |

**A table full of clutter.** One message in: *"Now grab the table of US national parks from Wikipedia: name, state, year established, area and visitors."* Out came all 64 parks from one page as `parks.csv`, without the photos, footnote marks and hidden map coordinates that fill the real table, and with area and visitors as plain numbers. The first try left the visitors column empty, because the table header is longer than it looked. Sluice flagged the empty column and the second try was clean.

| The site | What Sluice saved |
|:---:|:---:|
| <img src="../../examples/sluice/gallery/parks-page.png" width="400" alt="The Wikipedia national parks table, with photos, coordinates and long descriptions"> | <img src="../../examples/sluice/gallery/parks-csv.png" width="400" alt="The parks.csv spreadsheet with name, state, date established, area in acres and 2025 visitors"> |

The first rows of that file, exactly as saved:

| name | state | established | area_acres | visitors_2025 |
|---|---|---|---:|---:|
| Acadia | Maine | February 26, 1919 | 49071.40 | 4079318 |
| American Samoa | American Samoa | October 31, 1988 | 8256.67 | 43258 |
| Arches | Utah | November 12, 1971 | 76678.98 | 1511740 |

The full runs, with every file Sluice saved, a page built with JavaScript, and what a stop looks like: [Sluice examples](../../examples/sluice/README.md).

## Options

* **How polite it is.** It waits 2 seconds between pages on the same site by default. You can make that longer, never shorter than 1 second, and it follows a site's own crawl delay if that's longer.
* **How far it goes before checking in.** 10 pages by default. Say "all pages" or give a number to change it for one job.
* **What it saves.** CSV, JSON or both. Both by default.
* **Your contact in its ID.** Add an email or website so site owners can reach you. Leave it out and the ID still says it's Sluice and links back here.
* **Pages that need a browser.** If a page only fills in after JavaScript runs and has no data built in, it uses a browser tool if your app has one, with the same rules.
* **Your own site.** Tell it you run the site and it can skip robots.txt there. It never does that for anyone else's site.

## What it touches

* **Reads:** only the web pages the job needs, plus each site's robots.txt. Never your browser, cookies, passwords or other files.
* **Writes:** only inside a `scrapes` folder where it runs: your results, the small job files it writes for each scrape, and a one day page cache so a rerun doesn't hit the site again. If you agree during setup, it also saves your answers as `settings.json` in the skill's folder.
* **Sends over the internet:** ordinary page requests to the sites you name, with an ID that says it's Sluice and links back here, plus your contact if you choose to add one. Nothing else, nowhere else.
* **Never does without asking:** scrape more pages than you agreed to.
* **Never does at all:** log in, use your cookies, get past a paywall, solve CAPTCHAs or slip past bot checks, ignore a robots.txt that says no on someone else's site, or collect personal details about private people.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Fetches pages itself, any size of job. |
| Claude.ai | Good. If your account's code sandbox can't reach websites, Claude reads the pages with its own web tool and Sluice cleans and saves the rows. Best for smaller jobs then. |
| ChatGPT | Good for small jobs. Its code sandbox usually can't reach websites, so ChatGPT reads the pages with its browsing and Sluice cleans and saves the rows. |
| Codex | Best, once you let it use the network. Codex asks first, or you can allow it in its settings. |
| Other agents | Good. Point them at `SKILL.md`. Anything that can run Python can use it. |

### What you need

Python 3.8 or newer. Macs and most Linux machines already have it. On Windows, get it free from python.org. Claude.ai and ChatGPT bring their own. Nothing else: no packages, no API keys, no accounts. A browser tool helps with the rare page that only fills in after JavaScript runs.

### What to expect

The first time, it runs a quick check and asks its four setup questions. After that, each job is a look at the page, a one page test, then the full run. In Claude Code you'll be asked to allow things as they come up, mostly running its Python script and saving a small job file, and you can allow each for the rest of the session. A few pages take about a minute. Big jobs run at about one page every 2 seconds, so 50 pages take about two minutes. In Claude Code it installs to `~/.claude/skills/sluice`, and in Codex to `~/.agents/skills/sluice`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/sluice` with `SKILL.md` inside. |
| "robots.txt does not allow bots" | The site asked bots to stay off those pages, so Sluice stops. Look for an official download or API instead. |
| "could not reach" | Your AI's sandbox can't get to the web. It switches to reading pages with its own web tool, which suits smaller jobs. |
| "CAPTCHA or bot check" | The site wants a human. Sluice stops and won't try to get past it. |
| No rows, or an empty column | The page probably builds itself with JavaScript, or the layout changed. Ask it to look again. It tries the page's built in data, then a browser tool if it has one. |

### Remove it

Delete the `sluice` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then delete any `scrapes` folders it made where you used it. Nothing else was installed.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows: the rules, the setup questions, the steps, and notes for each app. |
| [`scripts/scrape.py`](scripts/scrape.py) | One Python script, standard library only. `check` sees what's ready, `look` describes a page, `run` scrapes from a small job file, and `save` checks and saves rows gathered another way. |
| [`README.md`](README.md) | This page. |
