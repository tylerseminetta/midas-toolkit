# Foundry examples

To install Foundry and read what it touches, see [its page](../../skills/foundry/README.md).

Two real runs of the Foundry skill, start to finish. In each one an agent got nothing but the skill and an idea, did its own research on the web, wrote the plan, built the first version, and then checked it in a real browser. Both businesses and all the people in them are made up.

## 1. A website: Rise & Crumb, a farmers market bakery

**Before.** One message:

> I sell sourdough bread and pastries at a Saturday farmers market. I want a website where people can see what I bake and preorder so it's held for them.

The agent asked its kickoff questions and got these answers: mostly regulars and people passing the stall, preorder a loaf for this Saturday and pick it up, "I hate sites where you can't find the prices", four products with prices, the market's name and hours, and pay at pickup.

**After.** Built as a project folder, the way it would be in Claude Code or Codex.

* [The plan](bakery-website/rise-and-crumb/PLAN.md): what was researched, what success looks like, every page and function with what made the first version, and what was left for later and why.
* [The site](bakery-website/rise-and-crumb/): three pages with no build step. Open `index.html` to try it. Preorders close Thursday at 8pm and roll over to the next Saturday after that.
* What got cut: paying online and the newsletter went to Later. Accounts, wholesale and gift cards were marked not needed. Allergens stay as "ask us at the stall" until the baker gives the real list, because the skill never makes up safety facts.

| Home on a laptop | Preorder on a phone | Order ready to send |
|---|---|---|
| ![Home page on a laptop](bakery-website/screenshots/home-laptop.png) | ![Preorder page on a phone](bakery-website/screenshots/order-phone.png) | ![Order done screen on a phone](bakery-website/screenshots/done-phone.png) |

More: [home on a phone](bakery-website/screenshots/home-phone.png), [form errors](bakery-website/screenshots/order-errors-phone.png), [pickup and questions](bakery-website/screenshots/pickup-laptop.png).

## 2. An app: Fair Share, chores for roommates

**Before.** One message, with no answers to any questions:

> Make me an app my roommates and I can use to split chores fairly and see who's doing their part. Just build it.

**After.** Built as one live page, the way it would be as a Claude artifact or in ChatGPT canvas.

* [The plan](chore-app-artifact/PLAN.md), with every guess the agent made marked as a guess.
* [The app](chore-app-artifact/fair-share.html): one HTML file. Open it in a browser and press "Try it with sample data".
* The opening it found in the research: chore apps count ticks, but people argue about effort. So Fair Share counts real minutes and keeps a running "ahead or behind" balance for each person, the way bill splitting apps do for money.
* What got cut: reminders went to Later. Logins and photo proof were marked not needed, since checking up on each other is one of the ways a chore app fails. It saves on the device and says so on screen, and uses shared storage when the tool it runs in offers it.

| This week on a phone | Fair share on a laptop | First time setup |
|---|---|---|
| ![This week screen on a phone](chore-app-artifact/screenshots/m-week.png) | ![Fair share balance on a laptop](chore-app-artifact/screenshots/d-fair.png) | ![Empty setup screen on a phone](chore-app-artifact/screenshots/m-setup-empty.png) |

More: [ticking a chore](chore-app-artifact/screenshots/m-flow-ticked.png), [fair share on a phone](chore-app-artifact/screenshots/m-fair.png), [the chore list](chore-app-artifact/screenshots/d-chores.png), [house settings](chore-app-artifact/screenshots/m-house-shared.png).

## What the runs changed

Both runs ended with the agent writing down where the skill was unclear. Those notes led to these changes before the skill shipped:

* a rule against inventing allergen, health or legal facts,
* a free form service offered as a choice when the main path ends in a form,
* a proper section on group apps and shared data,
* shorter plan messages in chat, with the full plan saved as its own document,
* better browser checks for true phone width, empty states and date logic.
