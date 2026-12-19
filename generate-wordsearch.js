/* Metodify — So'z qidiruv (skanvord) uchun AI: atama + ta'rif + qiyin nazorat savoli.
   POST /api/generate-wordsearch  { count?(4-15), level?(1-3), topic?, text?(darslik matni), exclude?: string[], qtype?: 'none'|'mcq'|'tf'|'mix' }
   Header: Authorization: Bearer <Supabase access token>
   Javob: { words: [{ a, q, t: null | { k:'mcq', q, o:[4 ta], c:indeks, e } | { k:'tf', q, c:true|false, e } }] }
   Harflarni katakka AI emas, brauzerdagi kod joylashtiradi — AI faqat shu matnlarni beradi (bitta qisqa so'rov).
   Kerakli muhit o'zgaruvchilari: SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY
   Ixtiyoriy: GEMINI_MODEL (standart: gemini-2.5-flash) */

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const COOLDOWN_MS = 8000;
const lastCall = new Map();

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
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}

function clean(s, n) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
}

/* O‘ va G‘ bitta harf; boshqa belgilarni olib tashlaymiz */
function normTerm(s) {
  const t = String(s == null ? '' : s).toUpperCase().replace(/[’‘ʼ`´']/g, 'ʻ');
  return (t.match(/[OG]ʻ|\p{L}/gu) || []);
}

/* ta'rifda javob (yoki o'zagi) bo'lsa — bu so'z yaroqsiz */
function leaks(units, q) {
  if (units.length < 3) return false;
  const stem = (units.length <= 4 ? units : units.slice(0, Math.max(4, units.length - 2))).join('').toLowerCase().replace(/ʻ/g, '');
  const qq = String(q || '').toLowerCase().replace(/[’‘ʼ`´'ʻ]/g, '');
  return qq.indexOf(stem) >= 0;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }

  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  if (!process.env.GEMINI_API_KEY) return send(res, 503, { error: 'AI hozircha sozlanmagan.' });

  let user;
  try { user = await userFromToken(token); } catch (e) { user = null; }
  if (!user) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });

  const now = Date.now();
  const prev = lastCall.get(user.id) || 0;
  if (now - prev < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - (now - prev)) / 1000);
    return send(res, 429, { error: 'Biroz kuting va qayta urinib ko’ring.', retryAfter: wait });
  }
  lastCall.set(user.id, now);
  if (lastCall.size > 2000) { for (const [k, v] of lastCall) if (now - v > 60000) lastCall.delete(k); }

  const body = await readBody(req);
  const count = Math.max(4, Math.min(15, parseInt(body.count, 10) || 8));
  const ask = Math.min(18, count + 3); // ortiqcha so'raymiz: yaroqsizlari tushib qoladi
  const topic = clean(body.topic, 120);
  const text = clean(body.text, 60000);
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 40);
  const qtype = ['none', 'mcq', 'tf', 'mix'].indexOf(body.qtype) >= 0 ? body.qtype : 'mix';
  const level = {
    1: 'oson (5–7-sinf)',
    2: 'o‘rtacha (8–9-sinf)',
    3: 'murakkab (10–11-sinf va talabalar)'
  }[parseInt(body.level, 10)] || 'o‘rtacha (8–9-sinf)';

  /* ---- PROMPT: atamalar FAQAT berilgan mavzudan (darslikdagi shu mavzu doirasidan); ta'rif oson, nazorat savoli qiyin ---- */
  const kinds = {
    none: '',
    mcq: 'Barcha nazorat savollari k:"mcq" (4 variantli test) bo‘lsin.',
    tf: 'Barcha nazorat savollari k:"tf" (To‘g‘ri/Noto‘g‘ri) bo‘lsin.',
    mix: 'Nazorat savollarining taxminan yarmi k:"mcq" (4 variantli test), qolgani k:"tf" (To‘g‘ri/Noto‘g‘ri) bo‘lsin. Turlarni aralash joylashtir.'
  }[qtype];

  const scope = text
    ? 'Atamalar FAQAT quyidagi o‘quv materialidan olinsin. Materialda ta’riflanmagan yoki tilga olinmagan tushunchani yozma.'
    : 'Atamalar FAQAT “' + topic + '” mavzusining o‘zidan olinsin: shu mavzu o‘zbekcha maktab/litsey/kollej/OTM darsligida o‘rganilganda, shu bob yoki paragraf ichida ta’riflanadigan va qo‘llaniladigan tushunchalar.';

  const prompt =
    'Sen o‘zbek tilidagi o‘quv darsliklarini yaxshi biladigan tajribali metodist va imtihon savollari tuzuvchisan. O‘zbek tilida (lotin yozuvi) “So‘z qidiruv” topshirig‘i uchun roppa-rosa ' + ask + ' ta qator tuz.\n\n' +
    (topic ? '██ MAVZU: «' + topic + '» ██\n' : '') +
    scope + '\n\n' +
    'MAVZUGA MOSLIK — eng muhim qoida:\n' +
    '- Har bir atama uchun o‘zingdan so‘ra: “Bu tushuncha darslikda aynan shu mavzu ichida o‘rganiladimi?” Javob “yo‘q” yoki “ehtimol” bo‘lsa — atamani OLMA.\n' +
    '- Fanning umumiy atamalarini, qo‘shni yoki boshqa mavzular atamalarini olma. Masalan, mavzu “Hujayra tuzilishi” bo‘lsa: yadro, mitoxondriya, ribosoma, membrana — mos; fotosintez, evolyutsiya, genetika — boshqa mavzu, mos EMAS. (Bu faqat qoidani tushuntirish uchun misol, boshqa mavzularga ko‘chirma.)\n' +
    '- Atamalar darslikdagi rasmiy o‘zbekcha shaklda bo‘lsin. Mavzu nomining o‘zida uchraydigan asosiy tushunchalar, ularning turlari, tarkibiy qismlari, ko‘rsatkichlari va shu mavzudagi bog‘liq tushunchalar ustuvor.\n' +
    '- Ko‘p so‘zli atamada (masalan, “doimiy xarajat”) eng ajratib turuvchi BITTA so‘zni a ga yoz, to‘liq tushunchani esa ta’rifda aniq ko‘rsat.\n' +
    '- Hech bo‘lmaganda 80% atama mavzu nomidagi tushunchaning o‘ziga yoki uning bevosita tarkibiga tegishli bo‘lsin.\n\n' +
    'Har qator quyidagilardan iborat:\n' +
    '1) a — atama. BITTA so‘z, 4–10 harf, probelsiz, raqamsiz, defis va apostrofsiz (o‘ va g‘ harflari bundan mustasno). Umumiy so‘zlar (“jarayon”, “xususiyat”), sana va ismlarni olma.\n' +
    '2) q — ta’rif: darslikdagi ta’rifga yaqin, atamani topishga yordam beradigan qisqa izoh (100 belgigacha). Ta’rifda atamaning o‘zi yoki o‘zagi QATNASHMASIN.\n' +
    '3) m — bu atama mavzuning qaysi bandiga/qismiga tegishli (6 so‘zgacha). Shu qismni aniq ayta olmasang, atamani almashtir.\n' +
    (qtype === 'none' ? '' : '4) t — nazorat savoli. Bu qism ASOSIY, va ODDIY BO‘LMASLIGI SHART.\n') +
    '\n' +
    (qtype === 'none' ? 'Nazorat savoli KERAK EMAS: t maydonini umuman yozma.\n' :
    'NAZORAT SAVOLI TALABLARI:\n' +
    '- Savol ham shu mavzu doirasida va shu atamaga oid bo‘lsin.\n' +
    '- Savol ta’rifni takrorlamasin. O‘quvchi atamani allaqachon topdi va ta’rifni o‘qidi, shuning uchun “X nima?” kabi savol YO‘Q. Savol tushunishni, sabab-oqibatni, qiyoslashni yoki amalda qo‘llashni sinasin.\n' +
    '- Javobni savol matnining o‘zidan topib bo‘lmasin. To‘g‘ri javob eng uzun yoki eng “ilmiy” ko‘ringani bo‘lmasin.\n' +
    '- ' + kinds + '\n' +
    (qtype !== 'tf' ? '- mcq: to‘g‘ri javobdan boshqa 3 ta variant ishonarli, o‘quvchilar odatda aralashtiradigan xato tushunchalardan tuzilsin (yaqin atamalar, tez-tez uchraydigan noto‘g‘ri tasavvurlar). “Hammasi to‘g‘ri”, “Hech biri” kabi variantlar YO‘Q. Variantlar uzunligi o‘xshash bo‘lsin. To‘g‘ri javob o‘rni (c: 0–3) har xil bo‘lsin.\n' : '') +
    (qtype !== 'mcq' ? '- tf: bayonot gap (so‘roq emas) bo‘lsin. Noto‘g‘ri bayonot bir-ikki so‘zga (sabab, yo‘nalish, miqdor, qiyoslash) ishonarli tarzda o‘zgartirilgan bo‘lsin, ochiq-oydin bema’nilik bo‘lmasin. “Har doim”, “hech qachon”, “faqat” kabi so‘zlar bilan oson topib bo‘ladigan qilma. To‘g‘ri va noto‘g‘ri bayonotlar soni deyarli teng bo‘lsin.\n' : '') +
    '- Maydonlar: mcq uchun k:"mcq", q (savol), o (4 ta variant), c (to‘g‘ri variant indeksi, 0–3), e. tf uchun k:"tf", q (bayonot), v (true yoki false), e. tf da o va c bo‘lmasin.\n' +
    '- Savol 140 belgidan oshmasin. Variant 60 belgidan oshmasin.\n' +
    '- e — 1 jumlali qisqa izoh: nega javob aynan shunday (120 belgigacha).\n' +
    '- Qiyinlik: ' + level + ', lekin savol baribir fikrlashni talab qilsin.\n') +
    '- Hamma narsa faqat ishonchli bilimga yoki berilgan materialga tayansin; o‘ylab topma, shubhali ma’lumot kiritma.\n' +
    '- Atamalar takrorlanmasin.\n' +
    (exclude.length ? '- Mana bu atamalarni qaytarma: ' + exclude.join(', ') + '\n' : '') +
    (text ? '\n=== O‘QUV MATERIALI ===\n' + text + '\n=== MATERIAL TUGADI ===\n' : '') +
    (topic && !text ? '\nESLATMA: barcha atamalar «' + topic + '» mavzusidan bo‘lsin, mavzudan tashqariga chiqma.\n' : '');

  const schema = {
    type: 'OBJECT',
    properties: {
      words: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            a: { type: 'STRING' },
            q: { type: 'STRING' },
            m: { type: 'STRING' },
            t: {
              type: 'OBJECT',
              properties: {
                k: { type: 'STRING', enum: qtype === 'mcq' ? ['mcq'] : qtype === 'tf' ? ['tf'] : ['mcq', 'tf'] },
                q: { type: 'STRING' },
                o: { type: 'ARRAY', items: { type: 'STRING' } },
                c: { type: 'INTEGER' },
                v: { type: 'BOOLEAN' },
                e: { type: 'STRING' }
              },
              required: ['k', 'q']
            }
          },
          required: qtype === 'none' ? ['a', 'q', 'm'] : ['a', 'q', 'm', 't']
        }
      }
    },
    required: ['words']
  };

  function payload(model) {
    const pl = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 8192, responseMimeType: 'application/json', responseSchema: schema }
    };
    if (/2\.5-flash/.test(model)) pl.generationConfig.thinkingConfig = { thinkingBudget: 1024 }; // mavzuga moslikni o‘ylab tanlashi uchun
    return pl;
  }

  const t0 = Date.now();
  try {
    const models = [MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter((m, i, a) => a.indexOf(m) === i);
    let r = null, j = {};
    for (const m of models) {
      const left = 27000 - (Date.now() - t0);
      if (left < 4000) break;
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), Math.min(left, 20000));
      try {
        r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: JSON.stringify(payload(m)),
          signal: ctl.signal
        });
        j = await r.json().catch(() => ({}));
      } catch (e) {
        r = null; j = {};
        console.log('generate-wordsearch: urinish xatosi', m, e && e.name);
        continue;
      } finally { clearTimeout(to); }
      if (r.ok) break;
      console.log('generate-wordsearch: gemini', r.status, m, clean(j && j.error && j.error.message, 200));
      const retry = r.status === 404 || r.status === 429 || r.status === 503;
      if (!retry) break;
      if (r.status === 503) await new Promise(ok => setTimeout(ok, 700));
    }
    if (!r || !r.ok) {
      if (r && r.status === 503) return send(res, 503, { error: 'Google AI serveri hozir band. Birozdan keyin qayta urinib ko’ring.', retryAfter: 20 });
      if (r && r.status === 429) return send(res, 429, { error: 'AI hozir band (Google kvotasi tugagan). Birozdan keyin urinib ko’ring.', retryAfter: 30 });
      return send(res, 502, { error: 'AI javob bermadi (Gemini xatosi ' + (r ? r.status : 'tarmoq') + '). Birozdan keyin qayta urinib ko’ring.' });
    }

    const parts = (((j.candidates || [])[0] || {}).content || {}).parts;
    const raw = Array.isArray(parts) ? parts.map(p => p.text || '').join('') : '';
    let data = {};
    try { const m = raw.match(/\{[\s\S]*\}/); data = JSON.parse(m ? m[0] : raw); } catch (e) { data = {}; }

    const seen = new Set(exclude.map(x => normTerm(x).join('')));
    const out = [];
    let nTf = 0, nMcq = 0;
    (Array.isArray(data.words) ? data.words : []).forEach(x => {
      const u = normTerm(String(x && x.a || '').split(/[\s,;(]/)[0]);
      const a = u.join('');
      const q = clean(x && x.q, 160);
      const t = x && x.t;
      if (u.length < 3 || u.length > 12 || !a || seen.has(a) || q.length < 3 || leaks(u, q)) return;
      if (qtype === 'none') { seen.add(a); out.push({ a, q, t: null }); return; }
      if (!t) return;
      let item = null;
      const tq = clean(t.q, 220), ex = clean(t.e, 200);
      if (t.k === 'mcq' && Array.isArray(t.o)) {
        const o = t.o.map(v => clean(v, 90)).filter(Boolean);
        const c = Number.isInteger(t.c) ? t.c : -1;
        if (tq.length >= 8 && o.length === 4 && new Set(o.map(v => v.toLowerCase())).size === 4 && c >= 0 && c < 4) {
          item = { k: 'mcq', q: tq, o, c, e: ex };
        }
      } else if (t.k === 'tf' && typeof t.v === 'boolean') {
        if (tq.length >= 8) item = { k: 'tf', q: tq, c: t.v, e: ex };
      } else if (t.k === 'tf' && typeof t.c === 'boolean') {
        if (tq.length >= 8) item = { k: 'tf', q: tq, c: t.c, e: ex };
      }
      if (!item) return;
      if ((qtype === 'mcq' && item.k !== 'mcq') || (qtype === 'tf' && item.k !== 'tf')) return;
      seen.add(a);
      if (item.k === 'tf') nTf++; else nMcq++;
      out.push({ a, q, t: item });
    });

    console.log('generate-wordsearch: ok', out.length, 'words', 'mcq', nMcq, 'tf', nTf, Date.now() - t0, 'ms');
    if (!out.length) return send(res, 502, { error: 'AI mos so’z topa olmadi. Qayta urinib ko’ring yoki mavzuni aniqroq yozing.' });
    return send(res, 200, { words: out.slice(0, count) });
  } catch (e) {
    console.log('generate-wordsearch: error', e && e.name, e && e.message, Date.now() - t0, 'ms');
    return send(res, 502, { error: 'AI javob bermadi (' + ((e && e.name === 'AbortError') ? 'vaqt tugadi' : 'server xatosi') + '). Birozdan keyin qayta urinib ko’ring.' });
  }
};
