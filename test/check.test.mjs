import test from 'node:test';
import assert from 'node:assert/strict';
import { TABS } from '../site/engine.js';
import { checkAll, checkFact, readFacts } from '../scripts/check.mjs';
import { missingWords } from '../scripts/fill.mjs';
import { FREE } from '../scripts/commons.mjs';

const good = (n = 1) => ({
  topic: `Topic ${n}`,
  fact: ['A wombat makes droppings shaped like a cube.', 'Oxford opened before the Aztecs built a capital.', 'Bubble Wrap began as wallpaper for bathrooms.', 'Samoa skipped a whole Friday in December.', 'Swifts can stay airborne for most of a year.'][n % 5],
  more: `This is a long enough story about number ${n}. It says how the thing works and why. It adds 1 more good detail so there is something to talk about at dinner.`,
  source: { name: 'A museum', url: 'https://example.org/page' },
  check: ['cube', '1909'],
  photo: { file: `File:Photo ${n}.jpg`, alt: 'A clear picture of the thing', saved: `p${n}.jpg`, w: 960, h: 640, by: 'Someone', license: 'CC0', page: 'https://commons.wikimedia.org/x' },
});
const day = (date, from) => JSON.stringify({ ...(date ? { date } : {}), ...Object.fromEntries(TABS.map(({ id }, at) => [id, { ...good(from + at), topic: `T${from + at}` }])) });
const only = (change) => { const fact = good(); change(fact); return checkFact(fact, 'x').join('\n'); };

test('a good fact passes', () => assert.deepEqual(checkFact(good(), 'x'), []));
test('the checker names each mistake', () => {
  assert.match(only((f) => { f.fact = 'Too short.'; }), /10 characters/);
  assert.match(only((f) => { f.fact = 'A wombat makes droppings shaped like a cube'; }), /period/);
  assert.match(only((f) => { f.fact = 'A wombat makes droppings \u2014 shaped like cubes.'; }), /long dash/);
  assert.match(only((f) => { f.fact = 'A wombat has twelve droppings shaped like cubes.'; }), /numeral/);
  assert.match(only((f) => { f.fact = 'Did you know a wombat makes cube droppings?'; }), /filler/);
  assert.match(only((f) => { f.more += ' Wow!'; }), /exclamation/);
  assert.match(only((f) => { f.source.url = 'http://example.org'; }), /https/);
  assert.match(only((f) => { f.check = ['cube']; }), /"check"/);
  assert.match(only((f) => { f.photo.file = 'wombat.jpg'; }), /Wikimedia/);
  assert.match(only((f) => { f.photo.alt = ''; }), /photo\.alt/);
  assert.match(only((f) => { delete f.photo.saved; }), /not filled in/);
});
test('a missing or huge photo is caught', () => {
  assert.match(checkFact(good(), 'x', { photos: new Set() }).join(), /is missing/);
  assert.match(checkFact(good(), 'x', { photos: new Set(['p1.jpg']), size: () => 900_000 }).join(), /too big/);
});
test('a skipped day, a wrong date and a missing tab are caught', () => {
  assert.match(checkAll([['2026-12-26.json', day('2026-12-26', 0)], ['2026-12-28.json', day('2026-12-28', 5)]]).errors.join('\n'), /2026-12-27 is missing/);
  assert.match(checkAll([['2026-12-26.json', day('2026-12-27', 0)]]).errors.join('\n'), /"date" must be/);
  assert.match(checkAll([['2026-12-26.json', '{"date":"2026-12-26"}']]).errors.join('\n'), /society: is missing/);
  assert.match(checkAll([['2026-12-26.json', '{oops']]).errors.join('\n'), /not valid JSON/);
  assert.match(checkAll([['2026-02-30.json', '{}']]).errors.join('\n'), /real date/);
});
test('a repeated fact, topic or photo is caught', () => {
  const again = checkAll([['2026-12-26.json', day('2026-12-26', 0)], ['2026-12-27.json', day('2026-12-27', 0)]]).errors.join('\n');
  assert.match(again, /topic "T0" is already in/);
  assert.match(again, /same photo/);
  const reworded = checkAll([['2026-12-26.json', day('2026-12-26', 0)], ['2026-12-27.json', day('2026-12-27', 5)]]).errors.join('\n');
  assert.match(reworded, /too close/);
});
test('the words must be on the source page', () => {
  assert.deepEqual(missingWords('The wombat\u2019s  Cube\nshaped scat', ["wombat's cube", 'octagon']), ['octagon']);
});
test('only free licenses count', () => {
  for (const one of ['CC BY-SA 4.0', 'CC BY 2.0', 'CC0', 'Public domain']) assert.ok(FREE.test(one), one);
  for (const one of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'CC BY-NC-SA 3.0', 'Fair use', 'All rights reserved', '']) assert.ok(!FREE.test(one), one || 'empty');
});
test('every fact in the repo is good', () => assert.deepEqual(readFacts().errors, []));
