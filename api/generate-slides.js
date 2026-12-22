/* Metodify — taqdimot matni. Groq asosiy, Gemini zaxira.
   Rasmlar bu yerda QIDIRILMAYDI (javob hajmi/vaqt limitidan oshmasligi uchun) — ular /api/slide-images orqali alohida olinadi. */
const MAX_TEXT = 100000;
const BUDGET = 56000;            // vercel.json: maxDuration 60
const lastCall = new Map();
const LAYOUTS = ['cover', 'agenda', 'term', 'concept', 'stat', 'timeline', 'steps', 'map', 'comparison', 'matrix', 'image', 'table', 'chart', 'takeaway'];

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
function clean(v, max) {
  if (typeof v !== 'string') return '';
  const t = v.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max), i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '), cut.lastIndexOf(' '));
  return (i > max * 0.6 ? cut.slice(0, i) : cut).replace(/[\s,;:\-–—]+$/, '');
}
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

function cleanTable(t) {
  if (!t || typeof t !== 'object') return null;
  const head = (Array.isArray(t.head) ? t.head : []).map(x => tidy(str(x), 40)).slice(0, 4);
  if (head.length < 2) return null;
  const rows = (Array.isArray(t.rows) ? t.rows : []).map(r => (Array.isArray(r) ? r : []).slice(0, head.length).map(x => tidy(str(x), 70)))
    .filter(r => r.some(Boolean)).map(r => { while (r.length < head.length) r.push(''); return r; }).slice(0, 5);
  return rows.length >= 2 ? { head, rows } : null;
}
function cleanChart(c) {
  if (!c || typeof c !== 'object') return null;
  const labels = (Array.isArray(c.labels) ? c.labels : []).map(x => tidy(str(x), 22)).slice(0, 7);
  if (labels.length < 3) return null;
  const series = (Array.isArray(c.series) ? c.series : []).slice(0, 3).map(sr => {
    const v = (Array.isArray(sr && sr.values) ? sr.values : []).slice(0, labels.length).map(x => Number(String(x).replace(',', '.')));
    return { name: tidy(sr && sr.name, 30), values: v };
  }).filter(sr => sr.values.length === labels.length && sr.values.every(n => isFinite(n)));
  if (!series.length) return null;
  const kind = c.kind === 'line' ? 'line' : 'bar';
  return { kind, labels, series, unit: tidy(c.unit, 30), note: tidy(c.note, 80) };
}
/* Rasmli slaydlar soni: ~35% (10 slaydda 3-4 ta). AI kam rasm so'ragan bo'lsa, mos slaydlarga qo'shiladi. */
function ensureImages(slides, topic, data) {
  const n = slides.length, target = Math.min(5, Math.max(3, Math.round(n * 0.35)));
  const fallback = clean(data && data.topicEn, 100) || clean(data && data.imageQuery, 100);
  const canShow = s => s.layout === 'concept' || s.layout === 'image';
  const mid = slides.map((s, i) => i).filter(i => i > 1 && i < n - 1);
  if (slides[0] && !slides[0].imageQuery && fallback) slides[0].imageQuery = fallback;
  // 1) AI rasm so'ragan, lekin rasm ko'tarmaydigan layout (term, stat, steps...) — "image" ga o'tkaziladi
  mid.forEach(i => { const s = slides[i]; if (s.imageQuery && (s.layout === 'term' || s.layout === 'stat')) { s.layout = 'image'; if (!s.bullets.length) s.bullets = toBullets(s); } });
  let have = slides.filter((s, i) => i < n - 1 && s.imageQuery && (s.layout === 'cover' || canShow(s))).length;
  if (have >= target) return;
  // 2) hali yetmasa: rasm so'ralmagan concept/image slaydlarga mavzu so'rovi beriladi (teng oraliqda)
  const cand = mid.filter(i => canShow(slides[i]) && !slides[i].imageQuery);
  const need = target - have, step = cand.length / Math.max(1, need);
  for (let k = 0; k < need && cand.length; k++) {
    const i = cand[Math.min(cand.length - 1, Math.floor(k * step + step / 2))];
    if (slides[i].imageQuery) continue;
    slides[i].imageQuery = clean(slides[i].imageAlt, 100) || fallback;
    if (slides[i].imageQuery) have++;
  }
  // 3) yana yetmasa: term/steps/comparison slaydlardan birini "image" qilib, ularga ham so'rov beriladi
  if (have < target && fallback) {
    mid.filter(i => (slides[i].layout === 'term') && !slides[i].imageQuery).forEach(i => {
      if (have >= target) return;
      const s = slides[i]; s.layout = 'image'; s.imageQuery = clean(s.imageAlt, 100) || fallback; if (!s.bullets.length) s.bullets = toBullets(s); have++;
    });
  }
}
function normalize(data, count, topic) {
  const raw = data.slides.slice(0, count + 2).map(s => {
    s = s || {};
    let layout = LAYOUTS.includes(s.layout) ? s.layout : 'concept';
    const title = tidy(s.title, 120);
    let lead = tidy(str(s.lead), 300);
    if (lead.toLowerCase() === title.toLowerCase()) lead = '';
    const bullets = uniq((Array.isArray(s.bullets) ? s.bullets : []).map(x => tidy(str(x), 230)).filter(x => x && x.toLowerCase() !== title.toLowerCase() && x.toLowerCase() !== lead.toLowerCase())).slice(0, 4);
    const maxG = layout === 'matrix' ? 4 : 2;
    const groups = (Array.isArray(s.groups) ? s.groups : []).slice(0, maxG).map(g => ({ title: tidy(g && g.title, 70), bullets: uniq((Array.isArray(g && g.bullets) ? g.bullets : []).map(x => tidy(str(x), 200)).filter(Boolean)).slice(0, layout === 'matrix' ? 2 : 3) })).filter(g => g.title && g.bullets.length);
    const maxS = layout === 'timeline' ? 5 : 4;
    const steps = (Array.isArray(s.steps) ? s.steps : []).slice(0, maxS).map(x => ({ title: layout === 'timeline' ? clean(x && x.title, 40) : tidy(x && x.title, 70), text: tidy(str(x && x.text), 180) })).filter(x => x.title);
    const st = s.stat && typeof s.stat === 'object' ? { value: clean(String(s.stat.value || ''), 24), label: tidy(str(s.stat.label), 90) } : null;
    const example = tidy(str(s.example), 300), center = tidy(s.center, 50);
    const table = cleanTable(s.table), chart = cleanChart(s.chart);
    const o = { layout, title, lead, bullets, groups, steps, example, center, table, chart, stat: st && st.value ? st : null, notes: clean(s.notes, 1200), imageQuery: clean(s.imageQuery, 100), imageAlt: clean(s.imageAlt, 60), sources: cleanSources(s.sources) };
    if (layout === 'table' && !table) layout = groups.length >= 2 ? 'comparison' : 'concept';
    if (layout === 'chart' && !chart) layout = 'concept';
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
  const blank = { bullets: [], groups: [], steps: [], example: '', center: '', stat: null, table: null, chart: null };
  const cover = Object.assign({}, coverRaw, blank, { layout: 'cover', title: tidy(data.title, 120) || coverRaw.title || topic || 'Taqdimot', imageQuery: coverRaw.imageQuery || clean(data.imageQuery, 100) || clean(data.topicEn, 100) });
  const agenda = Object.assign({}, blank, { layout: 'agenda', title: 'Reja', lead: '', bullets: outline.slice(0, 4), notes: '', imageQuery: '', imageAlt: '', sources: [] });
  const slides = [cover, agenda].concat(content).slice(0, count);
  if (slides.length < 4) throw new Error('Slides incomplete');
  const last = slides[slides.length - 1];
  Object.assign(last, { layout: 'takeaway', imageQuery: '', imageAlt: '', stat: null });
  ensureImages(slides, topic, data);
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

const STYLE = "aniq, sodda va professional: oliy ta'lim va keng auditoriya uchun mos, bolalarcha emas, lekin murakkab ham emas";
const nz = v => String(v || '').toLowerCase().replace(/[’'ʻʼ`‘]/g, '').replace(/[^\p{L}\p{N} ]/gu, ' ');
const GENERIC = new Set(['turla', 'shakl', 'vazif', 'maqsa', 'haqid', 'tushu', 'asosl', 'mohiy', 'ahami', 'xusus', 'tavsi', 'tarif', 'taqdi', 'mavzu', 'dolza', 'tahli', 'rivoj', 'tuzil', 'mazmu']);
function stems(v) { return [...new Set(nz(v).split(/\s+/).filter(w => w.length >= 4).map(w => w.slice(0, 5)))]; }
/* Slaydlar kiritilgan mavzuning o'zi haqidami? Mavzu so'zlari kamida 60% mazmun slaydida uchrashi kerak. */
function onTopic(data, topic) {
  let st = stems(topic); const strong = st.filter(x => !GENERIC.has(x)); if (strong.length) st = strong;
  if (!st.length) return true;
  const sl = (data.slides || []).filter(s => s && s.layout !== 'cover' && s.layout !== 'agenda');
  if (!sl.length) return false;
  const hit = sl.filter(s => { const t = nz(JSON.stringify([s.title, s.lead, s.bullets, s.steps, s.groups, s.example, s.center])); return st.some(x => t.includes(x)); }).length;
  return hit >= Math.ceil(sl.length * 0.6);
}
function promptFor({ count, topic, request, text, web, aud }) {
  const T = topic || 'biriktirilgan materialdan aniqlang';
  return `Sen mavzu bo'yicha tajribali mutaxassis va ma'ruzachisan. Tinglovchilar o'qib mavzuni to'liq tushunib oladigan taqdimot tuzasan. O'zbek lotinida yoz.
MAVZU: "${T}"
Uslub: ${STYLE}.
Foydalanuvchining qo'shimcha istagi (albatta bajar): ${request || "yo'q"}.
Aynan ${count} ta slayd tuz.

1) ASOSIY QOIDA — FAQAT SHU MAVZU:
- Taqdimot aynan "${T}" haqida. Unga o'xshash, yaqin yoki kengroq mavzuni yozma. Har bir slayd shu mavzuning o'zini tushuntirsin.
- Avval mavzu nomidagi har bir so'zni o'zing tahlil qil: nima haqida, qaysi soha, tinglovchi nimani bilib olishi kerak. Mavzuning o'z so'zlaridan chiqib tushuntir (masalan, mavzuda "turlari" yoki "shakllari" bo'lsa, aynan shularni ochib ber).
- Mavzuga bevosita tegishli bo'lmagan olim, nazariya, tadqiqot, kitob, maqola, rassom va ularning tarjimai holini yozma. Olim yoki shaxsni faqat mavzu aynan uning ishi bo'lsa va tushuntirish uchun shart bo'lsa ayt.
- Faqat ishonchli, tekshirilgan ma'lumot yoz. Aniq bilmagan yil, raqam, ism va nomni YOZMA. Hech narsani to'qima.

2) TIL VA USLUB:
- Sodda, ravon o'zbek tili. Qisqa gaplar (har bir gap 15 so'zgacha). Murakkab atamani birinchi uchratganda oddiy so'z bilan izohla.
- MAKTAB MAVZUSI YO'Q: maktab, sinf, o'quvchi, dars, ta'lim, o'qish-o'rganish jarayoni haqida gapirma; bolalarcha yoki o'quv-uslubiy ohang ishlatma. Faqat mavzuning o'zi haqida yoz.
- Inglizcha so'z, jumla, ism va nomlarni yozma (atamaning xalqaro nomi kerak bo'lsa, faqat bir marta qavs ichida). Bu qoida "topicEn" va "imageQuery" maydonlariga tegmaydi.
- Misollar mavzuga mos real, aniq va iloji boricha O'zbekistonga yaqin bo'lsin (iqtisodiyot, bozor, tabiat, ishlab chiqarish, madaniyat va hokazo mavzuga qarab).
- Har slayd boshqasini takrorlamasin. "Bu slaydda", "muhim", AI haqida izoh, emoji, slayd raqami, "1-qadam" kabi prefikslar yozma. Matnda so'zni defis bilan bo'lib yozma.
- bullets, groups.bullets, steps.text faqat oddiy satr (string).

3) TUZILMA (mavzu turiga moslab, ketma-ket; mavzuda bo'lmagan qismni tashlab ket, to'qima):
- cover — mavzu nomi va bir jumlalik mohiyati.
- DOLZARBLIK slaydi (layout "concept", title "Mavzuning dolzarbligi" yoki unga o'xshash): nega bu mavzu muhim, hayotda, amaliyotda va kasbda qanday ahamiyati bor, 2–3 qisqa fikr.
- agenda ("Reja") — 3–4 sodda bo'lim nomi, outline bilan bir xil. Reja bo'limlari oddiy savol yoki qisqa ibora bo'lsin ("Bu nima?", "Turlari", "Vazifasi").
- Keyin mavzuni o'rgatuvchi slaydlar shu tartibda: NIMA (ta'rif va mohiyati, so'zma-so'z ma'nosi bo'lsa ayt) → tarkibi yoki asosiy belgilari → TURLARI → SHAKLLARI → VAZIFASI VA MAQSADI → QANDAY ISHLAYDI yoki QO'LLANILISHI → MISOLLAR.
  Mavzu jarayon bo'lsa — bosqichlarini; shaxs yoki voqea bo'lsa — kim/nima, qachon, nima uchun muhim, natijasi; qoida yoki qonun bo'lsa — mazmuni, qo'llanishi, misoli.
- Oxirgi — takeaway: aynan shu mavzu bo'yicha xulosa.
Slaydlar soni ${count} ta bo'lsa, shu qismlarni siqib yoki kengaytirib moslashtir.

4) LAYOUTLAR va maydonlar (har slaydda faqat o'ziga tegishlisini to'ldir, qolganini bo'sh qoldir). Slaydda matn kam bo'lsin: tinglovchi o'qib charchamasin.
- cover: title (mavzu nomi), lead (15–25 so'z: mohiyati va ahamiyati).
- agenda: bullets — 3–4 bo'lim nomi.
- term (asosiy atama/ta'rif): title = atama, lead = 20–30 so'zli sodda ta'rif, bullets = 2–3 ta "Sarlavha: 10–16 so'zli izoh", example = 15–25 so'zli oddiy misol.
- concept (asosiy tushuntirish): title = 3–7 so'zli sarlavha, lead = 15–25 so'zli izoh, bullets = 3 ta "Sarlavha: 10–18 so'zli izoh", imageQuery (kerak bo'lsa).
- steps (jarayon): title, lead (bir jumla), steps = 3–4 ta {"title":"2–4 so'z","text":"12–20 so'z"}.
- map (tushunchalar xaritasi): title, center = markaziy tushuncha (1–3 so'z), steps = aynan 4 ta {"title":"1–3 so'z","text":"8–14 so'z"}.
- comparison: title, lead (bir jumla), groups = 2 ta {"title":"...","bullets":["Belgi: 8–14 so'z" x3]}.
- matrix (4 tur/yo'nalish): title, lead (bir jumla), groups = aynan 4 ta {"title":"...","bullets":["12–20 so'zli matn"]}.
- stat: faqat mavzuda haqiqiy, aniq raqam yoki sana bo'lsa. stat = {"value":"...","label":"3–7 so'z"}, title, lead (20 so'z), bullets = 2 ta "Sarlavha: 10–16 so'z".
- timeline: faqat mavzuda haqiqiy tarixiy bosqichlar bo'lsa. title, steps = 4–5 ta {"title":"yil yoki davr","text":"10–18 so'z"}.
- table (taqqoslash jadvali yoki turlar/belgilar jadvali): title, lead (bir jumla), table = {"head":["Ustun 1","Ustun 2","Ustun 3"],"rows":[["...","...","..."],["...","...","..."]]} — 2–4 ustun, 2–5 qator, har katak 1–8 so'z. Mavzuning turlari, belgilari yoki farqlarini jadvalda ko'rsatish uchun.
- chart (grafik): title, lead (bir jumla), chart = {"kind":"bar" yoki "line","labels":["...","...","..."],"series":[{"name":"...","values":[1,2,3]}],"unit":"birlik","note":"Tushuntiruvchi sxema"}. 3–7 ta label, 1–3 qator (series), har series values soni labels soniga teng. Faqat aniq bilgan haqiqiy raqamlar uchun yoki tushuntiruvchi sxema (masalan talab va taklif: narx oshsa talab kamayadi, taklif oshadi; labels = narx darajalari) uchun ishlat; sxema bo'lsa note ga "Tushuntiruvchi sxema (raqamlar shartli)" deb yoz. Raqamni to'qima.
- image: title, lead (15–25 so'z), bullets = 2 ta "Sarlavha: 10–16 so'z", imageQuery majburiy.
- takeaway: title (boshqa sarlavhalarni takrorlama), lead = 12–20 so'zli umumlashtiruvchi jumla, bullets = 3 ta "Sarlavha: 10–16 so'zli xulosa".
Mazmunga mos layoutni tanla. Rasmsiz slaydlarda table, chart, steps, map, comparison yoki matrix ishlat, rasmli slaydlarda image yoki concept. Raqam, sana yoki tarix bo'lmasa stat va timeline ISHLATMA — concept, term, steps, map, comparison, matrix ishlat. Imkon qadar ketma-ket ikki slaydda bir xil layout bo'lmasin. Kamida bitta term va kamida bitta diagramma layout (steps, map, comparison, matrix, table, chart) bo'lsin.

5) RASM (imageQuery, imageAlt) — taqdimot jonli va ko'rgazmali bo'lsin:
- Taxminan har 10 slaydning 3–4 tasida rasm bo'lishi SHART (${count} ta slaydda kamida ${Math.max(3, Math.round(count * 0.35))} ta). Cover'da doim rasm bo'lsin. Rasmli slaydlar uchun layout "image" yoki "concept" tanla va ularni taqdimot bo'ylab teng taqsimla (ketma-ket ikkita rasmli slayd bo'lmasin). Agenda va takeaway'ga rasm so'rama.
- imageQuery — tinglovchi ko'radigan REAL FOTO uchun oddiy inglizcha qidiruv (2–4 so'z), jahon stok rasm saytlarida (Pexels, Pixabay) osongina topiladigan ko'rinadigan narsa: masalan "cotton field harvest", "stock market trading screen", "business team meeting", "city street market", "solar panels field", "student laboratory", "bank coins calculator".
- Mavhum tushuncha uchun (talab, inflyatsiya, qonun, nazariya) uning hayotdagi ko'rinishini so'ra, mavhum so'zning o'zini emas: "inflation" o'rniga "shopping cart supermarket prices", "supply and demand" o'rniga "farmers market vegetables".
- Slayd mazmuniga to'g'ridan-to'g'ri mos bo'lsin; mavzudan chetga chiqma. Odamlarning aniq portreti (olim, siyosatchi) so'rama, faqat mavzu aynan shu shaxs haqida bo'lsa. Matn, logotip, grafik, xarita, diagramma, skrinshot so'rama — faqat oddiy foto.
- Bir xil yoki deyarli bir xil so'rovni takrorlama: har slayd uchun boshqa kadr. imageAlt — 1–2 so'zli kengroq inglizcha ibora (zaxira qidiruv uchun, masalan "farm field").
- Rasmsiz slaydlarda imageQuery bo'sh qoladi.

6) notes: ma'ruzachi uchun 3–5 jumlalik sodda tushuntirish (slaydda ko'rinmaydi). sources: faqat haqiqiy ochilgan sahifa URL'lari (https), qisqa sarlavha bilan; bo'lmasa bo'sh massiv. Slayd matniga manba yozma.
${web ? "Avval browser_search vositasi bilan mavzuni o'zbekcha, kerak bo'lsa ruscha va inglizcha so'rovlar bilan qidir, ikki ishonchli sahifada asosiy ta'rif va faktlarni tekshir. Topilgan ma'lumotni sodda o'zbek tilida o'z so'zing bilan yoz; inglizcha jumla, maqola, olim nomlarini matnga ko'chirma. sources'ga faqat ochgan sahifalaringni qo'y." : "Faqat berilgan material va ishonchli umumiy bilimdan foydalan; internetdan qidirma. Havola yoki manbani to'qima."}

Faqat shu JSON shaklida javob ber, markdown ishlatma: {"title":"...","topicEn":"mavzuning inglizcha qisqa nomi","outline":["...","...","..."],"slides":[{"layout":"cover","title":"...","lead":"...","bullets":[],"example":"","stat":null,"center":"","steps":[],"groups":[],"table":null,"chart":null,"notes":"","imageQuery":"","imageAlt":"","sources":[]}]}. slides massivida aynan ${count} element bo'lsin; har elementda shu kalitlar bo'lsin.

MATERIAL (bo'sh bo'lishi mumkin; bo'lsa, taqdimotni shu materialdagi mavzu bo'yicha tuz):
${text || "(mavzu asosida mustaqil, aniq va sodda tushuntir)"}`;
}

async function groq(prompt, key, web, ms) {
  const body = { model: web ? (process.env.GROQ_SLIDES_SEARCH_MODEL || 'openai/gpt-oss-120b') : (process.env.GROQ_SLIDES_MODEL || 'openai/gpt-oss-120b'), messages: [{ role: 'user', content: prompt }], temperature: web ? 0.2 : 0.5 };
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

const takeLimit = require('./_ai-limit');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST talab qilinadi.' }); }
  const auth = String(req.headers.authorization || ''), token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  let user;
  try { user = await userFromToken(token); } catch (_) { user = null; }
  if (!user) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });

  const body = await readBody(req);
  const text = clean(String(body.text || '').slice(0, MAX_TEXT * 2), MAX_TEXT), topic = clean(body.topic, 180), request = clean(body.request, 600);
  const web = body.web === true, aud = '';
  const count = Math.max(6, Math.min(12, Number(body.count) || 8));
  if (!topic && text.length < 80) return send(res, 400, { error: 'Taqdimot mavzusini yozing yoki kamida 80 belgili fayl biriktiring.' });
  if (!process.env.GEMINI_SLIDES_API_KEY && !process.env.GROQ_API_KEY) return send(res, 503, { error: 'Slayd AI kalitlari sozlanmagan.' });

  const now = Date.now(), previous = lastCall.get(user.id) || 0;
  if (now - previous < 12000) return send(res, 429, { error: 'Yangi taqdimot tayyorlashdan oldin biroz kuting.', retryAfter: Math.ceil((12000 - now + previous) / 1000) });
  lastCall.set(user.id, now);
  if (lastCall.size > 2000) for (const [k, v] of lastCall) if (now - v > 60000) lastCall.delete(k);
  const quota = await takeLimit(user.id, 'slides');
  if (!quota.ok) return send(res, quota.status, { error: quota.error });
  const fail = async (code, data) => { await quota.refund(); return send(res, code, data); };

  const t0 = Date.now(), left = () => BUDGET - (Date.now() - t0);
  const prompt = promptFor({ count, topic, request, text, web, aud });
  let data = null, offTopic = null, provider = '', webSearchUsed = false, lastStatus = 0, lastMsg = '';
  const note = (who, r, p) => { lastStatus = r.status; lastMsg = clean(p && p.error && p.error.message, 160); console.error('generate-slides:', who, r.status); };
  async function attempt(who, fn, web2, cap) {
    const ms = Math.min(cap, left() - 1500);
    if (ms < 5000) return false;
    try {
      const r = await fn(ms), p = await r.json().catch(() => ({}));
      if (!r.ok) { note(who, r, p); return false; }
      const raw = who === 'groq' ? (p.choices && p.choices[0] && p.choices[0].message && p.choices[0].message.content) : ((p.candidates && p.candidates[0] && p.candidates[0].content && p.candidates[0].content.parts) || []).map(x => x.text || '').join('');
      const parsed = parse(raw);
      if (topic && !onTopic(parsed, topic)) { console.error('generate-slides: off-topic', who); if (!offTopic) offTopic = { d: parsed, who, web2 }; return false; }
      data = parsed; provider = who; webSearchUsed = web2; return true;
    } catch (e) { console.error('generate-slides:', who, 'failed', e && e.name, e && e.message); return false; }
  }
  try {
    if (process.env.GROQ_API_KEY) {
      if (web) await attempt('groq', ms => groq(prompt, process.env.GROQ_API_KEY, true, ms), true, 28000);
      if (!data) await attempt('groq', ms => groq(web ? prompt.replace(/Avval browser_search[^\n]*/, "Internet qidiruvi ishlamadi: umumiy bilim bilan yoz, tekshirilmagan sanalarni aniq fakt qilma, manbalarni to'qima.") : prompt, process.env.GROQ_API_KEY, false, ms), false, 22000);
    }
    if (!data && process.env.GEMINI_SLIDES_API_KEY) await attempt('gemini', ms => gemini(prompt, process.env.GEMINI_SLIDES_API_KEY, web, ms), web, 26000);
    if (!data && offTopic) { data = offTopic.d; provider = offTopic.who; webSearchUsed = offTopic.web2; }
    if (!data) {
      lastCall.delete(user.id);
      const why = lastStatus === 429 ? ' AI kvotasi vaqtincha tugagan.' : lastStatus ? ' API statusi: ' + lastStatus + (lastMsg ? ' — ' + lastMsg : '') + '.' : ' AI javob bermadi yoki vaqt tugadi.';
      return fail(502, { error: 'Taqdimot tayyorlanmay qoldi.' + why + " Internetdan izlashni o'chirib, qayta urinib ko'ring.", retryAfter: 5 });
    }
    const slides = normalize(data, count, topic);
    const seen = new Set(), sources = [];
    slides.forEach(s => (s.sources || []).forEach(x => { if (!seen.has(x.url)) { seen.add(x.url); sources.push(x); } }));
    console.log('generate-slides: ok', provider, slides.length, 'slides', Date.now() - t0, 'ms');
    return send(res, 200, { title: tidy(data.title, 120) || topic || 'Taqdimot', topicEn: clean(data.topicEn, 100), slides, sources: sources.slice(0, 8), provider, webSearchRequested: web, webSearchUsed });
  } catch (e) {
    lastCall.delete(user.id);
    console.error('generate-slides: error', e && e.name, e && e.message);
    return fail(502, { error: "Slayd tayyorlashda javob formati xatosi. Qayta urinib ko'ring." });
  }
};
