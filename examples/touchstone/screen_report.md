# Senior Business Operations Manager, Payments at Ledgerline

*A real test run of Touchstone in Claude Code, on a made up candidate (Jordan Alvarez) and a made up posting ([sample_job_post.md](sample_job_post.md)). Inputs: [the original resume](Jordan%20Alvarez%20Resume%20(before).docx). Output: [the tailored resume](Jordan%20Alvarez%20Resume%20Ledgerline%20Senior%20Business%20Operations%20Manager.docx).*

**Verdict: Borderline. 59/100 (bar 70). Honest ceiling 76.**
The experience fits this job well, but the file hides it: the parser loses the contact details and certifications, and the bullets read as helping rather than owning. Fix the layout and wording and it clears the bar without adding anything new.

*The score is this screener's estimate. Employers' systems don't show applicants a number.*

## Knockouts
| Requirement | Where you stand | Result |
|---|---|---|
| 6+ years in business operations, program management or payments operations | About 9 years (2017 to now) across Harbor Street Bank and Cobalt Ledger | Pass |
| Bachelor's degree | B.S., University of Connecticut | Pass |
| New York office three days a week | Lives in Brooklyn, but that's only in the page header, which parsers often drop | Pass on facts. Make sure the city is in the body |
| Work authorization and sponsorship (form questions) | Not on the resume | Unknown. Answer on the form |

## What the system reads
| Field | What it likely picked up | Problem |
|---|---|---|
| Name | JORDAN ALVAREZ | Fine |
| Email / phone / LinkedIn | Nothing | All three are in the page header, which many systems skip |
| Location | Nothing | Also in the header |
| Latest title and employer | Business Operations Lead, Cobalt Ledger | Fine |
| Dates | 2021 to Present, 2017 to 2021, 2015 to 2017 | Years only, which some systems count from January |
| Sections found | Profile, Education, Skills | "Where I've Worked" isn't recognized as Experience |
| Certifications | Nothing | Both certifications are in a text box, which gets dropped |

Parse score: 34/100.
* Contact details only in the page header. Your profile could end up with no way to reach you.
* Certifications in a text box. Your Lean Six Sigma Green Belt, which the posting lists as a nice to have, is invisible.
* Skills in a two column table. It reads out cell by cell, so it survives here, but it's fragile.
* "Where I've Worked" instead of "Experience". The parser may not find your work history.

## Keywords
Exact coverage of required terms: 65% (11 of 17)
* **Exact:** business operations, quarterly planning, OKR, SQL, program management, vendor management, payments, Looker, dashboards, disputes, process improvement
* **Said differently (free fixes):** cross functional ← "across product, engineering, risk and sales teams" · market launch ← "launch of instant payouts in 4 new markets" · processor migration ← "migration of card processing to a new processor" · business reviews ← "reported progress to the CEO monthly"
* **Missing:** contract negotiation, unit economics

## Requirements
| Requirement | Type | Proof from your resume | Status |
|---|---|---|---|
| 6+ years in biz ops, program management or payments ops | Knockout | "Business Operations Lead" 2021 to Present; "Senior Operations Analyst, Card Payments" 2017 to 2021 | Met |
| Advanced SQL | Required | "Built weekly dashboards in Looker for the leadership team using SQL" | Partial, "advanced" isn't shown |
| Payments, fintech or banking | Required | "Harbor Street Bank", "Card Payments", "fast paced fintech environments" | Met |
| Running planning or OKRs across several teams | Required | "Responsible for the quarterly planning process across product, engineering, risk and sales teams (about 140 people)"; "Ran the OKR process for the company" | Met |
| Vendor management including contract negotiation | Required | "Helped with the vendor management program, including renewals for 30+ vendors" | Partial, negotiation isn't shown |
| Bachelor's degree | Knockout | "B.S., Business Administration, University of Connecticut, 2015" | Met |
| New York office 3 days a week | Knockout | "Brooklyn, NY" (page header only) | Met on facts |
| Chargebacks, disputes, card network rules | Preferred | "dispute and chargeback operations for the debit card program" | Met |
| Salesforce admin or workflow automation | Preferred | "automating case intake with Salesforce flows" | Met |
| Looker or Tableau | Preferred | "dashboards in Looker" | Met |
| Series B to IPO growth | Preferred | Nothing | Missing |
| Lean, Six Sigma or similar | Preferred | "Lean Six Sigma Green Belt, 2019" (in a text box) | Met, but invisible to the parser |

## The recruiter's note
*Recruiter type: growing company (about 400 people, Series C), so the hiring manager will read past a title mismatch if the bullets show the work.*
> Skim: keep. "Business Operations Lead" at a fintech maps straight onto this role, current job, local. I don't know what Cobalt Ledger is, though, and the profile paragraph tells me nothing.
> Full read: right background, payments plus planning plus vendors, which is rare. But almost every bullet is "responsible for", "helped", "supported", "worked on", "participated". I can't tell what Jordan owned versus watched. Zero numbers on outcomes: the dispute automation bullet is the best thing here and it doesn't say how much time it saved. I'd phone screen if the pile is thin, not if it's strong.

Three things hurting most:
1. The bullets read as helping, not owning, and none of them has a result
2. Contact details and certifications vanish in the parse
3. Contract negotiation and "advanced" SQL aren't shown, and both are required

## Score breakdown
| Part | Score |
|---|---|
| Hard requirements | 20/30 |
| Coverage | 13/20 |
| Evidence | 12/25 |
| The skim | 11/15 |
| Parse and layout | 3/10 |
| **Total** | **59/100** |

Biggest point losses:
1. Evidence (−13). Fix: owning verbs where true, the posting's words for the same work, and real numbers once you have them.
2. Hard requirements (−10). Fix: if you negotiated vendor contracts or write complex SQL, say so. Otherwise these stay partial.
3. Parse and layout (−7). Fix: one column, contact details in the body, certifications as a normal section, "Experience" as the heading.

## Gaps
* **Wording (fix now):** cross functional, market launch, processor migration, quarterly business planning, "Responsible for" becomes "Ran"
* **Buried (fix now):** contact details and certifications (parse), the dispute automation bullet sitting last in its job, an empty profile paragraph taking prime space
* **Real (can't fix by writing):** unit economics, Series B to IPO experience. Neither is a dealbreaker here.

## Questions for you
1. Did you negotiate any of the 30+ vendor renewals, or own them? If so, we can say so, and the vendor requirement moves to met.
2. How much time did the Salesforce intake automation save? A number there is the single biggest upgrade available.
3. How advanced is your SQL (window functions, building the models behind the dashboards)? The posting asks for advanced.
4. What months did each job start and end? Years only can shave months off your experience in some systems.
5. Were the monthly CEO updates business reviews with the leadership team? If so, that's another exact match.
6. Did you lead the instant payouts launch, or support it?

## After the rewrite
**59 → 73/100. Good. Clears the bar of 70.** Parse score 34 → 97.

| Part | Before | After |
|---|---|---|
| Hard requirements | 20 | 20 |
| Coverage | 13 | 17 |
| Evidence | 12 | 14 |
| The skim | 11 | 12 |
| Parse and layout | 3 | 10 |

Nothing new was added. Answers to the questions above could take it to about 85.

| Before | After | Source |
|---|---|---|
| Contact details in the page header | Contact details on the second line of the page | Original resume |
| Profile: "Results oriented operations professional with a proven track record..." | Summary: "Business operations and program manager with eleven years in banking and fintech, nine of them in payments. Runs quarterly business planning and the company OKR process across product, engineering, risk and sales, and builds the SQL and Looker reporting leadership uses." | Original resume (dates, bullets) |
| WHERE I'VE WORKED | Experience | Heading change |
| Responsible for the quarterly planning process across product, engineering, risk and sales teams (about 140 people) | Ran the quarterly business planning process for cross functional teams across product, engineering, risk and sales, about 140 people | Original resume |
| Ran the OKR process for the company and reported progress to the CEO monthly | Ran the company OKR process and reported progress to the CEO monthly | Original resume (moved up) |
| Built weekly dashboards in Looker for the leadership team using SQL | Built weekly Looker dashboards for the leadership team, writing the SQL behind them | Original resume |
| Helped with the vendor management program, including renewals for 30+ vendors | Helped run the vendor management program, including contract renewals for 30+ vendors | Original resume |
| Supported the launch of instant payouts in 4 new markets | Supported the new market launch of instant payouts in 4 markets | Original resume |
| Cut manual dispute handling time by automating case intake with Salesforce flows (last bullet) | Same words, moved to the top of the Harbor Street Bank job | Original resume |
| Participated in the migration of card processing to a new processor | Took part in the processor migration that moved card processing to a new processor | Original resume |
| Certifications in a text box | Certifications as a normal section | Original resume |
| Skills in a two column table | Skills as one plain line | Original resume |
| Dates "2021 - Present" | "2021 to Present" | Original resume |

Files: `Jordan Alvarez Resume Ledgerline Senior Business Operations Manager.docx`

![Before and after](before_after.jpg)
