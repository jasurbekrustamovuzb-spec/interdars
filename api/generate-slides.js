/* Taqdimot matni Groq orqali yaratiladi; Groq ishlamasa Gemini zaxiraga o'tadi. */
const MAX_TEXT = 100000;
const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 550000;
const lastCall = new Map();

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function plain(value, max) {
  return clean(String(value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&#039;/g, "'"), max);
}
function parse(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('JSON missing');
  const data = JSON.parse(text.slice(a, b + 1));
  if (!Array.isArray(data.slides) || data.slides.length < 3) throw new Error('Slides missing');
  return data;
}
function cleanSources(value) {
  return (Array.isArray(value) ? value : []).map(x => ({ title: clean(x && x.title, 120), url: clean(x && x.url, 500) }))
    .filter(x => /^https:\/\//i.test(x.url)).slice(0, 4);
}
function normalize(data, count, topic) {
  const raw = data.slides.slice(0, count).map(s => ({
    layout: ['cover', 'agenda', 'comparison', 'steps', 'takeaway', 'concept', 'image'].includes(s.layout) ? s.layout : 'concept',
    title: clean(s.title, 150), lead: clean(s.lead, 260),
    bullets: (Array.isArray(s.bullets) ? s.bullets : []).map(x => clean(x, 220)).filter(Boolean).slice(0, 4),
    groups: (Array.isArray(s.groups) ? s.groups : []).slice(0, 2).map(g => ({ title: clean(g.title, 90), bullets: (Array.isArray(g.bullets) ? g.bullets : []).map(x => clean(x, 170)).filter(Boolean).slice(0, 3) })).filter(g => g.title && g.bullets.length),
    steps: (Array.isArray(s.steps) ? s.steps : []).slice(0, 4).map(x => ({ title: clean(x.title, 90), text: clean(x.text, 170) })).filter(x => x.title),
    notes: clean(s.notes, 700), imageQuery: clean(s.imageQuery, 180) || clean((topic || '') + ' ' + (s.title || ''), 180), sources: cleanSources(s.sources)
  }));
  const content = raw.filter((s, i) => i > 0 && s.layout !== 'cover' && s.layout !== 'agenda');
  const outline = (Array.isArray(data.outline) ? data.outline : []).map(x => clean(x, 100)).filter(Boolean).slice(0, 4);
  while (outline.length < 3 && content.length) {
    const candidate = content[outline.length] && content[outline.length].title;
    if (!candidate) break;
    outline.push(candidate);
  }
  const coverRaw = raw.find(s => s.layout === 'cover') || raw[0];
  const agendaRaw = raw.find(s => s.layout === 'agenda');
  const cover = Object.assign({}, coverRaw, { layout: 'cover', title: clean(data.title, 150) || clean(coverRaw.title, 150) || topic || 'Taqdimot', bullets: [], groups: [], steps: [], imageQuery: clean(coverRaw.imageQuery, 180) || clean(data.imageQuery, 180) || topic, sources: coverRaw.sources || [] });
  const agenda = Object.assign({}, agendaRaw || {}, { layout: 'agenda', title: 'Reja', lead: '', bullets: outline.slice(0, 4), groups: [], steps: [], imageQuery: '', notes: '' });
  const slides = [cover, agenda].concat(content).slice(0, count);
  if (slides.length < 3 || slides.some((s, i) => i > 1 && !s.title)) throw new Error('Slides incomplete');
  return slides;
}
async function userFromToken(token) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json(); return u && u.id ? u : null;
}
async function gemini(prompt, key, web) {
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.45, maxOutputTokens: 8000 } };
  if (web) body.tools = [{ google_search: {} }];
  else body.generationConfig.responseMimeType = 'application/json';
  return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(process.env.GEMINI_SLIDES_MODEL || 'gemini-2.5-flash') + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(14000)
  });
}
async function groq(prompt, key, web) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || 'openai/gpt-oss-20b'), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
  if (web) Object.assign(body, { max_completion_tokens: 8000, reasoning_effort: 'low', tool_choice: 'required', tools: [{ type: 'browser_search' }] });
  else Object.assign(body, { max_tokens: 8000, response_format: { type: 'json_object' } });
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000)
  });
}
async function commonsImage(query) {
  if (!query) return null;
  try {
    const terms = [query, query.split(/\s+/).slice(0, 4).join(' ')].filter((x, i, a) => x && a.indexOf(x) === i);
    for (const term of terms) {
      const api = new URL('https://commons.wikimedia.org/w/api.php');
      api.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: term, gsrnamespace: '6', gsrlimit: '8', prop: 'imageinfo', iiprop: 'url|thumbmime|extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName', iiurlwidth: '760', format: 'json', origin: '*' }).toString();
      const search = await fetch(api, { headers: { 'User-Agent': 'InterDarsSlides/1.0 (educational presentation builder)' }, signal: AbortSignal.timeout(8000) });
      if (!search.ok) continue;
      const result = await search.json(), pages = Object.values(result.query && result.query.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
      for (const page of pages) {
        const info = page.imageinfo && page.imageinfo[0];
        if (!info || !info.thumburl || !/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//i.test(info.thumburl)) continue;
        if (!/^image\/(jpeg|png)$/i.test(info.thumbmime || '')) continue;
        if (Number(info.thumbsize || 0) > MAX_IMAGE_BYTES) continue;
        const image = await fetch(info.thumburl, { headers: { 'User-Agent': 'InterDarsSlides/1.0 (educational presentation builder)' }, signal: AbortSignal.timeout(6000) });
        if (!image.ok) continue;
        const mime = (image.headers.get('content-type') || info.thumbmime || '').split(';')[0];
        if (!/^image\/(jpeg|png)$/i.test(mime)) continue;
        const bytes = Buffer.from(await image.arrayBuffer());
        if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) continue;
        const meta = info.extmetadata || {};
        return {
          data: 'data:' + mime + ';base64,' + bytes.toString('base64'),
          title: plain(page.title, 180), url: clean(info.descriptionurl, 500),
          artist: plain(meta.Artist && meta.Artist.value, 180), license: plain(meta.LicenseShortName && meta.LicenseShortName.value, 80)
        };
      }
    }
  } catch (e) { console.error('generate-slides: commons image unavailable', e && e.name); }
  return null;
}
async function addImages(slides, enabled) {
  if (!enabled) return slides;
  const targets = slides.map((s, i) => ({ s, i })).filter(x => x.s.imageQuery && (x.i === 0 || (x.i > 1 && x.s.layout !== 'takeaway')));
  const selected = targets.length <= MAX_IMAGES ? targets : Array.from({ length: MAX_IMAGES }, (_, i) => targets[Math.round(i * (targets.length - 1) / (MAX_IMAGES - 1))]);
  const images = await Promise.all(selected.map(x => commonsImage(x.s.imageQuery)));
  const used = new Set();
  selected.forEach((target, i) => {
    const image = images[i];
    if (image && !used.has(image.url)) { target.s.image = image; used.add(image.url); }
  });
  return slides;
}
function promptFor({ count, topic, request, text, web }) {
  return `Sen maktab darsi uchun mazmunli va tushunarli taqdimot yozadigan tajribali o'qituvchi va muharrirsan. O'zbek lotinida yoz. Mavzu: ${topic || 'biriktirilgan materialdan aniqlang'}. Qo'shimcha istak: ${request || 'yo’q'}. Aynan ${count} ta slayd tuz.

MAZMUN QOIDALARI:
- Mavzuni avval tushuntir, so'ng uning 3 yoki 4 ta eng muhim qismiga mantiqiy tartibda o't. Ikkinchi slayd aynan "Reja" bo'lsin va outline ichida shu 3–4 qism nomi tursin.
- Birinchi slayd faqat aniq mavzu nomi va bitta mazmunli kirish jumlasi. Ikkinchisi reja. O'rtadagi slaydlar reja bo'limlarini yetarli izoh va misol bilan ochsin. Oxirgisi 2–3 aniq xulosa bilan yakunlansin.
- Har mazmun slaydida bitta asosiy fikrni tushuntir: lead maydonida sodda, to'liq jumla; keyin 2–4 ta lo'nda, mazmunli dalil yoki misol. Bir punkt odatda 8–18 so'z bo'lsin. Tushunarsiz qisqartma, umumiy gap va ma'nosiz qisqa ibora yozma.
- Bir xil eslatma, "muhim", "xulosa", "bu slaydda", AI haqidagi izoh, bezak emoji, sun'iy shior va takrorlarni yozma. Mavzuga tegishli bo'lmagan bo'lim qo'shma.
- layout uchun cover, agenda, concept, image, comparison, steps, takeaway qiymatlaridan mosini tanla. Comparison uchun groups ichida 2 ta tomon va ularning aniq belgilarini yoz. Steps uchun steps ichida sababli ketma-ketlikdagi 3–4 qadam ber. Boshqa slaydlarda groups/steps bo'sh bo'lsin.
- Har slayd uchun inglizcha, aniq imageQuery yoz: mavzuga mos real tarixiy surat, joy, buyum, tabiat yoki inson faoliyati. Bir xil rasm qidiruvini takrorlama. Reja va matnli xulosa slaydlariga imageQuery bo'sh qolsin.
- Manbadan olingan muhim faktlar uchun sources massivida qisqa sarlavha va haqiqiy URL ber. Manba satrini slayd matniga kiritma. Notes ixtiyoriy: faqat o'qituvchiga kerakli izoh, takroriy eslatma emas.
${web ? 'Avval browser_search vositasi bilan mavzuni qidir. Kamida ikki ishonchli sahifani topib, asosiy dalillar va sanalarni tekshir. So‘ng slaydlarni yoz va faqat haqiqatan ochilgan sahifalarning URL manzillarini sourcesga qo‘y.' : 'Faqat berilgan material va ishonchli umumiy bilimdan foydalan; internetdan qidirmagin. Bilmagan havola yoki manbani to‘qib yozma.'}

Faqat quyidagi JSON shaklida javob ber, markdown ishlatma: {"title":"...","outline":["...","...","..."],"slides":[{"layout":"cover","title":"...","lead":"...","bullets":[],"groups":[],"steps":[],"notes":"","imageQuery":"...","sources":[]},{"layout":"agenda","title":"Reja","lead":"","bullets":["...","...","..."],"groups":[],"steps":[],"notes":"","imageQuery":"","sources":[]}]}. slides massivida aynan ${count} element bo'lsin; har elementda shu kalitlar bo'lsin.

MATERIAL (bo'sh bo'lishi mumkin):
${text || '(mavzu asosida mustaqil va sodda tushuntir)'} `;
}
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST talab qilinadi.' }); }
  const auth = String(req.headers.authorization || ''), token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  let user;
  try { user = await userFromToken(token); } catch (_) { user = null; }
  if (!user) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  const now = Date.now(), previous = lastCall.get(user.id) || 0;
  if (now - previous < 12000) return send(res, 429, { error: 'Yangi taqdimot yaratishdan oldin biroz kuting.', retryAfter: Math.ceil((12000 - now + previous) / 1000) });
  lastCall.set(user.id, now);
  const body = req.body || {}, text = clean(body.text, MAX_TEXT), topic = clean(body.topic, 180), request = clean(body.request, 600), web = body.web !== false;
  const count = Math.max(6, Math.min(12, Number(body.count) || 8));
  if (!topic && text.length < 80) return send(res, 400, { error: 'Taqdimot mavzusini yozing yoki kamida 80 belgili fayl biriktiring.' });
  if (!process.env.GEMINI_SLIDES_API_KEY && !process.env.GROQ_API_KEY) return send(res, 503, { error: 'Slayd AI kalitlari sozlanmagan.' });
  const prompt = promptFor({ count, topic, request, text, web });
  let payload = {}, response;
  try {
    let data, provider, webSearchUsed = false;
    if (process.env.GROQ_API_KEY) {
      try {
        response = await groq(prompt, process.env.GROQ_API_KEY, web);
        payload = await response.json().catch(() => ({}));
        if (response.ok) { data = parse(payload.choices?.[0]?.message?.content || ''); provider = 'groq'; webSearchUsed = web; }
        else console.error('generate-slides: groq error', response.status);
      } catch (e) { console.error('generate-slides: groq request failed', e && e.name); }
      if (!data && web) {
        try {
          response = await groq(prompt + '\n\nInternet qidiruv vositasi javob bermadi. Umumiy bilim bilan davom et, tekshirilmagan sanalarni aniq fakt qilib ko’rsatma va manbalarni to’qima. Rasm qidiruvi alohida bajariladi.', process.env.GROQ_API_KEY, false);
          payload = await response.json().catch(() => ({}));
          if (response.ok) { data = parse(payload.choices?.[0]?.message?.content || ''); provider = 'groq'; }
          else console.error('generate-slides: groq no-search fallback error', response.status);
        } catch (e) { console.error('generate-slides: groq no-search fallback failed', e && e.name); }
      }
    }
    if (!data && process.env.GEMINI_SLIDES_API_KEY) {
      response = await gemini(prompt, process.env.GEMINI_SLIDES_API_KEY, web);
      payload = await response.json().catch(() => ({}));
      if (response.ok) { const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''; data = parse(raw); provider = 'gemini'; }
      else console.error('generate-slides: gemini fallback error', response.status);
    }
    if (!data) {
      const detail = response && response.status ? ' API statusi: ' + response.status + (payload && payload.error && payload.error.message ? ' — ' + clean(payload.error.message, 200) : '') + '.' : ' AI xizmati bilan ulanishda xatolik.';
      return send(res, 502, { error: 'Taqdimot yaratilmay qoldi.' + detail + (!process.env.GEMINI_SLIDES_API_KEY ? ' Gemini zaxira kaliti sozlanmagan.' : '') });
    }
    const slides = normalize(data, count, topic);
    await addImages(slides, web);
    return send(res, 200, { title: clean(data.title, 150) || topic || 'Taqdimot', outline: (Array.isArray(data.outline) ? data.outline : []).map(x => clean(x, 100)).filter(Boolean).slice(0, 4), slides, provider, webSearchRequested: web, webSearchUsed, imagesFound: slides.filter(s => s.image && s.image.data).length });
  } catch (e) {
    console.error('generate-slides: error', e && e.name);
    return send(res, 502, { error: 'Slayd tayyorlashda aloqa yoki javob formati xatosi. Qayta urinib ko’ring.' });
  }
};

