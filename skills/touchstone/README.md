# Touchstone - ATS Resume Screener

Find out whether your resume would get through a company's hiring system and recruiter, and fix it honestly. You get a straight verdict, a look at what the hiring system actually reads from your file, and a tailored resume that adds nothing untrue. It can also find roles that fit you by reading companies' own careers sites, including roles with titles you'd never have searched.

## Install

1. Download [touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from touchstone.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: attach your resume, paste a job post or its link, and say *"Will my resume get through the ATS for this job?"*

In Claude Code, the skill ends up in `~/.claude/skills/touchstone/`, so it works in every project. Claude asks before writing there; say yes. If a session was already open, start a new one so it picks the skill up.

To find roles instead, try *"Find roles that fit my resume in fintech in New York or remote, posted in the last two weeks."* Swap in your own industry and city.

**What you'll get:** for one job, in two to five minutes, a verdict (Strong, Good, Borderline, Unlikely or Knockout), a score out of 100 with a breakdown, the knockouts, keyword gaps, a recruiter's note and the honest best score you could reach. Say yes to the rewrite and you get a Word file and a list of every change. Finding roles takes about 15 to 30 minutes for 25 to 30 companies and ends in a ranked shortlist with links. See the [demo](https://github.com/tylerseminetta/midas-toolkit/tree/main/examples/touchstone).

## What you need

Nothing else. Python 3 makes the checks exact and builds the Word file, and most setups already have it. To check PDFs exactly too, add the free pypdf package (`pip install pypdf`). If yours doesn't, Touchstone does the checks by reading the file and tells you which ones it did by hand. To get Python, go to python.org.

## What it touches

* **Reads:** your resume and the job posts you give it. Public web pages (company sites, public careers pages and job feeds) when it researches a company or finds roles.
* **Writes:** only what you ask for: a report, a tailored resume, a cover letter, a list of companies.
* **Sends over the internet:** web searches and requests to public careers pages and job feeds. Your resume is never sent anywhere. When it reads careers sites in bulk it names itself honestly (`midas-toolkit-touchstone`) and goes slowly, one request a second per site.
* **Never does without asking:** nothing that leaves a mark. It never logs in to anything, applies for you, contacts anyone, or adds anything untrue to your resume.

## Where it works

| App | How well |
|---|---|
| Claude Code | Everything, including reading careers sites in bulk. It asks before running scripts and fetching pages. |
| Claude.ai | Everything. Its code sandbox usually can't reach job sites, so finding roles uses web fetch instead, which is a bit slower. |
| ChatGPT | Screening and rewrites work. Finding roles uses web browsing, since the code tool has no internet. |
| Codex | Everything, if network access is on for the shell. If it's off, finding roles falls back to reading pages another way. |

## If something goes wrong

* **"python3: command not found":** it falls back to checking by hand and says so.
* **It can't read your PDF:** the agent reads the PDF directly instead. A .docx gives the most accurate check.
* **A Workday board says HTTP 404 or 422:** the address is wrong. Copy it from one of the company's own job links, up to the site name.
* **A company's job board looks like someone else's:** board names sometimes collide. Touchstone warns you and shows a sample job title for each board so you can check.

## Remove it

Delete the `touchstone` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. It doesn't set anything else up. Reports and resumes it wrote are ordinary files you can keep or delete.
