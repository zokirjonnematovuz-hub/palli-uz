# Mock TOPIK — holat (2026-12-08, deploy qilindi)

## Ishlab turibdi (https://palli.uz)
- **Mock imtihonlari:** TOPIK I va TOPIK II mock (IBT tuzilmasi).
- **Ilovani yopish qoidasi:** ilova yopilsa yoki 15 soniyadan ko‘proq chiqib ketilsa, imtihon bekor qilinadi.
- **Tinglash:**
  - Audio fayllar `public/audio/mock/<set>/<clip>.mp3` (ElevenLabs, erkak va ayol ovozi).
  - Javobni o‘zgartirib bo‘lmaydi.
  - Audio TOPIK I'da 2 marta, TOPIK II'da 1 marta eshittiriladi.
- **Tariflar:**
  - Bepul — oyiga 3 ta mock, tinglash va o‘qish, ball va taxminiy daraja.
  - Premium — yozish bo‘limi, batafsil tahlil, IBT-klassik ekran, cheklovsiz mock.
- **To‘lov:** karta → chek rasmi → admin tasdiqlaydi → Premium 30 kunga ochiladi va Telegram'ga xabar boradi.
- **Admin panel (`/admin`):**
  - "To‘lovlar" bo‘limi: chekni ko‘rish, tasdiqlash yoki rad etish, Instagram chegirmasini belgilash.
  - Foydalanuvchiga qo‘lda Premium berish.

## Qilinishi kerak (foydalanuvchi qiladi)
Cloudflare'ga karta ma’lumotlarini qo‘shing. Ular qo‘yilmaguncha to‘lov sahifasida "rekvizitlar tez orada" yozuvi chiqadi:
- `npx wrangler pages secret put PAY_CARD --project-name palli` — karta raqami;
- `npx wrangler pages secret put PAY_CARD_OWNER --project-name palli` — karta egasining ismi;
- ixtiyoriy: `ADMIN_CHAT_ID` — yangi to‘lov haqida xabar keladigan Telegram chat ID'ingiz.

## Keyingi g‘oyalar
- Yangi mock to‘plamlari: `data/mocks/` ichiga JSON qo‘shing va `src/mock.js` dagi `SETS` ro‘yxatiga import qiling.
- Audio yaratish skripti scratchpad'da qolgan. Yangi to‘plam uchun audioni xuddi shu usulda (ElevenLabs + kesish) yaratish mumkin.

## Yozish mashg‘uloti (2026-12-08, deploy qilindi)
- Pastki menyuda “Yozish” bo‘limi. Fayllar: `public/write.js` (ekranlar), `public/write-data.js` (mavzular, namunalar, mashqlar banki), `public/write-check.js` (qoidaga asoslangan tekshiruv).
- **Bepul (xarajatsiz, brauzerda):** Oson (5), O‘rta (5), TOPIK II 51–54 (8) mavzu. Imlo, bo‘sh joy, 을/를·은/는·이에요/예요, uslub (해요/합니다 vs -다), hajm, mavzu so‘zlari tekshiriladi. Xatolar matnda belgilanadi, namuna javob va xatolar asosidagi mashqlar chiqadi.
- **Premium:** “AI ustoz tahlili” — `POST /api/write/ai`, `src/write-ai.js`, Workers AI `@cf/openai/gpt-oss-120b` (zaxira: gpt-oss-20b). Kuniga 10 ta / foydalanuvchi, butun xizmatga 400 ta / kun. Jadval: `write_ai` (migratsiya 0003). Muvaffaqiyatsiz urinish hisobga olinmaydi.
- `wrangler.toml` da `[ai] binding = "AI"`.

## Ikki tarif va IBT rejimi (2026-12-10, deploy qilindi)
- **Tariflar:**
  - Bepul — oyiga 1 ta oddiy mock (tinglash va o‘qish), IBT rejimini bir umrga 1 marta sinash.
  - Standart — 14 000 so‘m/30 kun: cheklovsiz mock, yozish bo‘limi, tahlil, ovoz/klaviatura tekshiruvi, tartiblash kartochkalari.
  - IBT Pro — 25 000 so‘m/30 kun (Instagram obunachisiga 15 000): Standart + IBT rejimi + AI ustoz.
  - Kod: `src/mock.js` (`PRICES`, `planOf`), migratsiya `0005_plans.sql` (`users.plan`, `payments.plan`, `mock_attempts.mode/plan`).
- **IBT rejimi (`public/mock.js`):**
  - Tinglash: 대기 (5 s, ikki savolli audioda 9 s) → 듣기 (audio o‘zi) → 풀이 (15 s), keyin avtomatik keyingi savol.
  - O‘qish/yozish: 이전 / 전체 문제 (30 s da o‘zi yopiladi) / 답안 제출 / 다음.
  - Oq-ko‘k ekran, 수험번호 va 현재시간 yuqori panelda.
- **Audio:** hamma audio 2 marta eshitiladi (haqiqiy imtihonda 1 marta — ekranda izoh bor). Fayllar `.m4a` (AAC), har bir gap ovozi bir xil balandlikka keltirilgan (o‘g‘il bola ovozi avval ~25 dB past edi). Asl mp3 nusxalari scratchpad'da edi.
- TOPIK II vaqtlari tuzatildi: 읽기 40 daqiqa, 쓰기 50 daqiqa.

## Admin panel 2.0 (2026-12-10, deploy qilindi)
- **Bo‘limlar** (`public/admin.js`): Statistika (grafiklar, foydalanuvchi yo‘li, oylik tushum), Foydalanuvchilar (filtr va kartochka), To‘lovlar, Xabar yuborish, Promokodlar, Testlar, Arizalar, Jurnal, Sozlamalar.
- **Foydalanuvchi kartochkasi:** shaxsiy xabar, tarif berish/o‘chirish, to‘lovlar, mocklar, testlar va admin harakatlari bir joyda.
- **Ommaviy xabar:** auditoriya tanlanadi (hammaga, bepul, Standart, IBT Pro, 3 kunda tugaydigan, tugagan, 7 kun kirmagan); "palli’ni ochish" yoki havola tugmasi qo‘shish mumkin.
  - Sahifa ochiq bo‘lsa 25 tadan yuboradi; yopilsa cron davom ettiradi.
  - Botni bloklaganlar `users.bot_blocked = 1` bilan belgilanadi.
  - "Menga sinov yuborish" uchun `ADMIN_CHAT_ID` kerak.
- **Promokodlar:** `promo_codes` jadvali; to‘lov sahifasida kiritiladi.
  - Instagram chegirmasi bilan qo‘shilmaydi, arzonrog‘i olinadi.
  - Rad etilgan to‘lov promokod hisobini qaytaradi.
- **Narxlar:** `settings.prices` (admin → Sozlamalar); `PRICES` faqat boshlang‘ich qiymat.
- **Eslatmalar:** `workers/cron` (Worker `palli-cron`) har 10 daqiqada `POST /api/cron/tick` chaqiradi.
  - Kalit: `CRON_KEY` secret, Pages va Worker'da bir xil.
  - Obuna tugashiga 3 kun qolganda va tugagan kuni bir martadan yozadi, faqat 09:00–21:00 oralig‘ida.
- **Migratsiya:** `0006_admin.sql`.

## Saytga Telegram orqali kirish (2026-12-10)
- Saytda asosiy tugma "Telegram orqali kirish". Ism va username bilan kirish "Telegram’siz kirish" tugmasi ortida qoldi.
- **Ish tartibi:**
  1. Sayt `POST /api/auth/tg-link` orqali bir martalik kod oladi va foydalanuvchini `t.me/Palliuzbot?start=login_KOD` ga yuboradi.
  2. Bot "Ha, kirishni tasdiqlayman" tugmasini yuboradi.
  3. Sayt `POST /api/auth/tg-link/check` ni har 2 soniyada so‘rab, o‘zi kiradi.
  - Kod 10 daqiqa amal qiladi va faqat bir marta ishlaydi.
- **Webhook:** `POST /api/tg/webhook`; `secret_token` TOKEN_SECRET'dan hosil qilinadi.
  - Bot /start ga javob beradi va "palli’ni ochish" tugmasini yuboradi.
  - Botni bloklash va ochish (`my_chat_member`) avtomatik `users.bot_blocked` ga yoziladi.
  - Ulash: admin → Sozlamalar → "Botni saytga ulash".
- **Migratsiya:** `0007_tg_login.sql`.
