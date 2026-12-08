# How every page is laid out

Every skill page in Midas Toolkit follows the same layout, so a page reads the same way whichever one you land on. It starts with the big picture and gets more detailed as you scroll. Someone who only wants the overview can stop after the picture and the table. Someone who wants everything keeps going.

[Foundry's page](../skills/foundry/README.md) is the model. Copy its shape.

## The layers, top to bottom

| # | Section | What goes in it | Who stops here |
|---|---|---|---|
| 1 | **Title, one line, hero** | `# Name - Short description`, one plain sentence on what you get, then the hero image. | Someone skimming the list. |
| 2 | **Download line and jump links** | A bold download link, where it works, and that it's free. Then a line of links to every section below. | |
| 3 | **At a glance** | A five row table: You give it, You get back, Best for, Time, Needs. | Someone deciding whether to try it. |
| 4 | **Get started** | The three standard install steps and a first thing to say. Add the agent line if the skill ships an `agent.md`. | Someone ready to try it. |
| 5 | **How it works** | A Mermaid flowchart of the steps, then a numbered list, one bold line each with a short follow up. | Someone who wants to know what happens. |
| 6 | **See it in action** | Real runs with screenshots side by side, the exact words that went in, and what came out. Link to the full example. | Someone who wants proof. |
| 7 | **Options** | Modes, themes, settings and the things you can ask for, one bullet each. | Someone setting it up their way. |
| 8 | **What it touches** | Reads, Writes, Sends over the internet, Never does without asking, Never does at all. | Someone checking it's safe. |
| 9 | **Details** | Where it works (table), What you need, What to expect, If something goes wrong (table), Remove it. | Someone installing it for real. |
| 10 | **Under the hood** | A table of every file in the skill folder, linked, one line each. | Someone who wants to change it. |

Keep the section names exactly as written, so the jump links work the same on every page. If a section truly has nothing to say, leave it out and drop its jump link too.

## The hero image

Every skill has a hero: a 1600 by 900 picture with the name on the left and real screenshots on the right.

1. Copy `docs/hero template/hero.html` to `examples/<name>/hero.html`.
2. Fill in the name, the short description, one sentence, and the two image paths. Use real screenshots from a real run, never mockups.
3. Use `<body class="two">` for a wide shot plus a phone, or `<body class="one">` for a single wide shot.
4. Run `.github/scripts/make_hero.sh examples/<name>/hero.html`. It writes `hero.png` next to it.
5. Open the PNG and look at it before you commit it.

Pages point at the hero with `../../examples/<name>/hero.png`. Images live in `examples/`, never in `skills/`, so the download zips stay small.

## Visuals

Use whatever shows the work best for that kind of skill:

* **Things you look at** (sites, decks, dashboards): screenshots, laptop and phone side by side.
* **Things that change something** (resumes, decks you polish): before and after, side by side.
* **Things that make a file** (scrapers, plans, briefs): a short screenshot or a small table of the real output.
* **Video:** a still frame linked to the video in `examples/`.
* **Every page:** the How it works flowchart.

Put pictures in a two column table with a short header on each column. Every image gets alt text that says what's in it.

## The flowchart

Use this shape so every page looks alike. Rounded ends for what goes in and what comes out, a diamond for the one place it waits for you, plain boxes for everything else. Five to eight boxes, two to five words each.

````
```mermaid
flowchart LR
  A([What you give it]) --> B[First step]
  B --> C[Next step]
  C --> D{Your OK}
  D --> E[Last step]
  E --> F([What you get])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```
````

## Writing

* Plain and spoken, like a person talking. Short sentences.
* No hyphens in prose. The only dashes are the one in `Name - Short description`, and those in file names and links.
* Say what it does for the reader, not how clever it is.
* Never promise anything the skill doesn't do. If it stops to ask, say so.
* Every example is real: made by actually running the skill. Say when the business or people in it are made up.
