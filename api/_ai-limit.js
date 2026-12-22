/* Har bir foydalanuvchi uchun kunlik AI limiti (supabase/ai-usage-limits.sql).
   Raqamlarni shu yerda o'zgartirasiz. Muhit o'zgaruvchilari: SUPABASE_URL, SUPABASE_SECRET_KEY. */
const LIMITS = { slides: 2, debate: 5, words: 5 };
const NAMES = { slides: 'taqdimot tayyorlash', debate: 'munozara mavzulari tuzish', words: 'so’z tuzish' };

function rpc(name, body) {
  const base = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  return fetch(base + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: { 'Content-Type': 'application/json', apikey: process.env.SUPABASE_SECRET_KEY || '' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(6000)
  });
}

module.exports = async function takeLimit(userId, feature) {
  const none = async () => {};
  const args = { p_user_id: userId, p_feature: feature };
  try {
    const r = await rpc('take_ai_usage', { ...args, p_limit: LIMITS[feature] });
    if (r.status === 404) { console.error('ai-limit: SQL hali ishga tushirilmagan, limit ISHLAMAYAPTI'); return { ok: true, refund: none }; }
    if (!r.ok) throw new Error('status ' + r.status);
    if (await r.json() !== true) return { ok: false, status: 429, error: `Bugun AI orqali ${NAMES[feature]} limiti (${LIMITS[feature]} ta) tugadi. Ertaga yana urinib ko’ring.` };
  } catch (e) {
    console.error('ai-limit:', e && e.message);
    return { ok: false, status: 503, error: 'AI limiti tekshirilmadi. Birozdan keyin qayta urinib ko’ring.' };
  }
  return { ok: true, refund: () => rpc('refund_ai_usage', args).catch(() => {}) };
};
