// Starts the next day: writes an empty file with the right date. Run: npm run next
import { writeFileSync } from 'node:fs';
import { join as path } from 'node:path';
import { TABS, addDays } from '../site/engine.js';
import { ROOT, readFacts } from './check.mjs';

const { last } = readFacts();
const date = addDays(last, 1);
const empty = { topic: '', fact: '', more: '', source: { name: '', url: '' }, check: ['', ''], photo: { file: 'File:', alt: '' } };
writeFileSync(path(ROOT, 'facts', `${date}.json`), `${JSON.stringify({ date, ...Object.fromEntries(TABS.map(({ id }) => [id, empty])) }, null, 2)}\n`, { flag: 'wx' });
console.log(`Started facts/${date}.json`);
