/* InterDars — taqdimot uchun rasm nomzodlari (Wikipedia/Wikimedia Commons, bepul litsenziyali).
   POST /api/slide-images  { queries: ["inglizcha so'rov", ...] }   Header: Authorization: Bearer <Supabase token>
   Javob: { images: [{ url, title, page, artist, license }] }  — rasm baytlari qaytarilmaydi, faqat havolalar. */
const UA = { 'User-Agent': 'InterDarsSlides/2.0 (educational presentation builder)' };
const BAD = /(cover|barcode|isbn|logo|icon|signature|stamp|scan|manuscript|\bmap\b|flag of|coat of arms|diagram|chart|screenshot|poster|\bpage\b|\bmri\b|flair|\bct\b|x-ray|xray|radiograph|ultrasound|histolog|micrograph|molecul|compound|structure|formula|spectrum|\bplot\b|\bfig\b|figure|schematic|infographic|\bsign\b|axial|sagittal|coronal|album|single|band\b|\bcd\b|\bdvd\b|texture|pattern|wallpaper|stub)/i;
const STOP = new Set(['portrait', 'photo', 'photograph', 'image', 'picture', 'historical', 'modern', 'people', 'the', 'and', 'of', 'in', 'a', 'an', 'for', 'with', 'scene', 'view']);
const toks = q => (String(q || '').toLowerCase().match(/[a-z0-9\u00C0-\u024F]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
const same = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5));
function relevant(q, title) {
  const need = toks(q); if (!need.length) return true;
  const have = toks(title), hit = need.filter(w => have.some(h => same(w, h))).length;
  return hit >= Math.max(1, Math.ceil(need.length * 0.6));
}
const calls = new Map();

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
}
async function userFromToken(token) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const u = await r.json(); return u && u.id ? u : null;
}
const plain = (v, n) => String(v || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, n);
const okUrl = u => /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//i.test(u || '') && /\.(jpe?g|png)(\?|$)/i.test(u);

async function wiki(term) {
  const api = new URL('https://en.wikipedia.org/w/api.php');
  api.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: term, gsrnamespace: '0', gsrlimit: '8', prop: 'pageimages', piprop: 'thumbnail|name', pithumbsize: '1000', pilimit: '8', format: 'json', origin: '*' }).toString();
  const r = await fetch(api, { headers: UA, signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => {
    const t = p.thumbnail;
    if (!t || !okUrl(t.source) || (t.width || 0) < 500 || BAD.test(p.pageimage || '')) return null;
    return { url: t.source, title: plain((p.pageimage || p.title || '').replace(/_/g, ' '), 140), _m: plain(p.title + ' ' + (p.pageimage || '').replace(/_/g, ' '), 200), page: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.pageimage || ''), artist: 'Wikimedia Commons', license: 'CC / Public domain' };
  }).filter(Boolean);
}
async function commons(term) {
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: term + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: '10', prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName', iiurlwidth: '1000', format: 'json', origin: '*' }).toString();
  const r = await fetch(api, { headers: UA, signal: AbortSignal.timeout(7000) });
  if (!r.ok) return [];
  const j = await r.json();
  return Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => {
    const i = p.imageinfo && p.imageinfo[0], m = (i && i.extmetadata) || {};
    if (!i || !okUrl(i.thumburl) || !/^image\/(jpeg|png)$/i.test(i.mime || '') || (i.thumbwidth || 0) < 600) return null;
    const title = plain(String(p.title || '').replace(/^File:/i, '').replace(/\.[a-z]+$/i, '').replace(/_/g, ' '), 140);
    const lic = plain(m.LicenseShortName && m.LicenseShortName.value, 60);
    if (BAD.test(title) || !lic) return null;
    return { url: i.thumburl, title, _m: title, page: plain(i.descriptionurl, 400), artist: plain(m.Artist && m.Artist.value, 120), license: lic };
  }).filter(Boolean);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST talab qilinadi.' }); }
  const auth = String(req.headers.authorization || ''), token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  let user;
  try { user = await userFromToken(token); } catch (_) { user = null; }
  if (!user) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });

  const now = Date.now(), arr = (calls.get(user.id) || []).filter(t => now - t < 60000);
  if (arr.length >= 40) return send(res, 429, { error: 'Rasm qidiruvi juda tez-tez. Biroz kuting.', retryAfter: 15 });
  arr.push(now); calls.set(user.id, arr);
  if (calls.size > 2000) for (const [k, v] of calls) if (!v.length || now - v[v.length - 1] > 60000) calls.delete(k);

  const body = await readBody(req);
  const loose = body.loose === true;
  const queries = (Array.isArray(body.queries) ? body.queries : []).map(q => plain(q, 100)).filter((q, i, a) => q && a.indexOf(q) === i).slice(0, 3);
  if (!queries.length) return send(res, 400, { error: "Qidiruv so'zi yo'q." });
  try {
    const lists = await Promise.all(queries.map(async q => {
      const [a, b] = await Promise.all([wiki(q).catch(() => []), commons(q).catch(() => [])]);
      return a.concat(b).filter(x => loose || relevant(q, x._m || x.title));
    }));
    const seen = new Set(), images = [];
    for (let k = 0; images.length < 12 && lists.some(l => k < l.length); k++) {
      for (const l of lists) { const x = l[k]; if (x && !seen.has(x.url)) { seen.add(x.url); images.push(x); } }
    }
    return send(res, 200, { images: images.slice(0, 12).map(x => { const y = Object.assign({}, x); delete y._m; return y; }) });
  } catch (e) {
    console.error('slide-images: error', e && e.name);
    return send(res, 502, { error: 'Rasm qidiruvi ishlamadi.' });
  }
};
