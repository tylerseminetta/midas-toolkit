# Touchstone - ATS Resume Screener

Find out whether your resume would get through a company's hiring system and recruiter, and fix it honestly. Or let it find roles that fit you by reading companies' own careers sites.

This file is for people. The agent reads `SKILL.md`.

## What you need

* Your resume, ideally as a Word file (.docx). A PDF or pasted text works too.
* An AI assistant that can use skills: Claude Code, Claude.ai, ChatGPT or Codex.
* Optional: Python 3, for the exact parse check, the Word file rewrite and reading careers sites in bulk. No packages to install. Without it, the skill still works and tells you which checks it did by hand.

## Install

Copy the whole `touchstone` folder, not just SKILL.md. The `references` and `scripts` folders inside it are part of the skill.

**Claude Code**
1. Download this repo (green Code button, Download ZIP) and unzip it, or clone it.
2. Copy `skills/touchstone` into `~/.claude/skills/` for all your projects, or into `.claude/skills/` inside one project.
3. Start a new Claude Code session in that folder.

**Claude.ai**
1. Turn on code execution: Settings, then Capabilities, then turn on "Create and edit files" (on Team and Enterprise plans an owner turns on skills and code execution for the organization).
2. Zip the `touchstone` folder itself, so the zip has `touchstone/SKILL.md` inside it. On a Mac, right click the folder and choose Compress. On Windows, right click and choose Send to, then Compressed folder.
3. Open Customize, then Skills (claude.ai/customize/skills). Click the plus button, then Create skill, then Upload a skill, and pick the zip. Make sure its toggle is on.
4. Start a new chat.

**ChatGPT and Codex**
ChatGPT and Codex read the same SKILL.md format. Add the `touchstone` folder the way your app installs skills (in Codex, a skills folder such as `~/.codex/skills/`). If your setup only takes instructions, paste in SKILL.md and attach the files from `references` when it asks for them.

## First run

Attach or point to your resume and paste a job post or its link, then ask:

> Will my resume pass the ATS for this job?

Or, to find roles:

> Find me roles in fintech in New York or remote that fit my resume, posted in the last two weeks.

What to expect:

* **One job:** two to five minutes. You get a verdict (Strong, Good, Borderline, Unlikely or Knockout), a score out of 100 with a breakdown, what the hiring system reads from your file, knockouts, keyword gaps, a recruiter's note, and an honest ceiling. Ask for the rewrite and you get a tailored Word file and a list of every change. See `examples/touchstone/screen_report.md` in this repo.
* **Finding roles:** about 15 to 20 minutes for 25 to 30 companies. You get a ranked shortlist with links, including roles with titles you wouldn't have searched. See `examples/touchstone/find_mode_run.md`.
* **Permission prompts:** in Claude Code you'll be asked before it runs Python scripts, searches the web or fetches pages. Say yes to the ones you're comfortable with. Each one is a public page or a script in this folder.

## What it reads, writes and sends

* **Reads** your resume and job posts, and public web pages (company sites and public job feeds) when researching or finding roles.
* **Writes** only what you ask for: a report, a tailored resume, a cover letter, a company list.
* **Sends** web searches and requests to public careers pages and job feeds. Your resume is never sent anywhere. The bulk reader identifies itself honestly as `midas-toolkit-touchstone` and goes slowly (one request a second per site).
* **Never** logs in to anything, applies for you, contacts anyone, or adds anything untrue to your resume.

## If something goes wrong

* **"python3: command not found"** or scripts won't run: the skill falls back to checking by hand and says so. To get the exact checks, install Python 3 from python.org.
* **It can't read your PDF:** the script needs `pypdf` or `pdfplumber` for PDFs. The agent will read the PDF directly instead. A .docx gives the most accurate check.
* **Finding roles can't reach job sites** (common in Claude.ai and ChatGPT, whose code sandboxes have no internet): the skill switches to web fetch for the same public feeds. That's slower but works.
* **A company's board belongs to someone else:** board names sometimes collide. The reader warns you and prints a sample title per board so you can check.

## Remove it

Delete the `touchstone` folder from your skills folder, or turn it off or delete it in Claude.ai's Skills settings. It doesn't install anything else. Any reports or resumes it wrote are ordinary files you can keep or delete.
