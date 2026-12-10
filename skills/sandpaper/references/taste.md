# Taste: choosing type and colour so it doesn't look generated

Read this before you pick fonts or colours for any piece. The fastest way to make impressive work look cheap is to make it look like every other generated page. These rules hold even when no other design skill is installed.

## Start from the subject

Find the subject, the audience and the job first. If the brief doesn't say, propose them in one line and carry on. Then look for choices in the subject's own world:

* **Materials and objects:** flour and linen, brushed steel, paper and ink, neon tubes, ceramic glaze.
* **Its history and vernacular:** railway signage, seed packets, arcade cabinets, pharmacy labels, film titles of a decade.
* **The audience:** an 8 year old and a fund manager need different type, colour and pace.

A palette or typeface lifted from the subject's world is distinctive by default. A palette chosen because it is safe looks like every other page.

## Type

* **One family, or two that are clearly different.** A display face with character and a quiet text face, or one versatile family used at a few weights.
* **Choose it for this brief, never by habit.** Don't use these unless the brand or the user asks: Inter, Roboto, Arial, Helvetica, plain system stacks (-apple-system, SF Pro, Segoe UI), Space Grotesk, Instrument Serif, Bricolage Grotesque, Geist, DM Sans, Manrope, Poppins. They aren't bad faces; they're just what generated designs reach for first.
* **A clear scale.** Pick 4 or 5 sizes from a ratio (about 1.25 to 1.5) and stick to them. Headlines get tight leading (1.0 to 1.1); body text gets 1.45 to 1.6, a little more for serif body.
* **Line length** under about 75 characters for body text.
* **Load the real weights.** If you set 700, load 700, or the browser fakes a smeared bold. For renders, keep the woff2 files in the piece's folder so they load offline and the same every time.
* **Type as image.** In a hero or a title card the headline is part of the picture: its size, cropping, tracking, layering behind the subject, or how it moves. It's not just a container for words.

### Starting points by subject

These are prompts, not new defaults. Rotate them, and pick by the subject's world:

| Subject feels | Try (Google Fonts) |
|---|---|
| Crafted, food, hospitality | Fraunces, Recoleta-like soft serifs (Young Serif), Newsreader; with Figtree or Hanken Grotesk |
| Luxury, fashion, beauty | Cormorant Garamond, Bodoni Moda, Italiana; with Jost |
| Engineering, hardware, data | Archivo (and Archivo Narrow), Schibsted Grotesk, IBM Plex Sans with IBM Plex Mono |
| Bold launch, sport, energy | Anton, Bebas Neue for display only; Familjen Grotesk, Sora for text |
| Playful, kids, games | Baloo 2, Fredoka, Rubik; chunky and round |
| Editorial, culture, long reads | Newsreader, Source Serif 4, Literata; with Libre Franklin |
| Retro, nostalgic | Rubik Mono One, Righteous, Monoton for one display word; DM Mono only if the subject is a terminal |

## Colour

* **4 to 6 named hex values:** a ground, an ink, one or two accents, and a muted tone. Name them after the subject ("crust", "butter", "oven") so they feel chosen.
* **One accent does the work.** Use it for the one thing you want noticed.
* **The ground comes from the subject,** not from habit. Pure black and pure white are fine when chosen. A tinted near-black (#0b0b0b, #111) or warm cream (#f4f1ea) used just because they feel safe are both tells.
* **Check contrast** for every text colour on its ground (WCAG AA, 4.5:1 for body text).

## The tells of generated design

Each of these is fine when the brief asks for it. Each is a giveaway when it shows up by default:

1. Warm cream ground, a high-contrast serif display and a terracotta or clay accent.
2. Near-black ground with a single acid-green or vermilion accent.
3. Newspaper pastiche: hairline rules, zero radius and dense columns on a subject that isn't news.
4. The SaaS card kit: everything chopped into identical rounded cards, one radius everywhere, the same soft grey shadow, gradient washes as decoration.
5. Template chrome: a tracked-out ALL-CAPS eyebrow over every heading, "A · B · C" meta strings, "WORD — fragment" labels, a monospace face for small labels, a "→" on every button.
6. One word in a headline picked out in italic, bold or colour.
7. 01 / 02 / 03 markers on content that isn't a real sequence. A real process or timeline can use them.
8. A big number with a small label and a gradient accent as the hero, when something from the subject would say more.
9. Fade-and-slide-up on every section, and hover lifts on every card.
10. Purple-to-blue gradients, emoji used as icons, and frosted glass as a stand-in for design: identical frosted cards over a gradient wash. Sandpaper's glass is different (glass.md). It uses a few panels, each in front of real content, lit by a highlight that follows the viewer, with the subject's own colours behind.

Where the brief pins down a direction (even one of these), follow the brief exactly.

## Plan, then check the plan

Before writing code, write the plan in a few lines:

```
Subject: a small sourdough bakery in Lisbon, for locals ordering ahead
Palette: crust #6b3e26, flour #faf7f2, tile blue #1f4e9c, butter #f2c14e, ash #8a8580
Type: Young Serif for display, Figtree for text; 5 sizes on a 1.333 scale
Layout: the loaf cut in half fills the left; the order steps run down the right like a tile panel
Unlike others: the azulejo tile blue and the cut-loaf cross-section carry it
```

Then ask: would a similar brief have landed in the same place? Rewrite any part that would, and say what you changed and why.

## Restraint

* Let one element be the memorable thing. Keep everything around it quiet.
* Remove one decoration before you finish.
* Hold the quality floor without announcing it: keyboard focus visible, reduced motion respected, readable contrast, nothing broken in a narrow window.

## Words

* Write from the user's side, in plain words. A customer "orders ahead", they don't "submit a request".
* Buttons say exactly what happens ("Order for 8 am"), and the confirmation uses the same word ("Ordered").
* Sentence case. No filler, no slogans, no exclamation marks to add energy.
* For placeholder copy, write believable real content for the subject, not lorem ipsum and not marketing fluff.
