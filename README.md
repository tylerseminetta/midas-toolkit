# Midas Toolkit

AI skills and agents to boost your productivity. Free to use, free to change.

## What this is

This is a library of skills and agents you can drop into Claude Code, Claude.ai, ChatGPT, Codex, and other AI agents.

A skill is a folder with a SKILL.md file inside. It teaches your agent how to do one job well, like making visuals for a website, cutting a video, or auditing a site. An agent sets up a helper with its own role and instructions. Ours come packed inside a skill, so one download gets you both.

You don't need to know how to code to use any of this. Pick what you want, download one zip, and ask your AI to do the job.

## How to install

Every skill installs the same way, wherever you use it.

1. **Download the zip.** Each skill has its own zip in the tables below, and they're all on the [Releases page](https://github.com/tylerseminetta/midas-toolkit/releases/latest). You don't need to unzip it.
2. **Add it to your AI.**
   * **Claude Code or Codex:** tell it *"Install the skill from touchstone.zip in my Downloads folder."* It puts it in the right place for you. If you'd rather do it yourself, unzip it into `~/.claude/skills/` for Claude Code.
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. **Try it.** Every skill's page starts with a first thing to say, so you see it work right away.

**Agents come inside their skill's zip.** In Claude Code, the first time you use one, it offers to add the agent too. Everywhere else, the skill does the job on its own.

**Before you install anything,** each skill's page tells you what it reads, what it writes, what it sends over the internet, and how to remove it. No surprises.

**To remove a skill,** delete its folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT.

### Other agents

If your agent doesn't take skills, open the skill's SKILL.md and paste it into the agent's custom instructions. Agents that read AGENTS.md, like Cursor, can also use a clone of this whole repo as is.

## Skills

| Name | What it does | Download | Demo |
|---|---|---|---|
| [Touchstone - ATS Resume Screener](skills/touchstone/README.md) | Checks your resume the way a hiring system and a recruiter would, shows what the system actually reads, gives a pass or reject verdict, and rewrites it honestly. Can also find roles by reading companies' own careers sites. | [touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip) | [Before and after](examples/touchstone/README.md) |
| [Prospector - Job Finder and Applier](skills/prospector/README.md) | Finds roles that fit you, tailors your resume for each, and fills in the application on the employer's site. Stops before every submit, account and password. Needs Touchstone. | [prospector.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/prospector.zip) | [Practice application](examples/prospector/README.md) |
| [Gilded - Deck Builder and Polisher](skills/gilded/README.md) | Builds a slide deck that looks designed from a topic, notes or a document, or cleans up an old one. Exports PowerPoint, PDF or HTML, with five themes and about twenty layouts. | [gilded.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/gilded.zip) | [Before and after](examples/gilded/README.md) |
| [Spotlight - Short Video Ads](skills/spotlight/README.md) | Turns a short brief or your phone clips into a TikTok, Reel, Short or video ad with a hook, captions, music and a call to action, rendered free on your own computer. | [spotlight.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/spotlight.zip) | [Watch](examples/spotlight/README.md) |
| [Foundry - Idea to MVP](skills/foundry/README.md) | Type in an idea for a website, app or tool. It studies similar sites, picks the pages and features for a first version, and builds it right in your chat or coding agent. | [foundry.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/foundry.zip) | [Two real runs](examples/foundry/README.md) |
| [Sluice - Web Scraper](skills/sluice/README.md) | Pulls data from public websites into a clean spreadsheet or JSON file, across many pages and JavaScript sites. Checks robots.txt, goes slowly, and stops at logins and CAPTCHAs. | [sluice.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/sluice.zip) | [Three real runs](examples/sluice/README.md) |
| [Watchtower - Command Center](skills/watchtower/README.md) | Builds a personal dashboard of your projects, tools, connectors and apps, with what needs you at the top, in six colorways and four layouts. | [watchtower.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/watchtower.zip) | [Screenshots](examples/watchtower/README.md) |
| [Midas Touch - Daily Automator](skills/midas-touch/README.md) | Finds the routine work you keep doing by hand and ranks what your AI could take over, easy wins first, with the time each one saves. Asks before reading anything and sets nothing up without your yes. | [midas-touch.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/midas-touch.zip) | [Sample list](examples/midas-touch/sample-suggestions.md) |
| [Chamberlain - Chief of Staff](skills/chamberlain/README.md) | Keeps all your projects in view. Tells you what matters today and your top three moves, writes daily and weekly briefs, and preps and wraps up work sessions. Advises only. | [chamberlain.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/chamberlain.zip) | [Monday brief](examples/chamberlain/monday-brief.md) |
| [Herald - Ad Campaign Manager](skills/herald/README.md) | Plans ad campaigns on a small budget: audience, offer, channels, ad copy, budget split and tracking, then a weekly review of what to keep, pause or change. Never spends money or touches your ad accounts. | [herald.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/herald.zip) | [Dog groomer campaign](examples/herald/README.md) |

## Agents

These come packed inside their skill, so there's nothing extra to download. Outside Claude Code, the skill does the same job on its own.

| Name | What it does | Download | Demo |
|---|---|---|---|
| [Midas Touch - Daily Automator](skills/midas-touch/agent.md) | The same daily automator as a Claude Code agent, with its scanner built in. It comes in the skill's zip, and the skill offers to add it the first time you use it in Claude Code. | [midas-touch.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/midas-touch.zip) | [Sample list](examples/midas-touch/sample-suggestions.md) |
| [Chamberlain - Chief of Staff](skills/chamberlain/agent.md) | Your chief of staff as a Claude Code agent you can hand project questions to. It comes in the skill's zip, and the skill offers to add it the first time you use it in Claude Code. | [chamberlain.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/chamberlain.zip) | [Monday brief](examples/chamberlain/monday-brief.md) |
| [Herald - Ad Campaign Manager](skills/herald/agent.md) | The ad campaign manager as a Claude Code agent. It comes in the skill's zip, and the skill offers to add it the first time you use it in Claude Code. | [herald.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/herald.zip) | [Dog groomer campaign](examples/herald/README.md) |

## Need this customized for your business?

These skills are built to work for anyone. If you want one shaped around your own tools, your brand, or the way your team works, I can build it for you.

Email me at [tyler.seminetta@gmail.com](mailto:tyler.seminetta@gmail.com).

## How to contribute

Got an idea for a skill or agent? Open an issue with the Request a skill template and tell me what you want it to do. Found something broken? Use the Bug report template.

Want to send your own? Read [CONTRIBUTING.md](CONTRIBUTING.md) first, then open a pull request.

## License

MIT. Use it, change it, and use it for paid work too. Just keep the license file with it. See [LICENSE](LICENSE).
