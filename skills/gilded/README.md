# Gilded - Deck Builder and Polisher

Gilded builds a slide deck that looks like a designer made it, from a topic, your notes or a document, or cleans up a deck you already have. You see it first as a preview, make changes, and then get it as a PowerPoint, PDF or web page.

## Install

1. Download [gilded.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/gilded.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from gilded.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Use Gilded to make a 6 slide deck on why our office should start a recycling program. Use your defaults and give me a PowerPoint."*

If you'd rather install it by hand, unzip it so the `gilded` folder sits in `~/.claude/skills/` for Claude Code or `~/.agents/skills/` for Codex.

## What you need

* **Python 3.9 or newer.** Macs and Claude.ai already have it. On Windows, get it from python.org.
* **For PowerPoint files:** the free `python-pptx` and `Pillow` packages. Claude.ai and ChatGPT usually have them. On your own computer, Gilded checks, tells you what's missing and asks before installing. If your Mac's Python refuses (an "externally managed environment" error), it offers to make a small private Python setup in `~/.gilded-env` instead, which takes a few seconds.
* **For PDFs and the slide overview image:** Chrome, Edge or Chromium, which most computers already have. LibreOffice works too.

Without any of the extras, it still makes the deck as a web page you can open in any browser and print to PDF.

It only uses fonts every computer has (Arial, Georgia, Verdana, Trebuchet MS and Tahoma), so the deck looks the same when you send it.

## What you get

* Seven themes: Cobalt, Iris, Tide, Studio, Ember, Glacier and Midnight, a dark one. Five trackers show the audience where they are. Or send your logo or brand colors and it matches them.
* Every text and icon color is checked against what sits behind it on every build, so nothing comes out hard to read, even with your own brand colors.
* About forty layouts, mostly diagrams: process arrows, a funnel, a roadmap, a tree, a quadrant, an arrow ring, an infinity loop, a wave, stacked layers, a target, a honeycomb, pillars, rising steps, petals, plus big numbers in progress rings or on floating cards, poster slides with one giant word, diamond mosaics, icon tiles, a hub diagram, bento grids, browser, phone and chat mockups, steps, timelines, cycles, pyramids, Venn diagrams, real charts, tables, pricing columns, comparison grids, photo slides, team, quotes.
* A tracker on any deck with three or more sections that shows where you are, along the top, the bottom or down the side.
* 146 free icons, built in, drawn as vectors so they stay sharp at any size.
* Sharp on any screen. Every build checks each photo and logo for enough pixels and says which ones will look soft or blurry. A finishing checker (`agent.md`) can go over a finished deck slide by slide, up close, before it goes out, checking sharpness and that every icon fits what it sits beside.
* Your own photos, free stock photos if you ask (with credits in the speaker notes), or none, and the deck still looks finished.
* PowerPoint files with real, editable text, shapes, charts and tables, and speaker notes. They open in PowerPoint, Keynote and Google Slides.

## What it touches

* **Reads:** only the files you give it: your notes, pictures, a logo, an old deck.
* **Writes:** the deck files next to its plan file (`deck.json`, `deck.html`, and the .pptx or .pdf you ask for), plus small cached icons in your system's temp folder.
* **Sends over the internet:** nothing. The scripts make no network calls. If you ask for stock photos, your AI searches a free photo site and downloads the ones it picks, in the open.
* **Never does without asking:** installs anything, uploads your deck anywhere, or changes a deck you gave it. Old decks are only read, and the cleaned up version is a new file.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything. It also checks its own work by looking at an overview image of every slide. |
| Claude.ai | Everything except the PDF and overview image if the sandbox has no Chrome. You get the PowerPoint and the web page, which prints to PDF. |
| ChatGPT | Same as Claude.ai, when its code tool can run the bundled scripts. |
| Codex | Everything, once Python packages are installed. |

## If something goes wrong

* **"PowerPoint output needs python-pptx":** say yes when it offers to install it, or use the web page or PDF.
* **"Could not make a PDF here":** there's no Chrome, Edge or LibreOffice. Open the web page version and print it to PDF.
* **Keynote shows nothing when you open the .pptx:** some Keynote versions refuse files with speaker notes. Ask for a copy without notes, or open the PDF.
* Anything else: ask your AI to run the Gilded setup check. It lists what's working and what isn't.

## Remove it

Delete the `gilded` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. If it made a private Python setup, delete the `~/.gilded-env` folder too. The icon cache in your temp folder clears itself.
