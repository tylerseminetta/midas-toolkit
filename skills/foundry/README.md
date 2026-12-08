# Foundry - Idea to MVP

Type in an idea for a website, app or small tool. Foundry researches it, plans it with you, and builds a working first version right in your AI chat.

![Foundry turned a bakery idea into a working preorder website, and a chores idea into a working app](../../examples/foundry/hero.png)

**[Download foundry.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/foundry.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| | |
|---|---|
| **You give it** | One or two sentences about your idea, like "a website where people can preorder bread from my market stall." |
| **You get back** | A working site or app you can click through, plus a plan that says what was built, what was left for later, and why. |
| **Best for** | Small businesses, side projects and anyone who wants a real first version without a site builder. |
| **Time** | About 10 to 20 minutes. |
| **Needs** | Nothing else. Web search makes the research better. |

## Get started

1. Download [foundry.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/foundry.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from foundry.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"I have an idea for a website for my mobile dog grooming business. Use the Foundry skill."*

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your idea]) --> B[A few quick questions]
  B --> C[Study similar sites]
  C --> D[Every page and feature]
  D --> E[Cut to a first version]
  E --> F{Your OK}
  F --> G[Build and check it]
  G --> H([Working site or app])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,H io
```

1. **It asks up to six short questions:** who it's for, the one thing they should be able to do, sites you like, what you already have, and whether it needs to take orders, bookings or logins. Say "use your best guess" to any of them.
2. **It studies similar sites and apps** on the web to see what the good ones lead with and where the weak ones lose people.
3. **It decides what success looks like,** like "a regular can preorder this Saturday's loaf in under a minute."
4. **It lists every page and everything each page does,** then cuts that down to a first version you could show people this week.
5. **It shows you the plan and waits for your yes.** This is the only stop.
6. **It builds it, checks it in a browser where it can, and hands it back** with a list of what to swap for your own words, photos and prices.

## See it in action

Two real test runs, start to finish. Both businesses and everyone in them are made up.

**A website.** One message in: *"I sell sourdough bread and pastries at a Saturday farmers market. I want a website where people can see what I bake and preorder."* Out came three pages, a working preorder form with a Thursday night cutoff, and a plan.

| Home on a laptop | Preorder on a phone |
|---|---|
| ![Bakery home page on a laptop](../../examples/foundry/bakery-website/screenshots/home-laptop.png) | ![Bakery preorder page on a phone](../../examples/foundry/bakery-website/screenshots/order-phone.png) |

**An app.** One message in, with no answers to any questions: *"Make me an app my roommates and I can use to split chores fairly. Just build it."* Out came a single page app that counts real minutes per person, and a plan with every guess marked as a guess.

| This week on a phone | Fair share on a laptop |
|---|---|
| ![Chore app week view on a phone](../../examples/foundry/chore-app-artifact/screenshots/m-week.png) | ![Chore app balance view on a laptop](../../examples/foundry/chore-app-artifact/screenshots/d-fair.png) |

The full runs, with both plans, every screenshot and what each run changed in the skill: [Foundry examples](../../examples/foundry/README.md).

## Options

* **Where it builds** follows where you're running. In Claude.ai it builds one artifact you can open and share right in the chat. In ChatGPT it builds in a canvas. In Claude Code and Codex it builds a real project folder.
* **Plain pages by default.** It builds plain web pages that open in any browser with nothing to install. Ask for React, Vite or Astro and it will use them, and it suggests Astro on its own if your site has lots of pages or a blog.
* **Skip the questions** by saying "just build it." It makes sensible guesses and marks every one in the plan.
* **Bring your own stuff.** Give it your name, colors, logo, photos, prices or an address up front and it uses them instead of samples.
* **Group apps.** For an app a team or household shares, it uses shared storage where your tool offers it, and says clearly on screen when data only lives on one device.

## What it touches

* **Reads:** your messages, its own files, and public web pages it finds while researching.
* **Writes:** only the project folder for your site in Claude Code and Codex, or the artifact or canvas in a chat app. Nothing outside that folder.
* **Sends over the internet:** web searches about the kind of thing you're building, like "mobile dog grooming Portland", and visits to the public pages those searches find. Never your name, email, street address or other personal details.
* **Never does without asking:** put your site online, install anything, sign you up for a service, send an email or message, or spend money.
* **Never does at all:** invent reviews, stats, credentials or safety facts like allergens, copy another site's words, images or brand, or add API keys, passwords, analytics or tracking.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Builds a real project folder with a plan, checks the pages in a browser if it can, and tells you how to put it online for free. |
| Claude.ai | Great. Builds one artifact you can open and share right in the chat, plus the plan as its own document. |
| ChatGPT | Good. Skill uploads need a Business, Enterprise or Edu plan. Builds in a canvas where it can, or gives you an `index.html` to download. |
| Codex | Best. The same project folder as Claude Code. |
| Cursor and other coding agents | Good. Point them at `SKILL.md` and they build the same folder. |

### What you need

Nothing else. The normal build is plain web pages with nothing to install.

* Web search helps. If your AI has it, keep it on. Without it, Foundry still works and tells you its research came from memory.
* Node is only needed for React, Vite or Astro. Foundry checks for it first, tells you plainly if it's missing (it's free from nodejs.org), and offers plain pages instead. It never installs it for you.

### What to expect

It says in one line what it's about to do, asks its questions, researches, and shows you a short plan. It builds after you say yes, then checks its work. In Claude Code you'll be asked to allow things as they come up: web searches, page visits (often once per site), creating files in the new folder, and small commands like making the folder. You can allow each one for the rest of the session. In Claude Code it installs to `~/.claude/skills/foundry`, and in Codex to `~/.agents/skills/foundry`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/foundry` with `SKILL.md` inside. |
| It says the research is from memory | Web search is off. Turn it on and ask it to redo the research, or carry on. |
| The page is blank or a button does nothing | Tell it what you clicked and what happened. It will find the problem and fix it. |
| The order or contact form doesn't send | That's on purpose. A first version has no server, so the form opens your email app or gives you a Copy button. The plan explains how to connect a free form service later. |

### Remove it

Delete the `foundry` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. It sets up nothing else. The sites it built for you stay where they are.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, step by step, from the questions to the hand back. |
| [`references/research.md`](references/research.md) | How it picks similar sites to study and what it looks for in them. |
| [`references/scope.md`](references/scope.md) | How it cuts a full feature list down to a real first version. |
| [`references/build.md`](references/build.md) | Design rules for every build, plus the limits of each place it can build: chat apps, project folders and group apps. |
| [`templates/PLAN.md`](templates/PLAN.md) | The plan it fills in and hands you. |
