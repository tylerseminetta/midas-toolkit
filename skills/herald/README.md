# Herald - Ad Campaign Manager

Tell Herald what you sell and what you can spend. It plans your ads, writes them, and reads your results every week to tell you what to keep, pause or change.

![Herald's real campaign plan for a made up dog groomer, with the budget math, next to the search ads it wrote](../../examples/herald/hero.png)

**[Download herald.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/herald.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | What you sell, your prices, how many new customers you can take, and what you can spend a month. |
|:---|:---|
| **You get back** | A one page plan with the math, ads ready to paste, tracking links, a launch checklist, and a weekly review that says what to keep, pause or change. |
| **Best for** | Small businesses and solo founders with a few hundred to a few thousand dollars a month for ads. |
| **Time** | About 10 minutes of questions, then the plan. A weekly review takes a few minutes. |
| **Needs** | Nothing else. Web access lets it check your landing page and look up benchmarks. |

## Get started

1. Download [herald.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/herald.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from herald.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"I want to run ads for my business. Help me plan a campaign."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your business]) --> B[Setup chat]
  B --> C[Math and plan]
  C --> D{You launch}
  D --> E[Weekly review]
  E --> F([Keep, pause, change])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It tells you what it touches, then asks a few questions at a time:** what you sell, your prices, how many new customers you can take, your budget, who buys and why, and your offer. It saves your answers as it goes.
2. **It checks whether you're ready for ads.** Five checks: the math, the offer, the landing page, whether results can be counted, and whether the budget can learn anything. If two or more fail, it says "I wouldn't run ads yet" and gives you a two week fix list instead.
3. **It does the math out loud** in small tables: what a customer is worth, what you can pay for one, and whether your budget is big enough for each channel.
4. **It picks one or two channels and writes everything:** the ads with every Google character counted, briefs for photos and videos, tracking links, decision rules, and a numbered launch checklist.
5. **You launch the ads yourself.** Herald never touches your ad accounts. This is where it waits for you.
6. **Each week you bring your numbers** and it calls every ad: too early, watch, keep, pause or scale. It picks one or two changes at most, written as exact steps, and plans the next ad.

## See it in action

A real test run, start to finish. The business, its numbers and its ad results are all made up.

**The plan.** Bramble & Bath, a one person mobile dog groomer, has $900 a month and about 8 open slots a week. Herald worked out that Meta would need about $280 a day to learn at a $40 target, against $29 available. So it put the whole budget into one Google Search campaign, where people already search for a groomer, and wrote three search ads.

| The ads it wrote | The budget split |
|:---:|:---:|
| <img src="../../examples/herald/gallery/ads-phone.png" width="160" alt="Herald's search ad copy for the dog groomer, 15 headlines and 4 descriptions with character counts"> | <img src="../../examples/herald/gallery/budget-laptop.png" width="560" alt="Herald's budget table: all of it on Google Search, nothing on Meta, free channels alongside"> |

**The week two review.** The owner skipped a week, then brought two weeks of Google Ads exports and a question: *"Since it's working, should I start Facebook ads now too?"* Herald went by the owner's own count of 7 new clients, not Google's 10, and called each ad:

| Ad | Spent | New clients | Cost each | Call |
|---|---|---|---|---|
| Nervous dog ad | $127.65 | 4 | $31.91 | Keep, leading |
| Driveway ad | $113.10 | 2 | $56.55 | Watch |
| No car ride ad | $164.05 | 1 | $164.05 | Pause |

It paused the weak ad group, cut the daily budget from $29 to $21 because the owner only had 4 open slots a week, and said not yet to Facebook, with the math.

The full run, with the plan, every ad, the exports and the review: [Herald example](../../examples/herald/README.md).

## Options

During setup Herald offers these choices. Change any of them later by asking.

* **Review rhythm:** weekly, or every two weeks for very small budgets.
* **How results come in:** an export from your ad platform, screenshots, or typed numbers.
* **Decision style:** steady, careful (waits longer before cutting), or bold (cuts and scales sooner).
* **How blunt it is:** straight talk or gentle.
* **Currency.**
* **Competitor research** from public ad libraries, if you want it.
* **Short video ad scripts.** If [Spotlight](../spotlight/README.md) is installed, Herald hands it the brief to make the video.
* **A slide summary of the plan** for a partner or investor. If [Gilded](../gilded/README.md) is installed, Herald hands it the plan to make the deck.
* **A free channels plan** (reviews, Google Business Profile, email, local groups, partners) to run beside the ads.

## What it touches

* **Reads:** the files in an `ads/` folder in your project, and any export, screenshot or notes you give it.
* **Writes:** only inside that `ads/` folder. In apps that can't save files, it hands you each file to keep in your project. If you say yes to the agent in Claude Code, it also copies one file, `herald.md`, into `~/.claude/agents/`.
* **Sends over the internet:** only web searches and public pages it reads, like your own landing page or public ad libraries. Never your numbers, your customers or your files.
* **Never does without asking:** copy the agent file. It asks once, in Claude Code only.
* **Never does at all:** spend money, launch or change ads, log into ad accounts, ask for a password, or write fake reviews, made up customer counts or fake countdowns. The agent version can't even reach a browser or an ad account connector, because its tools don't include them.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Saves your plan and reviews in `ads/`, reads exports you drop in, and can run as a locked down agent with `claude --agent herald`. |
| Claude.ai | Great. Keep the files it hands back in a Project so it remembers your campaign. |
| ChatGPT | Great. Keep the files it hands back in a project, and upload or paste your exports. Skill uploads may depend on your plan. |
| Codex | Best. Saves to `ads/` in the project it's working in. |

### What you need

Nothing else. No accounts beyond the AI app you already use, and no keys. Web access is optional: with it, Herald reads your landing page and looks up public benchmarks. Without it, Herald gives you a quick phone test to do instead.

### What to expect

It starts by saying what it reads, writes and sends, then asks three or four questions per message. Setup takes about ten minutes, and the plan comes straight after. In Claude Code you'll be asked to allow things the first time they come up: writing files in `ads/` and opening web pages. After the first plan, Claude Code users get one offer to add the agent. Every number it gives you is an estimate, and it says so.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude Code, the folder should be `~/.claude/skills/herald` with `SKILL.md` inside. |
| It can't read your export | Paste the numbers into the chat, or send a screenshot. |
| The numbers look wrong | Ask it to show its working. Every calculation is in a table you can check. |
| It forgot your business | Make sure the `ads/` folder, or the files it handed you, are in the project you opened. |

### Remove it

Delete the `herald` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. If you added the agent in Claude Code, delete `~/.claude/agents/herald.md` too. Your `ads/` folder is yours to keep or delete. Herald leaves nothing anywhere else.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows: setup, the readiness check, budget math, channels, ads, tracking, decision rules, the weekly review, and the templates it fills in. |
| [`agent.md`](agent.md) | The same method as a Claude Code agent, limited to reading and writing files and reading public web pages. |
| [`README.md`](README.md) | This page. |
