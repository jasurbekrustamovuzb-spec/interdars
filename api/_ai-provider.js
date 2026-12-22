/* Metodify — AI so‘rovi zaxira bilan: tartib: Gemini → Cloudflare Workers AI → Groq (Qwen) → OpenRouter.
   Muhit o‘zgaruvchilari: GEMINI_API_KEY, CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, GROQ_API_KEY, OPENROUTER_API_KEY (kamida bittasi),
   ixtiyoriy CLOUDFLARE_MODEL, GROQ_BACKUP_MODEL, OPENROUTER_MODEL.
   "_" bilan boshlangani uchun Vercel buni alohida endpoint qilmaydi. */
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

async function call(url, headers, body, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, j };
  } catch (e) {
    return { status: 0, ok: false, j: { error: { message: e && e.name } } };
  } finally { clearTimeout(timer); }
}

async function gemini(model, o, web, ms) {
  const cfg = { temperature: o.temperature, maxOutputTokens: o.maxTokens };
  if (!web) { cfg.responseMimeType = 'application/json'; if (o.schema) cfg.responseSchema = o.schema; }
  const body = { contents: [{ role: 'user', parts: [{ text: web ? o.webPrompt : o.prompt }] }], generationConfig: cfg };
  if (web) body.tools = [{ google_search: {} }];
  const r = await call('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
    { 'x-goog-api-key': process.env.GEMINI_API_KEY }, body, ms);
  const parts = r.j?.candidates?.[0]?.content?.parts;
  r.text = Array.isArray(parts) ? parts.map(p => p.text || '').join('') : '';
  return r;
}

const withFormat = o => o.prompt + (o.format ? '\n\nJavobni faqat shu JSON ko‘rinishida qaytar, boshqa matn yozma: ' + o.format : '');

async function openrouter(model, o, ms) {
  const r = await call('https://openrouter.ai/api/v1/chat/completions',
    { Authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY, 'HTTP-Referer': 'https://metodify.uz', 'X-Title': 'Metodify' },
    { model, temperature: o.temperature, max_tokens: o.maxTokens,
      messages: [{ role: 'user', content: withFormat(o) }] }, ms);
  r.text = String(r.j?.choices?.[0]?.message?.content || '');
  return r;
}

async function cloudflare(model, o, ms) {
  const r = await call('https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID.trim()) + '/ai/v1/chat/completions',
    { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN.trim() },
    { model, temperature: o.temperature, max_tokens: o.maxTokens,
      ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
      messages: [{ role: 'user', content: withFormat(o) }] }, ms);
  r.text = String(r.j?.choices?.[0]?.message?.content || '');
  if (!r.j?.error && r.j?.errors?.[0]) r.j.error = r.j.errors[0];
  return r;
}

/* Groq bepul tarifi daqiqasiga 8000 token beradi (kirish + javob). Sig'maydigan so'rov yuborilmaydi.
   Token soni taxminan: 3 belgi = 1 token. */
const GROQ_TPM = 7800, GROQ_MIN_OUT = 2000;
const groqRoom = o => GROQ_TPM - Math.ceil(withFormat(o).length / 3);

async function groq(model, o, ms) {
  const r = await call('https://api.groq.com/openai/v1/chat/completions',
    { Authorization: 'Bearer ' + process.env.GROQ_API_KEY.trim() },
    { model, temperature: o.temperature, max_completion_tokens: Math.min(o.maxTokens, groqRoom(o)),
      response_format: { type: 'json_object' },
      ...(model.includes('qwen') ? { reasoning_effort: 'none' } : {}),
      messages: [{ role: 'user', content: withFormat(o) }] }, ms);
  r.text = String(r.j?.choices?.[0]?.message?.content || '');
  return r;
}

/* o: { name, prompt, webPrompt?, schema?, format?, temperature, maxTokens, models?, parse(text), score?(data), min? }
   parse yaroqli natijani qaytaradi, aks holda null yoki xato — shunda keyingi model sinaladi.
   Natija min dan kam bo‘lsa keyingi model sinaladi; hech biri yetmasa, eng to‘lig‘i qaytadi.
   Javob: { ok:true, data, provider, web } yoki { ok:false, status, error, retryAfter } */
module.exports = async function askAI(o) {
  const budget = o.budgetMs || 52000;
  const start = Date.now();
  const hasC = !!(process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID);
  let best = null;
  const done = x => { console.log(o.name + ': javob berdi', x.provider, x.model); return x; };
  const hasG = !!process.env.GEMINI_API_KEY, hasO = !!process.env.OPENROUTER_API_KEY;
  const seen = [];

  const list = [...new Set([...(o.models || [process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite']), 'gemini-flash-latest', 'gemini-flash-lite-latest'])];
  const steps = [];
  if (hasG) {
    if (o.webPrompt) steps.push({ p: 'gemini', model: list[0], web: true });
    list.forEach(model => steps.push({ p: 'gemini', model }));
  }
  if (hasC) {
    [...new Set([process.env.CLOUDFLARE_MODEL || '@cf/openai/gpt-oss-120b', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'])]
      .forEach(model => steps.push({ p: 'cloudflare', model }));
  }
  if (process.env.GROQ_API_KEY && groqRoom(o) >= GROQ_MIN_OUT) {
    steps.push({ p: 'groq', model: process.env.GROQ_BACKUP_MODEL || 'qwen/qwen3.8-27b' });
  }
  const hasQ = steps.some(s => s.p === 'groq');
  if (hasO) {
    if (process.env.OPENROUTER_MODEL) steps.push({ p: 'openrouter', model: process.env.OPENROUTER_MODEL });
    /* openrouter/free mavjud bepul modellardan birini o‘zi tanlaydi: model o‘chirilsa ham ishlayveradi */
    steps.push({ p: 'openrouter', model: 'openrouter/free' }, { p: 'openrouter', model: 'openrouter/free' });
  }

  let skipGemini = false;
  for (const s of steps) {
    const isG = s.p === 'gemini';
    if (isG && skipGemini) continue;
    /* Oldingi provayder butun vaqtni yeb qo‘ymasin: keyingilariga joy qoldiramiz */
    const reserve = (isG && hasC ? 18000 : 0) + (s.p !== 'openrouter' && hasO ? 12000 : 0) + (s.p === 'cloudflare' && hasQ ? 8000 : 0);
    const left = budget - (Date.now() - start) - reserve;
    if (left < 4000) continue;
    const r = isG ? await gemini(s.model, o, s.web, Math.min(left, s.web ? 12000 : 22000))
      : s.p === 'cloudflare' ? await cloudflare(s.model, o, Math.min(left, 25000))
        : s.p === 'groq' ? await groq(s.model, o, Math.min(left, 15000))
          : await openrouter(s.model, o, left);
    if (r.ok) {
      try {
        const data = o.parse(r.text);
        if (data) {
          const res = { ok: true, data, provider: s.p, model: s.model, web: !!s.web };
          const score = o.score ? o.score(data) : 1;
          if (score >= (o.min || 1)) return done(res);
          console.log(o.name + ': natija to’liq emas', s.p, s.model, score);
          if (!best || score > best.score) best = { score, res };
          continue;
        }
      } catch (e) { /* yaroqsiz JSON — keyingisi */ }
      seen.push('bad');
      console.log(o.name + ': yaroqsiz javob', s.p, s.model);
      continue;
    }
    seen.push(r.status);
    console.log(o.name + ': xato', s.p, s.model, r.status, String(r.j?.error?.message || '').slice(0, 200));
    if (isG && !s.web && (r.status === 401 || r.status === 403)) skipGemini = true;
    if (r.status === 503) await sleep(700);
  }

  if (best) return done(best.res);
  if (seen.includes(429)) return { ok: false, status: 429, retryAfter: 60, error: 'AI hozir band (bepul limit tugagan). Birozdan keyin qayta urinib ko’ring.' };
  if (seen.includes('bad')) return { ok: false, status: 502, retryAfter: 10, error: 'AI to’liq javob bera olmadi. Qayta urinib ko’ring yoki sonini kamaytiring.' };
  return { ok: false, status: 503, retryAfter: 20, error: 'AI xizmati hozir band. Birozdan keyin qayta urinib ko’ring.' };
};
