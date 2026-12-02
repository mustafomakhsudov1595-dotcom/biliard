// Umumiy test vositasi: imzolangan initData + Telegram stub + sintetik xarita plitkalari.
// Ishlatish: const {open}=require('./lib'); const {page,close}=await open({tab:'home',user:1});
const crypto = require('crypto');
const { chromium } = require('playwright');
const TOKEN = '123:TEST', BASE = process.env.BASE || 'http://127.0.0.1:8787';

function initData(user = { id: 1001, first_name: 'Test', last_name: 'Mijoz', username: 'test_mijoz', language_code: 'uz' }) {
  const p = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'AAH', user: JSON.stringify(user) });
  const check = [...p.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  p.set('hash', crypto.createHmac('sha256', secret).update(check).digest('hex'));
  return p.toString();
}

// Sintetik "ko'cha xaritasi" plitkasi (sandboxda haqiqiy plitkalar bloklangan): yo'llar, bloklar, suv — UI ni tekshirish uchun.
function tileSvg(z, x, y, style) {
  const h = (a, b, c) => { let v = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); v = (v ^ (v >>> 13)) * 1274126177; return ((v ^ (v >>> 16)) >>> 0) / 4294967295; };
  const sat = style === 'sat', dark = style === 'dark';
  const bg = sat ? '#3b4a32' : dark ? '#1c1c22' : '#f2efe9', road = sat ? '#7a7566' : dark ? '#3a3a44' : '#ffffff', main = sat ? '#a89f84' : dark ? '#55555f' : '#fbd98a', blk = sat ? '#4a5a3e' : dark ? '#23232a' : '#e8e2d6', park = sat ? '#2f4a2a' : dark ? '#1f2a22' : '#cfe8c3', water = sat ? '#1d3a52' : dark ? '#10202e' : '#a8d4f0';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${bg}"/>`;
  for (let i = 0; i < 6; i++) { const r = h(x, y, i + 1); s += `<rect x="${(i % 3) * 86 + 4}" y="${Math.floor(i / 3) * 128 + 6}" width="${70 + r * 10}" height="${108}" rx="4" fill="${r > .8 ? park : blk}"/>`; }
  if (h(x, y, 9) > .82) s += `<rect x="0" y="170" width="256" height="86" fill="${water}"/>`;
  const rx = 40 + h(x, y, 11) * 160, ry = 40 + h(x, y, 12) * 160;
  s += `<path d="M0 ${ry}H256M${rx} 0V256" stroke="${main}" stroke-width="14"/><path d="M0 ${(ry + 90) % 256}H256M${(rx + 100) % 256} 0V256" stroke="${road}" stroke-width="7"/><path d="M0 ${(ry + 40) % 256}L256 ${(ry + 150) % 256}" stroke="${road}" stroke-width="4"/>`;
  return s + '</svg>';
}

async function open({ tab, path = '/', user, viewport = { width: 390, height: 844 }, tiles = true, geo = { latitude: 41.3111, longitude: 69.2797 }, scale = 2, extraQuery = '' } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, isMobile: true, hasTouch: true, geolocation: geo, permissions: ['geolocation'], locale: 'uz-UZ' });
  const data = initData(user);
  await ctx.addInitScript(d => {
    // Telegram WebApp stub (haqiqiy telegram-web-app.js sandboxda yuklanmaydi)
    window.Telegram = { WebApp: { initData: d, initDataUnsafe: { user: JSON.parse(new URLSearchParams(d).get('user')) }, ready() {}, expand() {}, close() {}, setHeaderColor() {}, setBackgroundColor() {}, setBottomBarColor() {}, disableVerticalSwipes() {}, openLink(u) { window.__opened = u; }, openTelegramLink(u) { window.__opened = u; }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} }, BackButton: { show() {}, hide() {}, onClick() {}, offClick() {} }, MainButton: { show() {}, hide() {}, setText() {}, onClick() {} }, colorScheme: 'dark', platform: 'ios', version: '8.0', safeAreaInset: { top: 0, bottom: 0 } } };
  }, data);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/telegram\.org|fonts\.g|unpkg|cdn\./, r => r.abort());
  await page.route(/images\.unsplash\.com/, r => { let h = 0; for (const c of r.request().url()) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = h % 360, b = (a + 40) % 360;
    r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a} 35% 28%)"/><stop offset="1" stop-color="hsl(${b} 40% 12%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="300" cy="300" r="105" fill="hsl(${a} 25% 62%)"/><path d="M110 800c10-190 90-290 190-290s180 100 190 290z" fill="hsl(${b} 30% 40%)"/><path d="M215 255c10-80 160-80 170 0-30-30-140-30-170 0z" fill="hsl(${a} 20% 14%)"/></svg>` }); });
  if (tiles) await page.route('**/tiles/**', r => { const m = r.request().url().match(/tiles\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); r.fulfill({ status: 200, contentType: 'image/svg+xml', body: tileSvg(+m[2], +m[3], +m[4], m[1]) }); });
  await page.goto(BASE + path + (tab ? (path.includes('?') ? '&' : '?') + 'tab=' + tab : '') + extraQuery, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  return { page, ctx, errors, close: () => browser.close() };
}
// API yordamchisi: test ma'lumoti yaratish uchun (imzolangan initData bilan)
async function api(path, body, user) {
  const o = { headers: { 'X-Init-Data': initData(user) } };
  if (body !== undefined) { o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  const r = await fetch(BASE + '/api' + path, o); return { status: r.status, body: await r.json().catch(() => null) };
}
module.exports = { open, initData, api, BASE, TOKEN };
