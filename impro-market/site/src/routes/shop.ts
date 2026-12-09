import { newApp, render, go, h, raw, fval, int, needUser, csrfOk, notFound, PRODUCT_SQL, topCats, type C } from "../app";
import { e, som, slugify, type Raw } from "../lib/h";
import { productCard, stars, IC } from "../views/layout";
import { catIcon } from "../views/icons";
import { norm, expand, dist } from "../lib/search";
import { etaRange, quote, createOrder, cartLines, STATUS_UZ, CUST_MSG, PART_FLOW, expireOrders, setting, notify } from "../lib/shop";
import { hashPassword, verifyPassword, validPhone, normPhone } from "../lib/auth";
import { getCookie, setCookie } from "hono/cookie";
export const shop = newApp();
const PAGE = 20;

async function favSet(c: C) { const u = c.get("user"); if (!u) return new Set<number>(); return new Set((await c.env.DB.prepare("SELECT product_id FROM favorites WHERE user_id=?").bind(u.id).all<{ product_id: number }>()).results.map((r) => r.product_id)); }
const grid = (items: any[], favs: Set<number>, lang: string, _cls = "") => h`<div class="grid">${items.map((p) => productCard(p, favs, lang))}</div>`;
async function recentRail(c: C, exclude = 0) {
  const ids = (getCookie(c, "rv") ?? "").split(".").map(Number).filter((n) => n > 0 && n !== exclude).slice(0, 8); if (!ids.length) return null;
  const rows = (await c.env.DB.prepare(`${PRODUCT_SQL} AND p.id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<any>()).results;
  const by = new Map(rows.map((r: any) => [r.id, r])); return ids.map((i) => by.get(i)).filter(Boolean);
}
const rail = (items: any[], favs: Set<number>, lang: string) => h`<div class="rail">${items.map((p) => productCard(p, favs, lang))}</div>`;
const emptyBox = (em: string, t: string, d: string, link = "/catalog", lt = "Katalogga o'tish") => h`<div class="empty"><div class="em">${em}</div><h3>${t}</h3><p>${d}</p><a class="btn" href="${link}">${lt}</a></div>`;

// ───────── Listing engine (catalog, category, search, store) ─────────
interface Q { sp?: [string, string][]; catIds?: number[]; q?: string; brand?: string; min?: number; max?: number; rating?: number; stock?: boolean; sort?: string; page?: number; storeId?: number; }
interface Facet { key: string; values: string[]; }
function buildFacets(rows: { k: string; v: string; n: number }[], sel: [string, string][]): Facet[] {
  const m = new Map<string, { v: string; n: number }[]>(); for (const r of rows) m.set(r.k, [...(m.get(r.k) ?? []), { v: r.v, n: r.n }]);
  const out: { key: string; cover: number; values: string[] }[] = [];
  for (const [key, vs] of m) { if (vs.length < 2 || vs.length > 24) continue; vs.sort((x, y) => y.n - x.n || x.v.localeCompare(y.v, "uz", { numeric: true })); const top = vs.slice(0, 10).map((x) => x.v); for (const [k, v] of sel) if (k === key && !top.includes(v)) top.push(v); out.push({ key, cover: vs.reduce((t, x) => t + x.n, 0), values: top }); }
  return out.sort((a, b) => b.cover - a.cover).slice(0, 5).map(({ key, values }) => ({ key, values }));
}
async function list(db: D1Database, f: Q) {
  const w: string[] = []; const a: unknown[] = [];
  if (f.catIds?.length) { w.push(`p.category_id IN (${f.catIds.map(() => "?").join(",")})`); a.push(...f.catIds); }
  if (f.storeId) { w.push("p.store_id=?"); a.push(f.storeId); }
  if (f.brand) { w.push("p.brand=?"); a.push(f.brand); }
  if (f.min) { w.push("p.price>=?"); a.push(f.min); }
  if (f.max) { w.push("p.price<=?"); a.push(f.max); }
  if (f.rating) { w.push("p.rating_avg>=? AND p.rating_count>0"); a.push(f.rating); }
  if (f.stock) w.push("p.stock>0");
  const wBase = w.slice(); const aBase = a.slice();
  if (f.catIds?.length && f.sp?.length) { const g = new Map<string, string[]>(); for (const [k, v] of f.sp) g.set(k, [...(g.get(k) ?? []), v]); for (const [k, vs] of g) { w.push(`CAST(json_extract(p.specs,?) AS TEXT) IN (${vs.map(() => "?").join(",")})`); a.push(`$."${k}"`, ...vs); } }
  if (f.q) for (const t of norm(f.q).split(" ").filter(Boolean).slice(0, 6)) { const ex = expand(t); w.push("(" + ex.map(() => "p.search_text LIKE ?").join(" OR ") + " OR p.category_id IN (SELECT id FROM categories WHERE replace(lower(name_uz),'''','') LIKE ? OR parent_id IN (SELECT id FROM categories WHERE replace(lower(name_uz),'''','') LIKE ?)))"); const cl = `%${t.replace(/[%_]/g, "")}%`; a.push(...ex.map((x) => `%${x.replace(/[%_]/g, "")}%`), cl, cl); }
  const where = w.length ? " AND " + w.join(" AND ") : "";
  const order = { price_asc: "p.price ASC", price_desc: "p.price DESC", new: "p.created_at DESC,p.id DESC", rating: "p.rating_avg DESC,p.rating_count DESC", popular: "p.sold_count DESC,p.rating_count DESC" }[f.sort ?? ""] ?? "p.sold_count DESC,p.id DESC";
  const page = Math.max(1, f.page ?? 1);
  const [tr, ir, br] = await Promise.all([
    db.prepare(`SELECT COUNT(*) n FROM (${PRODUCT_SQL}${where})`).bind(...a).first<{ n: number }>(),
    db.prepare(`${PRODUCT_SQL}${where} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`).bind(...a).all(),
    db.prepare(`SELECT DISTINCT brand FROM (${PRODUCT_SQL}${where.replace(/ AND p\.brand=\?/, "")}) WHERE brand IS NOT NULL ORDER BY brand`).bind(...(f.brand ? a.filter((x) => x !== f.brand) : a)).all<{ brand: string }>(),
  ]);
  const total = tr!.n; const items = ir.results; const brands = br.results.map((r) => r.brand);
  let facets: Facet[] = [];
  if (f.catIds?.length && !f.q) { try { const wb = wBase.length ? " AND " + wBase.join(" AND ") : ""; const fr = await db.prepare(`SELECT je.key k, CAST(je.value AS TEXT) v, COUNT(*) n FROM (SELECT specs FROM (${PRODUCT_SQL}${wb}) WHERE specs IS NOT NULL AND json_valid(specs)) q, json_each(q.specs) je WHERE je.type IN ('text','integer','real') AND length(CAST(je.value AS TEXT)) BETWEEN 1 AND 24 AND length(je.key)<=40 AND instr(je.key,'"')=0 GROUP BY k,v`).bind(...aBase).all<{ k: string; v: string; n: number }>(); facets = buildFacets(fr.results, f.sp ?? []); } catch { facets = []; } }
  return { items, total, brands, facets, pages: Math.max(1, Math.ceil(total / PAGE)), page };
}
function filtersUI(url: URL, brands: string[], base: string, withQ = false, total = 0, facets: Facet[] = []) {
  const p = url.searchParams; const sel = (k: string, v: string) => (p.get(k) === v ? "selected" : "");
  const keep = (skip: string[]) => ["q", "brand", "min", "max", "rating", "stock", "sort"].filter((k) => !skip.includes(k) && p.get(k)).map((k) => h`<input type="hidden" name="${k}" value="${p.get(k)}">`);
  const lnk = (mod: Record<string, string | null>) => { const u = new URL(url); u.searchParams.delete("page"); for (const [k, v] of Object.entries(mod)) { if (v == null || v === "") u.searchParams.delete(k); else u.searchParams.set(k, v); } return u.pathname + u.search; };
  const SORTS: [string, string][] = [["", "Mashhur"], ["price_asc", "Arzonroq"], ["price_desc", "Qimmatroq"], ["new", "Yangi"], ["rating", "Reyting"]]; const cs = p.get("sort") ?? "";
  const act: [string, string][] = []; if (p.get("brand")) act.push([p.get("brand")!, lnk({ brand: null })]); if (p.get("min") || p.get("max")) act.push([`${p.get("min") || "0"} – ${p.get("max") || "∞"} so'm`, lnk({ min: null, max: null })]); if (p.get("rating")) act.push([`${p.get("rating")}★+`, lnk({ rating: null })]); if (p.get("stock") === "1") act.push(["Mavjud", lnk({ stock: null })]);
  const spSel = new Set(p.getAll("sp")); const spOff = (pair: string) => { const u = new URL(url); u.searchParams.delete("page"); const rest = u.searchParams.getAll("sp").filter((x) => x !== pair); u.searchParams.delete("sp"); for (const x of rest) u.searchParams.append("sp", x); return u.pathname + u.search; };
  if (facets.length) for (const fc of facets) for (const v of fc.values) if (spSel.has(`${fc.key}|${v}`)) act.push([`${fc.key}: ${v}`, spOff(`${fc.key}|${v}`)]);
  const bar = h`<div class="toolbar"><div class="srt" role="tablist" aria-label="Saralash"><span class="cnt"><b>${total}</b> ta mahsulot</span>${SORTS.map(([k, t]) => h`<a class="chip ${cs === k ? "on" : ""}" href="${lnk({ sort: k || null })}">${t}</a>`)}</div>${act.length ? h`<div class="act-f">${act.map(([t, hr]) => h`<a class="chip fx" href="${hr}">${t} <i aria-hidden="true">×</i></a>`)}<a class="chip clr" href="${lnk({ brand: null, min: null, max: null, rating: null, stock: null })}">Hammasini tozalash</a></div>` : ""}</div>`;
  const active = ["brand", "min", "max", "rating", "stock"].filter((k) => p.get(k)).length + (facets.length ? p.getAll("sp").length : 0);
  const panel = h`<details class="fp" open><summary>${IC.menu} Filtrlar${active ? h` <span class="tag">${active}</span>` : ""}</summary><form class="fbody" method="get" action="${base}"><div class="fhd"><b>Filtrlar</b><button type="button" class="fcl" aria-label="Yopish">×</button></div>${keep(["brand", "min", "max", "rating", "stock"])}
   <div class="f"><label>Narx, so'm</label><div class="row"><input name="min" inputmode="numeric" placeholder="dan" value="${p.get("min") ?? ""}"><input name="max" inputmode="numeric" placeholder="gacha" value="${p.get("max") ?? ""}"></div></div>
   ${brands.length ? h`<div class="f"><label>Brend</label><select name="brand"><option value="">Hammasi</option>${brands.map((b) => h`<option ${p.get("brand") === b ? "selected" : ""}>${b}</option>`)}</select></div>` : ""}
   <div class="f"><label>Reyting</label><select name="rating"><option value="">Istalgan</option><option value="4" ${sel("rating", "4")}>4★ va yuqori</option><option value="3" ${sel("rating", "3")}>3★ va yuqori</option></select></div>
   ${facets.map((fc) => h`<div class="f"><label>${fc.key}</label><div class="fchips">${fc.values.map((v) => h`<label class="fc"><input type="checkbox" name="sp" value="${fc.key + "|" + v}" ${spSel.has(`${fc.key}|${v}`) ? "checked" : ""}><span>${v}</span></label>`)}</div></div>`)}
   <label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" name="stock" value="1" ${p.get("stock") === "1" ? "checked" : ""}> Faqat mavjudlari</label>
   <div class="row"><button class="btn grow">Qo'llash</button><a class="btn ghost" href="${base}${withQ ? "?q=" + encodeURIComponent(p.get("q") ?? "") : ""}">Tozalash</a></div></form></details>`;
  return { bar, panel };
}
const pager = (url: URL, page: number, pages: number) => { if (pages <= 1) return ""; const mk = (n: number) => { const u = new URL(url); u.searchParams.set("page", String(n)); return u.pathname + u.search; }; const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b); return h`<nav class="pager" aria-label="Sahifalar">${page > 1 ? h`<a href="${mk(page - 1)}">←</a>` : ""}${nums.map((n) => (n === page ? h`<span class="cur" aria-current="page">${n}</span>` : h`<a href="${mk(n)}">${n}</a>`))}${page < pages ? h`<a href="${mk(page + 1)}">→</a>` : ""}</nav>`; };
const readF = (url: URL): Q => { const p = url.searchParams; const sp: [string, string][] = []; for (const x of p.getAll("sp").slice(0, 12)) { const i = x.indexOf("|"); if (i < 1) continue; const k = x.slice(0, i), v = x.slice(i + 1); if (k.length > 40 || v.length > 24 || !v || /["\\\u0000-\u001f]/.test(k)) continue; sp.push([k, v]); } return { sp, brand: p.get("brand") || undefined, min: int(p.get("min")) || undefined, max: int(p.get("max")) || undefined, rating: int(p.get("rating")) || undefined, stock: p.get("stock") === "1", sort: p.get("sort") || undefined, page: int(p.get("page"), 1) }; };

// ───────── Home ─────────
const MEMO = new Map<string, { at: number; v: any }>();
async function memo<T>(k: string, ttl: number, f: () => Promise<T>): Promise<T> { const m = MEMO.get(k); if (m && Date.now() - m.at < ttl) return m.v; const v = await f(); MEMO.set(k, { at: Date.now(), v }); return v; }
shop.get("/", async (c) => {
  const db = c.env.DB; const lang = c.get("lang"); const favs = await favSet(c);
  const sec = async (order: string, extra = "", n = 10) => (await db.prepare(`${PRODUCT_SQL}${extra} ORDER BY (EXISTS(SELECT 1 FROM product_images WHERE product_id=p.id)) DESC,${order} LIMIT ${n}`).all()).results;
  const [banners, cats, best, rec, fresh, deals, stores] = await memo("home", 30000, () => Promise.all([
    db.prepare("SELECT * FROM banners WHERE active=1 ORDER BY sort,id LIMIT 3").all<any>(), topCats(db),
    sec("p.sold_count DESC,p.id DESC"), sec("p.rating_avg DESC,p.rating_count DESC,p.id DESC"), sec("p.created_at DESC,p.id DESC"), sec("(p.old_price-p.price)*1.0/p.old_price DESC", " AND p.old_price>p.price"),
    db.prepare("SELECT s.slug,s.name,s.description,sl.verified_at,(SELECT COUNT(*) FROM products WHERE store_id=s.id AND status='active') n FROM stores s JOIN sellers sl ON sl.id=s.seller_id WHERE sl.status='approved' ORDER BY (sl.verified_at IS NOT NULL) DESC,n DESC LIMIT 6").all<any>(),
  ]));
  const seen = new Set<number>(); const pick = (items: any[], n = 10) => { const o: any[] = []; for (const x of items as any[]) { if (!seen.has(x.id)) { seen.add(x.id); o.push(x); } if (o.length >= n) break; } return o; };
  const recentH = await recentRail(c);
  const dealsP = pick(deals), bestP = pick(best), freshP = pick(fresh), recP = pick(rec);
  const sect = (t: string, items: any[], href: string, cls = "") => items.length ? h`<section class="sec ${cls}"><div class="sec-h"><h2>${t}</h2><a href="${href}">Hammasi →</a></div>${rail(items, favs, lang)}</section>` : "";
  const any = best.length > 0; const nm = (k: any) => (lang === "ru" && k.name_ru) || (lang === "en" && k.name_en) || k.name_uz;
  const svg = (d: string) => raw(`<svg class="ico" viewBox="0 0 24 24">${d}</svg>`);
  return render(c, { title: "IMPRO MARKET — Sizning tanlovingiz. Bizning imkoniyatimiz.", active: "home",
    desc: "IMPRO MARKET: O'zbekistondagi ishonchli marketplace. Tekshirilgan sotuvchilar, qulay narxlar, butun respublika bo'ylab yetkazib berish.",
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: "IMPRO MARKET", url: new URL(c.req.url).origin, potentialAction: { "@type": "SearchAction", target: new URL(c.req.url).origin + "/search?q={q}", "query-input": "required name=q" } }],
    body: h`<div class="sheet-bg" aria-hidden="true"></div><section class="hero" id="hero" aria-label="Aksiyalar">${banners.results.length ? banners.results.map((b, i) => h`<div class="b" style="--c:${b.color}"><div class="bt"><h2>${b.title}</h2><p>${b.subtitle ?? ""}</p>${b.link ? h`<a class="btn" href="${b.link}">Ko'rish →</a>` : ""}</div>${b.image ? h`<div class="bi"><img src="${b.image}" alt="" width="240" height="240" ${i === 0 ? raw('fetchpriority="high"') : raw('loading="lazy"')}></div>` : ""}</div>`) : h`<div class="b" style="--c:#6D5CE7"><div class="bt"><h2>IMPRO MARKET</h2><p>Sizning tanlovingiz. Bizning imkoniyatimiz.</p><a class="btn" href="/catalog">Katalogga o'tish →</a></div></div>`}</section>
    <div class="pills" aria-label="Afzalliklar"><span>${svg('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>')}Butun respublika bo'ylab yetkazish</span><span>${svg('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>')}Tekshirilgan sotuvchilar</span><span>${svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}14 kun ichida qaytarish</span></div>
    <nav class="cstrip" aria-label="Kategoriyalar">${cats.map((k: any) => h`<a class="cst" href="/catalog/${k.slug}"><i>${catIcon(k.slug, 26)}</i><span>${nm(k)}</span></a>`)}</nav>
    ${any ? h`${sect("🔥 Chegirmadagi mahsulotlar", dealsP, "/catalog?sort=price_asc", "deal")}${sect("Eng ko'p sotilayotganlar", bestP, "/catalog?sort=popular")}${sect("Yangi mahsulotlar", freshP, "/catalog?sort=new")}${sect("Siz uchun tavsiya", recP, "/catalog?sort=rating")}${recentH?.length ? h`<section class="sec"><div class="sec-h"><h2>Yaqinda ko'rganlaringiz</h2></div>${rail(recentH, favs, lang)}</section>` : ""}` : emptyBox("🛒", "Hozircha mahsulotlar yo'q", "Birinchi sotuvchilar mahsulot qo'shishi bilan bu yerda paydo bo'ladi.", "/seller/register", "Sotuvchi bo'lish")}
    ${stores.results.length ? h`<section class="sec"><div class="sec-h"><h2>Do'konlar</h2></div><div class="stores">${stores.results.map((st) => h`<a class="st" href="/store/${st.slug}"><span class="av">${(st.name ?? "?").slice(0, 1).toUpperCase()}</span><div class="grow"><b>${st.name}</b><div class="sm muted">${st.n} ta mahsulot</div>${st.verified_at ? h`<span class="verified">✔ Tasdiqlangan</span>` : h`<span class="sm muted">Tekshiruv jarayonida</span>`}</div></a>`)}</div></section>` : ""}
    <section class="sec"><div class="trust"><div class="card"><span class="ic">${svg('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>')}</span><div><h3>Butun respublika bo'ylab</h3><p class="sm muted" style="margin:0">Yetkazib berish narxi viloyat bo'yicha savatda aniq hisoblanadi.</p></div></div><div class="card"><span class="ic">${svg('<path d="M12 3l8 3v6c0 4.500-3.200 8-8 9-4.800-1-8-4.500-8-9V6z"/><path d="m9 12 2 2 4-4"/>')}</span><div><h3>Ishonchli sotuvchilar</h3><p class="sm muted" style="margin:0">«Tasdiqlangan» belgisi faqat hujjatlari admin tomonidan tekshirilgan do'konlarga beriladi.</p></div></div><div class="card"><span class="ic">${svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</span><div><h3>Qaytarish</h3><p class="sm muted" style="margin:0">Yetkazilgan buyurtma uchun 14 kun ichida qaytarish so'rovi yuborish mumkin.</p></div></div></div></section>` });
});

// ───────── Catalog / category ─────────
async function catalogPage(c: C, slug?: string) {
  const db = c.env.DB; const url = new URL(c.req.url); const lang = c.get("lang");
  let cat: any = null, kids: any[] = [], parent: any = null;
  if (slug) { cat = await db.prepare("SELECT * FROM categories WHERE slug=? AND active=1").bind(slug).first(); if (!cat) return notFound(c); kids = (await db.prepare("SELECT * FROM categories WHERE parent_id=? AND active=1 ORDER BY sort").bind(cat.id).all()).results; if (cat.parent_id) parent = await db.prepare("SELECT * FROM categories WHERE id=?").bind(cat.parent_id).first(); }
  const ids = cat ? [cat.id, ...kids.map((k: any) => k.id)] : undefined;
  const r = await list(db, { ...readF(url), catIds: ids }); const favs = await favSet(c);
  const base = slug ? `/catalog/${slug}` : "/catalog"; const fu = filtersUI(url, r.brands, base, false, r.total, r.facets);
  const nm = (k: any) => (lang === "ru" && k.name_ru) || (lang === "en" && k.name_en) || k.name_uz;
  const roots = slug ? [] : (await topCats(db)); const origin = url.origin;
  return render(c, { title: cat ? nm(cat) : "Katalog", active: "catalog", canonical: origin + base + (r.page > 1 ? `?page=${r.page}` : ""), desc: cat ? `${nm(cat)} — IMPRO MARKET katalogi. ${r.total} ta mahsulot.` : "IMPRO MARKET mahsulotlar katalogi",
    ld: [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Bosh sahifa", item: origin + "/" }, { "@type": "ListItem", position: 2, name: "Katalog", item: origin + "/catalog" }, ...(cat ? [{ "@type": "ListItem", position: 3, name: nm(cat), item: origin + base }] : [])] }],
    body: h`<p class="crumbs"><a href="/">Bosh sahifa</a> / <a href="/catalog">Katalog</a>${parent ? h` / <a href="/catalog/${parent.slug}">${nm(parent)}</a>` : ""}${cat ? h` / ${nm(cat)}` : ""}</p><h1>${cat ? nm(cat) : "Barcha mahsulotlar"}</h1>
    ${kids.length ? h`<div class="subcats">${kids.map((k: any) => h`<a href="/catalog/${k.slug}">${nm(k)}</a>`)}</div>` : ""}${!slug ? h`<div class="subcats">${roots.map((k: any) => h`<a href="/catalog/${k.slug}">${nm(k)}</a>`)}</div>` : ""}
    <div class="layout"><aside>${fu.panel}</aside><section>${fu.bar}${r.items.length ? h`${grid(r.items, favs, lang)}${pager(url, r.page, r.pages)}` : emptyBox("📦", "Mahsulot topilmadi", "Filtrlarni o'zgartirib ko'ring yoki boshqa kategoriyani tanlang.", base, "Filtrlarni tozalash")}</section></div>` });
}
shop.get("/catalog", (c) => catalogPage(c));
shop.get("/catalog/:slug", (c) => catalogPage(c, c.req.param("slug")));

// ───────── Search ─────────
shop.get("/search", async (c) => {
  const db = c.env.DB; const url = new URL(c.req.url); const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80); const lang = c.get("lang"); const u = c.get("user");
  if (q.length < 2) return render(c, { title: "Qidiruv", noindex: true, body: emptyBox("🔍", "Qidirish uchun kamida 2 ta belgi kiriting", "Masalan: telefon, krossovka, noutbuk", "/catalog") });
  const r = await list(db, { ...readF(url), q }); const favs = await favSet(c); const fu2 = filtersUI(url, r.brands, "/search", true, r.total);
  await db.prepare("INSERT INTO search_log(user_id,q,results) VALUES(?,?,?)").bind(u?.id ?? null, q, r.total).run();
  let didYou = ""; let recs: any[] = [];
  if (!r.total) {
    const words = new Set<string>(); for (const row of (await db.prepare("SELECT search_text s FROM products WHERE status='active' LIMIT 500").all<{ s: string }>()).results) for (const w of (row.s ?? "").split(" ")) if (w.length > 3) words.add(w);
    const parts = norm(q).split(" "); const fixed = parts.map((t) => { let best = t, bd = 3; for (const w of words) { const d = dist(t, w); if (d < bd && d <= (t.length > 5 ? 2 : 1)) { bd = d; best = w; } } return best; }).join(" ");
    if (fixed !== norm(q)) didYou = fixed;
    recs = (await db.prepare(`${PRODUCT_SQL} ORDER BY p.sold_count DESC LIMIT 8`).all()).results;
  }
  return render(c, { title: `«${q}» qidiruvi`, noindex: true, body: h`<h1>«${q}» bo'yicha natijalar</h1>
   ${didYou ? h`<div class="alert info">Balki siz <a style="font-weight:700;color:var(--v)" href="/search?q=${encodeURIComponent(didYou)}">${didYou}</a> deb qidirgandirsiz?</div>` : ""}
   <div class="layout"><aside>${fu2.panel}</aside><section>${fu2.bar}${r.items.length ? h`${grid(r.items, favs, lang)}${pager(url, r.page, r.pages)}` : h`${emptyBox("🔍", "Hech narsa topilmadi", "Boshqa so'z bilan urinib ko'ring. Quyida mashhur mahsulotlar:", "/catalog")}${grid(recs, favs, lang)}`}</section></div>` });
});
shop.get("/search/suggest", async (c) => {
  const db = c.env.DB; const q = norm(c.req.query("q") ?? "").slice(0, 60); const u = c.get("user");
  const history = u ? (await db.prepare("SELECT q FROM search_log WHERE user_id=? GROUP BY q ORDER BY MAX(id) DESC LIMIT 6").bind(u.id).all<{ q: string }>()).results.map((r) => r.q).filter((x) => !q || norm(x).startsWith(q)) : [];
  const items: { label: string; href: string; kind: string }[] = []; let products: any[] = []; let categories: any[] = []; let popular: string[] = [];
  if (q.length >= 2) {
    const like = `%${q.replace(/[%_]/g, "")}%`;
    products = (await db.prepare(`SELECT p.title,p.slug,p.price,p.old_price,(SELECT url FROM product_images WHERE product_id=p.id ORDER BY sort LIMIT 1) image FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.status='active' AND sl.status='approved' AND p.search_text LIKE ? ORDER BY p.sold_count DESC LIMIT 5`).bind(like).all<any>()).results;
    categories = (await db.prepare("SELECT name_uz,slug FROM categories WHERE active=1 AND (lower(name_uz) LIKE ? OR lower(COALESCE(name_ru,'')) LIKE ?) LIMIT 3").bind(like, like).all<any>()).results;
    for (const p of products) items.push({ label: p.title, href: "/product/" + p.slug, kind: "mahsulot" });
    for (const k of categories) items.push({ label: k.name_uz, href: "/catalog/" + k.slug, kind: "kategoriya" });
  } else {
    popular = (await db.prepare("SELECT q FROM search_log WHERE results>0 AND at>=datetime('now','-30 days') GROUP BY lower(q) HAVING COUNT(*)>=1 ORDER BY COUNT(*) DESC LIMIT 8").all<{ q: string }>()).results.map((r) => r.q);
    categories = (await db.prepare("SELECT name_uz,slug FROM categories WHERE active=1 AND parent_id IS NULL ORDER BY sort LIMIT 8").all<any>()).results;
  }
  return c.json({ items, history: q.length >= 2 ? history.slice(0, 2) : history, products, categories, popular });
});

// ───────── Product ─────────
shop.get("/product/:slug", async (c) => {
  const _ua = c.req.header("user-agent") ?? ""; const _bot = /bot|crawl|spider|slurp/i.test(_ua);
  const db = c.env.DB; const lang = c.get("lang"); const u = c.get("user"); const origin = new URL(c.req.url).origin;
  const p = await db.prepare(`SELECT p.*,s.name store_name,s.slug store_slug,s.description store_desc,sl.verified_at,cat.name_uz cat_name,cat.slug cat_slug FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id JOIN categories cat ON cat.id=p.category_id WHERE p.slug=? AND p.status='active' AND sl.status='approved'`).bind(c.req.param("slug")).first<any>();
  if (!p) return notFound(c);
  if (!_bot && p.status === "active") { try { c.executionCtx.waitUntil(db.prepare("INSERT INTO product_views(product_id,day,n) VALUES(?,date('now'),1) ON CONFLICT(product_id,day) DO UPDATE SET n=n+1").bind(p.id).run().catch(() => null)); } catch {} }
  const qa = (await db.prepare("SELECT q.question,q.answer,q.created_at,q.user_id,u.name FROM product_questions q JOIN users u ON u.id=q.user_id WHERE q.product_id=? AND (q.answer IS NOT NULL OR q.user_id=?) ORDER BY q.id DESC LIMIT 20").bind(p.id, u?.id ?? 0).all<any>()).results;
  const [imgs, revs, sim, favs] = await Promise.all([
    db.prepare("SELECT url FROM product_images WHERE product_id=? ORDER BY sort").bind(p.id).all<{ url: string }>(),
    db.prepare("SELECT r.rating,r.body,r.created_at,u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.product_id=? AND r.status='published' ORDER BY r.id DESC LIMIT 20").bind(p.id).all<any>(),
    db.prepare(`${PRODUCT_SQL} AND p.category_id=? AND p.id<>? ORDER BY p.sold_count DESC LIMIT 5`).bind(p.category_id, p.id).all(), favSet(c)]);
  const dist = new Map<number, number>((await db.prepare("SELECT rating,COUNT(*) n FROM reviews WHERE product_id=? AND status='published' GROUP BY rating").bind(p.id).all<{ rating: number; n: number }>()).results.map((r) => [r.rating, r.n])); const dTot = [...dist.values()].reduce((a, b) => a + b, 0);
  let canReview: number | null = null;
  if (u) canReview = (await db.prepare("SELECT oi.id FROM order_items oi JOIN order_parts op ON op.id=oi.part_id WHERE oi.product_id=? AND op.status='delivered' AND op.order_id IN (SELECT id FROM orders WHERE user_id=?) AND oi.id NOT IN (SELECT order_item_id FROM reviews WHERE user_id=?) LIMIT 1").bind(p.id, u.id, u.id).first<{ id: number }>())?.id ?? null;
  const specs: Record<string, string> = p.specs ? JSON.parse(p.specs) : {};
  const title = lang === "ru" && p.title_ru ? p.title_ru : p.title; const images = imgs.results.map((i) => i.url); if (!images.length) images.push("/img/ph/x.svg");
  const disc = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const reg = getCookie(c, "region") ?? "Toshkent shahri"; const zone = await db.prepare("SELECT fee,eta_days FROM delivery_zones WHERE region=?").bind(reg).first<any>();
  { const rv = [p.id, ...(getCookie(c, "rv") ?? "").split(".").map(Number).filter((n) => n > 0 && n !== p.id)].slice(0, 10); setCookie(c, "rv", rv.join("."), { path: "/", maxAge: 30 * 86400, sameSite: "Lax" }); }
  const recent = await recentRail(c, p.id);
  const cmp = (getCookie(c, "cmp") ?? "").split(",").includes(String(p.id));
  return render(c, { title, image: images[0], desc: `${title} — ${som(p.price)}. ${p.brand ?? ""} ${(p.description ?? "").slice(0, 120)}`, canonical: `${origin}/product/${p.slug}`,
    ld: [{ "@context": "https://schema.org", "@type": "Product", name: title, image: images.map((i) => (i.startsWith("http") ? i : origin + i)), description: p.description, sku: p.sku ?? String(p.id), brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined, ...(p.rating_count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating_avg, reviewCount: p.rating_count } } : {}), offers: { "@type": "Offer", priceCurrency: "UZS", price: p.price, availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${origin}/product/${p.slug}`, seller: { "@type": "Organization", name: p.store_name } } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Bosh sahifa", item: origin + "/" }, { "@type": "ListItem", position: 2, name: p.cat_name, item: `${origin}/catalog/${p.cat_slug}` }, { "@type": "ListItem", position: 3, name: title, item: `${origin}/product/${p.slug}` }] }],
    buybar: p.stock > 0 ? h`<div class="buybar"><div class="p"><b>${som(p.price)}</b>${disc ? h`<s>${som(p.old_price)}</s>` : ""}</div><button class="btn" type="button" data-add="${p.id}" data-qty="1">${IC.cart} Savatga</button></div>` : undefined,
    body: h`<p class="crumbs"><a href="/">Bosh sahifa</a> / <a href="/catalog/${p.cat_slug}">${p.cat_name}</a> / ${title}</p>
    <div class="pd"><div class="gal"><div class="main"><div class="slides" id="slides" aria-label="Mahsulot rasmlari">${images.map((i, n) => h`<img src="${i}" data-slide="${n}" alt="${title}${images.length > 1 ? " — " + (n + 1) + "/" + images.length : ""}" width="600" height="600" ${n ? raw('loading="lazy"') : raw('fetchpriority="high"')}>`)}</div>${images.length > 1 ? h`<div class="gdots" aria-hidden="true">${images.map((_, n) => h`<i class="${n ? "" : "on"}"></i>`)}</div>` : ""}<button class="zoomb" type="button" data-zoom aria-label="Rasmni kattalashtirish">${IC.search}</button></div>${images[0]?.startsWith("/img/p/") ? h`<p class="sm muted" style="margin:6px 0 0">Rasm: Wikimedia Commons, <a href="/credits" style="text-decoration:underline">mualliflar</a></p>` : ""}${images.length > 1 ? h`<div class="thumbs">${images.map((i, n) => h`<img src="${i}" data-thumb="${n}" class="${n ? "" : "on"}" alt="Rasm ${n + 1}" loading="lazy" width="64" height="64">`)}</div>` : ""}</div>
    <div class="info"><div class="ttl">${p.brand ? h`<span class="tag" style="margin-bottom:8px">${p.brand}</span>` : ""}<h1>${title}</h1><div class="meta">${p.rating_count ? h`${stars(p.rating_avg)} <b>${p.rating_avg.toFixed(1)}</b><span class="muted">${p.rating_count} ta sharh</span>` : h`<span class="muted">Hali sharhlar yo'q</span>`}<span class="muted">SKU: ${p.sku ?? p.id}</span>${p.warranty_months ? h`<span class="tag ok">Kafolat ${p.warranty_months} oy</span>` : ""}</div></div>
     <p style="white-space:pre-line;margin:16px 0">${p.description ?? ""}</p>
     ${Object.keys(specs).length ? h`<h3>Texnik xususiyatlar</h3><dl class="specs" style="margin:0">${Object.entries(specs).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : ""}</div>
    <aside class="buy"><div class="card"><div class="pr">${som(p.price)}${disc ? h`<span class="old">${som(p.old_price)}</span>` : ""}</div>${disc ? h`<span class="tag bad" style="margin-top:8px">−${disc}% chegirma</span>` : ""}
     <p class="sm" style="margin:12px 0 16px">${p.stock > 0 ? (p.stock <= 5 ? h`<span class="tag warn">Omborda ${p.stock} dona qoldi</span>` : h`<span class="tag ok">Omborda bor</span>`) : h`<span class="tag gray">Omborda yo'q</span>`}</p>
     ${p.stock > 0 ? h`<form method="post" action="/cart/add" class="col" style="gap:12px"><input type="hidden" name="id" value="${p.id}"><div class="qty"><button type="button" data-qty-step="-1" aria-label="Kamaytirish">−</button><input name="qty" value="1" min="1" max="${p.stock}" inputmode="numeric" aria-label="Soni"><button type="button" data-qty-step="1" aria-label="Oshirish">+</button></div>
      <button class="btn block" type="button" data-add="${p.id}" data-qty="1">${IC.cart} Savatga qo'shish</button><button class="btn alt block" name="buy" value="1">Hozir xarid qilish</button></form>` : h`<button class="btn block off" disabled>Omborda yo'q</button>`}
     <ul class="tr3"><li>${IC.truck}<span>Yetkazib berish<small>${reg}: ${zone ? som(zone.fee) + " · " : ""}<b class="etab">${etaRange(zone?.eta_days)}</b></small></span></li><li>${IC.undo}<span>Qaytarish<small>14 kun ichida</small></span></li></ul>
     <div class="acts3"><button class="btn ghost sm" type="button" data-share="${title}">↗ Ulashish</button><button class="btn ghost sm" type="button" data-fav="${p.id}">${IC.heart} Sevimli</button><form method="post" action="/compare/toggle"><input type="hidden" name="id" value="${p.id}"><button class="btn ghost sm">${cmp ? "✓ Taqqoslashda" : "⇄ Taqqoslash"}</button></form></div></div>
     <div class="card s" style="margin-top:12px"><div class="sm muted">Sotuvchi</div><h3 style="margin:2px 0 6px"><a href="/store/${p.store_slug}" style="color:#5444d4">${p.store_name}</a></h3>${p.verified_at ? h`<span class="verified">✔ Tasdiqlangan sotuvchi</span><div class="sm muted">Hujjatlari ${p.verified_at.slice(0, 10)} sanada tekshirilgan</div>` : h`<span class="tag gray">Hujjat tekshiruvi jarayonida</span>`}</div></aside></div>
    <section class="sec" id="reviews"><h2>Sharhlar${dTot ? h` <span class="muted" style="font-weight:600">· ${dTot}</span>` : ""}</h2>${dTot ? h`<div class="rsum"><div class="rsum-a"><b>${(p.rating_avg ?? 0).toFixed(1)}</b>${stars(p.rating_avg ?? 0)}<span class="sm muted">${dTot} ta sharh</span></div><div class="rsum-b">${[5, 4, 3, 2, 1].map((n) => h`<div class="rsum-r"><span>${n}★</span><i><u style="width:${Math.round(((dist.get(n) ?? 0) / dTot) * 100)}%"></u></i><em>${dist.get(n) ?? 0}</em></div>`)}</div></div>` : ""}${canReview ? h`<form method="post" action="/review" class="card s" style="margin-bottom:16px"><input type="hidden" name="item" value="${canReview}"><input type="hidden" name="slug" value="${p.slug}"><div class="f2"><div class="f"><label>Baho</label><select name="rating"><option value="5">★★★★★ 5</option><option value="4">★★★★ 4</option><option value="3">★★★ 3</option><option value="2">★★ 2</option><option value="1">★ 1</option></select></div><div class="f"><label>Sharh</label><textarea name="body" maxlength="1000" rows="2"></textarea></div></div><button class="btn sm">Sharh yuborish</button><span class="sm muted"> Sharh moderatsiyadan o'tgach ko'rinadi.</span></form>` : ""}
     ${revs.results.length ? revs.results.map((r) => h`<div class="card" style="margin-bottom:8px"><div class="row sm">${stars(r.rating)}<b>${r.name ?? "Xaridor"}</b><span class="verified">✔ Tasdiqlangan xarid</span><span class="muted right">${r.created_at.slice(0, 10)}</span></div><p style="margin:8px 0 0">${r.body ?? ""}</p></div>`) : h`<p class="muted">Hozircha sharhlar yo'q. Sharhni faqat mahsulotni olgan xaridorlar qoldira oladi.</p>`}</section>
    <section class="sec"><h2>Savol-javob</h2>${u ? h`<form method="post" action="/product/${p.slug}/ask" class="card s" style="margin:14px 0"><div class="f"><label>Sotuvchiga savol bering</label><textarea name="q" rows="2" maxlength="500" required minlength="5" placeholder="Masalan: kafolat bormi, rangi qanday?"></textarea></div><button class="btn sm">Yuborish</button><span class="sm muted"> Javob kelgach hammaga ko'rinadi.</span></form>` : h`<p class="sm muted"><a href="/login?next=/product/${p.slug}" style="color:var(--v);font-weight:700">Kiring</a> va sotuvchiga savol bering.</p>`}
     ${qa.length ? qa.map((x) => h`<div class="card" style="margin-bottom:8px"><div class="sm muted">${x.name ?? "Xaridor"} · ${x.created_at.slice(0, 10)}</div><p style="margin:4px 0"><b>${x.question}</b></p>${x.answer ? h`<div class="alert info" style="margin:6px 0 0"><b>Sotuvchi:</b> ${x.answer}</div>` : h`<span class="tag gray">Javob kutilmoqda (faqat siz ko'rasiz)</span>`}</div>`) : h`<p class="muted">Hozircha savollar yo'q.</p>`}</section>
    ${sim.results.length ? h`<section class="sec"><div class="sec-h"><h2>O'xshash mahsulotlar</h2></div>${rail(sim.results, favs, lang)}</section>` : ""}${recent?.length ? h`<section class="sec"><div class="sec-h"><h2>Yaqinda ko'rganlaringiz</h2></div>${rail(recent, favs, lang)}</section>` : ""}` });
});

// ───────── Store ─────────
shop.post("/product/:slug/ask", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const p = await db.prepare("SELECT p.id,p.title,sl.user_id seller FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.slug=? AND p.status='active'").bind(c.req.param("slug")).first<any>(); if (!p) return notFound(c);
  const q = fval(await c.req.parseBody(), "q").slice(0, 500); const back = `/product/${c.req.param("slug")}#qa`;
  if (q.length < 5) return go(c, back, "err", "Savol juda qisqa");
  const { rateLimit } = await import("../lib/auth"); if (!(await rateLimit(db, `ask:${u.id}`, 5, 3600))) return go(c, back, "err", "Juda ko'p savol. Keyinroq urinib ko'ring");
  const id = (await db.prepare("INSERT INTO product_questions(product_id,user_id,question) VALUES(?,?,?)").bind(p.id, u.id, q).run()).meta.last_row_id;
  await notify(db, p.seller, "Mahsulotga yangi savol", `${p.title}: ${q.slice(0, 150)}`, { link: "/seller/questions" }); void id;
  return go(c, back, "ok", "Savolingiz sotuvchiga yuborildi");
});
shop.get("/store/:slug", async (c) => {
  const db = c.env.DB; const url = new URL(c.req.url);
  const s = await db.prepare("SELECT st.*,sl.verified_at FROM stores st JOIN sellers sl ON sl.id=st.seller_id WHERE st.slug=? AND sl.status='approved'").bind(c.req.param("slug")).first<any>(); if (!s) return notFound(c);
  const r = await list(db, { ...readF(url), storeId: s.id }); const favs = await favSet(c);
  return render(c, { title: s.name, desc: s.description ?? `${s.name} do'koni`, body: h`<div class="card s" style="margin-top:16px"><div class="row">${s.logo_media ? h`<img src="/media/${s.logo_media}" alt="" width="72" height="72" style="border-radius:16px;object-fit:cover">` : ""}<div><h1 style="margin:0">${s.name}</h1>${s.verified_at ? h`<span class="verified">✔ Tasdiqlangan sotuvchi</span>` : h`<span class="tag gray">Tekshiruv jarayonida</span>`}<p class="muted" style="margin:4px 0 0">${s.description ?? ""}</p></div></div></div><div style="height:16px"></div>${r.items.length ? h`${grid(r.items, favs, c.get("lang"))}${pager(url, r.page, r.pages)}` : emptyBox("📦", "Do'konda hozircha mahsulot yo'q", "", "/catalog")}` });
});

// ───────── Wishlist / compare ─────────
shop.post("/wishlist/toggle", async (c) => {
  if (!csrfOk(c)) return c.json({ ok: false }, 403); const u = c.get("user"); if (!u) return c.json({ ok: false, login: true });
  const id = int((await c.req.parseBody()).id); const ex = await c.env.DB.prepare("SELECT 1 x FROM favorites WHERE user_id=? AND product_id=?").bind(u.id, id).first();
  if (ex) await c.env.DB.prepare("DELETE FROM favorites WHERE user_id=? AND product_id=?").bind(u.id, id).run(); else if (await c.env.DB.prepare("SELECT 1 x FROM products WHERE id=? AND status='active'").bind(id).first()) await c.env.DB.prepare("INSERT INTO favorites VALUES(?,?)").bind(u.id, id).run();
  return c.json({ ok: true, on: !ex });
});
shop.get("/wishlist", async (c) => { const r = needUser(c); if (r) return r; const u = c.get("user")!; const items = (await c.env.DB.prepare(`${PRODUCT_SQL} AND p.id IN (SELECT product_id FROM favorites WHERE user_id=?)`).bind(u.id).all()).results; return render(c, { title: "Sevimlilar", noindex: true, active: "fav", body: h`<h1>Sevimlilar</h1>${items.length ? grid(items, new Set(items.map((i: any) => i.id)), c.get("lang")) : emptyBox("♡", "Sevimlilar bo'sh", "Yoqqan mahsulotlardagi yurakcha tugmasini bosing.")}` }); });
shop.post("/compare/toggle", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const id = String(int((await c.req.parseBody()).id)); let ids = (getCookie(c, "cmp") ?? "").split(",").filter(Boolean); ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-4); setCookie(c, "cmp", ids.join(","), { path: "/", maxAge: 30 * 86400, sameSite: "Lax" }); return go(c, c.req.header("referer") ? new URL(c.req.header("referer")!).pathname : "/compare", "ok", ids.includes(id) ? "Taqqoslashga qo'shildi" : "Taqqoslashdan olindi"); });
shop.get("/compare", async (c) => {
  const ids = (getCookie(c, "cmp") ?? "").split(",").map(Number).filter(Boolean).slice(0, 4);
  const items = ids.length ? (await c.env.DB.prepare(`${PRODUCT_SQL} AND p.id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<any>()).results : [];
  const keys = [...new Set(items.flatMap((p) => Object.keys(p.specs ? JSON.parse(p.specs) : {})))];
  return render(c, { title: "Taqqoslash", noindex: true, body: h`<h1>Mahsulotlarni taqqoslash</h1>${items.length < 2 ? emptyBox("⇄", "Taqqoslash uchun kamida 2 ta mahsulot tanlang", "Mahsulot sahifasidagi «Taqqoslash» tugmasini bosing.") : h`<div class="tw"><table class="wide"><tr><th></th>${items.map((p) => h`<td><a href="/product/${p.slug}"><img src="${p.image || "/img/ph/x.svg"}" alt="" width="120" height="120" style="border-radius:12px"><b>${p.title}</b></a><form method="post" action="/compare/toggle"><input type="hidden" name="id" value="${p.id}"><button class="btn ghost sm">Olib tashlash</button></form></td>`)}</tr>
    <tr><th>Narx</th>${items.map((p) => h`<td><b>${som(p.price)}</b></td>`)}</tr><tr><th>Brend</th>${items.map((p) => h`<td>${p.brand ?? "—"}</td>`)}</tr><tr><th>Reyting</th>${items.map((p) => h`<td>${p.rating_count ? p.rating_avg.toFixed(1) + " (" + p.rating_count + ")" : "—"}</td>`)}</tr><tr><th>Omborda</th>${items.map((p) => h`<td>${p.stock > 0 ? "Bor" : "Yo'q"}</td>`)}</tr><tr><th>Kafolat</th>${items.map((p) => h`<td>${p.warranty_months ? p.warranty_months + " oy" : "—"}</td>`)}</tr>
    ${keys.map((k) => h`<tr><th>${k}</th>${items.map((p) => h`<td>${(p.specs ? JSON.parse(p.specs) : {})[k] ?? "—"}</td>`)}</tr>`)}</table></div>`}` });
});

// ───────── Cart ─────────
shop.post("/cart/add", async (c) => {
  if (!csrfOk(c)) return c.json({ ok: false, error: "Forbidden" }, 403); const b = await c.req.parseBody(); const id = int(b.id); const qty = Math.max(1, Math.min(99, int(b.qty, 1))); const ajax = c.req.header("x-requested-with") === "fetch";
  const p = await c.env.DB.prepare(`SELECT p.id,p.stock FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.id=? AND p.status='active' AND sl.status='approved'`).bind(id).first<any>();
  const cur = (await c.env.DB.prepare("SELECT qty FROM cart_items WHERE cart=? AND product_id=?").bind(c.get("cart"), id).first<{ qty: number }>())?.qty ?? 0;
  const fail = (m: string) => ajax ? c.json({ ok: false, error: m }) : go(c, c.req.header("referer") ? new URL(c.req.header("referer")!).pathname : "/cart", "err", m);
  if (!p) return fail("Mahsulot topilmadi"); if (p.stock <= 0) return fail("Omborda yo'q"); if (cur + qty > p.stock) return fail(`Omborda faqat ${p.stock} dona bor`);
  await c.env.DB.prepare("INSERT INTO cart_items(cart,product_id,qty) VALUES(?,?,?) ON CONFLICT(cart,product_id) DO UPDATE SET qty=qty+excluded.qty").bind(c.get("cart"), id, qty).run();
  const count = (await c.env.DB.prepare("SELECT COALESCE(SUM(qty),0) n FROM cart_items WHERE cart=?").bind(c.get("cart")).first<{ n: number }>())!.n;
  if (ajax) return c.json({ ok: true, count, qty: cur + qty }); return go(c, b.buy ? "/checkout" : "/cart", b.buy ? undefined : "ok", "Savatga qo'shildi");
});
shop.get("/api/cart", async (c) => { const rows = (await c.env.DB.prepare("SELECT product_id,qty FROM cart_items WHERE cart=?").bind(c.get("cart")).all<{ product_id: number; qty: number }>()).results; c.header("cache-control", "no-store"); return c.json({ items: Object.fromEntries(rows.map((r) => [r.product_id, r.qty])) }); });
shop.post("/cart/set", async (c) => {
  if (!csrfOk(c)) return c.json({ ok: false, error: "Forbidden" }, 403); const b = await c.req.parseBody(); const id = int(b.id); const qty = Math.max(0, Math.min(99, int(b.qty, 0))); const db = c.env.DB; const cart = c.get("cart");
  const countQ = async () => (await db.prepare("SELECT COALESCE(SUM(qty),0) n FROM cart_items WHERE cart=?").bind(cart).first<{ n: number }>())!.n;
  if (qty === 0) { await db.prepare("DELETE FROM cart_items WHERE cart=? AND product_id=?").bind(cart, id).run(); return c.json({ ok: true, qty: 0, count: await countQ() }); }
  const p = await db.prepare(`SELECT p.stock FROM products p JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE p.id=? AND p.status='active' AND sl.status='approved'`).bind(id).first<{ stock: number }>();
  if (!p || p.stock <= 0) return c.json({ ok: false, error: "Omborda yo'q" }); if (qty > p.stock) return c.json({ ok: false, error: `Omborda faqat ${p.stock} dona bor`, qty: p.stock });
  await db.prepare("INSERT INTO cart_items(cart,product_id,qty) VALUES(?,?,?) ON CONFLICT(cart,product_id) DO UPDATE SET qty=excluded.qty").bind(cart, id, qty).run();
  return c.json({ ok: true, qty, count: await countQ() });
});
shop.post("/cart/update", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const b = await c.req.parseBody(); const id = int(b.id); const qty = int(b.qty, 1);
  if (qty <= 0) await c.env.DB.prepare("DELETE FROM cart_items WHERE cart=? AND product_id=?").bind(c.get("cart"), id).run();
  else { const st = (await c.env.DB.prepare("SELECT stock FROM products WHERE id=?").bind(id).first<{ stock: number }>())?.stock ?? 0; await c.env.DB.prepare("UPDATE cart_items SET qty=? WHERE cart=? AND product_id=?").bind(Math.min(qty, Math.max(st, 1), 99), c.get("cart"), id).run(); if (qty > st) return go(c, "/cart", "err", `Omborda faqat ${st} dona bor`); }
  return go(c, "/cart");
});
shop.post("/cart/remove", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); await c.env.DB.prepare("DELETE FROM cart_items WHERE cart=? AND product_id=?").bind(c.get("cart"), int((await c.req.parseBody()).id)).run(); return go(c, "/cart", "ok", "Mahsulot olib tashlandi"); });
shop.get("/cart", async (c) => {
  const q = await quote(c.env.DB, c.get("cart"), getCookie(c, "region") ?? null, null);
  if (!q.lines.length) { const pop = (await c.env.DB.prepare(`${PRODUCT_SQL} AND p.stock>0 ORDER BY p.sold_count DESC,p.id DESC LIMIT 5`).all()).results; const favs = await favSet(c); return render(c, { title: "Savat", noindex: true, active: "cart", body: h`<h1>Savat</h1>${emptyBox("🛒", "Savat bo'sh", "Katalogdan mahsulot tanlang.")}${pop.length ? h`<section class="sec"><div class="sec-h"><h2>Siz uchun tanlov</h2><a href="/catalog">Hammasi →</a></div>${rail(pop, favs, c.get("lang"))}</section>` : ""}` }); }
  const freeOver = Number(await setting(c.env.DB, "delivery_free_over", "0")); const left = freeOver - q.subtotal; const pct = freeOver > 0 ? Math.min(100, Math.round((q.subtotal / freeOver) * 100)) : 0;
  const n = q.lines.reduce((a, l) => a + l.qty, 0);
  return render(c, { title: "Savat", noindex: true, active: "cart", body: h`<div class="ph"><h1>Savat</h1><span class="tag">${n} ta mahsulot</span></div><div class="layout cartl"><section class="col">${q.errors.map((m) => h`<div class="alert err">${m}</div>`)}
   ${freeOver > 0 ? h`<div class="freebar ${left <= 0 ? "ok" : ""}"><div class="fb-t">${left <= 0 ? h`🎉 <b>Yetkazib berish bepul</b> bo'ladi` : h`Bepul yetkazish uchun yana <b>${som(left)}</b> qo'shing`}</div><div class="fb-b"><i style="width:${pct}%"></i></div></div>` : ""}
   ${q.parts.map((pt) => h`<div class="shopg"><div class="shopg-h"><span class="av">${(pt.store_name ?? "?").slice(0, 1).toUpperCase()}</span><b>${pt.store_name}</b><span class="muted sm">alohida yetkaziladi</span></div>${q.lines.filter((l) => l.store_id === pt.store_id).map((l) => h`<div class="ci"><a href="/product/${l.slug}" class="ci-i"><img src="${l.image || "/img/ph/x.svg"}" alt="" width="88" height="88"></a><div class="ci-b"><a href="/product/${l.slug}" class="ci-t">${l.title}</a><div class="ci-p">${som(l.price)}</div>${l.stock < l.qty ? h`<span class="tag bad">Omborda ${l.stock} dona</span>` : ""}
     <div class="ci-a"><form method="post" action="/cart/update" data-auto><input type="hidden" name="id" value="${l.product_id}"><div class="qty sm"><button type="button" data-qty-step="-1" aria-label="Kamaytirish">−</button><input name="qty" value="${l.qty}" max="${l.stock}" inputmode="numeric" aria-label="Soni"><button type="button" data-qty-step="1" aria-label="Oshirish">+</button></div></form>
     <b class="ci-s">${som(l.price * l.qty)}</b><form method="post" action="/cart/remove"><input type="hidden" name="id" value="${l.product_id}"><button class="ci-x" aria-label="O'chirish" title="O'chirish">${IC.trash}</button></form></div></div></div>`)}</div>`)}</section>
   <aside><div class="sum"><h3>Buyurtma</h3><div class="row"><span class="muted">Mahsulotlar (${n})</span><b class="right">${som(q.subtotal)}</b></div><div class="row"><span class="muted">Yetkazib berish</span><span class="right sm muted">manzil tanlanganda</span></div><div class="row tot"><span>Jami</span><b class="right">${som(q.subtotal)}</b></div><a class="btn block ${q.errors.length ? "off" : ""}" href="/checkout">Rasmiylashtirishga o'tish</a><p class="sm muted center" style="margin:12px 0 0">🔒 To'lov faqat tasdiqlangan usullar orqali</p></div></aside></div>` });
});

// ───────── Checkout ─────────
const PAYMENTS = (env: any) => [{ id: "cod", label: "Naqd pul (yetkazilganda)", on: true }, { id: "click", label: "Click", on: !!(env.CLICK_SERVICE_ID && env.CLICK_SECRET_KEY) }, { id: "payme", label: "Payme", on: !!(env.PAYME_MERCHANT_ID && env.PAYME_KEY) }, { id: "uzcard_humo", label: "Uzcard / Humo (to'lov hamkori orqali)", on: false }];
shop.get("/checkout", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB; const url = new URL(c.req.url);
  const addrs = (await db.prepare("SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC,id DESC").bind(u.id).all<any>()).results;
  const sel = addrs.find((a) => String(a.id) === url.searchParams.get("addr")) ?? addrs[0];
  const region = url.searchParams.get("region") || sel?.region || getCookie(c, "region") || "Toshkent shahri";
  const coupon = url.searchParams.get("coupon") ?? "";
  const q = await quote(db, c.get("cart"), region, coupon || null); const zones = (await db.prepare("SELECT region FROM delivery_zones ORDER BY region").all<{ region: string }>()).results;
  if (!q.lines.length) return go(c, "/cart");
  const pm = PAYMENTS(c.env); const key = crypto.randomUUID();
  return render(c, { title: "Buyurtmani rasmiylashtirish", noindex: true, body: h`<h1>Buyurtmani rasmiylashtirish</h1>${q.errors.map((m) => h`<div class="alert err">${m} — <a href="/cart" style="font-weight:700">savatga qaytish</a></div>`)}
  <form method="post" action="/checkout" class="layout" style="grid-template-columns:1fr 360px"><input type="hidden" name="key" value="${key}"><section class="col">
   <div class="card"><h3>1. Yetkazib berish manzili</h3>${addrs.length ? h`<div class="f"><label>Saqlangan manzil</label><select onchange="location.search='?addr='+this.value+'&coupon=${encodeURIComponent(coupon)}'">${addrs.map((a) => h`<option value="${a.id}" ${a.id === sel?.id ? "selected" : ""}>${a.recipient}, ${a.region}, ${a.district}, ${a.street}</option>`)}</select></div>` : ""}
    <div class="f2"><div class="f"><label>Qabul qiluvchi</label><input name="recipient" required value="${sel?.recipient ?? u.name ?? ""}"></div><div class="f"><label>Telefon</label><input name="phone" required inputmode="tel" value="${sel?.phone ?? "+" + u.phone}"></div>
    <div class="f"><label>Viloyat</label><select name="region" data-region required>${zones.map((z) => h`<option ${z.region === region ? "selected" : ""}>${z.region}</option>`)}</select></div><div class="f"><label>Tuman / shahar</label><input name="district" required value="${sel?.district ?? ""}"></div>
    <div class="f"><label>Mahalla / ko'cha</label><input name="street" required value="${sel?.street ?? ""}"></div><div class="f"><label>Uy / xonadon</label><input name="building" value="${sel?.building ?? ""}"></div></div>
    <div class="f"><label>Yetkazib beruvchiga izoh</label><input name="instructions" maxlength="200" value="${sel?.instructions ?? ""}"></div><label class="sm"><input type="checkbox" name="save" value="1" ${addrs.length ? "" : "checked"}> Manzilni saqlash</label></div>
   <div class="card"><h3>2. To'lov usuli</h3>${pm.map((m, i) => h`<label class="row" style="padding:10px 0;${m.on ? "" : "opacity:.5"}"><input type="radio" name="payment" value="${m.id}" ${m.on && i === 0 ? "checked" : ""} ${m.on ? "" : "disabled"} required><span>${m.label}</span>${m.on ? "" : h`<span class="tag gray">Hali ulanmagan</span>`}</label>`)}</div></section>
   <aside><div class="card" style="position:sticky;top:130px"><h3>Buyurtma tarkibi</h3>${q.parts.map((p) => h`<div class="sm"><b>${p.store_name}</b>${q.lines.filter((l) => l.store_id === p.store_id).map((l) => h`<div class="row"><span class="grow">${l.title} × ${l.qty}</span><span>${som(l.price * l.qty)}</span></div>`)}<div class="row muted"><span class="grow">Yetkazish</span><span>${p.delivery ? som(p.delivery) : "Bepul"}</span></div></div><hr style="border:0;border-top:1px solid var(--line)">`)}
    <div class="f"><label>Promokod</label><div class="row"><input name="coupon" id="cp" value="${coupon}" placeholder="PROMO10"><button class="btn ghost sm" type="button" onclick="location.search='?region='+encodeURIComponent(document.querySelector('[name=region]').value)+'&coupon='+encodeURIComponent(document.getElementById('cp').value)">Qo'llash</button></div>${coupon ? h`<span class="hint" style="color:${q.couponOk ? "var(--ok)" : "var(--bad)"}">${q.couponMsg}</span>` : ""}</div>
    <div class="row"><span>Mahsulotlar</span><b class="right">${som(q.subtotal)}</b></div>${q.discount ? h`<div class="row"><span>Chegirma</span><b class="right" style="color:var(--ok)">−${som(q.discount)}</b></div>` : ""}<div class="row"><span>Yetkazib berish (${q.eta} kun)</span><b class="right">${som(q.delivery)}</b></div>
    <div class="row" style="font-size:20px;margin:12px 0"><b>Jami</b><b class="right">${som(q.total)}</b></div><button class="btn block ${q.errors.length ? "off" : ""}">Buyurtmani tasdiqlash</button><p class="sm muted">Tasdiqlash orqali <a href="/legal/offer" style="color:var(--v)">ommaviy oferta</a> shartlariga rozilik bildirasiz. Narx va ombor serverda qayta tekshiriladi.</p></div></aside></form>` });
});
shop.post("/checkout", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const b = await c.req.parseBody();
  const phone = normPhone(fval(b, "phone")); const pay = fval(b, "payment"); const m = PAYMENTS(c.env).find((x) => x.id === pay);
  const need = ["recipient", "region", "district", "street"].some((k) => !fval(b, k)); const zoneOk = await c.env.DB.prepare("SELECT 1 x FROM delivery_zones WHERE region=?").bind(fval(b, "region")).first();
  const back = (msg: string) => go(c, `/checkout?region=${encodeURIComponent(fval(b, "region"))}&coupon=${encodeURIComponent(fval(b, "coupon"))}`, "err", msg);
  if (need || !zoneOk) return back("Manzil maydonlarini to'ldiring"); if (!validPhone(phone)) return back("Telefon raqam noto'g'ri"); if (!m || !m.on) return back("To'lov usuli mavjud emas");
  const address = { recipient: fval(b, "recipient").slice(0, 80), phone: "+" + phone, region: fval(b, "region"), district: fval(b, "district").slice(0, 80), street: fval(b, "street").slice(0, 120), building: fval(b, "building").slice(0, 40), instructions: fval(b, "instructions").slice(0, 200) };
  const res = await createOrder(c.env.DB, { userId: u.id, cart: c.get("cart"), address, payment: pay, coupon: fval(b, "coupon") || null, key: fval(b, "key") || crypto.randomUUID() });
  if (!res.ok) return go(c, "/cart", "err", res.errors.join(". "));
  if (b.save) await c.env.DB.prepare("INSERT INTO addresses(user_id,recipient,phone,region,district,street,building,instructions,is_default) VALUES(?,?,?,?,?,?,?,?,0)").bind(u.id, address.recipient, address.phone, address.region, address.district, address.street, address.building, address.instructions).run();
  setCookie(c, "region", address.region, { path: "/", maxAge: 86400 * 180, sameSite: "Lax" });
  return go(c, pay === "cod" ? `/order/${res.orderId}` : `/pay/${res.orderId}/${pay}`, "ok", `Buyurtma ${res.number} qabul qilindi`);
});

// ───────── Orders / tracking ─────────
// ── Customer order tracking ──
const TRK = [
  { k: "confirmed", t: "Qabul qilindi", d: "Sotuvchiga yuborildi", ic: '<path d="M5 12l4.5 4.5L19 7"/>' },
  { k: "packing", t: "Tayyorlanmoqda", d: "Sotuvchi yig'moqda", ic: '<path d="M3 8l9-5 9 5-9 5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>' },
  { k: "shipped", t: "Yo'lda", d: "Yetkazib berilmoqda", ic: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>' },
  { k: "delivered", t: "Yetkazildi", d: "Qo'lingizga topshirildi", ic: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>' },
];
const trkIdx = (st: string) => (st === "delivered" ? 3 : st === "shipped" ? 2 : st === "packing" || st === "ready" ? 1 : st === "confirmed" ? 0 : -1);
const tashkent = (at: string) => { const d = new Date(at.replace(" ", "T") + "Z"); if (isNaN(+d)) return at; const t = new Date(+d + 5 * 3600e3); const p2 = (n: number) => String(n).padStart(2, "0"); return `${p2(t.getUTCDate())}.${p2(t.getUTCMonth() + 1)} ${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}`; };
const timeline = (events: any[], status: string) => {
  const idx = trkIdx(status); const bad = ["cancelled", "expired", "failed_delivery", "returned"].includes(status);
  const when = (k: string) => { const e = events.filter((x) => x.status === k || (k === "packing" && x.status === "ready")).pop(); return e ? tashkent(e.at) : ""; };
  return h`<ol class="trk ${bad ? "bad" : ""}" aria-label="Buyurtma holati">${TRK.map((x, i) => h`<li class="${!bad && (i < idx || status === "delivered") ? "done" : ""} ${!bad && i === idx && status !== "delivered" ? "cur" : ""}"><span class="dot"><svg class="ico" viewBox="0 0 24 24">${raw(x.ic)}</svg></span><b>${x.t}</b><small>${!bad && i <= idx ? (when(x.k) || x.d) : x.d}</small>${status === "ready" && i === 1 ? h`<em>Tayyor, topshirilmoqda</em>` : ""}</li>`)}</ol>${bad ? h`<div class="alert err" style="margin:10px 0 0">${STATUS_UZ[status] ?? status}${status === "failed_delivery" ? ". Sotuvchi siz bilan bog'lanadi." : ""}</div>` : ""}`;
};
async function orderView(c: C, o: any, owner: boolean) {
  const db = c.env.DB; const parts = (await db.prepare("SELECT p.*,s.name store_name FROM order_parts p JOIN stores s ON s.id=p.store_id WHERE p.order_id=?").bind(o.id).all<any>()).results;
  const items = (await db.prepare("SELECT * FROM order_items WHERE order_id=?").bind(o.id).all<any>()).results; const ev = (await db.prepare("SELECT * FROM order_events WHERE order_id=? ORDER BY id").bind(o.id).all<any>()).results;
  const addr = JSON.parse(o.address); const pay = await db.prepare("SELECT status FROM payments WHERE order_id=? ORDER BY id DESC LIMIT 1").bind(o.id).first<any>();
  const ps = { unpaid: "Naqd — yetkazilganda", pending: "To'lov kutilmoqda", paid: "To'langan", failed: "To'lanmagan", refunded: "Qaytarilgan" }[o.payment_status as string] ?? o.payment_status;
  const zone = await db.prepare("SELECT eta_days FROM delivery_zones WHERE region=?").bind(addr.region).first<any>(); const cur = trkIdx(o.status); const msg = CUST_MSG[o.status] ?? (o.status === "pending_payment" ? "To'lov kutilmoqda" : STATUS_UZ[o.status] ?? o.status);
  return h`${owner ? h`<h1 class="ordh1">Buyurtma <span class="nw">${o.number}</span></h1>` : h`<h1 class="ordh1">Buyurtma kuzatuvi <span class="nw">${o.number}</span></h1>`}<div class="ostate ${o.status}" data-poll="/api/order-status/${o.number}" data-status="${o.status}"><div class="os-i"><svg class="ico" viewBox="0 0 24 24">${raw(cur >= 0 ? TRK[cur].ic : '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}</svg></div><div><b>${cur >= 0 ? TRK[cur].t : STATUS_UZ[o.status] ?? o.status}</b><p>${msg}</p>${o.status !== "delivered" && cur >= 0 && zone ? h`<span class="sm">Taxminiy muddat: ${zone.eta_days} kun (${addr.region})</span>` : ""}</div></div><div class="row" style="flex-wrap:wrap"><span class="tag">${STATUS_UZ[o.status] ?? o.status}</span><span class="tag ${o.payment_status === "paid" ? "ok" : "warn"}">${ps}</span><span class="muted sm">${o.created_at}</span></div>
  ${parts.map((p) => h`<div class="card" style="margin-top:16px"><h3>📦 ${p.store_name}</h3>${timeline(ev.filter((x) => x.part_id === p.id), p.status)}${p.tracking_note ? h`<p class="sm"><b>Sotuvchi izohi:</b> ${p.tracking_note}</p>` : ""}<div class="tw"><table>${items.filter((i) => i.part_id === p.id).map((i) => h`<tr><td>${i.title}</td><td>${i.qty} × ${som(i.unit_price)}</td><td><b>${som(i.qty * i.unit_price)}</b></td></tr>`)}</table></div><p class="sm muted">Holatni sotuvchi yoki yetkazib beruvchi yangilaydi. Jonli xarita (geolokatsiya) hozircha mavjud emas.</p></div>`)}
  <div class="card" style="margin-top:16px"><h3>Tarix</h3>${ev.map((x) => h`<div class="sm"><span class="muted">${x.at}</span> — ${STATUS_UZ[x.status] ?? x.status}${x.note ? " · " + x.note : ""}</div>`)}</div>
  ${owner ? h`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:16px"><div class="card"><h3>Manzil</h3><p class="sm">${addr.recipient}, ${addr.phone}<br>${addr.region}, ${addr.district}, ${addr.street} ${addr.building ?? ""}</p></div><div class="card"><h3>To'lov</h3><div class="row"><span>Mahsulotlar</span><b class="right">${som(o.subtotal)}</b></div>${o.discount ? h`<div class="row"><span>Chegirma</span><b class="right">−${som(o.discount)}</b></div>` : ""}<div class="row"><span>Yetkazib berish</span><b class="right">${som(o.delivery_fee)}</b></div><div class="row" style="font-size:18px"><b>Jami</b><b class="right">${som(o.total)}</b></div></div></div>
  <div class="row" style="margin-top:16px;flex-wrap:wrap">${o.status === "pending_payment" ? h`<a class="btn" href="/pay/${o.id}/${o.payment_method}">To'lashni davom ettirish</a>` : ""}${(o.status === "pending_payment" || (o.status === "confirmed" && o.payment_status !== "paid")) ? h`<form method="post" action="/order/${o.id}/cancel"><button class="btn danger" data-confirm="Buyurtmani bekor qilasizmi?">Buyurtmani bekor qilish</button></form>` : ""}${o.status === "delivered" ? h`<a class="btn alt" href="/returns?order=${o.id}">Qaytarish so'rovi</a>` : ""}<form method="post" action="/order/${o.id}/reorder"><button class="btn alt">↻ Qayta buyurtma</button></form><a class="btn ghost" href="/order/${o.id}/invoice">Hujjat</a><a class="btn ghost" href="/track/${o.number}">Kuzatuv havolasi</a></div>` : ""}`;
}
shop.get("/orders", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB; await expireOrders(db);
  const os = (await db.prepare("SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 50").bind(u.id).all<any>()).results;
  const its = os.length ? (await db.prepare(`SELECT oi.order_id,oi.title,oi.qty,(SELECT url FROM product_images WHERE product_id=oi.product_id ORDER BY sort LIMIT 1) image FROM order_items oi WHERE oi.order_id IN (${os.map(() => "?").join(",")})`).bind(...os.map((o: any) => o.id)).all<any>()).results : [];
  const by = new Map<number, any[]>(); for (const i of its) by.set(i.order_id, [...(by.get(i.order_id) ?? []), i]);
  const bad = (st: string) => (st === "cancelled" || st === "expired" ? "bad" : st === "delivered" ? "ok" : st === "pending_payment" ? "warn" : "");
  return render(c, { title: "Buyurtmalarim", noindex: true, body: h`<h1>Buyurtmalarim</h1>${os.length ? h`<div class="ords">${os.map((o) => { const li = by.get(o.id) ?? []; return h`<a class="ord" href="/order/${o.id}"><div class="ord-h"><b>${o.number}</b><span class="tag ${bad(o.status)}">${STATUS_UZ[o.status] ?? o.status}</span></div><div class="mini">${[0, 1, 2, 3].map((i) => h`<i class="${trkIdx(o.status) >= i ? "on" : ""}"></i>`)}</div><div class="ord-b"><div class="ord-th">${li.slice(0, 3).map((i: any) => h`<img src="${i.image || "/img/ph/x.svg"}" alt="" width="52" height="52" loading="lazy">`)}${li.length > 3 ? h`<span class="ord-more">+${li.length - 3}</span>` : ""}</div><div class="ord-t"><span class="muted sm">${o.created_at.slice(0, 10)} · ${li.reduce((s: number, i: any) => s + i.qty, 0)} dona</span><b>${som(o.total)}</b><span class="muted sm">${o.payment_status === "paid" ? "To'langan" : o.payment_method === "cod" ? "Yetkazilganda naqd" : "To'lov kutilmoqda"}</span></div></div></a>`; })}</div>` : emptyBox("📦", "Hali buyurtma yo'q", "Birinchi buyurtmangizni bering.")}` });
});
shop.get("/order/:id", async (c) => { const r = needUser(c); if (r) return r; const u = c.get("user")!; await expireOrders(c.env.DB); const o = await c.env.DB.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").bind(int(c.req.param("id")), u.id).first<any>(); if (!o) return notFound(c); return render(c, { title: "Buyurtma " + o.number, noindex: true, body: await orderView(c, o, true) }); });
shop.post("/order/:id/reorder", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const o = await db.prepare("SELECT id FROM orders WHERE id=? AND user_id=?").bind(int(c.req.param("id")), u.id).first<any>(); if (!o) return notFound(c);
  const items = (await db.prepare(`SELECT oi.product_id,oi.qty,p.stock FROM order_items oi JOIN products p ON p.id=oi.product_id JOIN stores s ON s.id=p.store_id JOIN sellers sl ON sl.id=s.seller_id WHERE oi.order_id=? AND p.status='active' AND sl.status='approved' AND p.stock>0`).bind(o.id).all<any>()).results;
  if (!items.length) return go(c, `/order/${o.id}`, "err", "Bu mahsulotlar hozir mavjud emas");
  await db.batch(items.map((i) => db.prepare("INSERT INTO cart_items(cart,product_id,qty) VALUES(?,?,?) ON CONFLICT(cart,product_id) DO UPDATE SET qty=MIN(?,qty+excluded.qty)").bind(c.get("cart"), i.product_id, Math.min(i.qty, i.stock), i.stock)));
  return go(c, "/cart", "ok", `${items.length} ta mahsulot savatga qo'shildi`);
});
shop.get("/order/:id/invoice", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const o = await db.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").bind(int(c.req.param("id")), u.id).first<any>(); if (!o) return notFound(c);
  const items = (await db.prepare("SELECT title,qty,unit_price FROM order_items WHERE order_id=?").bind(o.id).all<any>()).results; const a = JSON.parse(o.address);
  return render(c, { title: "Buyurtma hujjati " + o.number, noindex: true, body: h`<div class="card inv"><h1 style="margin-top:0">IMPRO MARKET — buyurtma ${o.number}</h1><p class="sm muted">${o.created_at} · ${STATUS_UZ[o.status]} · ${o.payment_method === "cod" ? "Naqd (yetkazilganda)" : o.payment_method}</p><p class="sm">${a.recipient}, ${a.phone}<br>${a.region}, ${a.district}, ${a.street} ${a.building ?? ""}</p><div class="tw"><table><tr><th>Mahsulot</th><th>Soni</th><th>Narx</th><th>Summa</th></tr>${items.map((i) => h`<tr><td>${i.title}</td><td>${i.qty}</td><td>${som(i.unit_price)}</td><td>${som(i.qty * i.unit_price)}</td></tr>`)}</table></div><p style="text-align:right">Mahsulotlar: ${som(o.subtotal)}${o.discount ? h`<br>Chegirma: −${som(o.discount)}` : ""}<br>Yetkazib berish: ${som(o.delivery_fee)}<br><b style="font-size:18px">Jami: ${som(o.total)}</b></p><p class="sm muted">Bu hujjat soliq fakturasi emas, buyurtma ma'lumotnomasi.</p><button class="btn" onclick="print()">Chop etish</button></div>` });
});
shop.post("/order/:id/cancel", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const o = await db.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").bind(int(c.req.param("id")), u.id).first<any>(); if (!o) return notFound(c);
  if (!(o.status === "pending_payment" || (o.status === "confirmed" && o.payment_status !== "paid"))) return go(c, `/order/${o.id}`, "err", "Bu buyurtmani bekor qilib bo'lmaydi. Qaytarish bo'limiga murojaat qiling.");
  const parts = (await db.prepare("SELECT id,status,store_id,subtotal,commission FROM order_parts WHERE order_id=?").bind(o.id).all<any>()).results;
  for (const p of parts) {
    const items = (await db.prepare("SELECT product_id,qty FROM order_items WHERE part_id=?").bind(p.id).all<any>()).results;
    await db.batch([...items.map((i) => db.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(i.qty, i.product_id)), db.prepare("UPDATE order_parts SET status='cancelled' WHERE id=?").bind(p.id), db.prepare("INSERT INTO order_events(order_id,part_id,status,actor_id,note) VALUES(?,?,?,?,?)").bind(o.id, p.id, "cancelled", u.id, "Xaridor bekor qildi")]);
    if (await db.prepare("SELECT 1 x FROM ledger WHERE part_id=? AND type='sale'").bind(p.id).first()) await db.prepare("INSERT INTO ledger(store_id,part_id,type,bucket,amount) VALUES(?,?,'reversal','pending',?)").bind(p.store_id, p.id, -(p.subtotal - p.commission)).run();
  }
  await db.batch([db.prepare("UPDATE orders SET status='cancelled' WHERE id=?").bind(o.id), db.prepare("UPDATE payments SET status='cancelled' WHERE order_id=? AND status IN('initiated','pending_cod')").bind(o.id)]);
  return go(c, `/order/${o.id}`, "ok", "Buyurtma bekor qilindi");
});
shop.get("/api/order-status/:num", async (c) => { const o = await c.env.DB.prepare("SELECT status FROM orders WHERE number=?").bind(c.req.param("num")).first<any>(); c.header("cache-control", "no-store"); return o ? c.json({ status: o.status }) : c.json({ error: "not_found" }, 404); });
shop.get("/track/:id", async (c) => { const o = await c.env.DB.prepare("SELECT * FROM orders WHERE number=?").bind(c.req.param("id")).first<any>(); if (!o) return notFound(c); return render(c, { title: "Kuzatuv " + o.number, noindex: true, body: await orderView(c, o, false) }); });

// ───────── Reviews / returns / support / notifications ─────────
shop.post("/review", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const b = await c.req.parseBody(); const item = int(b.item);
  const ok = await c.env.DB.prepare("SELECT oi.product_id FROM order_items oi JOIN order_parts op ON op.id=oi.part_id JOIN orders o ON o.id=oi.order_id WHERE oi.id=? AND o.user_id=? AND op.status='delivered'").bind(item, u.id).first<any>();
  if (!ok) return go(c, "/", "err", "Sharh faqat yetkazilgan xariddan keyin qoldiriladi");
  await c.env.DB.prepare("INSERT OR IGNORE INTO reviews(product_id,user_id,order_item_id,rating,body) VALUES(?,?,?,?,?)").bind(ok.product_id, u.id, item, Math.min(5, Math.max(1, int(b.rating, 5))), fval(b, "body").slice(0, 1000)).run();
  return go(c, "/product/" + fval(b, "slug"), "ok", "Sharh moderatsiyaga yuborildi");
});
shop.get("/returns", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB; const pre = int(c.req.query("order"));
  const elig = (await db.prepare("SELECT id,number FROM orders WHERE user_id=? AND status='delivered' AND id NOT IN (SELECT order_id FROM returns WHERE user_id=?) ORDER BY id DESC").bind(u.id, u.id).all<any>()).results;
  const rs = (await db.prepare("SELECT r.*,o.number FROM returns r JOIN orders o ON o.id=r.order_id WHERE r.user_id=? ORDER BY r.id DESC").bind(u.id).all<any>()).results;
  const RS: Record<string, string> = { requested: "Ko'rib chiqilmoqda", approved: "Tasdiqlandi", rejected: "Rad etildi", refunded: "Pul qaytarildi" };
  return render(c, { title: "Qaytarish va shikoyatlar", noindex: true, body: h`<h1>Qaytarish va shikoyatlar</h1><div class="card"><h3>Yangi so'rov</h3>${elig.length ? h`<form method="post"><div class="f2"><div class="f"><label>Buyurtma</label><select name="order">${elig.map((o) => h`<option value="${o.id}" ${o.id === pre ? "selected" : ""}>${o.number}</option>`)}</select></div><div class="f"><label>Sabab</label><input name="reason" required minlength="5" maxlength="500"></div></div><button class="btn sm">Yuborish</button></form>` : h`<p class="muted">Qaytarish uchun yetkazilgan buyurtma kerak (14 kun ichida).</p>`}</div>
   <h2 style="margin-top:24px">So'rovlarim</h2>${rs.length ? h`<div class="tw"><table><tr><th>Buyurtma</th><th>Sabab</th><th>Holat</th><th>Sana</th></tr>${rs.map((x) => h`<tr><td>${x.number}</td><td>${x.reason}</td><td><span class="tag">${RS[x.status] ?? x.status}</span>${x.seller_note ? h`<div class="sm muted">Sotuvchi izohi: ${x.seller_note}</div>` : ""}</td><td>${x.created_at.slice(0, 10)}</td></tr>`)}</table></div>` : h`<p class="muted">So'rovlar yo'q.</p>`}` });
});
shop.post("/returns", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const b = await c.req.parseBody();
  const o = await c.env.DB.prepare("SELECT id,created_at FROM orders WHERE id=? AND user_id=? AND status='delivered'").bind(int(b.order), u.id).first<any>(); if (!o) return go(c, "/returns", "err", "Buyurtma topilmadi");
  const last = await c.env.DB.prepare("SELECT at FROM order_events WHERE order_id=? AND status='delivered' ORDER BY id DESC LIMIT 1").bind(o.id).first<{ at: string }>();
  if (last && Date.now() - Date.parse(last.at.replace(" ", "T") + "Z") > 14 * 864e5) return go(c, "/returns", "err", "Qaytarish muddati (14 kun) tugagan");
  await c.env.DB.prepare("INSERT INTO returns(order_id,user_id,reason) VALUES(?,?,?)").bind(o.id, u.id, fval(b, "reason").slice(0, 500)).run();
  return go(c, "/returns", "ok", "So'rov yuborildi");
});
shop.get("/support", async (c) => {
  const u = c.get("user"); const ts = u ? (await c.env.DB.prepare("SELECT * FROM tickets WHERE user_id=? ORDER BY id DESC").bind(u.id).all<any>()).results : [];
  return render(c, { title: "Yordam", body: h`<h1>Yordam markazi</h1>${u ? h`<div class="card"><form method="post"><div class="f"><label>Mavzu</label><input name="subject" required maxlength="120"></div><div class="f"><label>Xabar</label><textarea name="body" rows="4" required maxlength="2000"></textarea></div><button class="btn">Yuborish</button></form></div>
   <h2 style="margin-top:24px">Murojaatlarim</h2>${ts.length ? ts.map((t) => h`<div class="card" style="margin-bottom:8px"><b>${t.subject}</b> <span class="tag ${t.status === "open" ? "warn" : "ok"}">${t.status === "open" ? "Ochiq" : "Javob berildi"}</span><p class="sm">${t.body}</p>${t.reply ? h`<div class="alert info"><b>Javob:</b> ${t.reply}</div>` : ""}</div>`) : h`<p class="muted">Murojaatlar yo'q.</p>`}` : h`<div class="card"><p>Murojaat yuborish uchun tizimga kiring.</p><a class="btn" href="/login?next=/support">Kirish</a></div>`}` });
});
shop.post("/support", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const b = await c.req.parseBody(); await c.env.DB.prepare("INSERT INTO tickets(user_id,subject,body) VALUES(?,?,?)").bind(c.get("user")!.id, fval(b, "subject").slice(0, 120), fval(b, "body").slice(0, 2000)).run(); return go(c, "/support", "ok", "Murojaatingiz qabul qilindi"); });
shop.get("/notifications", async (c) => { const r = needUser(c); if (r) return r; const u = c.get("user")!; const ns = (await c.env.DB.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50").bind(u.id).all<any>()).results; await c.env.DB.prepare("UPDATE notifications SET read=1 WHERE user_id=?").bind(u.id).run(); return render(c, { title: "Bildirishnomalar", noindex: true, body: h`<h1>Bildirishnomalar</h1>${ns.length ? ns.map((n) => h`<div class="card" style="margin-bottom:8px;${n.read ? "" : "border-color:var(--v)"}"><b>${n.title}</b><div class="sm muted">${n.body ?? ""} · ${n.at}</div></div>`) : emptyBox("🔔", "Bildirishnomalar yo'q", "")}` }); });

// ───────── Account ─────────
const accNav = (_a: string) => h`<a class="back" href="/account"><span aria-hidden="true">‹</span> Profil</a>`;
const SV = (d: string) => raw(`<svg class="ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
const AI = { wallet: SV('<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16.5 14.5h.01"/>'), box: SV('<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>'), truck: SV('<path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3v3.5h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'), check: SV('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'), heart: SV('<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>'), pin: SV('<path d="M12 21s6.5-5.6 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'), bell: SV('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'), undo: SV('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), tg: SV('<path d="M21 4L3 11.2l5.6 2.1L19 6.5l-8.6 8.2.3 5 3-3.4 4.4 3.3z"/>'), help: SV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'), lock: SV('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), out: SV('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'), chev: SV('<path d="M9 6l6 6-6 6"/>') };
shop.get("/account", async (c) => {
  const r = needUser(c); if (r) return r; const u = c.get("user")!; const db = c.env.DB;
  const n = (await db.prepare(`SELECT (SELECT COUNT(*) FROM notifications WHERE user_id=?1 AND read=0) nn,(SELECT COUNT(*) FROM favorites WHERE user_id=?1) fv,(SELECT COUNT(*) FROM addresses WHERE user_id=?1) ad,
    (SELECT COUNT(*) FROM orders WHERE user_id=?1 AND status='pending_payment') pay,
    (SELECT COUNT(DISTINCT op.order_id) FROM order_parts op JOIN orders o ON o.id=op.order_id WHERE o.user_id=?1 AND op.status IN('confirmed','packing','ready')) prep,
    (SELECT COUNT(DISTINCT op.order_id) FROM order_parts op JOIN orders o ON o.id=op.order_id WHERE o.user_id=?1 AND op.status='shipped') way,
    (SELECT COUNT(DISTINCT op.order_id) FROM order_parts op JOIN orders o ON o.id=op.order_id WHERE o.user_id=?1 AND op.status='delivered') done,
    (SELECT COUNT(*) FROM orders WHERE user_id=?1) allo`).bind(u.id).first<any>())!;
  const ph = String(u.phone ?? "").replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, "+$1 $2 $3 $4 $5"); const ph2 = ph.startsWith("+") ? ph : "+" + ph; const nm = (u.name || "Foydalanuvchi");
  const st = (ic: Raw, t: string, v: number, hr: string) => h`<a class="acc-st" href="${hr}">${ic}${v ? h`<span class="acc-n">${v}</span>` : ""}<span>${t}</span></a>`;
  const row = (ic: Raw, t: string, sub: string | null, hr: string, badge = 0) => h`<a class="acc-row" href="${hr}"><span class="acc-i">${ic}</span><span class="acc-t"><b>${t}</b>${sub ? h`<small>${sub}</small>` : ""}</span>${badge ? h`<span class="acc-b">${badge}</span>` : ""}<span class="acc-c">${AI.chev}</span></a>`;
  return render(c, { title: "Profil", noindex: true, active: "account", body: h`<div class="acc">
   <div class="acc-hero"><span class="acc-av" aria-hidden="true">${nm.slice(0, 1).toUpperCase()}</span><div class="acc-id"><h1>${nm}</h1><p>${ph2}</p></div><a class="acc-edit" href="/account/settings">Tahrirlash</a></div>
   <h2 class="acc-h">Buyurtmalarim <a href="/orders">Hammasi (${n.allo}) →</a></h2>
   <div class="acc-sts">${st(AI.wallet, "To'lov kutilmoqda", n.pay, "/orders")}${st(AI.box, "Tayyorlanmoqda", n.prep, "/orders")}${st(AI.truck, "Yo'lda", n.way, "/orders")}${st(AI.check, "Yetkazildi", n.done, "/orders")}</div>
   <div class="acc-grid">
    <div class="acc-card">${row(AI.heart, "Sevimlilar", n.fv ? n.fv + " ta mahsulot" : "Hali yo'q", "/wishlist")}${row(AI.pin, "Manzillarim", n.ad ? n.ad + " ta manzil" : "Manzil qo'shing", "/account/addresses")}${row(AI.bell, "Bildirishnomalar", n.nn ? "Yangi xabarlar bor" : "Yangi xabar yo'q", "/notifications", n.nn)}</div>
    <div class="acc-card">${row(AI.undo, "Qaytarish", "14 kun ichida", "/returns")}${row(AI.tg, "Telegram bot", "Buyurtma xabarlari", "/account/telegram")}${row(AI.help, "Yordam", "Savol va shikoyat", "/support")}${row(AI.lock, "Xavfsizlik", "Parolni o'zgartirish", "/account/settings")}</div>
   </div>
   <form method="post" action="/logout"><button class="acc-out">${AI.out}<span>Hisobdan chiqish</span></button></form></div>` });
});
shop.get("/account/addresses", async (c) => { const r = needUser(c); if (r) return r; const u = c.get("user")!; const as = (await c.env.DB.prepare("SELECT * FROM addresses WHERE user_id=? ORDER BY id DESC").bind(u.id).all<any>()).results; const zones = (await c.env.DB.prepare("SELECT region FROM delivery_zones ORDER BY region").all<{ region: string }>()).results; return render(c, { title: "Manzillar", noindex: true, active: "account", body: h`<div class="panel">${accNav("/account/addresses")}<section><h1 style="margin-top:0">Manzillarim</h1>${as.map((a) => h`<div class="card row" style="margin-bottom:8px"><div class="grow"><b>${a.recipient}</b> · ${a.phone}<div class="sm muted">${a.region}, ${a.district}, ${a.street} ${a.building ?? ""}</div></div><form method="post" action="/account/addresses/${a.id}/delete"><button class="btn ghost sm" data-confirm="O'chirilsinmi?">O'chirish</button></form></div>`)}
 <div class="card"><h3>Yangi manzil</h3><form method="post" action="/account/addresses"><div class="f2"><div class="f"><label>Qabul qiluvchi</label><input name="recipient" required></div><div class="f"><label>Telefon</label><input name="phone" required value="+${u.phone}"></div><div class="f"><label>Viloyat</label><select name="region">${zones.map((z) => h`<option>${z.region}</option>`)}</select></div><div class="f"><label>Tuman / shahar</label><input name="district" required></div><div class="f"><label>Mahalla / ko'cha</label><input name="street" required></div><div class="f"><label>Uy</label><input name="building"></div></div><button class="btn sm">Saqlash</button></form></div></section></div>` }); });
shop.post("/account/addresses", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const b = await c.req.parseBody(); if (!validPhone(normPhone(fval(b, "phone"))) || !fval(b, "recipient") || !fval(b, "district") || !fval(b, "street")) return go(c, "/account/addresses", "err", "Maydonlarni to'g'ri to'ldiring"); await c.env.DB.prepare("INSERT INTO addresses(user_id,recipient,phone,region,district,street,building) VALUES(?,?,?,?,?,?,?)").bind(c.get("user")!.id, fval(b, "recipient"), "+" + normPhone(fval(b, "phone")), fval(b, "region"), fval(b, "district"), fval(b, "street"), fval(b, "building")).run(); return go(c, "/account/addresses", "ok", "Manzil saqlandi"); });
shop.post("/account/addresses/:id/delete", async (c) => { if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; await c.env.DB.prepare("DELETE FROM addresses WHERE id=? AND user_id=?").bind(int(c.req.param("id")), c.get("user")!.id).run(); return go(c, "/account/addresses", "ok", "O'chirildi"); });
shop.get("/account/settings", async (c) => { const r = needUser(c); if (r) return r; const u = c.get("user")!; return render(c, { title: "Sozlamalar", noindex: true, active: "account", body: h`<div class="panel">${accNav("/account/settings")}<section><h1 style="margin-top:0">Shaxsiy ma'lumotlar va xavfsizlik</h1><div class="card"><form method="post" action="/account/settings"><input type="hidden" name="do" value="profile"><div class="f2"><div class="f"><label>Ism</label><input name="name" value="${u.name ?? ""}" required></div><div class="f"><label>Til</label><select name="lang">${["uz", "ru", "en"].map((l) => h`<option ${l === u.lang ? "selected" : ""}>${l}</option>`)}</select></div></div><button class="btn sm">Saqlash</button></form></div>
 <div class="card" style="margin-top:16px"><h3>Parolni almashtirish</h3><form method="post" action="/account/settings"><input type="hidden" name="do" value="password"><div class="f2"><div class="f"><label>Joriy parol</label><input type="password" name="old" required autocomplete="current-password"></div><div class="f"><label>Yangi parol</label><input type="password" name="new" minlength="8" required autocomplete="new-password"></div></div><button class="btn sm">Almashtirish</button><p class="sm muted" style="margin:8px 0 0">Barcha boshqa qurilmalardan chiqiladi.</p></form></div></section></div>` }); });
shop.post("/account/settings", async (c) => {
  if (!csrfOk(c)) return c.text("Forbidden", 403); const r = needUser(c); if (r) return r; const u = c.get("user")!; const b = await c.req.parseBody(); const db = c.env.DB;
  if (fval(b, "do") === "profile") { await db.prepare("UPDATE users SET name=?,lang=? WHERE id=?").bind(fval(b, "name").slice(0, 80), ["uz", "ru", "en"].includes(fval(b, "lang")) ? fval(b, "lang") : "uz", u.id).run(); return go(c, "/account/settings", "ok", "Saqlandi"); }
  const row = await db.prepare("SELECT password_hash FROM users WHERE id=?").bind(u.id).first<any>(); const np = fval(b, "new");
  if (!(await verifyPassword(fval(b, "old"), row.password_hash))) return go(c, "/account/settings", "err", "Joriy parol noto'g'ri");
  if (np.length < 8 || !/[A-Za-z]/.test(np) || !/\d/.test(np)) return go(c, "/account/settings", "err", "Yangi parol kamida 8 belgi, harf va raqamdan iborat bo'lsin");
  await db.batch([db.prepare("UPDATE users SET password_hash=? WHERE id=?").bind(await hashPassword(np), u.id), db.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(u.id, await (await import("../lib/auth")).sha256(getCookie(c, "im_s")!))]);
  return go(c, "/account/settings", "ok", "Parol almashtirildi");
});

// ───────── Legal ─────────
const LEGAL: Record<string, [string, string]> = { offer: ["Ommaviy oferta", "Ushbu hujjat IMPRO MARKET platformasidan foydalanish shartlarining qoralamasidir. Ishga tushirishdan oldin O'zbekiston qonunchiligi bo'yicha malakali yurist tomonidan ko'rib chiqilishi shart."], privacy: ["Maxfiylik siyosati", "Biz telefon raqam, ism va yetkazib berish manzilini faqat buyurtmani bajarish uchun saqlaymiz. (Qoralama — yurist tekshiruvi talab qilinadi.)"], returns: ["Qaytarish siyosati", "Yetkazilgan buyurtma uchun 14 kun ichida qaytarish so'rovi yuborish mumkin. Pul qaytarish administrator tasdig'idan keyin amalga oshiriladi. (Qoralama.)"] };
shop.get("/legal/:k", (c) => { const x = LEGAL[c.req.param("k")]; if (!x) return notFound(c); return render(c, { title: x[0], body: h`<h1>${x[0]}</h1><div class="card"><p>${x[1]}</p></div>` }); });
