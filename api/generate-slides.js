/* InterDars — taqdimot matni (2 bosqich). Groq asosiy, Gemini zaxira.
   1-bosqich: reja + ilmiy faktlar (internet bilan tekshiriladi). 2-bosqich: slaydlar (shu faktlar asosida).
   Rasmlar bu yerda QIDIRILMAYDI — ular /api/slide-images orqali alohida olinadi. */
const MAX_TEXT = 100000;
const BUDGET = 55000;            // vercel.json: maxDuration 60
const PLAN_DEADLINE = 26000;     // 1-bosqich shu vaqtgacha tugashi kerak
const lastCall = new Map();
const LAYOUTS = ['cover', 'agenda', 'concept', 'image', 'comparison', 'steps', 'takeaway', 'stat', 'timeline', 'terms', 'quote', 'review'];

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
/* Matnni tozalaydi: emoji, "1-qadam"/"11-qadam" prefikslari, bezak belgilari, "Termin – izoh" qolipi */
function tidy(v, max) {
  return clean(String(v || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/^\s*(slayd|slide)\s*\d+\s*[:.\-–—]\s*/i, '')
    .replace(/^\s*\d+\s*[-‑–.)]?\s*(qadam|bosqich|bosqichi)\s*[:.\-–—]?\s*/i, '')
    .replace(/^[\s•*·▪■●\-–—]+/, ''), max);
}
function head2(x) { return x.replace(/^([^:–—]{2,45}?)\s[–—]\s+/, '$1: '); }
function sentences(v, max) {
  const seen = new Set();
  const parts = String(v || '').split(/(?<=[.!?])\s+/).filter(p => { const k = p.toLowerCase().trim(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
  return clean(parts.join(' '), max);
}
function parseJSON(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('JSON missing');
  return JSON.parse(text.slice(a, b + 1));
}
const parseSlides = raw => { const d = parseJSON(raw); if (!Array.isArray(d.slides) || d.slides.length < 3) throw new Error('Slides missing'); return d; };
const parsePlan = raw => { const d = parseJSON(raw); if (!Array.isArray(d.sections) || d.sections.length < 2) throw new Error('Plan missing'); return d; };
function cleanSources(v) {
  return (Array.isArray(v) ? v : []).map(x => ({ title: clean(x && x.title, 120), url: clean(x && x.url, 500) }))
    .filter(x => /^https:\/\//i.test(x.url)).slice(0, 4);
}
function uniq(list) {
  const seen = new Set();
  return list.filter(x => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
function normalize(data, count, topic) {
  const raw = data.slides.slice(0, count + 3).map(s => {
    s = s || {};
    const title = tidy(s.title, 110);
    let lead = tidy(s.lead, 230);
    if (lead.toLowerCase() === title.toLowerCase()) lead = '';
    const body = sentences(tidy(s.body, 1100), 1000);
    const bullets = uniq((Array.isArray(s.bullets) ? s.bullets : []).map(x => head2(tidy(x, 190))).filter(x => x && x.toLowerCase() !== title.toLowerCase() && x.toLowerCase() !== lead.toLowerCase())).slice(0, 4);
    const groups = (Array.isArray(s.groups) ? s.groups : []).slice(0, 2).map(g => ({ title: tidy(g && g.title, 70), bullets: uniq((Array.isArray(g && g.bullets) ? g.bullets : []).map(x => tidy(x, 160)).filter(Boolean)).slice(0, 3) })).filter(g => g.title && g.bullets.length);
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, 5).map(x => ({ tag: tidy(x && x.tag, 24), title: tidy(x && x.title, 70), text: tidy(x && x.text, 200) })).filter(x => x.title);
    const stat = s.stat && tidy(String(s.stat.v || ''), 10) && tidy(s.stat.l, 130) ? { v: tidy(String(s.stat.v), 10), l: tidy(s.stat.l, 130) } : null;
    let layout = LAYOUTS.includes(s.layout) ? s.layout : 'concept';
    let imageQuery = clean(s.imageQuery, 100);
    if (layout === 'comparison' && groups.length < 2) layout = 'concept';
    if ((layout === 'steps' || layout === 'timeline' || layout === 'terms') && steps.length < 3) layout = 'concept';
    if (layout === 'stat' && !stat) layout = 'concept';
    if (layout === 'review' && bullets.length < 2) layout = 'concept';
    if (layout === 'quote' && !(body || lead)) layout = 'concept';
    if (layout === 'image' && !imageQuery) layout = 'concept';
    if (!['cover', 'image', 'quote'].includes(layout)) imageQuery = '';
    return { layout, title, lead, body, bullets, groups, steps, stat, notes: clean(s.notes, 900), imageQuery, imageAlt: imageQuery ? clean(s.imageAlt, 60) : '', sources: cleanSources(s.sources) };
  });
  const coverRaw = raw.find(s => s.layout === 'cover') || raw[0];
  const agendaRaw = raw.find(s => s.layout === 'agenda');
  const content = raw.filter(s => s !== coverRaw && s !== agendaRaw && s.title);
  const outline = (Array.isArray(data.outline) ? data.outline : []).map(x => tidy(x, 90)).filter(Boolean).slice(0, 4);
  for (let i = 0; outline.length < 3 && i < content.length; i++) if (content[i].layout !== 'takeaway' && content[i].layout !== 'review') outline.push(content[i].title);
  const cover = Object.assign({}, coverRaw, { layout: 'cover', title: tidy(data.title, 120) || coverRaw.title || topic || 'Taqdimot', body: '', bullets: [], groups: [], steps: [], stat: null, imageQuery: coverRaw.imageQuery || clean(data.imageQuery, 100) || clean(data.topicEn, 100) });
  const agenda = { layout: 'agenda', title: 'Reja', lead: '', body: '', bullets: outline.slice(0, 4), groups: [], steps: [], stat: null, notes: '', imageQuery: '', imageAlt: '', sources: [] };
  let tk = content.find(s => s.layout === 'takeaway');
  const mid = content.filter(s => s !== tk);
  if (!tk) tk = mid.pop();
  if (!tk) throw new Error('Slides incomplete');
  Object.assign(tk, { layout: 'takeaway', body: '', imageQuery: '', imageAlt: '', stat: null });
  const slides = [cover, agenda].concat(mid).slice(0, count - 1).concat(tk);
  if (slides.length < 4) throw new Error('Slides incomplete');
  const titles = slides.slice(0, -1).map(s => s.title.toLowerCase());
  if (titles.includes(tk.title.toLowerCase()) || !tk.title) tk.title = 'Asosiy xulosalar';
  return slides;
}
async function userFromToken(token) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const u = await r.json(); return u && u.id ? u : null;
}

/* Auditoriya turlari ("maktab" olib tashlangan, "darslik" qo'shilgan) */
const AUD = {
  darslik: "DARSLIK: o'rta maxsus va oliy ta'lim darslik/ma'ruza darajasi. Mavzu darslikdagidek chuqur va izchil o'rgatiladi: atama kelib chiqishi, mexanizm, sabab-oqibat, olimlar va nazariyalar, tadqiqotlar, hayotiy va amaliy misollar. Akademik-ommabop, aniq va batafsil uslub",
  talaba: "talabalar: aniq atamalar, sabab-oqibat, qisqa tahlil, ilmiy asoslar",
  umumiy: "keng auditoriya: tushunarli, qiziqarli, atamalar qisqa izohlanadi"
};
function planPrompt({ topic, request, text, web, aud }) {
  return `Sen ilmiy muharrir va tadqiqotchisan. O'zbek lotinida yoz. Mavzu: ${topic || 'biriktirilgan materialdan aniqlang'}. Auditoriya: ${AUD[aud]}. Qo'shimcha istak: ${request || "yo'q"}.
Vazifa: shu mavzu bo'yicha taqdimot uchun ILMIY ASOS tayyorla (slaydlar keyingi bosqichda yoziladi).
${web ? "Avval browser_search bilan mavzuni qidir va kamida ikki ishonchli sahifada asosiy faktlar, sana va nomlarni tekshir; sources'ga faqat ochgan sahifalaringni qo'y." : "Faqat berilgan material va ishonchli umumiy bilimdan foydalan; tekshirilmagan sana, son yoki manbani to'qima."}
Talablar: 3-4 ta mantiqiy bo'lim (oddiydan murakkabga). Har bo'limga 4-6 ta aniq fakt: atama va uning ma'nosi, olim yoki maktab nomi, nazariya, tadqiqot yoki tajriba (kim, qachon, nima topdi), son, sabab-oqibat bog'lanishi. Har bo'limga bitta hayotiy, klinik yoki amaliy misol. Har bo'lim uchun eng mos ko'rinish (visual): timeline, stat, terms, quote, comparison, steps yoki none. Umumiy 4-6 ta kalit atama (term + 1-2 jumlalik aniq ta'rif). Faqat haqiqiy raqamlar (figures: v qisqa qiymat, l nimani bildirishi).
Faqat JSON: {"title":"...","topicEn":"inglizcha qisqa nom","outline":["...","...","..."],"sections":[{"name":"...","facts":["..."],"example":"...","visual":"..."}],"terms":[{"term":"...","def":"..."}],"figures":[{"v":"...","l":"..."}],"sources":[{"title":"...","url":"https://..."}]}

MATERIAL (bo'sh bo'lishi mumkin):
${(text || '').slice(0, 40000) || '(mavzu asosida)'}`;
}
function slidesPrompt({ count, topic, request, text, aud, plan }) {
  const darslik = aud === 'darslik';
  const bodyRule = darslik ? "70–100 so'z" : "40–60 so'z";
  const planTxt = plan ? JSON.stringify({ outline: plan.outline, sections: plan.sections, terms: plan.terms, figures: plan.figures }).slice(0, 12000) : '(reja yo\'q: mavzu bo\'yicha o\'zing ishonchli ilmiy asos tuz)';
  return `Sen darslik muallifi va taqdimot dizaynerisan. O'zbek lotinida yoz. Mavzu: ${topic || (plan && plan.title) || 'biriktirilgan materialdan aniqlang'}. Auditoriya: ${AUD[aud] || AUD.darslik}. Qo'shimcha istak: ${request || "yo'q"}. Aynan ${count} ta slayd tuz. Quyidagi ILMIY ASOSdan foydalan: faktlarni o'zgartirma, yangi sana yoki ism to'qima.

TUZILMA: 1) cover. 2) agenda ("Reja", bullets — 3–4 bo'lim nomi, outline bilan bir xil). 3) O'rtada bo'limlarni ochuvchi slaydlar${darslik ? " (oddiydan murakkabga; kirish → nazariya → misol)" : ''}. ${darslik && count >= 8 ? "Oxirdan oldingi slayd — review (3–4 ta o'zini tekshirish savoli). " : ''}Oxirgi slayd — takeaway (2–3 ta xulosa).

MATN QOIDALARI (juda muhim):
- Har slaydda BITTA asosiy g'oya. title 2–7 so'z. lead — shu g'oyaning mohiyatini ochuvchi bitta to'liq jumla (12–22 so'z).
- body — ${bodyRule}lik izchil tushuntirish matni (2–4 jumla emas, to'liq abzas): tushuncha nima, qanday ishlaydi, nega shunday (sabab-oqibat), kim va qachon o'rgangan, hayotiy misol. "X – bu Y" qolipida boshlama; ro'yxat emas, bog'langan matn bo'lsin. Har slaydda kamida bitta konkret narsa: olim, nazariya, tadqiqot, sana yoki son.
- bullets: 2–3 ta tezis, har biri "Qisqa sarlavha: 10–22 so'zli izoh" shaklida (ikki nuqta bilan). Sarlavha 1–4 so'z. Tire (–) bilan "Termin – izoh" yozma.
- QAT'IY TAQIQ: emoji, slayd raqami, "1-qadam" kabi raqamli prefiks, "bu slaydda", "muhim", AI haqida izoh, takroriy gap yoki sarlavha, so'zni defis bilan bo'lish, bolalarcha o'xshatish.
- layout turlari (har birida kerakli maydonlar): concept (title, lead, body, bullets); image (title, lead, body, imageQuery — aniq shaxs/joy/buyum uchun, katta rasm); quote (title = olim yoki nazariya nomi, lead = uning asosiy g'oyasi, body, imageQuery = "Ism Familiya portrait"); stat (title, lead, body, stat:{"v":"qisqa raqam, masalan 70%","l":"nimani bildirishi"} — faqat ASOSdagi haqiqiy raqam); timeline (title, lead, steps 3–5 ta: tag = yil yoki bosqich, title, text); terms (title, lead, steps 3–4 ta: title = termin, text = 20–35 so'zli aniq ta'rif); comparison (title, lead, groups 2 ta, har birida 2–3 bullet); steps (title, lead, steps 3–4 ta sabab-oqibat zanjiri: title, text); review (title, lead, bullets = savollar); takeaway (title, lead, bullets).
- Turli ko'rinishlardan foydalan: ketma-ket ikki slaydda bir xil layout bo'lmasin; kamida bitta timeline yoki terms, kamida bitta quote yoki image bo'lsin${darslik ? ", takeaway va review bundan mustasno" : ''}. Qolgan maydonlarni bo'sh qoldir ([] yoki "").
- imageQuery faqat cover, image va quote uchun: inglizcha 2–5 so'z, REAL va aniq narsa (masalan "Sigmund Freud portrait", "Registan Samarkand"). Mavhum so'z, MRT, molekula chizmasi, muqova, guruh fotosi bo'lmasin.
- notes: ma'ruzachiga 2–3 jumlalik izoh. sources: faqat haqiqiy https URL.

ILMIY ASOS:
${planTxt}

Faqat JSON, markdown ishlatma: {"title":"...","topicEn":"...","outline":["..."],"slides":[{"layout":"cover","title":"...","lead":"...","body":"","bullets":[],"groups":[],"steps":[],"stat":null,"notes":"","imageQuery":"","imageAlt":"","sources":[]}]}. slides massivida aynan ${count} ta element bo'lsin.

MATERIAL (bo'sh bo'lishi mumkin):
${(text || '').slice(0, 8000) || '(yo\'q)'}`;
}

async function groq(prompt, key, web, ms, big) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || 'openai/gpt-oss-20b'), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
  if (web) Object.assign(body, { max_completion_tokens: 7000, reasoning_effort: 'low', tool_choice: 'required', tools: [{ type: 'browser_search' }] });
  else Object.assign(body, { max_tokens: big ? 14000 : 7000, response_format: { type: 'json_object' } }, /gpt-oss/.test(body.model) ? { reasoning_effort: 'low' } : {});
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms)
  });
}
async function gemini(prompt, key, web, ms, big) {
  const model = process.env.GEMINI_SLIDES_MODEL || 'gemini-2.5-flash';
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.45, maxOutputTokens: big ? 14000 : 7000 } };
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
  const web = body.web !== false, aud = AUD[body.aud] ? body.aud : 'darslik';   // eski "maktab" ham darslikka o'tadi
  const count = Math.max(6, Math.min(12, Number(body.count) || 8));
  if (!topic && text.length < 80) return send(res, 400, { error: 'Taqdimot mavzusini yozing yoki kamida 80 belgili fayl biriktiring.' });
  if (!process.env.GEMINI_SLIDES_API_KEY && !process.env.GROQ_API_KEY) return send(res, 503, { error: 'Slayd AI kalitlari sozlanmagan.' });

  const now = Date.now(), previous = lastCall.get(user.id) || 0;
  if (now - previous < 12000) return send(res, 429, { error: 'Yangi taqdimot yaratishdan oldin biroz kuting.', retryAfter: Math.ceil((12000 - now + previous) / 1000) });
  lastCall.set(user.id, now);
  if (lastCall.size > 2000) for (const [k, v] of lastCall) if (now - v > 60000) lastCall.delete(k);

  const t0 = Date.now(), elapsed = () => Date.now() - t0;
  let lastStatus = 0, lastMsg = '';
  const note = (who, r, p) => { lastStatus = r.status; lastMsg = clean(p && p.error && p.error.message, 160); console.error('generate-slides:', who, r.status); };
  /* Bitta urinish: provayder + (internet) + vaqt chegarasi; muvaffaqiyatda parser natijasini qaytaradi */
  async function attempt(who, fn, parser, cap, deadline) {
    const ms = Math.min(cap, deadline - elapsed() - 800);
    if (ms < 4000) return null;
    try {
      const r = await fn(ms), p = await r.json().catch(() => ({}));
      if (!r.ok) { note(who, r, p); return null; }
      const raw = who === 'groq' ? (p.choices && p.choices[0] && p.choices[0].message && p.choices[0].message.content) : ((p.candidates && p.candidates[0] && p.candidates[0].content && p.candidates[0].content.parts) || []).map(x => x.text || '').join('');
      return parser(raw);
    } catch (e) { console.error('generate-slides:', who, 'failed', e && e.name, e && e.message); return null; }
  }
  const GK = process.env.GROQ_API_KEY, MK = process.env.GEMINI_SLIDES_API_KEY;
  try {
    /* 1-bosqich: reja va ilmiy faktlar */
    const pPrompt = planPrompt({ topic, request, text, web, aud });
    let plan = null, planWeb = false, provider = '';
    if (GK && web) { plan = await attempt('groq', ms => groq(pPrompt, GK, true, ms), parsePlan, 17000, PLAN_DEADLINE); if (plan) { planWeb = true; provider = 'groq'; } }
    if (!plan && GK) { plan = await attempt('groq', ms => groq(web ? pPrompt.replace(/Avval browser_search[^\n]*/, "Internet qidiruvi ishlamadi: ishonchli umumiy bilim bilan yoz, tekshirilmagan sanalarni to'qima.") : pPrompt, GK, false, ms), parsePlan, 10000, PLAN_DEADLINE); if (plan) provider = 'groq'; }
    if (!plan && MK) { plan = await attempt('gemini', ms => gemini(pPrompt, MK, web, ms), parsePlan, 12000, PLAN_DEADLINE); if (plan) { planWeb = web; provider = 'gemini'; } }

    /* 2-bosqich: slaydlar */
    const sPrompt = slidesPrompt({ count, topic, request, text, aud, plan });
    let data = null;
    if (GK) { data = await attempt('groq', ms => groq(sPrompt, GK, false, ms, true), parseSlides, 30000, BUDGET); if (data) provider = 'groq'; }
    if (!data && MK) { data = await attempt('gemini', ms => gemini(sPrompt, MK, false, ms, true), parseSlides, 30000, BUDGET); if (data) provider = 'gemini'; }
    if (!data) {
      lastCall.delete(user.id);
      const why = lastStatus === 429 ? ' AI kvotasi vaqtincha tugagan.' : lastStatus ? ' API statusi: ' + lastStatus + (lastMsg ? ' — ' + lastMsg : '') + '.' : ' AI javob bermadi yoki vaqt tugadi.';
      return send(res, 502, { error: 'Taqdimot yaratilmay qoldi.' + why + " Internetdan izlashni o'chirib, qayta urinib ko'ring.", retryAfter: 5 });
    }
    if (plan) { data.title = data.title || plan.title; data.topicEn = data.topicEn || plan.topicEn; data.outline = (data.outline && data.outline.length ? data.outline : plan.outline); }
    const slides = normalize(data, count, topic);
    const seen = new Set(), sources = [];
    cleanSources(plan && plan.sources).concat(...slides.map(s => s.sources || [])).forEach(x => { if (!seen.has(x.url)) { seen.add(x.url); sources.push(x); } });
    console.log('generate-slides: ok', provider, aud, slides.length, 'slides', plan ? 'plan' : 'noplan', elapsed(), 'ms');
    return send(res, 200, { title: tidy(data.title, 120) || topic || 'Taqdimot', topicEn: clean(data.topicEn, 100), slides, sources: sources.slice(0, 8), provider, webSearchRequested: web, webSearchUsed: planWeb });
  } catch (e) {
    lastCall.delete(user.id);
    console.error('generate-slides: error', e && e.name, e && e.message);
    return send(res, 502, { error: "Slayd tayyorlashda javob formati xatosi. Qayta urinib ko'ring." });
  }
};
