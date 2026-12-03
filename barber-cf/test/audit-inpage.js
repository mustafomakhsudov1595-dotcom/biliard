/* AUDIT brauzer tomoni kutubxonasi (audit-run.js addInitScript orqali kiritadi). window.__aud.* — faqat o'lchash, DOMni o'zgartirmaydi
   (faqat tile() vaqtida matnni vaqtincha shaffof qiluvchi <style id="__aud_hide"> qo'shadi). */
(function () {
  if (window.__aud) return;
  window.__A = { lt: [], cls: [], fr: [], run: false };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) __A.lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) __A.cls.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), src: (e.sources || []).map(s => s.node ? ((s.node.nodeName || '') + '.' + String(s.node.className && s.node.className.baseVal !== undefined ? s.node.className.baseVal : (s.node.className || '')).trim().split(/\s+/).slice(0, 2).join('.')).slice(0, 60) : '?') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}

  const A = window.__aud = { seen: new Set(), ids: new WeakMap(), n: 0, pending: null };
  const id = o => { let v = A.ids.get(o); if (!v) { v = ++A.n; A.ids.set(o, v); } return v; };
  const cn = e => (typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '');
  const sel = el => { const p = []; let e = el; for (let i = 0; e && e.nodeType === 1 && i < 3; i++, e = e.parentElement) { let s = e.tagName.toLowerCase(); const c = cn(e).trim().split(/\s+/).filter(x => x && !/^(on|off|rise|sel|act|pop|in|out|busy|done|cur|still|push|pop|tab|dir-r|dir-l)$/.test(x)).slice(0, 2); if (e.id) s += '#' + e.id; if (c.length) s += '.' + c.join('.'); p.unshift(s); if (e.classList && e.classList.contains('page')) break; } return p.join(' > '); };
  const parse = c => {
    if (!c) return null; let m = /^rgba?\(([^)]+)\)/.exec(c);
    if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    m = /^color\(srgb ([^)]+)\)/.exec(c); if (m) { const p = m[1].split(/[ \/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    return null;
  };
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const x = Math.max(a, b), y = Math.min(a, b); return (x + 0.05) / (y + 0.05); };
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  // -1: ko'rinmas; aks holda samarali shaffoflik
  const eff = el => {
    const cs0 = getComputedStyle(el); if (cs0.visibility === 'hidden' || cs0.visibility === 'collapse') return -1;
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none') return -1; op *= parseFloat(cs.opacity); if (e.hasAttribute('hidden')) return -1; }
    return op;
  };
  const visRect = (el, r) => {
    let l = r.left, t = r.top, rr = r.right, b = r.bottom;
    for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e), ox = cs.overflowX, oy = cs.overflowY;
      if (ox !== 'visible' || oy !== 'visible') { const er = e.getBoundingClientRect(); if (ox !== 'visible') { l = Math.max(l, er.left); rr = Math.min(rr, er.right); } if (oy !== 'visible') { t = Math.max(t, er.top); b = Math.min(b, er.bottom); } }
    }
    return { left: l, top: t, right: rr, bottom: b, w: rr - l, h: b - t };
  };
  const SKIP = 'script,style,noscript,.bg,.leaflet-control-attribution,.cf,.rip';
  const walkText = cb => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => { const p = n.parentElement; if (!p || p.closest(SKIP) || p.closest('svg')) return NodeFilter.FILTER_REJECT; return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    let n; while ((n = w.nextNode())) cb(n);
  };
  const trect = n => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()].filter(x => x.width > 0.5 && x.height > 0.5); };

  const INTER = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=link],[onclick],[tabindex]:not([tabindex="-1"])';
  A.INTER = INTER;
  const accName = el => {
    const al = el.getAttribute('aria-label'); if (al && al.trim()) return al.trim();
    const lb = el.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(/\s+/).map(i => { const x = document.getElementById(i); return x ? x.textContent : ''; }).join(' ').trim(); if (t) return t; }
    const tag = el.tagName;
    if (tag === 'IMG') return el.getAttribute('alt') || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { if (el.labels && [...el.labels].some(l => (l.innerText || '').trim())) return 'label'; return (el.getAttribute('title') || '').trim(); }
    const t = (el.innerText || el.textContent || '').trim(); if (t) return t;
    const ti = el.getAttribute('title'); if (ti && ti.trim()) return ti.trim();
    const im = el.querySelector('img[alt]'); if (im && im.alt.trim()) return im.alt.trim();
    const st = el.querySelector('svg title'); if (st && st.textContent.trim()) return st.textContent.trim();
    return '';
  };

  /* ------------------------- STATIK (piksel kerak emas) ------------------------- */
  A.static = (data, lang) => {
    const out = {}, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const big = (data || []).join('\u0001');
    const isData = t => t.length >= 3 && big.indexOf(t) >= 0;
    // --- gorizontal overflow
    window.scrollTo(80, window.scrollY); out.canScrollX = window.scrollX > 0; window.scrollTo(0, window.scrollY);
    out.doc = { sw: document.documentElement.scrollWidth, cw: vw, bsw: document.body.scrollWidth, bodyOvX: getComputedStyle(document.body).overflowX };
    const off = []; const offSet = new Set();
    document.querySelectorAll('body *').forEach(el => {
      if (el.closest('.bg,.leaflet-container .leaflet-pane,.leaflet-control-container,.cf,.rip,#splash.off,.toast.out')) return;
      if (el.parentElement && el.parentElement.closest('svg')) return;
      const r = el.getBoundingClientRect(); if (r.width === 0 && r.height === 0) return;
      const o = eff(el); if (o === -1 || o < 0.05) return;
      const vr = visRect(el, r); if (vr.w <= 0.5 || vr.h <= 0.5) return;
      if (vr.right > vw + 1 || vr.left < -1) { off.push(el); offSet.add(el); }
    });
    out.overflow = off.filter(e => !offSet.has(e.parentElement)).slice(0, 10).map(e => { const r = e.getBoundingClientRect(); return { sel: sel(e), left: Math.round(r.left), right: Math.round(r.right), vw, text: (e.innerText || '').trim().slice(0, 40) }; });
    // --- kesilgan matn
    const clipped = [], seenEl = new Set();
    walkText(n => {
      const el = n.parentElement; if (eff(el) === -1) return; const rs = trect(n); if (!rs.length) return;
      for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e), ox = cs.overflowX, oy = cs.overflowY, hx = ox === 'hidden' || ox === 'clip', hy = oy === 'hidden' || oy === 'clip';
        if (!hx && !hy) continue; const er = e.getBoundingClientRect(); if (er.width === 0 || er.height === 0) continue;
        for (const r of rs) {
          let fx = 1, fy = 1;
          if (hx) { const vis = Math.max(0, Math.min(r.right, er.right) - Math.max(r.left, er.left)); fx = vis / r.width; }
          if (hy) { const vis = Math.max(0, Math.min(r.bottom, er.bottom) - Math.max(r.top, er.top)); fy = vis / r.height; }
          const f = Math.min(fx, fy); if (f > 0.97 || f < 0.04) continue;
          // maqsadli: ellipsis / line-clamp
          let kind = 'clip';
          for (let q = el; q; q = q.parentElement) { const c = getComputedStyle(q); if (c.textOverflow === 'ellipsis') { kind = 'ellipsis'; break; } if (c.webkitLineClamp && c.webkitLineClamp !== 'none') { kind = 'clamp'; break; } if (q === e) break; }
          const key = id(el) + kind; if (seenEl.has(key)) continue; seenEl.add(key);
          clipped.push({ kind, sel: sel(el), clipper: sel(e), frac: +f.toFixed(2), axis: hx && fx < 1 ? 'x' : 'y', text: n.nodeValue.trim().slice(0, 50) });
          break;
        }
      }
    });
    out.clipped = clipped.slice(0, 60);
    // --- emoji
    const EMO = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}\u{00A9}\u{00AE}\u{2122}]/u, GLY = /[\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}\u{2039}\u{203A}\u{2022}]/u;
    const emoji = [], glyph = [], untr = [], cyr = [];
    const ALLOW = new Set(['barber', 'book', 'telegram', 'ai', 'qr', 'id', 'tg', 'top', 'ok', 'am', 'pm', 'uz', 'ru', 'pro', 'wifi', 'vip']);
    const checkStr = (t, el, src) => {
      if (isData(t)) return;
      if (EMO.test(t)) emoji.push({ src, sel: sel(el), t: t.slice(0, 50) });
      else if (GLY.test(t)) glyph.push({ src, sel: sel(el), t: t.slice(0, 50) });
      if (lang === 'ru') { const tk = (t.match(/[A-Za-z][A-Za-z'ʻʼ’`]*/g) || []).filter(x => x.length >= 2 && !ALLOW.has(x.toLowerCase())); if (tk.length) untr.push({ src, sel: sel(el), t: t.slice(0, 60), tk: tk.slice(0, 4) }); }
      else { if (/[Ѐ-ӿ]/.test(t) && !/Русский|Язык/.test(t)) cyr.push({ src, sel: sel(el), t: t.slice(0, 60) }); }
    };
    walkText(n => { const el = n.parentElement; if (eff(el) === -1) return; checkStr(n.nodeValue.replace(/\s+/g, ' ').trim(), el, 'text'); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(el => {
      if (el.closest(SKIP) || el.closest('svg')) return;
      for (const a of ['aria-label', 'title', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v && v.trim() && !(a === 'aria-label' && el.tagName === 'DIV' && el.getAttribute('role') === 'img')) checkStr(v.trim(), el, a); }
    });
    checkStr(document.title, document.documentElement, 'title');
    out.emoji = emoji.slice(0, 30); out.glyph = glyph.slice(0, 30); out.untr = untr.slice(0, 60); out.cyr = cyr.slice(0, 30);
    // --- nomsiz interaktiv, alt'siz rasm, takroriy id
    const noname = [], nofocus = [];
    document.querySelectorAll(INTER).forEach(el => {
      if (el.closest(SKIP) || el.closest('svg')) return; if (el.closest('[inert]')) return;
      const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return; if (eff(el) === -1) return;
      if (!accName(el)) noname.push({ sel: sel(el), w: Math.round(r.width), h: Math.round(r.height) });
      const tag = el.tagName; if (el.hasAttribute('onclick') && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(tag) && !el.getAttribute('role') && !el.hasAttribute('tabindex')) nofocus.push({ sel: sel(el), text: (el.innerText || '').trim().slice(0, 30) });
    });
    out.noname = noname.slice(0, 30); out.nofocus = nofocus.slice(0, 20);
    out.imgNoAlt = [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt') && !i.closest('.leaflet-container')).slice(0, 10).map(i => sel(i));
    const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; }); out.dupIds = Object.keys(ids).filter(k => ids[k] > 1);
    // --- kichik shrift
    const small = [];
    walkText(n => { const el = n.parentElement; const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 11 && eff(el) > 0.3 && trect(n).length) small.push({ sel: sel(el), fs, t: n.nodeValue.trim().slice(0, 30) }); });
    out.smallFont = small.slice(0, 20);
    out.dom = document.getElementsByTagName('*').length; out.svgCount = document.getElementsByTagName('svg').length;
    out.lang = document.documentElement.lang; out.vp = { w: vw, h: vh };
    out.focusables = document.querySelectorAll(INTER).length;
    return out;
  };

  /* ------------------------- PIKSEL: kontrast + teginish nishoni (tile bo'yicha) ------------------------- */
  A.reset = () => { A.seen = new Set(); A.pending = null; };
  A.hideCSS = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;transition:none!important}input::placeholder,textarea::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important}';
  // 1-bosqich: matn ko'rinib turganda rang va to'rtburchaklarni yig'ish
  A.prep = () => {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, items = [], small = [], stats = { text: 0, covered: 0, grad: 0, inter: 0 };
    const inView = r => r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
    walkText(n => {
      const el = n.parentElement, o = eff(el); if (o === -1 || o < 0.05) return;
      const rs = trect(n).filter(inView); if (!rs.length) return;
      const cs = getComputedStyle(el), fill = parse(cs.webkitTextFillColor), col = parse(cs.color);
      let fg = col; const tf = fill && fill.a === 0;
      if (tf || !col) { stats.grad++; return; }
      const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight) || 400, large = fs >= 24 || (fs >= 18.66 && fw >= 700);
      let a = fg.a * o;
      rs.forEach((r, ri) => {
        const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
        const key = id(n) + '@' + Math.round(r.top + window.scrollY) + ':' + ri; if (A.seen.has(key)) return;
        const t = document.elementFromPoint(cx, cy); if (!t) return; if (!el.contains(t) && !t.contains(el)) { stats.covered++; return; }
        A.seen.add(key); stats.text++;
        items.push({ sel: sel(el), t: n.nodeValue.trim().slice(0, 40), x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(vw, r.right) - Math.max(0, r.left), h: Math.min(vh, r.bottom) - Math.max(0, r.top), fg: [fg.r, fg.g, fg.b], a, fs, fw, large, kind: 'text' });
      });
    });
    // placeholder
    document.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el => {
      if (el.value) return; const o = eff(el); if (o === -1) return; const r = el.getBoundingClientRect(); if (!inView(r) || r.width < 2) return;
      const key = 'ph' + id(el); if (A.seen.has(key)) return; const t = document.elementFromPoint(Math.min(vw - 1, r.left + r.width / 2), Math.min(vh - 1, r.top + r.height / 2)); if (!t || !(el.contains(t) || t.closest('label') === el.closest('label') && t.closest('label'))) return; A.seen.add(key);
      const pc = parse(getComputedStyle(el, '::placeholder').color); if (!pc) return; const fs = parseFloat(getComputedStyle(el).fontSize);
      items.push({ sel: sel(el) + '::placeholder', t: el.getAttribute('placeholder').slice(0, 30), x: Math.max(0, r.left) + 28, y: Math.max(0, r.top) + 4, w: Math.max(4, Math.min(vw, r.right) - Math.max(0, r.left) - 56), h: Math.max(4, r.height - 8), fg: [pc.r, pc.g, pc.b], a: pc.a * o, fs, fw: 400, large: false, kind: 'placeholder' });
    });
    // teginish nishoni
    const tgt = [];
    document.querySelectorAll(INTER).forEach(el => {
      if (el.closest(SKIP) || el.closest('svg') || el.closest('[inert]')) return;
      const par = el.parentElement && el.parentElement.closest('button,a[href],[role=button],[role=tab],[onclick]'); if (par && !/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      if (el.closest('.leaflet-tile-pane,.leaflet-control-attribution')) return;
      const base = (/^(INPUT|TEXTAREA)$/.test(el.tagName) && el.closest('label')) || el, k = 'i' + id(base); if (A.seen.has(k)) return;
      const o = eff(el); if (o === -1 || o < 0.05) return;
      const r = base.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (cx < 0 || cx >= vw || cy < 0 || cy >= vh) return;
      const own = t => t && (base.contains(t) || el.contains(t) || (t.closest && (t.closest(INTER) === el || t.closest(INTER) === base)));
      const t0 = document.elementFromPoint(cx, cy); if (!own(t0)) { stats.covered++; return; }
      A.seen.add(k); stats.inter++;
      const ext = (dx, dy) => { let s = 0; for (let i = 1; i <= 30; i++) { const px = (dx ? (dx < 0 ? r.left - i : r.right + i - 1) : cx), py = (dy ? (dy < 0 ? r.top - i : r.bottom + i - 1) : cy); if (px < 0 || py < 0 || px >= vw || py >= vh) break; if (own(document.elementFromPoint(px, py))) s = i; else break; } return s; };
      const w = r.width, h = r.height; let hw = w, hh = h;
      if (w < 44) hw = w + ext(-1, 0) + ext(1, 0); if (h < 44) hh = h + ext(0, -1) + ext(0, 1);
      tgt.push({ sel: sel(el), name: (accName(el) || '').slice(0, 24), w: Math.round(w), h: Math.round(h), hw: Math.round(hw), hh: Math.round(hh), tag: el.tagName.toLowerCase(), dis: !!el.disabled });
    });
    A.pending = items; return { n: items.length, stats, tgt };
  };
  // 2-bosqich: matn shaffof qilingan skrinshotdan fon piksellarini o'qib kontrastni hisoblash
  A.sample = async (dataUrl) => {
    const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = dataUrl; });
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const sc = im.naturalWidth / document.documentElement.clientWidth, res = [];
    for (const it of A.pending || []) {
      const cols = Math.max(2, Math.min(14, Math.floor(it.w / 5))), rows = it.h > 14 ? 3 : 2, rs = [], bgs = [];
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = Math.round((it.x + 1 + (it.w - 2) * (i + 0.5) / cols) * sc), y = Math.round((it.y + 1 + (it.h - 2) * (j + 0.5) / rows) * sc);
        if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
        const p = g.getImageData(x, y, 1, 1).data, a = it.a; const r = it.fg[0] * a + p[0] * (1 - a), gg = it.fg[1] * a + p[1] * (1 - a), b = it.fg[2] * a + p[2] * (1 - a);
        rs.push(ratio(lum(r, gg, b), lum(p[0], p[1], p[2]))); bgs.push([p[0], p[1], p[2]]);
      }
      if (!rs.length) continue; const sorted = rs.slice().sort((x, y) => x - y), p10 = sorted[Math.floor(sorted.length * 0.1)], min = sorted[0];
      const th = it.large ? 3 : 4.5;
      if (p10 < th) { bgs.sort((x, y) => lum(...x) - lum(...y)); const m = bgs[Math.floor(bgs.length / 2)]; res.push({ sel: it.sel, t: it.t, ratio: +p10.toFixed(2), min: +min.toFixed(2), th, fs: it.fs, fw: it.fw, a: +it.a.toFixed(2), fg: hex(...it.fg), bg: hex(...m), kind: it.kind }); }
    }
    const n = (A.pending || []).length; A.pending = null; return { bad: res, n };
  };
  // kadr vaqti namunasi
  A.frames = on => { if (on) { __A.fr = []; __A.run = true; let l = 0; const f = t => { if (l) __A.fr.push(+(t - l).toFixed(1)); l = t; if (__A.run) requestAnimationFrame(f); }; requestAnimationFrame(f); } else { __A.run = false; return __A.fr; } };
})();
