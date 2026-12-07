# Prospector - Job Finder and Applier

Find roles that fit you, screen each one honestly, tailor your resume, and fill in the application on the employer's own site. You choose how hands on it is, from just preparing the answers to filling the whole form, and it never sends anything without your yes for that one application.

## Install

1. Download [prospector.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/prospector.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from prospector.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: attach your resume and say *"Find roles that fit my resume in my industry near my city, and help me apply. Let me click submit myself."* Swap in your own industry and city.

In Claude Code, the skills end up in `~/.claude/skills/`, so they work in every project. Claude asks before writing there; say yes. If a session was already open, start a new one so it picks them up.

**Prospector needs Touchstone.** Download [touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip) and add it the same way. Prospector uses it to find and screen roles and to tailor your resume.

**What you'll get:** the first time, a few short rounds of questions to build your applicant profile (contact details, work authorization, pay expectation, how hands on to be), saved so it doesn't ask again. Then a shortlist of roles, a tailored resume for each one you pick, and for each application a filled form stopped on the last page with a review sheet of every answer and where it came from. See the [demo](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/prospector).

You pick how hands on it is:

1. **Prep only.** You get the tailored resume and every answer ready to paste.
2. **Fill, you send.** It fills the form and stops on the last page. You click Submit.
3. **Fill and send on your OK.** Same, but it clicks Submit after you say yes to that one application.

## What you need

* **The Touchstone skill**, installed too (see above).
* **To fill forms for you:** a browser your AI can drive. In Claude that's the Claude in Chrome extension (from claude.com/chrome) or the Claude desktop app's built in browser. In ChatGPT it's agent mode. Without one, Prospector prepares every answer for you to paste, and that works fine.

## What it touches

* **Reads:** your resume, your applicant profile, job posts and public careers pages.
* **Writes:** your applicant profile (`applicant_profile.md`), a log of applications (`applications.md`), and tailored resumes. In chat apps it hands these to you as files to keep.
* **Sends over the internet:** web searches and page visits while finding roles, and the answers it types into the employer's own application form, which you see on the review sheet first. The application is sent only when you click Submit, or say yes to that exact application.
* **Never does without asking:** submit an application, create an account, or enter anything you haven't seen. And it never does these at all: type your passwords or one time codes, enter ID numbers, birth date or bank details, answer the voluntary gender, race, veteran or disability questions, tick consents or legal agreements for you, do skills tests or puzzles on an application, or automate LinkedIn Easy Apply or Indeed Apply (their terms ban it).

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything, with Claude in Chrome or the desktop app's built in browser. The built in browser can't attach files yet, so you attach the resume yourself. |
| Claude.ai | Everything, with the Claude in Chrome extension. Keep your profile and log in a Project. |
| ChatGPT | Everything, with agent mode for the forms. Keep your profile and log in a project. |
| Codex | Finding, screening and tailoring work. Form filling needs a browser tool; without one it prepares answers to paste. |

## If something goes wrong

* **"This needs the Touchstone skill too":** add touchstone.zip the same way.
* **It can't attach your resume:** some browser tools can't upload files. It asks you to attach it, then carries on.
* **A site wants an account or a sign in:** it stops and asks. You create the password and sign in yourself.
* **The form filled in wrong dates or titles from your resume:** that's the site's own parser. Prospector checks those against your tailored resume, fixes them, and marks them on the review sheet.

## Remove it

Delete the `prospector` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Remove Touchstone the same way if you don't want it either. Your applicant profile and application log are ordinary files: delete them if you want your answers gone.
