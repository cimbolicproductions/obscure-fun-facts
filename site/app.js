import { TABS, clamp, curly, dayOf, longDate, near, postmark, readHash, toHash, visible, whenLabel } from './engine.js';

const $ = (id) => document.getElementById(id);
const [strip, bar, jump, newer, older] = ['facts', 'bar', 'jump', 'newer', 'older'].map($);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const days = new Map(); // day id -> the 4 facts, once loaded
const spots = new Map(); // tab -> the fact it was left on
let ids = [];
let today = dayOf();
let tab = TABS[0].id;
let at = 0;
let goal = null; // where an arrow press is heading, so quick presses add up

const el = (name, attributes = {}, ...children) => {
  const node = document.createElement(name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
const svg = (name, attributes = {}, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
const load = async (file, options) => {
  const reply = await fetch(file, options);
  if (!reply.ok) throw new Error(`${file}: ${reply.status}`);
  return reply.json();
};
const getDay = (id) => {
  if (!days.has(id)) days.set(id, load(`facts/${id}.json`).catch((error) => { days.delete(id); throw error; }));
  return days.get(id);
};

function drawMark(id) {
  const [first, second] = postmark(id);
  return svg('svg', { class: 'mark', viewBox: '0 0 128 128', 'aria-hidden': 'true' },
    svg('circle', { cx: 64, cy: 64, r: 63 }),
    svg('circle', { class: 'ring', cx: 64, cy: 64, r: 59 }),
    svg('circle', { class: 'ring', cx: 64, cy: 64, r: 39 }),
    svg('path', { id: `arc-${id}`, d: 'M20 64a44 44 0 1 1 88 0', fill: 'none' }),
    svg('path', { id: `low-${id}`, d: 'M12.500 64a51.500 51.500 0 0 0 103 0', fill: 'none' }),
    svg('text', { class: 'round' }, svg('textPath', { href: `#arc-${id}`, startOffset: '50%' }, 'OBSCURE')),
    svg('text', { class: 'round' }, svg('textPath', { href: `#low-${id}`, startOffset: '50%' }, 'FUN FACTS')),
    svg('text', { class: 'day', x: 64, y: 66 }, first),
    svg('text', { class: 'year', x: 64, y: 82 }, second));
}

function drawFact(id, { fact, more, source, photo }) {
  const shape = clamp(photo.w / photo.h, 0.78, 1.6);
  const image = el('img', { src: `photos/${photo.saved}`, alt: curly(photo.alt), width: photo.w, height: photo.h, decoding: 'async', draggable: 'false' });
  if (photo.focus) image.style.objectPosition = photo.focus;
  const stamp = el('figure', { class: 'stamp' }, el('div', { class: 'sheet' }, image), drawMark(id));
  stamp.style.setProperty('--shape', shape.toFixed(3));
  const credit = el('span', {}, 'Photo: ', link(photo.page, photo.by), photo.licenseUrl ? ', ' : `, ${photo.license}`);
  if (photo.licenseUrl) credit.append(link(photo.licenseUrl.replace(/^http:/, 'https:'), photo.license));
  return el('article', { class: 'fact' }, stamp,
    el('div', { class: 'words' },
      el('h2', {}, curly(fact)),
      el('p', { class: 'more' }, curly(more)),
      el('p', { class: 'from' }, el('span', {}, 'Source: ', link(source.url, curly(source.name))), credit)));
}

async function fillSlide(index) {
  const slide = strip.children[index];
  const id = ids[index];
  if (!slide || slide.dataset.state) return;
  slide.dataset.state = 'loading';
  try {
    const day = await getDay(id);
    if (!slide.isConnected) return;
    slide.replaceChildren(drawFact(id, day[slide.dataset.tab]));
    slide.dataset.state = 'ready';
    if (index === at) announce();
  } catch {
    slide.dataset.state = '';
    const again = el('button', { type: 'button' }, 'Try again');
    again.addEventListener('click', () => fillSlide(index));
    slide.replaceChildren(el('div', { class: 'note' }, 'This fact did not load. Check your connection.', again));
  }
}
// Keep the page light after months of facts: only the slides near this one hold a picture.
function tidy() {
  const keep = new Set(near(at, ids.length, 3));
  for (const slide of strip.querySelectorAll('[data-state="ready"]')) if (!keep.has(Number(slide.dataset.index))) { slide.replaceChildren(); slide.dataset.state = ''; }
}

let lastSaid = '';
function announce() {
  const words = strip.children[at]?.querySelector('h2')?.textContent;
  if (words && words !== lastSaid) { $('say').textContent = `${longDate(ids[at])}. ${words}`; lastSaid = words; }
}

function show(index) {
  at = index;
  const id = ids[at];
  spots.set(tab, id);
  const when = whenLabel(id, today);
  $('when').textContent = when;
  $('count').textContent = `${at + 1} of ${ids.length}`;
  jump.max = ids.length - 1;
  jump.value = at;
  jump.setAttribute('aria-valuetext', `${when}, ${at + 1} of ${ids.length}`);
  newer.setAttribute('aria-disabled', String(at === 0));
  older.setAttribute('aria-disabled', String(at === ids.length - 1));
  [...strip.children].forEach((slide, one) => { slide.inert = one !== at; });
  for (const one of near(at, ids.length)) fillSlide(one);
}
function settle() {
  goal = null;
  tidy();
  announce();
  const hash = toHash(tab, at === 0 ? null : ids[at]);
  if (location.hash !== hash) history.replaceState(null, '', hash);
}

const spot = (index) => index * strip.clientWidth;
function go(index, smooth) {
  goal = clamp(index, 0, ids.length - 1);
  if (goal === at && Math.abs(strip.scrollLeft - spot(goal)) < 2) { goal = null; return; }
  const glide = smooth && !calm.matches && Math.abs(goal - at) < 4;
  strip.scrollTo({ left: spot(goal), behavior: glide ? 'smooth' : 'instant' });
}
const step = (by, smooth) => go((goal ?? at) + by, smooth);

let quiet;
strip.addEventListener('scroll', () => {
  const index = clamp(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)), 0, ids.length - 1);
  if (index !== at) show(index);
  clearTimeout(quiet);
  quiet = setTimeout(settle, 140);
}, { passive: true });

function openTab(next, id) {
  tab = next;
  document.body.dataset.tab = tab;
  for (const one of $('tabs').children) { if (one.dataset.tab === tab) one.setAttribute('aria-current', 'page'); else one.removeAttribute('aria-current'); }
  document.title = `${TABS.find((one) => one.id === tab).name} | Obscure Fun Facts`;
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue(`--${tab}`).trim();
  strip.replaceChildren(...ids.map((_, index) => el('section', { class: 'slide', 'data-index': index, 'data-tab': tab, 'data-state': '' })));
  strip.classList.remove('land');
  void strip.offsetWidth; // lets the postmark land again
  strip.classList.add('land');
  setTimeout(() => strip.classList.remove('land'), 900);
  const found = ids.indexOf(id ?? spots.get(tab));
  strip.scrollTo({ left: spot(Math.max(0, found)), behavior: 'instant' });
  goal = null;
  show(Math.max(0, found));
}

function follow() {
  const { tab: next, id } = readHash(location.hash);
  if (next !== tab || !strip.querySelector('.slide')) openTab(next, id);
  else if (id && ids.includes(id)) go(ids.indexOf(id), false);
}

newer.addEventListener('click', () => step(-1, true));
older.addEventListener('click', () => step(1, true));
jump.addEventListener('input', () => go(Number(jump.value), false));
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target === jump) return;
  const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (by) { event.preventDefault(); step(by, false); }
  if (event.key === 'Home') { event.preventDefault(); go(0, false); }
  if (event.key === 'End') { event.preventDefault(); go(ids.length - 1, false); }
});
addEventListener('hashchange', follow);
// A tab link that is already open goes to its newest fact.
$('tabs').addEventListener('click', (event) => {
  const chosen = event.target.closest('a');
  if (!chosen || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (chosen.dataset.tab === tab) go(0, false);
  else { openTab(chosen.dataset.tab); settle(); }
});
new ResizeObserver(() => { if (ids.length) strip.scrollTo({ left: spot(goal ?? at), behavior: 'instant' }); }).observe(strip);

async function start() {
  try {
    today = dayOf();
    ids = visible(await load('index.json', { cache: 'no-cache' }), today);
    if (!ids.length) throw new Error('no facts');
    bar.hidden = false;
    const { tab: next, id } = readHash(location.hash);
    openTab(next, id);
  } catch {
    const again = el('button', { type: 'button' }, 'Try again');
    again.addEventListener('click', start);
    strip.replaceChildren(el('div', { class: 'note' }, 'The facts did not load. Check your connection.', again));
  }
}
// Left open overnight: bring in the new day.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || dayOf() === today) return;
  const wasNewest = at === 0;
  const here = ids[at];
  try {
    ids = visible(await load('index.json', { cache: 'no-cache' }), dayOf());
    today = dayOf();
    if (wasNewest) spots.clear();
    openTab(tab, wasNewest ? ids[0] : here);
  } catch { /* still offline: keep what is on screen */ }
});
start();
