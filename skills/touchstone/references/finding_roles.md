# Find mode: research companies, read their careers sites, screen what fits

Job boards only show you what you already know to search for, and they're full of reposts and stale listings. This mode works the other way around. It finds the companies hiring in the person's industry and area, goes straight to each company's own careers site, reads the full description of every open role, and keeps the ones where the actual work matches the person's background, whatever the title says.

A job search connector or a job board can add leads if one is available, but never use one as the only source. The company research below is the main event.

A run takes about 15 to 30 minutes for 25 to 30 companies. Big Workday boards take the longest, because every role's description is a separate request. Tell the person that up front.

## 1. Ask the setup questions

Ask these together, once. Skip any the person already answered.

1. **Industry or industries** they want to work in. A specific niche is better than a broad one ("medical devices" beats "healthcare").
2. **Where.** Cities or regions, and whether remote counts (and remote in which country or states).
3. **How recent.** Last 7, 14 or 30 days. Default 14.
4. **How many to fully screen.** Default 10. Everything else gets the quick prefilter only.
5. **Optional:** titles they're aiming for, companies to include or skip, a pay floor, and anything about work authorization that would rule roles out.

Then say in one sentence what's about to happen, for example: "Researching medical device companies hiring in Minneapolis or remote in the US, looking at roles posted since Nov 23, and fully screening the best 10."

**If no one is there to answer** (a scheduled or unattended run), use the defaults, don't stop at the check ins in steps 2 and 3, and list every assumption at the top of the report.

## 2. Build the fit profile

Read the resume and write a short profile of what the person actually does. This is what roles get matched against, so it describes work, not titles.

* **The work:** the five to eight things they really do, in plain words ("runs vendor contracts", "builds dashboards for leadership", "manages a small support team")
* **Skills and tools:** the concrete ones, as written on the resume
* **Domains:** industries, customer types, regulations they know
* **Level and years:** counted from the dates
* **Title family:** their current title plus the other titles that same work goes by. A program manager's work also shows up as operations manager, implementation lead, project manager, business operations, delivery manager or chief of staff. A data analyst's shows up as business analyst, reporting analyst, insights analyst, revenue operations analyst. Aim for eight to fifteen titles
* **Fit terms:** 15 to 20 specific words and phrases that would show up in a description of their work, like "chargebacks", "OKRs", "vendor management", "Looker". Skip broad words like "planning" or "launch" that match almost everything. These feed the prefilter

Show the profile to the person in a few lines and let them correct it. It drives everything after.

## 3. Build the company list

Research companies, don't just search job titles. Aim for 30 to 60 companies. Good sources, using web search:

* Lists of top or fastest growing companies in that industry and area (local business journals, Inc. 5000 filtered by metro, "best places to work" lists, Built In city pages)
* Companies in the industry that raised money in the last 12 to 18 months, since new funding usually means new hiring
* Industry association member directories and conference exhibitor lists
* Big local employers in that industry (hospital systems, universities, utilities, manufacturers)
* Competitors, suppliers and customers of companies already on the list, and of the person's past employers
* For remote roles, companies in the industry that say they hire remotely in the person's country

For each company note the name, what it does in one line, rough size, and why it's on the list. Show the list to the person once so they can add or cut. If files can be saved, save it as `target_companies.md` with a "last checked" date per company, so the next run can start with the ones checked longest ago.

## 4. Find each careers board

**For smaller companies, try the public feeds directly first.** Guess the board name from the company name (usually the name in lowercase, with no spaces) and try the Greenhouse, Lever and Ashby addresses in step 5. A working answer takes seconds. **For big employers, go straight to the careers page:** they mostly use Workday or another big system, and guessing wastes time. If none work, search "<company> careers" and open the careers page. The link or address of the jobs list tells you which system it runs on:

| If the jobs link looks like | System | Board name to use |
|---|---|---|
| `boards.greenhouse.io/acme` or `job-boards.greenhouse.io/acme` | Greenhouse | `acme` |
| `jobs.lever.co/acme` | Lever | `acme` |
| `jobs.ashbyhq.com/acme` | Ashby | `acme` |
| `acme.wd5.myworkdayjobs.com/en-US/Careers` | Workday | the whole address |
| `jobs.smartrecruiters.com/Acme` or `careers.smartrecruiters.com/Acme` | SmartRecruiters | `Acme` |
| `apply.workable.com/acme`, `acme.icims.com`, `acme.bamboohr.com`, `jobs.jobvite.com/acme`, `acme.recruitee.com`, SuccessFactors, Oracle, Phenom, Eightfold, others | Other | read the page directly, with a browsing tool that can use the page's own search box if a plain fetch ignores the search |

Some companies put their own branded careers page in front. Look at where the "Apply" or "View jobs" links go to find the real system.

**Workday addresses can't be guessed.** They have three parts that vary: the account name (not always the company's name), the server number (wd1, wd3, wd5 and so on) and the site name. Open the company's careers page, click into any job, and copy the `myworkdayjobs.com` address up to the site name, for example `https://acme.wd5.myworkdayjobs.com/External`. If it isn't in the links, look in the page's source for "myworkdayjobs". If the script says HTTP 404 or 422, the address is wrong. Some big companies use other systems (SuccessFactors, Oracle, Eightfold): treat those as "Other" and read the page directly.

**Check the board belongs to the company.** Board names collide: a guessed name can return a real board from a completely different company. Open one posting, or look at the company name `find_roles.py` prints for each board, and confirm it's the right company before using it.

**Don't get stuck.** If you can't find a working board for a company in a couple of minutes (the page only loads with JavaScript, the feed says not found), list it as "couldn't read" in the report and move on. If that list includes some of the biggest employers in the person's field and area, say so near the top of the report, so they know the search has a hole and can check those sites themselves.

## 5. Read every open role

Pull the full description for each role, never just the title.

**When code can run with internet access (usually a coding agent's shell):** put the boards in a text file, one per line, like `Acme | greenhouse acme` or a full careers address, and run:

```bash
python3 <skill folder>/scripts/find_roles.py boards.txt --days 14 --where "New York" --where NY --where Remote --remote-in "United States" --remote-in US --terms fit_terms.txt --out roles.json
```

What it does:

* Reads Greenhouse, Lever, Ashby, Workday and SmartRecruiters boards through their public job feeds
* Keeps roles posted inside the window
* Keeps roles whose location contains one of the `--where` words as whole words, so `--where NY` won't match "Sunnyvale". Give the city and the state or region code (`--where Minneapolis --where MN`), since suburbs show up under their own names. `--where remote` keeps every remote role in every country; add `--remote-in "United States" --remote-in US` (or the person's own country) to keep only those that name it or name no country at all, and still check remote roles by hand in step 6
* Merges the same role posted in several cities into one row with all its locations
* Pulls a pay range out of the description when the system doesn't provide one
* Strips descriptions to plain text, counts which fit terms show up, and saves everything to `roles.json`
* Prints the company name each board reports, and warns when it doesn't look like the company you named, so you can catch a wrong board

Big Workday and SmartRecruiters boards can list thousands of roles. Add `--search` with a few of the person's title words or fit terms (for example `--search "supply planner" --search "demand planning"`) so the board returns matching roles first. Other systems always list everything.

It goes slowly on purpose (one request a second per site) and stops reading a site that says to slow down. Run `python3 <skill folder>/scripts/find_roles.py --help` for every option.

**When it can't (usually a chat app, whose code sandbox has no internet):** fetch the same public feeds with your web browsing or fetch tool. They're plain addresses that return the full listings:

| System | Address |
|---|---|
| Greenhouse | `https://boards-api.greenhouse.io/v1/boards/<board>/jobs?content=true` |
| Lever | `https://api.lever.co/v0/postings/<board>?mode=json` |
| Ashby | `https://api.ashbyhq.com/posting-api/job-board/<board>?includeCompensation=true` |
| SmartRecruiters | `https://api.smartrecruiters.com/v1/companies/<board>/postings?limit=100`, then each posting's `ref` address for the description |
| Workday | The list needs a POST, which most fetch tools can't send. Open the careers page with a browsing tool and use its search box, or try a web search for `site:myworkdayjobs.com <company> <title words>` (often thin). Then fetch `https://<host>/wday/cxs/<tenant>/<site>/job/<rest of the job address>` for the full description |

**For any other system:** open the careers page with your browsing tool and read the listings directly.

Never log in to anything to see jobs, and never automate LinkedIn or Indeed. Use them only as a reader would, if at all.

**Short runs.** When the person named their titles, industry and place and wants only one or a few roles, keep it small: 8 to 12 companies, no check ins, and `--search` with their titles. Say so in one line before you start.

**If nothing survives the prefilter,** widen the window once (to 30 days), then the title family, and say what you widened in the report. Never lower the bar or skip a knockout to get a result.

## 6. Prefilter on the work, not the title

Go through everything you pulled and drop roles fast, in this order. Count roles (with repeats merged), not postings.

1. **Date.** First posted inside the window. Use the system's own date (Greenhouse `first_published`, Lever `createdAt`, SmartRecruiters `releasedDate`, Workday `startDate` or "Posted N days ago"). Ashby's `publishedAt` may reset when a role is republished, so treat it as "posted or reposted". If the only date is an "updated" date, say so. A repost with an old original date gets dropped.
2. **Place.** Matches where they can work. Check remote roles by hand: drop ones limited to another country, or tied to a metro the person isn't in.
3. **The work.** Read the description against the fit profile. Keep a role when most of what it asks for is work the person already does, **even when the title is one they've never held**. Drop roles in a different line of work here (an engineer's job for an operations person). The fit term count is a starting signal, not the decision: a role can hit many terms and still be a poor fit.
4. **Level.** Among roles in the right line of work, drop ones far above or below theirs. Read the years and scope in the description, not just the title words.
5. **Knockouts you can already see.** A license, clearance, degree or sponsorship rule the person can't meet. **Pay floor:** drop a role only when the top of its posted range is under the floor; keep it if the range reaches the floor.
6. **Not real openings.** Drop labor certification notices for green card filings. They look like jobs but aren't: watch for "Multiple positions available", exact degree and years formulas, internal tool names and "#LI-DNI".

Mark every kept role whose title isn't in the person's title family as a **different title find**. These are the roles the person would never have found by searching, and they're often the best part of the run.

## 7. Fully screen the best ones

Take the strongest survivors, up to the number the person picked. If fewer survive than they asked for, screen only those and say so; don't pad the list with roles the prefilter dropped. Then run steps 3 to 7 of the main skill on each one: company size, the machine pass, the recruiter pass, the score and the ceiling. Skip the rewrite for now. Keep each screen short: the verdict, the score and ceiling, the top reason it fits and the top gap.

## 8. Hand back the shortlist

Use the find mode section of `report_template.md`. In short:

* The fit profile in a few lines, and any assumptions
* A ranked table of the fully screened roles: company, title, place, posted date, link, score, ceiling, verdict, and one line on why it fits
* A separate section for **different title finds**, with a line on how the person's work maps to that title, including ones that passed the prefilter but weren't fully screened
* Roles that clear the bar (70 by default) on top
* What got dropped and why, as counts, so the person can trust the funnel
* Companies with no open roles in the window, and boards you couldn't read, kept apart

Then offer the next step: tailor the resume for any role they pick, or hand the ones they choose to the Prospector skill to apply.

If files can be saved, update `target_companies.md` with today's date and what was found at each company.

## Be a good guest on these sites

* Only read public pages and public job feeds.
* Go slowly. One request a second per site is plenty, and stop on any "too many requests" reply.
* Don't save more than the run needs. Save the roles and the descriptions, not whole sites.
* Never collect anything about the people who work there.
