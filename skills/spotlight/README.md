# Spotlight: short video ads

Ask your AI for a TikTok, Reel, Short or video ad, and Spotlight writes the hooks, plans every scene with you, and renders an MP4 with captions, music and a call to action. It can start from nothing or from your own phone clips and photos.

![A 16 second ad made with Spotlight](../../examples/spotlight/demo.gif)

The whole skill is this one folder, `spotlight`. That's the only thing you need to copy.

## Install

Grab the folder first: on the repo's main page, press the green **Code** button, then **Download ZIP**, and unzip it. Or clone the repo with git. Either way, you want `skills/spotlight`.

**Claude Code.** Copy the `spotlight` folder into `~/.claude/skills/` to use it everywhere, or into `.claude/skills/` inside one project. Start a new session and ask for a video, or type `/spotlight`.

**Claude.ai.** Zip the `spotlight` folder itself, so the zip has `spotlight/SKILL.md` inside. In Claude.ai, open Settings, find Skills, and upload the zip. Code execution has to be on for skills to work. Claude.ai can't render the MP4 itself, so it hands you the video as a page: press Play to watch, then **Download video** to save the MP4 (in Chrome or Edge, with the tab open until it says Saved).

**Codex.** Copy the `spotlight` folder into `~/.agents/skills/` (older versions use `~/.codex/skills/`), or into `.agents/skills/` in a project. Codex renders the same way Claude Code does.

**ChatGPT.** The desktop app reads the same skill format. Add the `spotlight` folder as a skill there. Like Claude.ai, it gives you the page with the Download video button when it can't render.

**Any other agent.** If it reads AGENTS.md or custom instructions, point it at `SKILL.md`. Agents that can run commands get the full render; the rest get the script, storyboard and page.

## What rendering needs

Three free things. Most computers have Chrome already.

| | Mac | Windows | Linux |
|---|---|---|---|
| Node 22 or newer | `brew install node` | `winget install OpenJS.NodeJS` | `sudo apt install nodejs` or nodejs.org |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` | `sudo apt install ffmpeg` |
| A Chrome style browser | Chrome | Edge (already there) | `sudo apt install chromium` |

No npm install, no accounts, no API keys. To check a computer, run `node scripts/render.mjs --doctor` from this folder. A spoken voiceover uses the voices built into macOS and is optional; captions work everywhere.

## Your first video

Ask something like: *"Make a 20 second TikTok ad for my coffee cart. Our cold brew is $5 and we're at the farmers market every Saturday."*

The first time, it asks six quick questions about your brand (name, colors, logo, where you post, caption style, music) and saves the answers in `videos/brand.json`. Then it shows you three hook options and a scene by scene plan, and waits for your go. After that it builds and renders. A 20 second video takes about a minute on a recent laptop.

You get, in `videos/<name>/`: the MP4, an `.srt` captions file, a cover image, a check sheet showing where the app's buttons will sit, and `video.html`, the editable page. In Claude Code, the first render asks permission to run `node` and `ffmpeg`.

## What it does with your stuff

* It reads only the files you give it.
* It writes only into a `videos/` folder in your project, plus temporary files it cleans up.
* It sends nothing over the internet. Rendering happens on your computer, using a throwaway browser profile that never sees your logins or history.
* It never installs software, posts anything or uses an account without asking you first.

## When something goes wrong

* **"ffmpeg is needed" or "No Chrome style browser found":** the message says the install command for your system. Run `--doctor` again after.
* **A picture shows "missing":** the path in `video.html` is relative to that page's folder. Move the file into `videos/<name>/assets/`.
* **The Download video button makes a choppy file:** keep the tab in front while it records, or render on a computer with the full setup.
* **Text sits under the app's buttons:** the renderer lists every piece of text outside the safe zone. Ask your agent to fix those.

## Remove it

Delete the `spotlight` folder from your skills folder. Your videos stay in `videos/` until you delete them too.
