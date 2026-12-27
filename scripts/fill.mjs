// For 1 day: opens each source and looks for the "check" words, then saves each photo with its credit.
// Run: npm run fill -- 2027-01-02
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join as path } from 'node:path';
import { TABS } from '../site/engine.js';
import { MOST, ROOT } from './check.mjs';
import { FREE, get, photoInfo, plain } from './commons.mjs';

const flat = (text) => text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ');
export const missingWords = (page, check) => check.filter((word) => !flat(page).includes(flat(word)));

async function lookAtSource({ source, check }) {
  let page;
  try { page = plain(await get(source.url, { kind: 'text', tries: 3 })); } catch (error) { return { blocked: error.message }; }
  if (page.length < 600) return { blocked: 'the page came back almost empty' };
  return { missing: missingWords(page, check) };
}

async function savePhoto(id, tab, photo) {
  const info = await photoInfo(photo.file);
  if (!FREE.test(info.license)) throw new Error(`"${info.license}" is not a free license. Pick another photo`);
  if (info.width < 700) throw new Error(`the photo is only ${info.width} pixels wide. Pick a bigger one`);
  const bytes = await get(info.thumb, { kind: 'bytes' });
  if (bytes.length > MOST) throw new Error(`the photo is ${Math.round(bytes.length / 1000)} KB, and the most is ${MOST / 1000}. Pick another one, at least 960 pixels wide`);
  const saved = `${id}-${tab}.${bytes[0] === 0x89 ? 'png' : 'jpg'}`;
  for (const old of readdirSync(path(ROOT, 'photos'))) if (old.startsWith(`${id}-${tab}.`) && old !== saved) unlinkSync(path(ROOT, 'photos', old));
  writeFileSync(path(ROOT, 'photos', saved), bytes);
  const { by, license, licenseUrl, page, w, h } = info;
  return { file: photo.file, alt: photo.alt, ...(photo.focus ? { focus: photo.focus } : {}), saved, w, h, by, license, ...(licenseUrl ? { licenseUrl } : {}), page };
}

export async function fill(id, { again = false } = {}) {
  const file = path(ROOT, 'facts', `${id}.json`);
  const day = JSON.parse(readFileSync(file, 'utf8'));
  const notes = [];
  let stop = 0;
  for (const { id: tab, name } of TABS) {
    const fact = day[tab];
    if (!fact) { notes.push(`${name}: missing`); stop += 1; continue; }
    const { missing, blocked } = await lookAtSource(fact);
    if (blocked) notes.push(`${name} source: COULD NOT OPEN (${blocked}). Open ${fact.source.url} in a browser and find: ${fact.check.join(', ')}`);
    else if (missing.length) { notes.push(`${name} source: NOT FOUND on the page: ${missing.join(', ')}. Read the page again. Fix the fact, the words or the link`); stop += 1; } else notes.push(`${name} source: good`);
    const done = fact.photo.saved && existsSync(path(ROOT, 'photos', fact.photo.saved)) && fact.photo.saved.startsWith(`${id}-${tab}.`) && fact.photo.page?.includes(encodeURIComponent(fact.photo.file.slice(5).replace(/ /g, '_')).slice(0, 12));
    if (done && !again) { notes.push(`${name} photo: already saved`); continue; }
    try { fact.photo = await savePhoto(id, tab, fact.photo); notes.push(`${name} photo: saved photos/${fact.photo.saved} (${fact.photo.by}, ${fact.photo.license}). Look at it`); } catch (error) { notes.push(`${name} photo: ${error.message}`); stop += 1; }
  }
  writeFileSync(file, `${JSON.stringify(day, null, 2)}\n`);
  return { notes, stop };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const ids = process.argv.slice(2).filter((one) => !one.startsWith('--'));
  if (!ids.length) { console.error('Name the day. Example: npm run fill -- 2027-01-02'); process.exit(1); }
  let failed = 0;
  for (const id of ids) {
    const { notes, stop } = await fill(id, { again: process.argv.includes('--again') });
    console.log(`${id}\n  ${notes.join('\n  ')}`);
    failed += stop;
  }
  if (failed) { console.error(`\n${failed} to fix.`); process.exit(1); }
}
