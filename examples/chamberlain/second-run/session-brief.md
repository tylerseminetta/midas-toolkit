# Tide Tracker: commit the paywall and add a remote

Goal: get Tide Tracker's work committed and backed up off this computer, starting with `Paywall.swift`.
Done when:
* `git status` is clean on `streaks`, with `Paywall.swift` committed
* `git remote -v` shows a remote
* `git branch -vv` shows `streaks` and `main` both pushed to it
Current state:
* Branch `streaks`, last commit "Add streaks" 4 weeks ago (2026-11-12). `main` is at "First habit model".
* 1 uncommitted change: `Paywall.swift`, new, holding only `struct Paywall {}`.
* No remote, so both branches live only on this computer. No PRs possible yet.
* No earlier session logged for this project, so no last Next.
Start here: `git status`, `git branch -vv`, `Paywall.swift`.
Rules for this project: none (no `CLAUDE.md` or `AGENTS.md`).
Out of scope:
* Building out the paywall or the monthly plan
* Merging `streaks` into `main`
* App Store submission work
Questions to settle first:
* Where should the remote live (for example a new private GitHub repo)? Sam creates it or says yes to creating it.
* Commit `Paywall.swift` as a stub as it stands?
When finished: ask Chamberlain to wrap up.
