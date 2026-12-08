# Midas Touch: what you could hand off
Looked at: Claude Code sessions, what you've already automated, git and zsh history, 30 days, 48 sessions (53 things you typed), 166 shell commands, 25 commits in 2 repos. Nothing left this computer.

## Easy wins
### 1. "Only comment where the code isn't obvious"
* **What I saw:** you told Claude this 3 times on 3 different days in invoice-app (Nov 20 to Dec 3), for example "Don't add a comment to every line, only where the code is not obvious".
* **How it would run:** a standing instruction, one line in invoice-app's CLAUDE.md (there isn't one yet, so I'd create it), so Claude follows it without being told.
* **Setup:** about 2 minutes. **Saves:** about 9 minutes a month (3 runs × 3 min × 1, guessed)
* **Touches:** a new CLAUDE.md in invoice-app. Nothing else.

### 2. Morning start-up for bakery-site
* **What I saw:** on 22 days, usually around 8 am, you ran the same chain in your shell: `cd ~/code/bakery-site`, `git pull`, `pnpm install`, `pnpm dev`.
* **How it would run:** a shell function, for example `bake`, that runs those four steps in order when you type it.
* **Setup:** about 5 minutes. **Saves:** about 18 minutes a month (22 runs × 1 min × 0.8, guessed)
* **Touches:** one function added to your ~/.zshrc. It pulls and installs, nothing more.

### 3. "Use pnpm, not npm"
* **What I saw:** you corrected this on 2 days, in both bakery-site and invoice-app, for example "No, use pnpm not npm. We never use npm in this repo".
* **How it would run:** a standing instruction, one line in your global CLAUDE.md so it covers both projects (I didn't find one, so I'd create it).
* **Setup:** about 2 minutes. **Saves:** about 6 minutes a month (2 runs × 3 min × 1, guessed)
* **Touches:** a new global CLAUDE.md in your Claude home. Nothing else.

### 4. Resize new product photos for the shop
* **What I saw:** 5 asks on 5 different days, usually Thursday around 4 pm, in bakery-site, like "resize the new product photos in photos/incoming to 1200 px wide and compress them for the shop". Claude ran the same command 5 times, also usually Thursday around 4 pm: `magick mogrify -resize 1200x -quality 82 -path public/products photos/incoming/*.jpg`. Merged: your ask and that command.
* **How it would run:** a shell function, for example `shop-photos`, that you run when new photos land. It runs that exact command, so there's no ask and no wait.
* **Setup:** about 5 minutes. **Saves:** about 12 minutes a month (4.3 runs × 3.5 min × 0.8, measured: half of the 7 minute median between that ask and your next one)
* **Touches:** writes resized copies into public/products and leaves the originals in photos/incoming. A file in public/products with the same name gets replaced.

### 5. Run the tests and fix what fails
* **What I saw:** you asked "Run the tests and fix anything that fails" 9 times on 9 different days, in both projects, at no fixed time. Claude then ran `pnpm test` (12 times) and `pnpm test -- --run` (9 times). Merged: your ask and those commands.
* **How it would run:** a skill you start with one short command. It runs `pnpm test -- --run` in the current project, fixes what fails, reruns until it passes, and tells you what it changed.
* **Setup:** about 10 minutes. **Saves:** about 14 minutes a month (9 runs × 2 min × 0.8, guessed)
* **Touches:** code in whichever project you run it in. It doesn't commit.

### 6. Monday status update for bakery-site
* **What I saw:** 5 asks on 5 different days, usually Monday around 9 am, like "Summarize last week's changes in bakery-site and draft a short status update for the team". Claude ran `git log --since='1 week ago' --oneline` 5 times, also usually Monday around 9 am. Merged: your ask and that command.
* **How it would run:** a scheduled task that runs on this computer (the desktop app's scheduled tasks) each Monday before 9 am. It reads last week's commits in bakery-site and leaves a draft update for you to read and send yourself.
* **Setup:** about 10 minutes. **Saves:** about 13 minutes a month (4.3 runs × 6 min × 0.5, measured: half of the 12 minute median, and you still read the draft)
* **Touches:** reads bakery-site's git history. It only drafts. It never sends anything to your team; that stays with you.

## Later
### 7. Friday order totals
* **What I saw:** 4 asks on 4 different days, usually Friday around 3 pm, in invoice-app, like "pull this weeks orders from exports/orders.csv and total them by product, biggest first".
* **How it would run:** a small script you run when the export lands. It reads exports/orders.csv, totals this week's orders by product and prints them biggest first. Math on a file is a job code does better than an AI, so the numbers come out the same every time.
* **Setup:** about 20 minutes. **Saves:** about 26 minutes a month (4.3 runs × 7.5 min × 0.8, measured: half of the 15 minute median)
* **Touches:** reads exports/orders.csv in invoice-app. Your order data stays on this computer.

### 8. Version bump, changelog and release notes
* **What I saw:** "Bump version to …" and "Update changelog" commits on the same 10 days, in both repos, usually around 5 pm. You also asked "Write release notes from the commits since the last tag" 3 times in invoice-app, usually Tuesday around 5 pm. Merged: those commits and that ask, because they land at the same hour and look like one release chore. If the release notes are a separate job, tell me and I'll split them.
* **How it would run:** a skill with its own small script: the script bumps the version number, the skill writes the changelog entry and release notes from the commits since the last tag, then commits both. It stops there; pushing stays with you.
* **Setup:** about 20 minutes. **Saves:** about 24 minutes a month (10 runs × 3 min × 0.8, guessed)
* **Touches:** the version number and CHANGELOG.md in whichever repo you run it in, plus one local commit.

## Left out
* Deploying bakery-site (Claude ran `pnpm build`, `npx wrangler deploy`, then checked the site, on 6 days): it's a production deploy, so it could only be a skill that stops and asks before deploying. That saves about 6 minutes a month (6 runs × 2 min × 0.5, guessed) for 10 minutes of setup, so it's below the bar. Say if you want it anyway.
* Starting Docker (`docker compose up -d`, 13 days) and opening localhost:3000 (11 days): they didn't show up as part of the morning chain in #2, so I kept them out. Easy to add to that function if they belong there.
* `code .`, `git status` and `pnpm lint`: short single commands, nothing worth automating.

## Worth knowing
* **Secrets:** the scanner hid what looks like a key, token, password or email address in 3 places: your zsh history at lines 25 and 50, and something you typed in an invoice-app session on Nov 13. Worth deleting those lines and, if it's a real key, changing it.
* **Approvals:** you replied "yes" 11 times and "looks good thanks" 5 times. That's your call to make; I'm not suggesting switching off any checks.
* **Already automated, so not suggested:** your commit-message skill, the wholesale-inbox scheduled task and the prettier hook that runs after edits.
* **Not checked:** there's no /insights summary (it only exists if you've run /insights). Because your Claude home is in a different folder, the scanner read that folder's skills and settings and didn't check cron jobs or launch agents. I found no CLAUDE.md in either repo or your Claude home, which is why #1 and #3 would create new ones.

Pick a number and I'll show you exactly what I'd set up before I touch anything.
