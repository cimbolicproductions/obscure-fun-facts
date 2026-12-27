# Obscure Fun Facts

4 new facts a day: 1 about animals, 1 from history, 1 about an invention and 1 about how people live. Swipe or press the arrow to go back through every one so far.

**Live:** https://cimbolicproductions.github.io/obscure-fun-facts/

Part of [Homeschool Tools](https://cimbolicproductions.github.io/homeschool-tools/).

## How it works

- Each day is 1 file in `facts/`, with its 4 pictures in `photos/`. `start-1` to `start-5` are the first set, so the page was not empty on day 1.
- The page is plain HTML, CSS and JavaScript in `site/`. No accounts, no tracking, no libraries.
- A day stays hidden until that date starts where the reader is, so facts can be written ahead.
- The page only loads the facts near the one on screen, so it stays fast as the list grows.
- A push to `main` checks every fact, builds the site and publishes it. Nothing runs on a timer. A bad fact stops the publish, and the last good page stays up.

| Command | What it does |
|---|---|
| `npm run next` | Starts the file for the next day |
| `npm run photos -- "Wombat"` | Lists free photos for a topic |
| `npm run fill -- 2027-01-02` | Checks that day's sources and saves its photos with credits |
| `npm run check` | Checks every fact |
| `npm test` | Tests the page logic, the checker and the build |
| `npm run live -- 2027-01-02` | Proves that day is on the live site |
| `npm run dev` | Shows the site at http://localhost:4180 |

Needs Node 20 or newer. There is nothing to install. `test/page.py` checks the page in a real browser and needs Python with Playwright.

The daily job is in [AGENTS.md](AGENTS.md). The look is in [DESIGN.md](DESIGN.md).

## Credits

Facts link to their source. Photos come from Wikimedia Commons, and each one shows its author and license. The fonts are Besley and Archivo, under the SIL Open Font License (`site/fonts/`).

The share picture trims 4 photos from the site: a horned lizard (aspidoscelis, CC0), Grace Coolidge and Rebecca (public domain), the first computer mouse ([Michael Hicks](https://commons.wikimedia.org/wiki/File:Douglas_Engelbart%27s_prototype_mouse,_angled_-_Computer_History_Museum.jpg), CC BY 2.0) and 2 guinea pigs ([Jernej Furman](https://commons.wikimedia.org/wiki/File:Pair_of_cute_guinea_pigs_(50716032721).jpg), CC BY 2.0).
