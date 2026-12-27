// Talks to Wikimedia Commons. It reads files by name or by article and never uses their search, which is often too busy.
const AGENT = 'ObscureFunFacts/1.0 (educational site, photo credits)';
export const FREE = /^(?!.*\b(nc|nd)\b)(public domain|pd\b|cc0|cc[ -]by(-sa)?([ -]\d(\.\d)?)?\b|ogl\b|no restrictions)/i;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const plain = (html = '') => html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&#8217;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replace(/\s+/g, ' ').trim();

export async function get(url, { tries = 5, kind = 'json', pause = 3000 } = {}) {
  let last = '';
  for (let turn = 0; turn < tries; turn += 1) {
    if (turn) await wait(pause * turn);
    try {
      const reply = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(25_000) });
      if (!reply.ok) { last = `HTTP ${reply.status}`; if (![429, 500, 502, 503, 504].includes(reply.status)) break; continue; }
      if (kind === 'bytes') return Buffer.from(await reply.arrayBuffer());
      if (kind === 'text') return await reply.text();
      const data = await reply.json();
      // A busy server answers 200 with an error inside.
      if (data.error) { last = data.error.info ?? data.error.code; continue; }
      return data;
    } catch (error) { last = error.message; }
  }
  throw new Error(last || 'no answer');
}

const ask = (host, extra) => `https://${host}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|ImageDescription', ...extra })}`;

function read(page) {
  const info = page.imageinfo?.[0];
  if (!info) return null;
  // A photo that is already small comes back at full size, whatever width was asked for.
  const small = !info.thumburl?.includes('/thumb/');
  const meta = (key) => plain(info.extmetadata?.[key]?.value);
  const by = meta('Artist').replace(/^(.{4,}?)\s+\1$/, '$1').replace(/\s*\(\s*talk[^)]*\)/gi, '').replace(/^(photo(graph)? by|author:?)\s+/i, '').replace(/^user:?\s*(?=\S)/i, '').replace(/\s+(on|at) (en\.wikipedia|English Wikipedia)$/i, '');
  return {
    file: page.title, by: by.length > 60 ? `${by.slice(0, 57).trim()}...` : by || 'Unknown', license: meta('LicenseShortName'), licenseUrl: info.extmetadata?.LicenseUrl?.value ?? '',
    page: info.descriptionurl, about: meta('ImageDescription'), width: info.width, height: info.height, mime: info.mime, thumb: info.thumburl ?? info.url, w: small ? info.width : info.thumbwidth, h: small ? info.height : info.thumbheight,
  };
}

export async function photoInfo(file, width = 960) {
  const data = await get(ask('commons.wikimedia.org', { titles: file, iiurlwidth: String(width) }));
  const found = read(data.query?.pages?.[0] ?? {});
  if (!found) throw new Error(`Commons has no "${file}"`);
  return found;
}

// Free photos already used in an article, or kept in a Commons category.
export async function photosIn(title) {
  const category = /^category:/i.test(title);
  const list = category ? { generator: 'categorymembers', gcmtitle: title, gcmtype: 'file', gcmlimit: '50' } : { generator: 'images', titles: title, gimlimit: '50' };
  const data = await get(ask(category ? 'commons.wikimedia.org' : 'en.wikipedia.org', { ...list, iiurlwidth: '500' }));
  return (data.query?.pages ?? []).map(read).filter((one) => one && /jpeg|png|tiff/.test(one.mime) && one.width >= 700 && FREE.test(one.license));
}
