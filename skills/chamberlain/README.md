# Chamberlain - Chief of Staff

Tell it about your projects once. From then on it tells you what matters today and your top three moves, writes your briefs, and never touches your work.

![Chamberlain's week ahead brief on a laptop and a daily brief on a phone, from a test run on made up projects](../../examples/chamberlain/hero.png)

**[Download chamberlain.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/chamberlain.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | A short setup chat about what you're working on and where your projects live. After that, questions like "what should I work on?" |
|:---|:---|
| **You get back** | One focus and three moves for today, daily or weekly briefs, a brief before a work session and a log after it, and news on your market and competitors. |
| **Best for** | Solo founders, freelancers and anyone juggling several projects at once. |
| **Time** | A few minutes to set up. After that, a brief whenever you ask, or every weekday on a schedule. |
| **Needs** | Nothing else. To track your project folders, an AI that can see your computer, like Claude Code or Codex. |

## Get started

1. Download [chamberlain.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/chamberlain.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from chamberlain.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: *"Chamberlain, set me up."*

**It also comes with a Claude Code agent.** The first time you use it in Claude Code, it asks whether to add the agent. The agent does the same job as its own helper, in its own space, so big jobs don't clutter your chat. Say no, or use any other app, and the skill still does the whole job. Nothing extra to download either way.

If your AI doesn't know the skill straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Your projects]) --> B{Setup chat}
  B --> C[Read only scan]
  C --> D[Rank the work]
  D --> E[Write the brief]
  E --> F([Focus and three moves])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It starts with a short setup chat.** It asks what you're working on, your goals and hard dates, and what you want from it, with a suggested answer for each question so you can mostly say yes. You only do this once.
2. **It looks, and never touches.** In Claude Code or Codex it scans the project folders you picked: uncommitted work, last commits, branches never pushed, deadlines coming up. In a chat app you tell it what changed instead.
3. **It picks one focus and three moves.** Hard dates this week come first, then the project you said always matters, then work at risk of being lost, then whatever is closest to shipping or earning.
4. **It doesn't nag.** A move that shows up three times with no progress stops being listed, and it asks you once: do it, park it, or drop it. A quiet day gets a two line brief.
5. **It writes the brief and saves it.** Monday covers the week ahead, Tuesday to Thursday are short, Friday reviews the week. News on your market comes with the Monday brief if you turned research on.
6. **You decide.** Every move is a suggestion with the reason behind it. Anything that costs money, touches a live site or posts in public is your call.

## See it in action

A real test run, start to finish, for a solo founder named Sam with a candle shop, an iPhone app, a newsletter and a grant application due Friday. Sam, the shop and every project are made up.

**Briefs.** Sam's first message was *"Chamberlain, set me up."* Setup ended with the Monday week ahead brief: the grant is the only hard date this week, so it leads. On Tuesday the daily brief picked up what had changed: the grant budget was done and the preorder branch was pushed.

| Monday week ahead on a laptop | Tuesday daily on a phone |
|:---:|:---:|
| <img src="../../examples/chamberlain/gallery/monday-laptop.png" width="560" alt="Week ahead brief with the focus, three moves and a board of every project"> | <img src="../../examples/chamberlain/gallery/tuesday-phone.png" width="160" alt="Tuesday daily brief on a phone with the focus and three moves"> |

**A work session.** Before working on the iPhone app, a session brief to paste into a new session: the goal, how to tell it's done, the current state and what to leave alone. After a session on the candle shop, the wrap up it logged, including something it caught: git showed no change matching the fix Sam described, so it asked where that fix was saved.

| Session brief | Wrap up |
|:---:|:---:|
| <img src="../../examples/chamberlain/gallery/session-brief.png" width="400" alt="Session brief for the iPhone app with the goal, done checks, current state and what's out of scope"> | <img src="../../examples/chamberlain/gallery/wrap-up.png" width="400" alt="Wrap up entry with what was done, the state left behind, the next step and a note for Sam"> |

The full text of every brief in this run, plus an earlier run with a research item: [Chamberlain examples](../../examples/chamberlain/README.md).

## Options

* **How often:** briefs every weekday, Mondays only, or only when you ask. Turn the Monday week ahead and Friday week in review on or off.
* **How you get them:** always in chat and saved as a file. Add email to your own address, sent or left as a draft, if you have a mail app connected.
* **On a schedule:** a brief every morning through the Claude desktop app's scheduled tasks, or a cron line it writes for you.
* **Research:** off, weekly with the Monday brief, or daily. Give it competitors, topics and trends to watch, and sources to favor or skip. News you've seen never repeats.
* **How it acts:** direct or gentle, short or full, quiet days, things it must never suggest, and things every brief must have.
* **New projects:** new folders get tracked on their own, or it asks you first.
* **Ask it anything:** "what should I work on?", "daily brief", "brief me on my store", "wrap up", "what's new with my competitors?", "add a deadline" or "park that". To change your setup, tell it what changed.

## What it touches

* **Reads:** the project folders you pick, only to look (files and git history). It also checks the dates on Claude Code's own session files, to show when you last worked on each project. At setup, and only if you say yes, it looks for project folders near your home folder to suggest.
* **Writes:** only its own folder, `Chamberlain` in your home folder. Plain text files you can open, edit or delete any time. In Claude.ai and ChatGPT it writes nothing on your computer; it hands you the files to keep.
* **Sends over the internet:** web searches for the research you turn on, email to you if you turn that on, and, if you use GitHub's `gh` tool, a request to GitHub for your open pull requests. Like anything you do with your AI, what it reads goes to that AI to work on.
* **Never does without asking:** set up a scheduled brief, send email, add the Claude Code agent, or replace its scan script.
* **Never does at all:** change, commit, push or delete anything in your projects, open secret files like `.env`, email anyone but you, send your files to anyone, change your settings, spend money, touch a live site or post anything public.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Best. Scans your project folders, writes every brief, research, email and scheduled briefs. Can also run as an agent. |
| Codex | Great. Everything except the agent and the Claude only extras. Open Codex in the folder that holds your projects and install it there, and allow web access for research. |
| Claude.ai | Good. Briefs, research, session briefs and wrap ups from what you tell it. It can't see your folders, so you paste what changed and keep the files it hands back in a Project. |
| ChatGPT | Good. The same as Claude.ai. |
| Cursor and other coding agents | Good. Point them at `SKILL.md` and they scan and brief the same way. |

### What you need

Nothing else to get started. A few extras turn on more:

* **Project tracking from your folders** needs an AI that can see your computer: Claude Code, Codex or a similar coding agent. Git helps it say more about each project but isn't required.
* **Open pull requests** show up if you have GitHub's `gh` tool installed and signed in.
* **Email briefs** need a mail app connected to your AI, like Gmail under Settings, then Connectors in Claude.
* **A brief every morning** needs your computer awake at that time, and a scheduler: the Claude desktop app's scheduled tasks, or a cron line Chamberlain writes for you.
* **Research** needs web access. Some coding agents, Codex included, block it by default; allow it in your agent's settings.

### What to expect

It says in a few lines what it touches, asks before it looks for your projects, then asks two or three rounds of questions. It saves your answers in `~/Chamberlain` and gives you a first brief.

Its promises are instructions to the AI. What enforces them is your app's permission prompts: nothing gets read outside the folder you're in, written or run without your app asking you first, unless you chose to always allow it. The first time, expect prompts to look for your projects (only if you said yes), create the `Chamberlain` folder and save a few small files, run its scan script, and lock that script so nothing edits it by accident. Choosing the option that says not to ask again for the scan script and for edits in the `Chamberlain` folder keeps later runs quiet. Scheduled runs can only run the scan, write in the `Chamberlain` folder and search the web.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude Code, the folder should be `~/.claude/skills/chamberlain` with `SKILL.md` inside. |
| Lots of permission prompts | When your app asks about the scan script or about edits in the `Chamberlain` folder, choose the option that says not to ask again. |
| No morning brief | Your computer may have been asleep, or the scheduled run hit a permission prompt with nobody there to answer it. Run the same command by hand once to see what it says. |
| It says research is off for this run | Your agent blocks web access. Allow it in your agent's settings. |
| Open pull requests say "not checked" | GitHub's `gh` tool isn't installed or signed in, or the project isn't on GitHub. Everything else still works. |

### Remove it

Delete the `chamberlain` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Then:

* delete `~/.claude/agents/chamberlain.md` if you added the agent;
* delete the `Chamberlain` folder in your home folder, which holds your setup and history (if your computer asks about a locked file, say yes: that's the scan script, locked so nothing edits it by accident);
* remove any scheduled task or cron line you set up for it;
* if you chose always allow for any of its prompts, remove the rules that mention Chamberlain from `~/.claude/settings.json` or your project's `.claude/settings.local.json`.

Nothing else on your computer was changed.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows: setup, ranking, every kind of brief, research and the hard rules. |
| [`agent.md`](agent.md) | The same chief of staff as a Claude Code agent, with the scan built in. Other apps ignore it. |
| [`formats.md`](formats.md) | The shape of every file and brief it writes. |
| [`scan.sh`](scan.sh) | The read only scan of your project folders. It never changes a file, and its only network call is the optional pull request check. |
