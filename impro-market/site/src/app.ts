import { Hono, type Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Env, Vars } from "./lib/types";
import { currentUser, randToken, sameOrigin } from "./lib/auth";
import { layout, IC, type Page, type Ctx } from "./views/layout";
import { etaRange } from "./lib/shop";
import { h, raw, type Raw } from "./lib/h";
import { can } from "./lib/rbac";
export type C = Context<{ Bindings: Env; Variables: Vars }>;
export const newApp = () => new Hono<{ Bindings: Env; Variables: Vars }>();

let catCache: { at: number; rows: any[] } | null = null;
let allCache: { at: number; rows: any[] } | null = null;
export async function allCats(db: D1Database) {
  if (allCache && Date.now() - allCache.at < 60000) return allCache.rows;
  const r = (await db.prepare("SELECT id,parent_id,slug,name_uz,name_ru,name_en,icon FROM categories WHERE active=1 ORDER BY sort,id").all()).results;
  allCache = { at: Date.now(), rows: r }; return r;
}
export async function topCats(db: D1Database) { return (await allCats(db)).filter((c: any) => !c.parent_id); }
export const bustCats = () => { catCache = null; allCache = null; };

export async function context(c: C) {
  const user = await currentUser(c);
  let cart = getCookie(c, "im_c"); if (!cart || !/^[a-f0-9]{32,64}$/.test(cart)) { cart = randToken(); setCookie(c, "im_c", cart, { path: "/", maxAge: 60 * 86400, sameSite: "Lax", httpOnly: true, secure: new URL(c.req.url).protocol === "https:" }); }
  const lc = getCookie(c, "lang"); const lang = ["uz", "ru", "en"].includes(lc ?? "") ? lc! : user?.lang && ["uz","ru","en"].includes(user.lang) ? user.lang : "uz";
  c.set("user", user); c.set("cart", cart); c.set("lang", lang);
}
let demoCache: { at: number; v: boolean } | null = null;
async function demoOn(db: D1Database) {
  if (demoCache && Date.now() - demoCache.at < 60000) return demoCache.v;
  const r = await db.prepare("SELECT v FROM settings WHERE k='demo_banner'").first<{ v: string }>(); demoCache = { at: Date.now(), v: r?.v === "1" }; return demoCache.v;
}
export const bustDemo = () => { demoCache = null; };
const PUBLIC_CACHEABLE = /^\/(catalog|product\/|store\/|legal\/|credits)|^\/$/;
let zoneCache: { at: number; v: Map<string, string> } | null = null;
async function zoneEta(db: D1Database, region: string) { if (!zoneCache || Date.now() - zoneCache.at > 300_000) { const r = await db.prepare("SELECT region,eta_days FROM delivery_zones").all<{ region: string; eta_days: string }>(); zoneCache = { at: Date.now(), v: new Map(r.results.map((z) => [z.region, z.eta_days])) }; } return zoneCache.v.get(region) ?? zoneCache.v.get("Toshkent shahri") ?? "2-5"; }
export async function render(c: C, p: Page, status: 200 | 400 | 403 | 404 | 500 = 200) {
  const db = c.env.DB; const u = c.get("user");
  // Cart/favourite counters are hydrated by JS (/api/me) so no per-page DB queries are needed here.
  const [all, demo] = await Promise.all([allCats(db), demoOn(db)]);
  const cc = { n: 0 }; const fc = { n: 0 };
  let flash: Ctx["flash"] = null; const f = getCookie(c, "im_f");
  if (f) { try { const [t, ...m] = decodeURIComponent(f).split("|"); flash = { t, m: m.join("|") }; } catch {} deleteCookie(c, "im_f", { path: "/" }); }
  const url = new URL(c.req.url);
  if (typeof p.body !== "string" && p.body.s.includes('<i class="eta"></i>')) { const eta = await zoneEta(db, getCookie(c, "region") ?? "Toshkent shahri"); p = { ...p, body: raw((p.body as Raw).s.replaceAll('<i class="eta"></i>', `<span class="eta">${IC.truck}<span>${etaRange(eta)}</span></span>`)) }; }
  const x: Ctx = { v: { user: u, cart: c.get("cart"), lang: c.get("lang") }, path: url.pathname + (url.search.length < 80 ? "" : ""), origin: url.origin, cats: all.filter((c: any) => !c.parent_id) as any, subs: all.filter((c: any) => c.parent_id) as any, cartCount: cc.n, favCount: fc.n, demo, flash };
  const cacheable = status === 200 && c.req.method === "GET" && !u && !flash && PUBLIC_CACHEABLE.test(new URL(c.req.url).pathname);
  c.header("cache-control", cacheable ? "private, max-age=20" : "private, no-store"); if (cacheable) c.header("vary", "cookie");
  return c.html(layout(x, p), status);
}
export function go(c: C, to: string, type?: "ok" | "err" | "info", msg?: string) {
  if (type && msg) setCookie(c, "im_f", encodeURIComponent(type + "|" + msg), { path: "/", maxAge: 30, sameSite: "Lax" });
  return c.redirect(to, 303);
}
export const safeNext = (n: string | undefined | null, d = "/") => (n && /^\/(?!\/)[\w\-./?=&%]*$/.test(n) ? n : d);
export const notFound = (c: C) => render(c, { title: "Sahifa topilmadi", noindex: true, body: h`<div class="empty"><div class="em">🔎</div><h3>Sahifa topilmadi</h3><p>Manzil noto'g'ri yoki mahsulot olib tashlangan.</p><a class="btn" href="/">Bosh sahifaga</a></div>` }, 404);
export const forbidden = (c: C) => render(c, { title: "Ruxsat yo'q", noindex: true, body: h`<div class="empty"><div class="em">🔒</div><h3>Bu sahifaga ruxsatingiz yo'q</h3><a class="btn" href="/">Bosh sahifa</a></div>` }, 403);

// Guards (server-side authorization)
export const needUser = (c: C) => { const u = c.get("user"); if (u) return null; const p = new URL(c.req.url); return go(c, "/login?next=" + encodeURIComponent(p.pathname + p.search), "info", "Davom etish uchun tizimga kiring"); };
export const csrfOk = (c: C) => c.req.method === "GET" || c.req.method === "HEAD" || sameOrigin(c);
export const needAdmin = async (c: C, perm: string) => { const u = c.get("user"); if (!u) return go(c, "/admin/login"); if (u.role !== "admin" || !can(u.admin_role, perm)) return forbidden(c); return null; };
export async function loadSeller(c: C) {
  const u = c.get("user"); if (!u || u.role !== "seller") return null;
  return await c.env.DB.prepare("SELECT sl.id,st.id store_id,sl.status,sl.commission_pct,st.name store_name FROM sellers sl JOIN stores st ON st.seller_id=sl.id WHERE sl.user_id=?").bind(u.id).first<NonNullable<Vars["seller"]>>();
}
export const fval = (b: Record<string, unknown>, k: string) => String(b[k] ?? "").trim();
export const int = (v: unknown, d = 0) => { const n = Number(String(v ?? "").replace(/\s/g, "")); return Number.isFinite(n) ? Math.trunc(n) : d; };
export { h, raw };

export const PRODUCT_SQL = `SELECT p.*, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY sort LIMIT 1) image FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.status='active' AND sl.status='approved'`;
