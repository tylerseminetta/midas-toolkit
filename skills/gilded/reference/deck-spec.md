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
| `theme` | `cobalt`, `iris`, `tide`, `studio`, `ember`, `glacier`, `midnight` (a dark navy canvas), or a path to a theme file. |
| `title` | Name of the deck, used for the browser tab. Optional. |
| `footer` | Small text at the bottom of content slides, like the company and the occasion. Optional. |
| `brand` | Optional. `logo`: a path to a PNG or JPG, shown at the top right of content slides and on the cover. `colors`: any theme color to replace, usually just `accent`; a matching set of shades is made from it. `fonts`: `{"heading": "Georgia", "body": "Arial"}` to change fonts. Only fonts every computer has work (Arial, Arial Black, Georgia, Verdana, Trebuchet MS, Tahoma); any other, and any typewriter or terminal style font like Courier or Consolas, is replaced with Arial and the proof says so. |
| `tracker` | Optional. Shows the audience where they are, on every content slide. Give a style: `"tabs"` (a progress line along the top and a row of section tabs, this one lit), `"steps"` (numbered dots joined by a line at the top right, this one a pill with its name), `"bar"` (a segmented bar along the bottom with every section named inside its segment; it takes the footer's place), `"rail"` (numbered dots down the left edge, this one larger) or `"line"` (just the progress line). The sections are the `agenda` items; with no agenda they are the kickers of the content slides in order, or give them yourself with `{"style": "steps", "sections": ["Why", "How", "Ask"]}`. `true` means the theme's own style and `false` turns it off. Left out, it's on whenever the deck has three or more sections (agenda items, or different kickers), in the theme's style: `rail` for Midnight, `bar` for Studio, `tabs` for the rest. |
| `style` | Optional. Changes how the theme looks for this deck, like `{"chrome": "pill", "kicker": "pill", "title_case": "none"}`. `chrome` is the page frame: `pill` puts the footer in a soft pill and the page number in a disc. `kicker`: `pill` sets each kicker in a tinted tag. `labels`: `cards` (the default) puts every diagram's words on a floating card joined to its shape; `plain` leaves them as loose text. `cover_art` picks the cover picture for every cover (see cover). `tracker` sets the tracker style the deck uses when the plan's `tracker` doesn't name one. |
| `slides` | The slides, in order. |

## Keys every slide can use

| Key | What it does |
|---|---|
| `layout` | Which layout to draw (below). |
| `title` | The point of the slide as a short sentence. Put one or two words in `[square brackets]` to color them. |
| `kicker` | A small label above the title, like "Why now", shown as written in bold (never spaced out capitals). Optional. |
| `subtitle` | One supporting line under the title. Optional. |
| `notes` | Speaker notes. Put cut detail, sources and photo credits here. |
| `section` | Which agenda item this slide belongs to, for the tracker: a number from 1, or the item's text. Optional: a `kicker` that matches an agenda item does the same, and so does a `section` slide's title, and slides after it stay in that section until the next match. |

Paths to images are relative to the plan file. A missing image shows as a tinted frame with an icon and a warning.

## Layouts

**cover**: the first slide. `kicker` (in a tag), `title`, `subtitle` (on a card with an accent strip), `byline` (in a pill), optional `image` (shown in a tall pill on the right), optional `dark` (true or false; the default depends on the theme). `art` picks the picture on the right: `pills` (rotated bars, the default), `rings` (an arrow ring that glows, with an `icon` in the middle and up to four `icons` on its pieces) or `tiles` (a diagonal chain of three rounded tiles holding the `icons`).

**agenda**: a dark panel with the title and a big count of the sections, beside the sections as numbered cards, staggered and floating. `kicker`, `title`, `subtitle`, `items` (up to 7). Each item is a short string, or `{"title", "text", "icon"}` to add a short line and an icon chip; the tracker uses the title. `highlight` fills one card with the accent, and `count_label` changes the word beside the count (default "Sections").

**section**: a dark divider. `number` (like "01"), `title`, `subtitle`, optional `image` for the right panel.

**statement**: one big sentence in the middle. `title`, `subtitle`, optional `dark`.

**bullets**: a title and up to five bullets. `bullets` (list), or `text` (a short paragraph) instead. Optional `image` (with `image_shape`: `rounded`, `circle` or `pill`) or `callout` (`{"value": "3x", "text": "..."}`) on the right.

**two_column**: two cards side by side. `columns`: two of `{"heading", "icon", "bullets" or "text"}`. `highlight`: 0 or 1 fills that card with the accent color. Good for before and after, problem and solution, us and them.

**stats**: up to four big numbers. `stats`: `{"value": "68%", "percent": 68, "label", "text"}`. With `percent`, the number sits in a progress ring. `highlight` picks the hero number. Add `"style": "bars"` for a bolder look: each number sits on its own floating card over a thin bar that fills to its `percent` (or a short accent line without one), with an optional `icon` chip beside the label. The `highlight` card is lifted and filled with the accent gradient.

**big_number**: one big number in a circle, like the ask or the headline result. `value`, `caption`, and up to three `items` (`{"title", "text"}`) underneath, like where the money goes.

**icon_tiles**: three to five features, each an icon in a tile. `tiles`: `{"icon", "title", "text"}`. `highlight` fills one tile with the accent color. A tile with no `icon` shows its number instead.

**process**: two to six steps as a row of arrows, each with its number and icon, labels underneath. `steps`: `{"icon", "title", "text"}`. `"style": "columns"` draws numbered columns with colored blocks at the bottom instead.

**timeline**: three to six dated moments on a line. `events`: `{"date", "title", "text"}`. `highlight` fills one dot.

**cycle**: two to six stages around a thick ring whose pieces point into each other, so it reads as turning, with a white disc in the middle. `items`: `{"icon", "title", "text"}` (the icon sits on its piece), `center` (text in the middle). `"style": "arcs"` draws thin arcs on a plate instead.

The layouts from here down to `petals` are diagrams. Their shapes are drawn as native shapes, so they stay editable in PowerPoint and Keynote, and their colors drift from the accent toward a deeper neighbor (blue toward indigo, orange toward red), one shade per piece. Most take `items`: `{"icon", "title", "text"}`, with a short `text` of one line or two. `process`, `cycle`, `timeline`, `pyramid`, `venn` and `hub` above are diagrams too.

**loop**: an infinity loop for two sides that feed each other, like plan and learn, or make and sell. Two to six `items`; the first half runs round the left loop, the rest round the right. Each piece gets a white badge with its icon. Optional `center`, a small line under the crossing.

**wave**: a journey along a wave, with stops alternating above and below the line. Three to six `items`, each in a ringed circle with its icon.

**stack**: layers stacked like plates seen from above, for a platform, a tech stack or levels that build on each other. Two to six `items`, the first on top; `icon` on the first shows on the top plate. Labels alternate left and right.

**target**: a bullseye with an arrow in it, for narrowing down: a market to a first customer, or many ideas to one goal. Two to five `items`, from the outer ring in; the last is the center. The list sits on the left.

**honeycomb**: hexagons that lock together in a zigzag, for pieces that fit together. Three to seven `items`, labels above and below.

**pillars**: tall capsules that step up and down across the slide, joined by a soft line, each with a number badge and its icon. Three to six `items`; good for steps when `process` feels too plain.

**climb**: steps that rise toward a goal, each with a big number, labels above. Three to six `items`. A step's `icon` sits level with its number; leave it out when no icon fits.

**numbered**: big numbers on floating cards, one point each, in one row of up to four or two rows of up to eight. `items`: `{"title", "text"}`. Good for rules, principles or tips.

**funnel**: stages that narrow from many to few, like visitors to buyers. Two to six `items`; add a `value` (like "22k") to print it in the stage. Labels sit on the right.

**roadmap**: a straight track across the slide, one stretch of color per milestone, with a ringed disc at each milestone holding its icon (or its number) and its card above or below, joined by a short line. Two to six `items`, each with an optional `date` (like "Q3") shown at the top of its card.

**quadrant**: a two by two grid on two axes. `quadrants`: four `{"icon", "title", "text"}`, in the order top left, top right, bottom left, bottom right. `x_axis` and `y_axis`: `{"title", "low", "high"}` (or just a title). `highlight` fills one quadrant, usually the one to act on.

**tree**: one idea branching into two to five parts, each with up to three smaller points, like an org chart or a breakdown. `root` (text or `{"title", "icon"}`), `items`: `{"icon", "title", "text", "items"}`, where the inner `items` are short strings.

**petals**: four petals around a center idea, like quarters of a flower. Exactly four `items`, and a short `center` word.

**pyramid**: three to five levels, from the top. `levels`: `{"title", "text", "label"}`; `label` is the short word inside the level, `icon` works for the top one.

**venn**: two or three overlapping circles. `sets`: `{"title", "text"}`, `center` (where they meet).

**hub**: one idea in the middle with up to ten parts around it, joined by spokes, like a product and its features or a team and its partners. `center` (`{"title", "icon"}` or just text), `items`: `{"icon", "title", "text"}` with a very short `text` (four words or so). `highlight` lights one.

**bento**: a grid of cards in mixed sizes, like a modern product page. `cards`: the first is the big hero card, then up to four smaller ones, each `{"icon", "value", "title", "text"}` (all optional but the title). With four small cards the last one is dark; `dark_card` picks another (0 for the first small card) or `null` for none.

**showcase**: text on the left and a mocked up screen on the right. `bullets` or `text`. `device`: `browser` (default) or `phone`. What's on the screen:
* `chat`: a list of `{"from": "user" or "ai", "text"}`, up to four, drawn as a chat with a message bar. Good for showing what to say to an AI tool.
* `image`: a screenshot that fills the screen.
* neither: a sketch of an app (sidebar, cards, a bar chart) with no numbers on it.
* `url`: the text in the browser's address bar.

**feature**: a poster style slide for one key idea. Text on the left, a tall dark panel in the middle, and one giant word on the right, ending in an accent dot. The word is never split: a long one runs up the slide instead. `word` (one word, best at 4 to 8 letters), `title`, `text`, up to three `items` (`{"icon", "title", "text"}`, each in a small square chip), `icon` for the panel, `label` (a short line written up the side of the panel), `badge_icon` (the accent square on the panel's edge, default arrow-right), optional `image` to fill the panel with a photo, and `side: "left"` to flip it.

**mosaic**: title and text on the left, and a cluster of one to five diamonds on the right, like a photo collage. `tiles`: `{"image"}` for a photo cut into a diamond, or `{"icon", "title"}` for a colored diamond with a short label. `fill` picks a tile's color by theme name (`accent`, `dark_bg`, `surface`) instead of the default mix. Under the text, optional `value`, `percent` and `caption` add a big number over a bar.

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

Use the file name without `.png` from the `icons` folder. Only use one that shows the item itself (see the design rules); with no `icon`, a layout shows the item's number instead. By kind:

* Business and work: award, briefcase, building-2, factory, handshake, scale, store, target, trophy, medal, wallet, piggy-bank, dollar-sign, percent, shopping-cart, package, box, truck, megaphone, ticket, flag, key, lock, shield-check
* Data and tech: chart-column, chart-line, chart-pie, database, cpu, code, cloud, network, git-branch, monitor, smartphone, tv, radio, settings, filter, search, link, zap, rocket
* People and talk: user, users, baby, heart, message-circle, mail, phone, mic, headphones, bell, graduation-cap, school, brain, eye
* Time and plans: calendar, clock, hourglass, history, route, map, map-pin, compass, layers, puzzle, lightbulb, refresh-cw, recycle, trending-up, trending-down, circle-check, circle-x, clipboard-check, file-text, book-open, scroll, newspaper, pencil, pen-tool, ruler, arrow-right
* Places and travel: house, landmark, castle, church, hospital, globe, plane, car, bus, bike, train-front, ship, sailboat, anchor, tent, mountain, footprints
* Nature and seasons: sun, moon, star, snowflake, cloud, droplet, wind, waves, thermometer, flame, leaf, sprout, flower, tree-pine, trees, tree-deciduous, tree-palm, feather, bird, fish, dog
* Making and fun: hammer, wrench, axe, swords, palette, camera, image, film, music, gift, cake, candy-cane, sparkles, gem, crown, coffee, utensils, apple, pill, stethoscope, microscope, flask-conical, atom, dumbbell, shirt, lamp

The icons are from Lucide (ISC license, see `icons/LICENSE-lucide.txt`).

## Making your own theme

Copy a file from `themes/`, rename it, and change the colors. `ramp` is six shades from light to deep, used for steps, charts and pyramids. Keep `text` readable on `bg` and `dark_text` readable on `dark_bg`. `style.shadow` can be `true` for soft shadows, `"lift"` for cards that look like they float, or `false` for a flat look with tinted cards. Light slides get two big soft circles bleeding off opposite corners, a shade off the background, so the cards feel part of the slide; set `style.backdrop` to `"none"` for a plain canvas. Any key of a plan's `style` block can go in a theme's `style` too, so a theme can set its own `kicker`, `chrome`, `cover`, `cover_art` and `tracker`.

You don't have to get every color pairing right by hand. Every build checks each piece of text and each icon against whatever is really behind it (the slide, a card, a gradient, a pill), and nudges the color just enough to read: 4.5 to 1 for body text, 3 to 1 for large titles and icons. When a light color can't get there, it switches to white or near black instead of a muddy gray. The build lists what it changed, so you can pick better theme colors if the list is long.
