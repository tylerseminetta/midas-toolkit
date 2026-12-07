# Midas Touch example

A test run of [Midas Touch](../../skills/midas-touch/README.md) on a made up person. Nothing here comes from a real work history.

Sam runs a small bakery's website and an invoicing app with Claude Code. Over 30 days Sam asks for the same few things again and again, corrects Claude the same way more than once, pulls and installs every morning in the shell, and bumps a version number before each release. Sam also pastes a fake key into one chat and types two into the shell, to check that secrets stay hidden.

* [sample-suggestions.md](sample-suggestions.md) is the list Midas Touch handed back: seven easy wins, one for later, what it left out and why, and where the secrets were.
* [sample-scan-summary.json](sample-scan-summary.json) is what the scanner handed the AI. The fake keys never appear in it; `secrets_hidden` just says where they were.
* [make_sample.py](make_sample.py) builds Sam's history so you can try it yourself: run `python3 examples/midas-touch/make_sample.py /tmp/sam` from the repo's folder, then ask Midas Touch to find busywork using only the history in `/tmp/sam`.
