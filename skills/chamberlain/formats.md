# Chamberlain formats

The shapes of every file and brief Chamberlain writes. SKILL.md says when to use each one.

## SETUP.md

```markdown
# Chamberlain setup
Updated: YYYY-MM-DD

## About you
Name: ...
Working on: ...
Goals: ...
Always cover: <project, or none>
Hard dates: ...

## Projects
Roots: <folders to look in for new projects>
New folders: add on their own | ask first

## What Chamberlain does
Project tracking: on
Briefs: weekdays | Mondays | on request
Monday week ahead and Friday review: on | off
Delivery: chat and file | plus email to <address>, sent | draft
Schedule: none | <days and time>, via <how>
Research: off | weekly | daily
Session briefs and wraps: on
Claude Code agent: added | declined | not asked

## Research watch list
Competitors: ...
Topics and trends: ...
Favor or skip: ...

## How Chamberlain acts
Tone: direct | gentle
Length: short | full
Quiet days: ...
Never: ...
Always: ...
```

## PROJECTS.md entry

```markdown
## <Name> · `<id>` · <core | secondary | other | idea>
* Folder: <path, or none>
* What: one line
* Deadlines: YYYY-MM-DD what
* Live: <urls, if any>
* Rules: carried from its CLAUDE.md or AGENTS.md, or none
* Now: facts from the last scan (scan date)
* Next: the next concrete step
* Open decisions: <question> (asked YYYY-MM-DD)
* Parked: <move> until YYYY-MM-DD
```

## LOG.md lines

```
YYYY-MM-DD HH:MM · setup · <n> projects
YYYY-MM-DD HH:MM · review · moves: <a>; <b>; <c>
YYYY-MM-DD HH:MM · brief · <edition> · moves: <a>; <b>; <c>
YYYY-MM-DD HH:MM · session brief · <id> · <goal>
YYYY-MM-DD HH:MM · research · <n> items
```

A wrap up is a block:

```markdown
## YYYY-MM-DD HH:MM · <id> · <branch>
Done: what actually changed, with PR numbers. Only what tool results show and what the person said in this session.

State: branch, PR (draft or ready), uncommitted changes

Next: the next concrete step

For you: decisions or blockers, or none
```

## Daily brief, saved as `reports/YYYY-MM-DD.md`

```markdown
# <Edition>, <Mon Dec 7>: <the one thing that matters most>

<Two sentences on the shape of the day or week.>

**Focus:** <title>. <Why, in one line.> Next: <the first step>.

## Top moves
1. **<Project>:** <move>. <Why now, with evidence.> (<size>)

## Board
| Project | Uncommitted | Last commit | Next step |
| --- | --- | --- | --- |

## At risk
## Waiting on you
## Changes since last brief
## Week ahead            (Monday)
## Week in review        (Friday)
## Worth knowing         (research, when due)

<footer: scan time, and anything "not checked" that is new since the last brief or that a move depends on>
```

Leave out a section that would be empty, except Top moves. Every core and secondary project gets a board row with a next step that starts with a verb. Put branch names, paths and commands in backticks.

## Session brief, saved as `briefs/<id>-YYYY-MM-DD.md`

Under 40 lines, with a blank line between fields so the saved file reads cleanly outside chat too.

```markdown
# <Project>: <goal in a few words>

Goal: one sentence.

Done when:
* checks the person can verify

Current state: branch, PRs, uncommitted changes, last session's Next (facts only)

Start here: the files or commands that matter

Rules for this project: carried from its CLAUDE.md or AGENTS.md

Out of scope: what to leave alone

Questions to settle first: only real ones

When finished: ask Chamberlain to wrap up
```
