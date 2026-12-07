# Fair Share plan

## The idea

A shared chore board for four roommates that splits the weekly chores evenly by how long they take, rotates them, and shows who is ahead or behind on their share.

Guesses (they said "just build it", so nothing below was confirmed):

* **Guess:** the user is one of four roommates in a shared flat, and every roommate opens the same board on their own phone.
* **Guess:** the one thing a roommate should be able to do is see "what's mine this week", tick it off, and see that the split is fair without arguing about it.
* **Guess:** no sites were named, likes or dislikes unknown.
* **Guess:** they have nothing yet: no name, no chore list, no colours. The app name "Fair Share", the roommate names (Sam, Priya, Jordan, Lee) and every chore time are samples.
* **Guess:** it doesn't need logins, payments or emails. It does need the four roommates to see the same data, which is the hard part (see "How it's built").
* **Guess:** chores are planned by the week, Monday to Sunday.

## What success looks like

* **The win for the visitor:** a roommate opens it, sees their chores for this week, ticks them off as they go, and sees their bar reach their fair share. They know they did their part because the board says "even" or "ahead".
* **The win for the owner:** there is no single owner; the win for the household is fewer "whose turn is it" arguments, all four people using it every week, and nobody quietly carrying the flat.
* **The main path:** open the board → pick "I'm Priya" → see your chores this week → tick one done (or record that someone else covered it) → see the fair share balance move → next Monday the chores rotate on their own.
* **What the good ones get right:**
  * Ticking a chore off is one tap.
  * Chores rotate automatically, so nobody has to hand them out.
  * Bigger jobs count for more than small ones (effort points).
  * Everyone can see a score per person.
  * Chores repeat on a schedule (weekly, every two weeks).
* **Signs it's working in the first month:** all four people tick at least one chore every week; by Sunday the gap between the most and least loaded person is under about 30 minutes; the group chat has fewer chore complaints.
* **What would make it fail:** setting it up takes too long; only one person uses it, so the board is wrong; it feels like being policed; people dispute how much each chore is "worth"; the data only lives on one phone.

## What we learned from similar sites and apps

From web searches on 7 December 2026. Prices and features change, and many of these figures come from app store listings and review aggregators, so treat them as unsure.

| Name | Kind | Main thing a visitor does | Leads with | Prices | Liked for | Complaints |
|---|---|---|---|---|---|---|
| Flatastic | Direct competitor (flatshare app: chores, shopping list, costs) | Ticks off a chore in a shared rotation, earns points | Chore rotation so the work stays balanced, with reminders | Free with ads; Premium from about $1.99 a month for one, about $34.99 a year for the whole flat (unsure) | Points system; takes away the "mental load" | Ads after ticking tasks off; slow support |
| OurFlat / Chap | Direct competitors (roommate chore and bill apps) | Splits chores and bills in one place | Chores plus splitting expenses | Free, some features paid (unsure) | Good fit for roommates specifically | Setup takes a lot of manual work (Chap) |
| Sweepy | Category leader for household cleaning (4.7 stars from about 11K US ratings) | Does the day's cleaning tasks, sees each room's cleanliness | Clean home on a schedule, rooms with a "how dirty" meter | Free; sharing with a household needs Premium (about $3.99 a month or $19.99 a year, per a reviewer) | Turns boring tasks into something fun; reminds you of forgotten jobs | Effort scale too coarse, so one person gets outsized credit; fixed Sunday week; sharing is paid |
| Tody | Leader for cleaning routines | Sees which tasks are "due" by a visual dirtiness bar | Clean smarter, not more | Free with paid upgrade | Motivating, visual | Pausing chores (going away) is paid; wants a widget |
| Splitwise | Great example from another field (splitting bills) | Adds a shared expense, sees who owes whom | A running balance per person so nobody does the maths | Free with a daily limit on new expenses; Pro about $4.99 a month (unsure, sources disagree) | The running balance ends arguments | Free tier now limited to a few expenses a day |

* **What they all have:** recurring chores on a schedule; automatic rotation or assignment; a one tap "done"; a score or points per person; a history of who did what; reminders.
* **What the best one does better:** Sweepy weights tasks by effort and ties a room's state to when it was last done. Flatastic puts rotation and points in one shared view so the whole flat sees the same thing. Splitwise turns "who did more" into one running number per person.
* **Openings:** sharing with the household is behind a paywall or ads; effort points are too coarse and get disputed; setup is slow; missing a day breaks the rotation; going away needs Premium. **Picked to stand out:** count fairness in real minutes, not made up points, and show a Splitwise style running balance ("Priya is 35 min ahead, Jordan is 40 min behind") that carries from week to week. Free, no ads, no signup, and setup in one screen.

## Every page and what it does

Status is **Now** (in the first version), **Later** or **Not needed**.

### Set up: get the house going in one screen

| Function | Status | Why |
|---|---|---|
| Enter the roommates' names (4 to start, add or remove) | Now | |
| Pick chores from a starter list with suggested minutes and how often | Now | |
| Edit a starter chore's minutes before starting | Now | |
| "Try it with sample data first" | Now | Lets people see a used board before setting up (try before you commit) |
| Invite roommates by link or code | Later | Needs accounts or Claude.ai sharing; for now everyone opens the same shared artifact |
| Import from another app | Not needed | Nobody has much to import |

Links to: This week.

### This week: see your chores and tick them off

| Function | Status | Why |
|---|---|---|
| See the week's dates and every chore, grouped by person | Now | |
| "Who are you?" picker that puts your chores first | Now | |
| Tick a chore done, and untick it | Now | |
| Record that someone else covered it, so they get the credit | Now | Fairness breaks without it |
| Progress per person this week: minutes done of their share | Now | |
| Reshuffle this week's chores | Now | When the auto split doesn't suit |
| Add a one off job for this week | Later | Useful, but the weekly list covers the main path |
| Due day per chore and overdue flags | Later | Once weekly planning feels too loose |
| Push reminders | Later | Needs a server or a notification service |
| Nudge a roommate / comments | Later | Needs messaging; group chat does this today |
| Photo proof of a done chore | Not needed | Feels like policing, which is a failure reason |

Links to: Fair share, Chores, House.

### Fair share: who's doing their part

| Function | Status | Why |
|---|---|---|
| Running balance per person in minutes (ahead, even, behind) | Now | The stand out |
| This week's minutes done per person, as bars | Now | |
| Past weeks, with each person's minutes | Now | |
| Copy a summary for the group chat | Now | Lets you share without logins |
| Charts over months | Later | Once there are a few months of data |
| Streaks, badges, leaderboards | Not needed | Adults, not a game; the balance is the point |
| Settle up ("I'll take an extra chore to even out") | Later | Worth it once balances drift |

Links to: This week.

### Chores: the household's chore list

| Function | Status | Why |
|---|---|---|
| See every chore with minutes and how often | Now | |
| Add a chore (name, minutes, weekly / every 2 weeks / every 4 weeks) | Now | |
| Edit and delete a chore (with an in page "are you sure") | Now | |
| Group chores by room | Later | Once the list is long |
| Pin a chore to one person | Later | Some flats want "Lee always does the car" |

Links to: This week.

### House: roommates and where data is kept

| Function | Status | Why |
|---|---|---|
| Rename, add or remove roommates | Now | |
| Each person has their own colour | Now | |
| Say where the data is saved, and who can see it | Now | Trust basic for this kind of tool |
| Start over (clear everything, with an in page confirm) | Now | |
| Away this week (skip someone, split the rest fairly) | Later | Worth adding the first time someone travels |
| Choose which day the week starts | Later | Monday for now |
| Accounts and passwords | Later | Needs a real backend |

Links to: This week, Set up.

### Behind the scenes

| What | Status | How the first version handles it |
|---|---|---|
| Saving the board | Now | Claude.ai shared artifact storage when it's available, so all four see the same board; otherwise saved in this browser only, and the app says so |
| Remembering "who you are" | Now | Saved on each device only |
| Weekly rollover and rotation | Now | When anyone opens the app in a new week, last week is filed and this week's chores are split so each person gets about the same minutes, avoiding giving someone the same chore twice in a row |
| Reminders and emails | Later | Copy a summary into the group chat instead |
| Two people ticking at the same moment | Now (simply) | Reload the latest board before every save; check for changes every 30 seconds |

## The first version

1. **Set up:** names and chores in one screen, or try sample data.
2. **This week:** your chores first, tick done, credit whoever actually did it, reshuffle.
3. **Fair share:** running balance, this week's bars, past weeks, copy summary.
4. **Chores:** add, edit, delete.
5. **House:** roommates, where data lives, start over.

## Later

| What | Why it waits | Worth adding when |
|---|---|---|
| Reminders | Needs a server | People forget even with the board |
| Away this week | Not on the main path | First time someone travels |
| One off jobs | Weekly list covers most | Deep cleans or move out come up |
| Due days and overdue | Extra setup | Weekly feels too loose |
| Charts over months | Needs data first | After two or three months |
| Settle up | Balances need time to drift | Someone is more than an hour behind |
| Invites and accounts | Needs a real backend | Shared artifact storage isn't enough |
| Rooms, pinned chores, week start day | Nice to have | The chore list passes about 15 |

## Look and feel

Fresh and calm, like a clean kitchen on a Sunday: a deep green main colour, a warm off white paper background, and a coral accent used only for "behind". Each roommate gets their own clear colour so their chores are easy to spot. Rounded, friendly heading type with plain readable body text; grown up, not a kids' sticker chart.

## How it's built

One Claude.ai artifact: a single HTML file with its CSS and JavaScript inside, no libraries. Screens switch by `#setup`, `#week`, `#fair`, `#chores` and `#house`. Data goes to Claude.ai shared artifact storage if available, or this browser's storage if not. Open it in Claude.ai; to use it together, each roommate opens the same shared artifact.

## Sample content to replace

* App name "Fair Share"
* Roommate names Sam, Priya, Jordan, Lee (in the sample data and the setup boxes)
* Every starter chore and its minutes (guesses: dishes 90 min a week, bathroom 40, kitchen 35, vacuuming 30, bins 10, and so on)
* The sample history in "Try it with sample data"

## Next three steps

1. Put your real chores and honest minutes in, then share the artifact with your three roommates and check you all see the same board.
2. Use it for two weeks, then look at the Fair share balance together and adjust any chore times people disagree with.
3. Add "away this week" the first time someone travels, then reminders if people still forget.
