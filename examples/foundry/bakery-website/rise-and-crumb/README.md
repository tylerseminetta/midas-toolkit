# Rise & Crumb website

A small website for Rise & Crumb: this week's bake with prices, a preorder page, and pickup details for the Riverside Farmers Market.

## How to open it

Double click `index.html`. It opens in your web browser. Nothing to install, no account needed.

## What's in the folder

* `index.html`: the home page, with this week's bake and prices
* `order.html`: the preorder page
* `pickup.html`: where to find you, and answers to common questions
* `css/style.css`: colours and layout
* `js/main.js`: the menu, prices and how preorders work
* `images/`: the drawings of each bake and the temporary logo
* `PLAN.md`: the plan, including what was left for later and why

## How to change things

Open the files in any text editor (TextEdit on a Mac in plain text mode, Notepad on Windows, or a free editor like VS Code).

* **Menu and prices:** at the top of `js/main.js` there's a list called `MENU`. Change a `price` (4.5 means $4.50), the `name` or the `desc`. To add a new item, copy one block from `{` to `},` and change it.
* **Sold out for the week:** set `soldOut: true` on that item. It shows "Sold out this week" and can't be ordered. Set it back to `false` next week.
* **Your email, order cutoff and hold time:** in `SETTINGS`, just below the menu. `orderEmail` is where orders go. `cutoffDaysBefore: 2` with `cutoffHour: 20` means Thursday at 8pm. Also change the email address in the footer of each page and on `pickup.html` (search for `riseandcrumb.example`).
* **Words on the pages:** open the `.html` files and change the text between the tags.
* **Colours:** at the top of `css/style.css` there are three main colours: `--crust` (brown), `--flour` (cream) and `--honey` (gold).
* **Photos:** put your photos in `images/`, then change the `img` line for an item in `MENU` (for example `images/my-country-loaf.jpg`). Squarish or 4:3 photos look best. On the home page, replace the "Photo goes here" box with `<img src="images/your-photo.jpg" alt="what's in the photo">`.

## How preorders work right now

There's no server behind the site, so:

1. The visitor picks what they want, adds their name and phone or email, and taps "Review and send order".
2. The site writes out the order (with a reference like `RC-1212-K7P`) and opens their email app with it ready to send to you. If they don't have an email app, they can copy it and send it any way they like.
3. You get an email. Reply to confirm it's held. Keep a tally for Saturday's bake.
4. Their order is saved on their own phone or computer, so they see it on the home page until pickup day. You can't see that copy; you only see the email.

Later, a free form service (such as Formspree or Web3Forms, which need a free signup) can send orders straight to your inbox without the visitor's email app, or into a spreadsheet.

## Sample content to replace

These are guesses or placeholders, marked "sample" on the site:

* the order email `orders@riseandcrumb.example` (in `js/main.js` and each page's footer, and `pickup.html`)
* the Thursday 8pm cutoff and 12:30pm hold time (`js/main.js`)
* the stall's spot in the market and the market's address (`pickup.html`)
* the payment methods at the stall, "cash or card" (`order.html`, `pickup.html`)
* "we reply to confirm, usually the same day" and the per order limits (`pickup.html`, `max` in `js/main.js`)
* the one line descriptions of each bake (`js/main.js`)
* the "Hi, we're Rise & Crumb" text and the photo spot (`index.html`)
* the drawings of each bake (swap for real photos)
* the little loaf logo (temporary, until you have a real one)

When you've replaced a sample, delete the `<span class="sample">...</span>` next to it.

## Putting it online for free

Any of these will host this folder for free. Each needs a free account.

* **Netlify Drop:** go to app.netlify.com/drop and drag this folder onto the page.
* **Cloudflare Pages:** create a project and upload the folder.
* **GitHub Pages:** put the folder in a GitHub repository and turn on Pages in its settings.

You can add your own web address (like riseandcrumb.com) later; that usually costs around $10 to $20 a year.
