# palli.uz — to‘liq holat (2026-12-13)

Yangi chatda shu faylni o‘qing. Unda loyiha nima ekanligi, nimalar qilingani, qanday ishlashi va qoidalar yozilgan.
Tarixiy tafsilotlar `README.md` (birinchi sozlash) va `MOCK_HOLAT.md` (mock/tarif/admin bosqichlari) fayllarida.

---

## 1. Qoidalar (doim amal qilinadi)

1. **Faqat "siz".** Barcha o‘zbekcha matnlar (sayt, bot, admin, xabarlar) hurmat bilan **"siz"** shaklida yoziladi, hech qachon "sen" emas.
2. **Maxfiy ma’lumotlar faqat Cloudflare secrets’da.** Bot tokeni, parollar, karta raqami fayllarga ham, chatga ham yozilmaydi.
   - Karta yoki bank raqamini Claude hech qayerga kiritmaydi.
   - `ADMIN_PASSWORD` ochilmaydi.
   - Production’dagi `ADMIN_PASSWORD` lokal `.dev.vars` dagidan farq qiladi. Shuning uchun production admin panelda harakatlarni foydalanuvchi o‘zi bajaradi.
   - Cloudflare tokeni faqat `wrangler` orqali ishlatiladi.
3. **Lokal UI sinovi.** `.dev.vars` dagi `ADMIN_PASSWORD` vaqtincha sinov qiymatiga almashtiriladi va sinovdan so‘ng **albatta tiklanadi**: avval scratchpad’ga nusxa olinadi, keyin qaytariladi.
4. **Alohida brend.** palli — mustaqil loyiha, boshqa loyihalar bilan aralashtirilmaydi.

---

## 2. Loyiha nima

**palli.uz** — koreys tili va TOPIK tayyorgarligi uchun sayt hamda Telegram Mini App.

| | |
|---|---|
| Sayt | https://palli.uz (zaxira: https://palli-481.pages.dev) |
| Admin | https://palli.uz/admin |
| Bot | @Palliuzbot |
| Cloudflare Pages loyihasi | `palli` |
| D1 baza | `palli-db` (id `49f2b1b5-7488-4970-9201-529df8b8d7ad`, EEUR) |
| Cron Worker | `palli-cron` (`workers/cron`), har 10 daqiqada |
| Papka | `C:\Users\HP\OneDrive\Ishchi stol\palli.uz` (git repo **emas**) |

### Imkoniyatlar (hammasi ishlab turibdi)

- **So‘z testi:**
  - 2703 so‘z, 1급 va 2급.
  - 20 savol, har biriga 15 soniya; tez javob uchun bonus ball.
  - Haftalik va umumiy reyting.
  - Natija kartochkasi (story formatidagi rasm).
- **Mock TOPIK (IBT tuzilmasi):**
  - TOPIK I va TOPIK II to‘plamlari: `data/mocks/t1-01.json`, `t2-01.json`.
  - Tinglash audiosi `public/audio/mock/` da (ElevenLabs).
  - Ilova yopilsa yoki 15 soniyadan ortiq chiqib ketilsa, imtihon bekor qilinadi.
- «Yozish» bo‘limi ikki yorliqdan iborat: **So‘z yozish** (`hand*.js`) va **쓰기 · matn** (`write*.js`). Pastki menyudagi «Yozish» oxirgi ochilgan yorliqni ochadi (`localStorage palli.writeTab`).
- **So‘z yozish** (`hand*.js`, `hand.css`):
  - yo‘l xaritasi: Harflar (24) → Bo‘g‘in yasash (43) → Birinchi so‘zlar (8 mavzu × 4, rasmli) → TOPIK 1급…6급 (725/705/620/646/612/617 so‘z);
  - har kuni 4 ta so‘z: har bir bo‘g‘in uchun «ustidan chizish» va «xotiradan» kataklari; tugmalar: Tinglash, Klaviatura (ekrandagi koreys klaviaturasi), Orqaga, Tozalash, Ko‘rsatish (chiziqlarni yozib ko‘rsatadi), Video (Reels uchun toza ekran);
  - tekshiruv brauzerda, taxminiy: chizilgan shakl shrift harfi bilan solishtiriladi (`judge()`, chegaralar `LIM`);
  - kunning birinchi tugatilgan mashqi reytingga **+10 ball** (test natijasiga qo‘shiladi), «Natijamni botga yuborish» tugmasi bor;
  - fon musiqasi: `public/audio/hand-bg.mp3` qo‘yilsa, tugma o‘zi chiqadi (hozir fayl yo‘q);
  - so‘z ro‘yxatlari: `node scripts/build-hand.mjs` → `public/hand/l1…l6.json` (`data/words.json` + `data/words56.json`).
- **«So‘z ovchisi» o‘yini** (`game.js`, `game.css`; «So‘z yozish» xaritasidagi karta): so‘zlar tepadan tushadi, foydalanuvchi tarjimasini yozadi. Ikki rejim: 한국어 → o‘zbekcha va o‘zbekcha → 한국어 (telefonning o‘z klaviaturasi). 3 ta jon; 2 xato javob = 1 jon; tushib ketgan so‘z = 1 jon; vaqt cheklovi yo‘q. So‘zlar «Birinchi so‘zlar»dan boshlanib 1급…6급 gacha qiyinlashadi. Ball: +10, 2 soniyadan tez +5, ketma-ket 5 ta to‘g‘ri — 10 soniya ×2. Ovozlar brauzerda yasaladi (xatoda o‘rdakning «g‘ak»i). O‘yin reytingi o‘yin ichida, cheklovsiz: haftalik/umumiy jami ball (`game_runs`). Server natijani tekshiradi: soniyasiga 2 so‘zdan va so‘z boshiga 30 balldan ko‘p bo‘lmaydi.
- **So‘z kartochkalari** (`cards.js`, `cards.css`, `src/cards.js`; «So‘z» bo‘limining tepasida): barcha 2703 so‘z osondan qiyinga (초급 → 중급 → 고급, daraja ichida kitob tartibi). Kartani bosish — aylanib tarjimasi chiqadi; chapga surish yoki ✕ — «Bilmayman», o‘ngga surish yoki ✓ — «Bilaman», ↩ — oxirgi kartani qaytarish (50 tagacha). Kompyuterda: bo‘sh joy, ←, →, Z. Rejimlar: yangi so‘zlar (keyingi ko‘rilmagan so‘zdan davom etadi), «Bilmaganlarni takrorlash», «Bilganlarni tekshirish». «Mening so‘zlarim» ekrani — ikki qoziq ro‘yxati, so‘zni qo‘lda boshqa qoziqqa o‘tkazish mumkin. Ma’lumot: `card_marks` (user_id, word_id, known), API: `GET /cards?mode=new|bad|good&limit=&skip=`, `POST /cards/mark {id, known: true|false|null}`. Reytingga ta’sir qilmaydi.
- **쓰기 · matn** (`write*.js`). Premium foydalanuvchilarga Workers AI tahlil qiladi (`/write/ai`).
- **Xizmatlar/arizalar** (`services.js`).
- **Tarif (2026-12-18 dan bitta):**
  - **Palli Pro** — yagona pullik tarif, 15 000 so‘m / 30 kun (ichki nomi `pro`). Hamma pullik imkoniyatlar shunda: cheklovsiz mock va IBT rejimi, 쓰기, tahlil, AI ustoz, AI talaffuz bahosi.
  - Narx admin → Sozlamalar’da (`settings.prices.one`, boshlang‘ichi `PRICES.one` — `src/mock.js`). Eski `std`/`pro`/`proIg` narxlari e’tiborga olinmaydi.
  - **Promokod va Instagram chegirmasi yo‘q** (API, to‘lov sahifasi va admin bo‘limi olib tashlandi; `promo_codes` jadvali bazada qoldi).
  - Eski Standart obunachilari ham muddati tugaguncha Palli Pro imkoniyatlarini oladi (`planOf` → faqat `pro` yoki `free`).
  - **Istalgan summa**: foydalanuvchi istalgan summani (minimal yo‘q) o‘tkazib chek yuboradi (`x-kind: donate`, `x-amount`), `payments.plan = 'donate'`. Avtomatik kun hisobi yo‘q: tasdiqlashda admin Palli Pro necha kunga ochilishini o‘zi yozadi (`days`, 0 — hech narsa ochilmaydi, faqat rahmat xabari).
  - **Izoh**: to‘lov sahifasida ixtiyoriy izoh (saytga nima qo‘shilsin yoki istalgan fikr), `x-comment` sarlavhasida `encodeURIComponent` bilan, 1000 belgigacha → `payments.comment` (migratsiya 0017). Admin «To‘lovlar» jadvalida va Telegram xabarida ko‘rinadi.
  - **Bepul: har bo‘limda oyiga 2 ta urinish** (`FREE_PER_MONTH = 2`). Hisob `free_uses` jadvalida (migratsiya 0016), mock — `mock_attempts` bo‘yicha (oddiy va IBT birga). Server yozadi: `test/start` (quiz), `type/start`, `game/start`, `mock/start`, `write/ai` (writeai); brauzer bo‘limlari boshida `POST /free/use {section: hand|cards|listen|write}`. AI talaffuz — shu oy bepul dars ochilgan bo‘lsa ishlaydi. Tugaganda 402 `{code:'limit', section, title}` → `api()` to‘lov oynasini ochadi (`openPaywall`, «4 juft qora ko‘z» hazili bilan). Javobdagi `_free.left` bo‘yicha «yana N ta bepul urinish qoldi» toast chiqadi.
  - «Qo‘shimcha tariflar» (xizmatlar) kartasi bosh sahifadan olib tashlandi; `services.js` va admin «Arizalar» kodda qoldi.
- **To‘lov jarayoni:**
  1. Foydalanuvchi kartaga to‘laydi va chek rasmini yuboradi.
  2. Admin chekni tasdiqlaydi.
  3. Tarif 30 kunga ochiladi va foydalanuvchiga Telegram xabari boradi.
  - Yangi chek kelganda admin Telegram’iga xabar ketadi (`ADMIN_CHAT_ID`).
- **Kirish:**
  - Telegram ichida — avtomatik.
  - Brauzerda asosiy usul — **"Telegram orqali kirish"**:
    1. Sayt deep-link ochadi: `t.me/Palliuzbot?start=login_CODE`.
    2. Bot tasdiqlash tugmasini ko‘rsatadi.
    3. Foydalanuvchi tugmani bosadi; sayt har 2 soniyada so‘rab turgani uchun avtomatik kiradi.
  - "Telegram’siz kirish" (ism + username) zaxira sifatida qolgan.
  - Google bilan kirish **kechiktirilgan**.
- **Bot buyruqlari:**
  - `/start`, `/help` — salomlashish va Mini App tugmasi.
  - `/start login_CODE` — saytga kirishni tasdiqlash.
  - `/id` — foydalanuvchining Telegram ID raqami.
  - Boshqa xabarlarga aloqa ma’lumoti bilan javob beradi.
  - Botni bloklash va blokdan chiqarish `bot_blocked` ga yoziladi.
- **Admin panel 2.0** (`public/admin.html` + `admin.js`):
  - **Navigatsiya:** kompyuterda chap panel; telefonda chap tepada burger tugmasi, menyu yuqoridan tushadi. Bo‘limlar guruhlangan:
    - **Asosiy:** Statistika, To‘lovlar, Foydalanuvchilar.
    - **Marketing:** Xabar yuborish, Promokodlar.
    - **Ma’lumotlar:** Testlar, Arizalar, Jurnal.
    - **Tizim:** Sozlamalar.
  - **Statistika:** kunlik grafiklar (7/30/90 kun), voronka, oylik tushum.
  - **Foydalanuvchilar:** qidiruv, filtrlar, CSV. Kartochkada xabar yozish, tarif berish yoki olish, bloklash va tarix bor.
  - **Ommaviy xabar:**
    - auditoriyalar: hammasi, bepul, obunachilar, std, pro, 3 kunda tugaydi, tugagan, 7 kun faol emas;
    - Telegram ko‘rinishidagi preview, "Menga sinov yuborish" va progress.
  - **Promokodlar:** foiz, tarif, limit, muddat.
  - **Jurnal:** admin harakatlari yoziladi.
  - **Sozlamalar:** narxlar, eslatmalar yoqish yoki o‘chirish, bot holati va "Botni saytga ulash" (webhook).
- **Avtomatik eslatmalar** (cron):
  - tarif tugashiga 3 kun qolganda va tugagan kuni;
  - faqat 09:00–21:00 (Toshkent) oralig‘ida;
  - to‘xtab qolgan ommaviy xabarlarni davom ettiradi.

---

## 3. Texnik tuzilma

```
functions/api/[[path]].js   — butun API (router, ~1700 qator)
src/auth.js                 — token, HMAC, deriveSecret(env, label)
src/http.js                 — javob yordamchilari
src/mock.js                 — mock to‘plamlari, PRICES, priceFor, promoPrice
src/quiz.js                 — so‘z testi mantiqi
src/write-ai.js             — yozish AI tahlili
public/index.html, app.js, app.css — SPA (h() hyperscript, Screens, go())
public/mock.js              — mock + to‘lov ekrani (promo maydoni, x-promo header)
public/write*.js, services.js
public/hand.js, hand-data.js, hand.css, hand/l1…l6.json — yozish mashqi
public/game.js, game.css — «So‘z ovchisi» o‘yini
public/cards.js, cards.css — So‘z kartochkalari; src/cards.js — so‘zlar tartibi
migrations/0010_cards.sql — card_marks jadvali
public/admin.html, admin.js — admin panel
workers/cron/               — palli-cron Worker (scheduled → POST /api/cron/tick, x-cron-key)
migrations/0001…0009        — D1 sxemasi (0008 — yozish mashqi, 0009 — o‘yin)
scripts/bump-version.mjs    — predeploy: index.html/admin.html dagi ?v= ni yangilaydi
scripts/gen-audio.mjs       — so‘z audiolari
data/words.json, data/mocks/*.json
```

### API yo‘llari (`/api/...`)

- **Ommaviy:**
  - `config`, `me`, `leaderboard`, `summary`;
  - `auth/telegram`, `auth/guest`, `auth/tg-link`, `auth/tg-link/check`;
  - `test/start|answer`;
  - `mock/home|start|next|answer|heartbeat|abandon`, `mock/result/:id`, `mock/write-grade` (yozishni AI bilan baholash);
  - `card/:id`;
  - `write/ai`;
  - `hand/state`, `hand/done`, `hand/share`;
  - `game/start`, `game/end`, `game/board`;
  - `pay/info|promo|submit`;
  - `service/info|request`.
- **Tizim:**
  - `tg/webhook` — `secret_token` = HMAC(TOKEN_SECRET, 'palli:tg-webhook') ning dastlabki 48 hex belgisi;
  - `cron/tick` — `x-cron-key` header talab qilinadi.
- **Admin** (ADMIN_PASSWORD bilan):
  - `stats`, `audiences`, `users`, `users/:id`, `users/:id/premium|message`;
  - `payments`, `payments/:id`, `payments/:id/receipt`;
  - `tests`, `services`;
  - `broadcasts`, `broadcasts/:id/step|cancel`;
  - `promos`, `promos/:code`;
  - `log`, `settings`, `bot`, `bot/webhook`.

### Baza (asosiy jadvallar)

- `users` (tarif, muddati, `bot_blocked`, tg_id, handle…);
- `results`, `mock_*`;
- `payments` (`promo`, `base_amount`);
- `services`;
- `broadcasts`;
- `promo_codes` (code PK NOCASE, percent, plan any|std|pro, max_uses, used, expires_at, active);
- `reminders_sent` (user_id, kind exp3|exp0, until);
- `admin_log`;
- `settings` (`prices` JSON, `reminders`, `tg_login`; 30 soniya kesh);
- `login_codes` (code, user_id, created_at, done_at; 10 daqiqa TTL, bir martalik);
- `hand_progress` (user_id, data JSON: har bosqichdagi joy va `cur`), `hand_days` (user_id, day, points, words — kuniga bitta, reytingga qo‘shiladi);
- `game_runs` (id, user_id, mode, started_at, finished_at, score, words) — «So‘z ovchisi» o‘yinlari.

### Cloudflare secrets (Pages `palli`)

`ADMIN_CHAT_ID` (6420246424 — foydalanuvchining Telegram ID’si, maxfiy emas), `ADMIN_PASSWORD`, `BOT_TOKEN`, `CRON_KEY`, `PAY_CARD`, `PAY_CARD_OWNER`, `TOKEN_SECRET`.

`palli-cron` Worker’ida ham `CRON_KEY` bor. Oddiy o‘zgaruvchilar (`wrangler.toml`): `BOT_USERNAME`, `SITE_URL`. Bog‘lamalar: `DB` (D1), `AI` (Workers AI).

---

## 4. Buyruqlar

```powershell
npm run deploy                     # predeploy ?v= ni oshiradi, keyin Pages’ga joylaydi
npx wrangler@4 d1 migrations apply palli-db --remote
npx wrangler@4 pages secret list --project-name palli
npx wrangler@4 pages secret put NOMI --project-name palli   # qiymat stdin orqali
cd workers/cron; npx wrangler@4 deploy                      # cron Worker
```

**Lokal sinov:**
- `.claude/launch.json` dagi `palli-dev` konfiguratsiyasi (port 8788, `--persist-to <scratchpad>/wstate`) ishlatiladi.
- Lokal migratsiya: `npx wrangler@4 d1 migrations apply palli-db --local --persist-to <scratchpad>/wstate`.
- Lokal `BOT_TOKEN` yaroqsiz, shuning uchun Telegram’ga haqiqiy xabar ketmaydi.
- Sinovdan keyin `.wrangler/tmp` o‘chiriladi.

Deploydan keyin tekshirish: `curl -s "https://palli.uz/admin?q=$RANDOM"`. Edge yangilanishi bir necha soniya kechikishi mumkin.

---

## 5. Hal qilingan muammolar (takrorlanmasin)

- **`replaceChildren` ga `null` berilsa,** sahifada "null" matni chiqadi → `.filter(Boolean)` ishlatiladi.
- **`display:grid` `hidden` atributini bosib ketadi** → `[hidden]{display:none!important}` qo‘shilgan.
- **Keng jadval butun admin sahifasini yonga surib yuborgan edi** → grid ustunlari `minmax(0,1fr)`, bolalarga `min-width:0`, jadval faqat `.tbl-wrap` ichida suriladi.
- **Telegram javoblari:**
  - 403 yoki 400 "chat not found" → foydalanuvchiga `bot_blocked=1` qo‘yiladi;
  - 429 → ommaviy xabar to‘xtaydi va cron uni keyinroq davom ettiradi.
- **Ommaviy xabar** 25 tadan, ~45 ms oraliq bilan yuboriladi. Bir vaqtda faqat bitta ommaviy xabar ishlaydi.

---

## 6. Keyingi g‘oyalar (hali qilinmagan)

- Google bilan kirish (kechiktirilgan).
- Yangi mock to‘plamlari: `data/mocks/` ga JSON qo‘shib, `src/mock.js` dagi `SETS` ga import qilinadi. Audio — ElevenLabs.
- Admin: ommaviy xabarga rasm qo‘shish, rejalashtirilgan yuborish.
- **«Tingla — Yoz — Gapir»** (YouTube o‘rniga, foydalanuvchi qarori): o‘zimiz ElevenLabs’da ovozlagan audio darslar — mavzular («Mening oilam», «Eng yaqin do‘stim»…), hikoya yoki dialog (A/B/C so‘zlovchilar). Har bir jumlaning ovozi alohida fayl, shuning uchun vaqt belgilash kerak emas. Talaffuz tekshiruvi (Workers AI Whisper) faqat **IBT Pro (25 000)** tarifida.
  - Ovoz yaratish uchun Cloudflare secret kerak: `npx wrangler pages secret put ELEVENLABS_API_KEY --project-name palli` (kalit ElevenLabs → Developers → API Keys; kalitni faylga yoki chatga yozmang). Kalit bo‘lmasa admin har jumlaga o‘z audio faylini yuklashi mumkin.
  - Ovozlar D1 dagi `lesson_audio` jadvalida (xesh bo‘yicha), `/api/audio/<xesh>` orqali beriladi. Hech bir darsda ishlatilmagan ovozlar saqlashda avtomatik o‘chadi.
  - Eski `videos`, `video_progress` jadvallari bazada qoldi (ishlatilmaydi).
- Yozish mashqi: so‘zlarni bo‘g‘inlab aytadigan ElevenLabs audiosi (hozir brauzer ovozi), fon musiqasi fayli.

## 7. Oxirgi o‘zgarishlar tarixi

- **12-08:**
  - Mock TOPIK, to‘lov, yozish mashg‘uloti.
- **12-10:**
  - Ikki tarif va IBT rejimi.
  - Admin panel 2.0.
  - Cron Worker.
  - Telegram orqali kirish.
  - Bot webhook ulandi; buni foydalanuvchi o‘zi qildi.
- **12-10/11:**
  - `/id` buyrug‘i qo‘shildi.
  - `ADMIN_CHAT_ID` o‘rnatildi.
  - Admin menyusi guruhlandi va burger menyu qo‘shildi.
  - Jadval tufayli sahifa yonga surilishi tuzatildi.
- **12-13:**
  - Nomi karta raqami bo‘lib qolgan noto‘g‘ri secret Cloudflare’dan o‘chirildi (foydalanuvchi o‘zi qildi, tekshirildi). Hozir 7 ta secret qolgan.
  - Yangi «Yozish mashqi» (qo‘lda yozish, harfdan 6급 gacha) qo‘shildi va palli.uz ga joylandi (masofaviy migratsiya 0008 bajarildi). Dizayn kanvasi: https://claude.ai/artifact/R9TGQcecMf2dR4vEp1XTWe
  - «Yozish» bo‘limi «So‘z yozish» va «쓰기 · matn» yorliqlariga ajratildi (pastdagi «Matn yozish» qatori olib tashlandi).
  - «So‘z ovchisi» o‘yini qo‘shildi va palli.uz ga joylandi (masofaviy migratsiya 0009 bajarildi).
  - Tezlik va xatolar tuzatildi: ilova ochilishida /config, /me va /mock/home bir vaqtda so‘raladi; brauzerdagi /audio/0.mp3 tekshiruvi (har safar 404) olib tashlandi — ovoz fayllari borligini /config dagi `audio` aytadi; telegram-web-app.js endi `defer` bilan yuklanadi.
  - So‘z testi: 2급 dagi 705 ta so‘z TOPIK I ga o‘tkazildi (TOPIK I — 1571, TOPIK II — 1132). Eski natijalar o‘zgarmadi. Qaytarish kerak bo‘lsa, data/words.json da "book":2 so‘zlarining "level" ini 2 ga qaytarish kifoya.
  - Tor ekranda (Telegram desktop oynasi, 320–360 px) sahifa yonga surilib ketishi tuzatildi: mock kartasidagi tugmalar («Oddiy mock / Standart tarif») va reyting ro‘yxatlari endi torayadi; app.css dagi 1fr ustunlar minmax(0, 1fr) ga o‘tkazildi.
  - «So‘z» bo‘limiga «So‘z kartochkalari» qo‘shildi (dizayn kanvasidagi 7–12 ekranlar bo‘yicha). «Umumiy so‘z bazasi» bloki o‘rniga kartochkalar bloki turadi, testlar «So‘z testi» sarlavhasi ostida. Yangi migratsiya: 0010_cards.sql.
  - «Qo‘shimcha tariflar»dagi 2-taklif (10 000 – 20 000 so‘m) matni aniqlashtirildi: bir martalik to‘lov, oylik emas (public/services.js).
  - «Ko‘r–Yoz–Gapir» qo‘shildi (kanvasdagi 13–20 ekranlar). Yozish bo‘limida uchinchi «Video» yorlig‘i. Videolar va jumlalarni admin paneldagi «Videolar» bo‘limida qo‘shasiz: YouTube havolasi, har bir jumlaning boshlanish/tugash vaqti, koreyscha va tarjima; «Qoralama» yoki «Saytga chiqarish». Foydalanuvchi jumlani tinglaydi (video o‘zi to‘xtaydi), yozadi (xato harflar qizil) va aytadi. O‘z ovozini yozib tinglash — bepul; AI talaffuz bahosi (Workers AI Whisper) — faqat IBT Pro, kuniga 80 ta, butun xizmatga kuniga 4000 ta chegarasi bor, ovoz saqlanmaydi. Yangi migratsiya: 0011_videos.sql; fayllar: src/video.js, public/video.js, public/video.css. palli.uz ga joylandi (masofaviy migratsiya 0011 bajarildi).
  - Admin panelda hech bir maydonga yozib bo‘lmasligi tuzatildi: document.onkeydown Escape’dan boshqa tugmalarda false qaytarib, ularni bekor qilardi. Joylandi.
  - Admin «Videolar»: vaqti belgilanmagan jumlalar uchun aniq xabar, ro‘yxatda «Vaqti belgilangan» ustuni, tez belgilash klavishlari (P — qo‘yish/pauza, Probel — jumla tugashi, B — boshlanishi). Joylandi.
  - Ko‘r–Yoz–Gapir tayyorlandi: yozish bosqichida video xira parda bilan yopiladi (videoda koreyscha subtitr bo‘lsa javob ko‘rinmasin), YouTube subtitrlari o‘chiriladi, pleyerni bevosita bosish jumla bilan cheklanadi, pleyer ostida manba («YouTube’da ochish»), ekrandagi koreys klaviaturasi (hand.js dagi KB/compose qayta ishlatildi), bosqichlarga bosib o‘tish, filtrlar va 2 qatorli nomlar. «Koreys tili shadowing» videolarining jumlalari videodagi gaplarga so‘zma-so‘z moslandi va vaqtlari YouTube subtitr vaqtlariga bog‘landi (17 va 58 jumla). Keyin 중급 video nuqta/vergul bo‘yicha 116 bo‘lakka bo‘lindi (har biriga alohida tarjima), qo‘shni bo‘laklar vaqti endi bir-biriga kirmaydi (chegara — ikki bo‘g‘in o‘rtasi). Skript: scratchpad/kyg-time.cjs + kyg-mid.cjs.
  - **YouTube «Ko‘r–Yoz–Gapir» olib tashlandi, o‘rniga «Tingla–Yoz–Gapir» audio darslari.** Yozish bo‘limidagi uchinchi yorliq — «Tinglash». Video o‘rnida so‘zlovchi kartochkasi (ismi, «gapiryapti/hikoya qiladi», katta tinglash tugmasi), matn faqat yozib bo‘lgandan keyin ko‘rinadi. Yoz (ekran klaviaturasi bilan) va Gapir (Pro: AI baho) o‘zgarmadi. Admin «Audio darslar»: nom (o‘zbekcha/koreyscha), daraja, tezlik, so‘zlovchilar va ularning ElevenLabs ovozi (Mirae, Lim Cho, Taejun yoki boshqa ID), jumlalar (A:/B: bilan ommaviy qo‘shish), «Ovozlarni yaratish», ▶ tinglash, ⤒ o‘z faylini yuklash. Matni/ovozi/tezligi o‘zgargan jumla qayta ovozlanadi; hamma jumlaning ovozi bo‘lmasa saytga chiqmaydi. Yangi migratsiya 0012_lessons.sql; fayllar: src/listen.js, public/listen.js, public/listen.css (video.* o‘chirildi). 2 ta sinov darsi (qoralama): «Mening oilam» (초급, 15 jumla), «Eng yaqin do‘stim» (중급 dialog, 16 jumla).
  - Gapir natijasida «AI eshitgani:» qatori — Whisper foydalanuvchidan nimani eshitgani ko‘rsatiladi. Joylandi.
  - **«Tez yozish»** qo‘shildi (Yozish → So‘z yozish → «Tez yozish» kartochkasi). Har kuni hamma uchun bir xil 25 ta so‘z (1–2급, src/typing.js dailyWords), har so‘z bo‘sh joy bilan tasdiqlanadi; tepada 1/25, pastda jonli WPM va soniya; to‘g‘ri so‘z to‘q sariq, xatosi qizil; yozilayotgan so‘z harflar (자모) bo‘yicha tekshiriladi. Natija: WPM, aniqlik %, vaqt, 타/분, tezlik grafigi, xato so‘zlar. «Natijamni Palli reytingiga qo‘shish» — server natijani o‘zi qayta hisoblaydi va juda tez/soxta vaqtni rad etadi; reyting «Bugun» va «Bu hafta», eng yaxshi WPM bo‘yicha. Ekran klaviaturasi va klaviatura ovozi (WebAudio, o‘chirsa bo‘ladi). Migratsiya 0013_typing.sql; fayllar: src/typing.js, public/type.js, public/type.css.
  - **«O‘yinlar» bo‘limi** qo‘shildi: pastki menyuda yangi «O‘yinlar» tugmasi (Mock · Yozish · O‘yinlar · So‘z · Reyting), ekran nomi games (app.js, GAME_LIST). Unda «So‘z ovchisi» va «Tez yozish» kartochkalari, har birida o‘zimiz chizgan SVG rasm (GAME_ART). O‘yinlardan «Orqaga» endi games ga qaytadi; Yozish bo‘limida ikki kartochka o‘rniga bitta «O‘yinlar» yo‘llanmasi qoldi. Yangi o‘yin qo‘shish: GAME_LIST va GAME_ART ga bitta yozuv.
  - **O‘yinlar ↔ So‘z kartochkalari:** O‘yinlar bo‘limida birinchi bo‘lib «So‘z kartochkalari» bloki turadi (rasm bilan; Cards.block()). Kartochkadan chiqilganda qayerdan kelgan bo‘lsa (home yoki games), o‘sha yerga qaytadi. «So‘z ovchisi»da «Qaysi so‘zlar?» tanlovi bor: «Bilmagan so‘zlarim» (standart; avval Bilmayman, keyin Bilaman, keyin umumiy darajalar) yoki «Hamma so‘zlar». «Tez yozish»da ham «Bilmagan so‘zlarim» (standart) / «Bugungi 25 so‘z»; mine rejimida so‘zlar serverda card_marks dan tuziladi va type_runs.words ga yoziladi (migratsiya 0014), natija shu so‘zlar bo‘yicha tekshiriladi. Ikkala rejim natijasi bitta reytingga tushadi.
  - **Yozish o‘yinlarida xato ovozi:** umumiy ovozlar moduli public/sfx.js (key, buzz, ding(step), fanfare; WebAudio, fayl yo‘q). «Tez yozish» xato harfni qabul qilmaydi (harflar/자모 bo‘yicha tekshiriladi, 하→한→하나 oraliq holatlari xato emas), «bzzt» + titrash + silkinish; so‘z faqat to‘liq to‘g‘ri bo‘lsa o‘tadi. Aniqlik = to‘g‘ri harflar / (to‘g‘ri + xato bosishlar); errs serverga yuboriladi (typeStats 4-parametr). «So‘z ovchisi»da harf to‘silmaydi (javobni taxmin qilib bo‘lmasin) — matn hech bir so‘zga mos kelmay qolsa bir marta «bzzt» va qizil chegara; xato javob «bzz-bzz», to‘g‘ri so‘z «ding» (ketma-ketlikda balandlashadi), kombo — qisqa kuy. Eslatma: bump-version.mjs faqat qo‘sh tirnoqli import havolalarini yangilaydi — importlarni doim "..." bilan yozing.
  - **So‘z yozish (handDo) asboblari:** «Video» tugmasi va «Ko‘rsatish» (chizish animatsiyasi) olib tashlandi; o‘rniga «O‘qib berish» — sekin (rate 0.6): harf bo‘lsa nomi va ㅏ bilan o‘qilishi (ㅍ → 피읖, 파), so‘z bo‘lsa bo‘g‘inma-bo‘g‘in, keyin butun so‘z. «Tinglash» va katakni bosish ham yolg‘iz harfni nomi bilan aytadi (JAMO_NAME, hand.js). videoMode kodi qoldi, lekin tugmasi yo‘q.
- **12-16:**
  - **TOPIK II mock: yozish (쓰기) bo‘limi AI bilan baholanadi.**
    - Yozish bo‘limi bor Standart va IBT Pro foydalanuvchilari uchun ishlaydi.
    - Natija sahifasi darhol ochiladi; "AI baholamoqda…" yozuvi 15–35 soniya turadi, keyin umumiy ball haqiqiy 300 ballik bo‘ladi: tinglash + o‘qish + yozish. Darajada "AI bahosi bilan" yozuvi chiqadi.
    - Mezonlar TOPIK'ka yaqin:
      - 1-topshiriq (20 ball) — ㉠ va ㉡;
      - 2-topshiriq (30 ball) va 3-topshiriq (50 ball) — mazmun 7/12, tuzilish 7/12, til 16/26.
    - Har bir topshiriq bo‘yicha ochiladigan blok: ball, mezonlar bo‘yicha ball, o‘zbekcha izoh, matndan olingan xatolar → to‘g‘ri varianti, maslahatlar.
    - Javob bo‘sh bo‘lsa, AI chaqirilmaydi va 0 ball qo‘yiladi.
    - Natija `mock_attempts.result` ga yoziladi, ya'ni bir urinish faqat bir marta baholanadi. Eski urinishlar ham natija sahifasi ochilganda baholanadi.
    - Baholash umumiy kunlik AI chegarasiga (`AI_GLOBAL_DAILY`) kiradi; `write_ai` jadvalida task='mock' bo‘lib yoziladi. Shaxsiy "AI ustoz" limitiga (`AI_DAILY`) kirmaydi.
    - Bir vaqtda ikki marta baholanmasligi uchun 2 daqiqalik qulf ishlatiladi (`settings` jadvalida `wgrade:<id>` kaliti).
    - Fayllar: `src/mock-write-ai.js` (yangi), `src/mock.js` (`applyWriteGrade`, `needsWriteGrade`), API, `public/mock.js` (`writeFeedback`), `app.css` (`.mk-w*`). Joylandi.
- **12-17:**
  - Loyiha GitHub’ga ulandi: yopiq repo `zokirjonnematovuz-hub/palli-uz` (`main`). `.gitignore` da `.dev.vars*`, `.claude/settings.local.json` va `reyting_hammasi.*` (foydalanuvchilarning ismlari) bor. Repo ochiq qilinmasin: unda pullik mock javoblari (`data/mocks`) bor.
  - Admin → Foydalanuvchilar: ro‘yxat endi ID bo‘yicha tartibli (yangi ro‘yxatdan o‘tganlar tepada). Qo‘shimcha saralash: eski ro‘yxatdan o‘tganlar, oxirgi kirganlar, ko‘p test ishlaganlar; tanlov `localStorage` (`palli.admin.usersSort`) da saqlanadi.
- **12-18:**
  - Tariflar bitta qilindi: **Palli Pro, 15 000 so‘m**, promokodsiz; qo‘shimcha «Qo‘llab-quvvatlash» to‘lovi (istalgan summa). Tafsilot — 2-bo‘lim, «Tarif».
  - Mock bosh sahifasining tepasiga **«Tez yozish · shu hafta»** bloki qo‘yildi: eng tez 3 talik (ism bilan) va eng sekin 3 talik (ismsiz, o‘zi bo‘lsa «Siz»); pastki uchlik kamida 4 ishtirokchida chiqadi. API: `GET /type/podium?period=week|day`. Kod: `type.js` → `podium()`, `type.css` (`.tp-*`).
  - **Faollik statistikasi:** `app.js` dagi `Track` har ekranda o‘tkazilgan faol vaqtni yig‘adi (ilova ko‘rinib turgan va oxirgi 3 daqiqada teginilgan vaqt), daqiqada bir marta va yopilishda `POST /api/track` ga yuboradi. Jadval `screen_time` (migratsiya 0015): kun × foydalanuvchi × ekran → ochilishlar va ms. Server faqat ma’lum ekranlarni qabul qiladi, bir yuborishda ekran boshiga ≤ 15 daqiqa.
  - Admin → **Faollik** (`GET /admin/activity?days=1|7|30|90`): bo‘limlar vaqt bo‘yicha tartibda, kirganlar soni, ochilishlar, kishi boshiga vaqt, ekranlar kesimi, kunlik faollar grafigi va «umuman ochilmagan bo‘limlar». Foydalanuvchi kartochkasida — oxirgi 30 kundagi bo‘limlari.
  - Admin grafiklaridagi sana yozuvi «2026-» bo‘lib kesilardi → endi «dd.mm».
- **12-18 (2):**
  - Hamma bo‘limlarda oyiga 2 ta bepul urinish, keyin Palli Pro (15 000) yoki istalgan summa (summaga qarab kun). To‘lov oynasida jamoa haqida hazil: «4 kishi ishlaydi — 4 juft qora ko‘z sizga tikilib turibdi». AI ustoz va AI talaffuz endi bepulga ham (cheklov ichida) ochiq. Tafsilot — 2-bo‘lim, «Tarif».
- **12-18 (3):** Istalgan summadagi avtomatik kun hisobi olib tashlandi — kunni admin tasdiqlashda yozadi (0 = ochilmaydi). To‘lov sahifasiga ixtiyoriy izoh maydoni qo‘shildi (migratsiya 0017).
