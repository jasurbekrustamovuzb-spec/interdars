// Akkauntni va unga bog'liq barcha ma'lumotni butunlay o'chiradi.
// Talab: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SECRET_KEY (Vercel Environment Variables).
const logEvent = (event, details = {}) =>
  // Hech qachon foydalanuvchi identifikatori, token yoki kalitni yozmang.
  console.info(JSON.stringify({ event, at: new Date().toISOString(), ...details }));

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST talab qilinadi.' });

  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const publishableKey = process.env.SUPABASE_ANON_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');

  if (!token || !supabaseUrl || !publishableKey) {
    return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
  }
  if (!secretKey) {
    return res.status(503).json({ error: 'O’chirish xizmati sozlanmagan. SUPABASE_SECRET_KEY kerak.' });
  }
  if (!req.body || req.body.confirm !== true) {
    return res.status(400).json({ error: 'Tasdiqlash kerak.' });
  }

  // 1) So'rov egasini token orqali aniqlaymiz (faqat o'z akkauntini o'chira oladi).
  let user;
  try {
    const auth = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: publishableKey }
    });
    if (!auth.ok) return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
    user = await auth.json();
  } catch (_) {
    logEvent('delete_account_auth_failed');
    return res.status(503).json({ error: 'Hisobni tekshirib bo’lmadi. Keyinroq urinib ko’ring.' });
  }
  if (!user || !user.id || !/^[0-9a-f-]{36}$/i.test(user.id)) {
    return res.status(401).json({ error: 'Hisobingizga qayta kiring.' });
  }

  const svc = { apikey: secretKey, 'Content-Type': 'application/json' };

  // 2) Darslarni o'chiramiz. Xato bo'lsa to'xtaymiz: akkaunt saqlanadi, qayta urinish mumkin.
  try {
    const del = await fetch(`${supabaseUrl}/rest/v1/shared_lessons?owner_id=eq.${user.id}`, {
      method: 'DELETE',
      headers: { ...svc, Prefer: 'return=minimal' }
    });
    if (!del.ok) {
      logEvent('delete_account_lessons_failed', { status: del.status });
      return res.status(502).json({ error: 'Darslarni o’chirib bo’lmadi. Birozdan keyin qayta urinib ko’ring.' });
    }
  } catch (_) {
    logEvent('delete_account_lessons_failed', { status: 'network_error' });
    return res.status(503).json({ error: 'Aloqa xatosi. Birozdan keyin qayta urinib ko’ring.' });
  }

  // 3) AI limit hisoblagichlari (ixtiyoriy, SQL qo'yilgan bo'lsa). Bu muhim emas, xato to'smaydi.
  try {
    const r = await fetch(`${supabaseUrl}/rest/v1/rpc/delete_user_data`, {
      method: 'POST', headers: svc, body: JSON.stringify({ p_user_id: user.id })
    });
    if (!r.ok && r.status !== 404) logEvent('delete_account_counters_failed', { status: r.status });
  } catch (_) { logEvent('delete_account_counters_failed', { status: 'network_error' }); }

  // 4) Akkauntning o'zini o'chiramiz (Google bilan kirish yozuvi ham ketadi).
  try {
    const rm = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user.id}`, {
      method: 'DELETE', headers: svc
    });
    if (!rm.ok) {
      logEvent('delete_account_user_failed', { status: rm.status });
      return res.status(502).json({ error: 'Akkauntni o’chirib bo’lmadi. Qayta urinib ko’ring yoki info@metodify.uz ga yozing.' });
    }
  } catch (_) {
    logEvent('delete_account_user_failed', { status: 'network_error' });
    return res.status(503).json({ error: 'Aloqa xatosi. Birozdan keyin qayta urinib ko’ring.' });
  }

  logEvent('delete_account_ok');
  return res.status(200).json({ ok: true });
};
