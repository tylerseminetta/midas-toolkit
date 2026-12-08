# Touchstone - ATS Resume Screener

Find out whether your resume would get through a company's hiring system and recruiter, then fix it honestly. It can also find roles that fit you by reading companies' own careers sites.

![Touchstone's screen of a made up resume: 59 Borderline before, 73 Good after the honest rewrite, with the parse score going from 34 to 97](../../examples/touchstone/hero.png)

**[Download touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip)** · Works in Claude Code, Claude.ai, ChatGPT and Codex · Free, no accounts or keys

[Get started](#get-started) · [How it works](#how-it-works) · [See it in action](#see-it-in-action) · [Options](#options) · [What it touches](#what-it-touches) · [Details](#details) · [Under the hood](#under-the-hood)

## At a glance

| **You give it** | Your resume and a job post (pasted or a link). Or your resume, an industry and a place, to find roles. |
|:---|:---|
| **You get back** | A straight verdict, a score out of 100, what the hiring system actually reads from your file, your gaps, and an honest rewrite as a Word file. In find mode, a ranked shortlist with links. |
| **Best for** | Anyone applying for jobs who wants the answer they'd otherwise get in silence, before they hit Apply. |
| **Time** | Two to five minutes for one job. About 15 to 30 minutes to find roles across 25 to 30 companies. |
| **Needs** | Nothing else. Python 3 makes the checks exact, and web access lets it find roles. |

## Get started

1. Download [touchstone.zip](https://github.com/tylerseminetta/midas-toolkit/releases/latest/download/touchstone.zip). You don't need to unzip it.
2. Add it to your AI:
   * **Claude Code or Codex:** tell it *"Install the skill from touchstone.zip in my Downloads folder."*
   * **Claude.ai:** open Settings, make sure code execution is on, then find Skills and upload the zip.
   * **ChatGPT:** open Skills and upload the zip.
3. Try it: attach your resume, paste a job post or its link, and say *"Will my resume get through the ATS for this job?"*

If your AI doesn't know the skill straight away, start a new chat or session.

To find roles instead, try *"Find roles that fit my resume in fintech in New York or remote, posted in the last two weeks."* Swap in your own industry and city.

## How it works

```mermaid
flowchart LR
  A([Resume and job post]) --> B[What the system reads]
  B --> C[Recruiter read]
  C --> D[Score and ceiling]
  D --> E{Your OK}
  E --> F[Honest rewrite]
  F --> G([Verdict and new resume])
  classDef io fill:#fff6db,stroke:#9a6b00,color:#17140f
  class A,G io
```

1. **It reads the full job post,** never a summary, and asks one thing: is anything true about your work missing from the resume? Real facts you tell it can go in the rewrite. Nothing else can.
2. **It shows you what the hiring system reads from your file:** your name, contact details, jobs, dates and sections, next to what's really on the page. Things hidden in a page header, a text box or a table show up here.
3. **It sizes up the company,** because a 40 person startup and a 40,000 person enterprise screen very differently.
4. **It checks the knockouts and keywords,** line by line against the posting: what's met, what's partial, what's missing.
5. **It reads it like a recruiter:** the seven second skim of the top of page one, then the full read, written as the recruiter's own quick note.
6. **It scores it out of 100 and gives a verdict:** Strong, Good, Borderline, Unlikely or Knockout. The bar to apply is 70 unless you set your own. The score is its estimate; employers' systems don't show anyone a number.
7. **It sorts every gap** into wording, buried or real, and tells you the **honest ceiling**: the best score you could reach without making anything up.
8. **It offers the rewrite and waits for your yes.** You get a clean Word file in your own font, a list of every change and where each fact came from, and a rescore to prove it worked.

## See it in action

Two real test runs. The candidate, Jordan Alvarez, and the Ledgerline posting are made up.

**Screening one job.** Jordan's resume plus a Senior Business Operations Manager posting, and one message: *"Will my resume get through the ATS for this job?"* The verdict was Borderline, 59 out of 100, with an honest ceiling of 76. The hiring system couldn't see Jordan's email, phone, city or certifications. After the rewrite it scored 73 (Good), and nothing new was added.

| The resume before | The resume after |
|:---:|:---:|
| <img src="../../examples/touchstone/gallery/resume-before.png" width="400" alt="The original resume, with contact details in the page header and certifications in a text box"> | <img src="../../examples/touchstone/gallery/resume-after.png" width="400" alt="The tailored resume, single column with standard headings and the contact details in the body"> |

| What the hiring system reads | The verdict |
|:---:|:---:|
| <img src="../../examples/touchstone/gallery/parse-check.png" width="400" alt="Parse check output: score 34 out of 100, no email or phone found, and the problems listed by severity"> | <img src="../../examples/touchstone/gallery/screen-report.png" width="400" alt="The top of the screen report: Borderline, 59 out of 100, the knockouts table and what the system reads"> |

**Finding roles.** One message: *"Find roles that fit my resume in fintech and payments, in New York or remote, posted in the last two weeks."* Touchstone researched 32 companies, read 3,604 open roles straight from their careers sites, and fully screened the best 6. The top of the shortlist:

| Company | Role | Score | Ceiling | Verdict |
|---|---|---|---|---|
| Navan | Strategy & Operations Manager | 77 | 83 | Good |
| DailyPay | Lead Product Operations Manager (Data) | 70 | 78 | Good |
| Chime | Program Manager, OMX SOTO | 67 | 74 | Borderline |
| Airwallex | Financial Partnerships Operations Manager | 67 | 73 | Borderline |

Two of those are titles Jordan would never have searched for. The run was on live careers sites on December 7, 2026, so some roles will be gone.

The full runs, with the report, the job post, both resumes and the whole shortlist: [Touchstone examples](../../examples/touchstone/README.md).

## Options

* **Screen mode or find mode.** Give it one job post and it screens that job. Give it an industry and a place and it finds the companies hiring there, reads every open role and screens the best ones.
* **Your own bar.** It's 70 by default. Say "use 75" or "use 65" and it sorts everything against that.
* **Tell it what's missing.** If you've done something the resume doesn't say, tell it. It can use real facts you give it, and it shows a second number: the ceiling if you confirm it.
* **A cover letter,** only if you ask for one.
* **Find mode settings:** how recent (7, 14 or 30 days, 14 by default), how many roles to fully screen (10 by default), titles to aim for, companies to skip and a pay floor. Ask for just one or a few roles and it does a short run of 8 to 12 companies.
* **Files only when you want them.** It writes the report into the chat. Ask for a file, or say yes to the rewrite, and it saves those.

## What it touches

* **Reads:** your resume and the job posts you give it. Public web pages (company sites, public careers pages and job feeds) when it researches a company or finds roles.
* **Writes:** only what you ask for: a report, a tailored resume, a cover letter, a list of companies.
* **Sends over the internet:** web searches and requests to public careers pages and job feeds. When it reads careers sites in bulk it names itself honestly (`midas-toolkit-touchstone`) and goes slowly, one request a second per site. Your resume is never sent anywhere.
* **Never does without asking:** rewrite your resume. It offers, and waits for your yes.
* **Never does at all:** add anything untrue to your resume, stuff in keywords or hidden text, log in to anything, apply for you, contact anyone, or automate LinkedIn or Indeed.

## Details

### Where it works

| App | How well |
|---|---|
| Claude Code | Everything, including reading careers sites in bulk. It asks before running scripts and fetching pages. |
| Claude.ai | Everything. Its code sandbox usually can't reach job sites, so finding roles uses web fetch instead, which is a bit slower. |
| ChatGPT | Screening and rewrites work. Finding roles uses web browsing, since the code tool has no internet. |
| Codex | Everything, if network access is on for the shell. If it's off, finding roles falls back to reading pages another way. |

### What you need

Nothing else.

* Python 3 makes the checks exact and builds the Word file, and most setups already have it. Without it, Touchstone checks the file by reading it and tells you which checks it did by hand. To get Python, go to python.org.
* To check PDFs exactly too, add the free pypdf package (`pip install pypdf`). A .docx gives the most accurate check either way.
* Web search and page fetching let it size up the company and find roles. Without them, paste the posting and it still screens it.

### What to expect

For one job, it reads the post, asks its one question, and comes back in two to five minutes with the verdict, the score breakdown, the knockouts, the keyword gaps, the recruiter's note and the ceiling. Say yes to the rewrite and you get the Word file and the change list. Finding roles takes longer, mostly reading big Workday careers sites, and ends in a ranked shortlist. In Claude Code you'll be asked to allow things as they come up: running its scripts, web searches and page visits. In Claude Code it installs to `~/.claude/skills/touchstone`, and in Codex to `~/.agents/skills/touchstone`.

### If something goes wrong

| What you see | What to do |
|---|---|
| Your AI doesn't seem to know the skill | Start a new chat or session. In Claude Code, the folder should be `~/.claude/skills/touchstone` with `SKILL.md` inside. |
| "python3: command not found" | It falls back to checking by hand and says so. Install Python from python.org for exact checks. |
| It can't read your PDF | It reads the PDF itself instead. Add pypdf, or give it a .docx, for the exact check. |
| A Workday board says HTTP 404 or 422 | The address is wrong. Copy it from one of the company's own job links, up to the site name. |
| A company's job board looks like someone else's | Board names sometimes collide. Touchstone warns you and shows a sample job title for each board so you can check. |

### Remove it

Delete the `touchstone` folder from your skills folder, or remove it from Skills in Claude.ai or ChatGPT. It doesn't set anything else up. Reports and resumes it wrote are ordinary files you can keep or delete.

## Under the hood

For anyone who wants to read or change how it works. Everything is plain text or plain Python.

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The instructions your AI follows, from getting the inputs to the report. |
| [`references/ats_checks.md`](references/ats_checks.md) | The machine pass: knockouts, keyword buckets and the parse problems to look for. |
| [`references/recruiter_read.md`](references/recruiter_read.md) | The five kinds of recruiter, the seven second skim and the full read. |
| [`references/scoring.md`](references/scoring.md) | The score out of 100, the bar, the verdicts and the honest ceiling. |
| [`references/writing_rules.md`](references/writing_rules.md) | The rules for any rewrite or cover letter: truth first, then voice and layout. |
| [`references/finding_roles.md`](references/finding_roles.md) | Find mode, from the fit profile and company research to the shortlist. |
| [`references/report_template.md`](references/report_template.md) | The shape of every report, for one job and for find mode. |
| [`scripts/parse_check.py`](scripts/parse_check.py) | Shows what a hiring system reads from a .docx or .pdf, lists the parse problems and scores them. |
| [`scripts/make_docx.py`](scripts/make_docx.py) | Builds the tailored resume as a clean, single column Word file in your own font. |
| [`scripts/find_roles.py`](scripts/find_roles.py) | Reads Greenhouse, Lever, Ashby, Workday and SmartRecruiters careers sites through their public job feeds, slowly and politely. |
