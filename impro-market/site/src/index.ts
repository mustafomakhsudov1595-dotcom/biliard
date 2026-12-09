import { newApp, context, notFound, render, h, csrfOk } from "./app";
import { authRoutes } from "./routes/auth";
import { shop } from "./routes/shop";
import { seller } from "./routes/seller";
import { misc } from "./routes/misc";
import { admin } from "./routes/admin";
import { runCron } from "./lib/cron";
import { flushOutbox } from "./lib/tg";
import { botRoutes } from "./routes/bot";
import { aiRoutes } from "./routes/ai";
import { verifyInitData } from "./lib/tg";
import type { Env } from "./lib/types";
import { setCookie, deleteCookie } from "hono/cookie";

const app = newApp();
app.use("*", async (c, next) => {
  const u0 = new URL(c.req.url); const p = u0.pathname;
  if (p.length > 1 && p.endsWith("/") && (c.req.method === "GET" || c.req.method === "HEAD")) return c.redirect(p.replace(/\/+$/, "") + u0.search, 301);
  if (p.startsWith("/api/v1/webhooks") || p.startsWith("/api/tg") || p === "/api/health") return next();
  // Design preview: /?d=1..5 picks a variant (cookie), d=0 resets. Redirects to the clean URL.
  if (c.req.method === "GET" && u0.searchParams.has("d")) { const d = u0.searchParams.get("d") ?? ""; u0.searchParams.delete("d"); if (/^[1-6]$/.test(d)) setCookie(c, "im_d", d === "1" ? "1" : d, { path: "/", maxAge: 30 * 86400, sameSite: "Lax" }); else deleteCookie(c, "im_d", { path: "/" }); return c.redirect(u0.pathname + u0.search, 302); }
  // Static assets first (css/js/logo/favicon)
  if (/\.(css|js|png|svg|ico|webp|jpg|woff2?|webmanifest)$/.test(p) && !p.startsWith("/media/") && !p.startsWith("/img/ph/")) { const r = await c.env.ASSETS.fetch(c.req.raw); if (r.status !== 404) { const h2 = new Response(r.body, r); h2.headers.set("cache-control", p.startsWith("/img/p/") ? "public, max-age=31536000, immutable" : /\.(css|js)$/.test(p) ? "public, max-age=0, must-revalidate" : "public, max-age=86400"); return h2; } }
  await context(c); await next();
  if (c.req.method === "POST" && c.env.BOT_TOKEN) { try { c.executionCtx.waitUntil(flushOutbox(c.env, 10).catch(() => null)); } catch {} }
  c.header("x-content-type-options", "nosniff"); c.header("referrer-policy", "strict-origin-when-cross-origin"); c.header("x-frame-options", "SAMEORIGIN");
});
app.route("/", botRoutes); app.route("/", aiRoutes); app.route("/", misc); app.route("/", authRoutes); app.route("/", seller); app.route("/", admin); app.route("/", shop);
app.get("/api/me", async (c) => {
  const u = c.get("user"); const [cr, fr] = await Promise.all([c.env.DB.prepare("SELECT COALESCE(SUM(qty),0) n FROM cart_items WHERE cart=?").bind(c.get("cart")).first<{ n: number }>(), u ? c.env.DB.prepare("SELECT COUNT(*) n FROM favorites WHERE user_id=?").bind(u.id).first<{ n: number }>() : Promise.resolve({ n: 0 })]);
  c.header("cache-control", "private, no-store"); return c.json({ cart: cr?.n ?? 0, fav: fr?.n ?? 0, user: u ? { name: u.name, role: u.role } : null });
});
app.get("/api/health", async (c) => c.json({ ok: true, db: !!(await c.env.DB.prepare("SELECT 1 x").first()), payments: { click: !!c.env.CLICK_SECRET_KEY, payme: !!c.env.PAYME_KEY }, bot: !!c.env.BOT_TOKEN }));
// Telegram: bot opens the website (web_app button). Optional login via signed initData.
app.post("/api/auth/telegram", async (c) => { const { initData } = await c.req.json().catch(() => ({} as any)); const u = c.env.BOT_TOKEN ? await verifyInitData(initData, c.env.BOT_TOKEN) : null; return u ? c.json({ ok: true, user: { id: u.id, first_name: u.first_name } }) : c.json({ error: "invalid_init_data" }, 401); });
app.notFound(async (c) => {
  if (!c.get("user") && !c.get("cart")) await context(c);
  const p = new URL(c.req.url).pathname;
  if (c.req.method === "GET" && /^\/admin(\/|$)/.test(p)) return c.redirect(c.get("user")?.role === "admin" ? "/admin/dashboard" : "/admin/login", 302);
  if (c.req.method === "GET" && /^\/seller(\/|$)/.test(p)) return c.redirect(c.get("user")?.role === "seller" ? "/seller/dashboard" : "/seller/login", 302);
  return notFound(c);
});
app.onError(async (err, c) => { console.error("ERR", c.req.method, c.req.path, err?.stack ?? err); try { if (!c.get("cart")) await context(c); return render(c, { title: "Xatolik", noindex: true, body: h`<div class="empty"><div class="em">⚠️</div><h3>Xatolik yuz berdi</h3><p>Iltimos, qayta urinib ko'ring. Muammo davom etsa, yordamga yozing.</p><a class="btn" href="/support">Yordam</a></div>` }, 500); } catch { return c.text("Server error", 500); } });
export default { fetch: (req: Request, env: Env, ctx: ExecutionContext) => app.fetch(req, env, ctx), scheduled: async (_e: unknown, env: Env) => { await runCron(env); } };
