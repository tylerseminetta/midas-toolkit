# Herald - Ad Campaign Manager

Herald plans and runs ad campaigns for a small business on a small budget. Tell it what you sell and what you can spend, and you get a one page plan, ads ready to paste, tracking links, a launch checklist, and a weekly review that says what to keep, pause or change. It only plans and advises. You do every click in your ad accounts yourself.

See it work on a made up business: [a dog groomer's campaign](../../examples/herald/).

## Install

1. Download [herald.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/herald.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from herald.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"I want to run ads for my business. Help me plan a campaign."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

Herald starts with a short setup chat, about ten minutes. It asks what you sell, your prices and margin, the one result you want (bookings, sales, calls or leads), how many new customers you can take a week, your budget, who buys, and your offer. Then it writes the plan.

## What you need

Nothing else. No accounts beyond the AI app you already use, and no keys. Web access is optional: with it, Herald reads your landing page and looks up public benchmarks. Without it, Herald gives you a quick phone test to do instead.

## What it touches

* **Reads:** the files in an `ads/` folder in your project, and any export, screenshot or notes you give it.
* **Writes:** only inside that `ads/` folder. In apps that can't save files, it hands you each file to keep in your project. If you say yes to the agent in Claude Code, it also copies one file, `herald.md`, into `~/.claude/agents/`.
* **Sends over the internet:** only web searches and public pages it reads, like your own landing page or public ad libraries. Never your numbers, your customers or your files.
* **Never does without asking:** copy the agent file. It asks once, in Claude Code only.
* **Never does at all:** spend money, launch or change ads, log into ad accounts, or ask for a password. The agent version can't even reach a browser or an ad account connector, because its tools don't include them.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything. Saves your plan and reviews in `ads/`, reads exports you drop in, and can run as a locked down agent with `claude --agent herald`. |
| Claude.ai | Everything. Keep the files it hands back in a Project so it remembers your campaign. |
| ChatGPT | Everything. Keep the files it hands back in a project, and upload or paste your exports. |
| Codex | Everything. Saves to `ads/` in the project it's working in. |

## If something goes wrong

* **It doesn't show up.** Start a new session. If you installed by hand, check that the `herald` folder has `SKILL.md` directly inside it.
* **It can't read your export.** Paste the numbers into the chat, or send a screenshot.
* **The numbers look wrong.** Ask Herald to show its working. Every calculation is in a table you can check.
* **It forgot your business.** Make sure the `ads/` folder, or the files it handed you, are in the project you opened.

## Remove it

Delete the `herald` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. If you added the agent in Claude Code, delete `~/.claude/agents/herald.md` too. Your `ads/` folder is yours to keep or delete. Herald leaves nothing anywhere else.
