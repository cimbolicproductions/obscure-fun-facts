// Proves 1 day is on the live site: the same 4 facts, and the same 4 photos byte for byte.
// Run after pushing: npm run live -- 2027-01-02. It waits up to 5 minutes for the Publish run.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join as path } from 'node:path';
import { TABS } from '../site/engine.js';
import { ROOT } from './check.mjs';

export const SITE = 'https://cimbolicproductions.github.io/obscure-fun-facts/';

/** What is still missing or different on the site for this day. An empty list means it is live. */
export async function notLive(id, day, { site = SITE, ask = fetch, photo = (name) => readFileSync(path(ROOT, 'photos', name)) } = {}) {
  const open = async (file) => { const answer = await ask(`${site}${file}?now=${Date.now()}`, { cache: 'no-store' }); if (!answer.ok) throw new Error(`${file} answered ${answer.status}`); return answer; };
  const wrong = [];
  try { if (!(await (await open('index.json')).json()).includes(id)) wrong.push(`${id} is not in the list of days`); } catch (error) { wrong.push(error.message); }
  let page = {};
  try { page = await (await open(`facts/${id}.json`)).json(); } catch (error) { wrong.push(error.message); }
  await Promise.all(TABS.map(async ({ id: tab, name }) => {
    const { check, ...mine } = day[tab];
    if (JSON.stringify(page[tab]) !== JSON.stringify(mine)) wrong.push(`${name}: the live fact is not the one in your file`);
    try { if (!Buffer.from(await (await open(`photos/${mine.photo.saved}`)).arrayBuffer()).equals(photo(mine.photo.saved))) wrong.push(`${name}: the live photo is not the one in photos/`); } catch (error) { wrong.push(`${name}: ${error.message}`); }
  }));
  return wrong;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const id = process.argv[2];
  let day;
  try { day = JSON.parse(readFileSync(path(ROOT, 'facts', `${id}.json`), 'utf8')); } catch { console.error('Name a day that is in facts/. Example: npm run live -- 2027-01-02'); process.exit(1); }
  const end = Date.now() + 5 * 60_000;
  let wrong = await notLive(id, day);
  while (wrong.length && Date.now() < end) { console.log(`Not yet: ${wrong[0]}. Looking again in 15 seconds.`); await new Promise((next) => setTimeout(next, 15_000)); wrong = await notLive(id, day); }
  if (wrong.length) { console.error(`NOT LIVE: ${id}\n  ${wrong.join('\n  ')}\nOpen the Publish run on the Actions tab and read the step that failed.`); process.exit(1); }
  console.log(`LIVE: ${id}, 4 facts and 4 photos. ${SITE}`);
}
