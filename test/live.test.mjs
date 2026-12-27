import test from 'node:test';
import assert from 'node:assert/strict';
import { TABS } from '../site/engine.js';
import { notLive } from '../scripts/live.mjs';

const id = '2030-01-01';
const day = Object.fromEntries(TABS.map(({ id: tab }) => [tab, { fact: `About ${tab}`, check: ['word'], photo: { saved: `${tab}.jpg` } }]));
const photo = (name) => Buffer.from(name);
const site = (change = {}) => {
  const files = { 'index.json': JSON.stringify([id]), [`facts/${id}.json`]: JSON.stringify(Object.fromEntries(Object.entries(day).map(([tab, { check, ...fact }]) => [tab, fact]))), ...Object.fromEntries(TABS.map(({ id: tab }) => [`photos/${tab}.jpg`, `${tab}.jpg`])), ...change };
  return async (url) => { const body = files[new URL(url).pathname.slice(1)]; return body == null ? new Response('', { status: 404 }) : new Response(body); };
};
const look = (change) => notLive(id, day, { site: 'https://example.test/', ask: site(change), photo });

test('a day that matches is live', async () => assert.deepEqual(await look(), []));
test('a day that did not arrive is not live', async () => assert.ok((await look({ 'index.json': '[]', [`facts/${id}.json`]: null })).length >= 2));
test('an old fact or a wrong photo is not live', async () => {
  assert.match((await look({ [`facts/${id}.json`]: JSON.stringify({ ...day, animals: { fact: 'Old' } }) })).join(), /Animals: the live fact/);
  assert.match((await look({ 'photos/society.jpg': 'other' })).join(), /Society: the live photo/);
});
