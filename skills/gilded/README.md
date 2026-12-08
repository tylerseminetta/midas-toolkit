# Gilded - Deck Builder and Polisher

Give it a topic, your notes, a document or a messy old deck. Gilded builds slides that look designed, with diagrams, charts and icons, shows you a preview, and hands you a PowerPoint, PDF or web page.

![Six slides Gilded built: a dark history deck with an arrow ring, petals and a timeline, and a light proposal deck with a bento of numbers, a hub and a funnel](../../examples/gilded/hero.png)

**[Download gilded.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/gilded.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | A topic, your notes, a document like a Word file or a spreadsheet, or an old deck to clean up. |
|:---|:---|
| **You get back** | A designed deck with one idea per slide, short titles that say the point, and a diagram on most slides, as PowerPoint, PDF or a web page. |
| **Best for** | Pitches, proposals, reports, talks and quarterly updates, when you want it to look professional without a designer. |
| **Time** | About 5 to 15 minutes for a 10 slide deck, plus however long your changes take. |
| **Needs** | Python, which Macs, Claude.ai and ChatGPT already have. PowerPoint files need two free packages it offers to install. |

## Get started

1. Download [gilded.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/gilded.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from gilded.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Use Gilded to make a 6 slide deck on why our office should start a recycling program. Use your defaults and give me a PowerPoint."*

If your AI doesn't know the skill straight away, start a new chat or session.

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

## How it works

```mermaid
flowchart LR
  A([Notes or a deck]) --> B[Quick questions]
  B --> C[Plan and build]
  C --> D[Check the proof]
  D --> E{Your OK}
  E --> F([PowerPoint, PDF or web])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It asks once, with a default for every question:** who it's for, how many slides, and which look. Say "go" and it uses the defaults.
2. **It writes a short plan for the deck,** one idea per slide, with a title that says the point and a layout picked to fit, like steps becoming a process diagram or dates becoming a timeline. Detail it cuts goes into the speaker notes, so nothing is lost.
3. **It builds a preview and checks it.** Every build ends with a proof of fonts, colors, icons, sharpness and layouts, and it fixes what the proof flags before you see anything.
4. **It shows you the preview and takes your changes.** Change a title, swap a slide, try another theme, and it rebuilds.
5. **It asks which file you want** and exports PowerPoint, PDF or a web page that plays in any browser.

## See it in action

Three real test runs. The proposal company, the bakery and everyone in them are made up.

**From a topic.** One message in: *"Let's make a slide deck for the history of the Christmas tree. I want 3 slides with an extra intro and an extra conclusion slide, so 5 slides total."* Out came five slides in the dark Midnight theme, with an arrow ring on the cover and a straight timeline from a German town to the White House.

| The cover | The timeline |
|:---:|:---:|
| <img src="../../examples/gilded/gallery/christmas-cover.png" width="400" alt="Dark cover slide titled How the Christmas tree took root, with a green arrow ring"> | <img src="../../examples/gilded/gallery/christmas-timeline.png" width="400" alt="Dark timeline slide from Alsace in 1521 to Washington in 1923"> |

**From a document.** A Word proposal for a made up apartment developer, a spreadsheet of housing data and the company's logo, with *"Make a slide deck for this proposal for this company."* Out came 14 slides in the Studio theme, in the company's navy, with real charts from the spreadsheet and a section tracker along the bottom.

| The proposal it read | One of the slides it made |
|:---:|:---:|
| <img src="../../examples/gilded/gallery/proposal-doc.png" width="400" alt="First page of a Word proposal for an apartment building"> | <img src="../../examples/gilded/gallery/proposal-summary.png" width="400" alt="Slide with a big 10.7 million dollar value card and four number cards"> |

**Polishing an old deck.** A messy quarterly update for a made up bakery, plain bullets in a default template, rebuilt in the Ember theme. Bullet lists became diagrams and big numbers, and the cut words moved into the speaker notes.

| Before | After |
|:---:|:---:|
| <img src="../../examples/gilded/gallery/polish-process-before.png" width="400" alt="Plain slide with five bullet points about a new ordering process"> | <img src="../../examples/gilded/gallery/polish-process-after.png" width="400" alt="The same five steps as a row of arrows with an icon and a card for each"> |
| <img src="../../examples/gilded/gallery/polish-sales-before.png" width="400" alt="Plain slide with four long bullets about sales and a small photo of bread"> | <img src="../../examples/gilded/gallery/polish-sales-after.png" width="400" alt="The same sales as three big numbers in rings, each on a card that says what it means"> |

**The same slide in all seven themes.**

<img src="../../examples/gilded/gallery/themes.png" width="800" alt="One hub slide shown in Midnight, Studio, Cobalt, Iris, Tide, Ember and Glacier">

More sample decks, with the plan files they were built from: [Gilded examples](../../examples/gilded/README.md).

## Options

* **Seven themes.** Midnight (bold and dark) and Studio (a bright infographic look on a dotted canvas) are the two to start with. Cobalt, Iris, Tide, Ember and Glacier are there too.
* **Your brand.** Send your logo and it suggests a matching color, or give it your hex colors. Every text and icon color is checked against what sits behind it, so your colors never make anything hard to read.
* **About forty layouts, mostly diagrams:** process arrows, a funnel, a roadmap, a tree, a quadrant, an arrow ring, a loop, stacked layers, a target, a honeycomb, pillars, rising steps, petals, a hub, real charts and tables, big numbers on floating cards, and more.
* **A tracker** on any deck with three or more sections, so the audience knows where they are. Pick tabs, steps, a bar, a rail or a line, or turn it off.
* **Photos:** yours, free stock photos if you ask (with credits in the speaker notes), or none, and the deck still looks finished with icons and shapes.
* **146 free icons** built in, drawn as vectors so they stay sharp. Gilded only uses an icon where it shows the thing beside it.
* **Skip the questions** by saying "use your defaults." It picks the theme and lists what it assumed when it hands the deck over.

## What it touches

* **Reads:** only the files you give it: your notes, a document, pictures, a logo, an old deck.
* **Writes:** the deck files next to its plan file (`deck.json`, `deck.html`, and the PowerPoint or PDF you ask for), plus small cached icons in your system's temp folder. In Claude Code, with your yes, it also copies its agent to `~/.claude/agents/gilded.md`.
* **Sends over the internet:** nothing. The scripts make no network calls. If you ask for stock photos, your AI searches a free photo site and downloads the ones it picks, in the open.
* **Never does without asking:** install anything, add the agent, or make a private Python setup.
* **Never does at all:** upload your deck anywhere, change a file you gave it, or invent numbers, quotes, names or logos. Old decks are only read, and the cleaned up version is a new file. Missing facts show up as a plain placeholder like (Your name), and it tells you.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Everything, and it checks its own work by looking at every slide up close. |
| Claude.ai | Great. Everything except the PDF and the overview image if the sandbox has no Chrome. You get the PowerPoint and the web page, which prints to PDF. |
| ChatGPT | Good. Skill uploads need a Business, Enterprise or Edu plan. The same as Claude.ai when its code tool can run the bundled scripts. |
| Codex | Best. Everything, once the Python packages are installed. |

### What you need

* **Python 3.9 or newer.** Macs, Claude.ai and ChatGPT already have it. On Windows, get it from python.org.
* **For PowerPoint files:** the free `python-pptx` and `Pillow` packages. Claude.ai and ChatGPT usually have them. On your own computer, Gilded checks, tells you what's missing and asks before installing. If your Mac's Python refuses with an "externally managed environment" error, it offers to make a small private Python setup in `~/.gilded-env` instead.
* **For PDFs and the overview image:** Chrome, Edge or Chromium, which most computers already have. LibreOffice works too.

Without any of the extras, it still makes the deck as a web page you can open in any browser and print to PDF. It only uses fonts every computer has, so the deck looks the same when you send it.

### What to expect

It asks its questions in one message, then writes the plan and builds a preview, which you open in your browser or see in the chat. In Claude Code you'll be asked to allow things as they come up: running its Python scripts, writing the deck files, and opening the preview. You can allow each one for the rest of the session. PowerPoint files open in PowerPoint, Keynote and Google Slides with real, editable text, shapes, charts and speaker notes. In Claude Code it installs to `~/.claude/skills/gilded`, and in Codex to `~/.agents/skills/gilded`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/gilded` with `SKILL.md` inside. |
| "PowerPoint output needs python-pptx" | Say yes when it offers to install it, or take the web page or PDF. |
| "Could not make a PDF here" | There's no Chrome, Edge or LibreOffice. Open the web page version and print it to PDF. |
| Keynote shows nothing when you open the PowerPoint | Some Keynote versions refuse files with speaker notes. Ask for a copy without notes, or open the PDF. |
| A photo or logo looks soft | The proof names it. Send a bigger version, or ask for it smaller on the slide. |
| Anything else | Ask your AI to run the Gilded setup check. It lists what's working and what isn't. |

### Remove it

Delete the `gilded` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. If you added the agent, delete `~/.claude/agents/gilded.md`. If it made a private Python setup, delete the `~/.gilded-env` folder too. The icon cache in your temp folder clears itself, and the decks it made stay where they are.

## Under the hood

For anyone who wants to read or change how it works.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, from the questions to the export. |
| [`agent.md`](agent.md) | The finishing checker: looks at every slide up close for anything soft or crowded, and checks every icon fits what it sits beside. |
| [`scripts/gilded.py`](scripts/gilded.py) | Builds the deck from the plan file, prints the proof, and runs the setup check, the theme list and the logo color picker. |
| [`scripts/out_html.py`](scripts/out_html.py) | Writes the web page version and its charts. |
| [`scripts/out_pptx.py`](scripts/out_pptx.py) | Writes the PowerPoint file with editable shapes, charts and notes. |
| [`scripts/extract_deck.py`](scripts/extract_deck.py) | Reads an old deck's text, tables, charts, notes and pictures, and audits it. |
| [`scripts/render_preview.py`](scripts/render_preview.py) | Renders a finished PowerPoint with LibreOffice, or Keynote on a Mac, to compare with the preview. |
| [`reference/deck-spec.md`](reference/deck-spec.md) | The plan file format, every layout and the icons by kind. |
| [`reference/design-rules.md`](reference/design-rules.md) | The writing and design rules that make a deck look professional. |
| [`themes/`](themes/) | The seven themes, one small file each. |
| [`icons/`](icons/) | The 146 icons, each as a vector and a picture. |
