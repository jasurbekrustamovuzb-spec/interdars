# AI taqdimot sozlamalari

Taqdimot sahifasi **Yaratish** bo'limidagi "Taqdimot yaratish" bannerida ochiladi. `slides.js` faqat shu sahifa ochilganda yuklanadi (bosh sahifa tezligiga ta'sir qilmaydi).

## Fayllar joylashuvi
- `slides.js` — saytning ildizida (`app.html` yonida).
- `api/generate-slides.js` — slayd matni (Groq, zaxirada Gemini). Rasm qidirmaydi.
- `api/slide-images.js` — Wikipedia/Wikimedia Commons'dan bepul rasmlar (faqat havolalar).
- `vercel.json` — `generate-slides` 60 s, `slide-images` 20 s.

## Vercel muhit o'zgaruvchilari (Secret)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` — sessiyani tekshirish.
- `GROQ_API_KEY` — asosiy AI.
- `GEMINI_SLIDES_API_KEY` — zaxira (test uchun `GEMINI_API_KEY` alohida).
- Ixtiyoriy: `GROQ_SLIDES_MODEL` (standart `openai/gpt-oss-20b`), `GROQ_SLIDES_SEARCH_MODEL` (`openai/gpt-oss-120b`), `GEMINI_SLIDES_MODEL` (`gemini-2.5-flash`).

Kalit qo'shgach qayta deploy qiling. PPTX uchun PptxGenJS brauzerda CDN'dan yuklanadi.

## Limitlar
Bir foydalanuvchi uchun 12 soniyalik pauza; rasm qidiruvi daqiqasiga 40 ta so'rov.
