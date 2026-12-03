import { h, raw, e, som, Raw } from "../lib/h";
import { tr, LANGS } from "../lib/i18n";
import type { Vars } from "../lib/types";

export const IC = {
  heart: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M12 21s-7-4.6-9.3-9A5.2 5.2 0 0 1 12 6.5 5.2 5.2 0 0 1 21.3 12C19 16.4 12 21 12 21z"/></svg>'),
  cart: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>'),
  user: raw('<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>'),
  home: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/></svg>'),
  grid: raw('<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'),
  box: raw('<svg class="ico" viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>'),
};
export interface Page { title: string; desc?: string; body: Raw | string; canonical?: string; ld?: unknown[]; image?: string; noindex?: boolean; active?: string; hideShell?: boolean; }
export interface Ctx { v: Vars; path: string; origin: string; cats: { slug: string; name_uz: string; name_ru: string | null; name_en: string | null }[]; cartCount: number; favCount: number; demo: boolean; flash?: { t: string; m: string } | null; }

export const stars = (r: number) => raw(`<span class="stars" aria-label="Reyting ${r.toFixed(1)}">${"★".repeat(Math.round(r))}${"☆".repeat(5 - Math.round(r))}</span>`);
export function productCard(p: any, favs: Set<number>, lang = "uz") {
  const disc = p.old_price && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  const title = lang === "ru" && p.title_ru ? p.title_ru : p.title;
  return h`<article class="pc"><a href="/product/${p.slug}" class="im"><img loading="lazy" decoding="async" width="400" height="400" src="${p.image || "/img/ph/x.svg"}" alt="${title}"></a>
    ${disc ? h`<span class="off-b">-${disc}%</span>` : ""}
    <button class="fav ${favs.has(p.id) ? "on" : ""}" data-fav="${p.id}" aria-label="Sevimlilarga" type="button">${IC.heart}</button>
    <div class="bd"><a class="t" href="/product/${p.slug}">${title}</a>
      <div class="row sm">${p.rating_count ? h`${stars(p.rating_avg)}<span class="muted">(${p.rating_count})</span>` : h`<span class="muted">Hali sharh yo'q</span>`}</div>
      <div><span class="price">${som(p.price)}</span> ${disc ? h`<span class="old">${som(p.old_price)}</span>` : ""}</div>
      ${p.stock > 0 ? h`<button class="btn sm block" data-add="${p.id}" type="button">${IC.cart} ${tr(lang, "add")}</button>` : h`<span class="tag gray">Omborda yo'q</span>`}
    </div></article>`;
}

export function layout(x: Ctx, p: Page): string {
  const lang = x.v.lang; const u = x.v.user; const T = (k: string) => tr(lang, k);
  const cn = (k: string, r: any) => (lang === "ru" && r.name_ru) || (lang === "en" && r.name_en) || r.name_uz;
  const isStaff = u && (u.role === "admin" || u.role === "seller");
  const canon = p.canonical ?? x.origin + x.path;
  const desc = p.desc ?? "IMPRO MARKET — O'zbekistondagi ko'p sotuvchili marketplace. Elektronika, kiyim, uy-ro'zg'or va boshqalar.";
  const nav = (href: string, label: string, icon: Raw, key: string, badge = 0) => h`<a href="${href}" class="${p.active === key ? "on" : ""}">${icon}${badge ? h`<span class="badge">${badge}</span>` : ""}<span>${label}</span></a>`;
  return "<!doctype html>" + h`<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${p.title}${p.title.includes("IMPRO") ? "" : " — IMPRO MARKET"}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${canon}">${p.noindex ? raw('<meta name="robots" content="noindex">') : ""}
<meta property="og:title" content="${p.title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:site_name" content="IMPRO MARKET"><meta property="og:url" content="${canon}"><meta property="og:image" content="${p.image ? (p.image.startsWith("http") ? p.image : x.origin + p.image) : x.origin + "/logo.png"}">
<meta name="theme-color" content="#6D5CE7"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css?v=1">${(p.ld ?? []).map((j) => raw(`<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`))}</head><body>
${x.demo ? h`<div class="demo">DEMO MA'LUMOTLAR: bu saytdagi mahsulotlar va do'konlar sinov uchun. Haqiqiy sotuv emas.</div>` : ""}
<div class="announce">${T("announce")} · <b>${T("tagline")}</b></div>
<header class="top"><div class="wrap"><div class="hd">
 <a href="/" class="logo" aria-label="IMPRO MARKET"></a>
 <div class="search" role="search"><form action="/search" autocomplete="off"><input name="q" id="q" value="" placeholder="${T("search")}" aria-label="${T("find")}" required minlength="2"><button>${T("find")}</button></form><div class="sug" id="sug"></div></div>
 <nav class="acts" aria-label="Asosiy">
  <select class="sel" id="lang" aria-label="Til">${LANGS.map((l) => h`<option value="${l}" ${l === lang ? "selected" : ""}>${l.toUpperCase()}</option>`)}</select>
  ${u ? h`<a class="act-btn" href="/account">${IC.user}<span>${e(u.name || T("profile"))}</span></a>` : h`<a class="act-btn" href="/login">${IC.user}<span>${T("login")}</span></a>`}
  <a class="act-btn" href="/orders">${IC.box}<span>${T("orders")}</span></a>
  <a class="act-btn" href="/wishlist">${IC.heart}${x.favCount ? h`<span class="badge">${x.favCount}</span>` : ""}<span>${T("fav")}</span></a>
  <a class="act-btn" href="/cart">${IC.cart}${x.cartCount ? h`<span class="badge" id="cartBadge">${x.cartCount}</span>` : h`<span class="badge hidden" id="cartBadge">0</span>`}<span>${T("cart")}</span></a>
 </nav></div></div>
 <div class="cats"><div class="wrap"><a href="/catalog">☰ ${T("catalog")}</a>${x.cats.map((c) => h`<a href="/catalog/${c.slug}">${cn("n", c)}</a>`)}${isStaff ? h`<a href="${u!.role === "admin" ? "/admin/dashboard" : "/seller/dashboard"}" style="color:var(--v)">${u!.role === "admin" ? "Admin panel" : "Seller Center"}</a>` : h`<a href="/seller/register" style="color:var(--v)">${T("sell")}</a>`}</div></div></header>
<main class="wrap" id="main">${x.flash ? h`<div class="alert ${x.flash.t}" role="status">${x.flash.m}</div>` : ""}${p.body}</main>
<footer class="ft"><div class="wrap"><div class="ftg">
 <div><h4>IMPRO MARKET</h4><p class="sm">${T("tagline")}</p></div>
 <div><h4>Xaridorlarga</h4><a href="/catalog">Katalog</a><a href="/orders">Buyurtmalarim</a><a href="/returns">Qaytarish</a><a href="/support">Yordam</a></div>
 <div><h4>Sotuvchilarga</h4><a href="/seller/register">Sotuvchi bo'lish</a><a href="/seller/login">Seller Center</a></div>
 <div><h4>Huquqiy</h4><a href="/legal/offer">Ommaviy oferta</a><a href="/legal/privacy">Maxfiylik siyosati</a><a href="/legal/returns">Qaytarish siyosati</a></div></div>
 <p class="sm" style="margin-top:24px">© ${new Date().getFullYear()} IMPRO MARKET · O'zbekiston</p></div></footer>
<nav class="bnav" aria-label="Mobil">${nav("/", T("home"), IC.home, "home")}${nav("/catalog", T("catalog"), IC.grid, "catalog")}${nav("/cart", T("cart"), IC.cart, "cart", x.cartCount)}${nav("/wishlist", T("fav"), IC.heart, "fav")}${nav(u ? "/account" : "/login", u ? T("profile") : T("login"), IC.user, "account")}</nav>
<div class="toast" id="toast" role="status" aria-live="polite"></div><script src="/app.js?v=1" defer></script></body></html>`.s;
}
