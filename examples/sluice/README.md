# Sluice examples

Real runs of [Sluice](../../skills/sluice/README.md) on public sites that allow scraping. Each folder has the job file Sluice wrote, the CSV and JSON it saved, and for the first two, screenshots of the page and the result. The JSON also holds the run details under `about`: pages, requests, the ID Sluice sent, and any reason it stopped.

![Sluice turned 50 pages of book listings into one clean spreadsheet of 1000 rows](hero.png)

## Pages of listings: `books/`

What went in: *"Use Sluice to get every book's title, price, rating and stock from books.toscrape.com into a spreadsheet. All 50 pages."*

What came out: [`books.csv`](books/books.csv) and [`books.json`](books/books.json), 1000 rows from 50 pages in about two minutes, 2 seconds apart, with no warnings. The job file is [`spec.json`](books/spec.json).

| The site | What Sluice saved |
|:---:|:---:|
| <img src="books/screenshots/page.png" width="400" alt="The books.toscrape.com listing page"> | <img src="books/screenshots/csv.png" width="400" alt="The books.csv spreadsheet"> |

## A table full of clutter: `wikipedia-table/`

What went in, right after: *"Now grab the table of US national parks from Wikipedia: name, state, year established, area and visitors."*

What came out: [`parks.csv`](wikipedia-table/parks.csv) and [`parks.json`](wikipedia-table/parks.json), all 64 parks from one page. The first try left the visitors column empty because the real header is "Recreation visitors (2025)". Sluice's check flagged it, and the second try was clean. The job file is [`spec.json`](wikipedia-table/spec.json).

| The site | What Sluice saved |
|:---:|:---:|
| <img src="wikipedia-table/screenshots/page.png" width="400" alt="The Wikipedia national parks table"> | <img src="wikipedia-table/screenshots/csv.png" width="400" alt="The parks.csv spreadsheet"> |

The data comes from Wikipedia under the Creative Commons Attribution ShareAlike license, so credit Wikipedia if you share it.

## A page built with JavaScript: `quotes-js/`

quotes.toscrape.com/js shows almost nothing until JavaScript runs, but the quotes ship inside the page as data. Sluice read that data directly, with no browser, and saved [`quotes.csv`](quotes-js/quotes.csv) with 100 quotes from 10 pages. This one was run with the script and its job file, [`spec.json`](quotes-js/spec.json), not from a typed request.

## What a stop looks like

When robots.txt says no, Sluice stops before fetching the page:

```text
$ python3 scripts/scrape.py look "https://en.wikipedia.org/w/index.php?title=Special:Random"
robots.txt: robots.txt found and read
allowed for bots: NO, stop here
```

A missing page, an access error, a login wall or a CAPTCHA stops a run the same way, with a plain reason.

## How the pictures were made

The page shots are real screenshots of the live sites. The spreadsheet shots are the real CSV files above, shown as a grid, with every cell the file's own value. [`hero-shots.html`](hero-shots.html) lays the two out for the [`hero.html`](hero.html) picture at the top.

To install Sluice, see [its page](../../skills/sluice/README.md).
