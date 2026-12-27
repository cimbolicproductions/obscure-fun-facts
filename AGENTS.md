# Obscure Fun Facts: how to add a day

Live page: https://cimbolicproductions.github.io/obscure-fun-facts/

The daily editor adds 1 new fact to each of the 4 tabs, every day. This file is the whole job.

## First time only

This proves your setup. It changes nothing on the site.

1. `node -v` must say 20 or higher. There is nothing to install after that.
2. Clone the repo. It is public, so reading it needs no key: `git clone https://github.com/cimbolicproductions/obscure-fun-facts.git`
3. Run these 4 commands. `npm run check` says the facts are good. `npm test` says 0 fail. `npm run live -- 2026-12-26` says LIVE. `git status` says nothing changed.
4. Publishing needs write access. Run `git push --dry-run origin main`. If it is refused, make a deploy key for this repo and ask the owner to add it with write access. Never put a key in the repo.
5. If your own rules need the owner's yes before you run a repo's commands, ask the owner yourself, once, for all of them: `npm run next`, `photos`, `fill`, `check`, `test` and `live`, plus `git pull`, `add`, `commit` and `push`, in this repo, every day.

If a command cannot run on your machine, stop. Tell the owner which one and what it said. Do not publish without the checks.

## The daily job

1. Start clean: `git status` shows nothing. Then `git pull --ff-only`.
2. Run `npm run next`. It finds the next date and starts `facts/YYYY-MM-DD.json` for you. **Always do the next missing date, and never skip one.** The repo starts 1 week ahead, so a late day never leaves the page without a fact.
3. Find 4 facts, 1 for each tab. See "What makes a good fact". Search `facts/` for the topic first, so you never repeat one.
4. **Open the source and read the part that proves the fact.** A search result, a summary or your own memory is not a source.
5. Write each fact in your own words. See "The file".
6. Find a photo for each one: `npm run photos -- "Wombat"`. Copy the `File:` name into `photo.file`.
7. Run `npm run fill -- YYYY-MM-DD`. It opens every source, looks for your `check` words, saves the photos and writes the credits.
8. **Open the 4 pictures in `photos/` and look at them.** Does each one show what `alt` says? Would a child understand why it is there?
9. Run `npm run check` and `npm test`. Fix everything they list. No install is needed, only Node 20 or newer.
10. Run `git status`. You should see 1 new file in `facts/` and 4 new files in `photos/`, and nothing else.
11. Commit to `main` as `Facts YYYY-MM-DD` and push.
12. Run `npm run live -- YYYY-MM-DD`. It waits for the site to publish, which usually takes 1 or 2 minutes, then says LIVE or NOT LIVE. **You are not done until it says LIVE.**
13. Open the live page and look at today's fact on all 4 tabs. The day you just wrote stays hidden until its date.

If the push is refused because someone else pushed first, run `git pull --rebase`, then `npm run check` and `npm test`, and push again.

If it says NOT LIVE, look at the **Publish** run on the Actions tab. If the run is red, the last good page is still up. Open the failed step, fix what it names, and push again.

If you missed some days, do them in order, 1 commit per day. If you cannot finish a day well, stop and tell the owner. A late fact is fine. A wrong one is not.

## What makes a good fact

The test: **would a smart adult say "wait, really?" and then tell someone at dinner?**

| Tab | What goes there | Not this |
|---|---|---|
| Animals | Something a real animal does or has | Records like "biggest" or "fastest" on their own |
| History | Something that happened, with a date and a place | Famous dates everyone learned in school |
| Inventions | How a thing came to be, or who made it by accident | A list of who invented what |
| Society | How people live, somewhere in the world: laws, customs, towns, money, language | Making fun of a country or a group of people |

- **Obscure.** Skip the ones everyone has heard: honey never spoils, octopuses have 3 hearts, bananas are berries, a day on Venus is longer than its year.
- **True.** Many popular facts are false. If good sources disagree, pick another fact, or say in `more` that people disagree.
- **Fine for a 6 year old to read with a parent.** No sex, gore, drugs, swearing or cruelty. War and slavery can come up. Say them plainly and with respect.
- **Kind.** Never laugh at a people, a faith or a body.
- **Mixed.** Do not use the same animal, country or century 2 days in a row in the same tab. Over a month, cover every continent.
- **Lasting.** Skip news, prices, politics, and records that will soon be broken.

## Sources

Best: museums, universities, science agencies, parks, zoos and aquariums, the BBC, Smithsonian Magazine, National Geographic, Audubon. Wikipedia is fine when the article gives a footnote for that line. Never use a list of fun facts, a social post, a video, a shop, or a page written by AI.

`check` is 2 to 5 short words or numbers that are **on the source page**, copied exactly. Pick the ones that prove the surprising part. For "Wombat poop comes out in the shape of a cube", use `cube`. If the page says "one button", write `one button` here, even though the fact says "1 button".

If `fill` says **NOT FOUND**, the page does not say what you think it says. Read it again. Do not just swap in words that happen to be there.
If `fill` says **COULD NOT OPEN**, the site blocks scripts. Open it in a browser and find each word yourself, or use a different source.

## The file

```json
{
  "date": "2027-01-02",
  "animals": {
    "topic": "Wombat poop",
    "fact": "Wombat poop comes out in the shape of a cube.",
    "more": "2 to 5 short sentences: how, why, when and where.",
    "source": { "name": "Smithsonian Magazine", "url": "https://..." },
    "check": ["cube", "intestine"],
    "photo": { "file": "File:Wombat Faeces.jpg", "alt": "A pile of wombat droppings shaped like cubes, found in Tasmania" }
  },
  "history": { }, "inventions": { }, "society": { }
}
```

- `topic`: 3 to 40 characters. For you, not shown on the page. Never reuse one.
- `fact`: 30 to 105 characters, 1 sentence. The surprise goes here. No teasing and no question.
- `more`: 120 to 420 characters. Say how or why it is true. Add 1 more good detail. Do not repeat `fact`.
- `photo.alt`: what the picture shows, for someone who cannot see it. If it shows something close to the fact and not the thing itself, say so.
- `photo.focus`: only when the edge trims something important. Example: `"50% 20%"` keeps the top.
- `fill` writes everything else under `photo`. Never type a credit by hand.

## How it sounds

- Plain words and short sentences. A 9 year old can read it out loud.
- Numerals, not number words: 3, not three. The checker lists the ones it catches.
- No long dashes, no exclamation points, no "Did you know", no "believe it or not".
- Feet, miles and pounds.
- Your own words. Never copy a sentence from the source.

## Photos

- Only Wikimedia Commons, only free licenses. `npm run photos` lists only those. `fill` refuses the rest.
- Give it a Wikipedia article name, `"Star-nosed mole"`, or a Commons category, `"Category:Condylura cristata"`. If it finds nothing, try a nearby article.
- Pick a real, clear picture of the actual thing. No maps, charts, logos, AI pictures, or pictures with a watermark. An old drawing or painting is great for History.
- At least 700 pixels wide. Close to square or a little wide looks best. Very long or very tall ones get trimmed.
- Wikimedia slows down people who ask too fast. If you see `429`, wait 1 minute and run the same command again. It keeps what it already saved.

## Do not

- Do not change `site/`, `scripts/`, `test/`, `.github/`, `package.json` or an old fact as part of the daily job. If the page looks broken, tell the owner.
- Do not delete or rename a day. People can save a link to it.
- Do not loosen a check to make a fact pass.
- Do not force push.
- Do not put names, emails, keys or anything private in this repo. It is public.

## Fixing a wrong fact

If a fact turns out to be wrong, fix it the same day. Edit that 1 file, run `npm run fill -- DATE`, `npm run check` and `npm test`, commit as `Fix DATE: Topic`, push, and tell the owner what was wrong.
