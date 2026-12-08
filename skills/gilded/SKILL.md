---
name: gilded
description: Builds a polished slide deck from a topic, outline, notes or document, or restyles and tightens an existing deck, then exports it as PowerPoint (.pptx), PDF or HTML. Use it when someone asks for a deck, slides, a presentation or a pitch deck, wants a PowerPoint or Google Slides file, or wants an old deck cleaned up, redesigned, made consistent, shortened or put on brand. Ships seven themes, five trackers, about forty layouts (mostly diagrams: funnels, roadmaps, trees, quadrants, loops, stacks, targets, honeycombs) and free icons, and only uses fonts that are already on every computer.
---

# Gilded: deck builder and polisher

Gilded turns a topic, notes or an old deck into a deck that looks designed: one idea per slide, short titles that say the point, big numbers, icons, charts and plenty of white space. You build the deck once from a small plan file, look at it, change it, and only then export it to the file the person wants.

Everything runs from one Python script in `scripts/`. The HTML preview needs nothing but Python. PowerPoint export needs `python-pptx`, and photos and icons look best with `Pillow`.

Paths in this file are relative to the skill's own folder. From the person's project, run the script by its full path, for example `python3 ~/.claude/skills/gilded/scripts/gilded.py`, or wherever this folder is installed. On Windows, use `python` or `py` in place of `python3`.

## When to use this

* The person asks for a deck, slides, a presentation, a pitch deck, a keynote or a slide version of a document.
* The person shares a .pptx and asks to clean it up, redesign it, restyle it, shorten it, make it consistent or put it on brand.
* The person wants a deck in PowerPoint, Google Slides, Keynote, PDF or HTML.

Don't use it for a one page document, a poster, a spreadsheet chart on its own, or for editing a single detail in a deck when the person wants everything else left exactly as it is.

## The flow

1. Ask once, briefly (below). Skip anything the person already told you.
2. Write the plan file (`deck.json`) using the writing rules.
3. Build the preview, look at it yourself, fix problems.
4. Show the person the deck and take their changes.
5. Ask which file they want, then export it.

### 1. Ask once

Send one short message with every open question and a default for each, so the person can answer in a line or just say "go". Leave out anything already answered. For example:

> Happy to build this. A few quick things, or just say go and I'll use the defaults:
> 1. Who is it for, and what should they think or do afterwards? (default: a general business audience)
> 2. Roughly how many slides? (default: 10 to 12)
> 3. Look: Midnight (bold and dark) or Studio (a bright infographic look on a dotted canvas), or Cobalt, Iris, Tide, Ember or Glacier, or send your logo or brand colors (default: Midnight for a talk or pitch, Studio for a report or explainer)
> 4. Photos: yours, free stock photos, or none and I'll use icons and shapes (default: icons and shapes)

If they ask to polish an existing deck, ask only about the look and anything that must stay. Never ask about the file type yet; that comes at the end.

If they say to skip the questions or use the defaults, skip them: pick the theme yourself and go straight to the plan. If they already named a file type, export it right after you check the preview, and list what you assumed and any placeholders when you hand it over.

Theme guide (run `python3 scripts/gilded.py themes` for the full list):

Midnight and Studio are the two to reach for first. They give a deck one strong look from cover to close, and their defaults already pick the cover picture, the tracker and the label style that suit them.

| Theme | Feels like | Good for |
|---|---|---|
| midnight | deep navy canvas, glowing color, raised cards, an arrow ring cover and a rail tracker | keynotes, pitches, launches, anything shown on a big screen |
| studio | dotted canvas, black and electric blue, tag kickers, a tiles cover and a bar tracker | reports, explainers, brand and creative work, infographics |
| cobalt | light gray, cobalt blue, crisp | pitch decks, strategy, product, sales |
| iris | white and periwinkle, charcoal feature slides | company overviews, plans, team and culture |
| tide | navy fading into teal, calm | reports, finance, operations, anything with tables |
| ember | cream and terracotta with serif titles | stories, talks, nonprofits, education |
| glacier | bold capital titles, white and bright sky blue, square edges | launches, agencies, tech and creative pitches |

If they send a logo, run `python3 scripts/gilded.py brand path/to/logo.png` to get a suggested accent color, then put it in the plan file's `brand` block. If they give hex colors, use them directly.

### 2. Write the plan file

Write `deck.json` in the working folder. The format and every layout are in [reference/deck-spec.md](reference/deck-spec.md). Read it before your first deck. The writing and design rules are in [reference/design-rules.md](reference/design-rules.md). Read it too; it is what makes the result look professional.

The short version:

* One idea per slide. Two ideas means two slides.
* Titles say the point as a sentence, in 12 words or fewer: "Revenue grew [4x] in six months", not "Revenue". Wrap one or two key words in square brackets to color them.
* About 40 words of body text at most, five bullets at most, each under 12 words. Extra detail goes in `notes`, so nothing is lost.
* Draw it, don't list it. Most points have a shape, so most content slides should be diagrams: steps become `process`, `pillars` or `wave`, a repeating loop becomes `cycle` or `loop`, parts of one thing become `hub`, `honeycomb` or `petals`, layers become `stack` or `pyramid`, narrowing down becomes `funnel` or `target`, options on two scales become `quadrant`, a breakdown or a team becomes `tree`, plans over time become `roadmap` or `timeline`, and data becomes `chart`. A number becomes `stats` or `big_number`.
* Keep `bullets`, `icon_tiles`, `columns`, `two_column` and `numbered` for points that truly have no shape, and use them for no more slides than the diagrams. The build warns when lists and tiles outnumber diagrams.
* Never invent numbers, quotes, names or logos. If a slide needs data you don't have, ask, or mark it plainly as a placeholder in round brackets, like (Your name), and tell the person. Square brackets would color the words instead.
* Vary the layouts. Never put two list or tile slides in a row, and use at least one showpiece (`hub`, `bento`, `showcase`, `feature` or `mosaic`) in a longer deck.
* Icons only where they fit: one that shows the item itself (a flame for candles, a newspaper for a newspaper), never a sparkle or star as filler. When nothing fits, leave `icon` out and the layout shows the item's number.
* No loose text. Apart from titles, every word sits on a card, pill or shape joined to the part of the diagram it describes. The layouts do this on their own, so keep each label to a title and one short line.
* Every deck with three or more sections gets a tracker on its own, in the theme's style, so the audience knows where they are. Pick another with `"tracker": "tabs"`, `"steps"`, `"bar"`, `"rail"` or `"line"`, or turn it off with `false`. Its sections are the `agenda` items, or the slides' kickers when there is no agenda, so give each content slide a short kicker that names its section. For a deck of eight slides or more, add an `agenda` too.
* Make each slide a shape, not a page of boxes. Rewrite the content into more, shorter pieces (six spokes of one line each beat three branches of two bullets each), give the slide one hero piece in the accent, and don't use the same diagram twice in a deck. The design rules explain why this is what makes a deck feel designed.

### 3. Build the preview and check it

```bash
python3 scripts/gilded.py build deck.json --sheet
```

This writes `deck.html` (the preview) and, when headless Chrome is available, `deck-sheet.png`, a contact sheet of every slide. Read the warnings it prints: text that may overflow, missing images, unknown icons or layouts. Fix them in `deck.json` and build again. Every build ends with a proof of fonts, colors, sharpness and layouts. Read it every time, and fix what it flags before you show the deck:

* **Fonts**: only the theme's two fonts, never a typewriter or terminal style font, and never spaced out capitals. Anything else is swapped or removed on its own, and the proof says where. Text under 10 pt is flagged: cut words so it can be bigger.
* **Colors**: every text and icon is checked against what sits behind it and fixed if it would be hard to read. Orange and yellow are deepened toward red, never toward brown. Shapes that vanish into what is behind them, and fills that turn muddy brown, are flagged. If you set brand colors, a long list of fixes means the colors fight each other, so pick a deeper or lighter accent.
* **Sharpness**: text, shapes, charts and icons are vectors in the HTML and PDF, and icons in the .pptx are drawn big enough to stay crisp. Every photo and logo is checked for how many of its pixels land on each inch of the slide: under 150 is flagged as soft, under 100 as blurry. Ask for a bigger original or show it smaller; never make a picture bigger to sharpen it.
* **Icons**: every icon is checked for room inside the shape it sits on; any that touch an edge are named.
* **Layouts**: how many content slides draw a diagram. The standard is at least half, and in practice most; the proof warns below that and names the diagram to use.

Then look at the slides, either the contact sheet or the HTML, and check:

* Nothing overlaps, runs off the slide or sits too close to an edge.
* Every slide has one clear focal point, and the accent color marks only that.
* Titles are short and say the point. The deck tells a story from start to finish.
* No slide is crowded. If one is, split it or move detail into notes.
* Everything is sharp. Add `--shots` to the build to save every slide as its own 2560 by 1440 image, and look at a few up close: icons, photos, thin lines and the edges of shapes should be crisp. [agent.md](agent.md) is a finishing checker that does this whole pass for you, and also checks every icon fits its item and has room in its shape: hand it the plan file before the deck goes out, or load it as a helper if your app supports them.

### 4. Show it and take changes

Give the person the HTML preview (see "Seeing the deck" below) and a short summary: how many slides, the theme, and anything you assumed or left as a placeholder. Make their changes in `deck.json` and rebuild. Keep going until they're happy.

### 5. Export

Ask which file they want, unless they already said:

* **PowerPoint (.pptx)**: editable everywhere. Also the right choice for Google Slides (File, Import slides) and Keynote (just open it).
* **PDF**: for sending or printing.
* **HTML**: a single file that plays in any browser, with G for the grid and N for speaker notes.

```bash
python3 scripts/gilded.py build deck.json -f pptx        # or pdf, html, or several: -f pptx,pdf
```

Hand over the file and say where it is. If the PDF step reports it can't run here, give them the .pptx or the HTML and tell them how to save it as a PDF (in a browser: Print, then Save as PDF).

## Polishing an existing deck

1. Read the old deck:

   ```bash
   python3 scripts/extract_deck.py old.pptx -o old_deck
   ```

   This writes `old_deck/content.json` with every slide's text, tables, chart data, notes and pictures (saved as files), and prints a short audit: word counts, font sizes, fonts and colors used, and crowded slides.

2. Write a new `deck.json` from it. Keep the person's story, facts, numbers and order. Tighten the words using the design rules, move what you cut into `notes`, give each slide an action title, and choose a layout that fits each slide's content. Reuse their pictures from `old_deck/images/`. Use their brand colors when they have them (the audit lists the deck's main colors), or the theme they picked.

3. Build, check and show it as above. Tell them in a few lines what changed: for example "14 slides became 12, average words per slide went from 86 to 31, three fonts became one, the cut text is in the speaker notes".

4. Export to the format they want.

If the person needs their company template kept exactly (master slides, footer, legal text), say that Gilded rebuilds decks in its own themes, and offer to match their colors and logo instead.

## Images

* **Their photos**: put the paths in the plan file. Photos are cropped to fill their frame, never stretched.
* **Free stock photos**: only if they ask. Search a free source such as Openverse, Unsplash or Pexels for photos that are free to use, download the ones you pick into an `images` folder, and add the photographer and source to that slide's notes. If the internet isn't reachable from where you're running, say so and use icons and shapes instead.
* **No photos**: the layouts use icons and shapes, and a missing photo shows as a tinted frame with an icon, so the deck still looks finished.

## Seeing the deck (this part depends on the app)

The core steps above work in any agent that can run Python. How the person views the preview differs:

* **Claude.ai**: share `deck.html` as a file so it opens in the preview panel, and also share the contact sheet image if one was made.
* **Claude Code**: open `deck.html` in the browser (`open deck.html` on a Mac, `start deck.html` on Windows, `xdg-open deck.html` on Linux), or show it in the app's preview pane when there is one. Look at `deck-sheet.png` yourself to check the slides.
* **ChatGPT, Codex and other agents**: give a download link to `deck.html` (and the contact sheet image when there is one) and say to open it in a browser. If nothing can be shown inline, describe the deck slide by slide in a few words.

## The agent, offered once (Claude Code only)

This folder also holds `agent.md`, the finishing checker, as a Claude Code agent. The first time you show someone a deck in Claude Code (you have a shell and a `~/.claude` folder), check whether `~/.claude/agents/gilded.md` exists and whether this folder holds a file called `.agent-answer`:

* **Neither there:** offer once, in a line or two: "Want me to add Gilded's finishing checker as a Claude Code agent? It looks over a finished deck slide by slide in its own space. It's one file, copied from this skill." On yes, run `mkdir -p ~/.claude/agents && cp "<this skill's folder>/agent.md" ~/.claude/agents/gilded.md` and say it's ready from their next session. On no, carry on: this skill does the whole job by itself. Either way, write `added` or `declined` into `.agent-answer` in this folder so you never ask again.
* **There, but different from `agent.md`** (the skill was updated): say so once and offer to copy the new one over. Never copy without a yes.

## Setup and troubleshooting

Run this first in a new place, or whenever something fails:

```bash
python3 scripts/gilded.py doctor
```

It says what's installed, what's missing, what each missing piece is for, and the exact command to install it. Nothing is installed on its own. Ask the person before installing anything. In Claude.ai and ChatGPT, python-pptx and Pillow are usually already there.

| Piece | Needed for | Install |
|---|---|---|
| Python 3.9 or newer | everything | python.org |
| python-pptx | PowerPoint export and reading old decks | `pip install python-pptx` |
| Pillow | icons in theme colors, photo cropping, text fitting, the brand command | `pip install Pillow` |
| Chrome, Edge or Chromium | PDF export and the contact sheet | usually already on the computer |
| LibreOffice | PDF export when there is no Chrome | libreoffice.org (optional) |

If a piece is missing, keep going with what works: a build still makes the HTML, the PDF and the contact sheet, and says plainly that it skipped the .pptx. Offer the install once, with what it's for.

If pip refuses with "externally managed environment" (Homebrew Python on a Mac does this), make a private environment in the person's home folder, with their yes, and use its Python for every Gilded command from then on, not just the doctor:

```bash
python3 -m venv ~/.gilded-env
~/.gilded-env/bin/pip install python-pptx Pillow
~/.gilded-env/bin/python scripts/gilded.py doctor
```

It takes a few seconds and touches nothing else on the computer. When everything is ready, `doctor` prints the exact Python and script path to use. To remove it later, delete the `~/.gilded-env` folder. Installing and removing the skill itself is covered in README.md.

Common problems:

* **No PDF or contact sheet**: no Chrome, Edge or LibreOffice was found. Give the .pptx or the HTML, and tell the person they can print the HTML to PDF from any browser.
* **Fonts look different in PowerPoint**: the themes only use Arial, Arial Black, Georgia, Verdana, Trebuchet MS and Tahoma, which every Mac and Windows computer has. On Linux, the Liberation and DejaVu fonts stand in.
* **Keynote opens a blank window or nothing**: some Keynote versions refuse .pptx files that have speaker notes. Build a copy for Keynote with `--no-notes`, or open the PDF.

## What it reads, writes and sends

* **Reads** only the files you point it at: the plan file, pictures, a logo, an old deck.
* **Writes** only the deck files next to the plan file (or where `-o` says), plus small cached icons and crops in the system temp folder. In Claude Code, with the person's yes, it also copies `agent.md` to `~/.claude/agents/gilded.md`.
* **Sends nothing** over the internet. The scripts make no network calls. The only time anything is downloaded is when the person asks for stock photos, and then the agent does it in the open, one photo at a time.
* **Never** installs software, uploads a deck, or changes a file the person gave it. Old decks are only read. Exports are named after the plan file, so a rebuild only replaces files Gilded made before.

## Examples

**The person says:** "Make me a 10 slide pitch deck for a dog walking app, here are my notes."

**What happens:** one short message with questions and defaults; the person says go. A plan file with a cover, problem stats, product tiles, a process, a revenue chart, pricing, team, the ask and a closing slide. The HTML preview is shown, two titles get changed, and the person asks for PowerPoint, so `deck.pptx` is exported.

**The person says:** "Here's our quarterly update deck, it's a mess. Clean it up and use our blue, #0B5FFF."

**What happens:** `extract_deck.py` reads it and reports 18 slides averaging 95 words. A new plan in the Tide theme with the accent set to #0B5FFF, 14 slides averaging 30 words, with the cut text in speaker notes. Preview, a few changes, then a PDF and a .pptx.
