# Sandpaper - Visuals That Feel 3D

Describe a website hero, a scroll story, an app screen or a short video, and Sandpaper builds it in layers that move in real depth, finished in glass and gloss, and renders it to a sharp 60 fps video when you need one.

![Sandpaper made a glass pretzel loop and a bike shop hero where a wheel rolls into the headline](../../examples/sandpaper/hero.png)

**[Download sandpaper.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sandpaper.zip)** · Works in Claude Code and Claude.ai · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | A sentence or two about what you want, like "a 6 second logo reveal for my studio, horizontal and vertical" or "make our launch page hero feel 3D." Add a logo, photos or screenshots if you have them. |
|:---|:---|
| **You get back** | A live page section that moves with scroll and the mouse, or an MP4 at 60 fps in 16:9, 9:16, 1:1 or 4:5, plus stills. Everything lands in a `visuals/` folder. |
| **Best for** | Website heroes and scroll stories, app screens, logo reveals, short product clips and clips for slides. |
| **Time** | A few minutes to plan and build. A 6 second video renders in about two and a half minutes on a Mac, or about a minute as a draft. |
| **Needs** | To render video and check its own work: Node, ffmpeg and Chrome or Edge, all free. For a page in Claude.ai, nothing else. |

## Get started

1. Download [sandpaper.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sandpaper.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from sandpaper.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Make a 6 second logo reveal for my design studio, Northlight. Dark and cinematic. I need it as a horizontal 16:9 video for YouTube and a vertical 9:16 one for Reels."*

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your idea]) --> B[Brief and look]
  B --> C[Depth plan]
  C --> D{Your OK}
  D --> E[Build and check]
  E --> F([Page or video])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It checks what your computer can do.** In Claude Code it looks for Node, ffmpeg and a browser, and shows you the install line for anything missing. Until they're there, or in Claude.ai, it builds the page right in the chat.
2. **It asks about the look once:** your name, one or two colors, your fonts if you have them, and which of six looks fits. It saves the answers and reuses them.
3. **It writes a short plan and waits for your go:** the piece, the look and fonts, the one moment people will remember, the layers that give it depth, and how heavy the page will be.
4. **It builds the piece in layers in real 3D space.** Flat shapes, your cutouts and sharp text sit at different depths, with glass panels, glossy surfaces and smooth, liquid motion. People who turn motion off get a still.
5. **It checks its own work.** Errors, page weight and smoothness at laptop and phone sizes, then every frame of the motion for stutters, jumps and soft text. It looks at stills before you see anything.
6. **It hands it back.** A page in `visuals/<name>/`, and for video an MP4 rendered frame by frame, so no frame is ever dropped.

## See it in action

**Five test requests, run for real.** A fresh AI with the skill got each request word for word, with nobody to answer its questions. More pictures and the exact words are on the [examples page](../../examples/sandpaper/README.md).

| "Make me an short looped animation of neurons firing in a brain for a neurology website" | "Make a 6 second logo reveal for my design studio, Northlight. Dark and cinematic." | "I want the cards to feel like real glass objects that tilt when you move the phone or hover with the mouse." |
|---|---|---|
| ![Translucent nerve cells firing in dark space](../../examples/sandpaper/gallery/test-neurons-laptop.jpg) | ![The Northlight logo reveal, end frame](../../examples/sandpaper/gallery/test-logo-wide.jpg) | ![Glass habit cards on a phone](../../examples/sandpaper/gallery/test-habit-phone.jpg) |

**Four demos that ship inside the skill.** Each is a finished piece your AI can start from instead of a blank page. The businesses in them are made up.

| Nerve cells firing, as a seamless loop | The same loop on a phone |
|:---:|:---:|
| <a href="../../examples/sandpaper/neurons.mp4"><img src="../../examples/sandpaper/gallery/neurons.jpg" width="560" alt="Translucent nerve cells in dark space, the near one sharp with warm light running along its fibres, others soft behind it among soft discs of light"></a> | <img src="../../examples/sandpaper/gallery/neurons-phone.jpg" width="160" alt="The same nerve cells standing upright on a phone screen"> |

| A glass pretzel, as a seamless loop | A bike shop hero on a phone |
|:---:|:---:|
| <a href="../../examples/sandpaper/glass-pretzel.mp4"><img src="../../examples/sandpaper/gallery/glass-pretzel.jpg" width="560" alt="A pretzel made of clear glass bending a dark bar and a mustard disc behind it"></a> | <img src="../../examples/sandpaper/gallery/bike-phone.png" width="160" alt="A headline with a bicycle wheel sitting in the gap where the word bike would be"> |

| The lake changes season in turning slats | The end card, on a glass pane |
|:---:|:---:|
| <a href="../../examples/sandpaper/lake-cabins.mp4"><img src="../../examples/sandpaper/gallery/lake-turn.jpg" width="400" alt="A winter lake scene splitting into vertical slats that turn to show the same lake in summer"></a> | <a href="../../examples/sandpaper/lake-cabins.mp4"><img src="../../examples/sandpaper/gallery/lake-end.jpg" width="400" alt="The words Loon Hollow over dusk hills, with the offer and a yellow button on a glass pane"></a> |

Click a picture to watch the video. Everything, with what went in: [Sandpaper examples](../../examples/sandpaper/README.md).

## Options

* **Six looks,** or your brand: `studio` (a clean product shot), `noir` (night and rim light), `aurora` (colored light and glow), `clay` (soft and matte), `chrome` (hard reflections) and `editorial` (warm paper, big serif, cutouts).
* **Four engines.** A subject that is a thing (an object, a creature, a cell) is a real object in three.js, in real 3D space with a lens, in the material that suits it. Type, interfaces and diagrams are flat layers in real 3D space. It can also make shader backgrounds, and scroll films made of frames rendered ahead of time.
* **Real things in space.** Ask for a thing, like "neurons firing" or "a glass pretzel", and you get it as a real object in 3D space seen through a lens, in the material that suits it: soft tissue for cells, real glass that bends what's behind it for a glass pretzel. Give it a photo and it uses your photo instead.
* **Recipes:** a change of scene in turning slats or rising bars, a small object that rolls into a gap in a headline, and a glass object. Ask for one by name or describe it.
* **Video sizes:** 16:9, 9:16, 1:1 and 4:5, at 30 or 60 fps. MP4, GIF or PNG frames, with sharper edges or motion blur if you ask.
* **Concepts first.** For an open brief like "make it look amazing", it builds two or three short concepts side by side and lets you pick.
* **Loops** for backgrounds and screensavers, where the last frame meets the first.
* **One file to share.** It can pack a page into one self contained HTML file, or a folder ready to put on any web host.
* **Brand settings** live in `visuals/brand.json`. Change them whenever you like.

## What it touches

* **Reads:** only files you point it to (photos, logos, screenshots, clips, a brand file) and its own files.
* **Writes:** only a `visuals/` folder in your project, one folder per piece. Temporary files are deleted after.
* **Sends over the internet:** nothing itself. The pages it makes load three.js and Google Fonts from public sites when they use them. It renders with a private browser on your computer, using a throwaway profile that never sees your logins, cookies or history.
* **Never does without asking:** install software, upload or post anything, or use any account.
* **Never does at all:** take over your page's scrolling, bake words into images, or let a page it previews read files outside your project folder.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Builds the page, checks it at laptop and phone sizes, checks every frame of the motion and renders MP4s. |
| Claude.ai | Good for pages. It builds the piece as a page in the chat, and a 3D or shader piece gets a Save button for a picture or an MP4. A layered page saves no video there, so for that MP4 you need Claude Code. Phone tilt is blocked inside Claude.ai, so a drag and a slow drift stand in. Saving inside a real Claude.ai page is untested so far. |
| ChatGPT | Not tested yet. It should build pages the same way as Claude.ai. |
| Codex | Not tested yet. It should work like Claude Code once Node, ffmpeg and a browser are there. |

### What you need

To render video and let it check its own work (Claude Code, Codex), three free things:

| | Mac | Windows | Linux |
|---|---|---|---|
| Node 22 or newer | `brew install node` | `winget install OpenJS.NodeJS` | `sudo apt install nodejs` or nodejs.org |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` | `sudo apt install ffmpeg` |
| A Chrome style browser | Chrome | Edge, already there | `sudo apt install chromium` |

No npm install, no accounts, no API keys. Sandpaper checks for all three the first time and tells you the exact command for anything missing. It never installs them without asking. In Claude.ai you need nothing else.

### What to expect

The first time, it asks about your look and the brief in one message. Then it shows a short plan and waits for your go. After that it builds, checks and looks at stills before handing anything over. A page takes a few minutes. Video takes about 25 seconds of rendering for each second of a 60 fps clip, or less than half that as a draft. In Claude Code you'll be asked to allow `node` the first time (it starts ffmpeg and the browser on its own). In Claude Code it installs to `~/.claude/skills/sandpaper`, and in Codex to `~/.agents/skills/sandpaper`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/sandpaper` with `SKILL.md` inside. |
| It says Node, ffmpeg or a browser is missing | Run the install line it shows you, then ask again. Until then it can still build the page for you. |
| Tilting the phone does nothing in Claude.ai | Claude.ai blocks the motion sensors inside its pages. Drag instead, or put the page on a real website, where tilt works. |
| It says it can't make an MP4 in Claude.ai | A page can save a video of what's drawn in 3D or with a shader, not of a layered page or of words set over it. Ask in Claude Code for that MP4. |
| The page feels slow on an old phone | It lowers its own quality on slower devices. If it's still slow, ask for a lighter version. |

### Remove it

Delete the `sandpaper` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Your pieces and brand settings stay in `visuals/` until you delete that folder too. Nothing else is installed.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text, except the three.js files in `vendor/` and the demo frames.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, from the brief to the hand back, with the quality bar and the runtime's API. |
| [`scripts/sandpaper.mjs`](scripts/sandpaper.mjs) | One command line tool, no install: checks your setup, starts pieces, takes stills, checks pages, renders video, makes frame sets and bundles pages. |
| [`scripts/flow.mjs`](scripts/flow.mjs) | Steps through every frame of a piece and flags stutters, jumps, soft text and anything that never settles. |
| [`runtime/sandpaper.js`](runtime/sandpaper.js) | The core every piece loads: the timeline, the viewer and depth, speed tiers, reduced motion and the hooks the renderer drives. |
| [`runtime/type.js`](runtime/type.js) | Headline reveals that keep text sharp. |
| [`runtime/finish.js`](runtime/finish.js) | The last pass for pages made of layers: grain, vignette and light leaks. |
| [`runtime/scene.js`](runtime/scene.js) | Real 3D on three.js: studio light, glass and chrome, 3D text, shapes and soft shadows. |
| [`runtime/shader.js`](runtime/shader.js) | Shader backgrounds, glowing fields and depth from a single photo, in one fast draw. |
| [`runtime/frames.js`](runtime/frames.js) | Plays a frame set as you scroll, loading it a little at a time. |
| [`templates/layers.html`](templates/layers.html) | A starting page for the default: flat layers in 3D space. |
| [`templates/scene.html`](templates/scene.html) | A starting page for real 3D. |
| [`templates/shader.html`](templates/shader.html) | A starting page for a shader background. |
| [`templates/frames.html`](templates/frames.html) | A starting page for a scroll film, with [`templates/frames-demo/`](templates/frames-demo) as its demo frames. |
| [`recipes/strip-wipe/`](recipes/strip-wipe/README.md) | A change of scene in turning slats or rising bars, with the lake cabin demo. |
| [`recipes/object-in-sentence/`](recipes/object-in-sentence/README.md) | A small object that rolls, drops or pops into a gap in a headline, with the bike shop demo. |
| [`recipes/glass-object/`](recipes/glass-object/README.md) | A named thing made of real glass, with the pretzel demo. |
| [`references/depth.md`](references/depth.md) | Depth cues, the giant type sandwich and the window camera. |
| [`references/glass.md`](references/glass.md) | Glass panels, gloss and liquid motion, and what they cost. |
| [`references/motion.md`](references/motion.md) | Easing, timing, camera moves and beats. |
| [`references/flow.md`](references/flow.md) | The smoothness bar the frame checker measures, and how to avoid the generic look. |
| [`references/taste.md`](references/taste.md) | Choosing typefaces and colors for the brief. |
| [`references/looks.md`](references/looks.md) | The six looks and the brand file. |
| [`references/finish.md`](references/finish.md) | Grain, glow, light leaks and transitions. |
| [`references/sharpness.md`](references/sharpness.md) | Keeping text and edges sharp. |
| [`references/speed.md`](references/speed.md) | Speed tiers, budgets and phone limits. |
| [`references/layouts.md`](references/layouts.md) | Page and frame layouts: scroll films, dials and connector lines. |
| [`references/assets.md`](references/assets.md) | Photos, cutouts, depth maps and prompts for image models. |
| [`references/web.md`](references/web.md) | Shipping a website section, and Claude.ai pages. |
| [`references/video.md`](references/video.md) | The house video style, sizes, formats and clips for decks. |
| [`references/app.md`](references/app.md) | App screens: tilt cards, a floating device and shader backgrounds. |
| [`vendor/`](vendor) | three.js 0.187.0 and its MIT license, so real 3D works offline and in rendered video. |
