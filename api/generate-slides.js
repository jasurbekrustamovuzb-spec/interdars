/* InterDars — taqdimot matni. Groq asosiy, Gemini zaxira.
   Rasmlar bu yerda QIDIRILMAYDI (javob hajmi/vaqt limitidan oshmasligi uchun) — ular /api/slide-images orqali alohida olinadi. */
const MAX_TEXT = 100000;
const BUDGET = 55000;            // vercel.json: maxDuration 60
const lastCall = new Map();
const LAYOUTS = ['cover', 'agenda', 'concept', 'image', 'comparison', 'steps', 'timeline', 'cycle', 'matrix', 'quote', 'statistic', 'takeaway'];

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
function words(v) { return clean(v, 4000).split(/\s+/).filter(Boolean).length; }
function tidy(v, max) {
  return clean(String(v || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^\s*(slayd|slide)\s*\d+\s*[:.\-–—]\s*/i, '')
    .replace(/^\s*\d+\s*[.)\-–—]\s*(?=\S)/, '')
    .replace(/^\s*\d+\s*[.)\-–—]?\s*qadam\s*[:.)\-–—]?\s*/i, '')
    .replace(/^[\s•*·▪■●\-–—]+/, ''), max);
}
function parse(raw, planOnly) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('JSON missing');
  const data = JSON.parse(text.slice(a, b + 1));
  if (planOnly ? !Array.isArray(data.sections) : (!Array.isArray(data.slides) || data.slides.length < 3)) throw new Error(planOnly ? 'Plan missing' : 'Slides missing');
  if (!planOnly) {
    const lessons = data.slides.filter(s => s && !['cover', 'agenda', 'takeaway'].includes(s.layout));
    if (lessons.length < 3 || lessons.some(s => words(s.notes) < 30 || words(s.lead) < 9 || words(s.theory) < 2 || words(s.example) < 10)) throw new Error('Lesson content too brief');
  }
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
function normalize(data, count, topic) {
  const raw = data.slides.slice(0, count + 2).map(s => {
    s = s || {};
    const title = tidy(s.title, 120);
    let lead = tidy(s.lead, 220);
    if (lead.toLowerCase() === title.toLowerCase()) lead = '';
    const bullets = uniq((Array.isArray(s.bullets) ? s.bullets : []).map(x => tidy(x, 260)).filter(x => x && x.toLowerCase() !== title.toLowerCase() && x.toLowerCase() !== lead.toLowerCase())).slice(0, 3);
    const groups = (Array.isArray(s.groups) ? s.groups : []).slice(0, 2).map(g => ({ title: tidy(g && g.title, 70), bullets: uniq((Array.isArray(g && g.bullets) ? g.bullets : []).map(x => tidy(x, 150)).filter(Boolean)).slice(0, 3) })).filter(g => g.title && g.bullets.length);
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, 4).map(x => ({ title: tidy(x && x.title, 80), text: tidy(x && x.text, 230) })).filter(x => x.title);
    const quadrants = (Array.isArray(s.quadrants) ? s.quadrants : []).slice(0, 4).map(x => ({ title: tidy(x && x.title, 70), text: tidy(x && x.text, 170) })).filter(x => x.title);
    let layout = LAYOUTS.includes(s.layout) ? s.layout : 'concept';
    if (layout === 'comparison' && groups.length < 2) layout = 'concept';
    if (['steps', 'timeline', 'cycle'].includes(layout) && steps.length < 3) layout = 'concept';
    if (layout === 'comparison' && groups.some(g => g.bullets.length < 2)) layout = 'concept';
    if (layout === 'matrix' && quadrants.length < 4) layout = 'concept';
    const scholar = ['Sigmund Freud', 'Wilhelm Wundt', 'William James', 'Ivan Pavlov', 'B. F. Skinner', 'Jean Piaget', 'Abraham Maslow', 'Carl Rogers'].find(name => (title + ' ' + s.theory).toLowerCase().includes(name.toLowerCase()));
    const imageQuery = ['cover', 'image', 'concept'].includes(layout) ? (clean(s.imageQuery, 100) || (scholar ? scholar + ' portrait' : '')) : '';
    return { layout, title, lead, explanation: tidy(s.explanation, 1200), theory: tidy(s.theory, 160), example: tidy(s.example, 260), bullets, groups, steps, quadrants,
      quote: tidy(s.quote, 420), quoteAuthor: tidy(s.quoteAuthor, 120), statValue: tidy(s.statValue, 32), statLabel: tidy(s.statLabel, 140), statContext: tidy(s.statContext, 260),
      notes: clean(s.notes, 1800), imageQuery, imageAlt: imageQuery ? clean(s.imageAlt, 60) : '', sources: cleanSources(s.sources) };
  });
  const coverRaw = raw.find(s => s.layout === 'cover') || raw[0];
  const agendaRaw = raw.find(s => s.layout === 'agenda');
  const content = raw.filter(s => s !== coverRaw && s !== agendaRaw && s.title);
  const outline = (Array.isArray(data.outline) ? data.outline : []).map(x => tidy(x, 90)).filter(Boolean).slice(0, 4);
  for (let i = 0; outline.length < 3 && i < content.length; i++) if (content[i].layout !== 'takeaway') outline.push(content[i].title);
  const cover = Object.assign({}, coverRaw, { layout: 'cover', title: topic || tidy(data.title, 120) || coverRaw.title || 'Taqdimot', bullets: [], groups: [], steps: [], imageQuery: coverRaw.imageQuery || clean(data.imageQuery, 100) });
  const agenda = { layout: 'agenda', title: 'Reja', lead: '', explanation: '', theory: '', example: '', bullets: outline.slice(0, 4), groups: [], steps: [], quadrants: [], notes: '', imageQuery: '', imageAlt: '', sources: [] };
  const slides = [cover, agenda].concat(content).slice(0, count);
  if (slides.length < 4) throw new Error('Slides incomplete');
  const last = slides[slides.length - 1];
  last.layout = 'takeaway'; last.imageQuery = ''; last.imageAlt = '';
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
  darslik: "darslik darajasida o'qitish: tayanch tushuncha, mexanizm, ilmiy yondashuv va sabab-oqibatni bosqichma-bosqich tushuntir; kattalar hayotiga mos misol keltir",
  talaba: "talabalar: aniq ilmiy atamalar, nazariyalar, dalillar va sabab-oqibat tahlili; akademik-ommabop bayon",
  umumiy: "keng auditoriya: ilmiy jihatdan ishonchli, izchil va tushunarli tushuntirish; atamani ilk bor ishlatganda izohla"
};
function planPrompt({ topic, text, request, aud, web }) {
  return `Sen akademik muharrirsan. Mavzu: ${topic || 'materialdan aniqlanadi'}. Bu foydalanuvchi tanlagan ASOSIY MAVZU: uni boshqa mavzu bilan almashtirma va bitta kichik nazariyani butun taqdimot mavzusi qilib olma. Agar mavzu keng bo'lsa, muhim bo'limlarni muvozanatli qamrab ol; masalan “psixologiya” bo'lsa, faqat operant o'rganishga toraytirma. Auditoriya: ${AUD[aud]}. Istak: ${request || 'yo‘q'}. O'zbek lotinida ixcham JSON o'quv reja tuz: 3–5 bo'lim. Har bo'limda asosiy da'vo, tushuntirilishi lozim mexanizm va sabab-oqibat, mavzuga mos olim/nazariya/tadqiqot, kattalar hayotidan misol va eng mos ko'rinish (photo, diagram yoki typography) bo'lsin. Noto'g'ri soddalashtirma; ilmiy bahsli yoki tarixan eskirgan qarashlarni zamonaviy konsensus deb bermagin. Aniq bo'lmagan raqam/manbani to'qima.
${web ? "browser_search bilan ishonchli darslik, universitet yoki peer-reviewed manbalarni qidirib asosiy da'volarni tekshir. sources faqat ochilgan https sahifalar bo'lsin." : "Faqat biriktirilgan matn va ishonchli umumiy bilimdan foydalan. Hech qanday havola yoki tadqiqot natijasini to'qima."}
JSON shakli: {"topicEn":"...","outline":["..."],"sections":[{"claim":"...","mechanism":"...","theory":"...","example":"...","visual":"photo|diagram|typography","imageQuery":"aniq nomlangan shaxs/buyum/sahna bo'lsa 2–5 inglizcha so'z, aks holda bo'sh","sources":[{"title":"...","url":"https://..."}]}]}
MATERIAL: ${text || '(mavzuni ishonchli bilim asosida rejalashtir)'}`;
}
function promptFor({ count, topic, request, text, aud, plan }) {
  return `Sen professional darslik muallifi va taqdimot dizaynerisan. O'zbek lotinida yoz. Mavzu: ${topic || 'materialdan aniqlanadi'}. Bu foydalanuvchi tanlagan ASOSIY MAVZU va butun taqdimotning doirasi: uni boshqa mavzu bilan ALMASHTIRMA; masalan, “psixologiya” so'ralganda operant o'rganishni butun taqdimot deb berma. Sarlavhani aynan foydalanuvchi mavzusiga teng qo'y: ${topic || '(mavzuni materialdan ol)'}. Keng mavzuni o'zaro bog'liq bo'limlarga ajratib muvozanatli o'rgat. Auditoriya: ${AUD[aud] || AUD.darslik}. Istak: ${request || 'yo‘q'}. Aynan ${count} slayd tuz.
Oldindan rejalash va tekshirilgan manbalar: ${JSON.stringify(plan)}
TUZILMA: cover, Reja, reja bo'limlarini to'liq o'rgatuvchi mavzuli slaydlar va takeaway. Mavzuli slaydlar soni yetarli bo'lsin; Reja bandlari keyingi mazmunga aynan mos kelsin.
MATN VA ILMIY SIFAT:
- Har mavzuli slaydda bitta asosiy fikr. lead 12–22 so'zli to'liq tushuntirish bo'lsin.
- bullets 2–3 ta kengaytirilgan tezisdan iborat bo'lsin, har biri 12–24 so'zda mexanizm, sabab-oqibat yoki muhim farqni ochsin.
- Har mavzuli slaydda theory maydoni: mavzuga mos olim, yondashuv, nazariya, darslik yoki tadqiqot va uning izohga aloqasi. Uydirma olim/manba ishlatma.
- example: kattalar hayoti, klinik yoki ijtimoiy vaziyatdan aniq, 15–30 so'zli misol. Bolalarcha misol ishlatma.
- notes: 40–60 so'zli batafsil o'qituvchi izohi. Atama, mexanizm, sabab-oqibat va noto'g'ri talqin qilmaslik uchun zarur cheklovni izchil tushuntir. 30 so'zdan qisqa izoh yoki mazmunsiz umumiy jumla qabul qilinmaydi.
- Tabiiy o'zbekcha yoz. "X – bu Y" qolipi, noqulay tarjima, emoji, nuqtali ro'yxat, takroriy jumla, bezak so'zi va slayd raqamini matnga yozma. Qadam raqami maketda alohida ko'rinsin, title ichida emas.
DIZAYN VA MAZMUNGA MOS MAKET:
- 12 maket: cover, agenda, concept, image, comparison, steps, timeline, cycle, matrix, quote, statistic, takeaway. Har slaydda mazmunni eng aniq ko'rsatadigan maketni tanla va ketma-ket takrorlama.
- timeline/cycle/steps uchun 3–4 steps; comparison uchun 2 groups; matrix uchun 4 quadrants. quote faqat haqiqiy, tekshirilgan so'zma-so'z iqtibos; statistic faqat manbada tekshirilgan qiymat bilan.
- AI vizual turini mazmunga qarab tanlaydi. Taqdimot davomida kamida 2 ta real foto kerak bo'ladigan slayd tanla: mavzuga aloqador olim portreti, asbob yoki aniq real sahna. Ular uchun layout concept/image va aniq, inglizcha 2–5 so'zli imageQuery ber. Boshqa mavzuli slaydlarda kod chizadigan diagramma yoki tipografik kompozitsiya tanla. Tasodifiy portret, noma'lum aktyor, MRT/KT, molekula, muqova yoki aloqasiz guruh fotosini so'rama.
- sources faqat rejada haqiqatan ochilgan https manbalar. Manbani matn ichiga tiqma; notes ichida tegishli slaydga yoz.
Faqat JSON qaytar, markdown yo'q: {"title":"...","topicEn":"...","outline":["..."],"slides":[{"layout":"cover","title":"...","lead":"...","explanation":"...","theory":"...","example":"...","bullets":[],"groups":[],"steps":[],"quadrants":[],"quote":"","quoteAuthor":"","statValue":"","statLabel":"","statContext":"","notes":"","imageQuery":"","imageAlt":"","sources":[]}]}. slides massivida aynan ${count} element, barcha maydonlar bo'lsin.
MATERIAL: ${text || '(mavzu va tekshirilgan reja asosida to\'liq tushuntir)'}`;
}
async function groq(prompt, key, web, ms, maxTokens) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || 'openai/gpt-oss-20b'), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
  if (web) Object.assign(body, { max_completion_tokens: maxTokens || 9000, reasoning_effort: 'low', tool_choice: 'required', tools: [{ type: 'browser_search' }] });
  else Object.assign(body, { max_tokens: maxTokens || 9000, response_format: { type: 'json_object' } }, /gpt-oss/.test(body.model) ? { reasoning_effort: 'low' } : {});
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms)
  });
}
async function gemini(prompt, key, web, ms) {
  const model = process.env.GEMINI_SLIDES_MODEL || 'gemini-2.5-flash';
  const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.45, maxOutputTokens: 9000 } };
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
  let plan = null, data = null, provider = '', webSearchUsed = false, planSearchUsed = false, lastStatus = 0, lastMsg = '';
  const note = (who, r, p) => { lastStatus = r.status; lastMsg = clean(p && p.error && p.error.message, 160); console.error('generate-slides:', who, r.status); };
  async function attempt(who, fn, web2, cap, planOnly) {
    const ms = Math.min(cap, left() - 1500);
    if (ms < 5000) return false;
    try {
      const r = await fn(ms), p = await r.json().catch(() => ({}));
      if (!r.ok) { note(who, r, p); return false; }
      const raw = who === 'groq' ? (p.choices && p.choices[0] && p.choices[0].message && p.choices[0].message.content) : ((p.candidates && p.candidates[0] && p.candidates[0].content && p.candidates[0].content.parts) || []).map(x => x.text || '').join('');
      data = parse(raw, planOnly); provider = who; webSearchUsed = web2; return true;
    } catch (e) { console.error('generate-slides:', who, 'failed', e && e.name, e && e.message); return false; }
  }
  try {
    if (process.env.GROQ_API_KEY) {
      const researchPrompt = planPrompt({ topic, text, request, aud, web });
      if (await attempt('groq', ms => groq(researchPrompt, process.env.GROQ_API_KEY, web, ms, 3600), web, web ? 13000 : 7000, true)) {
        plan = data; planSearchUsed = webSearchUsed; data = null;
      } else {
        plan = { outline: [], sections: [], note: 'Research unavailable. Use established knowledge, avoid invented citations and measurements.' };
      }
      const lessonPrompt = promptFor({ count, topic, request, text, aud, plan });
      await attempt('groq', ms => groq(lessonPrompt, process.env.GROQ_API_KEY, false, ms, 14000), false, 33000);
    }
    if (!data && process.env.GEMINI_SLIDES_API_KEY) {
      plan = plan || { outline: [], sections: [], note: 'Research unavailable. Use established knowledge and avoid invented citations.' };
      await attempt('gemini', ms => gemini(promptFor({ count, topic, request, text, aud, plan }), process.env.GEMINI_SLIDES_API_KEY, false, ms), false, 9000);
    }
    if (!data) {
      lastCall.delete(user.id);
      const why = lastStatus === 429 ? ' AI kvotasi vaqtincha tugagan.' : lastStatus ? ' API statusi: ' + lastStatus + (lastMsg ? ' — ' + lastMsg : '') + '.' : ' AI javob bermadi yoki vaqt tugadi.';
      return send(res, 502, { error: 'Taqdimot yaratilmay qoldi.' + why + " Internetdan izlashni o'chirib, qayta urinib ko'ring.", retryAfter: 5 });
    }
    const slides = normalize(data, count, topic);
    const seen = new Set(), sources = [];
    slides.forEach(s => (s.sources || []).forEach(x => { if (!seen.has(x.url)) { seen.add(x.url); sources.push(x); } }));
    console.log('generate-slides: ok', provider, slides.length, 'slides', Date.now() - t0, 'ms');
    return send(res, 200, { title: topic || tidy(data.title, 120) || 'Taqdimot', topicEn: clean(data.topicEn, 100), slides, sources: sources.slice(0, 8), provider, webSearchRequested: web, webSearchUsed: planSearchUsed });
  } catch (e) {
    lastCall.delete(user.id);
    console.error('generate-slides: error', e && e.name, e && e.message);
    return send(res, 502, { error: "Slayd tayyorlashda javob formati xatosi. Qayta urinib ko'ring." });
  }
};

