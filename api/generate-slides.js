/* InterDars — taqdimot matni. Groq asosiy, Gemini zaxira.
   Rasmlar bu yerda QIDIRILMAYDI (javob hajmi/vaqt limitidan oshmasligi uchun) — ular /api/slide-images orqali alohida olinadi. */
const MAX_TEXT = 100000;
const BUDGET = 56000;            // vercel.json: maxDuration 60
const lastCall = new Map();
const LAYOUTS = ['cover', 'agenda', 'term', 'concept', 'stat', 'timeline', 'steps', 'map', 'comparison', 'matrix', 'image', 'takeaway'];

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
function clean(v, max) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
function tidy(v, max) {
  return clean(String(v || '')
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u2010\u2011\u2012]/g, '-')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^\s*(slayd|slide)\s*\d+\s*[:.\-–—]\s*/i, '')
    .replace(/^\s*\d{1,2}\s*-?\s*(qadam|bosqich|band)\s*[:.\-–—)]?\s*/i, '')
    .replace(/^\s*(qadam|bosqich|band)\s*\d{1,2}\s*[:.\-–—)]?\s*/i, '')
    .replace(/^[\s•*·▪■●\-–—]+/, ''), max);
}
function parse(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('JSON missing');
  const data = JSON.parse(text.slice(a, b + 1));
  if (!Array.isArray(data.slides) || data.slides.length < 3) throw new Error('Slides missing');
  return data;
}
function cleanSources(v) {
  return (Array.isArray(v) ? v : []).map(x => ({ title: clean(x && x.title, 120), url: clean(x && x.url, 500) }))
    .filter(x => /^https:\/\//i.test(x.url)).slice(0, 4);
}
function uniq(list) {
  const seen = new Set();
  return list.filter(x => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
function str(x) {
  if (typeof x === 'string') return x;
  if (x && typeof x === 'object') {
    const a = x.title || x.term || x.h || x.name || x.heading || '', b = x.text || x.description || x.t || x.explanation || x.body || '';
    return [a, b].filter(v => typeof v === 'string' && v).join(': ');
  }
  return x == null ? '' : String(x);
}
function toBullets(s) {
  const out = s.bullets.slice();
  s.steps.forEach(x => out.push(x.title + (x.text ? ': ' + x.text : '')));
  s.groups.forEach(g => out.push(g.title + ': ' + g.bullets.join(' ')));
  return out.filter(Boolean).slice(0, 4);
}
function normalize(data, count, topic) {
  const raw = data.slides.slice(0, count + 2).map(s => {
    s = s || {};
    let layout = LAYOUTS.includes(s.layout) ? s.layout : 'concept';
    const title = tidy(s.title, 120);
    let lead = tidy(str(s.lead), 420);
    if (lead.toLowerCase() === title.toLowerCase()) lead = '';
    const bullets = uniq((Array.isArray(s.bullets) ? s.bullets : []).map(x => tidy(str(x), 330)).filter(x => x && x.toLowerCase() !== title.toLowerCase() && x.toLowerCase() !== lead.toLowerCase())).slice(0, 4);
    const maxG = layout === 'matrix' ? 4 : 2;
    const groups = (Array.isArray(s.groups) ? s.groups : []).slice(0, maxG).map(g => ({ title: tidy(g && g.title, 70), bullets: uniq((Array.isArray(g && g.bullets) ? g.bullets : []).map(x => tidy(str(x), 300)).filter(Boolean)).slice(0, layout === 'matrix' ? 2 : 3) })).filter(g => g.title && g.bullets.length);
    const maxS = layout === 'timeline' ? 5 : 4;
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, maxS).map(x => ({ title: layout === 'timeline' ? clean(x && x.title, 40) : tidy(x && x.title, 70), text: tidy(str(x && x.text), 260) })).filter(x => x.title);
    const st = s.stat && typeof s.stat === 'object' ? { value: clean(String(s.stat.value || ''), 24), label: tidy(str(s.stat.label), 90) } : null;
    const example = tidy(str(s.example), 520), center = tidy(s.center, 50);
    const o = { layout, title, lead, bullets, groups, steps, example, center, stat: st && st.value ? st : null, notes: clean(s.notes, 1200), imageQuery: clean(s.imageQuery, 100), imageAlt: clean(s.imageAlt, 60), sources: cleanSources(s.sources) };
    if (layout === 'comparison' && groups.length < 2) layout = 'concept';
    if (layout === 'matrix' && groups.length < 4) layout = groups.length >= 2 ? 'comparison' : 'concept';
    if ((layout === 'steps' || layout === 'timeline') && steps.length < 3) layout = 'concept';
    if (layout === 'map' && steps.length < 4) layout = 'concept';
    if (layout === 'stat' && !o.stat) layout = 'concept';
    if (layout === 'term' && !lead) layout = 'concept';
    o.layout = layout;
    if (layout === 'concept' && !o.bullets.length) o.bullets = toBullets(o);
    return o;
  });
  const coverRaw = raw.find(s => s.layout === 'cover') || raw[0];
  const agendaRaw = raw.find(s => s.layout === 'agenda');
  const content = raw.filter(s => s !== coverRaw && s !== agendaRaw && s.title);
  const outline = (Array.isArray(data.outline) ? data.outline : []).map(x => tidy(str(x), 90)).filter(Boolean).slice(0, 4);
  for (let i = 0; outline.length < 3 && i < content.length; i++) if (content[i].layout !== 'takeaway') outline.push(content[i].title);
  const blank = { bullets: [], groups: [], steps: [], example: '', center: '', stat: null };
  const cover = Object.assign({}, coverRaw, blank, { layout: 'cover', title: tidy(data.title, 120) || coverRaw.title || topic || 'Taqdimot', imageQuery: coverRaw.imageQuery || clean(data.imageQuery, 100) });
  const agenda = Object.assign({}, blank, { layout: 'agenda', title: 'Reja', lead: '', bullets: outline.slice(0, 4), notes: '', imageQuery: '', imageAlt: '', sources: [] });
  const slides = [cover, agenda].concat(content).slice(0, count);
  if (slides.length < 4) throw new Error('Slides incomplete');
  const last = slides[slides.length - 1];
  Object.assign(last, { layout: 'takeaway', imageQuery: '', imageAlt: '', stat: null });
  if (!last.bullets.length) last.bullets = toBullets(last);
  const titles = slides.slice(0, -1).map(s => s.title.toLowerCase());
  if (titles.includes(last.title.toLowerCase()) || !last.title) last.title = 'Asosiy xulosalar';
  return slides;
}
async function userFromToken(token) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const u = await r.json(); return u && u.id ? u : null;
}

const AUD = {
  darslik: "darslik darajasi: universitet va o'rta maxsus ta'lim darsliklari hamda ilmiy tadqiqotlarga tayanib, har tushunchani to'liq ta'riflab, kelib chiqishi, mexanizmi, nazariyasi (muallifi va yili bilan), misoli va qo'llanilishini batafsil tushuntiradigan, lekin ravon va tushunarli til",
  talaba: "talabalar: aniq atamalar, nazariyalar, sabab-oqibat va qisqa tahlil",
  umumiy: "keng auditoriya: tushunarli, qiziqarli, atamalar sodda izohlanadi"
};
function promptFor({ count, topic, request, text, web, aud }) {
  return `Sen darslik muallifi, tajribali professor-o'qituvchi va professional taqdimot dizaynerisan. O'zbek lotinida yoz. Mavzu: ${topic || 'biriktirilgan materialdan aniqlang'}. Auditoriya: ${AUD[aud] || AUD.darslik}. Qo'shimcha istak: ${request || "yo'q"}. Aynan ${count} ta slayd tuz.

ILMIY SIFAT (eng muhim):
- Faqat darsliklar va ilmiy tadqiqotlarda tasdiqlangan ma'lumotni yoz: atama, muallif, yil, nazariya nomi, tadqiqot natijasi aniq bo'lsin. Ishonching komil bo'lmagan sana, raqam yoki nomni yozma. Ilmiy atamalarni to'g'ri o'zbekcha ber, kerak joyda qavs ichida xalqaro nomini yoz.
- Har slaydda tushunchani "nima, qanday ishlaydi, nima uchun muhim, misol" zanjirida ochib ber: mexanizm, sabab-oqibat, tadqiqot yoki nazariya (muallifi bilan), hayotiy yoki klinik/amaliy misol. Faqat nom sanab o'tma.
- Til: butun matn FAQAT o'zbek tilida (lotin). Inglizcha so'z faqat atamaning xalqaro nomi sifatida qavs ichida ruxsat etiladi (masalan: o'sish modeli (growth model)); inglizcha jumla yozma. bullets, groups.bullets, steps.text faqat oddiy satr (string) bo'lsin, obyekt emas. Ravon, to'liq gaplar, mashina tarjimasi va bolalarcha misollarsiz. Takror, "bu slaydda", "muhim", AI haqida izoh, emoji, slayd raqami, bezak belgilari, qadam raqami prefiksi ("1-qadam") YOZMA. Matnda so'zni defis bilan bo'lib yozma. Har bir slayd boshqasini takrorlamasin.

TUZILMA: 1) cover. 2) agenda ("Reja", 3–4 bo'lim nomi, outline bilan bir xil). 3) O'rtada reja bo'limlarini ketma-ket ochuvchi slaydlar. 4) Oxirgi — takeaway.

LAYOUTLAR va maydonlar (har slaydda faqat o'ziga tegishli maydonlarni to'ldir, boshqalari bo'sh):
- cover: title (aniq mavzu nomi), lead (25–35 so'z: mavzuning mohiyati va ahamiyati).
- agenda: bullets — 3–4 bo'lim nomi.
- term (yangi muhim atama): title = atama, lead = 30–45 so'zli to'liq ta'rif (kim va qachon kiritgani bo'lsa ayt), bullets = 2–3 ta "Sarlavha: 20–30 so'zli tushuntirish", example = 25–40 so'zli aniq misol yoki tadqiqot.
- concept (asosiy tushuntirish): title = fikrni ifodalovchi iboralik sarlavha (3–8 so'z), lead = 25–40 so'zli izoh, bullets = 3 ta "Sarlavha: 20–30 so'zli tushuntirish" (olim, nazariya, tadqiqot, sabab-oqibat bilan), imageQuery.
- stat (raqam/sana urg'usi): stat = {"value":"1879","label":"4–8 so'zli izoh"}, title, lead (30 so'z), bullets = 2–3 ta "Sarlavha: 18–28 so'z".
- timeline (rivojlanish bosqichlari): title, steps = 4–5 ta {"title":"yil yoki davr","text":"15–25 so'z: voqea va ahamiyati"}.
- steps (jarayon/metod): title, lead (bir jumla), steps = 3–4 ta {"title":"2–4 so'z, raqamsiz","text":"20–30 so'z"}.
- map (tushunchalar xaritasi): title, center = markaziy tushuncha (1–3 so'z), steps = aynan 4 ta {"title":"1–3 so'z","text":"12–20 so'z"}.
- comparison: title, lead (bir jumla), groups = 2 ta {"title":"...","bullets":["Belgi: 12–20 so'z" x3]}.
- matrix (4 yo'nalish/turkum): title, lead (bir jumla), groups = aynan 4 ta {"title":"...","bullets":["20–30 so'zli matn"]}.
- image: title, lead (25–35 so'z), bullets = 2 ta "Sarlavha: 15–22 so'z", imageQuery majburiy.
- takeaway: title (boshqa sarlavhalarni takrorlama), lead = 15–25 so'zli umumlashtiruvchi jumla, bullets = 3 ta "Sarlavha: 15–22 so'zli amaliy xulosa".
Ketma-ket ikki slaydda bir xil layout bo'lmasin. Kamida bitta term, kamida 2 ta diagramma layout (stat, timeline, steps, map, comparison, matrix), kamida 2 ta rasmli (image yoki concept + imageQuery) slayd bo'lsin. Mazmunga mos layoutni tanla.

RASM: imageQuery faqat slayd matnida nomi aytilgan aniq shaxs (ismi bilan, masalan "Robert Solow"), joy, tarixiy bino yoki asbob uchun yoz (inglizcha, 2–4 so'z). Tashkilot binosi, umumiy iqtisodiy, huquqiy yoki mavhum mavzu uchun rasm YOZMA — bunday slaydlarga diagramma layoutlarini (stat, timeline, steps, map, comparison, matrix) ishlat. Mavhum tushuncha, kasallik tasviri, sxema, kitob muqovasi, logotip uchun imageQuery YOZMA (bo'sh qoldir). Aniq bo'lmasa — bo'sh qoldir: yomon rasm rasm bo'lmaganidan yomon. imageAlt — kengroq 1–2 so'zli nom. Bir xil so'rovni takrorlama.

notes: ma'ruzachi uchun 3–5 jumlalik batafsil matn (slaydda ko'rinmaydi). sources: faqat haqiqiy ochilgan sahifa URL'lari (https), qisqa sarlavha bilan; slayd matniga manba yozma.
${web ? "Avval browser_search vositasi bilan mavzuni qidir, kamida ikki ishonchli sahifada asosiy dalil, atama va sanalarni tekshir, so'ng yoz. sources'ga faqat ochgan sahifalaringni qo'y." : "Faqat berilgan material va ishonchli umumiy bilimdan foydalan; internetdan qidirma. Bilmagan havola yoki manbani to'qima, tekshirilmagan sanalarni aniq fakt qilib yozma."}

Faqat shu JSON shaklida javob ber, markdown ishlatma: {"title":"...","topicEn":"mavzuning inglizcha qisqa nomi","outline":["...","...","..."],"slides":[{"layout":"cover","title":"...","lead":"...","bullets":[],"example":"","stat":null,"center":"","steps":[],"groups":[],"notes":"","imageQuery":"","imageAlt":"","sources":[]}]}. slides massivida aynan ${count} element bo'lsin; har elementda shu kalitlar bo'lsin.

MATERIAL (bo'sh bo'lishi mumkin):
${text || "(mavzu asosida mustaqil, aniq va batafsil tushuntir)"}`;
}

async function groq(prompt, key, web, ms) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || 'openai/gpt-oss-20b'), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
  if (web) Object.assign(body, { max_completion_tokens: 14000, reasoning_effort: 'low', tool_choice: 'required', tools: [{ type: 'browser_search' }] });
  else Object.assign(body, { max_tokens: 12000, response_format: { type: 'json_object' } }, /gpt-oss/.test(body.model) ? { reasoning_effort: 'low' } : {});
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms)
  });
}
async function gemini(prompt, key, web, ms) {
  const model = process.env.GEMINI_SLIDES_MODEL || 'gemini-2.5-flash';
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.45, maxOutputTokens: 12000 } };
  if (/2\.5-flash/.test(model)) body.generationConfig.thinkingConfig = { thinkingBudget: 0 };
  if (web) body.tools = [{ google_search: {} }]; else body.generationConfig.responseMimeType = 'application/json';
  return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms)
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST talab qilinadi.' }); }
  const auth = String(req.headers.authorization || ''), token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  let user;
  try { user = await userFromToken(token); } catch (_) { user = null; }
  if (!user) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });

  const body = await readBody(req);
  const text = clean(String(body.text || '').slice(0, MAX_TEXT * 2), MAX_TEXT), topic = clean(body.topic, 180), request = clean(body.request, 600);
  const web = body.web !== false, aud = AUD[body.aud] ? body.aud : 'darslik';
  const count = Math.max(6, Math.min(12, Number(body.count) || 8));
  if (!topic && text.length < 80) return send(res, 400, { error: 'Taqdimot mavzusini yozing yoki kamida 80 belgili fayl biriktiring.' });
  if (!process.env.GEMINI_SLIDES_API_KEY && !process.env.GROQ_API_KEY) return send(res, 503, { error: 'Slayd AI kalitlari sozlanmagan.' });

  const now = Date.now(), previous = lastCall.get(user.id) || 0;
  if (now - previous < 12000) return send(res, 429, { error: 'Yangi taqdimot yaratishdan oldin biroz kuting.', retryAfter: Math.ceil((12000 - now + previous) / 1000) });
  lastCall.set(user.id, now);
  if (lastCall.size > 2000) for (const [k, v] of lastCall) if (now - v > 60000) lastCall.delete(k);

  const t0 = Date.now(), left = () => BUDGET - (Date.now() - t0);
  const prompt = promptFor({ count, topic, request, text, web, aud });
  let data = null, provider = '', webSearchUsed = false, lastStatus = 0, lastMsg = '';
  const note = (who, r, p) => { lastStatus = r.status; lastMsg = clean(p && p.error && p.error.message, 160); console.error('generate-slides:', who, r.status); };
  async function attempt(who, fn, web2, cap) {
    const ms = Math.min(cap, left() - 1500);
    if (ms < 5000) return false;
    try {
      const r = await fn(ms), p = await r.json().catch(() => ({}));
      if (!r.ok) { note(who, r, p); return false; }
      const raw = who === 'groq' ? (p.choices && p.choices[0] && p.choices[0].message && p.choices[0].message.content) : ((p.candidates && p.candidates[0] && p.candidates[0].content && p.candidates[0].content.parts) || []).map(x => x.text || '').join('');
      data = parse(raw); provider = who; webSearchUsed = web2; return true;
    } catch (e) { console.error('generate-slides:', who, 'failed', e && e.name, e && e.message); return false; }
  }
  try {
    if (process.env.GROQ_API_KEY) {
      if (web) await attempt('groq', ms => groq(prompt, process.env.GROQ_API_KEY, true, ms), true, 28000);
      if (!data) await attempt('groq', ms => groq(web ? prompt.replace(/Avval browser_search[^\n]*/, "Internet qidiruvi ishlamadi: umumiy bilim bilan yoz, tekshirilmagan sanalarni aniq fakt qilma, manbalarni to'qima.") : prompt, process.env.GROQ_API_KEY, false, ms), false, 22000);
    }
    if (!data && process.env.GEMINI_SLIDES_API_KEY) await attempt('gemini', ms => gemini(prompt, process.env.GEMINI_SLIDES_API_KEY, web, ms), web, 26000);
    if (!data) {
      lastCall.delete(user.id);
      const why = lastStatus === 429 ? ' AI kvotasi vaqtincha tugagan.' : lastStatus ? ' API statusi: ' + lastStatus + (lastMsg ? ' — ' + lastMsg : '') + '.' : ' AI javob bermadi yoki vaqt tugadi.';
      return send(res, 502, { error: 'Taqdimot yaratilmay qoldi.' + why + " Internetdan izlashni o'chirib, qayta urinib ko'ring.", retryAfter: 5 });
    }
    const slides = normalize(data, count, topic);
    const seen = new Set(), sources = [];
    slides.forEach(s => (s.sources || []).forEach(x => { if (!seen.has(x.url)) { seen.add(x.url); sources.push(x); } }));
    console.log('generate-slides: ok', provider, slides.length, 'slides', Date.now() - t0, 'ms');
    return send(res, 200, { title: tidy(data.title, 120) || topic || 'Taqdimot', topicEn: clean(data.topicEn, 100), slides, sources: sources.slice(0, 8), provider, webSearchRequested: web, webSearchUsed });
  } catch (e) {
    lastCall.delete(user.id);
    console.error('generate-slides: error', e && e.name, e && e.message);
    return send(res, 502, { error: "Slayd tayyorlashda javob formati xatosi. Qayta urinib ko'ring." });
  }
};
