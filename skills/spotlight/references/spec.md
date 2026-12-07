# The video spec

Every video is one `video.html` file copied from `templates/video.html`. You only edit the `window.VIDEO` object near the top. The engine underneath reads it and draws every frame.

## The whole video

| Field | What it does | Default |
|---|---|---|
| `name` | File name for the outputs, like `spring-sale` | `my-video` |
| `format` | `vertical` 1080x1920, `horizontal` 1920x1080, `square` 1080x1080, `portrait` 1080x1350 | `vertical` |
| `style` | How titles and captions look: `bold`, `clean` or `creator` (see below) | `bold` |
| `transition` | How scenes change: `cut`, `punch` (a quick zoom in), `whip` (a fast blurred slide, the most energetic), `rise`, `fade`, `flash` | `punch` |
| `brand` | Colors, name, logo and handle (see below) | dark with yellow |
| `music` | `{ beat: "punchy" }`, `{ src: "assets/song.mp3" }` or `null` for no music. Add `volume` from 0 to 1 | none |
| `sfx` | Small whooshes, pops and a ding on the button. `false` turns them off | `true` |
| `voice` | A macOS voice name like `"Samantha"` reads every `say` line aloud. `true` uses your own files in `voice/` | `null` |
| `voiceRate` | Words a minute for the Mac voice, like `190` | the voice's own |
| `fps` | Frames a second | `30` |

Beats are made right in the page, so they're free to use anywhere: `punchy` (118 bpm, the safe pick for ads), `hype` (140 bpm, for fast product drops), `chill` (88 bpm, for food, lifestyle, calm brands), `bright` (124 bpm, upbeat and friendly).

### brand

```js
brand: { name: "Fern & Co", bg: "#0E0E12", ink: "#FFFFFF", accent: "#FFD23F", accent2: "#FF4D6D",
         logo: "assets/logo.png", handle: "@fernandco", font: null }
```

* `bg` is the main background, `ink` the text on it.
* `accent` colors the words you put in `*stars*`, the buttons and the badges. Pick something loud that reads on `bg`.
* `accent2` is the second glow in the background and the small underlines. A color far from `accent` looks richer (gold with purple, coral with teal).
* `logo` shows on the end card. A transparent PNG works best.
* `handle` shows under the button on the end card. A site address works too.
* `font` is an installed font family name. Leave it `null` for the system font, which is clean everywhere.

### Styles

* `bold`: big uppercase titles, white captions with a black outline, and the word being said turns the accent color. The classic ad look.
* `clean`: sentence case, captions in a dark rounded box, calmer. Good for software, finance and anything that should feel trustworthy.
* `creator`: lowercase captions with a colored box behind the word being said, like a creator's video. Good for clips of real people and places.

## Scenes

Every scene has a `type` and these optional fields:

| Field | What it does |
|---|---|
| `dur` | Seconds on screen. Defaults: title 2.2, list 1.2 plus 0.8 per item, stat 2.6, compare 3.4, image 3, clip 2.5, quote 3.6, cta 3 |
| `say` | The line for this scene. It becomes the on screen captions, the voiceover when `voice` is on, and a line in the `.srt` captions file |
| `caption` | `false` hides the on screen captions for this scene (use it when the scene's own text already says it). The line still goes in the `.srt` file and the voiceover |
| `enter` | Overrides the transition into this scene |
| `bg` | `brand`, `light`, `accent`, `accent2`, any `#hex`, or a picture path to fill the background |
| `glow` | `false` turns off the moving background glow |
| `drift` | `false` stops the slow zoom on text scenes |

When `voice` is on, a scene stretches to fit its spoken line, so you can leave `dur` out.

### title

The hook, a statement, a punchline.

```js
{ type: "title", kicker: "New", emoji: "\u{1F525}", text: "Your mornings are *about to change*", sub: "Cold brew in 30 seconds", caption: false }
```

`kicker` is a small pill above, `sub` a smaller line below, `emoji` a big bouncing emoji on top. `size` can be `s` or `xl`. The words pop in one at a time.

Stars can wrap one word or several (`*20% off*`). Punctuation right after a closing star stays attached to the word, so `*traffic*?` reads as one word.

### list

Benefits, steps or features, popping in one by one.

```js
{ type: "list", title: "Why people *switch*", items: ["Two minute setup", "No contract", "Cancel anytime"], numbered: false }
```

Three items is the sweet spot. Keep each under six words.

### stat

A big number that counts up.

```js
{ type: "stat", kicker: "Average", value: "$1,240", label: "saved per year" }
```

`value` can carry a prefix and suffix (`$`, `%`, `x`, `k+`). Only use numbers the user gave you.

### compare

Before and after, or them versus us.

```js
{ type: "compare", before: { label: "Before", text: "Three apps and a spreadsheet", image: "assets/old.jpg" },
                   after:  { label: "After",  text: "One screen", image: "assets/new.jpg" } }
```

`left` and `right` work too. Pictures are optional. In vertical videos, short text without pictures reads best.

### image

A photo or a screenshot.

```js
{ type: "image", src: "assets/app.png", motion: "phone", title: "Book in one tap", label: "02" }
```

`motion` options: `kenburns` (slow zoom and pan, the default, for photos), `zoomin`, `zoomout`, `pan`, `still`, `phone` (the picture inside a phone, for app screenshots), `card` (a floating rounded card), `contain` (the whole picture on the background). `title` and `label` sit at the top. For the full frame motions (`kenburns`, `zoomin`, `zoomout`, `pan`, `still`), `focusX` and `focusY` (0 to 1) choose which part stays in frame; `phone` uses `focusY` to pick how far down a tall screenshot to show. `card` and `contain` always show the whole picture.

Pick pictures without text already printed on them, since the scene's own title and captions sit on top.

### clip

A piece of a video file.

```js
{ type: "clip", src: "clips/03.mp4", from: 4.5, dur: 2.2, speed: 1.5, zoom: "punch", title: "slice it thin", label: "02", audio: 0.4 }
```

* `from` is where in the file to start, in seconds. Read it off the frame sheet that `--prep` makes.
* `speed` above 1 speeds it up. `1.5` to `2` is great for slow steps.
* `zoom`: `slow` (default, a gentle push), `in`, `out`, `punch` (starts close and snaps back), `none`.
* `audio` keeps the clip's own sound at that volume (`true` is full). Leave it out for music only.
* `focusX` and `focusY` pick the part of a wide shot that stays in a vertical frame.

Always use clips made by `render.mjs --prep`, not the raw phone files. The prepared copies seek fast and play in every browser.

### quote

A review or testimonial on a card with stars.

```js
{ type: "quote", text: "Honestly the best thing I bought this year.", author: "Sam, verified buyer", stars: 5, avatar: "assets/sam.jpg" }
```

Only real quotes the user gave you. Never write one.

### cta

The end card: logo, headline, a pulsing button and the handle.

```js
{ type: "cta", text: "Get *20% off* today", button: "Shop now", sub: "fernandco.com", logo: true }
```

`sub` falls back to the brand handle. Give the end card at least 2.5 seconds.

## Where text goes

The engine keeps text inside the platform safe zone on its own, so likes, comments and the caption bar never cover it:

* vertical: top 14%, bottom 35% and 6% on each side stay clear (this fits TikTok, Reels and Shorts)
* portrait: top 8%, bottom 20%
* square: top 6%, bottom 12%
* horizontal: top 8%, bottom 16%

Turn on Safe zone in the preview to see it. The renderer checks every frame and lists any text that slips outside or gets too small to read on a phone.

## Files the engine looks for

* `voice/01.wav`, `voice/02.wav` and so on, one per scene numbered from 1, when `voice` is on. The renderer makes these with the Mac's voices. On other systems you can record your own or make them with any text to speech tool and drop them in.
* Every `src`, `logo`, `avatar` and `image` path is relative to the folder `video.html` sits in.
