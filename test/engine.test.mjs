import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, curly, isRealDay, near, postmark, readHash, sortIds, toHash, visible, whenLabel } from '../site/engine.js';

const ids = ['start-2', '2026-12-26', 'start-10', '2027-01-01', 'start-1', '2026-12-31'];
test('newest day is first, then the first set in order', () => {
  assert.deepEqual(sortIds(ids), ['2027-01-01', '2026-12-31', '2026-12-26', 'start-1', 'start-2', 'start-10']);
});
test('a day stays hidden until it starts', () => {
  assert.deepEqual(visible(ids, '2026-12-30'), ['2026-12-26', 'start-1', 'start-2', 'start-10']);
  assert.equal(visible(ids, '2026-12-31')[0], '2026-12-31');
});
test('a missed day shows the last one, with its real label', () => {
  assert.equal(whenLabel(visible(ids, '2027-01-03')[0], '2027-01-03'), 'Jan 1');
});
test('labels', () => {
  assert.equal(whenLabel('2027-01-01', '2027-01-01'), 'Today');
  assert.equal(whenLabel('2026-12-31', '2027-01-01'), 'Yesterday');
  assert.equal(whenLabel('2026-12-26', '2027-01-05'), 'Dec 26, 2026');
  assert.equal(whenLabel('start-3', '2027-01-05'), 'First set');
  assert.deepEqual(postmark('2026-12-26'), ['DEC 26', '2026']);
});
test('dates cross months, years and clock changes', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-03-13', 2), '2027-03-15');
  assert.equal(isRealDay('2027-02-30'), false);
});
test('links', () => {
  assert.deepEqual(readHash('#/society/2026-12-26'), { tab: 'society', id: '2026-12-26' });
  assert.deepEqual(readHash('#/society'), { tab: 'society', id: null });
  assert.deepEqual(readHash('#/nope/<b>'), { tab: 'animals', id: null });
  assert.deepEqual(readHash(toHash('history', 'start-1')), { tab: 'history', id: 'start-1' });
});
test('only nearby facts load', () => {
  assert.deepEqual(near(0, 400), [0, 1, 2]);
  assert.deepEqual(near(200, 400), [198, 199, 200, 201, 202]);
  assert.deepEqual(near(399, 400), [397, 398, 399]);
});
test('quotes', () => assert.equal(curly(`Jón's "Epsicle" wasn't 'new'`), 'Jón’s “Epsicle” wasn’t ‘new’'));
