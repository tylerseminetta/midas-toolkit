---
name: spotlight
description: Makes short video ads and TikTok, Reels or YouTube Shorts style videos, vertical or horizontal, about 10 to 60 seconds, with a scroll stopping hook, animated captions, music and a clear call to action. Builds them from scratch as motion graphics, or cuts them from the user's own phone clips and photos, and renders an MP4 with free tools. Use when someone asks for a video ad, promo video, TikTok, Reel, Short, product teaser, launch video or social clip, or wants their clips turned into a short video.
---

# Spotlight

Spotlight makes a short, punchy video, the kind that runs as an ad or a TikTok. The user gets an MP4 ready to post, a captions file, a cover image, and an editable page that plays the video in any browser.

It works two ways, and they mix freely:

* **From scratch:** animated text, numbers, lists, before and after panels, product shots and an end card. No footage needed.
* **From the user's clips:** phone videos and photos, trimmed and ordered, with titles, step numbers and captions on top.

## When to use this

* "Make me a TikTok ad for my candle shop"
* "Turn these clips into a Reel"
* "I need a 15 second promo for our app launch, vertical and horizontal"
* "Make a YouTube Short that explains what we do"

Don't use it for long videos (over about 90 seconds), editing a film, or making footage that doesn't exist. Spotlight animates and cuts; it doesn't generate realistic video.

## Pick how far you can go

Spotlight works with any AI agent. How far it gets depends on what your agent can do, so check this first and say which one applies:

1. **Full render.** You can run commands on the user's computer (Claude Code, Codex, Cursor and similar). Run the setup check:

   ```
   node scripts/render.mjs --doctor
   ```

   It checks for Node 22 or newer, ffmpeg and a Chrome style browser (Chrome, Edge, Brave or Chromium), and prints the exact install command for anything missing, for Mac, Windows and Linux. If something is missing, show the user that line and ask before installing anything. Until it's fixed, carry on at level 2.

2. **Page only.** You can make files but can't run that check (a chat app with file output, or a computer without the tools). You build the same `video.html` and hand it over. The user opens it in Chrome or Edge, presses Play to watch it with sound, and presses **Download video** to save an MP4. It records in real time, so the tab has to stay open and visible until it says Saved.

3. **Plan only.** You can only write text. You deliver the hooks, the script and the storyboard (steps 1 and 2), plus the filled in `window.VIDEO` object as a code block. Pasted over the sample object in a copy of `templates/video.html`, it becomes the playable page.

Paths like `scripts/render.mjs` and `templates/video.html` are inside this skill's folder. In commands, use the full path to them, and run the commands from the user's project folder.

## What it reads, writes and sends

Say this to the user if they ask, and keep to it:

* **Reads:** only the files the user points it to (clips, photos, a logo, a music file) and the skill's own files.
* **Writes:** only inside a `videos/` folder in the user's project, plus temporary files in the system's temp folder that it deletes when done.
* **Sends:** nothing. Rendering happens on the user's computer. The page loads nothing from the internet, the preview server only listens on the user's own computer, and the browser it uses for rendering is a throwaway copy with its own empty profile, so the user's logins, cookies and history are never touched.
* **Never, without asking:** installing software, posting or uploading anything, or using any account.

## First time: set up the brand

The first time someone uses Spotlight in a folder, look for `videos/brand.json`. If it isn't there, ask these in one short message, together with any brief questions from step 1, so the user only gets one round of questions. Fill in your suggestions so they can just say yes:

1. The brand or channel name, and their handle or website.
2. One or two brand colors. If they don't know, offer to pull them from their logo or site, or suggest a pair. From their answer you work out all four the page needs (background, text, accent and a second accent) and show them in the same message for a yes.
3. A logo file, if they have one.
4. Where the videos will mostly go (TikTok and Reels, YouTube, feed ads), which sets the default format.
5. The caption look: `bold` (big outlined captions, the classic ad look), `clean` (calm, in a dark box) or `creator` (lowercase with a highlight box, like a creator's video).
6. Sound: a built in beat (punchy, hype, chill or bright), their own music track, or silent. And on a Mac, whether they want a voice to read the lines.

Save the answers to `videos/brand.json` like this, and keep the logo itself in `videos/assets/`. Reuse them every time after, and mention they can change them whenever they like.

```json
{ "brand": { "name": "Fern & Co", "bg": "#0E0E12", "ink": "#FFFFFF", "accent": "#FFD23F", "accent2": "#6C4DFF", "logo": "assets/logo.png", "handle": "@fernandco" },
  "format": "vertical", "style": "bold", "transition": "punch", "music": { "beat": "punchy", "volume": 0.5 }, "voice": null }
```

If the agent can't save files, ask the same questions once per conversation instead.

## Steps

### 1. Get the brief

Find out, in one message, only what you don't already know:

* What it's for: the product, offer, event or story.
* Who it's for, and the one thing they should do after watching.
* Where it will run, and how long (default: vertical, 15 to 25 seconds).
* What they have: clips, photos, screenshots, a logo, real numbers or reviews.

Look at every picture and clip they give you before planning. If one doesn't fit the message (off topic, blurry, or with text already printed on it), say so at the storyboard stop and suggest what would work better.

### 2. Write the hooks and the storyboard, then stop

Read `references/ad-craft.md` first. Then write:

* **Three hook options**, each from a different angle, under 10 words each.
* **A storyboard** as a table: scene number, seconds, scene type, what's on screen, the caption or voice line, and the transition. Pick a structure from ad-craft.md and say which. The default length of each scene type is in `references/spec.md`.

Show both and ask the user to pick a hook and approve or change the storyboard. **Don't build until they say go.** Anything you don't know for sure (a price, a number, a review) goes in as a placeholder like `[YOUR PRICE]`, and you ask for it.

### 3. If there are clips, prepare them (full render)

```
node scripts/render.mjs --prep path/to/IMG_1.MOV path/to/IMG_2.MOV --to videos/<slug>/clips
```

This makes fast, browser friendly copies (`clips/01.mp4`, `02.mp4` ...) and a frame sheet for each one, one frame per second, so tile number k is second k. Look at every sheet and pick the best moment for each scene: sharp, well lit, with movement. Note its start second for `from`. Add `--horizontal` for a horizontal video.

At level 2, clips are too big to put inside a page. Use the user's photos or motion graphics instead.

### 4. Build the page

1. Make a folder `videos/<slug>/` and copy `templates/video.html` into it as `video.html`. Put pictures in `videos/<slug>/assets/`, and copy the logo from `videos/assets/` in there too. Every path in the page is relative to its own folder.
2. Edit only the `window.VIDEO` object at the top. `references/spec.md` lists every field and scene type. Start from `videos/brand.json`.
3. Leave the engine below the object alone. If a design truly needs something it can't do, tell the user rather than hacking it.

At level 2, put pictures in as data URLs (base64) so the page is one file with nothing outside it, and keep them small.

### 5. Look before you render (full render)

Render a still from the middle of every scene. It takes seconds and prints each scene's timing:

```
node scripts/render.mjs videos/<slug>/video.html --stills mid --guides
```

Open every PNG in `videos/<slug>/<name>-stills/` and look at it the way a viewer would on a phone. Fix anything cramped, cut off, hard to read or off brand, then look again. You can also pass exact times, like `--stills 0.4,3,7.5`.

### 6. Render (full render)

```
node scripts/render.mjs videos/<slug>/video.html
```

Add `--voice Samantha` (or set `voice` in the spec) to have a Mac voice read every `say` line. `node scripts/render.mjs --voices` lists them. The video's length then follows the voice.

Rendering a 30 second video takes about one to two minutes. If your tools can run it in the background, do, and tell the user it's rendering.

### 7. Check the result

The renderer writes these next to the page, and prints any text that sits outside the safe zone or is too small to read on a phone:

* `<name>.mp4`, the video
* `<name>.srt`, every `say` line timed, to upload as the platform's captions
* `<name>.poster.jpg`, a cover image from the hook
* `<name>.check.jpg`, one frame of every scene with the platform's button areas marked in red
* `<name>.strip.jpg`, the whole video at two frames a second

The stills from step 5 are deleted after a full render, since they're out of date by then.

Then actually look:

1. Open `<name>.check.jpg`. Nothing important should sit in the red areas.
2. Open `<name>.strip.jpg` and go through this list:
   * The hook is readable and striking in the very first second.
   * Every text scene is on screen long enough to read (see Pacing in ad-craft.md).
   * Captions never cover a face or the product.
   * Something changes every 1.5 to 3 seconds.
   * The call to action is on screen for at least 2.5 seconds.
   * The length fits the platform.
   * Clips start on the right moment (no blur, no hand covering the lens).
3. Fix, render again, look again. Don't hand over a video you haven't looked at.

At level 2, open the page yourself if you can and play it. If you can't, tell the user what to check when they press Play.

### 8. Hand it over

Give the user the file paths, the length, and what's in it scene by scene in one or two lines. Then offer the useful next steps:

* the other two hooks as A/B test versions (copy the page, swap scene one, render)
* the same video in another format (copy the page, change `format`, render)
* how to post it: upload the MP4, add the SRT as captions, and in organic posts they can add a trending sound inside the app. Paid ads need music they have rights to, and the built in beats are fine.

To show it playing with sound, run `node scripts/render.mjs videos/<slug>/video.html --preview` and open the address it prints.

## Only in Claude

These use Claude features. Everything above works without them.

* **Claude.ai:** skills need code execution turned on. Build the page as in step 4 at level 2 and hand it over as an HTML artifact, so the user can press Play right in the chat and use Download video to save the MP4. If artifacts aren't available, give them the `video.html` file instead.
* **Claude Code:** the first time, Claude Code asks permission to run `node`. Spotlight's renderer then starts ffmpeg, the browser and, for a Mac voiceover, `say` on its own. Making the video's folder and copying the template may also ask once (`mkdir`, `cp`). Run long renders in the background and keep talking with the user while they finish.

## Rules

* Only use claims, numbers, prices, reviews and results the user gave you. Never write a testimonial or invent a statistic.
* Only use footage, photos, logos and music the user owns or has rights to.
* Never make a video that pretends to be from a real person or company the user doesn't represent.
* Keep one message per video and one call to action.

## Examples

**The user says:** "Make a TikTok ad for my candle shop's fall sale, 20% off this weekend."

**What happens:** The agent checks for `videos/brand.json` and runs the short setup if it's missing. It asks what the shop sells and where people buy, then writes three hooks ("Your apartment should smell like this", a pain angle, a result angle) and a six scene storyboard: hook, two product photos with `kenburns`, a `stat` scene for "20% off", a `list` of scents, and an end card with "Shop the sale". After the user picks a hook and says go, it builds `videos/fall-sale/video.html`, checks the stills, renders a 20 second vertical MP4, reviews the check sheet and strip, and hands over the video, captions and cover.

**The user says:** "Here are 9 clips from our bakery morning. Make a Reel."

**What happens:** The agent preps the clips, reads each frame sheet, and proposes a demo structure: the finished croissants first, then five fast numbered steps at 1.5x speed with `creator` captions, then the result again and "Open 7am, Main St". After approval it builds and renders, checks every clip starts on a clean frame, and hands over a 24 second Reel.
