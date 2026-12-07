# The plan file (deck.json)

A deck is one JSON file. The script reads it and draws every slide the same way in HTML and PowerPoint, so you only ever edit this file.

```json
{
  "theme": "cobalt",
  "title": "Waypoint seed deck",
  "footer": "Waypoint  |  Seed round 2027",
  "brand": {"logo": "images/logo.png", "colors": {"accent": "#0B5FFF"}},
  "slides": [
    {"layout": "cover", "kicker": "Waypoint", "title": "Same day delivery, [without the chaos]",
     "subtitle": "Route planning for small delivery fleets", "byline": "January 2027"},
    {"layout": "stats", "title": "Bad routes cost fleets [real money]", "stats": [
      {"value": "31%", "percent": 31, "label": "Wasted miles", "text": "Extra distance on hand planned routes"}
    ], "notes": "Survey of 140 fleets."}
  ]
}
```

## Top level

| Key | What it does |
|---|---|
| `theme` | `cobalt`, `iris`, `tide`, `studio`, `ember`, or a path to a theme file. |
| `title` | Name of the deck, used for the browser tab. Optional. |
| `footer` | Small text at the bottom of content slides, like the company and the occasion. Optional. |
| `brand` | Optional. `logo`: a path to a PNG or JPG, shown at the top right of content slides and on the cover. `colors`: any theme color to replace, usually just `accent`; a matching set of shades is made from it. `fonts`: `{"heading": "Georgia", "body": "Arial"}` to change fonts, but stay with fonts every computer has (Arial, Georgia, Verdana, Trebuchet MS, Tahoma). |
| `slides` | The slides, in order. |

## Keys every slide can use

| Key | What it does |
|---|---|
| `layout` | Which layout to draw (below). |
| `title` | The point of the slide as a short sentence. Put one or two words in `[square brackets]` to color them. |
| `kicker` | A small label above the title, like "WHY NOW". Optional. |
| `subtitle` | One supporting line under the title. Optional. |
| `notes` | Speaker notes. Put cut detail, sources and photo credits here. |

Paths to images are relative to the plan file. A missing image shows as a tinted frame with an icon and a warning.

## Layouts

**cover**: the first slide. `kicker`, `title`, `subtitle`, `byline`, optional `image` (shown in a tall pill on the right), optional `dark` (true or false; the default depends on the theme).

**agenda**: a dark panel with the title, and a numbered list. `title`, `subtitle`, `items` (up to 7 short strings).

**section**: a dark divider. `number` (like "01"), `title`, `subtitle`, optional `image` for the right panel.

**statement**: one big sentence in the middle. `title`, `subtitle`, optional `dark`.

**bullets**: a title and up to five bullets. `bullets` (list), or `text` (a short paragraph) instead. Optional `image` (with `image_shape`: `rounded`, `circle` or `pill`) or `callout` (`{"value": "3x", "text": "..."}`) on the right.

**two_column**: two cards side by side. `columns`: two of `{"heading", "icon", "bullets" or "text"}`. `highlight`: 0 or 1 fills that card with the accent color. Good for before and after, problem and solution, us and them.

**stats**: up to four big numbers. `stats`: `{"value": "68%", "percent": 68, "label", "text"}`. With `percent`, the number sits in a progress ring. `highlight` picks the hero number.

**big_number**: one big number in a circle, like the ask or the headline result. `value`, `caption`, and up to three `items` (`{"title", "text"}`) underneath, like where the money goes.

**icon_tiles**: three to five features, each an icon in a tile. `tiles`: `{"icon", "title", "text"}`. `highlight` fills one tile with the accent color.

**process**: three to six numbered steps in columns, with colored blocks at the bottom. `steps`: `{"icon", "title", "text"}`.

**timeline**: three to six dated moments on a line. `events`: `{"date", "title", "text"}`. `highlight` fills one dot.

**cycle**: two to six stages around a ring. `items`: `{"icon", "title", "text"}`, `center` (text in the middle).

**pyramid**: three to five levels, from the top. `levels`: `{"title", "text", "label"}`; `label` is the short word inside the level, `icon` works for the top one.

**venn**: two or three overlapping circles. `sets`: `{"title", "text"}`, `center` (where they meet).

**chart**: a real chart, editable in PowerPoint. `chart`: `{"type", "categories", "series", "highlight", "number_format"}`.
* `type`: `column`, `bar`, `line`, `pie`, `doughnut` or `stacked`.
* `series`: a list of `{"name", "values"}`. Use one series when you can.
* `highlight`: the index of the one bar or slice to color; the rest go pale. Use it to point at the finding.
* `number_format`: how labels look, in spreadsheet style: `"$"0"k"`, `0%` (values like 0.42), `0.0`, `#,##0`.
* `takeaway`: optional side card `{"value": "$49k", "text": "..."}` that states the finding. It can sit in the slide or inside `chart`.

**table**: a clean table. `columns` (header names), `rows` (lists of cells), `highlight_column` (index), `first_column_width` (inches, optional). Put a cell's key figure in `[brackets]` to color it. Keep it to about six rows and six columns.

**columns**: two to four options or plans side by side, like pricing. `columns`: `{"title", "value", "features" (list), "note"}`. `highlight` raises one.

**matrix**: a comparison grid. `columns` (the options), `rows`: `{"label", "values"}` where each value is `true` (dot), `false` (ring), or short text. `highlight` shades one column, usually yours.

**image_text**: a photo and text. `image`, `image_shape` (`full` for half the slide, or `rounded`, `circle`, `pill`), `side` (`right` or `left`, where the photo goes), `text` or `bullets`, `icon` (shown if the photo is missing).

**team**: two to five people. `people`: `{"name", "role", "text", "photo"}`. No photo shows their initials in a colored circle.

**quote**: a big quote. `quote` (brackets color words), `author`, `role`, optional `image` (a round photo), `dark` (default true).

**closing**: the last slide. `title` (default "Thank [you]"), `subtitle`, `contact` (list of lines), optional `image`.

## Icons

Use the file name without `.png` from the `icons` folder: award, bell, book-open, box, brain, briefcase, building-2, calendar, chart-column, chart-line, chart-pie, circle-check, circle-x, clipboard-check, clock, cloud, code, compass, cpu, crown, database, dollar-sign, eye, file-text, filter, flag, gem, gift, git-branch, globe, graduation-cap, handshake, heart, hourglass, house, layers, leaf, lightbulb, link, lock, mail, map-pin, megaphone, message-circle, monitor, network, package, percent, phone, piggy-bank, puzzle, refresh-cw, rocket, route, scale, search, settings, shield-check, shopping-cart, smartphone, sparkles, star, target, trending-down, trending-up, trophy, truck, user, users, wallet, wrench, zap, arrow-right.

The icons are from Lucide (ISC license, see `icons/LICENSE-lucide.txt`).

## Making your own theme

Copy a file from `themes/`, rename it, and change the colors. `ramp` is six shades from light to deep, used for steps, charts and pyramids. Keep `text` readable on `bg` and `dark_text` readable on `dark_bg`; the script darkens the accent for text automatically when it is too light to read.
