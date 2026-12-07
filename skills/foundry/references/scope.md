# Cutting it down to the first version

You have the full map of pages and functions. Now decide what goes in the first version. A good first version is small, but it's whole: a person can do the main thing from start to finish, and it feels trustworthy while they do it.

## Mark every item

Go through every page and every function and mark it:

* **Now.** In the first version.
* **Later.** Worth doing, but not yet. Say why, and what would make it worth adding (for example "once more than 20 people a week are ordering").
* **Not needed.** Came up in research, but doesn't fit this idea. Say why in a few words.

## What goes in Now

Something is Now if it's one of these:

1. **A step on the main path.** From landing to the win in step 4. Every step needs to work, even if simply.
2. **A trust basic.** The minimum that makes someone believe it's real and safe to use. This depends on what it is:
   * a business or service: who's behind it, how to reach them, what it costs, and where it works if it's local,
   * a product or startup: what it does, who it's for, what it costs, and how to get in touch,
   * a tool for a group or for one person: where the data is saved, who can see it, and how to start over.
3. **Something everyone in the research has** that visitors will look for and miss if it's gone. Not every one of these, only the ones a visitor would notice.
4. **The one thing that makes it stand out.** Pick a single opening from the research. Just one for now.
5. **A fix for a likely failure.** Anything that stops one of the "what would make it fail" reasons from step 4, if it's small.

## Questions that cut

Ask these about every item that isn't obviously on the main path:

* Could someone get the main job done without it? If yes, it's Later.
* Is it there for the owner's convenience rather than the visitor's? Usually Later. The owner can do it by hand at first.
* Does it need a server, logins, payments or messages sent automatically? See the next section.
* Is it a second kind of user? Marketplaces and two sided apps should start with one side only.
* Would you be embarrassed if it was missing on day one? If not, it's Later.

## Things that need a server

A first version built here is pages with no server of its own behind it. Handle the hard parts like this, and say in the plan which you chose. Some of these only work in a folder build, and build.md says what a live page in chat can't do.

| Needs | First version | Later |
|---|---|---|
| Orders, bookings, RSVPs or contact form | A form that checks the details and builds the message. In a folder build it opens the visitor's email app. On a live page in chat it shows the message with a Copy button. Either way, show the address as text too. See the note below | A real booking or ordering tool |
| Saving one person's data | Save in the browser on that device, and say on screen that it stays on that device | A real database with logins |
| Data shared by a group (a club, a team, a household) | Use shared storage if the tool you're in offers it. Otherwise save on one device, say so on screen, and offer a way to copy a summary into the group chat | A real database |
| Logins | Leave them out. One person, one device, or one shared space | Proper accounts |
| Payments | "Pay on the day", or a button that goes to a payment link the owner already has | Real checkout |
| Emails and reminders | Show what would be sent. In a folder build, an "add to calendar" file works too | An email service |
| Search and filters | Real search over the data on the page. This usually stays Now | Search over a bigger database |
| Weekly cutoffs and opening times | Work them out in the owner's time zone (JavaScript's `Intl` can do this) and show times in it | Server time |

**When the main path ends in a form.** If the whole point is to send something (an order, a booking, an RSVP), the email app route is the weak spot: some phone users have no email app set up, and the site can never confirm the message arrived. Say this plainly in the plan at step 7 and offer a choice: keep the email route, or have the owner sign up for a free form service that sends submissions straight to their inbox. Either way, build the form so it works with the email route now and switches to the form service the moment the owner pastes in their form address. Only offer the form service in a folder build, since a live page in chat can't send data out.

## How big is right

Rough limits for a first version. Go over only with a reason.

**Websites:** three to five pages, or one long page with three to six sections.

* Local service or shop: home, services and prices, area or location, book or contact, about.
* Portfolio: home, work, one project page layout, about and contact.
* Product or startup landing page: one page with the promise, how it works, proof, pricing and signup.
* Event: one page with what, when, where, who's speaking or playing, tickets or RSVP.
* Small online shop: home, product list, one product page layout, a simple order or payment link, about and contact. Real checkout is Later.

**Apps:** one main loop over three to five screens.

* Tracker or log: add an entry, see the list, see progress, settings.
* Booking or scheduling: pick a time, fill in details, see the confirmation, owner view of bookings.
* Group or household tool: set up the group, the shared list or schedule, see who's doing what, settings.
* Calculator or tool: inputs and live result on one screen, plus a saved results list if it helps.
* Dashboard: one screen with the few numbers that matter and one main chart, plus a way to add data.

For an app, a "try it with sample data" button is often worth a Now spot. It lets people see the app working before they type anything in, and it's what the best apps do instead of a sign up wall.

## Before you move on

Check that walking the main path touches only Now items. If any step lands on a Later item, either move that item to Now or change the path.
