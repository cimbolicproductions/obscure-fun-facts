// Checks every fact, then puts the finished site in dist/. A bad fact stops the build, so the last good site stays up.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join as path } from 'node:path';
import { TABS, sortIds } from '../site/engine.js';
import { ROOT, readFacts } from './check.mjs';

export function build(dist = path(ROOT, 'dist')) {
  const { days, errors, last } = readFacts();
  if (errors.length) throw new Error(`${errors.join('\n')}\n\n${errors.length} to fix. Nothing was published.`);
  rmSync(dist, { recursive: true, force: true });
  cpSync(path(ROOT, 'site'), dist, { recursive: true });
  mkdirSync(path(dist, 'facts'));
  mkdirSync(path(dist, 'photos'));
  for (const day of days) {
    const page = {};
    for (const { id: tab } of TABS) {
      const { check, ...fact } = day[tab];
      page[tab] = fact;
      cpSync(path(ROOT, 'photos', fact.photo.saved), path(dist, 'photos', fact.photo.saved));
    }
    writeFileSync(path(dist, `facts/${day.id}.json`), JSON.stringify(page));
  }
  writeFileSync(path(dist, 'index.json'), JSON.stringify(sortIds(days.map(({ id }) => id))));
  return { facts: days.length * TABS.length, last };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { const { facts, last } = build(); console.log(`Built ${facts} facts, through ${last}.`); } catch (error) { console.error(error.message); process.exit(1); }
}
