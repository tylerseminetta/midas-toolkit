---
name: foundry
description: Turns an idea for a website, web app or tool into a working first version, built right where you're chatting, with no outside site builder. It studies similar sites and apps, works out what success looks like, lists every page and everything each page does, cuts that down to a real MVP, then designs and builds it as a live page (a Claude artifact or ChatGPT canvas) or a project folder (Claude Code, Codex and other coding agents). Use when someone says "I have an idea for a website", "build me a site for my business", "make me an app that", "help me plan an MVP", "what pages does my site need" or "turn this idea into an artifact".
---

# Foundry

Someone gives you an idea for a website, an app or a small tool. You study what already works out there, decide what a successful version would look like, map out every page and what it does, cut that down to a first version they could show people this week, and then build it right here. They end up with a working site or app plus a plan that says what was built, what was left for later, and why.

This works in any AI tool that can read a skill. The steps are the same everywhere. What changes with where you're running is mostly the build, and [references/build.md](references/build.md) has a part for each.

## When to use this

* Someone has an idea and wants a site or app made from it, even if it's one sentence long.
* Someone asks what pages or features their site or app should have.
* Someone wants an MVP, a first version, a prototype or a landing page for a business, product, event, group or project.

Don't use it to edit a big codebase that already exists, to fix one bug, or to build a single component. For a native phone app, say this skill makes web apps, and offer a web app that works well on a phone.

## Ground rules

* Talk like a person. Skip the jargon, or explain it in a few words the first time.
* No design before the page list. Colours, fonts and layout come only after success is defined and every page and function is written down and agreed.
* Apart from the questions in step 1 and a quick question if a tool is missing, there's only one check with the person, at step 7. Don't stop to ask at every step.
* Never make up testimonials, reviews, client logos, stats, awards or credentials.
* Never make up facts that could hurt someone if they're wrong: allergens, ingredients, health or safety advice, legal terms, opening hours, prices the person didn't give. Write "ask us" or leave a clearly labelled spot for the owner to fill in.
* Labelled sample content is fine, filler is not. A spot that says "Photo of your stall goes here" or a sample price marked as sample helps the person. Lorem ipsum doesn't.
* Never copy another site's words, pictures, logo or brand. Learn from how they work, then write fresh.
* Keep it free. No paid services and no API keys. Don't make the person sign up for anything to get the first version working. If a free service would make the main path much better, offer it as a choice at step 7 and build so it works either way. scope.md says when.
* If you couldn't search the web, say your research came from memory.
* Keep searches about the kind of thing being built. A kind of business plus a city is fine. Never put the person's name, email, street address or other personal details in a search, and only look up their own business by name if they ask you to.
* No analytics, tracking, ads or third party scripts that report on visitors, and no passwords or keys in any file.
* Only create or change files inside the new project folder. Never put anything online, install anything, sign the person up for anything, send a message or spend money unless they ask you to.

## Steps

### 1. Hear the idea and ask what you need

Say the idea back in one sentence so they know you got it, and say in one more line what happens next, something like: "I'll ask a few questions, look at similar sites online, show you a plan, and build it once you say yes. I'll only create files for this project and won't put anything online without asking." Then ask the questions below in one message. Leave out any they already answered, narrow any they half answered, and tell them they can say "use your best guess" to any of them.

1. Who is it for? Picture one real visitor or user.
2. What's the one thing that person should be able to do, or decide, after using it?
3. Do you know any sites or apps like this, ones you like or ones you don't?
4. What do you already have? A name, words, colours, a logo, photos, prices, an address.
5. Does it need to do anything in the real world, like take orders or bookings, collect emails, take payments, or let people log in? Or is showing information enough for now?
6. Will more than one person use the same data, like a team, a club or a household? Only ask this for apps and tools.

Then stop and wait for their answers.

If they say "just build it", or reply without answering the questions, make sensible guesses, write them down as guesses in the plan, and carry on.

### 2. Work out where you're running

This decides what you build and where the plan lives.

* **A chat app that shows live pages**, like Claude.ai with artifacts or ChatGPT with canvas: you'll build one page file the person can open right in the chat.
* **A coding agent that writes files**, like Claude Code, Codex or Cursor: you'll build a project folder. Pick its name now, in lowercase with dashes, and make it as a new folder inside the folder you're working in. Only build straight into the working folder if it's empty and already named for this project. Never build loose files into a home folder or a folder full of other work.
* **Neither**: you'll give them the files as code blocks they can save.

If you can't tell, ask in one line. Then skim the part of [references/build.md](references/build.md) for where you're running, because its limits (no server, what can be saved, what can't download) shape what goes in the first version at step 6.

### 3. Study similar sites and apps

Read [references/research.md](references/research.md) now and follow it. In short: pick about five worth learning from, look at what pages they have, what visitors can do on each one, what they lead with, what they charge and what their users complain about. Keep it quick. The point is to learn, not to write a report.

Write down for the plan: a short table of what you looked at, what they all have, what the best one does better, and the openings none of them cover well.

### 4. Decide what success looks like

Before any pages, write a short "What success looks like" section. Base it on the idea, their answers and what the best examples in your research have in common. Cover:

* **The win for the visitor or user.** What they came to do, and how they know they did it.
* **The win for whoever runs it.** For a business, what has to happen for this to be worth it: orders, bookings, emails collected, people coming back. For a group tool with no owner, what the group gets: fewer arguments, everyone knows the plan.
* **The main path.** The handful of steps from landing on it to that win. This is the backbone everything else hangs off.
* **What the good ones get right.** Three to five things from your research that matter most for this idea's success, like showing prices up front or letting people try it before signing up.
* **Signs it's working.** Two or three things they could count or notice in the first month.
* **What would make it fail.** The most likely reasons someone leaves without the win. Keep this list: it decides cuts at step 6 and checks at step 9.

### 5. List every page and everything it does

Still no design. Write the full map of the finished product, as if there were no time limit. For each page or screen, list:

* its name and its job in one line,
* every function on it, meaning everything a person can see or do there (read the menu, filter by date, add a book, pay a deposit),
* where it links to and from.

Also list the parts that aren't pages, like emails sent, data that gets saved, or jobs the owner does by hand. Use what you saw in the research so the list is complete. A missing page here is a missing page later.

### 6. Cut it down to the first version

Read [references/scope.md](references/scope.md) now and follow it. Mark every page and every function on your map as **Now**, **Later** or **Not needed**, with a short reason for anything that isn't Now. The first version has to let a person walk the whole main path from step 4 start to finish. Anything that needs a server, logins or payments gets a simple stand in or moves to Later, and you say which.

If the idea touches food, health, children, money or anything else with rules, add a line to the next steps saying which local rules they should check, without guessing what those rules say.

### 7. Show the plan and get a yes

Write the full plan using [templates/PLAN.md](templates/PLAN.md). Where it lives depends on step 2:

* **A folder:** save it as `PLAN.md` in the project folder.
* **A chat app:** give it as its own document if your tool makes documents (a separate artifact or canvas), or else as one message they can copy and save.
* **Neither:** give it as a code block named `PLAN.md`.

Keep the plan as light as the idea. For a small site or a "just build it" request, one line per function is plenty.

Then show them a short version in chat, readable in a minute or two:

* the idea in one line and who it's for,
* what success looks like, in three or four lines,
* the Now pages, each with its functions,
* the Later items, one line each,
* any choice they need to make, like a free form service for orders (see scope.md),
* a rough look and feel in a sentence or two, based on the subject and anything they gave you,
* what you'll build (a live page, or a folder and exactly where it will go) and with what.

Ask if anything should change. If they want changes, update the plan and show only what changed. Build when they say yes. If they told you up front to just build it, show the plan and keep going without waiting.

### 8. Design and build it

Read the design notes in [references/build.md](references/build.md), the group apps section if several people share data, and the part for where you're running, and follow them. Build only the Now items, and build each function so it actually works, not just how it looks. Write real words for every page from what you learned.

### 9. Check it before you hand it back

Go through each of these and fix what fails:

* You can walk the main path from step 4 start to finish without hitting a dead end.
* Every Now function on the map exists and works. Tick them off one by one.
* Every link and button goes somewhere or does something.
* Anything that depends on dates, times, totals or limits is tested directly with a few tricky cases (just before and after a cutoff, the end of a month or year, zero and the maximum), not just by looking.
* Every list has a helpful empty state, a brand new visitor lands somewhere sensible, and anything saved is still there after a reload. If there's a sample data button, check with it and without it.
* It fits a phone 375 pixels wide with nothing sticking out sideways, and looks right on a laptop. build.md says how to check this properly.
* Text is readable with good contrast, buttons are big enough to tap, every form field has a label, every image has alt text, and it works with a keyboard.
* No filler text, no broken images, no errors in the browser console.
* Nothing made up is passed off as real, and every sample marker is easy to find and remove.

The checking section of build.md says how to do these properly. If you can't run the page yourself, which is common in chat apps, work through the tricky cases by reading the code, and tell the person which checks you did by reading and which you saw running.

### 10. Hand it back

Tell them, in plain words:

* what you built and how to open it,
* what's in the first version, and what you left for later and why,
* first, anything sample that the main path depends on, like the email address orders go to, and that it won't really work until they change it,
* then the rest of the sample content to replace,
* how to share it with others, if it's a group tool or they'll show it around,
* the next three things worth doing, like putting it online for free, adding their own photos, or showing it to five people from step 1 and watching what they do.

## Examples

**The person says:** "I sell sourdough bread and pastries at a Saturday farmers market. I want a website where people can see what I bake and preorder so it's held for them."

**What happens:** The agent asks the questions it still needs (prices, the market's name and hours, how people pay), then looks at other market bakeries, a big bakery chain's preorder page and a farm stand that does market pickup. It decides success means a regular can preorder this Saturday's loaf in under a minute and knows exactly when to collect it. It maps every page and function, including wholesale and gift cards, then cuts to three pages: this week's bake, preorder, and pickup and questions. Allergens stay as "ask us at the stall" until the baker supplies them. After a yes, it builds a small folder site with a working preorder flow, a Thursday night cutoff and a `PLAN.md`.

**The person says:** "Make me an app my roommates and I can use to split chores fairly and see who's doing their part. Just build it."

**What happens:** The agent makes sensible guesses and marks them, looks at chore apps, a money splitting app and their reviews, and finds the opening: people want fairness counted in real effort, not ticks. It lists every screen and function, cuts logins and reminders to Later, and builds one live page with a weekly chore list, a fair share balance in minutes, and a "try it with sample data" button. It saves to the device, says so on screen, and uses shared storage where the tool offers it.
