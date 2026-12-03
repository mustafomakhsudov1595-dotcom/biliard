import { newApp, render, go, h, int, needUser, csrfOk, notFound, topCats, type C } from "../app";
import { e, som } from "../lib/h";
import { capturePayment, audit } from "../lib/shop";
import { catIconInner } from "../views/icons";
import type { Env } from "../lib/types";
import { PHOTO_CREDITS } from "../lib/credits";
export const misc = newApp();

// ───────── Media (D1-backed uploads; validated by magic bytes) ─────────
const SIGS: [string, number[]][] = [["image/jpeg", [0xff, 0xd8, 0xff]], ["image/png", [0x89, 0x50, 0x4e, 0x47]], ["image/webp", [0x52, 0x49, 0x46, 0x46]], ["application/pdf", [0x25, 0x50, 0x44, 0x46]]];
export async function saveMedia(db: D1Database, f: unknown, owner: number, allowPdf = false, max = 700 * 1024): Promise<{ id?: string; error?: string }> {
  if (!(f instanceof File) || f.size === 0) return {};
  if (f.size > max) return { error: `Fayl hajmi ${Math.round(max / 1024)} KB dan oshmasin` };
  const buf = new Uint8Array(await f.arrayBuffer()); const sig = SIGS.find(([, s]) => s.every((b, i) => buf[i] === b));
  if (!sig || (sig[0] === "application/pdf" && !allowPdf)) return { error: "Faqat JPG, PNG yoki WEBP rasm yuklash mumkin" };
  if (sig[0] === "image/webp" && String.fromCharCode(...buf.slice(8, 12)) !== "WEBP") return { error: "Fayl turi noto'g'ri" };
  const id = crypto.randomUUID().replace(/-/g, "");
  await db.prepare("INSERT INTO media(id,mime,data,size,owner_id) VALUES(?,?,?,?,?)").bind(id, sig[0], buf, buf.length, owner).run();
  return { id };
}
misc.get("/media/:id", async (c) => {
  const m = await c.env.DB.prepare("SELECT mime,data,owner_id FROM media WHERE id=?").bind(c.req.param("id")).first<any>(); if (!m) return c.text("Not found", 404);
  if (m.mime === "application/pdf") { const u = c.get("user"); if (!u || !(u.role === "admin" || (u.role === "seller" && m.owner_id === u.id))) return c.text("Forbidden", 403); } // documents are private
  return new Response(new Uint8Array(m.data), { headers: { "content-type": m.mime, "cache-control": m.mime === "application/pdf" ? "private, no-store" : "public, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
});
// Neutral product placeholder (used until a real photo is uploaded). Clearly not a product photo.
misc.get("/img/ph/:n", (c) => {
  const q = new URL(c.req.url).searchParams; const hue = int(q.get("h"), 250) % 360; const t = (q.get("t") ?? "").slice(0, 22); const slug = (q.get("c") ?? "default").replace(/[^a-z-]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue},45%,97%)"/><stop offset="1" stop-color="hsl(${hue},38%,91%)"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="176" r="86" fill="#fff" opacity=".75"/><g transform="translate(140 116) scale(5)" fill="none" stroke="hsl(${hue},55%,52%)" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${catIconInner(slug)}</g><text x="200" y="314" font-size="21" font-family="Manrope,Inter,sans-serif" font-weight="800" text-anchor="middle" letter-spacing="2" fill="hsl(${hue},30%,34%)">${e(t.toUpperCase())}</text><text x="200" y="372" font-size="11.5" font-family="Manrope,Inter,sans-serif" text-anchor="middle" fill="hsl(${hue},14%,56%)">Rasm yuklanmagan</text></svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
});

// ───────── SEO ─────────
misc.get("/robots.txt", (c) => { const o = new URL(c.req.url).origin; return c.text(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /seller\nDisallow: /cart\nDisallow: /checkout\nDisallow: /account\nDisallow: /api\nSitemap: ${o}/sitemap.xml\n`); });
misc.get("/sitemap.xml", async (c) => {
  const o = new URL(c.req.url).origin; const db = c.env.DB;
  const [ps, cs, ss] = await Promise.all([db.prepare("SELECT p.slug,p.created_at FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.status='active' AND sl.status='approved' LIMIT 5000").all<any>(), db.prepare("SELECT slug FROM categories WHERE active=1").all<any>(), db.prepare("SELECT st.slug FROM stores st JOIN sellers sl ON sl.id=st.seller_id WHERE sl.status='approved'").all<any>()]);
  const u = (p: string, d?: string) => `<url><loc>${o}${p}</loc>${d ? `<lastmod>${d.slice(0, 10)}</lastmod>` : ""}</url>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u("/")}${u("/catalog")}${cs.results.map((x) => u("/catalog/" + x.slug)).join("")}${ss.results.map((x) => u("/store/" + x.slug)).join("")}${ps.results.map((x) => u("/product/" + x.slug, x.created_at)).join("")}</urlset>`, { headers: { "content-type": "application/xml" } });
});

// ───────── Payment initiation (never marks anything paid) ─────────
misc.get("/pay/:id/:provider", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const env = c.env; const prov = c.req.param("provider");
  const o = await env.DB.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").bind(int(c.req.param("id")), u.id).first<any>(); if (!o) return notFound(c);
  if (o.status !== "pending_payment") return go(c, `/order/${o.id}`);
  const origin = new URL(c.req.url).origin; let url: string | null = null;
  if (prov === "click" && env.CLICK_SERVICE_ID && env.CLICK_MERCHANT_ID) url = `https://my.click.uz/services/pay?service_id=${encodeURIComponent(env.CLICK_SERVICE_ID)}&merchant_id=${encodeURIComponent(env.CLICK_MERCHANT_ID)}&amount=${o.total}&transaction_param=${encodeURIComponent(o.number)}&return_url=${encodeURIComponent(origin + "/order/" + o.id)}`;
  if (prov === "payme" && env.PAYME_MERCHANT_ID) url = "https://checkout.paycom.uz/" + btoa(`m=${env.PAYME_MERCHANT_ID};ac.order_id=${o.number};a=${o.total * 100};c=${origin}/order/${o.id}`);
  return render(c, { title: "To'lov", noindex: true, body: url ? h`<div class="card" style="max-width:520px;margin:32px auto"><h1 style="margin-top:0">To'lov: ${o.number}</h1><p>Summa: <b>${som(o.total)}</b></p><p class="sm muted">To'lov provayder sahifasida amalga oshadi. Buyurtma faqat provayder serverimizga to'lovni tasdiqlaganidan keyin «to'langan» bo'ladi. To'lov muddati: 30 daqiqa.</p><a class="btn block" href="${url}" rel="noopener">Provayderga o'tish</a></div>` : h`<div class="card" style="max-width:520px;margin:32px auto"><h1 style="margin-top:0">To'lov usuli hali ulanmagan</h1><div class="alert err">Bu to'lov provayderi uchun merchant kalitlari sozlanmagan. Buyurtma <b>to'langan emas</b>.</div><p class="sm muted">Administrator provayder kalitlarini kiritgach to'lov ishlaydi. Hozircha buyurtmani bekor qilib, naqd to'lov bilan qayta rasmiylashtirishingiz mumkin.</p><form method="post" action="/order/${o.id}/cancel"><button class="btn danger">Buyurtmani bekor qilish</button></form></div>` });
});

// ───────── Click webhooks (prepare/complete). Signature verified; idempotent; amount checked. ─────────
async function md5(s: string) { return [...new Uint8Array(await crypto.subtle.digest("MD5", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join(""); }
misc.post("/api/v1/webhooks/click", async (c) => {
  const env = c.env; const db = env.DB; const f = Object.fromEntries(Object.entries(await c.req.parseBody()).map(([k, v]) => [k, String(v)]));
  const out = (error: number, note: string, extra: Record<string, unknown> = {}) => c.json({ click_trans_id: f.click_trans_id, merchant_trans_id: f.merchant_trans_id, error, error_note: note, ...extra });
  if (!env.CLICK_SECRET_KEY || !env.CLICK_SERVICE_ID) return out(-8, "Click not configured");
  const complete = f.action === "1";
  const sig = await md5(`${f.click_trans_id}${f.service_id}${env.CLICK_SECRET_KEY}${f.merchant_trans_id}${complete ? f.merchant_prepare_id : ""}${f.amount}${f.action}${f.sign_time}`);
  const evId = `${f.click_trans_id}:${f.action}`; const sigOk = sig === f.sign_string && f.service_id === env.CLICK_SERVICE_ID;
  const ins = await db.prepare("INSERT OR IGNORE INTO payment_events(provider,event_id,sig_ok,payload) VALUES('click',?,?,?)").bind(evId, sigOk ? 1 : 0, JSON.stringify({ ...f, sign_string: "***" })).run();
  if (!sigOk) return out(-1, "SIGN CHECK FAILED!");
  const o = await db.prepare("SELECT * FROM orders WHERE number=?").bind(f.merchant_trans_id).first<any>(); if (!o) return out(-5, "Order not found");
  if (Math.round(parseFloat(f.amount)) !== o.total) return out(-2, "Incorrect parameter amount");
  if (o.payment_status === "paid") return out(complete ? 0 : -4, "Already paid", complete ? { merchant_confirm_id: o.id } : {});
  if (o.status !== "pending_payment") return out(-9, "Transaction cancelled");
  if (f.error && Number(f.error) < 0 && complete) { await db.prepare("UPDATE payments SET status='failed' WHERE order_id=? AND provider='click'").bind(o.id).run(); return out(-9, "Transaction cancelled"); }
  if (!complete) return out(0, "Success", { merchant_prepare_id: o.id });
  if (String(o.id) !== f.merchant_prepare_id) return out(-6, "Transaction not found");
  const r = await capturePayment(db, o.id, "click", f.click_trans_id, o.total); await audit(db, null, "payment.click.capture", "order", o.id, { ok: r.ok });
  return r.ok ? out(0, "Success", { merchant_confirm_id: o.id }) : out(-7, r.reason ?? "Failed");
});

// ───────── Payme (JSON-RPC, Basic auth). Requires sandbox certification before production. ─────────
const PE = { auth: -32504, amount: -31001, order: -31050, cantPerform: -31008, notFound: -31003, cantCancel: -31007, method: -32601, parse: -32700 };
misc.post("/api/v1/webhooks/payme", async (c) => {
  const env = c.env; const db = env.DB; let b: any; try { b = await c.req.json(); } catch { return c.json({ error: { code: PE.parse, message: "Parse error" } }); }
  const id = b.id; const err = (code: number, ru: string, data?: string) => c.json({ jsonrpc: "2.0", id, error: { code, message: { ru, uz: ru, en: ru }, data } });
  const auth = c.req.header("authorization") ?? ""; const expect = env.PAYME_KEY ? "Basic " + btoa("Paycom:" + env.PAYME_KEY) : null;
  if (!expect || auth !== expect) return err(PE.auth, "Insufficient privilege");
  const ok = (result: unknown) => c.json({ jsonrpc: "2.0", id, result }); const p = b.params ?? {}; const now = Date.now();
  const orderByAcc = async () => db.prepare("SELECT * FROM orders WHERE number=?").bind(p.account?.order_id ?? "").first<any>();
  const checkable = (o: any) => (!o ? err(PE.order, "Order not found", "order_id") : o.status !== "pending_payment" ? err(PE.cantPerform, "Order not payable") : o.total * 100 !== p.amount ? err(PE.amount, "Wrong amount") : null);
  const st = (t: any) => ({ create_time: t.create_time, perform_time: t.perform_time, cancel_time: t.cancel_time, transaction: String(t.order_id), state: t.state, reason: t.reason ?? null });
  switch (b.method) {
    case "CheckPerformTransaction": { const o = await orderByAcc(); return checkable(o) ?? ok({ allow: true }); }
    case "CreateTransaction": {
      const ex = await db.prepare("SELECT * FROM payme_tx WHERE id=?").bind(p.id).first<any>();
      if (ex) return ex.state === 1 ? ok(st(ex)) : err(PE.cantPerform, "Transaction state invalid");
      const o = await orderByAcc(); const bad = checkable(o); if (bad) return bad;
      if (await db.prepare("SELECT 1 x FROM payme_tx WHERE order_id=? AND state=1").bind(o.id).first()) return err(PE.cantPerform, "Order has pending transaction");
      await db.prepare("INSERT INTO payme_tx(id,order_id,amount,state,create_time) VALUES(?,?,?,1,?)").bind(p.id, o.id, p.amount, now).run();
      return ok({ create_time: now, transaction: String(o.id), state: 1 });
    }
    case "PerformTransaction": {
      const t = await db.prepare("SELECT * FROM payme_tx WHERE id=?").bind(p.id).first<any>(); if (!t) return err(PE.notFound, "Transaction not found");
      if (t.state === 2) return ok(st(t)); if (t.state !== 1) return err(PE.cantPerform, "Transaction state invalid");
      if (now - t.create_time > 12 * 3600e3) { await db.prepare("UPDATE payme_tx SET state=-1,cancel_time=?,reason=4 WHERE id=?").bind(now, p.id).run(); return err(PE.cantPerform, "Transaction timed out"); }
      const r = await capturePayment(db, t.order_id, "payme", p.id, t.amount / 100); if (!r.ok) return err(PE.cantPerform, r.reason ?? "Cannot perform");
      await db.prepare("UPDATE payme_tx SET state=2,perform_time=? WHERE id=?").bind(now, p.id).run(); await audit(db, null, "payment.payme.capture", "order", t.order_id);
      return ok({ transaction: String(t.order_id), perform_time: now, state: 2 });
    }
    case "CancelTransaction": {
      const t = await db.prepare("SELECT * FROM payme_tx WHERE id=?").bind(p.id).first<any>(); if (!t) return err(PE.notFound, "Transaction not found");
      if (t.state === 1) { await db.prepare("UPDATE payme_tx SET state=-1,cancel_time=?,reason=? WHERE id=?").bind(now, p.reason ?? null, p.id).run(); return ok({ transaction: String(t.order_id), cancel_time: now, state: -1 }); }
      if (t.state === 2) return err(PE.cantCancel, "Paid transaction must be refunded through support"); // refunds are processed manually by Finance
      return ok({ transaction: String(t.order_id), cancel_time: t.cancel_time, state: t.state });
    }
    case "CheckTransaction": { const t = await db.prepare("SELECT * FROM payme_tx WHERE id=?").bind(p.id).first<any>(); return t ? ok(st(t)) : err(PE.notFound, "Transaction not found"); }
    default: return err(PE.method, "Method not found");
  }
});

misc.get("/credits", (c) => render(c, { title: "Rasm mualliflari", desc: "Demo mahsulot rasmlari mualliflari va litsenziyalari", body: h`<h1>Rasm mualliflari</h1><p class="muted">Demo mahsulotlardagi ba'zi suratlar Wikimedia Commons'dan ochiq litsenziya (CC BY, CC BY-SA, CC0) bilan olingan. Rasmlar o'lchami o'zgartirilgan va kesilgan. Haqiqiy sotuvda sotuvchilar o'z rasmlarini yuklaydi.</p><div class="tw"><table class="wide"><tr><th>Rasm</th><th>Muallif</th><th>Litsenziya</th><th>Manba</th></tr>${Object.entries(PHOTO_CREDITS).map(([s, x]) => h`<tr><td><img src="/img/p/${s}.jpg" alt="" width="48" height="48" loading="lazy" style="border-radius:8px"></td><td>${x.author}</td><td>${x.license}</td><td><a style="color:var(--v)" href="${x.page}" rel="noopener nofollow" target="_blank">${x.title.slice(0, 40)}</a></td></tr>`)}</table></div>` }));
