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

## Yangilanish (v11)
- `app.html` da `slides.js?v=11`.
- Yangi dizayn uslubi: **Rangli sinf** (`maktab`). Rangli ramka (to'q sariq / moviy / binafsha), muqovada bayroqchalar, yopishtirma lentalar, rasmlar aylana va yumaloq ramkada.
- Hamma bezak kod bilan chiziladi (tashqi rasm fayli yo'q), PowerPoint'ga ham shunday o'tadi.
- Muqova, reja, rasmli va "concept" slaydlarga mavzuga mos rasm qo'yiladi. Reja slaydi faqat shu uslubda rasm oladi.
- Boshqa uslubdan shu uslubga o'tilganda rasmsiz reja slaydiga mavzu rasmi avtomatik qo'shiladi.
- Barcha uslub va slaydlardan bezak chiziqlari olib tashlandi: sarlavha ostidagi qisqa chiziq, ro'yxat oldidagi tik chiziq, xarita kartalaridagi yon chiziq.
- Rangli sinf uslubi ro'yxatda birinchi o'rinda va yangi taqdimotlar uchun standart tanlangan (app.html: slides.js?v=12).

## Yangilanish (v14) — rasmlar
- `app.html` da `slides.js?v=14`.
- Rasm manbasi: **Pexels + Pixabay** (jahon stok fotolari) asosiy. Wikimedia/Wikipedia/Openverse faqat stok rasm yetmasa zaxira.
- **MUHIM:** `PEXELS_API_KEY` va `PIXABAY_API_KEY` Vercel'da (Settings → Environment Variables) kiritilgan bo'lishi shart, aks holda faqat Wikimedia ishlaydi. Kiritgach Redeploy qiling.
- Pixabay faqat `photo` turi (vektor/illyustratsiya yo'q), kattaroq o'lcham.
- AI prompt: har 10 slaydda 3–4 ta rasm; real foto uchun aniq inglizcha so'rov. `ensureImages()` (api/generate-slides.js) AI kam rasm so'rasa, mos slaydlarga qo'shadi (cover + concept/image, teng oraliqda).
- Klient: faqat muqova mavzu rasmini avtomatik oladi; boshqa slaydlar faqat AI so'ragan so'rov bo'yicha.
