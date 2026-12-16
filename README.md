# palli.uz — TOPIK 1–2급 so‘z testi

Telegram Mini App: foydalanuvchi koreyscha so‘zni ko‘radi (eshitishi ham mumkin) va 4 ta o‘zbekcha variantdan to‘g‘risini tanlaydi. Natijalar va haftalik/umumiy reyting saqlanadi.

- **So‘zlar:** 2703 ta, `data/words.json`. 1-daraja (TOPIK I) — 1571 ta: 1급, 2급 va 3–4급 kitobidagi boshlang‘ich (초급) so‘zlar. 2-daraja (TOPIK II) — 1132 ta: 3–4급 kitobidagi o‘rta (중급) va yuqori (고급) so‘zlar. (2026-12-13 da 2급 so‘zlari TOPIK I ga o‘tkazildi.)
- **Test:** 20 ta savol, har biriga 15 soniya. To‘g‘ri javob — 10 ball, tez javob uchun +5 gacha bonus (maksimum 300 ball)
- **Kirish:** Telegram ichida — avtomatik (ism va @username Telegram’dan, tasdiqlangan ✓). Oddiy brauzerda (Instagram foydalanuvchilari uchun) — ism + Telegram/Instagram username
- **Reyting:** har bir ishtirokchining eng yaxshi natijasi, 1급/2급, “Bu hafta” (har dushanba, Toshkent vaqti bilan yangilanadi) va “Umumiy”
- **Natija kartochkasi:** story formatidagi rasm (Telegram story, saqlab olish, do‘stlarga yuborish)
- **Admin panel:** `https://palli.uz/admin` — statistika, foydalanuvchilar, testlar, Excel (CSV) eksport, bloklash

Texnologiya: Cloudflare Pages (sayt + API) va Cloudflare D1 (baza). Bepul tarif bu loyihaga bemalol yetadi.

## Joriy holat

| | |
|---|---|
| Telegram bot | [@Palliuzbot](https://t.me/Palliuzbot) |
| Sayt | https://palli.uz (va www.palli.uz; zaxira: https://palli-481.pages.dev) |
| D1 baza | `palli-db` (EEUR hududi) |
| O‘rnatilgan kalitlar | `BOT_TOKEN`, `TOKEN_SECRET`, `ADMIN_PASSWORD` |

Kodni o‘zgartirgandan keyin qayta joylash:

```powershell
npm run deploy
```

---

## Joylash: bir martalik sozlash

Quyidagi buyruqlarni PowerShell’da, loyiha papkasida ishga tushiring.

### 1. Telegram bot yaratish

1. Telegram’da [@BotFather](https://t.me/BotFather) ga yozing → `/newbot` → nomi `palli`, username, masalan `palli_uz_bot`.
2. BotFather bergan **token**ni saqlab qo‘ying (uni hech kimga bermang).
3. `/newapp` → botingizni tanlang → nomi, tavsif, rasm (640×360) → **Web App URL:** `https://palli.uz` → qisqa nom, masalan `test`.
   Natijada Mini App havolasi chiqadi: `https://t.me/palli_uz_bot/test`.
4. Ixtiyoriy: `/mybots` → bot → **Bot Settings → Menu Button** → URL `https://palli.uz`, matn “Testni boshlash”. Shunda bot chatidagi tugma Mini App’ni ochadi.
5. `wrangler.toml` faylidagi `BOT_USERNAME` va `APP_SHORT_NAME` qatorlarini to‘ldiring (masalan `palli_uz_bot` va `test`).

### 2. Cloudflare

1. [dash.cloudflare.com](https://dash.cloudflare.com) da bepul hisob oching.
2. Kompyuterdan ulaning (brauzer ochiladi, ruxsat bering):

```powershell
npx --yes wrangler@4 login
```

3. Baza yarating (`eeur` — O‘zbekistonga eng yaqin hudud):

```powershell
npx --yes wrangler@4 d1 create palli-db --location=eeur
```

   Buyruq bergan `database_id` ni `wrangler.toml` faylidagi `database_id = "..."` qatoriga qo‘ying.

4. Baza jadvallarini yarating:

```powershell
npm run db:remote
```

5. Pages loyihasini yarating va birinchi marta joylang:

```powershell
npx --yes wrangler@4 pages project create palli --production-branch=main
```

```powershell
npm run deploy
```

6. Maxfiy kalitlarni kiriting (har biri qiymatni so‘raydi):

```powershell
npx --yes wrangler@4 pages secret put BOT_TOKEN --project-name=palli
```

```powershell
npx --yes wrangler@4 pages secret put TOKEN_SECRET --project-name=palli
```

```powershell
npx --yes wrangler@4 pages secret put ADMIN_PASSWORD --project-name=palli
```

   - `BOT_TOKEN` — BotFather bergan token
   - `TOKEN_SECRET` — kamida 32 belgili tasodifiy matn. Uni shu buyruq bilan yaratib olishingiz mumkin:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

   - `ADMIN_PASSWORD` — admin panel paroli (kamida 12 belgi, murakkabroq bo‘lsin)

7. Kalitlar kuchga kirishi uchun qayta joylang:

```powershell
npm run deploy
```

### 3. palli.uz domenini ulash

1. Cloudflare panelida **Add a domain** → `palli.uz` → bepul tarif.
2. Cloudflare ko‘rsatgan 2 ta **nameserver**ni domen ro‘yxatdan o‘tgan joyda (.uz registratoringiz panelida) eski NS o‘rniga yozing. Bu bir necha soatdan 24 soatgacha davom etishi mumkin.
3. **Workers & Pages → palli → Custom domains → Set up a custom domain** → `palli.uz` (xohlasangiz `www.palli.uz` ham).

Tayyor! Telegram’da `https://t.me/<bot>/<qisqa_nom>` havolasini oching.

---

## Ovoz (eshitish tugmasi)

Ilova avval `public/audio/<id>.mp3` faylini qidiradi. Fayl bo‘lmasa, qurilmaning o‘z ovozi ishlatiladi: u iPhone va kompyuterda ishlaydi, lekin **Android’dagi Telegram’da ishlamaydi**. Shuning uchun barcha so‘zlar uchun mp3 yaratib qo‘yish tavsiya etiladi:

1. [console.cloud.google.com](https://console.cloud.google.com) → yangi loyiha → **Cloud Text-to-Speech API** ni yoqing (hisob ochishda billing so‘raladi, lekin bizga kerakli hajm oyiga 1 mln belgilik bepul limit ichida, taxminan 5 ming belgi).
2. **APIs & Services → Credentials → Create credentials → API key**. Kalitni faqat Text-to-Speech API bilan cheklab qo‘ying.
3. Fayllarni yarating va joylang:

```powershell
$env:GOOGLE_TTS_KEY = "API_KALITINGIZ"; npm run audio
```

```powershell
npm run deploy
```

Erkak ovozi kerak bo‘lsa: `$env:TTS_VOICE = "ko-KR-Neural2-C"`.

---

## Lokal ishga tushirish (sinov uchun)

1. Loyiha papkasida `.dev.vars` fayli bor (lokal sinov kalitlari, internetga chiqarilmaydi).
2. Buyruqlar:

```powershell
npm run db:local
```

```powershell
npm run dev
```

3. Brauzerda `http://localhost:8788` ni oching. Admin panel: `http://localhost:8788/admin` (parol `.dev.vars` dagi `ADMIN_PASSWORD`).

## Fayllar tuzilishi

| Fayl | Vazifasi |
|---|---|
| `public/index.html`, `app.js`, `app.css` | Mini App interfeysi |
| `public/admin.html`, `admin.js` | Admin panel |
| `public/img/` | Brend rasmlari (logo, avatar, asosiy rasm) |
| `functions/api/[[path]].js` | Barcha API marshrutlari |
| `src/auth.js` | Telegram ma’lumotlarini tekshirish, tokenlar |
| `src/quiz.js` | Savol tuzish, noto‘g‘ri variantlarni tanlash, ball hisobi |
| `data/words.json` | 2703 ta so‘z (`TOPIK_1-2_jadval.pdf` va `TOPIK_3-4_jadval.pdf` dan olingan) |
| `migrations/0001_init.sql` | Baza tuzilmasi |
| `scripts/gen-audio.mjs` | mp3 yaratish skripti |

So‘z tarjimasini tuzatish uchun `data/words.json` dagi `uz` maydonini o‘zgartiring va qayta joylang. `id` raqamlarini o‘zgartirmang: ular audio fayllar nomi va eski natijalar bilan bog‘langan.
