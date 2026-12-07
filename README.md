# Midas Toolkit

AI skills and agents to boost your productivity. Free to use, free to change.

## What this is

This is a library of skills and agents you can drop into Claude Code, Claude.ai, and other AI agents.

A skill is a folder with a SKILL.md file inside. It teaches your agent how to do one job well, like making visuals for a website, cutting a video, or auditing a site. An agent is a single file that sets up a helper with its own role and instructions.

You don't need to know how to code to use any of this. Pick what you want, copy it in, and ask your agent to do the job.

## How to install a skill

### Claude Code

1. Clone this repo, or download it as a zip from the green Code button.
2. Copy the skill's folder into `~/.claude/skills/` so it works in every project, or into `.claude/skills/` inside one project so it only works there.
3. Start a new Claude Code session. Claude picks the skill up on its own when what you ask matches it. You can also call it by name with a slash, like `/skillname`.

Agents work the same way. Copy the file from `agents/` into `~/.claude/agents/` or `.claude/agents/`, and Claude Code can hand work to it.

### Claude.ai

1. Download the skill's folder and zip it up. The zip should have the folder at the top, with SKILL.md inside it.
2. In Claude.ai, open Settings and find Skills. Upload the zip there.
3. Make sure code execution is turned on, since skills need it. Then just ask for the job in a chat.

### Other agents

Most agents can read plain instructions, so you've got two easy options.

* If your agent reads AGENTS.md (Codex, Cursor and plenty of others do), put this repo in your project or point the agent at it. AGENTS.md tells it where everything is.
* If it doesn't, open the SKILL.md you want and paste it into the agent's custom instructions.

## Skills

| Name | What it does | Demo |
|---|---|---|

Nothing here yet. The first skills are on the way.

## Agents

| Name | What it does | Demo |
|---|---|---|

Nothing here yet either.

## Need this customized for your business?

These skills are built to work for anyone. If you want one shaped around your own tools, your brand, or the way your team works, I can build it for you.

Email me at [tyler.seminetta@gmail.com](mailto:tyler.seminetta@gmail.com).

## How to contribute

Got an idea for a skill or agent? Open an issue with the Request a skill template and tell me what you want it to do. Found something broken? Use the Bug report template.

Want to send your own? Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then open a pull request.

## License

MIT. Use it, change it, and use it for paid work too. Just keep the license file with it. See [LICENSE](LICENSE).
