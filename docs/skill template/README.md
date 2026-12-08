# Skillname - Short description

One plain sentence on what someone gets.

![What the hero shows, in words](../../examples/skillname/hero.png)

**[Download skillname.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/skillname.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

<!-- Layout rules: docs/page-format.md. Model page: skills/foundry/README.md. If the skill ships an agent.md, add the agent line from page-format.md under Get started. -->

## At a glance

| **You give it** | ... |
|:---|:---|
| **You get back** | ... |
| **Best for** | ... |
| **Time** | ... |
| **Needs** | ... |

## Get started

1. Download [skillname.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/skillname.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from skillname.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"The first thing to say, written so it works on the first try."*

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([What goes in]) --> B[First step]
  B --> C[Next step]
  C --> D{Your OK}
  D --> E[Last step]
  E --> F([What comes out])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **First step in one line.** A short follow up.
2. **Next step.** ...

## See it in action

One line on where these came from, and whether the people in them are made up.

**A run.** What went in: *"The exact words."* What came out, in one sentence.

| Before or first view | After or second view |
|:---:|:---:|
| <img src="../../examples/skillname/gallery/one.png" width="400" alt="What this shows"> | <img src="../../examples/skillname/gallery/two.png" width="400" alt="What this shows"> |

The full runs: [Skillname examples](../../examples/skillname/README.md).

## Options

* **An option.** What it does in one or two sentences.

## What it touches

* **Reads:** ...
* **Writes:** ...
* **Sends over the internet:** ...
* **Never does without asking:** ...
* **Never does at all:** ...

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | ... |
| Claude.ai | ... |
| ChatGPT | ... |
| Codex | ... |

### What you need

Anything that has to be on your computer, and how to get it. If nothing, say "Nothing else."

### What to expect

What happens after the first message, how long it takes, and what it will ask permission for.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude.ai, check the skill's switch is on. In Claude Code, the folder should be `~/.claude/skills/skillname` with `SKILL.md` inside. |

### Remove it

Delete the `skillname` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. List anything else it set up and how to remove that too.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows. |
