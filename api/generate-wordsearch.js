/* Metodify — So'z qidiruv (skanvord) uchun AI: atama + ta'rif + qiyin nazorat savoli.
   POST /api/generate-wordsearch  { count?(4-15), level?(1-3), topic?, text?(darslik matni), exclude?: string[] }
   Header: Authorization: Bearer <Supabase access token>
   Javob: { words: [{ a, q, t: { k:'mcq', q, o:[4 ta], c:indeks, e } | { k:'tf', q, c:true|false, e } }] }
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

const takeLimit = require('./_ai-limit');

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
  const quota = await takeLimit(user.id, 'words');
  if (!quota.ok) return send(res, quota.status, { error: quota.error });
  const fail = async (code, data) => { await quota.refund(); return send(res, code, data); };
  const count = Math.max(4, Math.min(15, parseInt(body.count, 10) || 8));
  const ask = Math.min(18, count + 3); // ortiqcha so'raymiz: yaroqsizlari tushib qoladi
  const topic = clean(body.topic, 120);
  const text = clean(body.text, 60000);
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).map(x => clean(x, 40)).filter(Boolean).slice(0, 40);
  const level = {
    1: 'oson (5–7-sinf)',
    2: 'o‘rtacha (8–9-sinf)',
    3: 'murakkab (10–11-sinf va talabalar)'
  }[parseInt(body.level, 10)] || 'o‘rtacha (8–9-sinf)';

  /* ---- PROMPT: ta'rif oson, nazorat savoli esa qiyin ---- */
  const prompt =
    'Sen tajribali metodist va imtihon savollari tuzuvchisan. O‘zbek tilida (lotin yozuvi) “So‘z qidiruv” topshirig‘i uchun roppa-rosa ' + ask + ' ta qator tuz.\n' +
    'O‘quvchi harflar katagidan atamani topib chizadi, shundan keyin SHU ATAMA bo‘yicha nazorat savoli chiqadi. Shu sababli har qator 3 qismdan iborat:\n\n' +
    '1) a — atama. BITTA so‘z, 4–10 harf, probelsiz, raqamsiz, defis va apostrofsiz (o‘ va g‘ harflari bundan mustasno). Mavzuning eng muhim tushunchalarini ol. Umumiy so‘zlar (“jarayon”, “xususiyat”), sana va ismlarni olma.\n' +
    '2) q — ta’rif: atamani topishga yordam beradigan qisqa izoh (100 belgigacha). Ta’rifda atamaning o‘zi yoki o‘zagi QATNASHMASIN.\n' +
    '3) t — nazorat savoli. Bu qism ASOSIY, va ODDIY BO‘LMASLIGI SHART.\n\n' +
    'NAZORAT SAVOLI TALABLARI:\n' +
    '- Savol ta’rifni takrorlamasin. O‘quvchi atamani allaqachon topdi va ta’rifni o‘qidi, shuning uchun “X nima?” kabi savol YO‘Q. Savol tushunishni, sabab-oqibatni, qiyoslashni yoki amalda qo‘llashni sinasin.\n' +
    '- Javobni savol matnining o‘zidan topib bo‘lmasin. To‘g‘ri javob eng uzun yoki eng “ilmiy” ko‘ringani bo‘lmasin.\n' +
    '- Savolning ko‘pi (taxminan yarmi) k:"mcq" (4 variantli test), qolgani k:"tf" (To‘g‘ri/Noto‘g‘ri) bo‘lsin. Turlarni aralash joylashtir.\n' +
    '- mcq: to‘g‘ri javobdan boshqa 3 ta variant ishonarli, o‘quvchilar odatda aralashtiradigan xato tushunchalardan tuzilsin (yaqin atamalar, tez-tez uchraydigan noto‘g‘ri tasavvurlar). “Hammasi to‘g‘ri”, “Hech biri” kabi variantlar YO‘Q. Variantlar uzunligi o‘xshash bo‘lsin. To‘g‘ri javob o‘rni (c: 0–3) har xil bo‘lsin.\n' +
    '- tf: bayonot gap (so‘roq emas) bo‘lsin. Noto‘g‘ri bayonot bir-ikki so‘zga (sabab, yo‘nalish, miqdor, qiyoslash) ishonarli tarzda o‘zgartirilgan bo‘lsin, ochiq-oydin bema’nilik bo‘lmasin. “Har doim”, “hech qachon”, “faqat” kabi so‘zlar bilan oson topib bo‘ladigan qilma. To‘g‘ri va noto‘g‘ri bayonotlar soni deyarli teng bo‘lsin.\n' +
    '- Maydonlar: mcq uchun k:"mcq", q (savol), o (4 ta variant), c (to‘g‘ri variant indeksi, 0–3), e. tf uchun k:"tf", q (bayonot), v (true yoki false), e. tf da o va c bo‘lmasin.\n' +
    '- Savol 140 belgidan oshmasin. Variant 60 belgidan oshmasin.\n' +
    '- e — 1 jumlali qisqa izoh: nega javob aynan shunday (120 belgigacha).\n' +
    '- Qiyinlik: ' + level + ', lekin savol baribir fikrlashni talab qilsin.\n' +
    '- Hamma narsa faqat ishonchli bilimga yoki berilgan materialga tayansin; o‘ylab topma, shubhali ma’lumot kiritma.\n' +
    '- Atamalar takrorlanmasin.\n' +
    (topic ? '- Mavzu: ' + topic + '\n' : '') +
    (text ? '- Faqat quyidagi o‘quv materialidagi tushunchalardan foydalan; materialda yo‘q narsani yozma.\n' : '') +
    (exclude.length ? '- Mana bu atamalarni qaytarma: ' + exclude.join(', ') + '\n' : '') +
    (text ? '\n=== O‘QUV MATERIALI ===\n' + text + '\n=== MATERIAL TUGADI ===\n' : '');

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
            t: {
              type: 'OBJECT',
              properties: {
                k: { type: 'STRING', enum: ['mcq', 'tf'] },
                q: { type: 'STRING' },
                o: { type: 'ARRAY', items: { type: 'STRING' } },
                c: { type: 'INTEGER' },
                v: { type: 'BOOLEAN' },
                e: { type: 'STRING' }
              },
              required: ['k', 'q']
            }
          },
          required: ['a', 'q', 't']
        }
      }
    },
    required: ['words']
  };

  function payload(model) {
    const pl = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.8, maxOutputTokens: 6144, responseMimeType: 'application/json', responseSchema: schema }
    };
    if (/2\.5-flash/.test(model)) pl.generationConfig.thinkingConfig = { thinkingBudget: 0 };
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
      if (r && r.status === 503) return fail(503, { error: 'Google AI serveri hozir band. Birozdan keyin qayta urinib ko’ring.', retryAfter: 20 });
      if (r && r.status === 429) return send(res, 429, { error: 'AI hozir band (Google kvotasi tugagan). Birozdan keyin urinib ko’ring.', retryAfter: 30 });
      return fail(502, { error: 'AI javob bermadi (Gemini xatosi ' + (r ? r.status : 'tarmoq') + '). Birozdan keyin qayta urinib ko’ring.' });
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
      if (u.length < 3 || u.length > 12 || !a || seen.has(a) || q.length < 3 || leaks(u, q) || !t) return;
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
      seen.add(a);
      if (item.k === 'tf') nTf++; else nMcq++;
      out.push({ a, q, t: item });
    });

    console.log('generate-wordsearch: ok', out.length, 'words', 'mcq', nMcq, 'tf', nTf, Date.now() - t0, 'ms');
    if (!out.length) return fail(502, { error: 'AI mos so’z topa olmadi. Qayta urinib ko’ring yoki mavzuni aniqroq yozing.' });
    return send(res, 200, { words: out.slice(0, count) });
  } catch (e) {
    console.log('generate-wordsearch: error', e && e.name, e && e.message, Date.now() - t0, 'ms');
    return fail(502, { error: 'AI javob bermadi (' + ((e && e.name === 'AbortError') ? 'vaqt tugadi' : 'server xatosi') + '). Birozdan keyin qayta urinib ko’ring.' });
  }
};
