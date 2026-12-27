// The parts of the page that are only logic. The tests and the checker use this file too.
export const TABS = [
  { id: 'animals', name: 'Animals' },
  { id: 'history', name: 'History' },
  { id: 'inventions', name: 'Inventions' },
  { id: 'society', name: 'Society' },
];
export const FIRST_DAY = '2026-12-26';
const DATED = /^\d{4}-\d{2}-\d{2}$/;
const pad = (number) => String(number).padStart(2, '0');

export const isDated = (id) => DATED.test(id);
export const dayOf = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const toDate = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (day, count) => { const date = toDate(day); date.setDate(date.getDate() + count); return dayOf(date); };
export const isRealDay = (day) => DATED.test(day) && dayOf(toDate(day)) === day;

// Newest day first, then the first set in its own order.
export function sortIds(ids) {
  const days = ids.filter(isDated).sort().reverse();
  const starters = ids.filter((id) => !isDated(id)).sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]));
  return [...days, ...starters];
}
// Facts are written ahead. A day stays hidden until it starts where the reader is.
export const visible = (ids, today) => sortIds(ids).filter((id) => !isDated(id) || id <= today);

export function readHash(hash) {
  const [, tab, id] = hash.match(/^#\/([a-z]+)(?:\/([a-z0-9-]+))?/) ?? [];
  return { tab: TABS.some((one) => one.id === tab) ? tab : TABS[0].id, id: id ?? null };
}
export const toHash = (tab, id) => `#/${tab}${id ? `/${id}` : ''}`;

const say = (day, options) => new Intl.DateTimeFormat('en-US', options).format(toDate(day));
export function whenLabel(id, today) {
  if (!isDated(id)) return 'First set';
  if (id === today) return 'Today';
  if (id === addDays(today, -1)) return 'Yesterday';
  return say(id, id.slice(0, 4) === today.slice(0, 4) ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
}
export const longDate = (id) => (isDated(id) ? say(id, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'First set');
export const postmark = (id) => (isDated(id) ? [say(id, { month: 'short', day: 'numeric' }).toUpperCase(), id.slice(0, 4)] : ['FIRST', 'SET']);

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const near = (index, count, reach = 2) => {
  const out = [];
  for (let at = Math.max(0, index - reach); at <= Math.min(count - 1, index + reach); at += 1) out.push(at);
  return out;
};
// Straight quotes are easier to write. Curly ones are nicer to read.
export const curly = (text) => text
  .replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d')
  .replace(/(^|[\s(\u201c])'/g, '$1\u2018').replace(/'/g, '\u2019');
