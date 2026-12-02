# 💈 Barber Book — Telegram bot + Mini App

Mijozlar yaqin barberlarni topib, onlayn bron qiladi. Barberlar o'zlari ro'yxatdan o'tib, joylashuv, narx va ish vaqtini kiritadi.

## Imkoniyatlar
**Mijoz:** masofa bo'yicha barberlar · qidiruv/filtr (yaqin, reyting, arzon, ochiq) · xizmatlarni tanlash · bo'sh vaqtlar (band vaqt chiqmaydi) · bronni bekor qilish · baho va sharh · eslatma (1 soat oldin) · bot orqali 📍 lokatsiya yuborib yaqin barberlar.
**Barber:** o'zi ro'yxatdan o'tadi · rasm yuklaydi · xizmat/narx/davomiylik · ish kunlari va soatlari · joylashuv · so'rovlarni Telegram'dagi tugma yoki panel orqali tasdiqlash/rad etish · bajarildi/kelmadi · 30 kunlik statistika.
**Himoya:** Telegram `initData` imzosi tekshiriladi, ikki kishi bir vaqtga yozila olmaydi (tranzaksiya), telefon/maydonlar tekshiriladi, mijoz uchun faol bronlar limiti.

## Ishga tushirish
1. @BotFather → `/newbot` → token. (Token chatga yuborilgan bo'lsa — `/revoke` qiling.)
2. `cp .env.example .env` va `BOT_TOKEN`, `WEBAPP_URL` (HTTPS!) ni kiriting.
3. `pip install -r requirements.txt && python main.py`
   Yoki: `docker build -t barber . && docker run -d --env-file .env -p 8080:8080 -v barber-data:/app/data barber`
4. HTTPS kerak: Render/Railway/Fly.io/VPS + Caddy yoki lokal sinov uchun `cloudflared tunnel --url http://localhost:8080`.
5. Demo ma'lumot uchun `SEED_DEMO=1`. `/admin` — statistika (`ADMIN_IDS`).

Mini App'ni Telegram'siz sinash (faqat lokal): `DEV_MODE=1`, `http://localhost:8080/?dev=1`.
Barber suratlari: demo uchun Unsplash havolalari, haqiqiy barberlar o'zlari yuklaydi.
