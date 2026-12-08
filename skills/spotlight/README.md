# Spotlight - Short Video Ads

Tell it what you're promoting. Spotlight writes the hook, plans every scene with you, and makes a video ad, TikTok, Reel or Short ready to post, with captions, music and a call to action.

![Spotlight made a vertical ad and a horizontal version of another, with captions, checklists and a before and after scene](../../examples/spotlight/hero.png)

**[Download spotlight.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/spotlight.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | A sentence or two about what you're promoting, like "a 15 second TikTok ad for my coffee cart." Add your own clips, photos and logo if you have them. |
|:---|:---|
| **You get back** | An MP4 ready to post, a captions file, a cover image, and a page that plays the video in any browser. |
| **Best for** | Small businesses, creators and launches that need a quick ad, Reel or Short without editing software. |
| **Time** | A few minutes to plan it with you. A 20 second video renders in about a minute. |
| **Needs** | To render on your computer: Node, ffmpeg and Chrome or Edge, all free. In Claude.ai and ChatGPT, nothing else. |

## Get started

1. Download [spotlight.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/spotlight.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from spotlight.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Make a 15 second vertical TikTok ad for my coffee cart. Cold brew is $5 and we're at the farmers market every Saturday."*

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your idea]) --> B[Brand and brief]
  B --> C[Hooks and storyboard]
  C --> D{Your OK}
  D --> E[Build and render]
  E --> F([Video ready to post])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **The first time, it asks about your brand:** the name, one or two colors, a logo, where you post, the caption look and the sound. It saves the answers and reuses them every time after.
2. **It asks only what it doesn't know about the video,** in the same message: what it's for, who it's for, the one thing they should do after watching, where it runs and what you have.
3. **It writes three hooks and a scene by scene plan, then waits for your go.** Anything it doesn't know for sure, like a price or a review, goes in as a placeholder and it asks you for it.
4. **If you gave it clips, it makes fast copies and picks the best moment** in each one, sharp and well lit, from a sheet of frames.
5. **It builds the video and looks at a still from every scene** before rendering, and fixes anything cramped, cut off or hard to read on a phone.
6. **It renders the MP4, checks it frame by frame, and hands it back** with the captions file and a cover image, and offers the other two hooks as A/B test versions.

## See it in action

Two real runs. Both ads are for this toolkit.

**From scratch, then turned sideways.** The first test of the skill: a 16 second vertical ad with no footage, the built in punchy beat and bold captions. Then the same page with the format switched to horizontal and rendered again.

| Vertical, the first second | The same ad, horizontal |
|:---:|:---:|
| <a href="../../examples/spotlight/demo.mp4"><img src="../../examples/spotlight/gallery/demo-phone.jpg" width="160" alt="The hook of the vertical ad: Your AI can do way more than chat"></a> | <a href="../../examples/spotlight/demo-horizontal.mp4"><img src="../../examples/spotlight/gallery/demo-horizontal.jpg" width="560" alt="A checklist scene from the horizontal version of the ad"></a> |

**An ad on request.** The words in: *"Make me a demo video for a short ad for the toolkit."* Spotlight offered three hooks and a plan, and the reply was *"Hook 1, go."* Out came a 24 second vertical ad in seven scenes, with a captions file, a cover and the check sheet below, where red marks the parts of the screen the app's buttons cover.

| The hook on a phone | The check sheet it looked at |
|:---:|:---:|
| <a href="../../examples/spotlight/toolkit-ad.mp4"><img src="../../examples/spotlight/gallery/toolkit-phone.jpg" width="160" alt="The hook of the toolkit ad: 10 free skills that make your AI actually work"></a> | <a href="../../examples/spotlight/toolkit-ad.mp4"><img src="../../examples/spotlight/gallery/toolkit-check.jpg" width="560" alt="One frame of each of the seven scenes, with the app's button areas tinted red"></a> |

Click any picture to watch the video. Both pages, both videos and what's in them: [Spotlight examples](../../examples/spotlight/README.md).

## Options

* **Format:** vertical (the default, 1080x1920), horizontal (1920x1080), square or portrait. Ask for "the same video horizontal" and it copies the page and renders again.
* **Caption look:** `bold` (big outlined captions, the classic ad look), `clean` (calm, in a dark box) or `creator` (lowercase with a highlight box).
* **Transitions:** `punch` (a quick zoom in, the default), `whip`, `rise`, `fade`, `flash` or a plain `cut`.
* **Sound:** a built in beat (punchy, hype, chill or bright), your own music file, or silent. Small whooshes and pops come on by default and can be turned off.
* **A voice on a Mac:** a built in Mac voice can read every caption line, and the video's length then follows the voice.
* **Scene types:** a big title, a checklist, a number, a before and after, a photo, a clip, a quote and an end card with a button.
* **Your own clips and photos:** it trims phone clips, can speed up slow steps, and gives photos a slow zoom or puts screenshots inside a phone.
* **A/B versions:** ask for the other hooks and it copies the page, swaps the first scene and renders again.
* **Brand settings** live in `videos/brand.json`. Change them whenever you like.

## What it touches

* **Reads:** only the files you give it (clips, photos, a logo, a music file).
* **Writes:** only a `videos/` folder in your project: your brand settings, and for each video its page, the MP4, a captions file, a cover image and two check images. Temporary files go to your system's temp folder and are deleted after.
* **Sends over the internet:** nothing. It renders on your computer, using a throwaway browser profile that never sees your logins, cookies or history. The preview it can start only listens on your own computer.
* **Never does without asking:** install software, post or upload anything, or use any account.
* **Never does at all:** invent a price, statistic, review or testimonial, use footage, photos or music you don't have rights to, make a video that pretends to come from a person or company you don't represent, or make realistic footage that doesn't exist.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Renders the MP4, cuts your phone clips, adds a Mac voice and checks its own work frame by frame. |
| Claude.ai | Good. Plans and builds the video as a page in the chat; you press Download video to save the MP4. No phone clips (too big to put in a page) and no voiceover. |
| ChatGPT | Good. The same as Claude.ai, with the page as a file you open in Chrome or Edge. |
| Codex | Best. Everything Claude Code does, once Node, ffmpeg and a browser are there. |

### What you need

To render the MP4 on your computer (Claude Code, Codex), three free things:

| | Mac | Windows | Linux |
|---|---|---|---|
| Node 22 or newer | `brew install node` | `winget install OpenJS.NodeJS` | `sudo apt install nodejs` or nodejs.org |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` | `sudo apt install ffmpeg` |
| A Chrome style browser | Chrome | Edge, already there | `sudo apt install chromium` |

No npm install, no accounts, no API keys. Spotlight checks for all three the first time and tells you the exact command for anything missing. It never installs them without asking. A spoken voiceover uses the voices built into macOS and is optional; captions work everywhere.

In Claude.ai and ChatGPT you need nothing else. They hand you the video as a page: press Play to watch, then **Download video** to save the MP4. That works in Chrome or Edge.

### What to expect

The first time, it asks its brand questions and the brief in one message. Then it shows three hooks and a plan and waits for your go. After that it builds, looks at a still of every scene, renders and checks the result before handing it over. A 30 second video takes one to two minutes to render. In Claude Code you'll be asked to allow `node` the first time (it starts ffmpeg and the browser on its own), and maybe making a folder and copying a file. In Claude Code it installs to `~/.claude/skills/spotlight`, and in Codex to `~/.agents/skills/spotlight`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/spotlight` with `SKILL.md` inside. |
| It says Node, ffmpeg or a browser is missing | Run the install line it shows you, then ask again. Until then it can still build the page for you to save from Chrome or Edge. |
| Download video saved only part of the video | It records in real time. Keep the tab open and on screen until it says Saved. |
| Text sits under the app's buttons or is hard to read | Tell it which scene. It checks for this itself, but you know your app best. |
| There's no voice option | The voiceover uses the voices built into macOS, so it's Mac only. Captions work everywhere. |

### Remove it

Delete the `spotlight` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Your videos and brand settings stay in `videos/` until you delete that folder too. Nothing else is installed.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, step by step, from the brand questions to the hand back. |
| [`templates/video.html`](templates/video.html) | The video itself: one page that draws every scene, the captions and the sound. Your AI only edits the description at the top. |
| [`scripts/render.mjs`](scripts/render.mjs) | Turns the page into an MP4 with the browser and ffmpeg, and makes the captions file, cover and check images. Also checks your setup, preps phone clips and adds a Mac voice. |
| [`references/spec.md`](references/spec.md) | Every setting and scene type the page understands, with how long each scene lasts by default. |
| [`references/ad-craft.md`](references/ad-craft.md) | How to write a hook, pick a structure, pace the scenes and end with a clear call to action. |
