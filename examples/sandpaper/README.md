# Sandpaper examples

Real output of [Sandpaper](../../skills/sandpaper/README.md). The businesses in them are made up. The videos here are shrunk to 1280x720 to keep the repo light; Sandpaper renders them at 1920x1080 and 60 fps.

## Five test requests

Each picture below is a real run: a fresh AI with the skill installed, given the request word for word, with nobody to answer its questions. The bakery and habit app requests were run a second time after their first runs showed faults, and the neuron request four times as Tyler's direction for the look changed. The skill and its checks were fixed each time, and these are the latest runs.

**Neurons firing, as real things in space.** "Make me an short looped animation of neurons firing in a brain for a neurology website"

The first run drew a flat outline of a brain with glowing lines. The skill now builds any subject that is a thing as a real object in 3D space, in the material that suits it. This run (the fourth) made nerve cells of soft, see-through tissue in a dense tangle of fibres, one sharp near the lens and others soft behind it. It chose a calcium green for the firing, the colour neurons flash under a microscope, and each signal is the fibre's own light, not a glow laid over it. On an upright phone it stands the chain on end. It's a seamless 12 second loop.

| Laptop | Phone |
|---|---|
| ![Translucent nerve cells firing green in a tangle of fibres](gallery/test-neurons-laptop.jpg) | ![The same cells standing upright on a phone](gallery/test-neurons-phone.jpg) |

**A logo reveal in two shapes.** "Make a 6 second logo reveal for my design studio, Northlight. Dark and cinematic. I need it as a horizontal 16:9 video for YouTube and a vertical 9:16 one for Reels. MP4s please."

It built the N from three shafts of north light falling into a dark room, then rendered both MP4s at 60 fps, exactly 6 seconds each, with the logo held still for the last 2.5 seconds.

| The opening (1 s) | The end, 16:9 | The end, 9:16 |
|---|---|---|
| ![Shafts of light falling](gallery/test-logo-open.jpg) | ![The Northlight logo, wide](gallery/test-logo-wide.jpg) | ![The Northlight logo, tall](gallery/test-logo-tall.jpg) |

**A sneaker launch hero from a cutout.** "Here's a cutout of our new running shoe, the Volt Runner (transparent PNG). Build the hero section for the launch page: the shoe should float in front of giant type, like those premium sneaker drops. It should react to the mouse on desktop and to tilting the phone on mobile."

It used the supplied picture as it was, with the name behind the shoe, a soft shadow under it and a glass panel in front. Each layer moves by its own amount with the mouse or the phone.

| Laptop | Phone |
|---|---|
| ![The sneaker hero on a laptop](gallery/test-sneaker-laptop.jpg) | ![The sneaker hero on a phone](gallery/test-sneaker-phone.jpg) |

**A bakery scroll story with no photos.** "I run a small bakery called Maison Crumb. I want a one page scroll story for our website about how we make our croissants, in four steps, that feels 3D and premium like those fancy AI motion sites. It has to work well on phones. I don't have any photos yet."

It didn't try to draw a croissant. The story is the dough itself: a block, then butter sealed in, then nine sheets fanning apart as you scroll, then browning. It also wrote the prompts for four photos, with the page's colours and a slot waiting for each one.

| Laptop, step 3 | Phone, step 3 |
|---|---|
| ![The layers step on a laptop](gallery/test-bakery-laptop.jpg) | ![The layers step on a phone](gallery/test-bakery-phone.jpg) |

**Glass cards for a habit app.** "I'm building a habit tracker web app called Ember. Design the first onboarding screen: three cards for the three habits people can pick from (sleep, move, read), and I want the cards to feel like real glass objects that tilt when you move the phone or hover with the mouse. Mobile first."

Each habit's symbol stands just behind its card, sharp where it sticks out and frosted where the glass covers it. The cards tilt up to 10 degrees with the mouse or the phone and settle flat when nothing moves.

| Phone | Laptop |
|---|---|
| ![The glass habit cards on a phone](gallery/test-habit-phone.jpg) | ![The glass habit cards on a laptop](gallery/test-habit-laptop.jpg) |

## The four demos that ship in the skill

Each one is a finished piece in the skill's `recipes/` folder, so your AI can start from it instead of a blank page.

**Nerve cells firing.** A 12 second loop with no words: nerve cells of soft, see-through tissue in dark space, seen through one lens. Light gathers in the near cell until it flares, then runs down its fibre to the next cell as the fibre's own glow, with nothing laid over it. Far cells and specks of light open into soft discs. On an upright screen the chain stands on end, and phones get a lighter version of the same lens blur. A Save button lets the page save a picture or an MP4 of itself.

* `neurons.mp4`: the loop.
* `gallery/neurons.jpg` and `gallery/neurons-phone.jpg`: one frame, wide and on a phone.

**A glass pretzel.** A 12 second loop with no words, where the last frame meets the first. The pretzel is real glass in three.js, bending a dark bar and a mustard disc behind it. It leans in a slow circle so it never turns edge on.

* `glass-pretzel.mp4`: the loop.
* `gallery/glass-pretzel.jpg`: one frame of it.

**A lake cabin ad.** An 11 second 16:9 clip. A winter lake splits into slats that turn to show the same lake in summer, yellow bars rise and carry it to the end card, and the end card holds still for the last 2.4 seconds. The captions and the offer sit on glass panes.

* `lake-cabins.mp4`: the clip.
* `gallery/lake-turn.jpg` and `gallery/lake-end.jpg`: the turn and the end card.

**A bike repair shop hero.** A live website hero: "Bring your [wheel] in Monday. Ride it home Friday." The wheel rolls in from the right behind the words and brakes into the gap, while a chainring far behind the type turns with it.

* `gallery/bike-laptop.png` and `gallery/bike-phone.png`: the landed hero on a laptop and on a phone.

## For the skill page

* `hero.html` and `hero.png`: the picture at the top of the skill page, made from a frame of the glass pretzel at a squarer size (`gallery/hero-wide.jpg`) and the bike shop hero on a phone.
* `gallery/`: stills from the demos and the test runs.
