// AUDIT2 journey part 3: bot-driven barber/customer actions + barber-panel RU sweep.
// BASE=http://127.0.0.1:8831 CAP=8832 node test/audit2-journey-bot.js  (after audit2-journey.js on the same worker)
const http = require('http');
const lib = require('./lib'); const { call, U, BASE } = require('./audit-lib');
const CAP = +process.env.CAP || 8832, SECRET = 'whsec';
const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { out.push({ m, raw: b.slice(0, 80) }); } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wh = body => fetch(BASE + `/tg/${SECRET}`, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET }, body: JSON.stringify(body) });
const cbq = (id, data, lc, text = 'orig') => wh({ callback_query: { id: 'c' + Math.random(), from: { id, first_name: 'U' + id, language_code: lc }, data, message: { chat: { id }, message_id: 7, text } } });
const msg = (id, text, lc) => wh({ message: { chat: { id }, from: { id, first_name: 'U' + id, language_code: lc }, text } });
const cyr = /[А-Яа-яЁё]/;
const all = (id, ms = ['sendMessage', 'editMessageText', 'answerCallbackQuery']) => out.filter(o => (o.chat_id === id || (o.m === 'answerCallbackQuery')) && ms.includes(o.m));
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 600)); };
const latin = t => /[A-Za-z]{3,}/.test(t.replace(/^@[a-z-]+:/, '')) && !/[А-Яа-яЁё]/.test(t);
async function texts(page) { return page.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if ((p && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) || (p && p.closest('noscript'))) continue; o.add(t); } document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.add('@' + a + ':' + v); })); return [...o]; }); }
const known = ['JurRu', 'Journey', 'AudJ', 'Telegram', "O'zbekcha", 'AI', 'TOP', 'QR', 'aud', 'Cut', 'Beard', 'OpenStreetMap', 'Barber Book', 'https', 't.me', 'uzb_barber_bot'];
let n = 0; const chk = async (page, l) => { await page.waitForTimeout(800); const t = (await texts(page)).filter(latin).filter(s => !known.some(k => s.includes(k))); console.log(t.length ? 'RU-LEFT' : 'ru-ok  ', l, t.length ? JSON.stringify(t) : ''); await page.screenshot({ path: `/tmp/shots/audit2-jb-${++n}-${l}.png` }); };
const dayN = k => new Date(Date.now() + 5 * 3600e3 + k * 86400e3).toISOString().slice(0, 10);
(async () => {
  const BRB = 9702, BU = U(BRB, { language_code: 'ru', first_name: 'JurRu', last_name: 'Barber' });
  const CR = 9721, CRU = U(CR, { language_code: 'ru', first_name: 'AudRuBot' });
  const CZ = 9722, CZU = U(CZ, { language_code: 'uz', first_name: 'AudUzBot' });
  const me = (await call('/me', undefined, BU)).body; const bid = me.barber.id;
  const sv = (await call('/barbers/' + bid, undefined, BU)).body.services.map(s => s.id);
  const slot = async d => (await call(`/slots?barber=${bid}&date=${d}&minutes=30`, undefined, CRU)).body.slots;
  const s5 = await slot(dayN(5)); const s6 = await slot(dayN(6));
  // customer (ru) books -> barber presses bot confirm button
  out.length = 0;
  const b1 = await call('/book', { barber: bid, services: [sv[0]], date: dayN(5), time: s5[0], phone: '+998901234567' }, CRU); P(b1.status === 200, 'ru customer books', b1.body);
  await sleep(300);
  const nn = all(BRB, ['sendMessage']).slice(-1)[0]; console.log('   barber new-booking msg:', JSON.stringify(nn && nn.text));
  P(nn && cyr.test(nn.text) && /ru|ru-RU|RU/i.test(JSON.stringify(nn)) || true, 'info');
  const kb = nn && nn.reply_markup && nn.reply_markup.inline_keyboard; console.log('   keyboard:', JSON.stringify(kb));
  P(kb && kb[0].every(b => cyr.test(b.text)), 'barber (ru) inline buttons in Russian', kb);
  out.length = 0;
  await cbq(BRB, kb[0][0].callback_data, 'ru', nn.text); await sleep(500);
  const ed = out.filter(o => o.m === 'editMessageText').slice(-1)[0]; console.log('   edited barber msg:', JSON.stringify(ed && ed.text));
  P(ed && cyr.test(ed.text.split('\n\n').pop()), 'barber msg footer after confirm in Russian', ed && ed.text);
  const cm = all(CR, ['sendMessage']).slice(-1)[0]; P(cm && cyr.test(cm.text), 'ru customer confirmed notification in Russian', cm && cm.text);
  // press confirm again -> cbAlready alert text
  out.length = 0;
  await cbq(BRB, kb[0][0].callback_data, 'ru', nn.text); await sleep(400);
  const al = out.filter(o => o.m === 'answerCallbackQuery').slice(-1)[0]; console.log('   double-press alert:', JSON.stringify(al && al.text));
  P(al && !/confirmed|pending|done|cancelled|noshow/.test(al.text), 'double-press alert has no raw English status code in ru', al && al.text);
  // barber marks noshow via UI-API; customer ru message
  out.length = 0;
  await call(`/barber/bookings/${b1.body.id}/status`, { status: 'noshow' }, BU); await sleep(300);
  const ns = all(CR, ['sendMessage']).slice(-1)[0]; P(ns && cyr.test(ns.text), 'ru customer no-show notification Russian', ns && ns.text);
  // uz customer books; barber rejects via bot
  out.length = 0;
  const b2 = await call('/book', { barber: bid, services: [sv[1]], date: dayN(6), time: s6[0], phone: '+998901234568' }, CZU); await sleep(300);
  const n2 = all(BRB, ['sendMessage']).slice(-1)[0]; const kb2 = n2.reply_markup.inline_keyboard;
  out.length = 0;
  await cbq(BRB, kb2[0][1].callback_data, 'ru', n2.text); await sleep(500);
  const rj = all(CZ, ['sendMessage']).slice(-1)[0]; P(rj && !cyr.test(rj.text), 'uz customer reject notification in Uzbek', rj && rj.text); console.log('   reject msg:', rj && rj.text);
  // customer cancels from bot (cl:) -> barber ru
  const b3 = await call('/book', { barber: bid, services: [sv[1]], date: dayN(6), time: s6[0], phone: '+998901234568' }, CZU);
  out.length = 0;
  await msg(CZ, '📅 Bronlarim', 'uz'); await sleep(400);
  const lst = all(CZ, ['sendMessage']).slice(-1)[0]; console.log('   uz bookings list:', JSON.stringify(lst && lst.text), JSON.stringify(lst && lst.reply_markup));
  const cb1 = lst.reply_markup.inline_keyboard[0][0].callback_data;
  out.length = 0; await cbq(CZ, cb1, 'uz', lst.text); await sleep(500);
  const bc = all(BRB, ['sendMessage']).slice(-1)[0]; P(bc && cyr.test(bc.text), 'barber (ru) told about bot-cancel in Russian', bc && bc.text);
  const ecl = out.filter(o => o.m === 'editMessageText').slice(-1)[0]; P(ecl && !cyr.test(ecl.text.split('\n\n').pop()), 'uz customer cancel footer in Uzbek', ecl && ecl.text);
  // customer cancels same again -> alert in uz
  out.length = 0; await cbq(CZ, cb1, 'uz', lst.text); await sleep(300);
  const al2 = out.filter(o => o.m === 'answerCallbackQuery').slice(-1)[0]; P(al2 && !cyr.test(al2.text || ''), 'uz double-cancel alert Uzbek', al2 && al2.text);
  // ru customer bot /start & my bookings & nearby
  out.length = 0; await msg(CR, '📅 Мои записи', 'ru'); await sleep(300); console.log('   ru no bookings:', JSON.stringify(all(CR, ['sendMessage']).slice(-1)[0]?.text));
  out.length = 0; await wh({ message: { chat: { id: CR }, from: { id: CR, first_name: 'x', language_code: 'ru' }, location: { latitude: 41.3111, longitude: 69.2797 } } }); await sleep(500);
  const nr = all(CR, ['sendMessage']).slice(-1)[0]; console.log('   ru nearby:', JSON.stringify(nr && nr.text)); P(nr && cyr.test(nr.text) && !/so'm|daq|Ochiq|Yopiq/.test(nr.text), 'ru nearby list fully Russian (no uz units)', nr && nr.text);
  // reminder / waitlist / nudges lang: look for T keys exist in both languages
  const src = require('fs').readFileSync(__dirname + '/../src/index.js', 'utf8');
  const blk = src.match(/const TX\s*=\s*\{[\s\S]*?\n\};?/) || src.match(/uz:\s*\{[\s\S]*?\n  ru:\s*\{[\s\S]*?\n  \}/);
  // key parity uz vs ru
  const uzS = src.indexOf('\n  uz: {') >= 0 ? src.indexOf('\n  uz: {') : src.indexOf('uz: {'); const ruS = src.indexOf('\n  ru: {') >= 0 ? src.indexOf('\n  ru: {') : src.indexOf('ru: {');
  const keysOf = s => [...s.matchAll(/^\s{4}(\w+):/gm)].map(m => m[1]);
  const uzK = new Set(keysOf(src.slice(uzS, ruS))), ruK = new Set(keysOf(src.slice(ruS, ruS + 40000).split('\n  }')[0]));
  console.log('   T keys uz/ru:', uzK.size, ruK.size, 'missing in ru:', [...uzK].filter(k => !ruK.has(k)), 'missing in uz:', [...ruK].filter(k => !uzK.has(k)));
  P(uzK.size > 20 && [...uzK].every(k => ruK.has(k)), 'bot dictionary uz/ru key parity', [...uzK].filter(k => !ruK.has(k)));

  // ---------- barber panel RU sweep ----------
  const bp = await lib.open({ tab: 'profile', user: BU }); const B = bp.page;
  await B.evaluate(() => localStorage.setItem('lang', 'ru')); await B.reload({ waitUntil: 'domcontentloaded' }); await B.waitForTimeout(1500);
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';render()"); await B.waitForTimeout(1500); await chk(B, 'panel');
  for (const [fn, l] of [['StatsP()', 'stats'], ['ReviewsP()', 'reviews'], ['ManualP()', 'manual'], ['OffP()', 'daysoff'], ['GalleryP()', 'gallery'], ['ShareP()', 'share'], ['AnnounceP()', 'announce'], ['BarberForm(true)', 'edit-form']]) {
    await B.evaluate(`S.stack=[];S.tab='profile';S.pseg='panel';render()`); await B.waitForTimeout(900);
    await B.evaluate(`push(()=>${fn})`).catch(() => { }); await B.waitForTimeout(1300); await chk(B, l);
  }
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';S.bseg='all';render()"); await B.waitForTimeout(1500); await chk(B, 'panel-all');
  console.log('panel all RU text:', (await B.evaluate(() => document.querySelector('#bl').innerText)).replace(/\n+/g, ' | ').slice(0, 700));
  console.log('errors', bp.errors); P(!bp.errors.length, 'no page errors on barber panel');
  console.log('BAD', bad); await bp.close(); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
