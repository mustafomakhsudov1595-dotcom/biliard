import { verifyInitData } from "./tg.js";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/health") return json({ ok: true, botConfigured: !!env.BOT_TOKEN });

    // Mini App login: server verifies Telegram-signed initData. Never trust initDataUnsafe.
    if (url.pathname === "/api/auth/telegram" && req.method === "POST") {
      if (!env.BOT_TOKEN) return json({ error: "bot_not_configured" }, 503);
      const { initData } = await req.json().catch(() => ({}));
      const user = await verifyInitData(initData, env.BOT_TOKEN);
      if (!user) return json({ error: "invalid_init_data" }, 401);
      return json({ user: { id: user.id, first_name: user.first_name, last_name: user.last_name, username: user.username, language_code: user.language_code } });
    }

    // Bot webhook: /start opens the Mini App.
    if (url.pathname === `/api/tg/${env.WEBHOOK_SECRET}` && req.method === "POST" && env.BOT_TOKEN) {
      const u = await req.json().catch(() => ({}));
      const chat = u.message?.chat?.id;
      if (chat) {
        await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat_id: chat, text: "IMPRO MARKET — Sizning tanlovingiz. Bizning imkoniyatimiz.",
            reply_markup: { inline_keyboard: [[{ text: "Marketni ochish", web_app: { url: url.origin } }]] } }),
        });
      }
      return json({ ok: true });
    }
    return json({ error: "not_found" }, 404);
  },
};
