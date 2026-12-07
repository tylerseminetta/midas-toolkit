# Rise & Crumb plan

## The idea

A small website for Rise & Crumb, a sourdough and pastry stall at the Riverside Farmers Market, where regulars and passersby can see this week's bake with prices and preorder a loaf so it's held for them at the stall on Saturday.

Guesses (no answer yet, please check):

* **Order cutoff:** Thursday at 8pm for that Saturday. After that, orders roll over to the following Saturday. (Most small bakeries we looked at close orders Tuesday to Thursday evening.)
* **Order email:** `orders@riseandcrumb.example` is a sample address. Swap in the real one.
* **Stall spot:** we don't know where in the market the stall is or the market's street address. The site says "sample" where those go.
* **Pickup window:** the whole market, 8am to 1pm, with preorders held until 12:30pm (guess) so unclaimed bread can still be sold.
* **What the bakes are like:** the one line descriptions of each bake are sample text.

## What success looks like

* **The win for the visitor:** they reserve this Saturday's loaf in under a minute, from their phone, and know exactly what it costs, where to pick it up and by when. They know they did it when they see a clear "Your order is ready to send" screen with their order, total and pickup time, and then get a reply from the baker.
* **The win for the owner:** a list of preorders in their inbox by Thursday night so they know how much to bake, fewer loaves left over, and regulars coming back every week. Later, a list of people who want the weekly menu.
* **The main path:** open the site → see this week's bake with prices → tap "Preorder" → pick items and quantities → add name and phone → send the order → pick up and pay at the stall on Saturday.
* **What the good ones get right:**
  * Prices on every item, right next to the order button.
  * A clear weekly rhythm: when orders open, when they close, when and where to pick up.
  * A running total in the order form, so there are no surprises.
  * Pickup details repeated on the confirmation (where, what time, how to pay).
  * Small batch honesty: "when it's gone, it's gone", and sold out items marked.
* **Signs it's working in the first month:**
  * Number of preorder emails each week, and whether it grows.
  * How many preorders are actually picked up (no shows).
  * How many people say "I saw it on the website" at the stall.
* **What would make it fail:**
  * Can't find the price or the pickup time quickly.
  * The order form feels like signing up for an app.
  * Not knowing if the order "went through", so they don't trust it's held.
  * Ordering after the cutoff and showing up to find nothing held.

## What we learned from similar sites and apps

Research came from about ten web searches and page visits in December 2026. Details change often, so treat these as "at the time we looked".

| Name | Kind | Main thing a visitor does | Leads with | Prices | Liked for | Complaints |
|---|---|---|---|---|---|---|
| Grace & Grain Sourdough (one page micro bakery site) | Direct competitor | Request a loaf for the week | Baker's name, small batch, how many loaves a week | On every loaf card, $12 to $15; form shows an estimated total | Clear weekly rhythm (menu opens Monday, closes Thursday 7pm); pay only after the baker confirms | No pickup option, delivery only; no live count of what's left |
| Filigree Bakery (market preorders) | Direct competitor | Preorder for pickup at their farmers market table | Holiday preorders | On their shop pages (not checked in detail) | Very exact pickup directions, including indoor and outdoor market seasons | Cutoffs differ per item and live on each item's page, so hard to see at a glance |
| Bakesy (storefronts used by home bakers) | Category leader | Pick items, a pickup date and place, then check out | A banner with this week's news, then product categories | Per item, set by each baker | Polished look, orders and payments in one place (app store rating around 4.9) | Some customers dislike the extra step of entering details in an app; no dietary labels |
| Bread & Justice (cottage bakery with a newsletter) | Direct competitor, newsletter model | Read the Thursday email, preorder through its link, pick up Saturday | How to order and the weekly rhythm | Not on the how to page | The newsletter is "the hub": regulars get the menu each week | No clear cutoff stated on the how to page |
| Farm stands selling at markets (Twinbrook farm store, Burnt Ridge Nursery) | Another field: produce farms with market pickup | Order by midweek, pick up a ready bag at the stall | Products and pickup day | Per item; Twinbrook takes payment at pickup (cash, check or card) | "It's waiting for you" at the stall; pay when you collect | Vendor guides put no shows for pay at pickup at 5% to 30% |

Also seen: Hotplate, a preorder platform built around weekly "drops" with limited quantities and pickup times. Its claims are from its own marketing, so we only borrowed the idea of a fixed weekly rhythm and sold out labels.

* **What they all have:** prices per item, a weekly cutoff a few days before pickup, a pickup place and time window, some kind of confirmation, and a sold out or "limited" note.
* **What the best one does better:** Grace & Grain puts the weekly rhythm in plain words, shows prices on every card, and shows a total as you choose. Filigree gives very exact pickup directions.
* **Openings:**
  * Most use a separate form or app, so the menu and the order button live in different places. (Picked: menu, prices and order on one screen, no account, done in under a minute. This also answers "I hate sites where you can't find the prices".)
  * Few say clearly which Saturday your order is for if you order late in the week.
  * Few help with no shows, like a pickup reminder in your calendar.

## Every page and what it does

Status is **Now** (in the first version), **Later** or **Not needed**.

### Home: show this week's bake and get people to preorder

| Function | Status | Why |
|---|---|---|
| Name, one line promise and the "Preorder for Saturday" button at the top | Now | |
| Where and when: Riverside Farmers Market, Saturdays 8 to 1 | Now | |
| This week's bake: each item with a picture, one line, price and an "Add" button | Now | |
| Sold out label on an item | Now | The owner flips one word in a file |
| How preorders work in three steps, with the cutoff | Now | |
| Short "about the baker" section | Now | Trust basic |
| Your current preorder on this device, if you've made one | Now | Reassures regulars it's held |
| Live count of how many are left | Later | Needs a server that counts orders |
| Customer reviews | Not needed yet | We won't invent any; add real ones when people send them |
| Instagram feed | Later | Needs their account and a third party widget |

Links to: Preorder, Pickup & FAQ

### Preorder: choose what to hold and send the order

| Function | Status | Why |
|---|---|---|
| Shows which Saturday the order is for, and the cutoff | Now | Main path |
| Rolls to the next Saturday after the cutoff, and says so | Now | Avoids showing up to nothing held |
| Pick quantities for each item, with a limit per item | Now | Main path |
| Running total, "pay at the stall" | Now | Main path |
| Name, phone or email, and a note (e.g. "sliced please") | Now | Main path |
| Tick box: "Email me the menu each week" | Now | Simple start on the newsletter: it rides along in the order email |
| Send order: opens their email app with the order written out, plus Copy and the address shown as text | Now | No server, see Behind the scenes |
| Confirmation: order summary, reference code, pickup place and time, how to pay | Now | Main path, the "done" state |
| "Add pickup to my calendar" | Now | Cheap help against no shows |
| Choose a pickup time slot | Later | One market window is enough for now |
| Pay online now | Later | Needs a payment account; pay at pickup is fine |
| Order for a different date or several weeks | Later | When regulars ask for a standing order |
| Change or cancel an order online | Later | Reply to the email for now |

Links to: Home, Pickup & FAQ

### Pickup & FAQ: answer the questions people ask before they order

| Function | Status | Why |
|---|---|---|
| Market name, day, hours, where the stall is (sample), how to find it | Now | Trust basic, local |
| Cutoff, what happens if you're late, how long orders are held | Now | |
| Payment at pickup | Now | |
| How to change or cancel | Now | |
| Allergens and ingredients | Later | We don't know the recipes. FAQ says to ask at the stall until the owner adds the real list |
| Contact: email address as text | Now | Trust basic |
| Map of the market | Later | Needs the real address; can link to a map then |

Links to: Home, Preorder

### Pages from the full map that aren't in the first version

| Page | Status | Why |
|---|---|---|
| Separate About page | Not needed yet | A short section on Home is enough |
| Gallery of photos | Later | No photos yet; add when they have some |
| Holiday and special orders | Later | When they want to take big seasonal orders |
| Wholesale (cafes, shops) | Not needed | Not part of this idea |
| Gift cards | Not needed | Payments needed, not asked for |
| Customer accounts and order history | Not needed | Regulars don't need logins to reserve a loaf |
| Newsletter signup page and archive | Later | Needs a free email list service |

### Behind the scenes

| What | Status | How the first version handles it |
|---|---|---|
| Order reaches the owner | Now | The visitor's email app sends it to the owner's address, written out and ready to read |
| Customer confirmation | Now | Shown on screen and saved on their device; the owner replies to the email to confirm |
| Pickup reminder | Now | "Add to calendar" file on the confirmation screen |
| The owner's bake list for Saturday | Later | Owner counts from the emails at first; a form service or simple order sheet later |
| Weekly menu and sold out changes | Now | Owner edits one short list at the top of `js/main.js` |
| Newsletter list | Now (by hand) | The tick box puts "add me to the menu email" in the order email; owner keeps the list |
| Sending the newsletter | Later | Needs a free newsletter service account |
| Stock limits that close an item automatically | Later | Needs a server |

## The first version

1. **Home** (`index.html`): what's baking this week with prices, where and when, how preorders work, a little about the baker, and your saved preorder if you have one.
2. **Preorder** (`order.html`): which Saturday, pick items, running total, your details, send the order by email (or copy it), then a confirmation with pickup details and a calendar reminder.
3. **Pickup & FAQ** (`pickup.html`): market details, cutoff, payment at the stall, changes and cancellations, contact.

## Later

| What | Why it waits | Worth adding when |
|---|---|---|
| Orders delivered straight to an inbox or sheet (free form service) | Means signing up for a form service | Once emails feel messy, or more than about 15 orders a week |
| Pay online when ordering | Needs a payment account and fees | If no shows go above a few a week |
| Live "only 3 left" counts and auto sell out | Needs a server | When items sell out before Thursday most weeks |
| Weekly menu newsletter | Needs a free newsletter account | Once 30 or so people have ticked the box |
| Pickup time slots | One window is enough at a market stall | If the stall gets a queue for preorders |
| Allergen list per item | We need the real recipes | As soon as the owner can list them |
| Photos and gallery | No photos yet | When they've taken a few good ones |
| Holiday and big orders | Different process | Before the next holiday rush |

## Look and feel

Warm and homely, like a bakery stall in the morning: a deep crust brown as the main colour, a soft flour cream background, and a golden honey accent for buttons and highlights. Headlines in a classic serif that feels handmade and friendly, with plain easy to read body text. Simple drawn loaves and pastries stand in for photos until they have their own. The warm colours come from their answer; the rest from the subject.

## How it's built

A folder of plain HTML, CSS and JavaScript with nothing to install. Open `index.html` by double clicking it. The menu and prices live in one short list at the top of `js/main.js`.

## Sample content to replace

* The order email address `orders@riseandcrumb.example`
* The Thursday 8pm cutoff and the 12:30pm hold time
* The stall's spot in the market and the market's address
* The one line descriptions of each bake and the "about the baker" text
* The drawn pictures of each bake (swap for photos)
* The temporary wordmark (no logo yet)

## Next three steps

1. Replace the sample details above, then put it online for free with GitHub Pages, Netlify or Cloudflare Pages.
2. Print a small sign with the web address for the stall, and show the site to five regulars this Saturday. Watch them try to preorder on their phone.
3. If emails pile up, connect a free form service so orders land in one list.
