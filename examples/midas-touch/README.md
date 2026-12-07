# Midas Touch example

This is a test run of the Midas Touch agent on a made up person. Nothing here comes from a real work history.

Sam runs a small bakery's website and an invoicing app with Claude Code. Over 30 days Sam asks for the same few things again and again, corrects Claude the same way more than once, pulls and installs every morning in the shell, and bumps a version number before each release. Sam also pastes a fake API key into one chat and types another into the shell, so we can check that secrets come out hidden.

## What's in here

* `make_sample.py` builds Sam's pretend history: Claude Code sessions, a shell history, two small git repos, one existing skill, one scheduled task and one hook. Run `python3 make_sample.py some-folder` to make your own copy.
* `sample-scan-summary.json` is what the scanner hands the AI after reading that history. The fake keys never appear in it. Instead `secrets_hidden` says where they were (a chat and two shell history lines) so the person can clean them out. The tool output that held a key was never read at all.
* `sample-suggestions.md` is the list the agent handed back.

## Try it yourself

1. From the repo's folder, run `python3 examples/midas-touch/make_sample.py /tmp/sam`
2. Install Midas Touch in Claude Code as the [install guide](../../skills/midas-touch/README.md) shows (the skill or the agent, either works).
3. In Claude Code, ask: "Use Midas Touch to find busywork I could hand off. Use only the history in /tmp/sam: Claude home /tmp/sam/claude-home, shell history /tmp/sam/zsh_history, repos under /tmp/sam/code. Keep your files in /tmp/sam/midas-touch."
