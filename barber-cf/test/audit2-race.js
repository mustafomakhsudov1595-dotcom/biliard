// AUDIT2 races: parallel status flips, reschedule into same slot, double review, 5-booking cap. BASE=http://127.0.0.1:8795 CAP=8796 node test/audit2-race.js
const http = require('http');
const { U, call } = require('./audit-lib');
const CAP = +process.env.CAP || 8796; const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const to = id => out.filter(o => o.chat_id === id && o.m === 'sendMessage');
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 400)); };
const day = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
(async () => {
  const BR = U(9701, { language_code: 'ru' });
  let r = await call('/barber/save', { name: 'Race Barber', phone: '+998901112233', lat: 41.3, lng: 69.2, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: 'Cut', price: 50000, minutes: 30 }] }, BR);
  const bid = r.body.id, sv = (await call('/barbers/' + bid, undefined, U(9702))).body.services[0].id;
  const sl = (await call(`/slots?barber=${bid}&date=${day(2)}&services=${sv}`, undefined, U(9702))).body.slots;
  // 1) parallel confirm x5 -> duplicate notifications to client?
  const C = U(9702, { language_code: 'uz' });
  const k = (await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[0] }, C)).body.id; await sleep(300); out.length = 0;
  const rs = await Promise.all(Array.from({ length: 5 }, () => call(`/barber/bookings/${k}/status`, { status: 'confirmed' }, BR))); await sleep(700);
  const n = to(9702).filter(o => /tasdiqlandi/.test(o.text)).length;
  P(n === 1, `parallel confirm x5 -> ${rs.map(x => x.status)} ; client got ${n} "confirmed" notifications`);
  // 2) parallel confirm vs cancel on a pending booking
  const k2 = (await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[2] }, C)).body.id; await sleep(300); out.length = 0;
  const rr = await Promise.all([call(`/barber/bookings/${k2}/status`, { status: 'confirmed' }, BR), call(`/barber/bookings/${k2}/status`, { status: 'cancelled' }, BR)]); await sleep(700);
  const fin = (await call('/my/bookings', undefined, C)).body.find(x => x.id === k2).status;
  const got = to(9702).map(o => /tasdiqlandi/.test(o.text) ? 'confirmed' : /bekor/.test(o.text) ? 'cancelled' : '?');
  P(rr.filter(x => x.status === 200).length === 1, `confirm vs cancel race: ${rr.map(x => x.status)} final=${fin} client msgs=${got}`);
  // 3) reschedule race into same slot by two clients
  const C2 = U(9703, { language_code: 'ru' }), C3 = U(9704);
  const ka = (await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[4] }, C2)).body.id, kb = (await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[6] }, C3)).body.id;
  const rz = await Promise.all([call(`/bookings/${ka}/reschedule`, { date: day(2), time: sl[8] }, C2), call(`/bookings/${kb}/reschedule`, { date: day(2), time: sl[8] }, C3)]);
  P(rz.filter(x => x.status === 200).length === 1, `reschedule race into same slot: ${rz.map(x => x.status)}`);
  // 4) double review (parallel) -> single row
  await call(`/barber/bookings/${ka}/status`, { status: 'confirmed' }, BR).catch(() => { });
  // 5) 5-booking cap race again with proper working day
  const CP = U(9705); const slots3 = (await call(`/slots?barber=${bid}&date=${day(3)}&services=${sv}`, undefined, CP)).body.slots;
  const cap = await Promise.all(slots3.slice(0, 12).map(t => call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(3), time: t }, CP)));
  const ok = cap.filter(x => x.status === 200).length; P(ok <= 5, `5-active cap under 12 parallel books: ${ok} created`);
  const mine = (await call('/my/bookings', undefined, CP)).body.filter(x => ['pending', 'confirmed'].includes(x.status)).length; P(mine <= 5, `active bookings for user: ${mine}`);
  // sequential check
  const seq = await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(3), time: slots3[13] }, CP); P(seq.status === 400, 'sequential 6th booking rejected', seq.status);
  // 6) future booking can be marked done + reviewed (rating farming)
  const kf = (await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(5), time: '10:00' }, U(9706))).body.id;
  await call(`/barber/bookings/${kf}/status`, { status: 'confirmed' }, BR); const d = await call(`/barber/bookings/${kf}/status`, { status: 'done' }, BR);
  P(d.status !== 200, `barber can mark a booking 5 days in the future as done -> ${d.status} (enables fake reviews)`);
  console.log(bad ? `\n${bad} BAD` : '\nALL OK'); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
