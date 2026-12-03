# Telegram Mini App delivery model

The customer storefront runs **inside Telegram** (Mini App) and also as a normal website (SEO, non-Telegram users).

- **Entry**: bot menu button + `/start` inline `web_app` button → `MINI_APP_URL`.
- **Auth**: client sends `Telegram.WebApp.initData`; API verifies HMAC-SHA256 (key = HMAC("WebAppData", BOT_TOKEN)), checks `auth_date` freshness (`TELEGRAM_INITDATA_MAX_AGE_SEC`), then upserts `User` + `TelegramIdentity` and issues a short-lived session. Never trust `initDataUnsafe`.
- **Phone**: requested via `requestContact` (bot-verified) — OTP fallback outside Telegram.
- **UI**: Telegram theme params mapped onto IMPRO tokens; MainButton for Checkout/Pay; BackButton for navigation; safe-area aware; mobile-first.
- **Payments**: Click/Payme/Uzcard/Humo via redirect/webview; completion only via verified provider webhook.
- **Bot**: notifications (order status, refunds), `/start`, `/orders`; webhook path includes secret; token never leaves the server.
- **Seller Center / Admin**: regular responsive web apps (desktop-heavy); sellers may also get order alerts in Telegram.
- **Secrets**: token lives in env/secret manager. It was shared in chat → rotate via @BotFather before any deployment.
