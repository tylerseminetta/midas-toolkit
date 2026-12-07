# AGENTS.md

This file is for AI agents working in this repo. If you're a person, the [README](README.md) is a better place to start.

## What's in here

* `skills/` has one folder per skill. Every folder holds a SKILL.md with the instructions for that skill. Some folders also have scripts, templates or reference files that SKILL.md points to.
* Agents live inside their skill's folder as `agent.md`. Each one sets up a helper with its own role and instructions, and its skill can do the same job without it.
* `docs/` has the templates for new skills and agents.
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

None yet.

## Agents

<!-- Add one line per agent when it ships, like this:
* [agentname](skills/agentname/agent.md): what it does
-->

None yet.
