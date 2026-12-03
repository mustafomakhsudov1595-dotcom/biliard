# IMPRO MARKET — site (Cloudflare Workers + Hono + D1)

Mijoz sayti, Seller Center (`/seller`) va Admin panel (`/admin`) — bitta Worker, bitta D1 bazasi.

## Lokal ishga tushirish va test

```bash
cd site && npm install
# .dev.vars (git'da yo'q) — faqat TEST kalitlari:
#   SETUP_TOKEN=test-setup-token-123456
#   CLICK_SERVICE_ID=111   CLICK_MERCHANT_ID=222   CLICK_SECRET_KEY=test-click-secret
bash test/run.sh        # toza lokal DB + seed + dev server + 132 ta E2E tekshiruv
```

E2E qamrovi: ochiq sahifalar, kirish nazorati (RBAC, CSRF), admin bootstrap, ro'yxatdan o'tish, sotuvchini tasdiqlash,
mahsulot moderatsiyasi, savat/checkout (COD), buyurtma bajarish → ledger, payout (maker≠checker), qaytarish/refund,
Click webhook (imzo, qayta yuborish, summa), audit log.

## Production

```bash
npx wrangler d1 migrations apply impro-market --remote
npx wrangler deploy
# Maxfiy kalitlar (hech qachon repoga yozilmaydi):
npx wrangler secret put SETUP_TOKEN      # birinchi Super Admin uchun, bir martalik
npx wrangler secret put CLICK_SERVICE_ID / CLICK_MERCHANT_ID / CLICK_SECRET_KEY / PAYME_MERCHANT_ID / PAYME_KEY
```

Birinchi Super Admin: `/admin/setup` (SETUP_TOKEN + telefon + parol). Admin mavjud bo'lsa, sahifa yopiladi.

## Hali tugallanmagan (halol ro'yxat)

- Haqiqiy mahsulot rasmlari: hozir neytral placeholder. Sotuvchilar rasm yuklaydi yoki Unsplash/Pexels API kaliti beriladi.
- Click/Payme: interfeys va webhook tayyor, lekin merchant kalitlarisiz o'chiq. Payme sandbox sertifikatsiyasidan o'tmagan.
- SMS OTP (Eskiz) ulanmagan; kirish telefon + parol bilan.
- Kuryer integratsiyasi va jonli treking yo'q (holatlarni sotuvchi/xodim kiritadi).
- Tarjima: to'liq o'zbekcha; ru/en faqat navigatsiya matnlari.
- Huquqiy matnlar qoralama — yurist ko'rib chiqishi shart.
- Ombor (warehouse), reklama kabineti, firibgarlik signallari yo'q.
