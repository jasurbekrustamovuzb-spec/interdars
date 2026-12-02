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
/* AI ba'zan satr o'rniga obyekt qaytaradi ({title,text}) — uni "Sarlavha: izoh" satriga aylantiradi */
function str(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join(' ');
  if (typeof v === 'object') {
    const h = str(v.title || v.head || v.name || v.term || v.h || ''), t = str(v.text || v.definition || v.def || v.description || v.body || v.t || '');
    if (h || t) return h && t ? h + ': ' + t : h || t;
    return Object.values(v).map(str).filter(Boolean).join(': ');
  }
  return '';
}
/* Matnni tozalaydi: emoji, "1-qadam"/"11-qadam" prefikslari, bezak belgilari, "Termin – izoh" qolipi */
function tidy(v, max) {
  return clean(str(v)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/【[^】]*】/g, '').replace(/\[\d+(?:\s*[,\-–]\s*\d+)*\]/g, '').replace(/†\s*L?\d+(?:-L?\d+)?/g, '')
    .replace(/^\s*(savol|xulosa|tezis|bosqich)\s*\d+\s*[:.\-–—]\s*/i, '')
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
const LABELS = { review: "O'zingni tekshir", takeaway: 'Asosiy xulosalar', agenda: 'Reja', cover: '' };
function normalize(data, count, topic, plan, material) {
  const figStr = JSON.stringify((plan && plan.figures) || []) + ' ' + String(material || '').slice(0, 20000);
  const placeOk = q => !/(samarkand|registan|tashkent|toshkent|uzbek|bukhara|khiva)/i.test(q) || /(samarqand|registon|toshkent|o.zbek|buxoro|xiva|samarkand|uzbek)/i.test(fold(topic) + ' ' + fold(String(material || '').slice(0, 3000)));
  const raw = data.slides.slice(0, count + 3).map(s => {
    s = s || {};
    const title = tidy(s.title, 110);
    let lead = tidy(s.lead, 230);
    if (lead.toLowerCase() === title.toLowerCase()) lead = '';
    const body = sentences(tidy(s.body, 1100), 1000);
    const bullets = uniq((Array.isArray(s.bullets) ? s.bullets : []).map(x => head2(tidy(x, 190))).filter(x => x && x.toLowerCase() !== title.toLowerCase() && x.toLowerCase() !== lead.toLowerCase())).slice(0, 4);
    const groups = (Array.isArray(s.groups) ? s.groups : []).slice(0, 2).map(g => ({ title: tidy(g && g.title, 70), bullets: uniq((Array.isArray(g && g.bullets) ? g.bullets : []).map(x => tidy(x, 160)).filter(Boolean)).slice(0, 3) })).filter(g => g.title && g.bullets.length);
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, 5).map(x => ({ tag: tidy(x && x.tag, 24), title: tidy(x && x.title, 70), text: tidy(x && x.text, 200) })).filter(x => x.title);
    let stat = s.stat && tidy(String(s.stat.v || ''), 10) && tidy(s.stat.l, 130) ? { v: tidy(String(s.stat.v), 10), l: tidy(s.stat.l, 130) } : null;
    if (stat) { const dg = stat.v.replace(/\D/g, ''); if (!dg || !figStr.includes(dg)) stat = null; }   // to'qilgan raqamlar o'tmaydi
    let layout = LAYOUTS.includes(s.layout) ? s.layout : 'concept';
    let imageQuery = clean(s.imageQuery, 100);
    if (imageQuery && !placeOk(imageQuery)) imageQuery = '';
    if (layout === 'comparison' && groups.length < 2) layout = 'concept';
    if ((layout === 'steps' || layout === 'timeline' || layout === 'terms') && steps.length < 3) layout = 'concept';
    if (layout === 'stat' && !stat) layout = 'concept';
    if (layout === 'review' && bullets.length < 2) layout = 'concept';
    if (layout === 'quote' && !(body || lead)) layout = 'concept';
    if (layout === 'image' && !imageQuery) layout = 'concept';
    if (['agenda', 'takeaway', 'review'].includes(layout)) imageQuery = '';
    const lab = LABELS[String(s.title || '').trim().toLowerCase()];
    const title2 = lab ? lab : title;
    return { layout, title: title2, lead, body, bullets, groups, steps, stat, notes: /slayd|slide/i.test(str(s.notes).slice(0, 90)) ? '' : clean(str(s.notes), 900), imageQuery, imageAlt: imageQuery ? clean(s.imageAlt, 60) : '', sources: cleanSources(s.sources) };
  });
  const coverRaw = raw.find(s => s.layout === 'cover') || raw[0];
  const agendaRaw = raw.find(s => s.layout === 'agenda');
  const content = raw.filter(s => s !== coverRaw && s.layout !== 'agenda' && !/^reja$/i.test(s.title) && s.title);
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
/* Til va mavzu nazorati: inglizcha yoki mavzudan chetga chiqqan javobni rad etadi */
const EN_WORDS = new Set(['the', 'and', 'of', 'to', 'is', 'in', 'that', 'for', 'with', 'as', 'are', 'this', 'by', 'from', 'which', 'was', 'be', 'on', 'it', 'an', 'or', 'can', 'has', 'have']);
function englishRatio(str) {
  const w = String(str || '').toLowerCase().match(/[a-z']+/g) || [];
  return w.length < 25 ? 0 : w.filter(x => EN_WORDS.has(x)).length / w.length;
}
const fold = x => String(x || '').toLowerCase().replace(/[ʻʼ’'`‘]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
function slidesText(slides) { return slides.map(s => [s.title, s.lead, s.body].concat(s.bullets || [], (s.steps || []).map(x => x.title + ' ' + x.text), (s.groups || []).map(g => g.title + ' ' + g.bullets.join(' '))).join(' ')).join(' '); }
function badSlides(slides, topic) {
  const all = slidesText(slides);
  if (englishRatio(all) > 0.07) return 'til';
  const stems = fold(topic).split(/[^a-z0-9]+/).filter(w => w.length >= 5).map(w => w.slice(0, 5));
  if (stems.length && !stems.some(st => fold(all).includes(st))) return 'mavzu';
  return '';
}
function planPrompt({ topic, request, text, web, aud }) {
  return `Sen ilmiy muharrir va tadqiqotchisan. O'zbek lotinida yoz. Mavzu: ${topic || 'biriktirilgan materialdan aniqlang'}. Auditoriya: ${AUD[aud]}. Qo'shimcha istak: ${request || "yo'q"}.
TIL: butun javob FAQAT o'zbek tilida (lotin yozuvi). Inglizcha manbalardan olingan ma'lumotni o'zbekchaga tarjima qilib yoz; ilmiy atamani o'zbekcha ayt, kerak bo'lsa inglizcha asl nomini qavsda bir marta ko'rsat. Inglizcha gap yozma. MAVZU: faqat berilgan mavzu haqida yoz, boshqa mavzuga chiqma.
Vazifa: shu mavzu bo'yicha taqdimot uchun ILMIY ASOS tayyorla (slaydlar keyingi bosqichda yoziladi).
${web ? "Avval browser_search bilan mavzuni qidir va kamida ikki ishonchli sahifada asosiy faktlar, sana va nomlarni tekshir; sources'ga faqat ochgan sahifalaringni qo'y." : "Faqat berilgan material va ishonchli umumiy bilimdan foydalan; tekshirilmagan sana, son yoki manbani to'qima."}
Faktlar to'liq va tushunarli o'zbekcha jumlalar bo'lsin; manba belgilari (【】, [1], L4-L9) yozma; sanani faqat tekshirib aniq topgan bo'lsang yoz. Talablar: 3-4 ta mantiqiy bo'lim (oddiydan murakkabga). Har bo'limga 4-6 ta aniq fakt: atama va uning ma'nosi, olim yoki maktab nomi, nazariya, tadqiqot yoki tajriba (kim, qachon, nima topdi), son, sabab-oqibat bog'lanishi. Har bo'limga bitta hayotiy, klinik yoki amaliy misol. Har bo'lim uchun eng mos ko'rinish (visual): timeline, stat, terms, quote, comparison, steps yoki none. Umumiy 4-6 ta kalit atama (term + 1-2 jumlalik aniq ta'rif). Faqat haqiqiy raqamlar (figures: v qisqa qiymat, l nimani bildirishi).
Faqat JSON: {"title":"...","topicEn":"inglizcha qisqa nom","outline":["...","...","..."],"sections":[{"name":"...","facts":["..."],"example":"...","visual":"..."}],"terms":[{"term":"...","def":"..."}],"figures":[{"v":"...","l":"..."}],"sources":[{"title":"...","url":"https://..."}]}

MATERIAL (bo'sh bo'lishi mumkin):
${(text || '').slice(0, 40000) || '(mavzu asosida)'}`;
}
/* Majburiy maket ketma-ketligi: slaydlar bir xil bo'lib qolmasligi uchun server belgilaydi */
function layoutPlan(count, aud) {
  const review = aud === 'darslik' && count >= 8;
  const pool = ['concept', 'quote', 'timeline', 'image', 'terms', 'comparison', 'steps', 'stat', 'concept', 'concept'];
  const n = Math.max(1, count - 3 - (review ? 1 : 0));
  const mid = []; for (let i = 0; i < n; i++) mid.push(pool[i] || 'concept');
  return ['cover', 'agenda'].concat(mid, review ? ['review'] : [], ['takeaway']);
}
function slidesPrompt({ count, topic, request, text, aud, plan, retry }) {
  const darslik = aud === 'darslik';
  const bodyRule = darslik ? "70–100 so'z" : "40–60 so'z";
  const planTxt = plan ? JSON.stringify({ outline: plan.outline, sections: plan.sections, terms: plan.terms, figures: plan.figures }).replace(/【[^】]*】/g, '').replace(/\[\d+\]/g, '').slice(0, 12000) : '(reja yo\'q: mavzu bo\'yicha o\'zing ishonchli ilmiy asos tuz)';
  return `Sen darslik muallifi va taqdimot dizaynerisan. O'zbek lotinida yoz. Mavzu: ${topic || (plan && plan.title) || 'biriktirilgan materialdan aniqlang'}. Auditoriya: ${AUD[aud] || AUD.darslik}. Qo'shimcha istak: ${request || "yo'q"}. Aynan ${count} ta slayd tuz. Quyidagi ILMIY ASOSdan foydalan: faktlarni o'zgartirma, yangi sana yoki ism to'qima.${retry ? ' DIQQAT: oldingi javob ' + (retry === 'til' ? 'inglizcha edi — endi faqat o\'zbekcha yoz.' : 'mavzudan chetga chiqqan edi — faqat "' + topic + '" haqida yoz.') : ''}

TIL: butun javob FAQAT o'zbek tilida (lotin yozuvi). Inglizcha manbalardan olingan ma'lumotni o'zbekchaga tarjima qilib yoz; ilmiy atamani o'zbekcha ayt, kerak bo'lsa inglizcha asl nomini qavsda bir marta ko'rsat. Inglizcha gap yozma. MAVZU: faqat berilgan mavzu haqida yoz, boshqa mavzuga chiqma.

MAJBURIY MAKET TARTIBI: ${layoutPlan(count, aud).map((l, i) => (i + 1) + ') ' + l).join('  ')}. Slaydlar shu tartibda va aynan shu layout bilan bo'lsin (agar stat uchun ASOSda haqiqiy raqam bo'lmasa, o'sha slaydni concept qil).
TUZILMA: 1) cover. 2) agenda ("Reja", bullets — 3–4 bo'lim nomi, outline bilan bir xil). 3) O'rtada bo'limlarni ochuvchi slaydlar${darslik ? " (oddiydan murakkabga; kirish → nazariya → misol)" : ''}. ${darslik && count >= 8 ? "Oxirdan oldingi slayd — review (3–4 ta o'zini tekshirish savoli). " : ''}Oxirgi slayd — takeaway (2–3 ta xulosa).

MATN QOIDALARI (juda muhim):
- Har slaydda BITTA asosiy g'oya. title 2–7 so'z. lead — shu g'oyaning mohiyatini ochuvchi bitta to'liq jumla (12–22 so'z).
- body — ${bodyRule}lik DARSLIK BOBIDEK tushuntirish abzasi: (1) tushunchaning aniq ta'rifi sodda tilda; (2) uning mohiyati va nega shunday ekani; (3) ish mexanizmi yoki sabab-oqibat zanjiri "chunki", "shuning uchun", "natijada" kabi bog'lovchilar bilan; (4) bitta konkret misol (olim, tadqiqot, tarixiy voqea yoki hayotiy holat); (5) bir jumlalik xulosa. Gaplar to'liq va tushunarli bo'lsin, qisqartma va tushunarsiz so'z qoldirma. QAVS ichida manba, sahifa yoki raqam belgisi ([1], 【】, L4-L9 kabi) yozma; qavsni faqat atamaning inglizcha asl nomi uchun ishlat. Sana, son yoki ismni faqat ILMIY ASOSda aniq berilgan bo'lsa yoz, o'zingdan to'qima. "X – bu Y" qolipida boshlama.
- bullets: har concept, stat va takeaway slaydida 2–3 ta tezis BO'LISHI SHART, har biri satr (obyekt emas), har biri "Qisqa sarlavha: 10–22 so'zli izoh" shaklida (ikki nuqta bilan). Sarlavha 1–4 so'z. Tire (–) bilan "Termin – izoh" yozma.
- QAT'IY TAQIQ: emoji, slayd raqami, "1-qadam" kabi raqamli prefiks, "bu slaydda", "muhim", AI haqida izoh, takroriy gap yoki sarlavha, so'zni defis bilan bo'lish, bolalarcha o'xshatish.
- layout turlari (har birida kerakli maydonlar): concept (title, lead, body, bullets); image (title, lead, body, imageQuery — aniq shaxs/joy/buyum uchun, katta rasm); quote (title = olim yoki nazariya nomi, lead = uning asosiy g'oyasi, body, imageQuery = "Ism Familiya portrait"); stat (title, lead, body, stat:{"v":"qisqa raqam, masalan 70%","l":"nimani bildirishi"} — faqat ASOSdagi haqiqiy raqam); timeline (title, lead, steps 3–5 ta: tag = yil yoki bosqich, title, text = 15–30 so'zli to'liq tushuntirish); terms (title, lead, steps 3–4 ta: title = termin, text = 20–35 so'zli aniq ta'rif); comparison (title, lead, groups 2 ta, har birida 2–3 bullet); steps (title, lead, steps 3–4 ta sabab-oqibat zanjiri: title, text); review (title, lead, bullets = savollar); takeaway (title, lead, bullets).
- Turli ko'rinishlardan foydalan: ketma-ket ikki slaydda bir xil layout bo'lmasin; kamida bitta timeline yoki terms, kamida IKKITA rasmli slayd (image yoki quote) bo'lsin${darslik ? ", takeaway va review bundan mustasno" : ''}. Qolgan maydonlarni bo'sh qoldir ([] yoki "").
- imageQuery cover, image, quote va imkon bo'lsa boshqa slaydlar uchun (agenda, review, takeaway'dan tashqari): inglizcha 2–5 so'z, shu slaydning o'z mavzusiga BEVOSITA bog'liq REAL va aniq narsa (olim portreti, tarixiy bino, asbob, hodisa). Mavzuga aloqasiz joy yoki shahar rasmini (masalan Samarqand, Toshkent) YOZMA, agar mavzu shu joy haqida bo'lmasa. Abstrakt mavzuda eng mashhur olim portretini yoki ramziy buyumni tanla (masalan shaxs uchun "Adam Smith portrait", bino uchun "Bank of England building"). Mavhum so'z, MRT, molekula chizmasi, muqova, guruh fotosi bo'lmasin.
- notes: ma'ruzachiga mazmuniy qo'shimcha (2–3 jumla); "bu slayd ..." kabi slayd haqida izoh yozma. sources: faqat haqiqiy https URL.

ILMIY ASOS:
${planTxt}

Faqat JSON, markdown ishlatma: {"title":"...","topicEn":"...","outline":["..."],"slides":[{"layout":"cover","title":"...","lead":"...","body":"","bullets":[],"groups":[],"steps":[],"stat":null,"notes":"","imageQuery":"","imageAlt":"","sources":[]}]}. slides massivida aynan ${count} ta element bo'lsin.

MATERIAL (bo'sh bo'lishi mumkin):
${(text || '').slice(0, 8000) || '(yo\'q)'}`;
}

async function groq(prompt, key, web, ms, big) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || (big ? 'openai/gpt-oss-120b' : 'openai/gpt-oss-20b')), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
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
    if (plan && englishRatio(JSON.stringify([plan.sections, plan.terms])) > 0.07) plan = null;   // inglizcha reja tashlanadi
    let data = null, slides = null, bad = '', retry = '';
    for (let round = 0; round < 2 && !slides; round++) {
      const sPrompt = slidesPrompt({ count, topic, request, text, aud, plan, retry });
      data = null;
      if (GK) { data = await attempt('groq', ms => groq(sPrompt, GK, false, ms, true), parseSlides, 30000, BUDGET); if (data) provider = 'groq'; }
      if (!data && MK) { data = await attempt('gemini', ms => gemini(sPrompt, MK, false, ms, true), parseSlides, 30000, BUDGET); if (data) provider = 'gemini'; }
      if (!data) break;
      try { const sl = normalize(data, count, topic, plan, text); bad = badSlides(sl, topic || (plan && plan.title) || ''); if (!bad) slides = sl; else { retry = bad; console.error('generate-slides: rad etildi:', bad); } } catch (e) { retry = ''; }
    }
    if (data && !slides && bad) { lastCall.delete(user.id); return send(res, 502, { error: bad === 'til' ? "AI taqdimotni inglizcha yozdi. Qayta urinib ko'ring." : "AI mavzudan chetga chiqdi. Mavzuni aniqroq yozib, qayta urinib ko'ring.", retryAfter: 5 }); }
    if (!data) {
      lastCall.delete(user.id);
      const why = lastStatus === 429 ? ' AI kvotasi vaqtincha tugagan.' : lastStatus ? ' API statusi: ' + lastStatus + (lastMsg ? ' — ' + lastMsg : '') + '.' : ' AI javob bermadi yoki vaqt tugadi.';
      return send(res, 502, { error: 'Taqdimot yaratilmay qoldi.' + why + " Internetdan izlashni o'chirib, qayta urinib ko'ring.", retryAfter: 5 });
    }
    if (plan) { data.title = data.title || plan.title; data.topicEn = data.topicEn || plan.topicEn; data.outline = (data.outline && data.outline.length ? data.outline : plan.outline); }
    if (!slides) slides = normalize(data, count, topic, plan, text);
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
