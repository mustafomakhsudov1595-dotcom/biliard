// audit2: art-director QA — har ekran x kenglik x til. node test/audit2-shots.js [widths] [langs] [only]
const { open, api } = require('./lib');
const { bid } = require('/tmp/audit2-ids.json');
const W = (process.argv[2] || '320,360,390,430').split(',').map(Number), L = (process.argv[3] || 'uz,ru').split(','), ONLY = process.argv[4];
const CUST = { id: 3601, first_name: 'Muhammadamin', last_name: 'Abdurahmonov', language_code: 'uz' }, BARB = { id: 3602, first_name: 'Sardorbek', last_name: 'Qodirov', language_code: 'uz' }, NEW = { id: 3699, first_name: 'Yangi', language_code: 'uz' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}]/u;
const report = [];
async function metrics(page, name, w, lang) {
  const m = await page.evaluate(() => {
    const vw = innerWidth, out = { over: [], ell: [], small: [], emoji: [], latin: [], wrapBtn: [], clipped: [] };
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 };
    const id = e => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + '"' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28) + '"';
    out.sw = document.documentElement.scrollWidth; out.cw = document.documentElement.clientWidth;
    document.querySelectorAll('body *').forEach(e => {
      if (!vis(e) || e.closest('.bg,.leaflet-container,svg,.splash,#splash,.chips,.dates,.bk-dates,.hm-chips')) { }
      if (!vis(e)) return;
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      if (r.right > vw + 1 && !e.closest('.bg,.leaflet-container,.chips,.dates,.bk-dates,[class*=aura],[class*=shine],[class*=stripe],[class*=spin],.cf,.toast') && s.position !== 'fixed') out.over.push(id(e) + '|r' + Math.round(r.right));
      if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) out.ell.push(id(e) + '|' + e.scrollWidth + '>' + e.clientWidth);
      if (/(-webkit-)?box/.test(s.display) && s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2) out.ell.push('clamp:' + id(e));
      if (e.matches('button,a,[role=button],input,select,textarea,.chip,[onclick]') && !e.closest('.leaflet-container,.leaflet-control-container')) { if (r.height < 43.5 || r.width < 43.5) { const own = e.matches('input[type=hidden]'); if (!own && r.bottom > 0 && r.top < innerHeight * 3) out.small.push(id(e) + '|' + Math.round(r.width) + 'x' + Math.round(r.height)) } }
      if (e.matches('button,.btn,a.btn') && (e.textContent.trim().length > 0)) { const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2; if (r.height > lh * 2.4 + (parseFloat(s.paddingTop) + parseFloat(s.paddingBottom)) && !e.closest('.tabbar')) out.wrapBtn.push(id(e) + '|h' + Math.round(r.height)) }
    });
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while (n = tw.nextNode()) { const t = n.nodeValue.trim(); if (!t || !n.parentElement || n.parentElement.closest('script,style,.leaflet-container,.leaflet-control-attribution')) continue; if (!vis(n.parentElement)) continue;
      if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}]/u.test(t)) out.emoji.push(t.slice(0, 30));
      if (document.documentElement.lang === 'ru' && /[A-Za-z]{3,}/.test(t)) out.latin.push(t.slice(0, 50)) }
    document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (!vis(e) && !e.matches('input')) return; ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v && document.documentElement.lang === 'ru' && /[A-Za-z]{3,}/.test(v)) out.latin.push(a + ':' + v.slice(0, 40)); if (v && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(v)) out.emoji.push(a + ':' + v) }) });
    return out;
  });
  const bad = []; if (m.sw > m.cw) bad.push('HSCROLL ' + m.sw + '>' + m.cw);
  for (const k of ['over', 'ell', 'small', 'emoji', 'latin', 'wrapBtn']) if (m[k].length) bad.push(k + ': ' + [...new Set(m[k])].slice(0, 8).join(' ; '));
  if (bad.length) { report.push(`[${w} ${lang}] ${name}: ` + bad.join(' || ')); }
}
async function run(w, lang) {
  const tag = `${w}-${lang}`;
  const mk = async (user, tab = 'home', extra) => { const o = await open({ tab, user, viewport: { width: w, height: Math.round(w * 2.16) < 640 ? 640 : Math.min(932, Math.round(w * 2.16)) }, ...extra }); await o.page.evaluate(l => localStorage.setItem('lang', l), lang); await o.page.reload({ waitUntil: 'domcontentloaded' }); await sleep(1100); return o; };
  const C = await mk(CUST);
  const p = C.page;
  const snap = async (name, wait = 500, full = false) => { await sleep(wait); await metrics(p, name, w, lang); await p.screenshot({ path: `/tmp/shots/audit2-${name}-${tag}.png`, fullPage: full }) };
  const want = n => !ONLY || ONLY.split(',').includes(n);
  const nav = async f => { await p.evaluate(f); };
  const doc = (n, f) => async () => { if (!want(n)) return; try { await f() } catch (e) { report.push(`[${w} ${lang}] ${n}: SCRIPT ERROR ${e.message.split('\n')[0]}`) } };
  const steps = [
    doc('home', async () => { await nav(() => { S.stack = []; S.tab = 'home'; render() }); await p.waitForSelector('.hm-card', { timeout: 8000 }); await snap('home', 1200); await p.evaluate(() => scrollTo(0, 99999)); await p.evaluate(() => document.querySelector('.page,#app')?.scrollTo?.(0, 99999)); await snap('home-bottom', 400) }),
    doc('home-search0', async () => { await nav(() => { S.stack = []; S.tab = 'home'; render() }); await p.waitForSelector('#q'); await p.fill('#q', 'zzzxxqq'); await snap('home-empty', 1200) }),
    doc('home-filters', async () => { await nav(() => { S.stack = []; S.tab = 'home'; render() }); await p.waitForSelector('.hm-card'); const chips = await p.$$('.hm-chips button, .chips button, .chip'); for (let i = 0; i < Math.min(chips.length, 6); i++) { await chips[i].click().catch(() => { }); await sleep(500); if (i === chips.length - 1 || i == 2) await snap('home-filter' + i, 300) } }),
    doc('map', async () => { await nav(() => { S.stack = []; go('map') }); await sleep(2200); await snap('map', 800); const pin = await p.$('.leaflet-marker-icon'); if (pin) { await pin.click({ force: true }).catch(() => { }); await snap('map-card', 800) } }),
    doc('top', async () => { await nav(() => { S.stack = []; go('top') }); await sleep(1200); await snap('top', 600, true) }),
    doc('bookings', async () => { await nav(() => { S.stack = []; S.tab = 'bookings'; render() }); await p.waitForSelector('.mb-tw,.mb-empty,.hm-state', { timeout: 8000 }).catch(() => { }); await snap('bookings', 1000, true); const segs = await p.$$('#seg button, .seg button'); for (let i = 1; i < segs.length; i++) { await segs[i].click(); await snap('bookings-seg' + i, 700) } }),
    doc('profile', async () => { await nav(() => { S.stack = []; S.tab = 'profile'; render() }); await sleep(1200); await snap('profile', 600, true); }),
    doc('fav', async () => { await nav(() => { S.stack = []; S.tab = 'profile'; render(); push(() => FavP()) }); await sleep(1200); await snap('fav', 600) }),
    doc('detail', async () => { await nav(id => { S.stack = []; S.tab = 'home'; render(); push(() => Detail(id)) }, bid).catch(() => { }); await p.evaluate(id => { S.stack = []; S.tab = 'home'; render(); push(() => Detail(id)) }, bid); await p.waitForSelector('.dt-svc', { timeout: 8000 }); await snap('detail', 1200, true); await p.click('.dt-svc >> nth=0'); await p.click('.dt-svc >> nth=2'); await snap('detail-sel', 500) }),
    doc('booking', async () => { await p.click('#go'); await p.waitForSelector('.bk-time', { timeout: 8000 }); await snap('booking', 1200, true); await p.click('.bk-time >> nth=1'); await p.fill('#nt', 'Iltimos kechikmang, juda uzun izoh matni shu yerda yoziladi'); await snap('booking-filled', 500); await p.fill('#ph', '12'); await p.click('#ok').catch(() => { }); await snap('booking-err', 600) }),
    doc('ticket', async () => { await p.evaluate(b => bkSuccess({ id: 1, name: "Abdulazizxon Ro'ziboyev-Karimov", shop: 'Premium Gentlemen Barbershop & Grooming Lounge', phone: '+998901112233', lat: 41.3, lng: 69.2, address: "Toshkent sh., Mirzo Ulug'bek tumani, Amir Temur ko'chasi 108-uy" }, [{ name: 'Soch + soqol kombo premium paket', price: 160000, minutes: 75 }], { id: 0, date: '2026-12-04', time: '10:00', mins: 75, fin: 128000, sum: 160000, disc: 20 })); await snap('ticket', 1800, true) }),
    doc('resched', async () => { await p.evaluate(() => { S.stack = []; S.tab = 'bookings'; render() }); await sleep(1000); const k = await p.evaluate(async () => (await api('/my/bookings')).find(x => x.status === 'pending' || x.status === 'confirmed')); if (k) { await p.evaluate(k => push(() => ReschedP(k)), k); await sleep(1200); await snap('resched', 500, true) } }),
    doc('cancel', async () => { await p.evaluate(() => { S.stack = []; S.tab = 'bookings'; render() }); await sleep(1100); const k = await p.evaluate(async () => (await api('/my/bookings')).find(x => x.status === 'pending' || x.status === 'confirmed')); if (k) { await p.evaluate(id => { setTimeout(() => cancelB(id), 0) }, k.id); await snap('cancel-sheet', 700); await p.evaluate(() => { document.querySelectorAll('.mb-ovl,.mb-sheet').forEach(e => e.remove()); document.body.style.overflow = '' }); await p.evaluate(id => { setTimeout(() => rate(id), 0) }, k.id); await snap('rate-sheet', 700) } }),
    doc('legal', async () => { /* legal.html */ const q = await p.context().newPage(); await q.setViewportSize({ width: w, height: 700 }); await q.goto(require('./lib').BASE + '/legal.html'); await sleep(500); await q.screenshot({ path: `/tmp/shots/audit2-legal-${tag}.png`, fullPage: true }); await q.close() }),
  ];
  for (const s of steps) await s();
  const err1 = C.errors.slice(); if (err1.length) report.push(`[${tag}] customer errors: ` + err1.join(' | '));
  await C.close();
  // empty customer
  if (want('empty')) { const E = await mk(NEW); const pe = E.page;
    for (const [n, fn] of [['e-home', () => { S.tab = 'home'; render() }], ['e-bookings', () => { S.tab = 'bookings'; render() }], ['e-top', () => { S.tab = 'top'; render() }], ['e-profile', () => { S.tab = 'profile'; render() }], ['e-fav', () => { S.tab = 'profile'; render(); push(() => FavP()) }]]) { try { await pe.evaluate(fn); await sleep(1200); await metrics(pe, n, w, lang); await pe.screenshot({ path: `/tmp/shots/audit2-${n}-${tag}.png` }) } catch (e) { report.push(`[${tag}] ${n} ERR ${e.message.slice(0, 80)}`) } }
    await E.close(); }
  // states: loading + offline error
  if (want('states')) { const S1 = await mk(CUST); const ps = S1.page;
    await ps.route('**/api/barbers*', async r => { await sleep(4000); r.continue() }); await ps.evaluate(() => { S.stack = []; S.tab = 'home'; render() }); await sleep(900); await metrics(ps, 'home-loading', w, lang); await ps.screenshot({ path: `/tmp/shots/audit2-home-loading-${tag}.png` });
    await ps.unroute('**/api/barbers*'); await ps.route('**/api/barbers*', r => r.abort()); await ps.evaluate(() => { S.stack = []; S.tab = 'home'; render() }); await sleep(1800); await metrics(ps, 'home-error', w, lang); await ps.screenshot({ path: `/tmp/shots/audit2-home-error-${tag}.png` });
    await ps.unroute('**/api/barbers*'); await ps.route('**/api/my/bookings*', r => r.abort()); await ps.evaluate(() => { S.stack = []; S.tab = 'bookings'; render() }); await sleep(1800); await metrics(ps, 'bk-error', w, lang); await ps.screenshot({ path: `/tmp/shots/audit2-bk-error-${tag}.png` });
    await S1.close(); }
  // barber
  if (want('barber')) { const B = await mk(BARB, 'profile'); const pb = B.page; const bs = async (n, wait = 700, full = false) => { await sleep(wait); await metrics(pb, n, w, lang); await pb.screenshot({ path: `/tmp/shots/audit2-${n}-${tag}.png`, fullPage: full }) };
    const t = async (n, f) => { try { await f() } catch (e) { report.push(`[${tag}] ${n} ERR ${e.message.split('\n')[0]}`) } };
    await t('b-profile', async () => { await pb.evaluate(async () => { S.me = await api('/me'); S.stack = []; S.tab = 'profile'; render() }); await bs('b-profile', 1200, true) });
    for (const seg of ['new', 'all', 'today']) await t('b-dash-' + seg, async () => { await pb.evaluate(async s => { S.me = await api('/me'); S.tab = 'profile'; S.stack = []; S.pseg = 'panel'; BarberDash(s) }, seg); await bs('b-dash-' + seg, 1500, true) });
    await t('b-promo', async () => { await pb.evaluate(() => promoSheet()); await bs('b-promo', 1200); await pb.evaluate(() => { document.querySelectorAll('.bb-ovl').forEach(e => e.remove()); document.body.style.overflow = '' }) });
    for (const f of ['ShareP', 'GalleryP', 'OffP', 'ManualP', 'StatsP', 'ReviewsP', 'AnnounceP']) await t('b-' + f, async () => { await pb.evaluate(f => { S.stack = []; push(() => window[f]()) }, f); await bs('b-' + f, 1500, true) });
    await t('b-form', async () => { await pb.evaluate(() => { S.stack = []; push(() => BarberForm(true)) }); await bs('b-form', 1500, true); await pb.click('[data-tm="work_start"]'); await bs('b-time', 700) });
    await t('b-form-new', async () => { const N = await mk(NEW, 'profile'); await N.page.evaluate(() => { S.stack = []; push(() => BarberForm(false)) }); await sleep(1500); await metrics(N.page, 'b-form-new', w, lang); await N.page.screenshot({ path: `/tmp/shots/audit2-b-form-new-${tag}.png`, fullPage: true }); await N.close() });
    const e = B.errors; if (e.length) report.push(`[${tag}] barber errors: ` + e.join(' | '));
    await B.close(); }
}
(async () => { for (const l of L) for (const w of W) { try { await run(w, l) } catch (e) { report.push(`[${w} ${l}] FATAL ${e.message}`) } } require('fs').writeFileSync('/tmp/audit2-report.txt', report.join('\n')); console.log(report.join('\n')); })();
