# Spotlight - Short Video Ads

Ask for a TikTok, Reel, Short or video ad, and Spotlight writes three hooks, plans every scene with you, then makes an MP4 with captions, music and a call to action. It can start from nothing or from your own phone clips and photos.

![A 16 second ad made with Spotlight](https://github.com/tylerseminetta/midas-toolkit/blob/main/examples/spotlight/demo.gif?raw=true)

## Install

1. Download [spotlight.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/spotlight.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from spotlight.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Make a 15 second vertical TikTok ad for my coffee cart. Cold brew is $5 and we're at the farmers market every Saturday."*

The first time, it asks six quick questions about your brand (name, colors, logo, where you post, caption style, music) and remembers the answers. Then it shows you three hook options and a scene by scene plan, and waits for your go before it builds anything.

## What you need

To render the MP4 on your computer (Claude Code, Codex), three free things:

| | Mac | Windows | Linux |
|---|---|---|---|
| Node 22 or newer | `brew install node` | `winget install OpenJS.NodeJS` | `sudo apt install nodejs` or nodejs.org |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` | `sudo apt install ffmpeg` |
| A Chrome style browser | Chrome | Edge, already there | `sudo apt install chromium` |

No npm install, no accounts, no API keys. Spotlight checks for all three on the first run and tells you the exact command for anything missing. A 20 second video renders in about a minute. In Claude Code, the first time, you'll be asked to allow `node` (it starts ffmpeg and the browser on its own), and maybe a folder being made and a file copied. A spoken voiceover uses the voices built into macOS and is optional; captions work everywhere.

In Claude.ai and ChatGPT you need nothing else. They hand you the video as a page: press Play to watch, then **Download video** to save the MP4. That works in Chrome or Edge, and the tab has to stay open until it says Saved.

## What it touches

* **Reads:** only the files you give it (clips, photos, a logo, a music file).
* **Writes:** only a `videos/` folder in your project: your brand settings, and for each video its page, the MP4, a captions file, a cover image and two check images. Temporary files go to your system's temp folder and are deleted after.
* **Sends over the internet:** nothing. It renders on your computer, using a throwaway browser profile that never sees your logins, cookies or history. The preview it can start only listens on your own computer.
* **Never does without asking:** installing software, posting or uploading anything, or using any account.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything: renders the MP4, cuts your phone clips, Mac voiceover, checks its own work frame by frame |
| Claude.ai | Plans and builds the video as a page in the chat; you press Download video to save the MP4. No phone clips (too big to embed) and no voiceover |
| ChatGPT | Same as Claude.ai, with the page as a file you open in Chrome or Edge |
| Codex | Everything Claude Code does, once Node, ffmpeg and a browser are there |

## Remove it

Delete the `spotlight` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Your videos and brand settings stay in `videos/` until you delete that folder too. Nothing else is installed.
