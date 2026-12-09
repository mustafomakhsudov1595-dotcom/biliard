// Re-captures cart/checkout with a real item in the cart, and a full-page seller form.
const { chromium } = require('playwright');
const OUT = __dirname + '/shots';
const L = 'http://localhost:8787';
const PW = 'Parol12345x';
const HIDE = `.demo,.announce{display:none!important}`;
(async () => {
  const br = await chromium.launch();
  const mk = (dsf) => br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dsf, isMobile: true, hasTouch: true });
  const settle = async (p) => { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } scrollTo(0, 0); }); await p.waitForTimeout(400); };
  const shot = async (p, name, full) => { await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: !!full }); console.log('ok', name); };
  let c = await mk(3);
  await c.request.post(L + '/login', { form: { phone: '+998911000002', password: PW }, headers: { origin: L }, maxRedirects: 0 });
  let p = await c.newPage();
  await p.goto(L + '/product/samsung-galaxy-a55-5g-8-256-gb', { waitUntil: 'networkidle' });
  const btn = await p.$('.buy button:has-text("Savatga")');
  console.log('add button', !!btn);
  if (btn) { await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(1200); }
  await p.goto(L + '/cart', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'cart');
  await p.goto(L + '/checkout', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'checkout');
  await c.close();
  c = await mk(2);
  await c.request.post(L + '/login', { form: { phone: '+998911000003', password: PW }, headers: { origin: L }, maxRedirects: 0 });
  p = await c.newPage();
  await p.goto(L + '/seller/products/create', { waitUntil: 'networkidle' }); await settle(p); await shot(p, 'seller_create_full', true);
  await br.close();
})();
