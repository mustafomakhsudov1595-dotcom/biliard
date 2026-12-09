// Scheduled jobs (every minute). Each job is idempotent and bounded.
import type { Env } from "./types";
import { expireOrders, notify, setting } from "./shop";
import { flushOutbox, tgToStaff, siteUrl } from "./tg";
import { setupBot } from "../routes/bot";

async function stockAlerts(db: D1Database) {
  const rows = (await db.prepare("SELECT a.user_id,a.product_id,p.title,p.slug,p.stock FROM stock_alerts a JOIN products p ON p.id=a.product_id WHERE p.stock>0 AND p.status='active' LIMIT 20").all<any>()).results;
  for (const r of rows) {
    await db.prepare("DELETE FROM stock_alerts WHERE user_id=? AND product_id=?").bind(r.user_id, r.product_id).run();
    await notify(db, r.user_id, "Mahsulot yana omborda", r.title, { link: `/product/${r.slug}` });
  }
}

// Tell users who favourited a product when its price dropped (queue filled by a DB trigger).
async function priceDrops(db: D1Database) {
  const rows = (await db.prepare("SELECT d.id,d.product_id,d.old_price,d.new_price,p.title,p.slug FROM price_drops d JOIN products p ON p.id=d.product_id WHERE d.done=0 LIMIT 5").all<any>()).results;
  for (const r of rows) {
    await db.prepare("UPDATE price_drops SET done=1 WHERE id=?").bind(r.id).run();
    const us = (await db.prepare("SELECT user_id FROM favorites WHERE product_id=? LIMIT 200").bind(r.product_id).all<{ user_id: number }>()).results;
    for (const u of us) await notify(db, u.user_id, "Sevimli mahsulot arzonlashdi 🔥", `${r.title}: ${r.old_price.toLocaleString("ru-RU")} → ${r.new_price.toLocaleString("ru-RU")} so'm`, { link: `/product/${r.slug}` });
  }
}

// Ask for a review ~2 days after delivery (once per order).
async function reviewAsks(db: D1Database) {
  const os = (await db.prepare(`SELECT o.id,o.number,o.user_id FROM orders o WHERE o.status='delivered' AND COALESCE(o.review_asked,0)=0
    AND (SELECT MAX(at) FROM order_events e WHERE e.order_id=o.id AND e.status='delivered')<datetime('now','-2 days') LIMIT 10`).all<any>()).results;
  for (const o of os) {
    await db.prepare("UPDATE orders SET review_asked=1 WHERE id=?").bind(o.id).run();
    await notify(db, o.user_id, `Buyurtma ${o.number} qanday bo'ldi?`, "Mahsulotga sharh qoldiring — boshqa xaridorlarga yordam beradi.", { link: `/order/${o.id}` });
  }
}

// Low stock heads-up to sellers: once per product per day.
async function lowStock(db: D1Database) {
  const day = new Date().toISOString().slice(0, 10);
  if ((await setting(db, "lowstock_day")) === day) return;
  await db.prepare("INSERT INTO settings(k,v) VALUES('lowstock_day',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(day).run();
  const rows = (await db.prepare(`SELECT sl.user_id,COUNT(*) n,GROUP_CONCAT(p.title,', ') t FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id
    WHERE p.status='active' AND p.stock BETWEEN 1 AND 3 AND p.is_demo=0 AND sl.status='approved' GROUP BY sl.user_id LIMIT 50`).all<any>()).results;
  for (const r of rows) await notify(db, r.user_id, `${r.n} ta mahsulot qoldig'i tugayapti`, String(r.t).slice(0, 200), { link: "/seller/products" });
}

// Daily admin digest at ~09:00 Tashkent (04:00 UTC).
async function digest(db: D1Database) {
  const now = new Date(); if (now.getUTCHours() !== 4) return;
  const day = now.toISOString().slice(0, 10);
  if ((await setting(db, "digest_day")) === day) return;
  await db.prepare("INSERT INTO settings(k,v) VALUES('digest_day',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(day).run();
  const q = async (s: string) => (await db.prepare(s).first<{ n: number }>())?.n ?? 0;
  const [o, g, sp, pp, tk, rt] = await Promise.all([
    q("SELECT COUNT(*) n FROM orders WHERE date(created_at)=date('now','-1 day') AND status NOT IN('cancelled','expired','pending_payment')"),
    q("SELECT COALESCE(SUM(total),0) n FROM orders WHERE date(created_at)=date('now','-1 day') AND status NOT IN('cancelled','expired','pending_payment')"),
    q("SELECT COUNT(*) n FROM sellers WHERE status='pending'"), q("SELECT COUNT(*) n FROM products WHERE status='pending'"),
    q("SELECT COUNT(*) n FROM tickets WHERE status='open'"), q("SELECT COUNT(*) n FROM returns WHERE status='requested'"),
  ]);
  await tgToStaff(db, "analytics", `☀️ <b>Kunlik hisobot</b>\nKecha: ${o} ta buyurtma, ${g.toLocaleString("ru-RU")} so'm\n\nKutayotganlar: sotuvchi ${sp}, moderatsiya ${pp}, murojaat ${tk}, qaytarish ${rt}`, "/admin/dashboard");
}

// Old queue rows and logs are pruned so D1 stays small.
async function prune(db: D1Database) {
  if (new Date().getUTCMinutes() !== 7) return;
  await db.prepare("DELETE FROM product_views WHERE day<date('now','-120 days')").run().catch(() => null);
  await db.batch([
    db.prepare("DELETE FROM tg_outbox WHERE status!='queued' AND created_at<datetime('now','-14 days')"),
    db.prepare("DELETE FROM ai_logs WHERE at<datetime('now','-60 days')"),
    db.prepare("DELETE FROM tg_link_codes WHERE expires_at<datetime('now')"),
  ]);
}

// Configure webhook/commands/menu once per BOT_SETUP_VER (re-runs after a deploy that bumps it). Marked done only if Telegram accepted it.
const BOT_SETUP_VER = "2";
async function autoSetupBot(env: Env) {
  if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET || env.TG_API) return;
  if ((await setting(env.DB, "bot_setup_ver")) === BOT_SETUP_VER) return;
  const out = await setupBot(env, await siteUrl(env.DB));
  console.log("bot setup", out.join(" | "));
  if (out.some((x) => x.startsWith("webhook: OK")) && out.some((x) => x.startsWith("getMe: @")))
    await env.DB.prepare("INSERT INTO settings(k,v) VALUES('bot_setup_ver',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(BOT_SETUP_VER).run();
}

export async function runCron(env: Env) {
  const db = env.DB; const jobs: [string, () => Promise<unknown>][] = [
    ["expire", () => expireOrders(db)], ["flush", () => flushOutbox(env, 50)], ["stock", () => stockAlerts(db)], ["reviews", () => reviewAsks(db)], ["pricedrops", () => priceDrops(db)],
    ["lowstock", () => lowStock(db)], ["digest", () => digest(db)], ["prune", () => prune(db)], ["botsetup", () => autoSetupBot(env)],
  ];
  for (const [n, f] of jobs) { try { await f(); } catch (e) { console.error("cron", n, e); } }
}
