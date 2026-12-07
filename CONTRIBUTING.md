# Contributing

Thanks for wanting to help. Here's how it works.

## Asking for a skill or agent

Open an issue and pick Request a skill. Tell me what you want done, who it's for, and what a good result looks like. A real example helps a lot.

## Sending your own

1. Copy `docs/skill template` into `skills/` and rename the folder to your skill's name. For an agent, also copy `docs/agent template/AGENT.md` into that same folder as `agent.md`, so one zip installs both.
2. Fill in the name and description. The description matters most, because it's how an agent decides when to use it.
3. Fill in the skill's README.md from the template. Keep the install steps as they are, and be honest about what it reads, writes and sends, and where it works.
4. Install it from its zip and test it for real in at least one app, and say which one in your pull request. You can build the zips yourself with `.github/scripts/package_skills.sh`.
5. If you can, add a before and after or a short clip to `examples/`.
6. Add a line for it to the table in README.md and the list in AGENTS.md.
7. Open a pull request.

## A few rules

* One skill or agent per pull request.
* Write it yourself. Don't copy from other skill repos.
* No API keys, passwords or personal info in any file.
* Keep the writing plain, like you're explaining it to a friend.
* By sending a pull request, you agree your work goes out under the MIT license.
