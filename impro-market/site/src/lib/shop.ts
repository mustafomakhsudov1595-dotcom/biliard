import { tgToUser, html as tgHtml } from "./tg";
import { norm } from "./search";
export const PART_FLOW = ["pending_payment", "confirmed", "packing", "ready", "shipped", "delivered"] as const;
export const STATUS_UZ: Record<string, string> = { pending_payment: "To'lov kutilmoqda", confirmed: "Tasdiqlandi", packing: "Tayyorlanmoqda", ready: "Topshirishga tayyor", shipped: "Yo'lda", delivered: "Yetkazildi", failed_delivery: "Yetkazib bo'lmadi", cancelled: "Bekor qilindi", expired: "Muddati tugadi", returned: "Qaytarildi" };
const SELLER_NEXT: Record<string, string[]> = { confirmed: ["packing", "cancelled"], packing: ["ready", "cancelled"], ready: ["shipped"], shipped: ["delivered", "failed_delivery"], failed_delivery: ["shipped", "cancelled"] };
// Customer-facing wording for each seller status (used in notifications and the tracking page).
export const CUST_MSG: Record<string, string> = {
  confirmed: "Buyurtmangiz qabul qilindi, sotuvchiga yuborildi",
  packing: "Sotuvchi buyurtmangizni tayyorlamoqda 📦",
  ready: "Buyurtmangiz tayyor, yetkazib berishga topshiriladi",
  shipped: "Buyurtmangiz yo'lda 🚚",
  delivered: "Buyurtmangiz yetkazildi ✅ Xaridingiz uchun rahmat!",
  failed_delivery: "Yetkazib berib bo'lmadi. Sotuvchi siz bilan bog'lanadi",
  cancelled: "Buyurtma bekor qilindi",
};
export const sellerNext = (s: string) => SELLER_NEXT[s] ?? [];

export interface Line { product_id: number; title: string; slug: string; price: number; old_price: number | null; qty: number; stock: number; store_id: number; store_name: string; category_id: number; cost_price: number | null; image: string | null; }
export interface Quote { lines: Line[]; errors: string[]; subtotal: number; discount: number; delivery: number; total: number; couponOk: boolean; couponMsg: string; parts: { store_id: number; store_name: string; subtotal: number; delivery: number }[]; eta: string; }

export async function cartLines(db: D1Database, cart: string): Promise<Line[]> {
  const r = await db.prepare(`SELECT p.id product_id,p.title,p.slug,p.price,p.old_price,c.qty,p.stock,p.store_id,s.name store_name,p.category_id,p.cost_price,
    (SELECT url FROM product_images WHERE product_id=p.id ORDER BY sort LIMIT 1) image
    FROM cart_items c JOIN products p ON p.id=c.product_id JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id
    WHERE c.cart=? AND p.status='active' AND sl.status='approved' ORDER BY p.id`).bind(cart).all<Line>();
  return r.results;
}
export async function setting(db: D1Database, k: string, d = "") { return (await db.prepare("SELECT v FROM settings WHERE k=?").bind(k).first<{ v: string }>())?.v ?? d; }

// Server-authoritative pricing. Prices/stock are always re-read from DB; client values are never trusted.
export async function quote(db: D1Database, cart: string, region: string | null, coupon: string | null): Promise<Quote> {
  const lines = await cartLines(db, cart); const errors: string[] = [];
  for (const l of lines) {
    if (l.stock <= 0) errors.push(`«${l.title}» omborda qolmagan`);
    else if (l.qty > l.stock) errors.push(`«${l.title}»: omborda faqat ${l.stock} dona bor`);
  }
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const byStore = new Map<number, { store_id: number; store_name: string; subtotal: number; delivery: number }>();
  for (const l of lines) { const p = byStore.get(l.store_id) ?? { store_id: l.store_id, store_name: l.store_name, subtotal: 0, delivery: 0 }; p.subtotal += l.price * l.qty; byStore.set(l.store_id, p); }
  const zone = region ? await db.prepare("SELECT fee,eta_days FROM delivery_zones WHERE region=?").bind(region).first<{ fee: number; eta_days: string }>() : null;
  const freeOver = Number(await setting(db, "delivery_free_over", "500000"));
  const baseFee = zone?.fee ?? Number(await setting(db, "delivery_default", "30000"));
  const parts = [...byStore.values()]; for (const p of parts) p.delivery = p.subtotal >= freeOver ? 0 : baseFee;
  let discount = 0, couponOk = false, couponMsg = "";
  if (coupon) {
    const c = await db.prepare("SELECT * FROM coupons WHERE code=?").bind(coupon.trim().toUpperCase()).first<any>();
    if (!c || !c.active) couponMsg = "Promokod topilmadi";
    else if (c.ends_at && c.ends_at < new Date().toISOString()) couponMsg = "Promokod muddati tugagan";
    else if (c.max_uses != null && c.used >= c.max_uses) couponMsg = "Promokod limiti tugagan";
    else {
      const base = c.store_id ? (byStore.get(c.store_id)?.subtotal ?? 0) : subtotal;
      if (base <= 0) couponMsg = "Promokod bu savatdagi mahsulotlarga mos emas";
      else if (base < (c.min_subtotal ?? 0)) couponMsg = `Minimal summa: ${c.min_subtotal} so'm`;
      else { discount = Math.min(base, c.type === "percent" ? Math.floor((base * c.value) / 100) : c.value); couponOk = true; couponMsg = "Promokod qo'llandi"; }
    }
  }
  const delivery = parts.reduce((a, p) => a + p.delivery, 0);
  return { lines, errors, subtotal, discount, delivery, total: Math.max(0, subtotal - discount + delivery), couponOk, couponMsg, parts, eta: zone?.eta_days ?? "2-5" };
}

export async function audit(db: D1Database, actor: number | null, action: string, entity: string, id: string | number | null, detail?: unknown) {
  await db.prepare("INSERT INTO audit_logs(actor_id,action,entity,entity_id,detail) VALUES(?,?,?,?,?)").bind(actor, action, entity, id == null ? null : String(id), detail ? JSON.stringify(detail) : null).run();
}
export async function notify(db: D1Database, userId: number, title: string, body = "", opts?: { link?: string; buttons?: { text: string; cb?: string; web?: string; url?: string }[][] }) {
  await db.prepare("INSERT INTO notifications(user_id,title,body) VALUES(?,?,?)").bind(userId, title, body).run();
  try { await tgToUser(db, userId, `🔔 <b>${tgHtml(title)}</b>${body ? "\n" + tgHtml(body) : ""}`, opts?.buttons ?? (opts?.link ? [[{ text: "Ochish", web: opts.link }]] : undefined)); } catch (e) { console.error("tg enqueue", e); }
}

export async function commissionPct(db: D1Database, storeId: number, categoryId: number): Promise<number> {
  const r = await db.prepare("SELECT sl.commission_pct s, c.commission_pct c FROM stores st JOIN sellers sl ON sl.id=st.seller_id, categories c WHERE st.id=? AND c.id=?").bind(storeId, categoryId).first<{ s: number | null; c: number }>();
  return r?.s ?? r?.c ?? 10;
}
const orderNumber = () => "IM-" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0");

export interface NewOrder { userId: number; cart: string; address: { recipient: string; phone: string; region: string; district: string; city?: string; street: string; building?: string; instructions?: string }; payment: string; coupon: string | null; key: string; }
export async function createOrder(db: D1Database, o: NewOrder): Promise<{ ok: true; orderId: number; number: string; existing?: boolean } | { ok: false; errors: string[] }> {
  const ex = await db.prepare("SELECT id,number FROM orders WHERE idempotency_key=?").bind(o.key).first<{ id: number; number: string }>();
  if (ex) return { ok: true, orderId: ex.id, number: ex.number, existing: true };
  const q = await quote(db, o.cart, o.address.region, o.coupon);
  if (!q.lines.length) return { ok: false, errors: ["Savat bo'sh"] };
  if (q.errors.length) return { ok: false, errors: q.errors };
  const online = o.payment !== "cod";
  // 1) reserve stock atomically per line (conditional UPDATE); roll back on any shortfall
  const res = await db.batch(q.lines.map((l) => db.prepare("UPDATE products SET stock=stock-? WHERE id=? AND stock>=?").bind(l.qty, l.product_id, l.qty)));
  const failed = q.lines.filter((_, i) => (res[i].meta.changes ?? 0) === 0);
  if (failed.length) {
    const okLines = q.lines.filter((_, i) => (res[i].meta.changes ?? 0) > 0);
    if (okLines.length) await db.batch(okLines.map((l) => db.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(l.qty, l.product_id)));
    return { ok: false, errors: failed.map((l) => `«${l.title}» boshqa xaridor tomonidan olib bo'lindi`) };
  }
  try {
    const number = orderNumber(); const status = online ? "pending_payment" : "confirmed";
    const expires = online ? new Date(Date.now() + 30 * 60e3).toISOString() : null;
    const ord = await db.prepare("INSERT INTO orders(number,user_id,status,subtotal,discount,delivery_fee,total,coupon_code,address,phone,payment_method,payment_status,idempotency_key,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(number, o.userId, status, q.subtotal, q.discount, q.delivery, q.total, q.couponOk ? o.coupon!.trim().toUpperCase() : null, JSON.stringify(o.address), o.address.phone, o.payment, online ? "pending" : "unpaid", o.key, expires).run();
    const orderId = ord.meta.last_row_id as number;
    for (const p of q.parts) {
      let comm = 0; const items = q.lines.filter((l) => l.store_id === p.store_id);
      const pcts = new Map<number, number>(); for (const l of items) pcts.set(l.product_id, await commissionPct(db, l.store_id, l.category_id));
      for (const l of items) comm += Math.floor((l.price * l.qty * pcts.get(l.product_id)!) / 100);
      const part = await db.prepare("INSERT INTO order_parts(order_id,store_id,status,subtotal,commission,delivery_fee) VALUES(?,?,?,?,?,?)").bind(orderId, p.store_id, status, p.subtotal, comm, p.delivery).run();
      const partId = part.meta.last_row_id as number;
      await db.batch(items.map((l) => db.prepare("INSERT INTO order_items(order_id,part_id,product_id,title,unit_price,cost_price,qty,commission_pct) VALUES(?,?,?,?,?,?,?,?)").bind(orderId, partId, l.product_id, l.title, l.price, l.cost_price, l.qty, pcts.get(l.product_id)!)));
      await db.prepare("INSERT INTO order_events(order_id,part_id,status,note) VALUES(?,?,?,?)").bind(orderId, partId, status, "Buyurtma yaratildi").run();
      if (!online) await ledgerOnConfirm(db, partId);
    }
    await db.prepare("INSERT INTO payments(order_id,provider,amount,status,idempotency_key) VALUES(?,?,?,?,?)").bind(orderId, o.payment, q.total, online ? "initiated" : "pending_cod", "pay-" + o.key).run();
    if (q.couponOk) await db.prepare("UPDATE coupons SET used=used+1 WHERE code=?").bind(o.coupon!.trim().toUpperCase()).run();
    await db.prepare("DELETE FROM cart_items WHERE cart=?").bind(o.cart).run();
    await notify(db, o.userId, `Buyurtma ${number} qabul qilindi`, online ? "To'lovni yakunlang" : "Naqd to'lov — yetkazib berilganda", { link: `/order/${orderId}` });
    if (!online) await notifySellers(db, orderId, number);
    return { ok: true, orderId, number };
  } catch (err) {
    await db.batch(q.lines.map((l) => db.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(l.qty, l.product_id)));
    throw err;
  }
}

export async function ledgerOnConfirm(db: D1Database, partId: number) {
  const p = await db.prepare("SELECT store_id,subtotal,commission FROM order_parts WHERE id=?").bind(partId).first<any>();
  const dup = await db.prepare("SELECT 1 x FROM ledger WHERE part_id=? AND type='sale'").bind(partId).first();
  if (dup) return; // idempotent
  await db.batch([
    db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'sale','pending',?)").bind(p.store_id, partId, p.subtotal),
    db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'commission','pending',?)").bind(p.store_id, partId, -p.commission),
  ]);
}

// Verified payment capture (called ONLY after provider callback signature + amount verified). Idempotent.
export async function capturePayment(db: D1Database, orderId: number, provider: string, txn: string, amount: number): Promise<{ ok: boolean; reason?: string }> {
  const o = await db.prepare("SELECT id,total,status,payment_status,user_id,number FROM orders WHERE id=?").bind(orderId).first<any>();
  if (!o) return { ok: false, reason: "order_not_found" };
  if (o.payment_status === "paid") return { ok: true }; // replay
  if (o.total !== amount) return { ok: false, reason: "amount_mismatch" };
  if (o.status !== "pending_payment") return { ok: false, reason: "order_not_payable" };
  await db.prepare("UPDATE payments SET status='captured',provider_txn=? WHERE order_id=? AND provider=?").bind(txn, orderId, provider).run();
  await db.prepare("UPDATE orders SET payment_status='paid',status='confirmed',expires_at=NULL WHERE id=?").bind(orderId).run();
  const parts = await db.prepare("SELECT id FROM order_parts WHERE order_id=?").bind(orderId).all<{ id: number }>();
  for (const p of parts.results) { await db.prepare("UPDATE order_parts SET status='confirmed' WHERE id=?").bind(p.id).run(); await db.prepare("INSERT INTO order_events(order_id,part_id,status,note) VALUES(?,?,?,?)").bind(orderId, p.id, "confirmed", "To'lov tasdiqlandi (" + provider + ")").run(); await ledgerOnConfirm(db, p.id); }
  await notify(db, o.user_id, `To'lov qabul qilindi: ${o.number}`, "", { link: `/order/${orderId}` });
  await notifySellers(db, orderId, o.number);
  return { ok: true };
}

async function restoreStock(db: D1Database, partId: number) {
  const items = await db.prepare("SELECT product_id,qty FROM order_items WHERE part_id=?").bind(partId).all<{ product_id: number; qty: number }>();
  if (items.results.length) await db.batch(items.results.map((i) => db.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(i.qty, i.product_id)));
}
async function reversePending(db: D1Database, partId: number) {
  const p = await db.prepare("SELECT store_id,subtotal,commission FROM order_parts WHERE id=?").bind(partId).first<any>();
  const sold = await db.prepare("SELECT 1 x FROM ledger WHERE part_id=? AND type='sale'").bind(partId).first();
  if (!sold) return;
  await db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'reversal','pending',?)").bind(p.store_id, partId, -(p.subtotal - p.commission)).run();
}

// Part status transition with ledger/stock side effects. Caller must already have authorised the actor.
export async function setPartStatus(db: D1Database, partId: number, to: string, actor: number, note?: string): Promise<{ ok: boolean; error?: string }> {
  const p = await db.prepare("SELECT p.*,o.user_id,o.number,o.payment_method FROM order_parts p JOIN orders o ON o.id=p.order_id WHERE p.id=?").bind(partId).first<any>();
  if (!p) return { ok: false, error: "Topilmadi" };
  const allowed = [...(SELLER_NEXT[p.status] ?? [])];
  if (!allowed.includes(to)) return { ok: false, error: `${STATUS_UZ[p.status]} holatidan ${STATUS_UZ[to] ?? to} holatiga o'tib bo'lmaydi` };
  await db.prepare("UPDATE order_parts SET status=?, tracking_note=COALESCE(?,tracking_note) WHERE id=?").bind(to, note || null, partId).run();
  await db.prepare("INSERT INTO order_events(order_id,part_id,status,actor_id,note) VALUES(?,?,?,?,?)").bind(p.order_id, partId, to, actor, note || null).run();
  if (to === "cancelled") { await restoreStock(db, partId); await reversePending(db, partId); }
  if (to === "delivered") {
    const net = p.subtotal - p.commission;
    await db.batch([db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'settle','pending',?)").bind(p.store_id, partId, -net), db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'settle','available',?)").bind(p.store_id, partId, net), db.prepare("UPDATE products SET sold_count=sold_count+(SELECT COALESCE(SUM(qty),0) FROM order_items WHERE part_id=? AND product_id=products.id) WHERE id IN (SELECT product_id FROM order_items WHERE part_id=?)").bind(partId, partId)]);
  }
  await recomputeOrder(db, p.order_id, p.payment_method, actor);
  await notify(db, p.user_id, `Buyurtma ${p.number}: ${STATUS_UZ[to]}`, [CUST_MSG[to] ?? "", note ? "Izoh: " + String(note).slice(0, 200) : ""].filter(Boolean).join("\n"), { link: `/order/${p.order_id}` });
  return { ok: true };
}
export async function recomputeOrder(db: D1Database, orderId: number, paymentMethod: string, actor: number | null) {
  const parts = (await db.prepare("SELECT status FROM order_parts WHERE order_id=?").bind(orderId).all<{ status: string }>()).results.map((r) => r.status);
  const live = parts.filter((s) => s !== "cancelled"); let st: string;
  if (!live.length) st = "cancelled";
  else if (live.every((s) => s === "delivered")) st = "delivered";
  else if (live.some((s) => s === "failed_delivery")) st = "failed_delivery";
  else { const rank = (s: string) => PART_FLOW.indexOf(s as any); st = live.reduce((a, s) => (rank(s) < rank(a) ? s : a), live[0]); }
  await db.prepare("UPDATE orders SET status=? WHERE id=?").bind(st, orderId).run();
  if (st === "delivered" && paymentMethod === "cod") { // cash collected at delivery — recorded, not assumed
    await db.prepare("UPDATE orders SET payment_status='paid' WHERE id=?").bind(orderId).run();
    await db.prepare("UPDATE payments SET status='captured' WHERE order_id=? AND provider='cod'").bind(orderId).run();
    await audit(db, actor, "cod.collected", "order", orderId);
  }
}
// Cancel unpaid online orders after expiry and release reserved stock. Run by cron and lazily.
export async function expireOrders(db: D1Database) {
  const r = await db.prepare("SELECT id FROM orders WHERE status='pending_payment' AND expires_at<?").bind(new Date().toISOString()).all<{ id: number }>();
  for (const o of r.results) {
    const parts = await db.prepare("SELECT id FROM order_parts WHERE order_id=?").bind(o.id).all<{ id: number }>();
    for (const p of parts.results) await restoreStock(db, p.id);
    await db.batch([db.prepare("UPDATE order_parts SET status='cancelled' WHERE order_id=?").bind(o.id), db.prepare("UPDATE orders SET status='expired',payment_status='failed' WHERE id=?").bind(o.id), db.prepare("UPDATE payments SET status='cancelled' WHERE order_id=? AND status='initiated'").bind(o.id), db.prepare("INSERT INTO order_events(order_id,status,note) VALUES(?,?,?)").bind(o.id, "expired", "To'lov muddati tugadi")]);
  }
  return r.results.length;
}
export async function balances(db: D1Database, storeId: number) {
  const r = await db.prepare("SELECT bucket,COALESCE(SUM(amount),0) s FROM ledger WHERE store_id=? GROUP BY bucket").bind(storeId).all<{ bucket: string; s: number }>();
  const m: Record<string, number> = { pending: 0, available: 0, paid: 0 }; for (const x of r.results) m[x.bucket] = x.s;
  const reserved = (await db.prepare("SELECT COALESCE(SUM(amount),0) s FROM payouts WHERE store_id=? AND status IN('pending','approved')").bind(storeId).first<{ s: number }>())!.s;
  return { pending: m.pending, available: m.available, paid: m.paid, reserved, withdrawable: m.available - reserved };
}
// Smart profit calculator. Actual = delivered parts only; Estimated = open (not delivered/cancelled) parts. Never mixed.
export async function profit(db: D1Database, storeId: number) {
  const q = async (cond: string) => db.prepare(`SELECT COALESCE(SUM(oi.unit_price*oi.qty),0) gross, COALESCE(SUM(COALESCE(oi.cost_price,0)*oi.qty),0) cogs, COALESCE(SUM(DISTINCT 0),0) z FROM order_items oi JOIN order_parts p ON p.id=oi.part_id WHERE p.store_id=? AND ${cond}`).bind(storeId).first<{ gross: number; cogs: number }>();
  const parts = async (cond: string) => db.prepare(`SELECT COALESCE(SUM(commission),0) comm, COALESCE(SUM(delivery_fee),0) del FROM order_parts p WHERE store_id=? AND ${cond}`).bind(storeId).first<{ comm: number; del: number }>();
  const refunds = async (cond: string) => (await db.prepare(`SELECT COALESCE(SUM(r.amount),0) s FROM refunds r JOIN order_parts p ON p.order_id=r.order_id WHERE p.store_id=? AND ${cond}`).bind(storeId).first<{ s: number }>())!.s;
  const build = async (cond: string) => { const a = (await q(cond))!, b = (await parts(cond))!, rf = await refunds(cond); const net = a.gross - a.cogs - b.comm - rf; return { gross: a.gross, cogs: a.cogs, commission: b.comm, refunds: rf, net, deliveryInfo: b.del }; };
  return { actual: await build("p.status='delivered'"), estimated: await build("p.status IN('confirmed','packing','ready','shipped')") };
}
export function buildSearchText(title: string, brand: string | null, titleRu: string | null) { return norm([title, brand ?? "", titleRu ?? ""].join(" ")); }

// Tell each seller about a confirmed part (COD orders at creation, online orders after verified payment).
export async function notifySellers(db: D1Database, orderId: number, number: string) {
  const parts = (await db.prepare("SELECT p.id,p.subtotal,p.status,sl.user_id FROM order_parts p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.order_id=?").bind(orderId).all<any>()).results;
  for (const p of parts) {
    if (p.status !== "confirmed") continue;
    const items = (await db.prepare("SELECT title,qty FROM order_items WHERE part_id=? LIMIT 4").bind(p.id).all<any>()).results;
    await notify(db, p.user_id, `Yangi buyurtma ${number}`, `${items.map((i) => `${i.title} × ${i.qty}`).join(", ")} — ${p.subtotal.toLocaleString("ru-RU")} so'm`, { buttons: [[{ text: "📦 Yig'ishni boshlash", cb: `sp:${p.id}:packing` }], [{ text: "Buyurtmani ochish", web: `/seller/orders/${p.id}` }]] });
  }
}

const MON = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
/** "1-2" kun -> "Ertaga" yoki "12–14 dek" (Toshkent vaqti, UTC+5). Taxminiy, buyurtma berilgan kundan hisoblanadi. */
export function etaRange(eta: string | null | undefined, now = new Date()): string {
  const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(String(eta ?? "").trim()) ?? /^(\d+)$/.exec(String(eta ?? "").trim());
  if (!m) return "2–5 kun";
  const lo = Math.max(1, parseInt(m[1], 10)), hi = Math.max(lo, parseInt(m[2] ?? m[1], 10));
  if (hi > 30) return `${lo}–${hi} kun`;
  if (lo === 1 && hi === 1) return "Ertaga";
  const base = now.getTime() + 5 * 3600_000, day = 86400_000;
  const a = new Date(base + lo * day), b = new Date(base + hi * day);
  const da = a.getUTCDate(), db = b.getUTCDate(), ma = MON[a.getUTCMonth()], mb = MON[b.getUTCMonth()];
  if (lo === hi) return `${da} ${ma}`;
  return a.getUTCMonth() === b.getUTCMonth() ? `${da}–${db} ${mb}` : `${da} ${ma} – ${db} ${mb}`;
}
