# Midas Touch: what you could hand off
Looked at: Claude Code sessions, what's already automated, git commits and shell history, 30 days (2026-11-07 to 2026-12-07): 48 sessions with 53 typed asks, 25 commits in 2 repos, 163 shell commands. Nothing left this computer.

## Easy wins
### 1. "Run the tests and fix anything that fails"
* **What I saw:** you asked this 9 times on 9 different days, in both bakery-site and invoice-app, no fixed time. Claude then ran `pnpm test` 12 times and `pnpm test -- --run` 9 times (merged into this card).
* **How it would run:** a standing instruction in your global CLAUDE.md: after changing code, run `pnpm test -- --run` and fix failures before saying it's done. You stop asking.
* **Setup:** about 2 minutes. **Saves:** about 18 minutes a month (9 runs × 2 min × 1, guessed)
* **Touches:** your global CLAUDE.md (or both projects' files if you'd rather keep it local). Turns take a little longer because tests run every time.

### 2. "Don't add a comment to every line"
* **What I saw:** you corrected this 3 times on 3 days in invoice-app, e.g. "Don't add a comment to every line, only where the code is not obvious".
* **How it would run:** a standing instruction in invoice-app's CLAUDE.md: comment only where the code isn't obvious.
* **Setup:** about 2 minutes. **Saves:** about 9 minutes a month (3 runs × 3 min × 1, guessed)
* **Touches:** invoice-app/CLAUDE.md only.

### 3. Morning start on the bakery site
* **What I saw:** in your shell, `cd ~/code/bakery-site` → `git pull` → `pnpm install` → `pnpm dev`, 21 times on 21 days, usually around 8 am.
* **How it would run:** a shell function (say `bake`) in ~/.zshrc that does all four in one go and stops if the pull fails.
* **Setup:** about 5 minutes. **Saves:** about 17 minutes a month (21 runs × 1 min × 0.8, guessed)
* **Touches:** ~/.zshrc. Optional: add `docker compose up -d` (17 times on 14 days) and `code .` if they belong to the same start.

### 4. "Use pnpm, not npm" in bakery-site
* **What I saw:** you corrected this 2 times on 2 days in bakery-site: "No, use pnpm not npm. We never use npm in this repo".
* **How it would run:** a standing instruction in bakery-site's CLAUDE.md: use pnpm for everything, never npm.
* **Setup:** about 2 minutes. **Saves:** about 6 minutes a month (2 runs × 3 min × 1, guessed)
* **Touches:** bakery-site/CLAUDE.md. One question for you: Claude deployed with `npx wrangler deploy` 6 times. If "never npm" covers npx too, the line should say `pnpm exec wrangler deploy`.

### 5. Resize new product photos
* **What I saw:** you asked 5 times on 5 days, usually Thursday around 4 pm, in bakery-site: "resize the new product photos in photos/incoming to 1200 px wide and compress them for the shop". Each time Claude ran the same `magick mogrify -resize 1200x -quality 82 -path public/products photos/incoming/*.jpg` (merged).
* **How it would run:** a shell function (or a `photos` script in package.json) that runs that one command when you drop new photos in.
* **Setup:** about 5 minutes. **Saves:** about 14 minutes a month (5 runs × 3.5 min × 0.8; 7 min measured from ask to next ask, halved)
* **Touches:** writes resized copies into public/products; the originals in photos/incoming stay as they are. Needs ImageMagick, which you already have.

### 6. Monday status update for the team
* **What I saw:** you asked 5 times, every Monday around 9 am, in bakery-site: "Summarize what changed in bakery-site last week and draft a short status update for the team". Claude ran `git log --since='1 week ago'` each time (merged).
* **How it would run:** a scheduled task on Mondays at 9:00 that reads last week's bakery-site commits and leaves a draft update waiting for you.
* **Setup:** about 10 minutes. **Saves:** about 15 minutes a month (5 runs × 6 min × 0.5; 12 min measured, halved, and you still read the draft)
* **Touches:** your team. It only drafts; you read it and send it yourself. It never sends anything.

### 7. Friday orders total
* **What I saw:** you asked 4 times, every Friday around 3 pm, in invoice-app: "pull this weeks orders from exports/orders.csv and total them by product, biggest first".
* **How it would run:** a scheduled task on Fridays at 15:00 that reads exports/orders.csv and leaves the totals by product, biggest first.
* **Setup:** about 10 minutes. **Saves:** about 15 minutes a month (4 runs × 7.5 min × 0.5; 15 min measured, halved, and you read the result)
* **Touches:** order data, read only (it may hold customer names). Only works if this week's export is in place by 3 pm. If you export it by hand right before asking, a skill you start yourself is the safer form, but it saves only about 6 minutes a month.

## Big wins
None this time. Nothing clears an hour a month on this history.

## Later
### 8. Release chore: version bump, changelog and release notes
* **What I saw:** 10 releases on 10 days across both repos, always "Bump version to 1.4.x" then "Update changelog" two minutes later, around 5 pm. You also asked "Write release notes from the commits since the last tag" 3 times in invoice-app (merged). The version numbers went out of order (bakery-site was 1.4.5 on Nov 16, then 1.4.3 on Nov 19), and neither repo has any tags, which a script would sort out.
* **How it would run:** a skill with its own small script: you type one command, it picks the next version, writes the changelog entry and release notes from commits since the last release, commits both and tags it. It does not push or deploy.
* **Setup:** about 20 minutes. **Saves:** about 58 minutes a month (10 runs × 6 min × 0.8, guessed, plus 3 release-notes asks × 4 min × 0.8, measured 8 min halved; partly guessed)
* **Touches:** package.json version, the changelog and commits/tags in both repos.

## Left out
* **"Deploy the site"** (3 asks; Claude ran build → `wrangler deploy` → check the site 6 times): it goes to production, so it would have to stop and ask before deploying, and at 3 asks it saves about 5 minutes a month (3 × 2 × 0.8, guessed). Say so if you want a deploy skill that builds, asks, deploys and checks anyway.
* **Quick approvals:** you typed "yes" 11 times and "looks good thanks" 5 times. Whether any of those steps could be allowed up front is your call; I wouldn't loosen anything around deploys.
* **Single short commands:** `git status` (20), `code .` (23), `open http://localhost:3000` (12), `pnpm lint` (5). Nothing much to save on one short command.
* **Already automated:** the commit-message skill, the prettier hook after edits and the wholesale-inbox scheduled task. Nothing above overlaps them.

## Worth knowing
* **Secrets to clean up:** your shell history, lines 28 and 54, has what looks like a live key or password, and something secret looking was typed into a Claude Code session in invoice-app. The scanner hid them and I haven't seen them. Clean them out and change those keys.
* No /insights summary exists yet, so that source was skipped. Because I was pointed at a different Claude home folder, cron jobs and launch agents weren't checked.

Pick a number and I'll show you exactly what I'd set up before I touch anything.
