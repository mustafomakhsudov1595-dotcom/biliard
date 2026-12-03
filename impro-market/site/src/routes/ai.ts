// Website side of the bot + AI: account↔Telegram linking, shopping assistant page/API, seller copilot API.
import { newApp, render, go, h, needUser, csrfOk, int, loadSeller } from "../app";
import { createLinkCode, botUsername } from "./bot";
import { shoppingAssist, sellerDescribe, priceStats } from "../lib/assistant";
import { aiEnabled } from "../lib/llm";
import { audit } from "../lib/shop";

export const aiRoutes = newApp();

const accNavLite = h`<nav class="side" aria-label="Kabinet">${[["/account", "Profil"], ["/orders", "Buyurtmalar"], ["/wishlist", "Sevimlilar"], ["/account/addresses", "Manzillar"], ["/notifications", "Bildirishnomalar"], ["/account/telegram", "Telegram"], ["/returns", "Qaytarish"], ["/support", "Yordam"], ["/account/settings", "Xavfsizlik"]].map(([hr, t]) => h`<a href="${hr}" class="${hr === "/account/telegram" ? "on" : ""}">${t}</a>`)}</nav>`;

// ───────── Telegram linking ─────────
aiRoutes.get("/account/telegram", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const chats = (await db.prepare("SELECT chat_id,first_name,username,notify,promo,blocked FROM tg_chats WHERE user_id=?").bind(u.id).all<any>()).results;
  const code = c.req.query("code") && /^[A-Z2-9]{8}$/.test(c.req.query("code")!) ? c.req.query("code")! : null;
  const bot = c.env.BOT_TOKEN ? await botUsername(c.env) : null;
  const link = bot && code ? `https://t.me/${bot}?start=link_${code}` : null;
  return render(c, { title: "Telegram", noindex: true, active: "account", body: h`<div class="panel">${accNavLite}<section><h1 style="margin-top:0">Telegram bot</h1>
  ${!bot ? h`<div class="alert info">Telegram bot hozircha sozlanmagan.</div>` : h`
  <div class="card"><h3>Hisobni ulash</h3><p class="sm muted">Buyurtma holati, to'lov va yetkazib berish haqidagi xabarlar Telegramga ham keladi. Ulash uchun ro'yxatdan o'tgan hisobingiz kerak. Havola 15 daqiqa amal qiladi.</p>
  ${link ? h`<a class="btn" href="${link}" target="_blank" rel="noopener">Telegramda ulash</a> <span class="sm muted">yoki botga yozing: <code>/start link_${code}</code></span>` : h`<form method="post" action="/account/telegram/code"><button class="btn">Ulash havolasini olish</button></form>`}
  <p class="sm muted" style="margin-top:12px">Bot: <b>@${bot}</b></p></div>`}
  ${chats.length ? h`<div class="card" style="margin-top:16px"><h3>Ulangan chatlar</h3>${chats.map((x) => h`<div class="row" style="margin-bottom:8px"><div class="grow"><b>${x.first_name ?? "Telegram"}</b> ${x.username ? "@" + x.username : ""} ${x.blocked ? h`<span class="tag warn">bot bloklangan</span>` : ""}</div><form method="post" action="/account/telegram/unlink"><input type="hidden" name="chat" value="${x.chat_id}"><button class="btn ghost sm" data-confirm="Ajratilsinmi?">Ajratish</button></form></div>`)}<p class="sm muted">Xabarnomalarni botda /settings orqali boshqaring.</p></div>` : ""}
  </section></div>` });
});
aiRoutes.post("/account/telegram/code", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const db = c.env.DB; const u = c.get("user")!; const { rateLimit } = await import("../lib/auth"); if (!(await rateLimit(db, `tglink:${u.id}`, 10, 3600))) return go(c, "/account/telegram", "err", "Juda ko'p urinish. Keyinroq qayta urinib ko'ring"); return c.redirect("/account/telegram?code=" + (await createLinkCode(db, u.id)), 303); });
aiRoutes.post("/account/telegram/unlink", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const b = await c.req.parseBody(); await c.env.DB.prepare("UPDATE tg_chats SET user_id=NULL WHERE chat_id=? AND user_id=?").bind(String(b.chat ?? ""), u.id).run(); await audit(c.env.DB, u.id, "tg.unlink", "user", u.id); return go(c, "/account/telegram", "ok", "Ajratildi"); });

// ───────── Shopping assistant ─────────
aiRoutes.get("/assistant", async (c) => {
  const on = await aiEnabled(c.env.DB);
  return render(c, { title: "AI yordamchi", desc: "IMPRO MARKET AI yordamchisi: mahsulot topish, yetkazib berish va qaytarish haqida savollar.", canonical: "/assistant", body: h`<div class="ai"><h1 style="margin-top:0">AI yordamchi</h1>
  <p class="muted sm">Do'kondagi mahsulotlar va qoidalar bo'yicha yordam beradi. U xato qilishi mumkin — narx va qoldiqni mahsulot sahifasida tekshiring.</p>
  ${on ? h`<div id="aiLog" class="ailog" aria-live="polite"><div class="aib bot">Salom! Nima qidiryapsiz? Masalan: <i>«5 mln gacha telefon»</i> yoki <i>«yetkazib berish qancha kun?»</i></div></div>
  <form id="aiForm" class="row" autocomplete="off"><input id="aiIn" maxlength="400" placeholder="Savolingizni yozing…" required style="border:1.5px solid var(--line);border-radius:12px;padding:0 14px;height:48px;flex:1"><button class="btn">Yuborish</button></form>
  <div class="row" style="flex-wrap:wrap;margin-top:10px">${["Arzon telefon", "Sovg'a uchun 300 ming gacha", "Qaytarish qoidasi", "Yetkazib berish narxi"].map((s) => h`<button type="button" class="chip aiq">${s}</button>`)}</div>
  <script src="/assistant.js?v=1" defer></script>` : h`<div class="alert info">AI yordamchi vaqtincha o'chirilgan. <a href="/support">Yordam xizmatiga</a> murojaat qiling.</div>`}</div>` });
});
aiRoutes.post("/api/ai/chat", async (c) => {
  if (!csrfOk(c)) return c.json({ error: "forbidden" }, 403);
  const b: any = await c.req.json().catch(() => null); const text = String(b?.text ?? "").trim().slice(0, 400);
  if (text.length < 2) return c.json({ error: "empty" }, 400);
  const u = c.get("user"); const ip = c.req.header("cf-connecting-ip") ?? "local";
  const hist = Array.isArray(b?.history) ? b.history.slice(-6).filter((m: any) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string").map((m: any) => ({ role: m.role, content: m.content.slice(0, 300) })) : [];
  const r = await shoppingAssist(c.env, { text, history: hist, lang: u?.lang ?? "uz", actor: u ? `u:${u.id}` : `ip:${ip}`, userId: u?.id ?? null });
  c.header("cache-control", "no-store");
  return c.json({ reply: r.reply, products: r.products, escalate: r.escalate, ai: r.ai });
});

// ───────── Seller copilot ─────────
aiRoutes.post("/api/seller/ai-describe", async (c) => {
  if (!csrfOk(c)) return c.json({ error: "forbidden" }, 403);
  const u = c.get("user"); if (!u || u.role !== "seller") return c.json({ error: "forbidden" }, 403);
  const s = await loadSeller(c); if (!s || s.status !== "approved") return c.json({ error: "forbidden" }, 403);
  const b: any = await c.req.json().catch(() => null); const title = String(b?.title ?? "").trim().slice(0, 140);
  if (title.length < 3) return c.json({ error: "Avval mahsulot nomini yozing" }, 400);
  const cat = await c.env.DB.prepare("SELECT id,name_uz FROM categories WHERE id=?").bind(int(b?.category)).first<any>();
  const r = await sellerDescribe(c.env, { title, category: cat?.name_uz ?? "", brand: String(b?.brand ?? "").slice(0, 60), notes: String(b?.notes ?? "").slice(0, 400), actor: `u:${u.id}`, userId: u.id });
  const price = cat ? await priceStats(c.env.DB, cat.id) : null;
  c.header("cache-control", "no-store");
  if (!r.ok) return c.json({ error: r.error === "rate_limited" ? "Juda ko'p so'rov. Birozdan keyin urinib ko'ring" : r.error === "disabled" ? "AI o'chirilgan" : "AI hozir javob bera olmadi", price }, 502);
  return c.json({ ...r, price });
});
