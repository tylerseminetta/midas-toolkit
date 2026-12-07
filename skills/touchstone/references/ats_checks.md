# The machine pass: knockouts, keywords and parsing

## What hiring systems really do

A lot of people believe a robot reads every resume and throws most of them out. That's mostly not how it works, and screening against the myth gives bad advice. Here's what systems like Workday, Greenhouse, Lever, iCIMS, Ashby, SmartRecruiters and Taleo actually do.

1. **Knockout questions reject people automatically.** These sit on the application form, not the resume: are you authorized to work here, will you need sponsorship, can you work onsite in this city, do you have the license, what pay do you expect. A wrong answer can drop the application before anyone sees it. This is the main automatic rejection in common use.
2. **Parsing turns the file into a profile.** Name, contact details, employers, titles, dates, schools, skills. A bad parse doesn't reject anyone directly. It quietly leaves fields blank or scrambled, so the person never shows up when a recruiter searches.
3. **Recruiters search and sort.** They run keyword searches over everyone who applied, or sort by a match grade the system gives. Workday's HiredScore grades A to D against each listed qualification. Greenhouse and Ashby have similar helpers. These rank people for a human. They don't usually reject on their own. This is where the posting's own words matter: if the resume doesn't contain the term the recruiter searches, the person is invisible.
4. **A person skims whoever surfaced.** That's the recruiter pass.

So this pass checks three things: knockouts, how searchable the resume is, and how cleanly it parses. Keep them apart in the report, because each one has a different fix.

## The requirements table

Before anything else, list every requirement from the posting's qualification lists as a row. The duties list feeds the keywords below.

| Requirement (as written) | Type | Proof from the resume | Status |
|---|---|---|---|

* **Type** is `knockout`, `required` or `preferred`. Watch for postings that blur "required" and "preferred". The section heading usually tells you ("Minimum qualifications" vs "Nice to have").
* **Proof** is the exact line from the resume, in quotes, or empty. Never paraphrase something into existence.
* **Status** is `met`, `partial` or `missing`.

Also note what the posting expects without saying: the level, the size of company the person is expected to come from, the domain, who the role reports to.

## Knockouts

Only call something a knockout if failing it ends the application by itself.

| Kind | Examples | What to check |
|---|---|---|
| Work authorization | Citizenship, no visa sponsorship, security clearance | Absolute. No wording fixes this. Ask the person if the resume doesn't say |
| Location | Onsite in a named city, hybrid days, named states only, time zones | Remote in named states is common and easy to miss. "Open to relocating" only helps if it's on the page or in the form |
| Years of experience | "5+ years in product marketing" | Count from the real dates. Only round up when the math supports it |
| Degree or credential | A required degree, CPA, RN, PMP, a license | Required vs preferred decides everything here |
| Hard domain need | "Must have shipped a regulated medical device" | Rare but real |
| Pay | A posted range below what the person needs | Not the employer's knockout, but it's the person's, so flag it |

For every knockout, give the requirement, where the person actually stands, pass or fail, and if it fails, **whether it fails on the facts or only on how the resume reads**. "Five years required, you have four years and eleven months, and your dates make it look like four" is a completely different problem from "they need a clearance you don't have".

## Keywords

Pull the vocabulary from the posting itself, not from a generic list for the field.

* Skill and tool names, spelled the way the posting spells them
* The verbs the posting uses for the work
* Domain words and acronyms, in both the long and short form
* The job title as written, and close versions of it

Mark each one:

* **Exact.** The resume uses the same words.
* **Different words.** The resume says the same thing another way. A person would give credit, but a keyword search won't. Count it as a miss for searchability.
* **Missing.** No sign of it.

Report coverage as the share of required terms matched exactly, and list every "different words" and missing term. The "different words" list is the most valuable thing in the whole screen, because fixing it costs nothing: the person already did the work, only the word is wrong.

Two habits that help. Write an acronym both ways once, like "customer relationship management (CRM)", because recruiters search both. And never add a skill to the skills section unless a bullet somewhere backs it up, because recruiters discount a skills list with nothing behind it. True skills already on the resume can stay; the rule is about padding, not cutting.

## Parsing

Take these from `scripts/parse_check.py`, or check them by hand.

| Problem | What it costs |
|---|---|
| Two or more columns | The parser may read straight across the page, mixing lines from both columns so titles land under the wrong employer |
| Tables | Cells get read one at a time, so a neat skills grid can come out as one long jumble, and job entries in a table can lose their dates |
| Text boxes and shapes | Their contents are often dropped completely |
| Contact details in the page header or footer | Many parsers skip headers and footers, so the profile ends up with no email or phone |
| Images, icons, logos with text | Anything inside an image can't be read. Icon fonts for phone and email symbols can come out as junk characters |
| A scanned PDF with no text layer | Reads as an empty resume |
| Dates the parser can't read | Without clear start and end dates the system can't work out years of experience, which many searches filter on |
| Unusual section headings | "Where I've Been" instead of "Experience" can stop the parser from finding the work history |
| Too long | Three pages for a role that isn't senior reads as someone who can't prioritize |

**File type.** A .docx is the safest for most systems. A PDF made from a word processor (with real, selectable text) is fine almost everywhere, and keeps the layout. Never send a scan, never send an old .doc, and name the file with the person's name and the role, because recruiters see the file name.

## What this pass hands back

1. The requirements table
2. The knockout table, with facts vs wording on every fail
3. Keyword coverage as a percentage, plus the exact, different words and missing lists
4. The parse preview, the parse score and every problem in plain words
5. One line: does this person get past the system and become visible to a human?
