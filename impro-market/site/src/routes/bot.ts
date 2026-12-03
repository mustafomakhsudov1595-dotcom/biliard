// Telegram bot: webhook, commands, callbacks, inline search, account linking, admin setup helper.
import { Hono } from "hono";
import type { Env, Vars } from "../lib/types";
import { tgCall, siteUrl, html as H, tgToUser, flushOutbox } from "../lib/tg";
import { shoppingAssist, findProducts, card } from "../lib/assistant";
import { setPartStatus, sellerNext, STATUS_UZ, audit } from "../lib/shop";
import { can } from "../lib/rbac";
import { rateLimit, randToken } from "../lib/auth";
import { aiEnabled } from "../lib/llm";

export const botRoutes = new Hono<{ Bindings: Env; Variables: Vars }>();

type L = "uz" | "ru" | "en";
const T: Record<string, Record<L, string>> = {
  welcome: { uz: "Salom, <b>{n}</b>! 👋\n<b>IMPRO MARKET</b> — Sizning tanlovingiz. Bizning imkoniyatimiz.\n\nMen do'kon yordamchisiman: mahsulot topaman, buyurtmangiz holatini aytaman va savollaringizga javob beraman. Shunchaki yozing, masalan: <i>«5 mln gacha telefon»</i>.", ru: "Привет, <b>{n}</b>! 👋\n<b>IMPRO MARKET</b> — маркетплейс Узбекистана.\n\nЯ помогу найти товар, узнать статус заказа и отвечу на вопросы. Просто напишите, например: <i>«телефон до 5 млн»</i>.", en: "Hi <b>{n}</b>! 👋\n<b>IMPRO MARKET</b> — marketplace of Uzbekistan.\n\nI can find products, check your order status and answer questions. Just type, e.g. <i>“phone under 5 mln”</i>." },
  help: { uz: "<b>Buyruqlar</b>\n/search <i>so'z</i> — mahsulot qidirish\n/orders — buyurtmalarim\n/order <i>IM-XXXX</i> — buyurtma holati\n/ai — AI yordamchi\n/support — operatorga murojaat\n/link — hisobni ulash\n/lang — til\n/settings — xabarnomalar\n/app — do'konni ochish", ru: "<b>Команды</b>\n/search <i>слово</i> — поиск\n/orders — мои заказы\n/order <i>IM-XXXX</i> — статус заказа\n/ai — AI-помощник\n/support — связаться с оператором\n/link — привязать аккаунт\n/lang — язык\n/settings — уведомления\n/app — открыть магазин", en: "<b>Commands</b>\n/search <i>word</i> — find products\n/orders — my orders\n/order <i>IM-XXXX</i> — order status\n/ai — AI assistant\n/support — contact an operator\n/link — link account\n/lang — language\n/settings — notifications\n/app — open the shop" },
  shop: { uz: "🛍 Do'kon", ru: "🛍 Магазин", en: "🛍 Shop" }, search: { uz: "🔎 Qidirish", ru: "🔎 Поиск", en: "🔎 Search" }, orders: { uz: "📦 Buyurtmalarim", ru: "📦 Мои заказы", en: "📦 My orders" },
  ai: { uz: "🤖 AI yordamchi", ru: "🤖 AI-помощник", en: "🤖 AI assistant" }, support: { uz: "☎️ Yordam", ru: "☎️ Поддержка", en: "☎️ Support" }, settings: { uz: "⚙️ Sozlamalar", ru: "⚙️ Настройки", en: "⚙️ Settings" },
  open: { uz: "Marketni ochish", ru: "Открыть магазин", en: "Open shop" }, view: { uz: "Ko'rish", ru: "Смотреть", en: "View" },
  need_link: { uz: "Buyurtmalarni ko'rish uchun hisobingizni ulang: saytda <b>Profil → Telegram</b> bo'limidan havola oling.", ru: "Чтобы видеть заказы, привяжите аккаунт: на сайте <b>Профиль → Telegram</b>.", en: "Link your account to see orders: on the site open <b>Profile → Telegram</b>." },
  linked: { uz: "✅ Hisobingiz ulandi, {n}! Endi buyurtma holati shu yerga keladi.", ru: "✅ Аккаунт привязан, {n}! Статусы заказов будут приходить сюда.", en: "✅ Account linked, {n}! Order updates will arrive here." },
  link_bad: { uz: "Havola eskirgan yoki noto'g'ri. Saytda yangi havola oling.", ru: "Ссылка устарела. Получите новую на сайте.", en: "Link expired. Get a new one on the site." },
  no_orders: { uz: "Hozircha buyurtmalaringiz yo'q.", ru: "Пока нет заказов.", en: "No orders yet." },
  ask_support: { uz: "Muammoingizni bitta xabarda yozing — operator javob beradi. Bekor qilish: /cancel", ru: "Опишите проблему одним сообщением — оператор ответит. Отмена: /cancel", en: "Describe your issue in one message — an operator will reply. Cancel: /cancel" },
  ticket_ok: { uz: "✅ Murojaatingiz qabul qilindi. Javob shu yerga keladi.", ru: "✅ Обращение принято. Ответ придёт сюда.", en: "✅ Request received. The reply will arrive here." },
  ask_search: { uz: "Nimani qidiramiz? So'zni yozing.", ru: "Что ищем? Напишите слово.", en: "What are we looking for? Type a word." },
  ai_intro: { uz: "🤖 Men AI yordamchiman. Mahsulot, yetkazib berish, qaytarish haqida so'rang. Men xato qilishim mumkin — narx va qoldiqni mahsulot sahifasida tekshiring.", ru: "🤖 Я AI-помощник. Спросите про товары, доставку, возврат. Я могу ошибаться — проверяйте цену и остаток на странице товара.", en: "🤖 I'm the AI assistant. Ask about products, delivery, returns. I can make mistakes — check price and stock on the product page." },
  lang_set: { uz: "Til: O'zbekcha 🇺🇿", ru: "Язык: Русский 🇷🇺", en: "Language: English 🇬🇧" },
  stop: { uz: "Aksiyalar o'chirildi. Buyurtma xabarlari davom etadi. Qayta yoqish: /settings", ru: "Рассылка акций отключена. Уведомления о заказах продолжат приходить.", en: "Promotions turned off. Order notifications continue." },
  need_login_fav: { uz: "Sevimlilarga qo'shish uchun avval /link orqali hisobni ulang.", ru: "Сначала привяжите аккаунт через /link.", en: "Link your account first via /link." },
};
const t = (l: L, k: string, v: Record<string, string> = {}) => (T[k]?.[l] ?? T[k]?.uz ?? k).replace(/\{(\w+)\}/g, (_, a) => v[a] ?? "");
const som = (n: number) => n.toLocaleString("ru-RU") + " so'm";
const norml = (c?: string): L => (c === "ru" ? "ru" : c === "en" ? "en" : "uz");

interface Chat { chat_id: string; user_id: number | null; lang: L; first_name: string | null; state: string | null; promo: number; notify: number; blocked: number }
async function upsertChat(db: D1Database, from: any, chatId: string): Promise<Chat> {
  let c = await db.prepare("SELECT * FROM tg_chats WHERE chat_id=?").bind(chatId).first<Chat>();
  if (!c) {
    await db.prepare("INSERT INTO tg_chats(chat_id,lang,first_name,username) VALUES(?,?,?,?)").bind(chatId, norml(from?.language_code), from?.first_name ?? null, from?.username ?? null).run();
    c = (await db.prepare("SELECT * FROM tg_chats WHERE chat_id=?").bind(chatId).first<Chat>())!;
  } else await db.prepare("UPDATE tg_chats SET last_seen=CURRENT_TIMESTAMP,blocked=0,first_name=COALESCE(?,first_name),username=? WHERE chat_id=?").bind(from?.first_name ?? null, from?.username ?? null, chatId).run();
  return c;
}
const userOf = (db: D1Database, c: Chat) => c.user_id ? db.prepare("SELECT id,name,role,admin_role,status FROM users WHERE id=? AND status='active'").bind(c.user_id).first<any>() : Promise.resolve(null);
const setState = (db: D1Database, id: string, s: string | null) => db.prepare("UPDATE tg_chats SET state=? WHERE chat_id=?").bind(s, id).run();

export async function botUsername(env: Env): Promise<string | null> {
  const s = (await env.DB.prepare("SELECT v FROM settings WHERE k='bot_username'").first<{ v: string }>())?.v; if (s) return s;
  const me = await tgCall(env, "getMe"); const u = me.result?.username; if (u) await env.DB.prepare("INSERT INTO settings(k,v) VALUES('bot_username',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(u).run();
  return u ?? null;
}

function mainKb(l: L, base: string) {
  return { keyboard: [[{ text: t(l, "shop"), web_app: { url: base } }, { text: t(l, "search") }], [{ text: t(l, "orders") }, { text: t(l, "ai") }], [{ text: t(l, "support") }, { text: t(l, "settings") }]], resize_keyboard: true, is_persistent: true };
}
const send = (env: Env, chat: string, text: string, extra: Record<string, unknown> = {}) => tgCall(env, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra });

async function sendProducts(env: Env, chatId: string, l: L, items: ReturnType<typeof card>[]) {
  const base = await siteUrl(env.DB);
  for (const p of items.slice(0, 5)) {
    const cap = `<b>${H(p.title)}</b>${p.brand ? `\n${H(p.brand)}` : ""}\n💰 <b>${som(p.price)}</b>${p.old_price && p.old_price > p.price ? ` <s>${som(p.old_price)}</s>` : ""}\n${p.stock > 0 ? "✅" : "⛔️"} ${p.stock > 0 ? (l === "ru" ? "В наличии" : l === "en" ? "In stock" : "Omborda bor") : (l === "ru" ? "Нет в наличии" : l === "en" ? "Out of stock" : "Omborda yo'q")}`;
    const kb = { inline_keyboard: [[{ text: t(l, "view"), web_app: { url: `${base}/product/${p.slug}` } }, p.stock > 0 ? { text: "❤️", callback_data: `fav:${p.id}` } : { text: "🔔", callback_data: `nf:${p.id}` }]] };
    const img = p.image && /^\/(img\/p|media)\//.test(p.image) ? base + p.image : null;
    if (img) { const r = await tgCall(env, "sendPhoto", { chat_id: chatId, photo: img, caption: cap, parse_mode: "HTML", reply_markup: kb }); if (r.ok) continue; }
    await send(env, chatId, cap, { reply_markup: kb });
  }
}

async function ordersView(env: Env, chat: Chat, l: L) {
  const u = await userOf(env.DB, chat); if (!u) return send(env, chat.chat_id, t(l, "need_link"));
  const os = (await env.DB.prepare("SELECT id,number,status,total,created_at FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 5").bind(u.id).all<any>()).results;
  if (!os.length) return send(env, chat.chat_id, t(l, "no_orders"));
  const base = await siteUrl(env.DB);
  return send(env, chat.chat_id, os.map((o) => `📦 <b>${H(o.number)}</b> — ${H(STATUS_UZ[o.status] ?? o.status)}\n${som(o.total)} · ${o.created_at.slice(0, 10)}`).join("\n\n"), { reply_markup: { inline_keyboard: os.map((o) => [{ text: o.number, web_app: { url: `${base}/order/${o.id}` } }]) } });
}

async function runAssistant(env: Env, chat: Chat, l: L, text: string) {
  const u = await userOf(env.DB, chat);
  await tgCall(env, "sendChatAction", { chat_id: chat.chat_id, action: "typing" });
  const hist = chat.state?.startsWith("ai:") ? JSON.parse(chat.state.slice(3) || "[]") : [];
  const r = await shoppingAssist(env, { text, history: hist, lang: l, actor: `tg:${chat.chat_id}`, userId: u?.id ?? null, chatId: chat.chat_id });
  const base = await siteUrl(env.DB);
  await send(env, chat.chat_id, H(r.reply), r.escalate ? { reply_markup: { inline_keyboard: [[{ text: t(l, "support"), callback_data: "sup" }]] } } : r.products.length ? {} : { reply_markup: { inline_keyboard: [[{ text: t(l, "open"), web_app: { url: base + "/catalog" } }]] } });
  if (r.products.length) await sendProducts(env, chat.chat_id, l, r.products);
  const next = [...hist, { role: "user", content: text.slice(0, 300) }, { role: "assistant", content: r.reply.slice(0, 300) }].slice(-6);
  await setState(env.DB, chat.chat_id, "ai:" + JSON.stringify(next));
}

async function startCmd(env: Env, chat: Chat, l: L, payload: string, from: any) {
  const db = env.DB; const base = await siteUrl(db);
  if (payload.startsWith("link_")) {
    const row = await db.prepare("SELECT user_id FROM tg_link_codes WHERE code=? AND expires_at>datetime('now')").bind(payload.slice(5).toUpperCase()).first<{ user_id: number }>();
    if (!row) return send(env, chat.chat_id, t(l, "link_bad"), { reply_markup: mainKb(l, base) });
    const u = await db.prepare("SELECT id,name,role FROM users WHERE id=? AND status='active'").bind(row.user_id).first<any>();
    if (!u) return send(env, chat.chat_id, t(l, "link_bad"));
    await db.batch([db.prepare("UPDATE tg_chats SET user_id=? WHERE chat_id=?").bind(u.id, chat.chat_id), db.prepare("DELETE FROM tg_link_codes WHERE user_id=?").bind(u.id), db.prepare("UPDATE users SET telegram_id=? WHERE id=? AND (telegram_id IS NULL OR telegram_id=?)").bind(String(from?.id ?? chat.chat_id), u.id, String(from?.id ?? chat.chat_id))]);
    await audit(db, u.id, "tg.link", "user", u.id);
    return send(env, chat.chat_id, t(l, "linked", { n: H(u.name ?? "") }) + (u.role === "seller" ? "\n\n🏪 Sotuvchi sifatida yangi buyurtmalar shu yerga keladi." : u.role === "admin" ? "\n\n🛡 Admin: /stats buyrug'i mavjud." : ""), { reply_markup: mainKb(l, base) });
  }
  if (payload.startsWith("p_")) { const ps = await findProducts(db, "", { limit: 0 }); void ps; const p = await db.prepare(`SELECT p.*,(SELECT url FROM product_images WHERE product_id=p.id ORDER BY sort LIMIT 1) image FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.slug=? AND p.status='active' AND sl.status='approved'`).bind(payload.slice(2)).first<any>(); if (p) { await send(env, chat.chat_id, t(l, "welcome", { n: H(from?.first_name ?? "") }), { reply_markup: mainKb(l, base) }); return sendProducts(env, chat.chat_id, l, [card(p)]); } }
  return send(env, chat.chat_id, t(l, "welcome", { n: H(from?.first_name ?? "") }), { reply_markup: mainKb(l, base) });
}

async function handleText(env: Env, chat: Chat, text: string, from: any) {
  const db = env.DB; const l = chat.lang; const base = await siteUrl(db);
  const lit = (k: string) => (["uz", "ru", "en"] as L[]).some((x) => T[k][x] === text);
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : lit("search") ? "/search" : lit("orders") ? "/orders" : lit("ai") ? "/ai" : lit("support") ? "/support" : lit("settings") ? "/settings" : "";
  const arg = text.startsWith("/") ? text.slice(text.indexOf(" ") + 1 === 0 ? text.length : text.indexOf(" ") + 1).trim() : "";
  switch (cmd) {
    case "/start": return startCmd(env, chat, l, arg === text ? "" : arg, from);
    case "/help": case "/menu": return send(env, chat.chat_id, t(l, "help"), { reply_markup: mainKb(l, base) });
    case "/app": return send(env, chat.chat_id, "🛍", { reply_markup: { inline_keyboard: [[{ text: t(l, "open"), web_app: { url: base } }]] } });
    case "/search": {
      if (!arg || arg === text) { await setState(db, chat.chat_id, "search"); return send(env, chat.chat_id, t(l, "ask_search")); }
      return doSearch(env, chat, l, arg);
    }
    case "/orders": return ordersView(env, chat, l);
    case "/order": { const u = await userOf(db, chat); if (!u) return send(env, chat.chat_id, t(l, "need_link")); const o = await db.prepare("SELECT id,number,status,total,payment_status,payment_method FROM orders WHERE number=? AND user_id=?").bind(arg.toUpperCase(), u.id).first<any>(); if (!o) return send(env, chat.chat_id, t(l, "no_orders")); return send(env, chat.chat_id, `📦 <b>${H(o.number)}</b>\n${H(STATUS_UZ[o.status] ?? o.status)} · ${som(o.total)}\n${H(o.payment_method)} / ${H(o.payment_status)}`, { reply_markup: { inline_keyboard: [[{ text: t(l, "view"), web_app: { url: `${base}/order/${o.id}` } }]] } }); }
    case "/ai": await setState(db, chat.chat_id, "ai:[]"); return send(env, chat.chat_id, t(l, "ai_intro"));
    case "/support": case "/sos": { const u = await userOf(db, chat); if (!u) return send(env, chat.chat_id, t(l, "need_link")); await setState(db, chat.chat_id, "support"); return send(env, chat.chat_id, t(l, "ask_support")); }
    case "/cancel": await setState(db, chat.chat_id, null); return send(env, chat.chat_id, "OK", { reply_markup: mainKb(l, base) });
    case "/lang": return send(env, chat.chat_id, "🌐", { reply_markup: { inline_keyboard: [[{ text: "🇺🇿 O'zbekcha", callback_data: "lang:uz" }, { text: "🇷🇺 Русский", callback_data: "lang:ru" }, { text: "🇬🇧 English", callback_data: "lang:en" }]] } });
    case "/link": { const u = await userOf(db, chat); return send(env, chat.chat_id, u ? `✅ ${H(u.name ?? "")}` : t(l, "need_link"), u ? { reply_markup: { inline_keyboard: [[{ text: "Uzish / Unlink", callback_data: "unlink" }]] } } : {}); }
    case "/settings": { const u = await userOf(db, chat); return send(env, chat.chat_id, `⚙️ ${u ? "✅ " + H(u.name ?? "") : "—"}`, { reply_markup: { inline_keyboard: [[{ text: `${chat.notify ? "🔔" : "🔕"} ${l === "ru" ? "Заказы" : l === "en" ? "Orders" : "Buyurtma xabarlari"}`, callback_data: "set:notify" }], [{ text: `${chat.promo ? "🔔" : "🔕"} ${l === "ru" ? "Акции" : l === "en" ? "Promotions" : "Aksiyalar"}`, callback_data: "set:promo" }], [{ text: "🌐 Til / Язык / Language", callback_data: "setlang" }]] } }); }
    case "/stop": await db.prepare("UPDATE tg_chats SET promo=0 WHERE chat_id=?").bind(chat.chat_id).run(); return send(env, chat.chat_id, t(l, "stop"));
    case "/subscribe": await db.prepare("UPDATE tg_chats SET promo=1 WHERE chat_id=?").bind(chat.chat_id).run(); return send(env, chat.chat_id, "✅");
    case "/stats": {
      const u = await userOf(db, chat); if (!u || u.role !== "admin" || !can(u.admin_role, "analytics")) return send(env, chat.chat_id, "⛔️");
      const q = async (s: string) => (await db.prepare(s).first<{ n: number }>())?.n ?? 0;
      const [o, g, sel, prod, tk, rt] = await Promise.all([q("SELECT COUNT(*) n FROM orders WHERE date(created_at)=date('now') AND status NOT IN('cancelled','expired','pending_payment')"), q("SELECT COALESCE(SUM(total),0) n FROM orders WHERE date(created_at)=date('now') AND status NOT IN('cancelled','expired','pending_payment')"), q("SELECT COUNT(*) n FROM sellers WHERE status='pending'"), q("SELECT COUNT(*) n FROM products WHERE status='pending'"), q("SELECT COUNT(*) n FROM tickets WHERE status='open'"), q("SELECT COUNT(*) n FROM returns WHERE status='requested'")]);
      return send(env, chat.chat_id, `📊 <b>Bugun</b>\nBuyurtmalar: <b>${o}</b>\nGMV: <b>${som(g)}</b>\n\n⏳ Sotuvchi arizalari: ${sel}\n⏳ Moderatsiya: ${prod}\n⏳ Murojaatlar: ${tk}\n⏳ Qaytarishlar: ${rt}`, { reply_markup: { inline_keyboard: [[{ text: "Admin panel", web_app: { url: base + "/admin/dashboard" } }]] } });
    }
  }
  // free text by state
  if (chat.state === "support") {
    const u = await userOf(db, chat); if (!u) return send(env, chat.chat_id, t(l, "need_link"));
    if (!(await rateLimit(db, `tgsup:${u.id}`, 5, 3600))) return send(env, chat.chat_id, "⏳");
    await db.prepare("INSERT INTO tickets(user_id,subject,body,kind) VALUES(?,?,?,'telegram')").bind(u.id, "Telegram: " + text.slice(0, 60), text.slice(0, 1500)).run();
    await setState(db, chat.chat_id, null);
    const { tgToStaff } = await import("../lib/tg"); await tgToStaff(db, "support", `☎️ Yangi murojaat (Telegram)\n${H(text.slice(0, 200))}`, "/admin/support");
    return send(env, chat.chat_id, t(l, "ticket_ok"), { reply_markup: mainKb(l, base) });
  }
  if (chat.state === "search") { await setState(db, chat.chat_id, null); return doSearch(env, chat, l, text); }
  if (text.length < 2) return;
  if (await aiEnabled(db)) return runAssistant(env, chat, l, text);
  return doSearch(env, chat, l, text);
}

async function doSearch(env: Env, chat: Chat, l: L, q: string) {
  const items = (await findProducts(env.DB, q.slice(0, 80), { limit: 5 })).map(card);
  await env.DB.prepare("INSERT INTO search_log(user_id,q,results) VALUES(?,?,?)").bind(chat.user_id, q.slice(0, 80), items.length).run();
  if (!items.length) return send(env, chat.chat_id, l === "ru" ? "Ничего не найдено. Попробуйте другое слово." : l === "en" ? "Nothing found. Try another word." : "Hech narsa topilmadi. Boshqa so'z bilan yozib ko'ring.");
  return sendProducts(env, chat.chat_id, l, items);
}

async function handleCallback(env: Env, q: any) {
  const db = env.DB; const chatId = String(q.message?.chat?.id ?? q.from.id); const chat = await upsertChat(db, q.from, chatId); const l = chat.lang; const d: string = q.data ?? "";
  const ans = (text = "", alert = false) => tgCall(env, "answerCallbackQuery", { callback_query_id: q.id, text, show_alert: alert });
  const u = await userOf(db, chat);
  if (d.startsWith("lang:")) { const nl = norml(d.slice(5)); await db.prepare("UPDATE tg_chats SET lang=? WHERE chat_id=?").bind(nl, chatId).run(); await ans(); return send(env, chatId, t(nl, "lang_set"), { reply_markup: mainKb(nl, await siteUrl(db)) }); }
  if (d === "setlang") { await ans(); return send(env, chatId, "🌐", { reply_markup: { inline_keyboard: [[{ text: "🇺🇿", callback_data: "lang:uz" }, { text: "🇷🇺", callback_data: "lang:ru" }, { text: "🇬🇧", callback_data: "lang:en" }]] } }); }
  if (d === "set:notify" || d === "set:promo") { const col = d === "set:notify" ? "notify" : "promo"; await db.prepare(`UPDATE tg_chats SET ${col}=1-${col} WHERE chat_id=?`).bind(chatId).run(); await ans("✔"); return; }
  if (d === "unlink") { await db.prepare("UPDATE tg_chats SET user_id=NULL WHERE chat_id=?").bind(chatId).run(); await ans("✔"); return send(env, chatId, "🔓 OK"); }
  if (d === "sup") { await ans(); if (!u) return send(env, chatId, t(l, "need_link")); await setState(db, chatId, "support"); return send(env, chatId, t(l, "ask_support")); }
  if (d.startsWith("fav:")) { if (!u) { await ans(t(l, "need_login_fav"), true); return; } await db.prepare("INSERT OR IGNORE INTO favorites(user_id,product_id) VALUES(?,?)").bind(u.id, Number(d.slice(4))).run(); await ans("❤️"); return; }
  if (d.startsWith("nf:")) { if (!u) { await ans(t(l, "need_login_fav"), true); return; } await db.prepare("INSERT OR IGNORE INTO stock_alerts(user_id,product_id) VALUES(?,?)").bind(u.id, Number(d.slice(3))).run(); await ans("🔔 OK"); return; }
  if (d.startsWith("sp:")) {
    const [, pid, to] = d.split(":"); if (!u || u.role !== "seller") { await ans("⛔️", true); return; }
    const own = await db.prepare("SELECT p.status FROM order_parts p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.id=? AND sl.user_id=? AND sl.status='approved'").bind(Number(pid), u.id).first<any>();
    if (!own) { await ans("⛔️", true); return; }
    const r = await setPartStatus(db, Number(pid), to, u.id); if (!r.ok) { await ans(r.error ?? "Xato", true); return; }
    await audit(db, u.id, "order.part." + to + ".tg", "order_part", Number(pid)); await ans("✔ " + (STATUS_UZ[to] ?? to));
    const nxt = sellerNext(to).filter((x) => x !== "cancelled");
    const kb = nxt.length ? { inline_keyboard: [nxt.map((x) => ({ text: STATUS_UZ[x] ?? x, callback_data: `sp:${pid}:${x}` }))] } : undefined;
    if (q.message) await tgCall(env, "editMessageText", { chat_id: chatId, message_id: q.message.message_id, text: `${q.message.text ?? ""}\n\n✅ ${STATUS_UZ[to] ?? to}`, ...(kb ? { reply_markup: kb } : {}) });
    return;
  }
  await ans();
}

async function handleInline(env: Env, q: any) {
  const text = String(q.query ?? "").trim(); const base = await siteUrl(env.DB);
  const items = text.length >= 2 ? await findProducts(env.DB, text, { limit: 10 }) : (await env.DB.prepare(`${(await import("../app")).PRODUCT_SQL} ORDER BY p.sold_count DESC LIMIT 8`).all<any>()).results;
  await tgCall(env, "answerInlineQuery", { inline_query_id: q.id, cache_time: 30, is_personal: false, results: items.map((p: any) => ({ type: "article", id: String(p.id), title: p.title, description: som(p.price) + (p.stock > 0 ? "" : " · yo'q"), ...(p.image && /^\/(img\/p|media)\//.test(p.image) ? { thumbnail_url: base + p.image } : {}), input_message_content: { message_text: `<b>${H(p.title)}</b>\n💰 ${som(p.price)}\n${base}/product/${p.slug}`, parse_mode: "HTML" }, reply_markup: { inline_keyboard: [[{ text: "IMPRO MARKET", url: `${base}/product/${p.slug}` }]] } })) });
}

export async function processUpdate(env: Env, u: any) {
  const db = env.DB;
  if (u.callback_query) return handleCallback(env, u.callback_query);
  if (u.inline_query) return handleInline(env, u.inline_query);
  if (u.my_chat_member) { const st = u.my_chat_member.new_chat_member?.status; if (u.my_chat_member.chat?.type === "private" && (st === "kicked" || st === "left")) await db.prepare("UPDATE tg_chats SET blocked=1 WHERE chat_id=?").bind(String(u.my_chat_member.chat.id)).run(); return; }
  const m = u.message; if (!m || m.chat?.type !== "private") return;
  const chat = await upsertChat(db, m.from, String(m.chat.id));
  if (!(await rateLimit(db, `tgmsg:${chat.chat_id}`, 40, 60))) return;
  if (m.contact || m.photo || m.document || m.voice) return send(env, chat.chat_id, chat.lang === "ru" ? "Пока я понимаю только текст." : chat.lang === "en" ? "I only understand text for now." : "Hozircha faqat matn tushunaman.");
  if (typeof m.text === "string") return handleText(env, chat, m.text.slice(0, 1000), m.from);
}

botRoutes.post("/api/tg/:secret", async (c) => {
  const env = c.env;
  if (!env.WEBHOOK_SECRET || c.req.param("secret") !== env.WEBHOOK_SECRET || !env.BOT_TOKEN) return c.json({ error: "not_found" }, 404);
  const hdr = c.req.header("x-telegram-bot-api-secret-token"); if (hdr && hdr !== env.WEBHOOK_SECRET) return c.json({ error: "forbidden" }, 403);
  const u: any = await c.req.json().catch(() => null); if (!u) return c.json({ ok: true });
  try { await processUpdate(env, u); } catch (e) { console.error("bot error", e); }
  try { c.executionCtx.waitUntil(flushOutbox(env, 10).catch(() => null)); } catch {}
  return c.json({ ok: true });
});

// One-click bot configuration (admin). Token never leaves the Worker.
export async function setupBot(env: Env, origin: string) {
  const out: string[] = []; const db = env.DB;
  await db.prepare("INSERT INTO settings(k,v) VALUES('site_url',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(origin).run();
  const me = await tgCall(env, "getMe"); out.push(me.ok ? `getMe: @${me.result.username}` : `getMe xato: ${me.description}`);
  if (me.ok) await db.prepare("INSERT INTO settings(k,v) VALUES('bot_username',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(me.result.username).run();
  const wh = await tgCall(env, "setWebhook", { url: `${origin}/api/tg/${env.WEBHOOK_SECRET}`, secret_token: env.WEBHOOK_SECRET, allowed_updates: ["message", "callback_query", "inline_query", "my_chat_member"], drop_pending_updates: false }); out.push(`webhook: ${wh.ok ? "OK" : wh.description}`);
  const cmds = { uz: [["start", "Boshlash"], ["search", "Mahsulot qidirish"], ["orders", "Buyurtmalarim"], ["ai", "AI yordamchi"], ["support", "Operator"], ["link", "Hisobni ulash"], ["settings", "Sozlamalar"], ["lang", "Til"], ["help", "Yordam"]], ru: [["start", "Начать"], ["search", "Поиск"], ["orders", "Мои заказы"], ["ai", "AI-помощник"], ["support", "Оператор"], ["link", "Привязать аккаунт"], ["settings", "Настройки"], ["lang", "Язык"], ["help", "Помощь"]], en: [["start", "Start"], ["search", "Search"], ["orders", "My orders"], ["ai", "AI assistant"], ["support", "Operator"], ["link", "Link account"], ["settings", "Settings"], ["lang", "Language"], ["help", "Help"]] } as Record<string, string[][]>;
  for (const [lc, list] of Object.entries(cmds)) { const r = await tgCall(env, "setMyCommands", { commands: list.map(([command, description]) => ({ command, description })), ...(lc === "uz" ? {} : { language_code: lc }) }); out.push(`commands ${lc}: ${r.ok ? "OK" : r.description}`); }
  await tgCall(env, "setMyCommands", { commands: cmds.uz.map(([command, description]) => ({ command, description })), language_code: "uz" });
  const mb = await tgCall(env, "setChatMenuButton", { menu_button: { type: "web_app", text: "Do'kon", web_app: { url: origin } } }); out.push(`menu button: ${mb.ok ? "OK" : mb.description}`);
  await tgCall(env, "setMyShortDescription", { short_description: "IMPRO MARKET — Sizning tanlovingiz. Bizning imkoniyatimiz." });
  await tgCall(env, "setMyDescription", { description: "IMPRO MARKET marketplace boti: mahsulot qidirish, buyurtma holati, AI yordamchi va operator. Do'konni ochish uchun «Do'kon» tugmasini bosing." });
  return out;
}

// ───────── Account ↔ Telegram linking (website side) ─────────
export async function createLinkCode(db: D1Database, userId: number) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const b = crypto.getRandomValues(new Uint8Array(8)); const code = [...b].map((x) => alphabet[x % alphabet.length]).join("");
  await db.batch([db.prepare("DELETE FROM tg_link_codes WHERE user_id=?").bind(userId), db.prepare("INSERT INTO tg_link_codes(code,user_id,expires_at) VALUES(?,?,datetime('now','+15 minutes'))").bind(code, userId)]);
  return code;
}
void randToken; void tgToUser;
