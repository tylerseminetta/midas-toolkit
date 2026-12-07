# Foundry - Idea to MVP

Type in an idea for a website, app or small tool. Foundry studies similar sites, works out what success looks like, lists every page and what it does, cuts that down to a first version, checks the plan with you, and then builds it right in your AI chat or coding agent. No site builder, no paid services, nothing to install.

See it work: [two real runs with screenshots](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/foundry).

This folder is the whole skill. `SKILL.md` is the instructions your AI follows, and the `references` and `templates` folders are pages it reads along the way. This README is for you and isn't needed by the AI.

## What you need

* An AI that can use skills: Claude Code, Claude.ai, ChatGPT on a Business, Enterprise or Edu plan, Codex, or any agent that reads AGENTS.md.
* Nothing else for the normal build. It makes plain web pages that open in any browser.
* Web search turned on, if your AI has it. Without it, Foundry still works but says its research came from memory.
* Node, only for React, Vite or Astro. Foundry only goes that way if you ask, or suggests it for a big site with lots of pages. Either way it checks for Node first and asks before changing plans.

## Get it

You only need this one folder, `skills/foundry`.

* **No terminal:** on the [repo page](https://github.com/tylerseminetta/midas-toolkit), click the green Code button, then Download ZIP. Unzip it and find `skills/foundry` inside.
* **With a terminal:**

  ```bash
  git clone --depth 1 https://github.com/tylerseminetta/midas-toolkit.git ~/Downloads/midas-toolkit
  ```

  The skill is then at `~/Downloads/midas-toolkit/skills/foundry`.

## Install it

### Claude Code

Copy the folder into your skills folder so every project can use it:

```bash
mkdir -p ~/.claude/skills && cp -R ~/Downloads/midas-toolkit/skills/foundry ~/.claude/skills/
```

Or copy it into `.claude/skills/` inside one project to use it only there. Start a new session, then type `/skills` and look for foundry in the list.

### Claude.ai

1. In Settings, open Capabilities and turn on code execution. It may be called "Create and edit files".
2. Zip the folder so the zip holds the `foundry` folder itself, not just the files inside it.
   * **Mac:** don't use Finder's Compress. It slips a hidden `__MACOSX` folder into the zip with a second copy of every file name, and skill uploads expect one folder with one `SKILL.md`. Open Terminal and run:

     ```bash
     cd ~/Downloads/midas-toolkit/skills && zip -r foundry.zip foundry
     ```

     Change the first path if you put the repo somewhere else. The zip lands next to the folder.
   * **Windows:** right click the `foundry` folder, then Send to, then Compressed (zipped) folder.
3. Go to Customize, then Skills. Click +, then Create skill, then Upload a skill, and pick `foundry.zip`.
4. Make sure its switch is on.

In Claude.ai it builds your site as an artifact you can open and share right in the chat.

### ChatGPT

* **Business, Enterprise or Edu:** in the sidebar, open Plugins, then the Skills tab, then Add, then Upload from your computer. Upload the same `foundry.zip` as above. ChatGPT scans it before it becomes available, and your admin may need to allow uploads.
* **Other plans:** make a Project and add every file from this folder to the project's files. Then put this in the project's instructions: "For any website, app or tool idea, follow SKILL.md from the project files step by step, and open the other files when it says to."

In ChatGPT it builds in a canvas where it can, or gives you an `index.html` file to download.

### Codex

```bash
mkdir -p ~/.agents/skills && cp -R ~/Downloads/midas-toolkit/skills/foundry ~/.agents/skills/
```

Or copy it into `.agents/skills/` inside one repo. Restart Codex if it doesn't show up.

### Other agents

If your agent reads AGENTS.md, point it at this repo. If not, paste `SKILL.md` into its custom instructions and give it the other files when it asks.

## Your first run

Type your idea in plain words, like "I have an idea for a website for my dog grooming van". In Claude Code you can also type `/foundry` followed by the idea.

What happens next:

1. It tells you in one line what it's about to do, then asks up to six short questions. Answer what you can, or say "use your best guess".
2. It researches similar sites. Expect a handful of web searches.
3. It shows you a short plan: what success looks like, every page with what it does, and what's left for later. Say yes, or ask for changes.
4. It builds the first version and checks it.
5. It tells you what it built, what sample content to replace, and the next three steps.

All in, expect about 10 to 20 minutes, most of it the build and the checks.

In Claude Code you'll be asked to allow things as they come up: web searches, visits to the pages they find (often once per site, so you may see several of these), creating files in the new project folder, and small commands like making the folder or checking for Node. You can allow each one for the rest of the session. Nothing outside the new project folder gets changed.

A good first result is a site or app you can open and click through, a `PLAN.md` (or a plan document in chat) that explains every choice, and a short list of what to replace with your own words, photos and prices.

## What it does and doesn't do

**Reads:** your messages, the files in this skill, and public web pages it finds while researching.

**Writes:** only the new project folder in Claude Code and Codex, or the artifact or canvas in a chat app. It never edits files outside that folder.

**Sends over the internet:** web searches about the kind of thing you're building, like "mobile dog grooming Portland", and visits to the public pages those searches turn up. It never puts your name, email, street address or other personal details in a search.

**Never does without asking:**

* put your site online,
* install anything,
* sign you up for any service,
* send an email or message,
* spend money.

**Never does at all:**

* invent reviews, stats, credentials, or safety facts like allergens,
* copy another site's words, images or brand,
* add API keys, passwords, analytics or tracking.

## If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Check the folder is named `foundry` with `SKILL.md` directly inside it, then start a new session. In Claude.ai, check its switch is on. |
| Claude.ai or ChatGPT says the upload failed | The zip must hold the `foundry` folder, not just the files, and no `__MACOSX` folder. Make it again with the Terminal command above and retry. |
| It says the research is from memory | Web search is off or not available. Turn it on and ask it to redo the research, or carry on. |
| The page is blank or a button does nothing | Tell it what you clicked and what happened. It will check the code and fix it. |
| The contact or order form doesn't send | That's on purpose. A first version has no server, so the form opens your email app or gives you a Copy button. The plan explains how to hook up a free form service. |
| It wants React or Node and you don't have Node | Say "keep it plain HTML". Everything still works. |

## Remove it

* **Claude Code:** delete `~/.claude/skills/foundry`, or the copy inside your project.
* **Claude.ai:** in Customize, Skills, turn its switch off. To delete it, open it, click the three dots, and choose Delete.
* **ChatGPT:** a workspace admin can delete it from the Skills admin page. If you used a Project, delete the instructions and files you added.
* **Codex:** delete `~/.agents/skills/foundry`, or the copy in your repo.

Removing the skill doesn't touch anything it built for you.
