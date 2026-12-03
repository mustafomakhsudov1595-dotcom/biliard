// Telegram Mini App initData verification (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
const enc = new TextEncoder();
async function hmac(key: Uint8Array, data: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}
const hex = (u: Uint8Array) => [...u].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function verifyInitData(initData: string, botToken: string, maxAgeSec = 3600, now = Date.now()): Promise<any> {
  if (!initData || !botToken) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(enc.encode("WebAppData"), botToken);
  const calc = hex(await hmac(secret, check));
  if (calc.length !== hash.length) return null;
  let diff = 0;
  for (let i = 0; i < calc.length; i++) diff |= calc.charCodeAt(i) ^ hash.charCodeAt(i);
  if (diff) return null;
  const age = now / 1000 - Number(p.get("auth_date"));
  if (!(age >= 0 && age <= maxAgeSec)) return null;
  try { return JSON.parse(p.get("user") || "null"); } catch { return null; }
}

// ───────── Bot API client, outbox, notifications ─────────
import type { Env } from "./types";
export const tgBase = (env: Env) => env.TG_API ?? "https://api.telegram.org";
export async function tgCall(env: Env, method: string, params: Record<string, unknown> = {}): Promise<{ ok: boolean; result?: any; description?: string; error_code?: number; retry_after?: number }> {
  if (!env.BOT_TOKEN) return { ok: false, description: "BOT_TOKEN not set" };
  try {
    const r = await fetch(`${tgBase(env)}/bot${env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(params) });
    const j: any = await r.json().catch(() => ({ ok: false, description: "bad json" }));
    if (!j.ok && j.parameters?.retry_after) j.retry_after = j.parameters.retry_after;
    return j;
  } catch (e: any) { return { ok: false, description: String(e?.message ?? e) }; }
}
export async function siteUrl(db: D1Database) { return (await db.prepare("SELECT v FROM settings WHERE k='site_url'").first<{ v: string }>())?.v ?? "https://impro-market.uchrashuvlar-mini-app.workers.dev"; }

export interface Out { m?: string; p: Record<string, unknown> }
export async function enqueue(db: D1Database, chatId: string, out: Out, kind = "notify", broadcastId: number | null = null) {
  await db.prepare("INSERT INTO tg_outbox(chat_id,payload,kind,broadcast_id) VALUES(?,?,?,?)").bind(chatId, JSON.stringify(out), kind, broadcastId).run();
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Queue a Telegram message for every linked chat of a user (respects the user's notification switch).
export async function tgToUser(db: D1Database, userId: number, text: string, buttons?: { text: string; url?: string; web?: string; cb?: string }[][]) {
  const chats = (await db.prepare("SELECT chat_id FROM tg_chats WHERE user_id=? AND blocked=0 AND notify=1").bind(userId).all<{ chat_id: string }>()).results;
  if (!chats.length) return 0;
  const base = await siteUrl(db);
  const kb = buttons?.map((row) => row.map((b) => b.cb ? { text: b.text, callback_data: b.cb } : b.web ? { text: b.text, web_app: { url: base + b.web } } : { text: b.text, url: b.url! }));
  for (const c of chats) await enqueue(db, c.chat_id, { p: { chat_id: c.chat_id, text, parse_mode: "HTML", disable_web_page_preview: true, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) } });
  return chats.length;
}
export const html = esc;
// Notify every staff member (by permission) who linked Telegram.
export async function tgToStaff(db: D1Database, perm: string, text: string, web?: string) {
  const { can } = await import("./rbac");
  const staff = (await db.prepare("SELECT id,admin_role FROM users WHERE role='admin' AND status='active'").all<{ id: number; admin_role: string }>()).results;
  for (const s of staff) if (can(s.admin_role, perm)) await tgToUser(db, s.id, text, web ? [[{ text: "Ochish", web }]] : undefined);
}

// Deliver queued messages (called after mutations and by cron). Batched to stay under subrequest limits.
export async function flushOutbox(env: Env, limit = 25): Promise<{ sent: number; failed: number }> {
  if (!env.BOT_TOKEN) return { sent: 0, failed: 0 };
  const db = env.DB;
  const rows = (await db.prepare("SELECT id,chat_id,payload,tries FROM tg_outbox WHERE status='queued' ORDER BY id LIMIT ?").bind(limit).all<{ id: number; chat_id: string; payload: string; tries: number }>()).results;
  if (!rows.length) return { sent: 0, failed: 0 };
  let sent = 0, failed = 0; const upd: D1PreparedStatement[] = []; let stop = false;
  for (let i = 0; i < rows.length && !stop; i += 10) {
    const chunk = rows.slice(i, i + 10);
    const res = await Promise.all(chunk.map(async (r) => { const o: Out = JSON.parse(r.payload); return { r, j: await tgCall(env, o.m ?? "sendMessage", o.p) }; }));
    for (const { r, j } of res) {
      if (j.ok) { sent++; upd.push(db.prepare("UPDATE tg_outbox SET status='sent',sent_at=CURRENT_TIMESTAMP WHERE id=?").bind(r.id)); }
      else if (j.error_code === 429) { stop = true; }
      else if (j.error_code === 403 || j.error_code === 400 && /chat not found|user is deactivated/i.test(j.description ?? "")) { failed++; upd.push(db.prepare("UPDATE tg_outbox SET status='failed',error=? WHERE id=?").bind(String(j.description).slice(0, 200), r.id), db.prepare("UPDATE tg_chats SET blocked=1 WHERE chat_id=?").bind(r.chat_id)); }
      else { const t = r.tries + 1; if (t >= 3) failed++; upd.push(db.prepare("UPDATE tg_outbox SET tries=?,status=?,error=? WHERE id=?").bind(t, t >= 3 ? "failed" : "queued", String(j.description ?? "error").slice(0, 200), r.id)); }
    }
  }
  if (upd.length) await db.batch(upd);
  return { sent, failed };
}
