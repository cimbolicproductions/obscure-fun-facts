import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import { TABS } from '../site/engine.js';
import { build } from '../scripts/build.mjs';

test('the built site has every page, fact and photo it points to', () => {
  const dist = mkdtempSync(path(tmpdir(), 'facts-'));
  try {
    const { facts } = build(dist);
    const ids = JSON.parse(readFileSync(path(dist, 'index.json'), 'utf8'));
    assert.equal(facts, ids.length * 4);
    for (const id of ids) {
      const day = JSON.parse(readFileSync(path(dist, `facts/${id}.json`), 'utf8'));
      for (const { id: tab } of TABS) {
        assert.ok(existsSync(path(dist, 'photos', day[tab].photo.saved)), `${id} ${tab}`);
        assert.equal(day[tab].check, undefined);
      }
    }
    const html = readFileSync(path(dist, 'index.html'), 'utf8');
    for (const [, file] of html.matchAll(/(?:href|src)="(?!https?:|#)([^"]+)"/g)) assert.ok(existsSync(path(dist, file)), file);
    for (const { id } of TABS) assert.ok(html.includes(`data-tab="${id}"`));
    const css = readFileSync(path(dist, 'styles.css'), 'utf8');
    for (const [, file] of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(path(dist, file)), file);
    assert.equal(readdirSync(path(dist, 'photos')).length, facts);
  } finally { rmSync(dist, { recursive: true, force: true }); }
});
