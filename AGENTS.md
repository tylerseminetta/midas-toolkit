# AGENTS.md

This file is for AI agents working in this repo. If you're a person, the [README](README.md) is a better place to start.

## What's in here

* `skills/` has one folder per skill. Every folder holds a SKILL.md with the instructions for that skill. Some folders also have scripts, templates or reference files that SKILL.md points to.
* Agents live inside their skill's folder as `agent.md`. Each one sets up a helper with its own role and instructions, and its skill can do the same job without it.
* `docs/` has the templates for new skills, agents and pages, and `page-format.md`, the layout every skill page follows.
* `examples/` has before and after screenshots and demo clips. You don't need these to do the work.

## How to find a skill

1. Look at the list below, or list the folders in `skills/`.
2. Read the frontmatter at the top of each SKILL.md. The `description` says what the skill does and when to use it.
3. Pick the skill whose description matches what the user asked for. If none of them match, don't force one. Just do the job the normal way.

## How to use a skill

1. Read the whole SKILL.md before you start.
2. Follow its steps in order. When it points to another file in its folder, open that file when you get to that step.
3. Paths in a SKILL.md are relative to that skill's own folder.
4. If a step needs something you don't have, like a tool or a login, stop and tell the user what's missing instead of guessing.

## How to use an agent

Read the `agent.md` in the skill's folder. The frontmatter has its name and description, and everything under it is its instructions. If your setup supports helpers or subagents, load the file as one. If it doesn't, take on that role yourself while you do the task.

## Skills

<!-- Add one line per skill when it ships, like this:
* [skillname](skills/skillname/SKILL.md): what it does
-->

* [touchstone](skills/touchstone/SKILL.md): Touchstone, which screens a resume against a job post like an applicant tracking system and a recruiter, shows what the parser reads, rewrites it honestly, and finds roles by reading companies' careers sites.
* [prospector](skills/prospector/SKILL.md): Prospector, which finds and screens roles with Touchstone, tailors the resume, and fills applications in a browser. Never submits, creates an account or enters a password without the person's yes. Needs `skills/touchstone`.
* [gilded](skills/gilded/SKILL.md): Gilded, which builds a designed slide deck from a topic, notes or a document, or restyles and tightens an existing one, and exports PowerPoint, PDF or HTML.
* [spotlight](skills/spotlight/SKILL.md): Spotlight, which makes short video ads and TikTok, Reels or Shorts style videos from a brief or the user's clips, and renders them to MP4.
* [foundry](skills/foundry/SKILL.md): Foundry, which turns an idea for a website, app or tool into a researched, scoped and working first version.
* [sluice](skills/sluice/SKILL.md): Sluice, which pulls data from public websites into CSV or JSON, politely: checks robots.txt, waits between requests, stops at logins, paywalls and CAPTCHAs.
* [watchtower](skills/watchtower/SKILL.md): Watchtower, which sets up a personal command center page from the user's projects, tools, connectors and apps, in a colorway and layout they pick.
* [midas-touch](skills/midas-touch/SKILL.md): Midas Touch, which finds routines the user repeats and suggests what to automate, ranked by easy wins and time saved. Suggests only, and builds after a yes.
* [chamberlain](skills/chamberlain/SKILL.md): Chamberlain, a chief of staff across all the user's projects: daily and weekly briefs, top moves, session briefs and wrap ups, research. Advises only.
* [herald](skills/herald/SKILL.md): Herald, an ad campaign manager for small budgets: plan, ads, tracking and weekly reviews. Advises only, and never spends money or touches ad accounts.
* [sandpaper](skills/sandpaper/SKILL.md): Sandpaper, which makes visuals that feel 3D on a flat screen: layered website heroes, scroll stories, app screens and short motion graphics, finished in glass, with a renderer for 60 fps MP4s and checks for smoothness and speed.

## Agents

<!-- Add one line per agent when it ships, like this:
* [agentname](skills/agentname/agent.md): what it does
-->

* [gilded](skills/gilded/agent.md): Gilded's finishing checker as a Claude Code agent. It checks a finished deck for sharp slides and fitting icons, and fixes what it can.
* [midas-touch](skills/midas-touch/agent.md): the Midas Touch daily automator as a Claude Code agent, with its scanner built in.
* [chamberlain](skills/chamberlain/agent.md): the Chamberlain chief of staff as a Claude Code agent.
* [herald](skills/herald/agent.md): the Herald ad campaign manager as a Claude Code agent.
