// AUDIT2 (adversarial API QA). Run: BASE=http://127.0.0.1:8795 CAP=8796 node test/audit2-api.js
// Needs a worker started with --var TG_API:http://127.0.0.1:8796 --var WEBHOOK_SECRET:whsec --var BOT_TOKEN:123:TEST (separate instance, own persist dir).
const http = require('http');
const { sign, U, raw, call, BASE } = require('./audit-lib');
const CAP = +process.env.CAP || 8796;
const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { out.push({ m, raw: b.slice(0, 80) }); } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const to = id => out.filter(o => o.chat_id === id && o.m === 'sendMessage');
let bad = 0; const P = (c, name, info) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', name, c ? '' : (info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 300))); };
const info = (name, v) => console.log('info', name, typeof v === 'string' ? v : JSON.stringify(v).slice(0, 300));
const XSS = `<img src=x onerror=alert(1)>"'&<b>x</b>`;
const day = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const mk = (id, lc = 'uz', extra = {}) => U(id, { language_code: lc, ...extra });

(async () => {
  const BR = mk(9201, 'ru', { first_name: XSS }), C1 = mk(9202, 'uz', { first_name: XSS, last_name: '<script>' }), C2 = mk(9203, 'ru'), C3 = mk(9204, 'uz');
  // ---- barber w/ XSS fields
  let r = await call('/barber/save', { name: XSS, shop: XSS, phone: '+998901112233', bio: XSS, address: XSS, lat: 41.31, lng: 69.28, services: [{ name: XSS, price: 50000, minutes: 30 }, { name: 'Soqol', price: 30000, minutes: 90 }], discount: 10 }, BR);
  P(r.status === 200, 'barber save with XSS fields', r); const bid = r.body.id;
  let bd = (await call('/barbers/' + bid, undefined, C1)).body; const svc = bd.services.map(s => s.id);
  const S = bd.services.find(x => x.minutes === 30).id, L = bd.services.find(x => x.minutes === 90).id; info('services', { S, L });
  let dn = 2; const wdOk = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).getUTCDay() !== 0; while (!wdOk(dn)) dn++; const date = day(dn); let slots = (await call(`/slots?barber=${bid}&date=${date}&services=${S}`, undefined, C1)).body.slots;
  P(slots.length > 4, 'slots', slots.length);

  // ---- body-shape fuzz on /book (500s)
  for (const [label, body] of [['null', 'null'], ['array', '[]'], ['string', '"x"'], ['number', '5'], ['bad json', '{x']]) {
    r = await raw('/api/book', { user: C1, body });
    P(r.status < 500, `/book body ${label} -> ${r.status}`, r.text);
  }
  for (const [label, s] of [['string', '1'], ['number', 5], ['object', { a: 1 }], ['null', null], ['neg', [-1]], ['nested', [[S]]], ['strids', [String(S)]]]) {
    r = await call('/book', { barber: bid, services: s, phone: '+998901234567', date, time: slots[0] }, C3);
    P(r.status < 500, `/book services ${label} -> ${r.status}`, r.body);
    if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, C3);
  }
  // services as a string "<id>" substring match (includes on string)
  // ---- date validation
  for (const d of ['2030-02-31', '2030-13-45', '0000-00-00', '9999-12-31', '2020-01-01', '2026-12-03']) {
    r = await call('/book', { barber: bid, services: [S], phone: '+998901234567', date: d, time: '10:00' }, C3);
    P(r.status === 409 || r.status === 400, `/book date ${d} -> ${r.status}`, r.body);
    if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, C3);
  }
  // far future allowed?
  r = await call('/book', { barber: bid, services: [S], phone: '+998901234567', date: day(3000), time: '10:00' }, C3);
  info('book 3000 days ahead ->', r.status); if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, C3);
  r = await call('/slots?barber=' + bid + '&date=' + day(3650 * 5) + '&services=' + S, undefined, C3); info('slots +50y', r.body && r.body.slots && r.body.slots.length);
  // time format abuse
  for (const t of ['25:99', '10:7', '9:00', '10:00:00', '10:15', '1e1:00']) {
    r = await call('/book', { barber: bid, services: [S], phone: '+998901234567', date, time: t }, C3);
    P(r.status === 409 || r.status === 400, `/book time ${t} -> ${r.status}`, r.body);
    if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, C3);
  }
  // phone validation
  for (const p of ['+998 90 123-45-67', '12345678', '++998901234567', '+9989012345678901234', '1'.repeat(17), '(((((((((', '+7 (999) 123 45 67']) {
    r = await call('/book', { barber: bid, services: [S], phone: p, date, time: slots[7] || slots[0] }, C3);
    info(`phone "${p}" ->`, r.status); if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, C3);
  }

  // ---- double submit / race
  const runs = async (n, u, t) => Promise.all(Array.from({ length: n }, () => call('/book', { barber: bid, services: [S], phone: '+998901234567', date, time: t, note: XSS }, u)));
  let rs = await runs(8, C1, slots[1]); let okc = rs.filter(x => x.status === 200).length;
  P(okc === 1, `double-submit same user same slot: ${rs.map(x => x.status)}`, okc);
  rs = await Promise.all([C2, C3, mk(9205), mk(9206), mk(9207)].map(u => call('/book', { barber: bid, services: [S], phone: '+998901234567', date, time: slots[2] }, u)));
  okc = rs.filter(x => x.status === 200).length; P(okc === 1, `race 5 users same slot: ${rs.map(x => x.status)}`, okc);
  // overlapping different-length: slot2 (30m) booked; 90m service at slots[1]-30 => overlap
  rs = await Promise.all([mk(9208), mk(9209)].map((u, i) => call('/book', { barber: bid, services: [L], phone: '+998901234567', date, time: slots[4] }, u)));
  P(rs.filter(x => x.status === 200).length === 1, `race 90min same slot ${rs.map(x => x.status)}`);
  // 5-active cap under parallel submit (TOCTOU)
  const CP = mk(9210); const cap = await Promise.all(slots.slice(5, 14).map(t => call('/book', { barber: bid, services: [S], phone: '+998901234567', date: day(dn + 1 + (wdOk(dn + 1) ? 0 : 1)), time: t }, CP)));
  const slots3 = (await call(`/slots?barber=${bid}&date=${day(dn + 1 + (wdOk(dn + 1) ? 0 : 1))}&services=${S}`, undefined, CP)).body.slots;
  const capOk = cap.filter(x => x.status === 200).length;
  P(capOk <= 5, `5-active-booking cap under parallel burst: ${capOk} succeeded of ${cap.length}`, cap.map(x => x.status));
  // self-booking
  r = await call('/book', { barber: bid, services: [S], phone: '+998901234567', date, time: slots[9] }, BR); P(r.status === 400, 'barber books self', r);

  // ---- XSS stored & returned raw (client must escape): confirm payload not mangled & bot messages escaped
  await sleep(700);
  const brMsgs = to(9201).filter(o => /Новая запись/.test(o.text));
  P(brMsgs.length >= 1, 'barber got newBk msg (ru)', to(9201).map(o => o.text.slice(0, 40)));
  P(brMsgs.every(o => !/<img|<script|<b>x<\/b>/.test(o.text) && /&lt;img/.test(o.text)), 'newBk HTML-escaped for parse_mode HTML', brMsgs[0] && brMsgs[0].text);
  const cl1 = to(9202).map(o => o.text).join('\n'); P(!/<img|<script/.test(cl1), 'client bkSent escaped', cl1.slice(0, 200));
  // quote chars in names inside web_app / callback
  // ---- IDOR
  const mine = (await call('/my/bookings', undefined, C1)).body; const kid = mine[0] && mine[0].id; const xssMsg = to(9201).filter(o => /Новая запись/.test(o.text) && /img/.test(o.text)); P(xssMsg.length >= 1 && xssMsg.every(o => !/<img|<script/.test(o.text)), 'newBk with XSS name+note is escaped', xssMsg[0] && xssMsg[0].text);
  P(!!kid, 'C1 has booking', mine);
  r = await call(`/bookings/${kid}/cancel`, {}, C2); P(r.status === 404, 'other user cancel booking', r);
  r = await call(`/bookings/${kid}/reschedule`, { date: day(2), time: slots[10] || slots[0] }, C2); P(r.status === 404, 'other user reschedule', r);
  r = await call(`/barber/bookings/${kid}/status`, { status: 'confirmed' }, C2); P(r.status === 404, 'non-owner barber status', r);
  const BR2 = mk(9211); await call('/barber/save', { name: 'Other Barber', phone: '+998901112244', lat: 41.3, lng: 69.2, services: [{ name: 'a', price: 1000, minutes: 30 }] }, BR2);
  r = await call(`/barber/bookings/${kid}/status`, { status: 'confirmed' }, BR2); P(r.status === 404, 'other barber confirm booking', r);
  r = await call('/review', { booking: kid, rating: 5, text: XSS }, C2); P(r.status === 400, 'review other users booking', r);
  r = await call('/review', { booking: kid, rating: 5, text: XSS }, C1); P(r.status === 400, 'review non-done booking', r);
  await call(`/barber/bookings/${kid}/status`, { status: 'confirmed' }, BR); await call(`/barber/bookings/${kid}/status`, { status: 'done' }, BR);
  r = await call('/review', { booking: kid, rating: 5, text: XSS }, C1); P(r.status === 200, 'review done booking', r);
  const rv = (await call('/barber/reviews', undefined, BR)).body; P(rv.length && rv[0].text === XSS.slice(0, 400), 'review text stored verbatim (client must escape)', rv[0]);
  r = await call('/barber/reply', { review: rv[0].id, text: XSS }, BR2); P(r.status === 404, 'other barber replies to review', r);
  r = await call('/barber/reply', { review: rv[0].id, text: XSS }, BR); P(r.status === 200, 'reply');
  await sleep(500); const rep = to(9202).filter(o => /Ответ|javob/.test(o.text)).pop(); P(rep && !/<img/.test(rep.text) && /&lt;img/.test(rep.text), 'reply notification escaped', rep && rep.text);
  info('reply lang for C1 (uz)', rep && rep.text.slice(0, 40));
  // review overwrite loses reply?
  r = await call('/review', { booking: kid, rating: 4, text: 'again' }, C1); const bd2 = (await call('/barbers/' + bid, undefined, C1)).body;
  P(bd2.reviews.length === 1 && bd2.reviews[0].reply, 'edit review keeps barber reply', bd2.reviews);
  // gallery IDOR
  r = await call('/barber/gallery', { image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }, BR); const gid = r.body && r.body.id;
  r = await call('/barber/gallery', { delete: gid }, BR2); const g1 = await fetch(BASE + '/gal/' + gid); P(g1.status === 200, 'other barber cannot delete gallery img', g1.status);
  r = await call('/barber/gallery', { delete: gid }, C1); P(r.status === 400, 'non-barber gallery delete -> 400', r);
  // gallery limit race
  const gl = await Promise.all(Array.from({ length: 14 }, () => call('/barber/gallery', { image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }, BR)));
  const gcount = (await call('/barbers/' + bid, undefined, C1)).body.gallery.length; P(gcount <= 8, `gallery <=8 under parallel upload: ${gcount}`);
  // inactive barber rule
  r = await call('/barber/save', { name: 'Hidden', phone: '+998901112255', lat: 41.3, lng: 69.2, active: false, services: [{ name: 'a', price: 1000, minutes: 30 }] }, BR2); const hid = r.body.id;
  P((await call('/barbers/' + hid, undefined, BR2)).status === 200, 'owner reads own inactive barber');
  P((await call('/barbers/' + hid, undefined, C1)).status === 404, 'others cannot read inactive barber');
  P((await call('/barbers', undefined, C1)).body.every(b => b.id !== hid), 'inactive barber not in list');
  P((await call('/top', undefined, C1)).body.ranked.every(b => b.id !== hid), 'inactive barber not in top');
  r = await call('/book', { barber: hid, services: [1], phone: '+998901234567', date, time: '10:00' }, C1); P(r.status === 404, 'book inactive barber', r);
  r = await call(`/slots?barber=${hid}&date=${date}&services=1`, undefined, C1); P(r.status === 404, `slots of inactive barber leak: ${r.status}`, r.body && r.body.slots && r.body.slots.length);
  r = await call('/report', { barber: hid, reason: 'xyz' }, C1); P(r.status === 404, 'report inactive barber', r.status);
  r = await call('/favorites', { barber: hid }, C1); P(r.status === 200 && false || r.status !== 200, `favorite inactive barber -> ${r.status}`);
  r = await fetch(BASE + '/img/' + hid); info('/img inactive barber (no photo)', r.status);
  const owner = (await call('/barbers/' + hid, undefined, BR2)).body; P(!('tg_id' in owner), 'tg_id not leaked on owner view of own barber', Object.keys(owner));
  const pub = (await call('/barbers/' + bid, undefined, C1)).body; P(!('tg_id' in pub), 'tg_id not leaked in public barber', Object.keys(pub));
  const lst = (await call('/barbers', undefined, C1)).body; P(lst.every(b => !('tg_id' in b)), 'tg_id not in list');
  const me = (await call('/me', undefined, C1)).body; info('/me keys', Object.keys(me));

  // ---- /slots abuse (run on isolated worker only!)
  for (const q of ['minutes=0', 'minutes=abc', 'minutes=1e9', 'minutes=99999', 'exclude=-1', 'services=a,b,c', 'date=', 'date=zzzz', 'barber=abc', 'barber=1.5']) {
    const t0 = Date.now(); r = await call(`/slots?barber=${bid}&date=${date}&${q}`, undefined, C1).catch(e => ({ status: 'ERR ' + e.message }));
    P(r.status < 500 && Date.now() - t0 < 3000, `/slots ${q} -> ${r.status} ${Date.now() - t0}ms`);
  }
  // negative minutes => unbounded loop? (guarded with a client timeout)
  const ctl = new AbortController(); setTimeout(() => ctl.abort(), 5000); const t0 = Date.now();
  let neg = 'finished';
  try { const rr = await fetch(`${BASE}/api/slots?barber=${bid}&date=${date}&minutes=-100000000`, { headers: { 'X-Init-Data': sign(C1) }, signal: ctl.signal }); neg = rr.status + ' ' + (await rr.text()).length + 'B'; } catch (e) { neg = 'HUNG/aborted after ' + (Date.now() - t0) + 'ms (' + e.name + ')'; }
  P(!/HUNG/.test(neg), 'GET /api/slots?minutes=-100000000 (unbounded loop DoS)', neg);

  // ---- save validation
  const sv = b => call('/barber/save', { name: 'Val', phone: '+998901112266', lat: 41.3, lng: 69.2, services: [{ name: 'a', price: 1000, minutes: 30 }], ...b }, mk(9220));
  for (const [l, b] of [['services string', { services: 'abc' }], ['services number', { services: 5 }], ['service null', { services: [null] }], ['price Infinity', { services: [{ name: 'a', price: 'Infinity', minutes: 30 }] }], ['price 1e300', { services: [{ name: 'a', price: 1e300, minutes: 30 }] }], ['lat NaN str', { lat: 'x' }], ['work 25:00', { work_start: '25:00', work_end: '26:00' }], ['work 09:00-09:10', { work_start: '09:00', work_end: '09:10' }], ['days', { days: '0000000' }], ['name 1MB', { name: 'x'.repeat(1e6) }], ['discount 1e9', { discount: 1e9 }], ['discount -5', { discount: -5 }], ['body array', 'x']]) {
    r = await sv(typeof b === 'string' ? {} : b); info('save ' + l, r.status + ' ' + JSON.stringify(r.body).slice(0, 80)); P(r.status < 500, 'save ' + l + ' no 500', r.body);
  }
  // work_start 25:00 accepted?
  r = await sv({ work_start: '99:00', work_end: '99:59' }); P(r.status === 400, 'work hours 99:00 rejected', r);
  // photo
  r = await call('/barber/photo', { image: 'data:image/jpeg;base64,!!!notbase64' }, BR); P(r.status === 400, 'photo with invalid base64 rejected', r);
  r = await fetch(BASE + '/img/' + bid); P(r.status < 500, '/img/:id after bad photo -> ' + r.status);
  r = await call('/barber/photo', { image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }, BR); r = await fetch(BASE + '/img/' + bid); info('/img headers', { ct: r.headers.get('content-type'), nosniff: r.headers.get('x-content-type-options') });
  // gallery invalid base64
  r = await call('/barber/gallery', { image: 'data:image/jpeg;base64,@@@' }, BR); P(r.status === 400, 'gallery invalid base64 rejected', r);
  // waitlist/favorites garbage
  r = await call('/waitlist', { barber: 'abc', date: '9999-99-99' }, C1); P(r.status === 400 || r.status === 404, 'waitlist garbage barber/date', r);
  r = await call('/favorites', { barber: 'abc' }, C1); P(r.status !== 200, 'favorite NaN barber rejected', r);
  r = await call('/favorites', { barber: 999999 }, C1); P(r.status !== 200, 'favorite nonexistent barber rejected', r);
  const pf = (await call('/profile', undefined, C1)).body; info('profile favs', pf.favs);
  // report flood
  const rep2 = await Promise.all(Array.from({ length: 30 }, () => call('/report', { barber: bid, reason: 'spam spam' }, C2))); P(rep2.some(x => x.status === 429), 'report rate-limited (30 in a row)', rep2.map(x => x.status).join(','));
  // reschedule spam / same slot
  // profile post partial resets notify
  await call('/profile', { phone: '', notify: false }, C3); await call('/profile', { phone: '+998901234567' }, C3); const p3 = (await call('/profile', undefined, C3)).body; P(p3.notify === false, 'POST /profile without notify keeps notify=false', p3.notify);
  // lang
  r = await call('/lang', { lang: 'ru' }, C3); P(r.status === 200, '/lang ru'); r = await call('/lang', { lang: 'RU' }, C3); P(r.status === 400, '/lang RU rejected'); r = await call('/lang', { lang: ['ru'] }, C3); P(r.status === 400, '/lang array rejected');
  r = await call('/lang', {}, C3); P(r.status === 400, '/lang empty rejected'); r = await raw('/api/lang', { user: C3, method: 'GET' }); P(r.status === 404, 'GET /lang -> ' + r.status);
  r = await call('/lang', { lang: 'ru' }, { ...C3, id: undefined }).catch(() => ({ status: 'x' })); info('/lang no id', r.status);
  r = await raw('/api/lang', { init: null, method: 'POST', body: { lang: 'ru' } }); P(r.status === 401, '/lang unauth', r.status);
  // other user lang unaffected
  const m2 = (await call('/me', undefined, C1)).body; P(m2.lang === 'uz', 'C1 lang unchanged', m2.lang);
  // /me lang vs language_code: ru-coded fresh user gets ru; subsequent uz-coded initData doesn't override
  const F = mk(9230, 'ru'); P((await call('/me', undefined, F)).body.lang === 'ru', 'fresh ru user -> ru'); P((await call('/me', undefined, { ...F, language_code: 'uz' })).body.lang === 'ru', 'stored lang beats language_code');
  const F2 = mk(9231, 'en'); P((await call('/me', undefined, F2)).body.lang === 'uz', 'en -> uz');
  const F3 = mk(9232, undefined); delete F3.language_code; P((await call('/me', undefined, F3)).body.lang === 'uz', 'missing language_code -> uz');
  // error lang: ru user gets ru error; 401 follows language_code only
  r = await call('/barber/bookings', undefined, F); P(/Вы не барбер/.test(r.body.error), 'ru error text', r.body);
  // unknown/untranslated uz error strings leaking to ru user
  const probes = [
    ['/book', {}, 'barber missing'], ['/book', { barber: bid, services: [S], phone: '1', date, time: '10:00' }, 'bad phone'], ['/review', { booking: 1, rating: 9 }, 'review'], ['/barber/save', { name: 'x' }, 'save short'],
    ['/report', { barber: bid, reason: 'x' }, 'report short'], ['/profile/delete', {}, 'delete'], ['/barber/promo', { days: 3 }, 'promo'], ['/waitlist', { date: 'x' }, 'waitlist'], ['/barber/daysoff', { date: 'x' }, 'daysoff'], ['/barber/manual', {}, 'manual'], ['/barber/announce', { text: 'x' }, 'announce'], ['/barber/reply', {}, 'reply'], ['/lang', { lang: 'x' }, 'lang'],
  ];
  const cyr = /[А-Яа-яЁё]/;
  for (const [p, b, l] of probes) { r = await call(p, b, F); if (r.body && r.body.error) P(cyr.test(r.body.error), `ru error for ${p} (${l}): ${r.body.error}`); }
  // barber (ru) errors
  for (const [p, b, l] of [['/book', { barber: hid }, 'x'], ['/barber/manual', { services: [999], date, time: '10:00' }, 'manual'], ['/barber/daysoff', { date: 'x' }, 'daysoff'], ['/barber/announce', { text: 'x' }, 'announce'], ['/barber/promo', { days: 7 }, 'promo']]) {
    r = await call(p, b, BR); if (r.body && r.body.error) P(cyr.test(r.body.error), `ru(barber) error ${p}: ${r.body.error}`);
  }
  // day-off with N bookings message in ru
  r = await call('/barber/daysoff', { date, off: true }, BR); if (r.body) P(cyr.test(r.body.error || 'я'), 'ru daysoff-conflict message', r.body);
  console.log(bad ? `\n${bad} BAD` : '\nALL OK'); process.exit(0);
})().catch(e => { console.error('SCRIPT ERR', e); process.exit(2); });
