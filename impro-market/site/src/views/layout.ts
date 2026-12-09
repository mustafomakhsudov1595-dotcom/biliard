import { h, raw, e, som, Raw } from "../lib/h";
import { tr, LANGS } from "../lib/i18n";
import type { Vars } from "../lib/types";
import { catIcon, LOGO, LOGO_W } from "./icons";
import { ROLE_LABELS } from "../lib/rbac";

export const IC = {
  trash: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>'),
  truck: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>'),
  shield: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>'),
  undo: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>'),
  heart: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M12 21s-7-4.6-9.3-9A5.2 5.2 0 0 1 12 6.5 5.2 5.2 0 0 1 21.3 12C19 16.4 12 21 12 21z"/></svg>'),
  cart: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>'),
  user: raw('<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>'),
  home: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/></svg>'),
  grid: raw('<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'),
  search: raw('<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/></svg>'),
  menu: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'),
  plus: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'),
  box: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>'),
};
export interface Page { buybar?: Raw; title: string; desc?: string; body: Raw | string; canonical?: string; ld?: unknown[]; image?: string; noindex?: boolean; active?: string; hideShell?: boolean; }
export interface Ctx { v: Vars; path: string; origin: string; cats: { id: number; slug: string; name_uz: string; name_ru: string | null; name_en: string | null }[]; subs: { parent_id: number; slug: string; name_uz: string }[]; cartCount: number; favCount: number; demo: boolean; flash?: { t: string; m: string } | null; }

export const stars = (r: number) => raw(`<span class="stars" aria-label="Reyting ${r.toFixed(1)}">${"★".repeat(Math.round(r))}${"☆".repeat(5 - Math.round(r))}</span>`);
export function productCard(p: any, favs: Set<number>, lang = "uz") {
  const disc = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const title = lang === "ru" && p.title_ru ? p.title_ru : p.title;
  return h`<article class="pc"><a href="/product/${p.slug}" class="im" tabindex="-1" aria-hidden="true"><img loading="lazy" decoding="async" width="400" height="400" src="${p.image || "/img/ph/x.svg"}" alt=""></a>
    ${disc ? h`<span class="off-b">−${disc}%</span>` : ""}
    <button class="fav ${favs.has(p.id) ? "on" : ""}" data-fav="${p.id}" aria-label="Sevimlilarga qo'shish" type="button">${IC.heart}</button>
    <div class="bd">${p.brand ? h`<span class="br">${p.brand}</span>` : ""}<a class="t" href="/product/${p.slug}">${title}</a>
      ${p.rating_count ? h`<div class="rt">${stars(p.rating_avg)}<span>${p.rating_avg.toFixed(1)} (${p.rating_count})</span></div>` : ""}
      ${p.stock > 0 && p.stock <= 5 ? h`<span class="lowst">Oxirgi ${p.stock} dona</span>` : ""}
      <div class="foot"><div class="pr"><span class="price">${som(p.price)}</span>${disc ? h`<span class="old">${som(p.old_price)}</span>` : ""}</div>
      ${p.stock > 0 ? h`<button class="add" data-add="${p.id}" type="button" aria-label="${tr(lang, "add")}">${IC.cart}<span>${tr(lang, "add")}</span></button><div class="stp" data-stp="${p.id}" data-max="${Math.min(p.stock, 99)}" hidden><button type="button" data-cs="-1" aria-label="Kamaytirish">−</button><b aria-live="polite">1</b><button type="button" data-cs="1" aria-label="Ko'paytirish">+</button></div>` : h`<span class="out">Tugagan</span>`}</div>
    </div></article>`;
}

function workLayout(x: Ctx, p: Page): string {
  const u = x.v.user; const admin = x.path.startsWith("/admin"); const label = admin ? "Admin panel" : "Seller Center";
  const logo = raw(LOGO.s.replace(/#171923/g, "#ffffff"));
  return "<!doctype html>" + h`<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">
<title>${p.title.includes("IMPRO") ? p.title : p.title + " — IMPRO MARKET"}</title><meta name="theme-color" content="#171923"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"></noscript><link rel="stylesheet" href="/app.css?v=18"></head>
<body class="work"><header class="wtop"><div class="wi"><a href="${admin ? "/admin/dashboard" : "/seller/dashboard"}" class="wlogo" aria-label="IMPRO MARKET">${logo}</a><span class="wbadge">${label}</span><span class="grow"></span>
${u && (u.role === "admin" || u.role === "seller") ? h`<a class="wl" href="/" target="_blank" rel="noopener">Saytni ko'rish ↗</a><span class="wu">${e((u.name || "Foydalanuvchi").split(" ")[0])}${u.admin_role ? h` · ${ROLE_LABELS[u.admin_role] ?? u.admin_role}` : ""}</span><form method="post" action="/logout" style="margin:0"><button class="wout">Chiqish</button></form>` : h`<a class="wl" href="/">← Saytga qaytish</a>`}</div></header>
<main class="wmain" id="main">${x.flash ? h`<div class="alert ${x.flash.t}" role="status">${x.flash.m}</div>` : ""}${p.body}</main>
<div class="toast" id="toast" role="status" aria-live="polite"></div><script src="/app.js?v=11" defer></script></body></html>`.s;
}
export function layout(x: Ctx, p: Page): string {
  if (/^\/(admin|seller)(\/|$)/.test(x.path)) return workLayout(x, p);
  const lang = x.v.lang; const u = x.v.user; const T = (k: string) => tr(lang, k);
  const cn = (k: string, r: any) => (lang === "ru" && r.name_ru) || (lang === "en" && r.name_en) || r.name_uz;
  const isStaff = u && (u.role === "admin" || u.role === "seller");
  const canon = p.canonical ?? x.origin + x.path;
  const desc = p.desc ?? "IMPRO MARKET — O'zbekistondagi ko'p sotuvchili marketplace. Elektronika, kiyim, uy-ro'zg'or va boshqalar.";
  const nav = (href: string, label: string, icon: Raw, key: string, badge = 0) => h`<a href="${href}" class="${p.active === key ? "on" : ""}">${icon}${key === "cart" ? h`<span class="badge hidden" data-cartc>0</span>` : ""}<span>${label}</span></a>`;
  const pv = x.v.d; const dv = pv === "1" ? undefined : pv ?? "7"; const FONTS: Record<string, string> = { "3": "Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700", "4": "Space+Grotesk:wght@500;600;700", "5": "Playfair+Display:wght@500;600;700", "6": "Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700" };
  return "<!doctype html>" + h`<html lang="${lang}"${dv ? raw(` data-d="${dv}"`) : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${p.title}${p.title.includes("IMPRO") ? "" : " — IMPRO MARKET"}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${canon}">${p.noindex ? raw('<meta name="robots" content="noindex">') : ""}
<meta property="og:title" content="${p.title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:site_name" content="IMPRO MARKET"><meta property="og:url" content="${canon}"><meta property="og:image" content="${p.image ? (p.image.startsWith("http") ? p.image : x.origin + p.image) : x.origin + "/logo.png"}">
<meta name="theme-color" content="${dv === "2" || dv === "3" || dv === "4" || dv === "6" || dv === "7" ? "#ffffff" : dv === "5" ? "#0e0f17" : "#14151f"}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet"></noscript>
<link rel="stylesheet" href="/app.css?v=18">${dv ? raw(`<link rel="stylesheet" href="/themes.css?v=10">${FONTS[dv] ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONTS[dv]}&display=swap">` : ""}`) : ""}${(p.ld ?? []).map((j) => raw(`<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`))}</head><body>
<div class="announce">${T("announce")} · <b>${T("tagline")}</b></div>
<header class="top"><div class="wrap"><div class="hd">
 <a href="/" class="logo" aria-label="IMPRO MARKET">${LOGO_W}</a>
 <div class="search" role="search"><form action="/search" autocomplete="off">${IC.search}<input name="q" id="q" value="" placeholder="${T("search")}" aria-label="${T("find")}" required minlength="2" enterkeyhint="search"><button>${T("find")}</button></form><div class="sug" id="sug"></div></div>
 <nav class="acts" aria-label="Asosiy">
  <select class="sel" id="lang" aria-label="Til">${LANGS.map((l) => h`<option value="${l}" ${l === lang ? "selected" : ""}>${l.toUpperCase()}</option>`)}</select>
  ${u ? h`<a class="act-btn d-only" href="/account">${IC.user}<span class="lbl">${e((u.name || T("profile")).split(" ")[0])}</span></a>` : h`<a class="act-btn d-only" href="/login">${IC.user}<span class="lbl">${T("login")}</span></a>`}
  <a class="act-btn d-only" href="/orders">${IC.box}<span class="lbl">${T("orders")}</span></a>
  <a class="act-btn d-only" href="/wishlist">${IC.heart}<span class="badge hidden" data-favc>0</span><span class="lbl">${T("fav")}</span></a>
  <a class="act-btn" href="/cart" aria-label="${T("cart")}">${IC.cart}<span class="badge hidden" data-cartc>0</span><span class="lbl">${T("cart")}</span></a>
 </nav></div></div>
 <div class="catbar"><div class="wrap"><div class="mega-wrap"><button class="mega-btn" type="button" aria-haspopup="true">${IC.menu} ${T("catalog")}</button>
   <div class="mega">${x.cats.map((c) => h`<div><h4>${catIcon(c.slug, 20)}<a href="/catalog/${c.slug}">${cn("n", c)}</a></h4>${x.subs.filter((s) => s.parent_id === c.id).map((s) => h`<a class="s" href="/catalog/${s.slug}">${s.name_uz}</a>`)}</div>`)}</div></div>
  ${x.cats.slice(0, 7).map((c) => h`<a class="k" href="/catalog/${c.slug}">${cn("n", c)}</a>`)}<span class="grow"></span>${isStaff ? h`<a class="k" style="color:var(--v)" href="${u!.role === "admin" ? "/admin/dashboard" : "/seller/dashboard"}">${u!.role === "admin" ? "Admin panel" : "Seller Center"}</a>` : h`<a class="k" style="color:var(--v)" href="/seller/register">${T("sell")}</a>`}</div></div></header>
${x.demo ? h`<div class="demo">DEMO: bu saytdagi do'konlar va mahsulotlar sinov uchun — haqiqiy sotuv emas</div>` : ""}
<main class="wrap ${p.buybar ? 'has-buybar' : ''}" id="main">${x.flash ? h`<div class="alert ${x.flash.t}" role="status">${x.flash.m}</div>` : ""}${p.body}</main>
<footer class="ft"><div class="wrap"><div class="ftg">
 <div><h4>IMPRO MARKET</h4><p class="sm">${T("tagline")}</p></div>
 <div><h4>Xaridorlarga</h4><a href="/catalog">Katalog</a><a href="/orders">Buyurtmalarim</a><a href="/returns">Qaytarish</a><a href="/assistant">AI yordamchi</a><a href="/support">Yordam</a></div>
 <div><h4>Sotuvchilarga</h4><a href="/seller/register">Sotuvchi bo'lish</a><a href="/seller/login">Seller Center</a><h4 style="margin-top:18px">Telegram</h4><a href="https://t.me/impromarket_bot" rel="noopener">@impromarket_bot</a></div>
 <div><h4>Huquqiy</h4><a href="/legal/offer">Ommaviy oferta</a><a href="/legal/privacy">Maxfiylik siyosati</a><a href="/legal/returns">Qaytarish siyosati</a><a href="/credits">Rasm mualliflari</a></div></div>
 <p class="sm" style="margin-top:24px">© ${new Date().getFullYear()} IMPRO MARKET · O'zbekiston</p></div></footer>
<nav class="bnav" aria-label="Mobil">${nav("/", T("home"), IC.home, "home")}${nav("/catalog", T("catalog"), IC.grid, "catalog")}${nav("/cart", T("cart"), IC.cart, "cart", x.cartCount)}${nav("/wishlist", T("fav"), IC.heart, "fav")}${nav(u ? "/account" : "/login", u ? T("profile") : T("login"), IC.user, "account")}</nav>
${p.buybar ?? ""}${pv ? raw('<nav class="dsw" aria-label="Dizayn variantlari"><b>Dizayn</b>' + [1,2,3,4,5,6,7].map((n) => `<a href="/?d=${n}" class="${(pv ?? "1") === String(n) ? "on" : ""}" data-d="${n}">${n}</a>`).join("") + '<a href="/?d=0" class="x" title="Yopish">✕</a></nav>') : ""}<div class="toast" id="toast" role="status" aria-live="polite"></div><script src="/app.js?v=11" defer></script></body></html>`.s;
}
