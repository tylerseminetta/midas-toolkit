# Report templates

Reports go in the chat as plain Markdown, so they work in any chat app or agent. If the person asked for files or you built a tailored resume, also save the report as `<Company> <Role> screen.md` next to it. Otherwise the chat is enough.

Keep every section short. Tables over paragraphs. The verdict goes first, always.

## Screen mode

```markdown
# <Role> at <Company>

**Verdict: <Strong | Good | Borderline | Unlikely | Knockout>. <Score>/100 (bar <70>). Honest ceiling <N>.**
<One or two sentences: the main reason, and whether to apply.>

*The score is this screener's estimate. Employers' systems don't show applicants a number.*

## Knockouts
| Requirement | Where you stand | Result |
|---|---|---|
| <as written> | <the facts> | Pass / Fail on facts / Fail on wording |

## What the system reads
| Field | What it likely picked up | Problem |
|---|---|---|
| Name | ... | |
| Email / phone | ... | <e.g. in the page header, likely dropped> |
| Latest title and employer | ... | |
| Dates | ... | |
| Sections found | ... | |

Parse score: <N>/100. <Each parse problem in one plain line.>

## Keywords
Exact coverage of required terms: <N>%
* **Exact:** ...
* **Said differently (free fixes):** <posting word> ← you wrote <resume word>
* **Missing:** ...

## Requirements
| Requirement | Type | Proof from your resume | Status |
|---|---|---|---|

## The recruiter's note
*Recruiter type: <kind>, because <reason>.*
> <Skim: keep or pass, and why.>
> <Full read in the recruiter's voice, a few sentences.>

## Score breakdown
| Part | Score |
|---|---|
| Hard requirements | /30 |
| Coverage | /20 |
| Evidence | /25 |
| The skim | /15 |
| Parse and layout | /10 |

Biggest point losses:
1. <loss> (−N). Fix: <specific fix>
2. ...
3. ...

## Gaps
* **Wording (fix now):** ...
* **Buried (fix now):** ...
* **Real (can't fix by writing):** ...

## What I couldn't check
<No code, no web, unreadable PDF and so on. Leave out if nothing.>

## Questions for you
1. <a missing number, an unclear date, relocation and so on>
```

After a rewrite, add:

```markdown
## After the rewrite
**<Before> → <After>/100. <Verdict word>.**

| Before | After | Source |
|---|---|---|
| <old line> | <new line> | Original resume / you said in chat |

Files: <resume file name>, <cover letter file name if asked>
```

## Find mode

```markdown
# Roles that fit: <industry>, <places>, posted since <date>

Researched <N> companies, read the boards of <N>: <N> open roles (<N> after merging the same role posted in several places). <N> survived the prefilter, <N> got a full screen, and <N> clear the bar of <70>.

**Fit profile:** <a few lines on the work, level and title family this run matched against>
<If no one was there to answer: **Assumptions:** ...>

## Shortlist
| # | Company | Role | Where | Posted | Score | Ceiling | Verdict | Why it fits |
|---|---|---|---|---|---|---|---|---|
| 1 | ... | [title](link) | ... | ... | ... | ... | ... | ... |

## Different title finds
Roles with titles you might not search for, where the work matches yours.
| Company | Role | Score | How your work maps |
|---|---|---|---|
| ... | ... | <score, or "not screened"> | ... |

## Top gap for each
* **<Company>, <Role>:** <the one thing most likely to cost you>

## Also passed the prefilter
Roles that fit but weren't fully screened this time: <company, role, link>

## How the funnel went
All counts are roles, with repeats merged.
| Step | Roles left | Dropped for |
|---|---|---|
| Read | N | |
| Date | N | N too old or reposts |
| Place | N | N wrong location |
| The work | N | N a different line of work |
| Level | N | N too senior or junior |
| Knockouts | N | N license, clearance, sponsorship, pay floor and so on |
| Not real openings | N | N labor certification notices |

No open roles in the window at: <companies>
Couldn't read the board for: <companies, and why>

**Next:** pick any role and I'll tailor your resume for it, or hand your picks to the Prospector skill to apply.
```
