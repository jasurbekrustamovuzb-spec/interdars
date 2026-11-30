/* Taqdimotlar Groq orqali yaratiladi; Groq ishlamasa Gemini zaxiraga o'tadi. */
const MAX_TEXT = 100000;
const lastCall = new Map();
function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function parse(raw) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('JSON missing');
  const data = JSON.parse(text.slice(a, b + 1));
  if (!Array.isArray(data.slides) || data.slides.length < 3) throw new Error('Slides missing');
  return data;
}
async function userFromToken(token) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  const r = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json(); return u && u.id ? u : null;
}
async function gemini(prompt, key) {
  return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(process.env.GEMINI_SLIDES_MODEL || 'gemini-2.5-flash') + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.45, maxOutputTokens: 7000 } }),
    signal: AbortSignal.timeout(14000)
  });
}
async function groq(prompt, key) {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({ model: process.env.GROQ_SLIDES_MODEL || 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }], temperature: 0.45, max_tokens: 7000, response_format: { type: 'json_object' } }),
    signal: AbortSignal.timeout(12000)
  });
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
  const body = req.body || {}, text = clean(body.text, MAX_TEXT), topic = clean(body.topic, 180), request = clean(body.request, 1200);
  const count = Math.max(4, Math.min(12, Number(body.count) || 8));
  if (text.length < 80) return send(res, 400, { error: 'Materialdan yetarli matn topilmadi.' });
  if (!process.env.GEMINI_SLIDES_API_KEY && !process.env.GROQ_API_KEY) return send(res, 503, { error: 'Slayd AI kalitlari sozlanmagan.' });
  const prompt = `Sen tajribali taqdimot muallifisan. Manbaga tayangan holda o'zbek lotin tilida aynan ${count} slaydli, darsda namoyish qilishga tayyor taqdimot tuz. Mavzu: ${topic || 'materialdan aniqlang'}. Qo'shimcha istak: ${request || 'yo’q'}. Har slaydda qisqa sarlavha (title), 2–5 ta lo'nda punkt (bullets), ma'ruzachi uchun 1–3 gap (notes), mavzuga mos emoji bo'lsin. Birinchi slayd sarlavha va kirish, oxirgisi xulosa yoki savol bo'lsin. Takror va manbada yo'q fakt bo'lmasin. Faqat JSON qaytar: {"title":"...","slides":[{"title":"...","bullets":["..."],"notes":"...","emoji":"..."}]}.\nMANBA:\n${text}`;
  let payload = {}, response;
  try {
    if (process.env.GROQ_API_KEY) {
      try {
        response = await groq(prompt, process.env.GROQ_API_KEY);
        payload = await response.json().catch(() => ({}));
        if (response.ok) {
          const raw = payload.choices?.[0]?.message?.content || '';
          const data = parse(raw);
          const slides = data.slides.slice(0, count).map(s => ({ title: clean(s.title, 180), bullets: (Array.isArray(s.bullets) ? s.bullets : []).map(x => clean(x, 300)).filter(Boolean).slice(0, 5), notes: clean(s.notes, 1000), emoji: clean(s.emoji, 8) }));
          if (slides.some(s => !s.title || !s.bullets.length)) throw new Error('Groq slides incomplete');
          return send(res, 200, { title: clean(data.title, 180) || topic || 'Taqdimot', slides, provider: 'groq' });
        }
        console.error('generate-slides: groq error', response.status);
      } catch (e) { console.error('generate-slides: groq request failed', e && e.name); }
    }
    if (!process.env.GEMINI_SLIDES_API_KEY) return send(res, 502, { error: 'Groq hozir javob bermadi. Gemini zaxira kaliti sozlanmagan.' });
    response = await gemini(prompt, process.env.GEMINI_SLIDES_API_KEY);
    payload = await response.json().catch(() => ({}));
    if (!response.ok) { console.error('generate-slides: gemini fallback error', response.status); return send(res, 502, { error: 'Groq va Gemini zaxira xizmati javob bermadi. Keyinroq urinib ko’ring.' }); }
    const raw = payload.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '', data = parse(raw);
    const slides = data.slides.slice(0, count).map(s => ({ title: clean(s.title, 180), bullets: (Array.isArray(s.bullets) ? s.bullets : []).map(x => clean(x, 300)).filter(Boolean).slice(0, 5), notes: clean(s.notes, 1000), emoji: clean(s.emoji, 8) }));
    if (slides.some(s => !s.title || !s.bullets.length)) return send(res, 502, { error: 'AI slaydlarni to’liq tayyorlay olmadi. Qayta urinib ko’ring.' });
    return send(res, 200, { title: clean(data.title, 180) || topic || 'Taqdimot', slides, provider: 'gemini' });
  } catch (e) {
    console.error('generate-slides: error', e && e.name);
    return send(res, 502, { error: 'Slayd tayyorlashda aloqa xatosi. Keyinroq urinib ko’ring.' });
  }
};

