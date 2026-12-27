# Design: a stamp album

Each fact is a postage stamp on a page of solid color. Stamps already do what this site does: 1 small picture, 1 idea, and a date stamped on it. An album is something you add to and page through.

## Color

The tab you open floods the page. The color is the category, so it is never used for anything else.

| Tab | Page | Text on it |
|---|---|---|
| Animals | `#0b6b58` green | white |
| History | `#b0301b` brick red | white |
| Inventions | `#2440a8` blue | white |
| Society | `#f5b82e` yellow | `#1d1503` |

The strip behind the tabs is `#fdfefd`. All text is at least 4.5:1 against its page.

## Type

- **Besley**: the name, the fact and the story. A sturdy old print face, like the lettering on stamps.
- **Archivo**: tabs, buttons, the postmark and credits.
- The fact is 24px on a phone and up to 44px on a computer. Nothing is under 15px, except inside the postmark, which repeats the date in the bar.

## Parts

- **Tabs** are index tabs. The open one is taller and joins the page below it.
- **Stamp**: white paper with holes punched along the edge, drawn in CSS. It keeps the photo's own shape between 0.78 and 1.6.
- **Postmark**: sits on the stamp's bottom right corner, tilted 11 degrees, in the page color.
- **Long facts** on a small phone scroll down inside the page. The last line fades to show there is more.
- **Name row**: the site name, then a plain "More tools" link to the Homeschool Tools hub. It stays on 1 line at every size.
- **Bar**: 2 round arrows. Right goes to the next older fact. Left goes back to the newest. Between them, a line of holes with a small stamp that slides, to jump anywhere.

## Motion

- Pages move with the finger. That is the browser's own scrolling, so it never lags.
- The postmark lands when a tab opens: 240ms, once. It does not play while turning pages.
- Buttons press in to 95 percent. The arrow keys jump with no slide.
- With reduced motion on, nothing moves.

## Do not add

Cards in a grid, small capital labels over headings, emoji, drop shadows, gradients, streaks, points, sign ups, a random button, sound, or a separate library page. The past facts are already here. You swipe to them.
