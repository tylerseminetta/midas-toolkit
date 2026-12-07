# What makes a short video work

People decide in about a second whether to keep watching. Most watch with the sound off. Everything here follows from those two facts.

## The hook (first 1 to 2 seconds)

The first scene has to make someone stop. Say the point or open a loop right away. Never open on a logo, a slow fade or "Hi, I'm..."

Hook angles that work. Write three, each from a different angle, and let the user pick:

* **Call out the viewer:** "If you run a small shop, watch this."
* **Bold claim:** "This replaced three apps on my phone."
* **The pain:** "Still paying for a gym you never go to?"
* **Curiosity gap:** "Nobody tells you this about cold brew."
* **Pattern break:** an unexpected first image, a big emoji, a number that sounds wrong.
* **Result first:** show the after, then rewind to how.
* **Direct order:** "Stop scrolling. You need to see this."
* **Question with a twist:** "What if your inbox sorted itself?"

Keep the hook under 10 words. It has to be readable in one glance at phone size.

## Structures

Pick one. Times are for a 15 to 30 second video.

**Problem, fix, proof, ask** (the workhorse for ads)
1. Hook that names the problem (0 to 2s)
2. Twist the knife: what it costs them (2 to 5s)
3. The fix: the product doing its thing (5 to 15s)
4. Proof: a number, a review, a before and after (15 to 22s)
5. Call to action (last 3s)

**Before and after**
1. Hook (0 to 2s), 2. the before, messy and relatable, 3. the switch, 4. the after, 5. call to action.

**List** ("3 reasons", "5 things")
1. Hook that promises the list, 2. each item one beat, about 2 to 3 seconds, best one last, 3. call to action.

**Demo or how to** (great with the user's own clips)
1. The finished result first, 2. the steps, fast, with numbered labels, 3. the result again, 4. call to action or "follow for more".

**Testimonial**
1. The strongest line of the review as the hook, 2. who said it, 3. the product, 4. call to action.

## Pacing

* Change something on screen every 1.5 to 3 seconds: a new scene, a zoom, a new caption. Nothing sits still.
* 15 to 30 seconds is the sweet spot for ads. Up to 60 seconds is fine for a demo or a story, as long as every scene earns its place.
* Each text scene needs time to be read: about 2.5 words a second, plus half a second. A six word title needs about 3 seconds. In a list, every item that pops in counts as a change on screen, so give each item about 0.8 seconds and the title about a second: a title and three items is around 3.5 to 4 seconds.
* Put the best visual in the first three seconds, not the last.
* For TikTok style videos, ending on something that leads back into the start makes people watch twice.

## Captions

* Captions are on by default. Most people watch muted, and captions alone have to tell the story.
* Show 2 to 4 words at a time, with the word being said highlighted. Never a full sentence block.
* Don't caption a line that's already on screen as a big title. Use `caption: false` on that scene.
* Write how people talk. Short words. Numbers as digits ("3x", "$0").
* Keep captions in the middle of the frame, not the bottom: the bottom third belongs to the platform's buttons and description. That's why exported frames look top heavy on their own; on the phone, the app's buttons fill that space.

## On screen text

* One idea per scene. If a title needs more than two lines at phone size, split it into two scenes.
* Put the one word that matters in `*stars*` so it pops in the accent color.
* Never more than 6 to 8 words a second on screen in total, even for fast edits.

## The call to action

* One action. "Shop now", "Try it free", "Link in bio", "Follow for part 2". Not three.
* Say why now if there is a real reason (a sale end date, a free trial). Never invent urgency.
* Hold the end card at least 2.5 seconds, with the button pulsing.

## Sound

* The built in beats are royalty free because they're generated, so they're safe for paid ads.
* Trending songs are fine for organic posts, added inside the app when posting. Paid ads can only use music the advertiser has rights to, or the platform's commercial music library.
* A voiceover helps for explainers. The free Mac voices sound synthetic; for a polished ad the user can record their own lines as `voice/01.wav` and so on.

## Formats

| Where it goes | Format | Length |
|---|---|---|
| TikTok, Instagram Reels, YouTube Shorts, Snapchat, Stories | `vertical` 1080x1920 | 9 to 60s, best 15 to 30s |
| Instagram and Facebook feed | `portrait` 1080x1350 or `square` | 15 to 30s |
| YouTube ads, websites, LinkedIn, X | `horizontal` 1920x1080 | 15 to 60s |

To make one video for several places, render it vertical first, then copy the page, change `format`, and render again. The layout adapts on its own.

## Honesty

Ads are where it is easiest to cross a line. Only use claims, prices, numbers, reviews and results the user gave you. If a scene needs one you don't have, put a clear placeholder like `[YOUR NUMBER]` in the storyboard and ask. Never write fake reviews or invent statistics, and only use logos, footage and music the user owns or has rights to.
