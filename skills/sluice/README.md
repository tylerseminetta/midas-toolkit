# Sluice - Web Scraper

Ask your AI for data from a public website, like prices, listings, a table or a list of articles, and get back a clean spreadsheet (CSV) and a JSON file. It's polite by default: it checks each site's robots.txt, waits between pages and stops at logins and CAPTCHAs.

## Install

1. Download [sluice.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sluice.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from sluice.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Use Sluice to get every book title, price and rating from the first 3 pages of books.toscrape.com into a spreadsheet."*

books.toscrape.com is a practice site made for scraping. The first time, your AI checks that everything's ready and asks four quick setup questions. "Defaults are fine" is a fine answer. A good first result is a spreadsheet with 60 books, in a `scrapes` folder, in under a minute.

## What you need

Python 3.8 or newer. Macs and most Linux machines already have it. On Windows, get it free from python.org. Claude.ai and ChatGPT bring their own. Nothing else: no packages to install, no API keys, no accounts.

## What it touches

* **Reads:** only the web pages the job needs, plus each site's robots.txt. Never your browser, cookies, passwords or other files.
* **Writes:** only inside a `scrapes` folder where it runs: your results, the small job files it writes for each scrape, and a one day page cache so a rerun doesn't hit the site again. If you agree during setup, it also saves your answers as `settings.json` in the skill's folder.
* **Sends over the internet:** ordinary page requests to the sites you name, with an ID that says it's Sluice and links back here, plus your contact if you choose to add one. Nothing else, nowhere else.
* **Never does without asking:** scrape more pages than you agreed to. And it never logs in, gets past CAPTCHAs or bot checks, or collects personal details about private people, even if asked.

## Where it works

| App | How well |
|---|---|
| Claude Code | Fully. Fetches pages itself, any size of job. |
| Claude.ai | Well. If your account's code sandbox can't reach websites, Claude reads the pages with its own web tool and Sluice cleans and saves the rows. Best for smaller jobs then. |
| ChatGPT | For small jobs. Its code sandbox usually can't reach websites, so ChatGPT reads the pages with its browsing and Sluice cleans and saves the rows. |
| Codex | Fully, once you let it use the network. Codex asks first, or you can allow it in its settings. |

## If something goes wrong

* **"robots.txt does not allow bots":** the site asked bots to stay off those pages, so Sluice stops. Look for an official download or API instead.
* **"could not reach":** your AI's sandbox can't get to the web. It switches to reading pages with its own web tool.
* **"CAPTCHA or bot check":** the site wants a human. Sluice stops and won't try to get past it.
* **No rows:** the page probably builds itself with JavaScript. Your AI tries the data built into the page, then a browser tool if it has one.

## Remove it

Delete the `sluice` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then delete any `scrapes` folders it made where you used it. Nothing else was installed.

See it in action: [examples](../../examples/sluice).
