// AUDIT: skriptli a11y / layout / konsol / tarmoq / unumdorlik tekshiruvi.
//   node test/audit-run.js <kenglik> <uz|ru> [only=<kontekst>]
// Natija: /tmp/audit/run-<w>-<lang>.json, skrinshotlar: /tmp/shots/audit-<label>-<w>-<lang>.png
// Foydalanuvchilar: 3500-3549 (audit-seed.js). Haqiqiy server (plitkalar/yo'llar stub orqali), tashqi tarmoq yo'q.
const { chromium } = require('playwright');
const lib = require('./lib');
const fs = require('fs');
const W = +process.argv[2] || 390, LANG = process.argv[3] || 'uz', ONLY = (process.argv[4] || '').replace('only=', '');
const HM = { 320: 640, 360: 740, 390: 844, 430: 932, 768: 1024 }, H = HM[W] || 844;
const IDX = ({ 320: 0, 360: 1, 390: 2, 430: 3, 768: 4 }[W] || 0) * 2 + (LANG === 'ru' ? 1 : 0), BOOKER = 3520 + IDX;
const IDS = JSON.parse(fs.readFileSync('/tmp/audit-ids.json', 'utf8'));
const ORIGIN = new URL(lib.BASE).origin;
const INPAGE = fs.readFileSync(__dirname + '/audit-inpage.js', 'utf8');
const OUT = '/tmp/audit'; fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync('/tmp/shots', { recursive: true });
const DATA = new Set(), results = [], EVENTS = [];
const U = (id, n) => ({ id, first_name: n, last_name: 'Test', username: 'aud' + id, language_code: LANG });
const strs = (o, set, d = 0) => { if (d > 6 || o == null) return; if (typeof o === 'string') { if (o.length >= 2 && o.length < 600) set.add(o); } else if (Array.isArray(o)) o.forEach(x => strs(x, set, d + 1)); else if (typeof o === 'object') Object.values(o).forEach(x => strs(x, set, d + 1)); };
const tileSvgPhoto = url => { let h = 0; for (const c of url) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = h % 360, b = (a + 40) % 360; return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a} 35% 28%)"/><stop offset="1" stop-color="hsl(${b} 40% 12%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="300" cy="300" r="105" fill="hsl(${a} 25% 62%)"/><path d="M110 800c10-190 90-290 190-290s180 100 190 290z" fill="hsl(${b} 30% 40%)"/></svg>`; };

async function newCtx(browser, user, name) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, geolocation: { latitude: 41.3111, longitude: 69.2797 }, permissions: ['geolocation'], locale: LANG === 'ru' ? 'ru-RU' : 'uz-UZ' });
  const data = lib.initData(user);
  await ctx.addInitScript(({ d, lang }) => {
    window.Telegram = { WebApp: { initData: d, initDataUnsafe: { user: JSON.parse(new URLSearchParams(d).get('user')) }, ready() {}, expand() {}, close() {}, setHeaderColor() {}, setBackgroundColor() {}, setBottomBarColor() {}, disableVerticalSwipes() {}, onEvent() {}, offEvent() {}, openLink(u) { window.__opened = u; }, openTelegramLink(u) { window.__opened = u; }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} }, BackButton: { show() {}, hide() {}, onClick() {}, offClick() {} }, MainButton: { show() {}, hide() {}, setText() {}, onClick() {} }, colorScheme: 'dark', platform: 'ios', version: '8.0', safeAreaInset: { top: 0, bottom: 0 }, contentSafeAreaInset: { top: 0, bottom: 0 } } };
    try { if (!localStorage.getItem('lang')) localStorage.setItem('lang', lang); } catch (e) {}
  }, { d: data, lang: LANG });
  await ctx.addInitScript(INPAGE);
  const page = await ctx.newPage();
  const T = { name, cur: 'init', inflight: 0, lastIdle: Date.now() };
  const ev = (k, o) => EVENTS.push({ k, ctx: name, label: T.cur, w: W, lang: LANG, ...o });
  page.on('pageerror', e => ev('pageerror', { text: String(e.message).slice(0, 300), stack: String(e.stack || '').split('\n').slice(1, 3).join(' | ').slice(0, 200) }));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') ev('console-' + m.type(), { text: m.text().slice(0, 300), url: (m.location() && m.location().url || '').replace(ORIGIN, '').slice(0, 120) }); });
  page.on('request', r => { T.inflight++; const u = r.url(); if (!u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith(ORIGIN)) ev('external', { host: new URL(u).host, url: u.slice(0, 120), type: r.resourceType() }); });
  const done = () => { T.inflight = Math.max(0, T.inflight - 1); if (!T.inflight) T.lastIdle = Date.now(); };
  page.on('requestfinished', done);
  page.on('requestfailed', r => { done(); const u = r.url(); if (u.startsWith(ORIGIN)) ev('reqfail', { url: u.replace(ORIGIN, '').slice(0, 120), err: r.failure() && r.failure().errorText }); });
  page.on('response', async r => {
    const u = new URL(r.url()); if (u.origin !== ORIGIN) return;
    if (r.status() >= 400) ev('http', { status: r.status(), method: r.request().method(), url: (u.pathname + u.search).slice(0, 120) });
    if (u.pathname.startsWith('/api/') && r.ok()) { try { strs(await r.json(), DATA); } catch (e) {} }
    if (u.pathname.startsWith('/tiles/') || u.pathname === '/api/roads') ev('tileinfo', { url: u.pathname.slice(0, 60), status: r.status() });
  });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.route(/telegram\.org|fonts\.g|unpkg|cdn\./, r => r.abort());
  await page.route(/images\.unsplash\.com/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: tileSvgPhoto(r.request().url()) }));
  return { page, ctx, T };
}
async function settle(P, post = 1000) {
  const t0 = Date.now(); await P.page.waitForTimeout(150);
  while (Date.now() - t0 < 5500) { if (P.T.inflight === 0 && Date.now() - P.T.lastIdle > 300) break; await P.page.waitForTimeout(100); }
  await P.page.waitForTimeout(post);
}
async function measure(P) {
  const { page } = P, out = {};
  out.s = await page.evaluate(([d, l]) => __aud.static(d, l), [[...DATA], LANG]);
  const dims = await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, locked: getComputedStyle(document.body).overflow === 'hidden' }));
  const stp = Math.floor(H * 0.8), ys = [0];
  if (!dims.locked) for (let y = stp; y < dims.sh - H + stp && ys.length < 7; y += stp) ys.push(Math.min(y, Math.max(0, dims.sh - H)));
  await page.evaluate(() => __aud.reset());
  const bad = [], tgt = [], stats = { text: 0, covered: 0, grad: 0, inter: 0 }; let lastY = -1;
  for (const y of [...new Set(ys)]) {
    await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(100);
    const sy = await page.evaluate(() => window.scrollY); if (sy === lastY && y > 0) break; lastY = sy;
    const prep = await page.evaluate(() => __aud.prep());
    for (const k of Object.keys(stats)) stats[k] += prep.stats[k]; tgt.push(...prep.tgt);
    await page.evaluate(css => { const s = document.createElement('style'); s.id = '__aud_hide'; s.textContent = css; document.head.appendChild(s); }, await page.evaluate(() => __aud.hideCSS));
    await page.waitForTimeout(50);
    const buf = await page.screenshot({ type: 'png' });
    const res = await page.evaluate(d => __aud.sample(d), 'data:image/png;base64,' + buf.toString('base64'));
    await page.evaluate(() => { const s = document.getElementById('__aud_hide'); if (s) s.remove(); });
    bad.push(...res.bad);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  out.contrast = bad; out.tstats = stats; out.small = tgt.filter(t => t.hw < 44 || t.hh < 44);
  out.nTargets = tgt.length; out.tiles = ys.length;
  return out;
}
async function step(P, label, action, opts = {}) {
  P.T.cur = label;
  const { page } = P; let err = null, lt0 = 0, cls0 = 0;
  try { lt0 = await page.evaluate(() => __A.lt.length); cls0 = await page.evaluate(() => __A.cls.length); } catch (e) {}
  const tt = Date.now();
  try { if (action) await action(page, P); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 200); }
  try { await settle(P, opts.post); } catch (e) { err = err || ('settle: ' + String(e.message).slice(0, 100)); }
  const rec = { label, ctx: P.T.name, w: W, lang: LANG, err };
  try {
    const lt = await page.evaluate(i => __A.lt.slice(i), lt0), cl = await page.evaluate(i => __A.cls.slice(i), cls0);
    rec.lt = { n: lt.length, max: lt.reduce((a, x) => Math.max(a, x.d), 0), sum: lt.reduce((a, x) => a + x.d, 0) };
    rec.cls = +cl.reduce((a, x) => a + x.v, 0).toFixed(4); rec.clsSrc = cl.filter(x => x.v > 0.005).map(x => x.v + ':' + x.src.join('+')).slice(0, 4);
    rec.url = page.url().replace(ORIGIN, '');
    if (opts.shot !== false) await page.screenshot({ path: `/tmp/shots/audit-${label}-${W}-${LANG}.png` });
    if (!opts.noMeasure) rec.m = await measure(P);
  } catch (e) { rec.err = (rec.err || '') + ' | measure: ' + String(e.message).slice(0, 160); }
  results.push(rec);
  process.stdout.write(`[${W}/${LANG}] ${label}${rec.err ? '  !! ' + rec.err : ''}${rec.m ? `  ovf:${rec.m.s.overflow.length} clip:${rec.m.s.clipped.filter(c => c.kind === 'clip').length} small:${rec.m.small.length} contr:${rec.m.contrast.length} untr:${rec.m.s.untr.length} emo:${rec.m.s.emoji.length} noname:${rec.m.s.noname.length} dom:${rec.m.s.dom}` : ''}\n`);
  fs.writeFileSync(`${OUT}/run-${W}-${LANG}.json`, JSON.stringify({ W, LANG, results, events: EVENTS }));
  return rec;
}
const tabClick = (k) => p => p.click(`.tabbar button[data-tab="${k}"]`);
const ev = (f, ...a) => p => p.evaluate(f, ...a);
const esc = p => p.keyboard.press('Escape');

async function ctxClient(browser) {
  const P = await newCtx(browser, U(3502, 'AUD Sardor Mijoz'), 'client'), { page } = P;
  P.T.cur = 'home';
  await page.goto(lib.BASE + '/?tab=home', { waitUntil: 'domcontentloaded' });
  await step(P, 'home', null, { post: 2200 });
  await step(P, 'home-search-empty', async p => { await p.fill('#q', 'zzzqqx'); await p.waitForTimeout(900); });
  await step(P, 'home-search-name', async p => { await p.fill('#q', 'AUD'); await p.waitForTimeout(900); });
  await step(P, 'home-search-clear', async p => { await p.click('#qclr'); await p.waitForTimeout(700); });
  await step(P, 'home-filter-fav', p => p.click('.hm-chips .chip[data-k="fav"]'));
  await step(P, 'home-filter-open', p => p.click('.hm-chips .chip[data-k="open"]'));
  await step(P, 'home-filter-top', p => p.click('.hm-chips .chip[data-k="top"]'));
  await step(P, 'home-filter-cheap', p => p.click('.hm-chips .chip[data-k="cheap"]'));
  await step(P, 'home-filter-near-noloc', ev(() => { S.loc = null; hmPill(); hmFilter('near'); }));
  await step(P, 'home-stuck-bar', async p => { await p.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' })); await p.waitForTimeout(500); }, { noMeasure: true });
  // ---- xarita (tab birinchi marta)
  await step(P, 'map', tabClick('map'), { post: 2500 });
  await step(P, 'map-pan', async p => {
    await p.evaluate(() => __aud.frames(true)); const c0 = await p.evaluate(() => S.mapObj && S.mapObj.getCenter());
    const box = await p.locator('#map').boundingBox(); const cx = box.x + box.width / 2, cy = box.y + box.height * 0.55;
    for (let i = 0; i < 5; i++) { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx - 120 + i * 40, cy - 90, { steps: 12 }); await p.mouse.move(cx - 150, cy + 60, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(250); }
    await p.evaluate(() => { S.mapObj && S.mapObj.setZoom(S.mapObj.getZoom() + 1); }); await p.waitForTimeout(700); await p.evaluate(() => { S.mapObj && S.mapObj.setZoom(S.mapObj.getZoom() - 1); }); await p.waitForTimeout(700);
    const fr = await p.evaluate(() => __aud.frames(false)); const c1 = await p.evaluate(() => S.mapObj && S.mapObj.getCenter());
    const s = fr.slice().sort((a, b) => a - b); P.panInfo = { frames: fr.length, p50: s[Math.floor(s.length * .5)], p95: s[Math.floor(s.length * .95)], max: s[s.length - 1], over50: fr.filter(x => x > 50).length, moved: !!(c0 && c1 && (Math.abs(c0.lat - c1.lat) > 1e-5 || Math.abs(c0.lng - c1.lng) > 1e-5)) };
    EVENTS.push({ k: 'pan', ctx: 'client', label: 'map-pan', w: W, lang: LANG, ...P.panInfo });
  });
  await step(P, 'map-pin-card', async p => { const pins = p.locator('.mp-pin'); const n = await pins.count(); EVENTS.push({ k: 'info', label: 'map-pin-card', w: W, lang: LANG, text: 'pins=' + n }); if (n) await pins.first().click({ force: true, timeout: 3000 }); await p.waitForTimeout(600); });
  await step(P, 'map-list', async p => { await p.click('#lst'); await p.waitForTimeout(600); });
  await step(P, 'map-style-panel', async p => { await p.evaluate(() => { const c = document.querySelector('#mc [data-act="close"],#mc .mp-cd-x'); }); await p.click('#mst', { force: true }); await p.waitForTimeout(500); });
  for (const st of ['dark', 'sat', 'vector', 'voyager']) {
    await step(P, 'map-style-' + st, async p => { if (!(await p.locator('#mpn').isVisible())) await p.click('#mst', { force: true }); await p.click(`.mp-st[data-st="${st}"]`, { force: true }); await p.waitForTimeout(st === 'vector' ? 3000 : 1800); });
  }
  await step(P, 'map-search', async p => { await p.fill('#mq', 'AUD'); await p.waitForTimeout(800); });
  await step(P, 'map-search-none', async p => { await p.fill('#mq', 'zzqq'); await p.waitForTimeout(900); });
  await step(P, 'map-filter-top', async p => { await p.fill('#mq', ''); await p.waitForTimeout(300); await p.click('#mchips .chip[data-f="top"]'); await p.waitForTimeout(900); });
  // ---- reyting
  await step(P, 'top', tabClick('top'), { post: 1600 });
  // ---- bronlar
  await step(P, 'bookings-up', tabClick('bookings'), { post: 1600 });
  await step(P, 'bookings-past', p => p.click('.mb-seg [data-s="past"]'));
  await step(P, 'bookings-up2', p => p.click('.mb-seg [data-s="up"]'), { noMeasure: true });
  await step(P, 'rating-sheet', ev(() => { rate(IDS_DONE); }.toString().replace('IDS_DONE', String(IDS.bookings.find(b => b[0] === 'done' && b[2] === IDS.A)[1])).replace(/^\(\)\s*=>\s*/, '').length ? new Function('return (' + (() => { rate(IDS_DONE); }).toString().replace('IDS_DONE', String(IDS.bookings.find(b => b[0] === 'done' && b[2] === IDS.A)[1])) + ')()')() : null));
  await step(P, 'rating-sheet-picked', async p => { await p.click('.mb-star[data-i="3"]'); await p.waitForTimeout(700); });
  await step(P, 'rating-sheet-closed', async p => { await esc(p); await p.waitForTimeout(500); }, { noMeasure: true });
  const pendId = IDS.bookings.find(b => b[0] === 'pending')[1], confId = IDS.bookings.find(b => b[0] === 'confirmed' && b[2] === IDS.A)[1];
  await step(P, 'cancel-confirm', p => p.evaluate(id => { cancelB(id); }, pendId));
  await step(P, 'cancel-confirm-closed', async p => { await p.click('.mb-cf [data-r="0"]'); await p.waitForTimeout(500); }, { noMeasure: true });
  await step(P, 'reschedule', p => p.evaluate(id => { const k = S._mbRows.find(x => x.id === id); push(() => ReschedP(k)); }, confId), { post: 1500 });
  await step(P, 'reschedule-picked', async p => { await p.locator('#rt .time').first().click(); await p.waitForTimeout(500); });
  await step(P, 'reschedule-back', p => p.evaluate(() => back()), { noMeasure: true });
  // ---- profil
  await step(P, 'profile', tabClick('profile'), { post: 1600 });
  await step(P, 'favorites', p => p.evaluate(() => { push(() => FavP()); }), { post: 1400 });
  await step(P, 'favorites-back', p => p.evaluate(() => back()), { noMeasure: true });
  // ---- detal
  await step(P, 'detail-A', p => p.evaluate(id => { push(() => Detail(id)); }, IDS.A), { post: 1800 });
  await step(P, 'detail-A-bio-more', async p => { const m = p.locator('#dtmore'); if (await m.count()) await m.click(); await p.waitForTimeout(400); });
  await step(P, 'detail-A-svc', async p => { await p.locator('.dt-svc').nth(0).click(); await p.locator('.dt-svc').nth(4).click(); await p.waitForTimeout(700); });
  await step(P, 'detail-A-lightbox', async p => { const g = p.locator('.dt-gal img').first(); await g.scrollIntoViewIfNeeded(); await g.click(); await p.waitForTimeout(600); });
  await step(P, 'detail-A-lightbox-closed', async p => { await p.click('.dt-lb-x'); await p.waitForTimeout(400); }, { noMeasure: true });
  await step(P, 'detail-A-report', async p => { await p.locator('#rp').scrollIntoViewIfNeeded(); await p.click('#rp'); await p.waitForTimeout(700); });
  await step(P, 'detail-A-report-closed', async p => { await esc(p); await p.waitForTimeout(500); }, { noMeasure: true });
  await step(P, 'detail-B-long', p => p.evaluate(id => { S.stack = []; push(() => Detail(id)); }, IDS.B), { post: 1800 });
  await step(P, 'detail-C-nophoto', p => p.evaluate(id => { S.stack = []; push(() => Detail(id)); }, IDS.C), { post: 1500 });
  await step(P, 'detail-D-hidden-404', p => p.evaluate(id => { S.stack = []; push(() => Detail(id)); }, IDS.D), { post: 1300 });
  await step(P, 'detail-demo1', p => p.evaluate(() => { S.stack = []; push(() => Detail(1)); }), { post: 1800 });
  // ---- boshqa
  await step(P, 'fatal-error', p => p.evaluate(() => { S.stack = []; fatal(new Error('Server xatosi 500')); }));
  await step(P, 'fatal-offline', p => p.evaluate(() => { S.stack = []; fatal(new TypeError('Failed to fetch')); }));
  await step(P, 'legal', async p => { await p.goto(lib.BASE + '/legal.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500); });
  await P.ctx.close();
}

async function ctxBooker(browser) {
  const P = await newCtx(browser, U(BOOKER, 'AUD Bronchi ' + BOOKER), 'booker'), { page } = P;
  P.T.cur = 'booker-load';
  await page.goto(lib.BASE + '/?tab=home', { waitUntil: 'domcontentloaded' }); await settle(P, 1500);
  await step(P, 'detail-A-discount', async p => { await p.evaluate(id => { push(() => Detail(id)); }, IDS.A); await p.waitForTimeout(1500); await p.locator('.dt-svc').nth(1).click(); await p.locator('.dt-svc').nth(3).click(); await p.waitForTimeout(800); }, { post: 1200 });
  await step(P, 'booking', async p => { await p.click('#go'); await p.waitForTimeout(1200); }, { post: 1600 });
  await step(P, 'booking-ready', async p => { await p.locator('#times .time').nth(2).click(); await p.fill('#ph', '+998 90 123 45 67'); await p.waitForTimeout(700); });
  await step(P, 'booking-summary-open', async p => { await p.click('#bksumt'); await p.waitForTimeout(600); });
  await step(P, 'booking-phone-error', async p => { await p.fill('#ph', '12'); await p.click('#ok'); await p.waitForTimeout(500); });
  await step(P, 'booking-success', async p => { await p.fill('#ph', '+998 90 123 45 67'); await p.click('#ok'); await p.waitForTimeout(1500); }, { post: 4500 });
  await step(P, 'bookings-after-book', async p => { const b = p.locator('.bs-cta,.bk-ok .btn,.btn').first(); await p.evaluate(() => { S.stack = []; S.tab = 'bookings'; render(); }); await p.waitForTimeout(800); }, { post: 1500 });
  await step(P, 'booking-long-names', async p => { await p.evaluate(id => { S.stack = []; S.tab = 'home'; render(); setTimeout(() => push(() => Detail(id)), 500); }, IDS.B); await p.waitForTimeout(2200); await p.locator('.dt-svc').nth(0).click(); await p.click('#go'); await p.waitForTimeout(1200); }, { post: 1500 });
  await P.ctx.close();
}

async function barberTools(P, prefix) {
  const tools = [['share', 'ShareP()'], ['gallery', 'GalleryP()'], ['off', 'OffP()'], ['manual', 'ManualP()'], ['reviews', 'ReviewsP()'], ['announce', 'AnnounceP()'], ['stats', 'StatsP()'], ['form-edit', 'BarberForm(true)']];
  for (const [k, fn] of tools) {
    await step(P, `${prefix}-${k}`, p => p.evaluate(f => { push(new Function('return ' + f)); }, fn), { post: 1500 });
    if (k === 'gallery') { const has = await P.page.locator('.bb-gal img, .bb-gi img, .bb-gal-i, .bb-g img').count().catch(() => 0); if (has) { await step(P, `${prefix}-gallery-lightbox`, async p => { await p.locator('.bb-gal img, .bb-gi img, .bb-g img').first().click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(500); }); await esc(P.page); await P.page.waitForTimeout(300); } }
    if (k === 'off') await step(P, `${prefix}-off-sel`, async p => { await p.locator('.bb-cd:not(.past):not([disabled])').nth(3).click(); await p.waitForTimeout(500); });
    if (k === 'manual') await step(P, `${prefix}-manual-picked`, async p => { await p.locator('.bb-svc,.bb-sv,[data-sv]').first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(700); });
    if (k === 'announce') await step(P, `${prefix}-announce-tpl`, async p => { await p.locator('.bb-tpl button').first().click(); await p.waitForTimeout(500); });
    if (k === 'form-edit') {
      await step(P, `${prefix}-form-timesheet`, async p => { await p.locator('[data-tm="work_start"]').scrollIntoViewIfNeeded(); await p.click('[data-tm="work_start"]'); await p.waitForTimeout(600); });
      await step(P, `${prefix}-form-timesheet-closed`, async p => { await p.click('.bb-ovl .bb-x'); await p.waitForTimeout(400); }, { noMeasure: true });
      await step(P, `${prefix}-form-addsvc`, async p => { await p.locator('#asv').scrollIntoViewIfNeeded(); await p.click('#asv'); await p.waitForTimeout(600); });
    }
    await P.page.evaluate(() => back()); await P.page.waitForTimeout(700);
  }
}
async function ctxBarber(browser) {
  const P = await newCtx(browser, U(3500, 'AUD Jasur Usta'), 'barber'), { page } = P;
  P.T.cur = 'profile-barber';
  await page.goto(lib.BASE + '/?tab=profile', { waitUntil: 'domcontentloaded' });
  await step(P, 'profile-barber', null, { post: 2200 });
  await step(P, 'barber-dash-new', p => p.click('.pf-seg button:nth-child(3), .pf-seg button:last-of-type'), { post: 1800 });
  await step(P, 'barber-dash-today', p => p.evaluate(() => bbSeg('today')));
  await step(P, 'barber-dash-all', p => p.evaluate(() => bbSeg('all')));
  await step(P, 'barber-dash-new2', p => p.evaluate(() => bbSeg('new')), { noMeasure: true, shot: false });
  await step(P, 'barber-promo-sheet', async p => { await p.evaluate(() => { promoSheet(); }); await p.waitForTimeout(900); });
  await step(P, 'barber-promo-closed', async p => { await p.click('.bb-ovl .bb-x'); await p.waitForTimeout(500); }, { noMeasure: true, shot: false });
  await barberTools(P, 'barber');
  await step(P, 'barber-dash-after', p => p.evaluate(() => { S.stack = []; BarberDash('new'); }), { noMeasure: true, shot: false });
  await P.ctx.close();
}
async function ctxNewbie(browser) {
  const P = await newCtx(browser, U(3503, "AUD Bo'sh Mijoz"), 'newbie'), { page } = P;
  P.T.cur = 'home-newbie';
  await page.goto(lib.BASE + '/?tab=home', { waitUntil: 'domcontentloaded' }); await settle(P, 1500);
  await step(P, 'home-fav-empty', p => p.click('.hm-chips .chip[data-k="fav"]'));
  await step(P, 'bookings-empty-up', tabClick('bookings'), { post: 1500 });
  await step(P, 'bookings-empty-past', p => p.click('.mb-seg [data-s="past"]'));
  await step(P, 'profile-newbie', tabClick('profile'), { post: 1500 });
  await step(P, 'favorites-empty', p => p.evaluate(() => { push(() => FavP()); }), { post: 1300 });
  await step(P, 'barber-form-new', p => p.evaluate(() => { S.stack = []; push(() => BarberForm(false)); }), { post: 1800 });
  await step(P, 'barber-form-new-validate', async p => { await p.locator('#sv').scrollIntoViewIfNeeded(); await p.click('#sv'); await p.waitForTimeout(800); });
  await P.ctx.close();
}
async function ctxEmptyBarber(browser) {
  const P = await newCtx(browser, U(3504, "AUD Bo'sh Usta"), 'emptybarber'), { page } = P;
  P.T.cur = 'barber-dash-empty';
  await page.goto(lib.BASE + '/?tab=profile', { waitUntil: 'domcontentloaded' }); await settle(P, 1500);
  await step(P, 'barber-dash-empty', p => p.click('.pf-seg button:last-of-type'), { post: 1800 });
  for (const [k, fn] of [['gallery', 'GalleryP()'], ['reviews', 'ReviewsP()'], ['stats', 'StatsP()'], ['manual', 'ManualP()']]) {
    await step(P, `barber-empty-${k}`, p => p.evaluate(f => { push(new Function('return ' + f)); }, fn), { post: 1400 });
    await P.page.evaluate(() => back()); await P.page.waitForTimeout(600);
  }
  await P.ctx.close();
  const Q = await newCtx(browser, U(3505, 'AUD Yashirin Usta'), 'hiddenbarber');
  Q.T.cur = 'barber-dash-hidden';
  await Q.page.goto(lib.BASE + '/?tab=profile', { waitUntil: 'domcontentloaded' }); await settle(Q, 1500);
  await step(Q, 'barber-dash-hidden', p => p.click('.pf-seg button:last-of-type'), { post: 1800 });
  await step(Q, 'barber-hidden-gallery', p => p.evaluate(() => { push(() => GalleryP()); }), { post: 1400 });
  await Q.ctx.close();
}
async function ctxSplash(browser) {
  const P = await newCtx(browser, U(3502, 'AUD Sardor Mijoz'), 'splash'), { page } = P;
  await page.route(/\/js\/main\.js/, r => r.abort());
  P.T.cur = 'splash-slow';
  await page.goto(lib.BASE + '/?tab=home', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(8900);
  await step(P, 'splash-slow', null, { post: 300 });
  await P.ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const all = { client: ctxClient, booker: ctxBooker, barber: ctxBarber, newbie: ctxNewbie, emptybarber: ctxEmptyBarber, splash: ctxSplash };
  for (const [k, f] of Object.entries(all)) { if (ONLY && ONLY !== k) continue; try { await f(browser); } catch (e) { console.log('CTX FAIL', k, String(e.message).split('\n')[0]); EVENTS.push({ k: 'ctxfail', ctx: k, text: String(e.message).slice(0, 300), w: W, lang: LANG }); } }
  fs.writeFileSync(`${OUT}/run-${W}-${LANG}.json`, JSON.stringify({ W, LANG, results, events: EVENTS, done: true }));
  await browser.close();
  console.log(`[${W}/${LANG}] DONE steps=${results.length} events=${EVENTS.length}`);
})().catch(e => { console.error(e); process.exit(1); });
