# AI taqdimot — yangilangan sozlamalar

## Fayllar
- `slides.js` (ildiz), `app.html` (`slides.js?v=6`), `api/generate-slides.js`, `api/slide-images.js`.

## Yangi Vercel muhit o'zgaruvchilari (Secret)
- `PIXABAY_API_KEY` — pixabay.com/api/docs (bepul ro'yxatdan o'tish).
- `PEXELS_API_KEY` — pexels.com/api (bepul).
- Ikkalasi ham ixtiyoriy: bo'lmasa faqat Wikimedia Commons ishlaydi.
- Qolganlari avvalgidek: SUPABASE_URL, SUPABASE_ANON_KEY, GROQ_API_KEY, GEMINI_SLIDES_API_KEY.
- `GROQ_SLIDES_MODEL` standarti endi `openai/gpt-oss-120b` (o'zbek tilida kuchliroq).

Kalitlarni qo'shgach qayta deploy qiling.

## Yangilanish (v7)
- `app.html` da `slides.js?v=7`.
- Yangi slayd ko'rinishlari: **Jadval** (`table`) va **Grafik** (`chart`, ustunli yoki chiziqli). Ular kod bilan chiziladi, rasm yaratish yo'q, qo'shimcha AI limit sarflamaydi. Muharrirda matn ko'rinishida tahrirlanadi.
- Auditoriya tanlovi (Darslik/Talabalar/Oddiy) olib tashlandi: bitta aniq va sodda uslub.
- Prompt'da maktab, sinf, o'quvchi, ta'lim mavzusi yo'q.
