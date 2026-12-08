# Gilded examples

What Gilded makes. To install it and see what it needs, go to the [skill page](../../skills/gilded).

* `hero.png`, `hero.html` and `hero-slides.png`: the picture at the top of the skill page. `hero-slides.png` holds six real slides from two test runs, a five slide history of the Christmas tree in Midnight and a proposal deck for a made up apartment developer in Studio. Render the page picture again with `.github/scripts/make_hero.sh examples/gilded/hero.html`.
* `gallery/`: the pictures on the skill page, each cropped to one slide.
  * `christmas-cover.png` and `christmas-timeline.png`: from the Christmas tree deck, built from one sentence.
  * `proposal-doc.png` and `proposal-summary.png`: the first page of the made up proposal and one of the 14 slides Gilded made from it, with a spreadsheet of housing data and the company's logo.
  * `polish-process-before.png`, `polish-process-after.png`, `polish-sales-before.png` and `polish-sales-after.png`: two slides of the bakery update below, before and after.
  * `themes.png`: the same hub slide in all seven themes.
* `waypoint-cobalt.html`: a full sample deck for a made up delivery startup. Open it in a browser and use the arrow keys, G for the grid and N for the notes.
* `waypoint.json`: the plan file that deck was built from. Build it yourself with `python3 ../../skills/gilded/scripts/gilded.py build waypoint.json -f html,pptx --sheet`, and add `--theme ember` (or iris, tide, studio) to see it in another theme.
* `midas-toolkit-sheet.png` and `midas-toolkit.json`: a deck about this toolkit that shows off the hub diagram, bento grids, browser and chat mockups, and the section tracker along the top.
* `midas-toolkit-glacier-sheet.png` and `midas-toolkit-glacier.json`: the same story in the glacier theme, with bold capital titles, heavy numbers over bars, a poster slide with one giant word, and a diamond mosaic.
* `infographics-sheet.png` and `infographics.json`: one slide for each diagram layout in the glacier theme: process arrows, the funnel, the quadrant, the roadmap, the tree, the arrow ring, the infinity loop, the wave, stacked layers, the target, the honeycomb, pillars, rising steps, big numbers on cards and petals.
* `polish-before.png` and `polish-after.png`: a messy quarterly update for a made up bakery, before and after Gilded rebuilt it in the ember theme. Four fonts became two, the busiest slide went from 88 words to 60, no slide is over 60 words, stretched photos are cropped instead, and the cut text moved into the speaker notes.

All companies, people and numbers in these examples are made up.

## Photo credits

The two photos in the bakery example come from Wikimedia Commons:

* "Two loaves of rustic sourdough bread" by Nadav Spiegelman, CC BY-SA 4.0
* "Baker woman's hands kneading bread dough" by Shixart1985, CC BY 2.0

The icons are from Lucide (ISC license).
