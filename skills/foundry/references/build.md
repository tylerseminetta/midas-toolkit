# Designing and building it

Design starts here, once the plan has a yes. Use the design notes for every build, the [group apps](#group-apps) section if several people share data, then the part for where you're running:

* [A live page in a chat app](#a-live-page-in-a-chat-app), with the extra notes for [Claude.ai](#only-in-claudeai-artifacts) and [ChatGPT](#only-in-chatgpt-canvas)
* [A project folder](#a-project-folder) in Claude Code, Codex or any coding agent
* [No files and no live pages](#no-files-and-no-live-pages)

Then check it using [Checking it](#checking-it).

## Design notes for every build

* **Take the look from the subject.** A bakery, a chore app and a law office should not look alike. Pull colours and type from the world of the idea and anything the person gave you (logo, photos, brand colours). Pick one main colour, one support colour and one accent, and use them with confidence.
* **Start with the phone.** Most visitors will see it on a phone first. Lay it out for about 375 pixels wide, then let it spread out on bigger screens.
* **Lead with the win.** The top of the home page or first screen says what this is, who it's for, and has the main button from the main path. Use what you learned about what the best examples lead with.
* **Write real words.** Write every headline, button and paragraph for this idea, from what you learned. Short sentences.
* **Make sample content easy to find.** Mark anything the owner must replace (a guessed price, a sample email address, a photo spot) with one class name, like `sample`, so a single search finds them all, and list them in the README or the hand back.
* **Pictures.** Never hotlink or copy images from other sites. Draw simple shapes or icons as inline SVG, use solid colour blocks, or leave a clearly labelled spot that says what photo belongs there.
* **The basics that make it usable.** Body text at least 16 pixels, buttons at least 44 pixels tall, good contrast, alt text on every image, a label on every form field, and it all works with a keyboard.
* **First run, empty and done states.** A brand new visitor lands somewhere sensible (an app with no data yet opens on setup or a welcome, not an empty dashboard). Every list says something helpful when it's empty. Every form says clearly what happened, and never claims something was sent if it wasn't.
* **A website with one app inside it**, like a bakery site with a preorder form, is still a website. Use the website layout, and in a folder build give the interactive part its own script, like `js/order.js`.

## Group apps

If several people share the same data (step 1, question 6), decide where that data lives before you build, and be honest about it on screen:

* **Shared storage, if the tool offers it.** Use it for the shared parts. Read the latest data right before saving so two people don't overwrite each other, and refresh every so often while the app is open. Say on screen who can see and change the data, which is everyone it's shared with.
* **Otherwise, one device.** Save in the browser, show "Saved on this device" somewhere visible, and add a Copy button that puts a short summary in the clipboard for the group chat.
* **Show which mode is on**, so nobody thinks their roommates can see a tick that only lives on their phone.
* **Say how to share it** in the hand back.

## A live page in a chat app

This is for chat apps that can show a working page right in the conversation. Build the whole first version as one HTML document, with its CSS and JavaScript inside it.

* **Pages.** Show each page as its own view inside the one document, switched by a plain hash in the address, like `#home`, `#services` or `#book`. Read `location.hash` on load and when it changes, and fall back to the home view, or to setup if there's no data yet. Keep the names to plain letters, numbers and dashes.
* **Libraries.** You usually don't need any. If you do, load them from a big public CDN, pinned to an exact version.
* **Images.** Assume remote images won't load. Use inline SVG or images built into the file.
* **Forms.** A live page has nowhere to send them. Handle the submit in your script, show a clear message, and offer a Copy button with the email address as plain text too. Email links don't open for everyone inside a chat app, so never say a message was sent.
* **Pop ups and downloads.** Assume `alert`, `confirm`, `prompt` and file downloads are blocked. Build your own small dialog in the page, and offer Copy instead of Download.
* **Saving data.** Browser storage (`localStorage`) keeps data for one person on one device. Wrap it in try and catch so the page still works if it's blocked. For group apps, see the section above.
* **Links to other sites** use a normal link.
* **The plan.** Give the full plan as its own document if your tool can make one, or as one message they can copy.

### Only in Claude.ai: artifacts

* Build the page as an artifact. Scripts load only from cdnjs.cloudflare.com, cdn.jsdelivr.net, unpkg.com and cdn.tailwindcss.com, plus a few others. Google Fonts work. Requests to other sites are blocked.
* Shared storage for artifacts exists on paid plans. If your artifact tools describe a storage or database option, use it for group data. If they don't, assume it isn't there and use the one device route.
* Some artifacts can ask Claude for help from inside the page, using the viewer's own plan. Only add this if the main path truly needs it, and keep a version that works without it.
* The plan can go in a second artifact made as a document.
* Tell the person they can share the artifact from its page in Claude.ai, and that it starts private.

### Only in ChatGPT: canvas

* If canvas is available and can preview HTML in your setup, build the page in a canvas and let them preview it there. Keep everything in one HTML document so the preview works.
* If canvas isn't available, or can't preview it, and you can make files, make an `index.html` file they can download and open in a browser. Otherwise follow [No files and no live pages](#no-files-and-no-live-pages).
* Put the plan in its own canvas document if you can.
* ChatGPT can't host the page for others to use. For sharing, point them to the free hosting in the folder README section.

## A project folder

For Claude Code, Codex, Cursor and any agent that writes files. Use the folder name you picked at step 2.

### The stack

Plain HTML, CSS and JavaScript. No build step, no npm, nothing to install. It opens by double clicking `index.html`, and anyone can read and change it later.

Step up only when there's a reason:

* **More than about ten content pages, or a blog**: suggest Astro, which still produces plain pages.
* **The person asks for React or another framework**: use Vite with that framework.

Both need Node. Before you plan on either, run `node --version`. If it's missing, tell the person plainly that this choice needs Node, that it's free from nodejs.org, and that plain HTML works with nothing installed. Ask which they want, and don't install anything yourself.

### A website

```
project-name/
  index.html          home
  order.html          one file per page in the Now list
  contact.html
  css/style.css       one stylesheet, shared by every page
  js/main.js          small shared scripts, like the menu toggle
  js/order.js         the one interactive part, if there is one
  images/             SVGs and any photos the person gave you
  PLAN.md             the plan from templates/PLAN.md
  README.md           how to open it, change it and put it online
```

Put the menu and footer in every page the same way, so each page works on its own.

### An app

```
project-name/
  index.html          one page; each screen is a section shown by its #hash
  css/style.css
  js/app.js           screens, events and drawing the lists
  js/store.js         saving and loading data, all in one place
  PLAN.md
  README.md
```

Keep all saving and loading in `store.js` so it can be swapped for a real database later without touching the rest.

### Forms in a folder build

Use the email app route by default, with the address also shown as text. If the person chose a free form service at step 7 (see scope.md), keep the address of their form in one setting at the top of the script, send there when it's filled in, and fall back to the email route when it's blank. Explain both in the README.

### The README

Write it for someone who doesn't code:

* how to open it (double click `index.html`),
* where to change the words, colours and prices,
* the list of sample content to replace, with anything the main path depends on first,
* how to put it online for free. GitHub Pages, Cloudflare Pages and Netlify all host a folder like this for free, and each needs a free account. Don't put it online yourself unless they ask.

## No files and no live pages

Give them the same folder as a few code blocks, each with its file name above it, and short steps for saving them into a folder and opening `index.html`. Keep it small: one page with sections is easier to save than five files. Give the plan as a code block named `PLAN.md`.

## Checking it

Use whatever you have, best first:

* **A browser tool or preview pane that can click.** Open the page and walk the main path yourself. For a folder, open `index.html` directly. Only serve it with `python3 -m http.server` if a page truly needs a server. On a Mac, run `xcode-select -p` first, and if it fails skip Python, because typing `python3` there pops up an install dialog.
* **A scripted headless browser** (Playwright, Puppeteer or Chrome's DevTools protocol) if you can run code but have no browser tool.
* **Reading the code** if you can't run anything, which is common in chat apps. Trace the main path through the code and work the tricky cases by hand.

Whichever you use:

* Check phone width with real device emulation or a mobile preset. Headless Chrome's window size flag won't go narrow enough and crops the picture, which hides real overflow and fakes problems that aren't there. A quick proof: `document.documentElement.scrollWidth` should equal the viewport width.
* Test any date, time, total or limit logic directly with a small script and tricky cases, rather than trusting what today's date happens to show.
* Tell the person which checks you saw running and which you did by reading.
