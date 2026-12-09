// Captures real UI screens for the ad video (390x844 phone viewport, 3x pixel density).
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = __dirname + '/shots';
fs.mkdirSync(OUT, { recursive: true });
const LIVE = 'https://impro-market.uchrashuvlar-mini-app.workers.dev';
const LOCAL = 'http://localhost:8787';
const PW = 'Parol12345x';
const HIDE = `.demo,.announce{display:none!important}`;
(async () => {
  const br = await chromium.launch();
  const mk = async (dsf = 3) => br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true });
  const shot = async (p, name, full = false) => { await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); console.log('ok', name); };
  const settle = async (p) => { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } scrollTo(0, 0); }); await p.waitForTimeout(400); };

  // ---------- LIVE (public pages) ----------
  let c = await mk(3); let p = await c.newPage();
  await p.goto(LIVE + '/', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'home');
  await c.close(); c = await mk(2); p = await c.newPage();
  await p.goto(LIVE + '/', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'home_full', true);
  await c.close(); c = await mk(3); p = await c.newPage();
  await p.goto(LIVE + '/catalog', { waitUntil: 'networkidle' }); await p.click('.search input'); await p.keyboard.type('sam', { delay: 60 }); await p.waitForTimeout(900); await shot(p, 'search');
  await p.goto(LIVE + '/catalog/smartfonlar', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'catalog');
  await p.click('details.fp summary'); await p.waitForTimeout(500); await shot(p, 'filter');
  await p.goto(LIVE + '/product/samsung-galaxy-a55-5g-8-256-gb', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'product');
  await c.close(); c = await mk(2); p = await c.newPage();
  await p.goto(LIVE + '/product/samsung-galaxy-a55-5g-8-256-gb', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'product_full', true);
  await c.close();

  // ---------- LOCAL (authenticated pages) ----------
  const login = async (c, phone) => c.request.post(LOCAL + '/login', { form: { phone, password: PW }, headers: { origin: LOCAL }, maxRedirects: 0 });
  c = await mk(3); await login(c, '+998911000002'); p = await c.newPage();
  await p.goto(LOCAL + '/product/samsung-galaxy-a55-5g-8-256-gb', { waitUntil: 'networkidle' });
  await p.evaluate(() => fetch('/cart/add', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'product_id=1&qty=1&ajax=1' }));
  await p.goto(LOCAL + '/cart', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'cart');
  await p.goto(LOCAL + '/checkout', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'checkout');
  const tr = await (await p.goto(LOCAL + '/orders', { waitUntil: 'networkidle' })).text(); const m = tr.match(/\/(track|order)\/[A-Za-z0-9-]+/);
  console.log('order link', m && m[0]);
  if (m) { await p.goto(LOCAL + m[0], { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'track'); }
  await p.goto(LOCAL + '/account', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'account');
  await p.goto(LOCAL + '/assistant', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'assistant');
  await c.close();
  c = await mk(3); await login(c, '+998911000003'); p = await c.newPage();
  for (const [u, n] of [['/seller/dashboard', 'seller_dash'], ['/seller/products', 'seller_products'], ['/seller/products/create', 'seller_create'], ['/seller/orders', 'seller_orders'], ['/seller/analytics', 'seller_analytics'], ['/seller/finance', 'seller_finance']]) {
    await p.goto(LOCAL + u, { waitUntil: 'networkidle' }); await settle(p); await shot(p, n);
  }
  await br.close();
})();
