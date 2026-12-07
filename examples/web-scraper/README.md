# web-scraper examples

Real runs of the web-scraper skill on three public sites that allow it. Each folder has the spec the skill wrote and the CSV and JSON it saved. The JSON also holds the run details under `about`: pages, requests, the ID the scraper sent, and any reason it stopped.

| Folder | Site | What it shows | Result |
|---|---|---|---|
| `books/` | books.toscrape.com, a practice site made for scraping | Repeated blocks over many pages, cleaning prices and ratings | 1000 books from 50 pages in about 100 seconds, 2 seconds apart |
| `quotes-js/` | quotes.toscrape.com/js, the same kind of site built with JavaScript | The visible page is nearly empty, but the data ships inside the page, so no browser is needed | 100 quotes from 10 pages |
| `wikipedia-table/` | The Wikipedia list of US national parks | Pulling one table, picking columns, dropping footnote marks and hidden coordinates | 64 parks from 1 page |

To run one yourself from this folder:

```bash
cd books
python3 ../../../skills/web-scraper/scripts/scrape.py run spec.json --out books
```

The Wikipedia data comes from Wikipedia under the Creative Commons Attribution ShareAlike license, so credit Wikipedia if you share it. The two practice sites exist so people can learn scraping on them.

## What a stop looks like

When robots.txt says no, the skill stops before fetching the page:

```text
$ python3 scripts/scrape.py look "https://en.wikipedia.org/w/index.php?title=Special:Random"
robots.txt: robots.txt found and read
allowed for bots: NO, stop here
```

A missing page, an access error, a login wall or a CAPTCHA stops the run the same way, with a plain reason, and whatever rows were already collected are still saved.
