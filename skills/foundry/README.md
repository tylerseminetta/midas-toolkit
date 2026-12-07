# Foundry - Idea to MVP

Type in an idea for a website, app or small tool. Foundry studies similar sites, works out what success looks like, lists every page and what it does, cuts that down to a first version, checks the plan with you, and then builds it right in your AI chat or coding agent. You end up with a working site or app you can click through, plus a plan that says what was built, what was left for later, and why.

See it work: [two real runs with screenshots](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/foundry).

## Install

1. Download [foundry.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/foundry.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from foundry.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"I have an idea for a website for my mobile dog grooming business. Use the Foundry skill."*

In Claude Code it installs to `~/.claude/skills/foundry`, and in Codex to `~/.agents/skills/foundry`. If your AI doesn't know the skill straight away, start a new session.

## What you need

Nothing else. The normal build is plain web pages that open in any browser, with nothing to install.

* Web search helps. If your AI has it, keep it on. Without it, Foundry still works and tells you its research came from memory.
* Node is only needed for React, Vite or Astro, and Foundry only goes that way if you ask or your site has lots of pages. It checks for Node first, tells you plainly if it's missing (it's free from nodejs.org), and offers plain HTML instead. It never installs it for you.

## What it touches

* **Reads:** your messages, its own files, and public web pages it finds while researching.
* **Writes:** only the project folder for your site in Claude Code and Codex, or the artifact or canvas in a chat app. Nothing outside that folder.
* **Sends over the internet:** web searches about the kind of thing you're building, like "mobile dog grooming Portland", and visits to the public pages those searches find. Never your name, email, street address or other personal details.
* **Never does without asking:** put your site online, install anything, sign you up for a service, send an email or message, or spend money.
* **Never does at all:** invent reviews, stats, credentials or safety facts like allergens, copy another site's words, images or brand, or add API keys, passwords, analytics or tracking.

## Where it works

| App | How well |
|---|---|
| Claude Code | Best. Builds a real project folder with a plan, checks the pages in a browser if it can, and tells you how to put it online for free. |
| Claude.ai | Great. Builds one artifact you can open and share right in the chat, plus the plan as its own document. |
| ChatGPT | Good. Skill uploads need a Business, Enterprise or Edu plan. Builds in a canvas where it can, or gives you an `index.html` to download. |
| Codex | Best. The same project folder as Claude Code. |
| Cursor and other coding agents | Good. Point them at `SKILL.md` and they build the same folder. |

## What to expect

It says in one line what it's about to do, asks up to six short questions (you can say "use your best guess"), researches similar sites, and shows you a short plan. It builds after you say yes, then checks its work and tells you what to replace with your own words, photos and prices. Expect about 10 to 20 minutes.

In Claude Code you'll be asked to allow things as they come up: web searches, page visits (often once per site), creating files in the new folder, and small commands like making the folder. You can allow each one for the rest of the session.

## If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/foundry` with `SKILL.md` inside. |
| It says the research is from memory | Web search is off. Turn it on and ask it to redo the research, or carry on. |
| The page is blank or a button does nothing | Tell it what you clicked and what happened. It will find the problem and fix it. |
| The order or contact form doesn't send | That's on purpose. A first version has no server, so the form opens your email app or gives you a Copy button. The plan explains how to connect a free form service later. |

## Remove it

Delete the `foundry` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. It sets up nothing else. The sites it built for you stay where they are.
