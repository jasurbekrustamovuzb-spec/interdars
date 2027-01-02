const MAX_TEXT = 120000;
const USER_DAILY_LIMIT = 5;
const GLOBAL_DAILY_LIMIT = 100;
const GLOBAL_PER_MINUTE_LIMIT = 10;
const askAI = require('./_ai-provider');

const clean = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
function logEvent(event, details = {}) {
  // Never include document text, API keys, access tokens, or user identifiers in logs.
  console.info(JSON.stringify({ event, at: new Date().toISOString(), ...details }));
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST talab qilinadi.' });

  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const publishableKey = process.env.SUPABASE_ANON_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

  if (!token || !supabaseUrl || !publishableKey) {
    return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
  }

  let user;
  try {
    const auth = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: publishableKey }
    });
    if (!auth.ok) return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
    user = await auth.json();
  } catch (_) {
    logEvent('ai_test_auth_check_failed');
    return res.status(503).json({ error: 'Hisobni tekshirib bo’lmadi. Keyinroq urinib ko’ring.' });
  }

  if (!user?.id) return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
  if (!geminiKey && !process.env.OPENROUTER_API_KEY && !process.env.CLOUDFLARE_API_TOKEN) return res.status(503).json({ error: 'AI xizmati hali sozlanmagan.' });
  if (!secretKey) return res.status(503).json({ error: 'AI so’rov cheklovi hali sozlanmagan. SUPABASE_SECRET_KEY kerak.' });

  const body = req.body || {};
  const topic = clean(body.topic, 180), text = clean(body.text, MAX_TEXT);
  const count = [5, 7, 10].includes(Number(body.count)) ? Number(body.count) : 5;
  if (topic.length < 3 && text.length < 80) return res.status(400).json({ error: 'Mavzu yozing yoki fayl tanlang.' });
  let quota;
  try {
    const quotaResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_ai_test_quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: secretKey },
      body: JSON.stringify({ p_user_id: user.id })
    });
    if (!quotaResponse.ok) {
      logEvent('ai_test_quota_check_failed', { status: quotaResponse.status });
      return res.status(503).json({ error: 'AI so’rov limiti tekshirilmadi. Birozdan keyin qayta urinib ko’ring.' });
    }
    quota = await quotaResponse.json();
    if (Array.isArray(quota)) quota = quota[0];
  } catch (_) {
    logEvent('ai_test_quota_check_failed', { status: 'network_error' });
    return res.status(503).json({ error: 'AI so’rov limiti tekshirilmadi. Birozdan keyin qayta urinib ko’ring.' });
  }

  if (!quota?.allowed) {
    const retryAfter = Math.max(1, Math.min(86400, Number(quota.retryAfterSeconds) || 60));
    res.setHeader('Retry-After', String(retryAfter));
    logEvent('ai_test_quota_blocked', { reason: clean(quota.reason, 32), retryAfter });
    const messages = {
      user_daily: `Bugun AI orqali ${USER_DAILY_LIMIT} ta test tuzish limiti tugadi. Ertaga yana urinib ko’ring.`,
      user_cooldown: `Juda tez so’rov yuborildi. ${retryAfter} soniyadan keyin qayta urinib ko’ring.`,
      global_minute: `AI xizmati hozir band. ${retryAfter} soniyadan keyin qayta urinib ko’ring.`,
      global_daily: 'Bugun AI test tuzish umumiy limiti tugadi. Ertaga yana urinib ko’ring.'
    };
    return res.status(429).json({ error: messages[quota.reason] || 'AI so’rov limiti tugadi. Keyinroq qayta urinib ko’ring.', retryAfter });
  }

  let quotaReservationId = clean(quota.reservationId, 40);
  async function refundFailedGeneration() {
    if (!quotaReservationId) return;
    const reservationId = quotaReservationId;
    quotaReservationId = '';
    try {
      const refund = await fetch(`${supabaseUrl}/rest/v1/rpc/refund_ai_test_user_quota`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: secretKey },
        body: JSON.stringify({ p_user_id: user.id, p_reservation_id: reservationId })
      });
      if (!refund.ok) logEvent('ai_test_quota_refund_failed', { status: refund.status });
    } catch (_) {
      logEvent('ai_test_quota_refund_failed', { status: 'network_error' });
    }
  }

  const prompt = `"Xatoni top" o'yini uchun ${count} ta bosqich tuzing. Har bosqich - mavzu rejasining bitta bandi, mantiqiy tartibda.
Har bandda 4 ta qisqa, o'zaro bog'liq gap. Faqat BITTA gapda sezilarli, lekin kulgili bo'lmagan mazmuniy xato bo'lsin (atama, sabab, sana yoki tartib). Qolgan gaplar mutlaqo to'g'ri bo'lsin. Xato gap o'rni bosqichlarda har xil bo'lsin.
right - xato gapning to'g'ri shakli, w - ikkita noto'g'ri shakl. Til: mavzu yoki material tili.
Faqat JSON: {"stages":[{"title":"","s":["","","",""],"bad":0,"right":"","w":["",""]}]}
Mavzu: ${topic}
${text ? 'Faqat shu materialga tayaning:\n' + text : ''}`;
  const valid = x => x && clean(x.title, 120) && Array.isArray(x.s) && x.s.length === 4 && x.s.every(v => clean(v, 300)) && Number.isInteger(x.bad) && x.bad >= 0 && x.bad < 4 && clean(x.right, 300) && Array.isArray(x.w) && x.w.length === 2;
  try {
    const ai = await askAI({
      name: 'generate-xato', prompt, models: ['gemini-3.5-flash-lite'], temperature: 0.4, maxTokens: 8192, min: 1,
      score: d => d.stages.filter(valid).length,
      parse: raw => { const t = String(raw || ''); const d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); return Array.isArray(d.stages) && d.stages.some(valid) ? d : null; }
    });
    if (!ai.ok) { await refundFailedGeneration(); return res.status(ai.status).json({ error: ai.error }); }
    return res.status(200).json({ stages: ai.data.stages.filter(valid).slice(0, count) });
  } catch (_) {
    await refundFailedGeneration();
    return res.status(502).json({ error: 'AI javobini o’qib bo’lmadi. Qayta urinib ko’ring.' });
  }
};
