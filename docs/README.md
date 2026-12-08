# Docs

Guides and templates live here.

* `page-format.md` is how every skill page is laid out, from the big picture down to the files. Read it before you write or change a page.
* `skill template/` is where every new skill starts: the SKILL.md and a README.md already in the standard layout.
* `hero template/` makes the picture at the top of every page. Copy `hero.html` into the skill's examples folder, fill it in, and run `.github/scripts/make_hero.sh` on it. `.github/scripts/crop_shot.sh` crops screenshots for the gallery further down.
* `agent template/` is where every new agent starts. An agent goes inside its skill's folder as `agent.md`.
