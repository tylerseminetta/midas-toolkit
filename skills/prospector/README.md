# Prospector - Job Finder and Applier

Find roles that fit you, screen each one honestly, tailor your resume, and fill in the application on the employer's own site. You choose how hands on it is, and it never sends anything without your yes for that application.

This file is for people. The agent reads `SKILL.md`.

## What you need

* **The Touchstone skill, installed too.** Prospector uses it to find and screen roles and to tailor your resume. Install both folders.
* Your resume, ideally as a Word file (.docx).
* An AI assistant that can use skills: Claude Code, Claude.ai, ChatGPT or Codex.
* **To fill forms for you:** a browser tool your assistant can drive, like Claude in Chrome, the Claude desktop app's built in browser, or ChatGPT's agent mode. Without one, Prospector prepares every answer for you to paste.

## Install

Copy both the `touchstone` and `prospector` folders, whole.

**Claude Code:** copy `skills/touchstone` and `skills/prospector` into `~/.claude/skills/` (or `.claude/skills/` in one project), then start a new session. For form filling, install Claude in Chrome or use the desktop app's built in browser.

**Claude.ai:** turn on "Create and edit files" in Settings, Capabilities. Zip each folder separately (`touchstone.zip` with `touchstone/SKILL.md` inside, and `prospector.zip` the same way), then upload both in Customize, Skills (plus button, Create skill, Upload a skill). For form filling, install the Claude in Chrome extension.

**ChatGPT and Codex:** add both folders the way your app installs skills. In ChatGPT, use agent mode for form filling. In Codex, connect a browser tool if you want form filling, or use prep only.

## First run

> Find me operations roles in Chicago or remote that fit my resume and help me apply. Let me hit submit.

On the first run it asks a few short rounds of questions to build your applicant profile (contact details, work authorization, pay expectation, how hands on to be). It saves that as `applicant_profile.md` so it doesn't ask again. In chat apps it hands you the file to keep in a project.

The three comfort levels:

1. **Prep only.** You get the tailored resume and every answer ready to paste.
2. **Fill, you send.** It fills the form and stops on the last page. You click Submit.
3. **Fill and send on your OK.** Same, but it clicks Submit after you say yes to that one application.

What a good result looks like: `examples/prospector/review_sheet.md` in this repo. That's a filled form, stopped before Submit, with every answer and where it came from.

**Permission prompts:** besides the ones Touchstone asks for, you'll be asked before it uses the browser on each site.

## What it reads, writes and sends

* **Reads** your resume, your applicant profile, job posts and public careers pages.
* **Writes** your applicant profile, a log of applications (`applications.md`), and tailored resumes.
* **Types into job sites** only the answers it shows you on the review sheet, and only on the employer's own form.
* **Sends** an application only when you click Submit, or say yes to that exact application.
* **Never** stores or types your passwords, codes, ID numbers, birth date or bank details. Never answers the voluntary gender, race, veteran or disability questions. Never ticks legal agreements for you. Never creates an account without asking. Never automates LinkedIn Easy Apply or Indeed Apply, because their terms ban it.

## If something goes wrong

* **"This needs the Touchstone skill too":** install the `touchstone` folder alongside this one.
* **It can't attach your resume:** some browser tools can't upload files. It will ask you to attach the file yourself, then carry on.
* **A site wants an account or a sign in:** it stops and asks. You create the password and sign in yourself.
* **The form filled in wrong dates or titles from your resume:** that's the site's own parser. Prospector checks and fixes those against your tailored resume, and marks them on the review sheet.

## Remove it

Delete the `prospector` folder (and `touchstone` if you don't want it either), or turn them off in Claude.ai's Skills settings. Your applicant profile and application log are ordinary files; delete them if you want your answers gone.
