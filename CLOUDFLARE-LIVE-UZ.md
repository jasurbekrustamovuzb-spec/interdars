# Jonli viktorinani Cloudflare bilan ishga tushirish

Bu o‘zgarish faqat jonli viktorinaning aloqa qatlamini Cloudflare Durable Objects’ga ulash imkonini beradi. Login va mavjud ma’lumotlar Supabase’da qoladi. Boshqa o‘yin rejimlari Supabase’dan foydalanishda davom etadi.

## Hozirgi holat

Worker `https://interdars-live.jasurbekrustamov-uzb.workers.dev` manziliga joylandi. Brauzer orqali sinov javobi va tasdiq almashishi tekshirildi. Saytning yangi fayllari hali GitHub’ga yuborilmagan. `live-cloud-config.js` joylangan Worker manzilini o‘z ichiga oladi.

## Saytni ulash

O‘zgarishlarni sayt hostingiga joylashdan oldin kichik guruh bilan to‘liq viktorinani sinang. 2 000 ishtirokchilik internet sinovi hali o‘tkazilmagan.

## Mahalliy sinov

Node.js 22 yoki yangirog‘i kerak. `cloudflare` papkasida quyidagilarni bajaring.

```sh
npm ci
npm test
npm run dev -- --local --port 8799
```

Ikkinchi terminalda o‘sha papkadan quyidagilarni bajaring.

```sh
node test/adapter-smoke.mjs
node test/load-local.mjs 1 200
node test/load-local.mjs 10 200
```

Bu sinovlar faqat `127.0.0.1:8799` manziliga ulanadi. Oxirgi buyruq 10 ta xonada 200 tadan sun’iy ishtirokchi ochadi. Kompyuter resurslari cheklangan bo‘lsa, avval kichikroq son bilan sinang.

## Cloudflare’ga joylash

1. Cloudflare’ning Free akkauntiga kiring. `cloudflare` papkasida `npx wrangler login` buyrug‘ini bajaring.
2. `npm run deploy` buyrug‘ini bajaring. Chiqqan `workers.dev` manzilini oling.
3. Saytning `live-cloud-config.js` faylida `window.ID_LIVE_WORKER_URL` qiymatini shu HTTPS manziliga o‘zgartiring.
4. Sayt fayllarini hostingga joylang. Agar konfiguratsiya oldin joylangan bo‘lsa, `app.html` va `join.html` ichidagi `live-cloud-config.js?v=1` versiyasini oshiring.
5. Avval kichik guruh bilan tekshiring. Keyin ruxsat etilgan sinov muhitida haqiqiy Cloudflare joylashuvida kechikish va kunlik sarfni o‘lchang.

`live-cloud-config.js` dagi qiymat bo‘sh bo‘lsa, viktorina avvalgi Supabase aloqasidan foydalanadi. Shu qiymatni bo‘shatish orqali o‘zgarishni qaytarish mumkin.

## Cheklovlar

Har bir PIN uchun alohida Durable Object ishlatiladi. Bepul tarifning kunlik limitlari akkaunt bo‘yicha hisoblanadi. Tashkilotchining brauzeri hozir ham quiz hisobini yuritadi. 2 000 ishtirokchi uchun ishlab turgan sayt va internet orqali to‘liq sinov hali o‘tkazilmagan.

Rasmiy tariflar va limitlar uchun Cloudflare hujjatlarini ko‘ring.

- https://developers.cloudflare.com/durable-objects/platform/pricing/
- https://developers.cloudflare.com/durable-objects/platform/limits/
