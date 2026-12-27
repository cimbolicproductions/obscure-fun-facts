// Reads every fact and lists what is wrong. Run: npm run check
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join as path } from 'node:path';
import { FIRST_DAY, TABS, addDays, isDated, isRealDay, sortIds } from '../site/engine.js';

export const MOST = 700_000; // bytes in 1 photo
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const NUMBERS = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fifteen|twenty|thirty|forty|fifty|sixty|hundred)\b/i;
const SKIP = new Set('a an and are as at be been but by can could did do for from had has have he her his in into is it its more most of on one or our out over she so some than that the their them then there these they this to up was were what when which who will with would you your not only also after before once ever even just still first last long'.split(' '));
const words = (text) => new Set(text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((word) => word.length > 2 && !SKIP.has(word)).map((word) => word.replace(/(ies|es|s|ed|ing)$/, '')));
export function alike(one, two) {
  const [a, b] = [words(one), words(two)];
  const shared = [...a].filter((word) => b.has(word)).length;
  return shared / Math.max(1, Math.min(a.size, b.size));
}
const sentences = (text) => (text.match(/[.?!](?=\s|$|["'])/g) ?? []).length;

export function checkFact(fact, where, { photos, size } = {}) {
  const errors = [];
  const bad = (message) => errors.push(`${where}: ${message}`);
  if (!fact || typeof fact !== 'object') return [`${where}: is missing`];
  const text = (key, low, high) => {
    const value = fact[key];
    if (typeof value !== 'string' || !value.trim()) return bad(`"${key}" is missing`);
    if (value !== value.trim() || /\s{2,}/.test(value)) bad(`"${key}" has extra spaces`);
    if (value.length < low || value.length > high) bad(`"${key}" is ${value.length} characters. Use ${low} to ${high}`);
  };
  text('topic', 3, 40);
  text('fact', 30, 105);
  text('more', 120, 420);
  for (const key of ['fact', 'more']) {
    const value = typeof fact[key] === 'string' ? fact[key] : '';
    if (/[\u2013\u2014]|\s-\s|--/.test(value)) bad(`"${key}" has a long dash. Use a period or a comma`);
    if (/!/.test(value)) bad(`"${key}" has an exclamation point`);
    if (/did you know|fun fact|believe it or not|mind.?blowing/i.test(value)) bad(`"${key}" has filler. Say the fact`);
    const spelled = value.match(NUMBERS);
    if (spelled) bad(`"${key}" says "${spelled[0]}". Use a numeral`);
  }
  if (typeof fact.fact === 'string' && !/[.?]$/.test(fact.fact)) bad('"fact" needs a period at the end');
  if (typeof fact.more === 'string' && (sentences(fact.more) < 2 || sentences(fact.more) > 5)) bad('"more" needs 2 to 5 sentences');

  const { source, photo } = fact;
  if (!source?.name || !/^https:\/\/\S+$/.test(source?.url ?? '')) bad('"source" needs a name and an https url');
  if (!Array.isArray(fact.check) || fact.check.length < 2 || fact.check.length > 5 || fact.check.some((one) => typeof one !== 'string' || one.length < 2 || one.length > 40)) bad('"check" needs 2 to 5 short words or numbers that are on the source page');

  if (!/^File:\S.*\.(jpe?g|png|tiff?|webp)$/i.test(photo?.file ?? '')) bad('"photo.file" needs the Wikimedia Commons name, such as "File:Wombat.jpg"');
  if (typeof photo?.alt !== 'string' || photo.alt.length < 12 || photo.alt.length > 160) bad('"photo.alt" must say what the photo shows, in 12 to 160 characters');
  if (!photo?.saved || !photo?.by || !photo?.license || !photo?.page || !(photo?.w > 0) || !(photo?.h > 0)) bad('the photo is not filled in yet. Run: npm run fill -- <date>');
  else if (photos) {
    if (!photos.has(photo.saved)) bad(`photos/${photo.saved} is missing. Run: npm run fill -- <date>`);
    else if (size(photo.saved) > MOST) bad(`photos/${photo.saved} is too big. Pick another photo`);
  }
  return errors;
}

export function checkAll(files, disk) {
  const errors = [];
  const days = [];
  for (const [name, body] of files) {
    const id = name.replace(/\.json$/, '');
    if (!/^start-\d+$/.test(id) && !isRealDay(id)) { errors.push(`facts/${name}: the name must be a real date, such as 2027-01-02.json`); continue; }
    let day;
    try { day = JSON.parse(body); } catch (error) { errors.push(`facts/${name}: is not valid JSON. ${error.message}`); continue; }
    if (isDated(id) && day.date !== id) errors.push(`facts/${name}: "date" must be "${id}"`);
    for (const { id: tab } of TABS) errors.push(...checkFact(day[tab], `facts/${name} ${tab}`, disk));
    const extra = Object.keys(day).filter((key) => key !== 'date' && !TABS.some((tab) => tab.id === key));
    if (extra.length) errors.push(`facts/${name}: does not know "${extra.join('", "')}"`);
    days.push({ id, ...day });
  }
  const dated = days.map(({ id }) => id).filter(isDated).sort();
  if (!dated.length) errors.push('facts/: there are no days');
  dated.forEach((id, at) => { const wanted = addDays(FIRST_DAY, at); if (id !== wanted && (at === 0 || addDays(dated[at - 1], 1) !== id)) errors.push(`facts/: ${at ? addDays(dated[at - 1], 1) : wanted} is missing. Never skip a day`); });

  const order = sortIds(days.map(({ id }) => id)).reverse();
  const seen = [];
  const pictures = new Map();
  for (const id of order) for (const { id: tab } of TABS) {
    const one = days.find((day) => day.id === id)[tab];
    if (typeof one?.fact !== 'string' || !one.fact || !one.topic) continue; // not written yet
    const where = `facts/${id}.json ${tab}`;
    for (const old of seen) {
      if (old.topic.toLowerCase() === String(one.topic).toLowerCase()) errors.push(`${where}: the topic "${one.topic}" is already in ${old.where}`);
      else if (alike(one.fact, old.fact) >= 0.7) errors.push(`${where}: is too close to ${old.where}: "${old.fact}"`);
    }
    if (pictures.has(one.photo?.file)) errors.push(`${where}: uses the same photo as ${pictures.get(one.photo.file)}`);
    if (one.photo?.file?.length > 5) pictures.set(one.photo.file, where);
    seen.push({ where, topic: String(one.topic), fact: one.fact });
  }
  return { days, errors, last: dated.at(-1) };
}

export function readFacts() {
  const folder = path(ROOT, 'facts');
  const shots = path(ROOT, 'photos');
  const files = readdirSync(folder).filter((name) => name.endsWith('.json')).map((name) => [name, readFileSync(path(folder, name), 'utf8')]);
  const photos = new Set(existsSync(shots) ? readdirSync(shots) : []);
  return checkAll(files, { photos, size: (name) => statSync(path(shots, name)).size });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { days, errors, last } = readFacts();
  if (errors.length) { console.error(`${errors.join('\n')}\n\n${errors.length} to fix.`); process.exit(1); }
  console.log(`${days.length * TABS.length} facts are good, through ${last}. Next date: ${addDays(last, 1)}`);
}
