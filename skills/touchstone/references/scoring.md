# Scoring

The score is here so two runs can be compared, so a before and after on a rewrite means something. Score the same way every time, and always tell the person it's this skill's estimate. No employer's system shows anyone a number like this, and tools that sell a "match rate" as if it were the real thing are part of why people stopped trusting them.

## The five parts

| Part | Points | What it measures |
|---|---|---|
| Hard requirements | 30 | Knockouts and stated minimums |
| Coverage | 20 | How much of the posting the resume clearly answers, in the posting's words |
| Evidence | 25 | Owning, results, scope, specifics |
| The skim | 15 | What the top of page one does in seven seconds |
| Parse and layout | 10 | How cleanly it reads, length, structure, contact details |

Score each part, add them up out of 100, and always show the breakdown. A single number with no breakdown can't be improved against.

### Hard requirements, out of 30

Start at 30. For each requirement in the table:

* Required and met: nothing off
* Required and partly met (close experience a fair screener would credit): minus 4
* Required and missing: minus 10
* Preferred and partly met: minus 1
* Preferred and missing: minus 2

Floor at 0. Knockout rows that are met cost nothing; a failed one is covered below. Rows come from the posting's qualification lists ("Requirements", "Minimum qualifications", "Nice to have" and the like). The duties list ("What you'll do") feeds the keywords, not this table. Only concrete, checkable requirements get a row: skills, tools, years, domains, credentials, kinds of work. If the qualification lists give two or fewer concrete rows, add the three to five core duties that need specific experience (a named method, tool or process) as preferred rows, so a thin posting doesn't hand out a free 30. Soft lines like "strong communicator", "ownership mindset" or "thrives in ambiguity" don't get a row and don't cost points; they show up in the recruiter's read of the bullets instead. Score each row on the facts as a person reading the page would see them: something that's on the page but hidden from the parser (in a text box, say) counts as met here, and the parse part takes the hit. A failed knockout sets this part to 0 and makes the verdict **Knockout** no matter what else scores. Say which knockout, and whether it failed on the facts or only on the wording.

### Coverage, out of 20

Two thirds of it is exact keyword matches against the posting's own words. One third is whether a person reading would agree the work is covered. A resume can do well on substance and badly on words. Call that split out when you see it, because it's the cheapest problem there is to fix.

* 18 to 20: almost every required term, in the posting's words
* 13 to 17: the work is clearly there, several terms worded differently
* 8 to 12: real gaps a screener would notice
* 0 to 7: the resume is answering a different job

### Evidence, out of 25

Use the full read in `recruiter_read.md`.

* 22 to 25: most bullets have a result, scope is clear, nothing generic
* 16 to 21: strong owning language and clear scope, but thin on results
* 10 to 15: activity all the way down, scope hinted at, several bullets that could be anyone's
* 0 to 9: helping words, no numbers, could belong to anyone

Be strict here. This is where most resumes lose points, and being generous hides the thing that would help most.

### The skim, out of 15

* 13 to 15: title, employer, recency and location land instantly
* 9 to 12: one of them needs interpreting
* 5 to 8: two or more need interpreting, or there's an unexplained gap
* 0 to 4: fails the skim

For a big company or agency recruiter, anything that needs interpreting costs a full band. A different job title usually can't be rewritten away honestly, so this part often stays the same after a rewrite. That's expected: say so rather than counting it as a failed rewrite. For an early startup, a striking piece of work in the top third can lift this part by one band.

### Parse and layout, out of 10

Take the parse score from `parse_check.py`, divide by 10 and round to the nearest whole point. Take off 2 if it's longer than the level calls for, and 2 if there are no section headings at all (a heading with an unusual name is a parse problem, already counted in the parse score). Floor at 0. If you checked by hand, score it the same way and say it was a hand check.

## The bar and the verdict

The default bar to apply is **70**. If the person gave their own bar, use theirs and say so.

| Score | Verdict | What it means |
|---|---|---|
| 80 to 100 | **Strong** | Likely passed to the hiring manager |
| 70 to 79 | **Good** | Clears the bar. Worth applying |
| 55 to 69 | **Borderline** | Could go either way depending on who else applied that day |
| Under 55 | **Unlikely** | Probably screened out |
| Any failed knockout | **Knockout** | Ends the application by itself |

For regulated work, treat every stated minimum as a knockout. Regulated work means the law or a regulator sets who can do the job: licensed, certified or cleared roles (nursing, law, accounting, security clearances), government jobs, and compliance or quality roles at banks, hospitals, drug and device makers. Other jobs at those employers aren't regulated work just because the company is.

## What to report

1. The score, the verdict word, and whether it clears the bar
2. The five part scores
3. The three biggest point losses, largest first, each with its specific fix
4. The ceiling: the best this resume could honestly score after wording and buried fixes only

The ceiling matters most. If it's still under the bar, say it plainly: "Even after honest fixes this tops out around 62. Your time is better spent on a posting that fits."

**Ceiling if confirmed.** Some gaps are probably true but just not on the page: a regulation someone in that job would know, a tool their team surely used. Don't count those in the ceiling, but don't let them make the role look hopeless either. Ask the person, and give a second number: "Ceiling 56, or about 74 if you've worked with Reg E and Reg Z." Only the person's answer can move a gap out of the real bucket. The same goes for a knockout the person could clear with a choice, like moving to the role's city or working on site: show it as "Knockout unless you'd relocate to Tempe", with the score it would have otherwise. To work out the second number, rescore with just those items moved to met (and, if they'd supply numbers, evidence raised one band), and change nothing else.

## In find mode

Find mode runs the same scoring on every role it fully screens, without the rewrite. Report the current score and the ceiling for each, and rank by the ceiling, since the ceiling is what the person could reach with an hour of work. Where a "ceiling if confirmed" applies, show it next to the ceiling.
