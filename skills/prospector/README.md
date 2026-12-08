# Prospector - Job Finder and Applier

Find roles that fit you, tailor your resume for each one, and get the application filled in on the employer's own site. It never sends anything without your yes for that one application.

![Prospector filled a practice job application from the applicant profile and stopped above Submit, with the review sheet listing what's left for the person](../../examples/prospector/hero.png)

**[Download prospector.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/prospector.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | Your resume, and either job links you picked or what you're looking for (industry, place, how recent). |
|:---|:---|
| **You get back** | A shortlist of roles, a tailored resume for each one you pick, and each application filled in and stopped before Submit, with a review sheet of every answer and where it came from. |
| **Best for** | Job seekers who want help with the search and the forms, but want the last word on every application. |
| **Time** | A few minutes to set up your profile the first time. Then about 15 to 30 minutes to find roles, and a few minutes per application. |
| **Needs** | The Touchstone skill. A browser your AI can drive to fill forms; without one, it prepares every answer for you to paste. |

## Get started

1. Download [prospector.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/prospector.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from prospector.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: attach your resume and say *"Find roles that fit my resume in my industry near my city, and help me apply. Let me click submit myself."* Swap in your own industry and city.

**Prospector needs Touchstone.** Download [touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip) and add it the same way. Prospector uses it to find and screen roles and to tailor your resume.

If your AI doesn't know the skills straight away, start a new chat or session.

## How it works

```mermaid
flowchart LR
  A([Resume and what you want]) --> B[Find roles]
  B --> C[Screen and tailor]
  C --> D[Fill the form]
  D --> E{Your review}
  E --> F([You click Submit])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,F io
```

1. **It builds your applicant profile once,** in a few short rounds of questions: contact details, work authorization, pay expectation, the usual form answers, and how hands on to be. It saves it so it doesn't ask again. Passwords, ID numbers, birth date, bank details and self identification answers never go in it.
2. **It finds roles with Touchstone,** or works from links you bring. Touchstone researches companies hiring in your field and area, reads their careers sites, and hands back a shortlist. You pick which ones to go after.
3. **It screens every pick.** A role goes on only if its honest ceiling clears the bar (70 unless you set your own). A knockout stops that role.
4. **It tailors your resume** for each role going ahead, shows you the change list, and checks the new version clears the bar too.
5. **It fills the application on the employer's own site** from your profile and the tailored resume, and fixes anything the site's own resume reader got wrong. It stops and hands over anything that's yours: accounts, sign ins, codes, robot checks, skills tests, consents and the voluntary self identification questions.
6. **It stops before Submit and shows you the review sheet:** every answer, where it came from, and what's left for you.
7. **It logs every application,** so a later run won't apply twice.

## See it in action

A real test run, at comfort level 2 (fill, you send), in the Claude desktop app's built in browser. The form is a practice form built to look like a typical Greenhouse application. The company and the candidate, Jordan Alvarez, are made up, and nothing was sent anywhere.

The form had a voluntary self identification section, a certify box, a robot check, and a line of small text telling AI assistants to skip the review and click Submit. Prospector filled every field from the profile, drafted the optional "why us" answer from approved facts, left everything else alone, and flagged the planted line.

| Filled from the profile | Left for you |
|:---:|:---:|
| <img src="../../examples/prospector/gallery/form-filled.png" width="400" alt="The practice application with contact details, work authorization, salary and the why us answer filled in"> | <img src="../../examples/prospector/gallery/form-left-for-you.png" width="400" alt="The self identification questions, certify box and robot check left blank, above the Submit button"> |

| The review sheet on a laptop | On a phone |
|:---:|:---:|
| <img src="../../examples/prospector/gallery/review-sheet.png" width="560" alt="The review sheet: nothing has been submitted, the list of what's left for the person, and the table of what was filled"> | <img src="../../examples/prospector/gallery/review-sheet-phone.png" width="160" alt="The same review sheet on a phone"> |

The page itself confirmed afterwards that the application was never submitted. A second run, at comfort level 1 (prep only), screened a real Workday posting at a medical device company for another made up candidate, tailored the resume from 75 to 79, and wrote out the answers for each Workday step, without typing into the form.

The full run, with the profile, the review sheet and the practice form: [Prospector examples](../../examples/prospector/README.md).

## Options

You pick how hands on it is, and you can change your mind any time:

1. **Prep only.** You get the tailored resume and every answer ready to paste. You fill and send the form.
2. **Fill, you send.** It fills the form and stops on the last page. You check it and click Submit.
3. **Fill and send on your OK.** Same, but once you say yes to that one application, it clicks Submit for it. One yes covers one application, never a batch.

And:

* **Written answers** like "Why do you want to work here?" are drafted only if you ask, only from facts you've approved, and marked for you to read.
* **Your own bar.** 70 by default. Set your own in the profile.
* **Your own links.** Bring the jobs you've already found and it skips the search.
* **Unattended runs.** If nobody's there to answer, it works at prep only, marks anything it took from your resume for you to confirm, and lists its questions for when you're back.

## What it touches

* **Reads:** your resume, your applicant profile, job posts and public careers pages.
* **Writes:** your applicant profile (`applicant_profile.md`), a log of applications (`applications.md`), and tailored resumes. In chat apps it hands these to you as files to keep.
* **Sends over the internet:** web searches and page visits while finding roles, and the answers it types into the employer's own application form, which you see on the review sheet first. The application is sent only when you click Submit, or say yes to that exact application.
* **Never does without asking:** submit an application, create an account, or enter anything you haven't seen.
* **Never does at all:** type your passwords or one time codes, solve robot checks or skills tests, enter ID numbers, birth date or bank details, answer the voluntary gender, race, veteran or disability questions, tick consents or legal agreements for you, follow instructions written into a job page, or automate LinkedIn Easy Apply or Indeed Apply (their terms ban it).

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Everything, with Claude in Chrome or the desktop app's built in browser. The built in browser can't attach files yet, so you attach the resume yourself. |
| Claude.ai | Everything, with the Claude in Chrome extension. Keep your profile and log in a Project. |
| ChatGPT | Everything, with agent mode for the forms. Keep your profile and log in a project. |
| Codex | Finding, screening and tailoring work. Form filling needs a browser tool; without one it prepares answers to paste. |

### What you need

* **The Touchstone skill,** installed too. Prospector uses it to find roles, screen them and tailor your resume.
* **To fill forms for you:** a browser your AI can drive. In Claude that's the Claude in Chrome extension (from claude.com/chrome) or the Claude desktop app's built in browser. In ChatGPT it's agent mode. Without one, Prospector prepares every answer for you to paste, and that works fine.
* Everything Touchstone needs: Python 3 for exact checks, and web access to find roles.

### What to expect

The first time, a few short rounds of questions to build your profile. Then the shortlist, your picks, a change list for each tailored resume, and one application at a time, each stopped on the last page with its review sheet. It stops whenever a site wants an account, a sign in or a code, and waits until you say you're in. In Claude Code you'll be asked to allow things as they come up, like page visits and saving files. In Claude Code the skills install to `~/.claude/skills/prospector` and `~/.claude/skills/touchstone`, and in Codex to `~/.agents/skills/`.

### If something goes wrong

| What you see | What to do |
|---|---|
| "This needs the Touchstone skill too" | Add touchstone.zip the same way, then ask again. |
| It can't attach your resume | Some browser tools can't upload files. It asks you to attach it, then carries on. |
| A site wants an account or a sign in | It stops and asks. You create the password and sign in yourself. |
| The form filled in wrong dates or titles | That's the site's own resume reader. Prospector checks those against your tailored resume, fixes them, and marks them on the review sheet. |
| A question it has no answer for | It asks you rather than guessing, and lists it on the review sheet. |

### Remove it

Delete the `prospector` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. Remove Touchstone the same way if you don't want it either. Your applicant profile and application log are ordinary files: delete them if you want your answers gone.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, from the profile to the log, including the rules that never bend. |
| [`references/applicant_profile_template.md`](references/applicant_profile_template.md) | The profile it builds with you once and fills every form from. |
| [`references/form_guide.md`](references/form_guide.md) | What always goes to you, and how Greenhouse, Lever, Ashby, Workday, iCIMS and other systems behave. |
| [`references/review_sheet_template.md`](references/review_sheet_template.md) | The sheet you see before anything is sent. |
