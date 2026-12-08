# Design rules

These are what make a deck look like a designer made it. The script takes care of the grid, spacing, type sizes and colors. Your job is the words, the order and the layout choice for each slide.

## The story

* Open with the point. The cover title says what the deck is for, not just a name.
* A good default order: the situation, the problem, the answer, the proof, how it works, what it costs or needs, the ask, and the next step.
* Use a `section` slide to break a deck longer than about 12 slides into parts, and an `agenda` slide when there are three or more parts.
* End with a clear next step or ask, then the `closing` slide.

## Titles

* Every title is a full thought that someone could read on its own: "Churn fell by half after onboarding changed", not "Churn".
* 12 words or fewer, two lines at most.
* Color one or two key words with `[brackets]`: the number, the change, or the contrast. Never color a whole title.
* Sentence case. No full stop at the end.

## Words on the slide

* One idea per slide. If you're writing "and also", start a new slide.
* About 40 words of body text at most. Bullets: five at most, each under 12 words, each starting with the important word.
* No paragraphs on content slides. Detail, sources and anything cut goes in `notes`.
* Numbers beat adjectives: "31% of miles wasted" beats "a lot of wasted miles".
* Write plainly. Cut words like "leverage", "synergy", "robust" and "seamless".

## What makes a deck feel designed

Three versions of the same deck taught this. The one that looked plain had good words and good diagrams, but each slide was a page of boxes: a tree with bullets under each branch, a row of arrows, a grid of stat cards, all in the same weight. The two that looked designed shared these habits, and Gilded's Midnight and Studio themes are built around them:

* **One strong canvas.** A deep navy ground or a dotted one, the same from cover to close, so the deck reads as one piece. The cover picture echoes the deck's shapes (an arrow ring for a dark deck, a chain of tiles for a bright one).
* **A shape on every slide, not a layout of boxes.** A bento grid, a hub, an infinity loop, a roadmap, a big number, a honeycomb, a wave, pillars. The eye lands on the shape first and the words second.
* **More, shorter pieces.** Rewrite the content to fit the shape: six spokes with one line each read faster than three branches with two bullets each. If a piece needs a second sentence, it goes in the notes.
* **One hero per slide.** One piece is lifted and filled with the accent: the center of the hub, the big number, the tallest pillar. Everything else stays quiet.
* **Soft, rounded shapes and calm type.** Rounded cards, circles and pills, with bold sentence case titles rather than heavy capitals.
* **A tracker that fits the look.** A slim rail down the edge of a dark deck, a bar of named sections along the bottom of a bright one.
* **No diagram twice.** Each slide gets a different shape, so every slide feels like a new idea.

When in doubt, start from Midnight for a talk or a pitch and Studio for a report or explainer.

## Picking the layout

Diagrams are the standard. People remember a picture of how points relate far better than a column of them, so ask of every content slide: do these points happen in order, repeat, build on each other, narrow down, branch, or sit on two scales? If so, it's a diagram. Use a list or tiles only when the points truly have no shape, and never for more slides than the diagrams. The build warns when lists and tiles outnumber diagrams.

| The content is... | Use |
|---|---|
| one big number or result | `big_number`, or `stats` for two to four |
| a percent or share | `stats` with `percent` (a ring), or `"style": "bars"` for heavy numbers on floating cards |
| three to five features or benefits | `icon_tiles` |
| several parts of one thing, up to ten | `hub` |
| a headline figure with a few supporting facts | `bento` |
| a product, an app, or what to type into a tool | `showcase` (a browser, a phone, or a chat) |
| one key idea that deserves a poster | `feature` (one giant word beside a dark panel) |
| a few categories, or a set of photos | `mosaic` (a cluster of diamonds) |
| steps in order | `process` (arrows), `pillars` for a bolder look, or `wave` for a journey |
| plans or milestones over time | `roadmap` (a straight track with a disc at each milestone), or `timeline` |
| a funnel, or many becoming few | `funnel` |
| options rated on two scales, like effort and impact | `quadrant` |
| a breakdown, a team, or a big idea and its parts with sub points | `tree` |
| things that repeat or feed each other | `cycle`, or `loop` when there are two sides |
| stages that build toward a goal | `climb` |
| layers that build on each other | `stack` |
| narrowing down to one target | `target` |
| pieces that fit together | `honeycomb` |
| four parts of one idea | `petals` |
| rules, principles or tips | `numbered` |
| dates or milestones | `timeline` |
| levels of importance or a foundation | `pyramid` |
| overlap between groups | `venn` |
| before and after, problem and solution | `two_column` with `highlight` |
| plans, tiers or options | `columns` |
| you against alternatives | `matrix` |
| exact figures to compare | `table` |
| change over time or a comparison of amounts | `chart` (`column` or `line`), with `highlight` on the finding |
| parts of a whole, five parts or fewer | `chart` with `doughnut` |
| a customer's words | `quote` |
| people | `team` |
| one sentence to land | `statement` |
| a product, place or person to show | `image_text` |

Vary the layouts. Never put three bullet slides in a row. In a deck of eight slides or more, aim for at least one showpiece slide (`hub`, `bento`, `showcase`, `feature`, `mosaic`, `big_number` or `stats` with rings or bars) so the deck doesn't feel like a list. The infographic layouts (`cycle`, `loop`, `wave`, `stack`, `target`, `honeycomb`, `pillars`, `climb`, `petals`) make a list of short points into a picture: reach for one whenever the points have a shape, like a loop, a path, layers or a goal, and keep each point to a title and one short line.

Give a longer deck an `agenda` and a matching `kicker` on each slide. Then the tracker at the top shows the audience where they are. Give each agenda item a short line and an icon when you can; the cards look far richer than bare titles.

## No loose text

Apart from titles, every word on a slide sits on something: a card, a pill, a tile or a shape, and that card is joined to the part of the diagram it describes, by touching it or by a thin line ending in a dot. Text floating on the background reads as unfinished. The layouts do this on their own (the `labels` style is `cards` by default), so keep each label to a title and one short line, which keeps the cards small.

## Trackers

A tracker shows the audience where they are. Every deck with three or more sections gets one, in its theme's style, unless the plan turns it off. Pick the one that suits the deck:

* `tabs` for a longer deck with an agenda: the section names stay readable at the top.
* `steps` for a short deck where the current section's name is enough.
* `bar` when the bottom edge is free: every section is named, so it doubles as a table of contents.
* `rail` for dark or bold decks with wide diagrams: it sits quietly down the left edge.
* `line` when the slides are busy and a hint of progress is all you want.

## Type

* Two fonts at most: the theme's heading font and its body font. Never a typewriter or terminal style font.
* No spaced out capitals. Kickers, labels and tags are plain bold words in normal case, like "The scale", not "THE SCALE".
* Nothing smaller than 10 pt. If text has to shrink to fit, cut words instead.

## Color and emphasis

* The accent color marks the one thing to look at on each slide: the key word, the hero number, the highlighted bar, the recommended plan. Use `highlight` for that.
* Everything else stays in the theme's quiet colors.
* Dark slides (cover, agenda panel, section, quote, closing) give the deck rhythm. One every four or five slides is about right.

## Charts

* One message per chart, said in the title.
* Highlight the bar or slice that proves the title. The rest go pale on their own.
* Prefer columns for time, bars for ranking long labels, lines for trends with many points, a doughnut for a share of five parts or fewer.
* Round the numbers and set `number_format` so labels read like "$49k" or "42%".
* Never invent data. If you don't have the numbers, ask, or label the slide clearly as an example.

## Icons

An icon earns its place only when it shows the thing it sits beside. A flame for candles, a palm tree for palm fronds, a newspaper for a newspaper, a landmark for a capital. A sparkle, a star or a layers icon standing in for "something" reads as clip art and makes the slide feel generic.

* Pick the icon after the words, by asking what a person would draw for this item. If nothing in the icons folder shows it, leave the icon out. The layouts show the item's number in its place, which always fits.
* Don't reuse one icon for two items on the same slide, and don't use the same icon for every item of a list.
* On the cover, the icons should name the deck's own parts in order (one per section), not general good vibes.
* Icons need room. The build checks that every icon sits inside its shape with space on every side, and the proof names any that touch an edge.

## Sharpness

Every slide should look crisp on a 4K screen and a projector, not just a laptop.

* Text, shapes, charts and icons are drawn as vectors, so they stay sharp at any size. Nothing to do there.
* Photos and logos need enough pixels for the space they fill. The proof flags anything under 150 pixels per inch of slide as soft and under 100 as blurry. A full bleed photo needs about 2,000 pixels across; a photo in a third of the slide, about 700.
* Never make a small picture bigger to sharpen it. Ask for the original, find a larger copy, or show it smaller.
* Logos look best as SVG, or a PNG at least 600 pixels wide.
* Build with `--shots` and look at a few slides up close before the deck goes out, or hand the plan to the finishing checker in `agent.md`.

## Images

* Use photos only when they add something: the product, the team, the place, the customer.
* The script crops photos to fill their frame. Pick photos with the subject near the middle.
* Free stock photos go with a credit in the notes.
* With no photos, lean on icons, numbers and shapes. That still looks finished.

## Polishing an old deck

* Keep the person's story, order, facts and numbers. Change how it's said and shown, not what's true.
* Merge slides that repeat. Split slides that carry two ideas.
* Turn walls of text into a layout: three parallel points become `icon_tiles`, a sequence becomes `process`, a list of results becomes `stats`.
* Move everything you cut into `notes` so the speaker loses nothing.
* Tell the person what changed, with numbers: slides, words per slide, fonts.
