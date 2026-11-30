# AI taqdimot sozlamalari

AI yaratish sahifasida `Taqdimot slaydlari` turini tanlang, PDF/Word/PowerPoint manbasini yuklang va `Taqdimot yaratish` tugmasini bosing. Matn brauzerda ajratiladi; asl fayl yuborilmaydi. Tayyor natijani ko'rib, PPTX fayl sifatida yuklab olish mumkin.

## Vercel muhit o'zgaruvchilari

Production, Preview va Development uchun server tarafda quyidagilarni sozlang:

- `SUPABASE_URL` va `SUPABASE_ANON_KEY` — foydalanuvchi sessiyasini tekshirish uchun.
- `GROQ_API_KEY` — taqdimot uchun asosiy AI API kaliti.
- `GEMINI_SLIDES_API_KEY` — Groq kvotasi/tezlik limiti, server yoki tarmoq xatosida ishlaydigan Gemini zaxira kaliti. Mavjud `GEMINI_API_KEY` test yaratish oqimiga tegishli va slayd oqimida ishlatilmaydi.
- Ixtiyoriy `GEMINI_SLIDES_MODEL` (standart `gemini-2.5-flash`) va `GROQ_SLIDES_MODEL` (standart `llama-3.3-70b-versatile`).

Kalitlar Vercel'da **Secret** sifatida saqlanadi, brauzer kodiga yoki repozitoriyga qo'shilmaydi. Environment variable'larni qo'shgach yangi deploy qiling. PPTX yaratish uchun PptxGenJS kutubxonasi browser CDN'dan yuklanadi.

Slayd so'rovi avval Groq'ga yuboriladi. Groq kvotasi tugasa yoki API, tarmoq yoki javob formati xatosi yuz bersa, mavjud `GEMINI_SLIDES_API_KEY` orqali Gemini'ga avtomatik o'tadi. Groq muvaffaqiyatli javob berganda Gemini ishlatilmaydi. Slayd endpoint foydalanuvchi sessiyasini tekshiradi va bitta sessiyada 12 soniyalik oraliqni qo'llaydi.

