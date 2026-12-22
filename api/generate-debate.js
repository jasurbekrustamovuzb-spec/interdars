/* Metodify — Munozara mavzulari uchun AI tavsiyalari.
   POST /api/generate-debate  { count?, level?(1-3), topic?, title?(munozara nomi), text?(darslik matni), web?(internetdan izlash), exclude?: string[] }
   Header: Authorization: Bearer <Supabase access token>
   Javob: { topics: [{ t: "mavzu", h: ["maslahat", ...] }] }
   Kerakli muhit o'zgaruvchilari: SUPABASE_URL, SUPABASE_ANON_KEY, GEMINI_API_KEY
   Ixtiyoriy: GEMINI_MODEL, CLOUDFLARE_*, OPENROUTER_API_KEY (zaxira, _ai-provider.js) */

const COOLDOWN_MS = 8000;      // bir foydalanuvchi uchun so'rovlar orasidagi pauza
const lastCall = new Map();    // userId -> vaqt (har bir server nusxasi uchun)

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
  const r = await fetch(base + '/auth/v1/user', {
    headers: { apikey: key, Authorization: 'Bearer ' + token }
  });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}

function clean(s, n) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
}

const takeLimit = require('./_ai-limit');
const askAI = require('./_ai-provider');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }

  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return send(res, 401, { error: 'Hisobingizga qayta kiring.' });
  if (!process.env.GEMINI_API_KEY && !process.env.OPENROUTER_API_KEY && !process.env.CLOUDFLARE_API_TOKEN) return send(res, 503, { error: 'AI hozircha sozlanmagan.' });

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
  const quota = await takeLimit(user.id, 'debate');
  if (!quota.ok) return send(res, quota.status, { error: quota.error });
  const fail = async (code, data) => { await quota.refund(); return send(res, code, data); };
  const count = Math.max(3, Math.min(10, parseInt(body.count, 10) || 6));
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).map(x => clean(x, 200)).filter(Boolean).slice(0, 30);
  const topic = clean(body.topic, 120);
  const text = clean(body.text, 60000);
  const web = body.web === true;
  const title = clean(body.title, 120);
  // Asosiy mavzu: foydalanuvchi yozgan soha, bo‘lmasa munozara nomi
  const subject = topic || title;
  const level = { 1: 'oson (sodda tilda, hamma tushunadigan, kundalik hayotga yaqin)', 2: 'o‘rtacha (ikki tomonning ham jiddiy dalillari bor)', 3: 'murakkab (chuqur tahlil, axloqiy yoki ilmiy bahs talab qiladi)' }[parseInt(body.level, 10)] || 'o‘rtacha (ikki tomonning ham jiddiy dalillari bor)';

  function buildPrompt(useWeb) {
    return 'Sen munozara (debat) mavzularini tuzadigan yordamchisan. Mavzular o‘quvchilar, talabalar va kattalar uchun ham mos bo‘lishi mumkin.\n' +
      'O‘zbek tilida (lotin yozuvi) roppa-rosa ' + count + ' ta munozara mavzusi yoz.\n' +
      'Qoidalar:\n' +
      (subject
        ? '- ASOSIY SHART: barcha ' + count + ' ta mavzu aynan «' + subject + '» haqida bo‘lsin. «' + subject + '»ning o‘zidagi tushunchalar, voqealar, shaxslar, texnologiyalar, jarayonlar yoki muammolar ustida ikki tomonlama bahs ochilsin. Mavzulardan birortasi umumiy ta’lim, maktab, dars, uy vazifasi, o‘qituvchi, baho yoki o‘qish haqida bo‘lmasin (faqat «' + subject + '»ning o‘zi shu narsalar haqida bo‘lsa, bunga ruxsat).\n'
        : '- Mavzular turli hayotiy sohalardan bo‘lsin: texnologiya va sun’iy intellekt, sport, san’at va madaniyat, ekologiya, iqtisodiyot va pul, sog‘liq, shahar hayoti, ijtimoiy tarmoqlar, kelajak kasblari, oila, sayohat. Maktab hayotiga oid mavzular (maktab formasi, uy vazifasi, baho, dars jadvali va shu kabilar) umuman bo‘lmasin.\n') +
      '- Har bir mavzu bitta to‘liq tasdiq gap bo‘lsin: bir jamoa uni himoya qilsin, ikkinchisi inkor etsin.\n' +
      '- Mavzu bahsli fikr bo‘lsin: ikki tomonda ham jiddiy dalil topilsin. «Suv 100 darajada qaynaydi» kabi aniq javobli fakt bo‘lmasin.\n' +
      '- Mavzu qisqa (14 so‘zgacha), aniq va tushunarli bo‘lsin.\n' +
      '- Mavzular bir-biriga o‘xshamasin: har biri mavzuning boshqa jihatiga to‘xtalsin.\n' +
      '- Qiyinlik darajasi: ' + level + '.\n' +
      '- Siyosiy, diniy va haqoratli mavzular bo‘lmasin.\n' +
      '- Har mavzuga 2 ta juda qisqa maslahat (h) qo‘sh: bahsni boshlash uchun bitta savol yoki fikr.\n' +
      (text ? '- Mavzularni faqat quyidagi o‘quv materialidagi muhim g‘oya va tushunchalardan chiqar; materialda yo‘q narsani o‘ylab topma.\n' : '') +
      (useWeb ? '- Internetdan qidirib, shu mavzuga aloqador hozirgi dolzarb voqealar va muhokamalarga asoslangan mavzularni ham qo‘sh.\n' : '') +
      (exclude.length ? '- Mana bu mavzularni takrorlama: ' + exclude.join(' | ') + '\n' : '') +
      (text ? '\n=== O‘QUV MATERIALI ===\n' + text + '\n=== MATERIAL TUGADI ===\n' : '') +
      (useWeb ? '\nJavobni faqat shu JSON ko‘rinishida qaytar, boshqa matn yozma: {"topics":[{"t":"mavzu","h":["maslahat","maslahat"]}]}\n' : '');
  }

  const schema = {
    type: 'OBJECT',
    properties: { topics: { type: 'ARRAY', items: { type: 'OBJECT',
      properties: { t: { type: 'STRING' }, h: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['t'] } } },
    required: ['topics']
  };

  const t0 = Date.now();
  try {
    const ai = await askAI({
      name: 'generate-debate', prompt: buildPrompt(false), webPrompt: web ? buildPrompt(true) : null, schema,
      format: '{"topics":[{"t":"mavzu","h":["maslahat","maslahat"]}]}', temperature: 1, maxTokens: 8192, min: Math.ceil(count / 2), score: d => d.topics.filter(x => x && x.t).length,
      parse: raw => { const d = JSON.parse(raw.match(/\{[\s\S]*\}/)[0]); return Array.isArray(d.topics) && d.topics.some(x => x && x.t) ? d : null; }
    });
    if (!ai.ok) return fail(ai.status, { error: ai.error, retryAfter: ai.retryAfter });
    const data = ai.data;

    const seen = new Set(exclude.map(x => x.toLowerCase()));
    const topics = [];
    (Array.isArray(data.topics) ? data.topics : []).forEach(x => {
      const t = clean(x && x.t, 300);
      if (!t || seen.has(t.toLowerCase())) return;
      seen.add(t.toLowerCase());
      topics.push({ t, h: (Array.isArray(x.h) ? x.h : []).map(h => clean(h, 160)).filter(Boolean).slice(0, 3) });
    });

    console.log('generate-debate: ok', topics.length, 'topics', Date.now() - t0, 'ms');
    if (!topics.length) return fail(502, { error: 'AI mavzu topa olmadi. Qayta urinib ko’ring.' });
    return send(res, 200, { topics: topics.slice(0, count), web: ai.web });
  } catch (e) {
    console.log('generate-debate: error', e && e.name, e && e.message, Date.now() - t0, 'ms');
    return fail(502, { error: 'AI javob bermadi (' + ((e && e.name === 'AbortError') ? 'vaqt tugadi' : 'server xatosi') + '). Birozdan keyin qayta urinib ko’ring.' });
  }
};
