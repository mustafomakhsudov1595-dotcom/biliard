import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env, User, Vars } from "./types";
type C = Context<{ Bindings: Env; Variables: Vars }>;
const enc = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ITER = 100000; // Workers cap for PBKDF2

export async function hashPassword(pw: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, k, 256));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(bits)}`;
}
export async function verifyPassword(pw: string, stored: string | null) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false;
  const [, , s, hsh] = stored.split("$");
  const again = (await hashPassword(pw, unb64(s))).split("$")[3];
  let d = 0; for (let i = 0; i < again.length; i++) d |= again.charCodeAt(i) ^ (hsh.charCodeAt(i) || 1);
  return d === 0 && again.length === hsh.length;
}
export async function sha256(s: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const randToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function createSession(c: C, userId: number) {
  const token = randToken();
  const exp = new Date(Date.now() + 14 * 864e5).toISOString();
  await c.env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(await sha256(token), userId, exp).run();
  setCookie(c, "im_s", token, { httpOnly: true, secure: new URL(c.req.url).protocol === "https:", sameSite: "Lax", path: "/", maxAge: 14 * 86400 });
}
export async function currentUser(c: C): Promise<User | null> {
  const t = getCookie(c, "im_s"); if (!t) return null;
  const u = await c.env.DB.prepare("SELECT u.id,u.phone,u.name,u.role,u.admin_role,u.status,u.lang FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'").bind(await sha256(t), new Date().toISOString()).first<User>();
  return u ?? null;
}
export async function destroySession(c: C) {
  const t = getCookie(c, "im_s");
  if (t) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(t)).run();
  deleteCookie(c, "im_s", { path: "/" });
}
export const normPhone = (p: string) => { const d = p.replace(/\D/g, ""); return d.length === 9 ? "998" + d : d; };
export const validPhone = (p: string) => /^998\d{9}$/.test(p);

// Simple DB-backed rate limit (fixed window).
export async function rateLimit(db: D1Database, key: string, max: number, windowSec: number) {
  const now = Math.floor(Date.now() / 1000);
  const r = await db.prepare("SELECT n,window_start FROM rate_limits WHERE k=?").bind(key).first<{ n: number; window_start: number }>();
  if (!r || now - r.window_start > windowSec) { await db.prepare("INSERT OR REPLACE INTO rate_limits(k,n,window_start) VALUES(?,?,?)").bind(key, 1, now).run(); return true; }
  if (r.n >= max) return false;
  await db.prepare("UPDATE rate_limits SET n=n+1 WHERE k=?").bind(key).run(); return true;
}
// CSRF: state-changing requests must come from our own origin (SameSite=Lax cookie + Origin check).
export function sameOrigin(c: C) {
  const o = c.req.header("origin"); const host = new URL(c.req.url).host;
  if (o) { try { return new URL(o).host === host; } catch { return false; } }
  const r = c.req.header("referer"); if (r) { try { return new URL(r).host === host; } catch { return false; } }
  return false;
}
