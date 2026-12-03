// AUDIT2: review reply + announce + waitlist notifications follow recipient language. BASE=http://127.0.0.1:8831 CAP=8833 node test/audit2-journey-reply.js
const http = require('http'); const { call, U } = require('./audit-lib');
const out = []; http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { try { out.push({ m: req.url.split('/').pop(), ...JSON.parse(b) }); } catch { } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(+process.env.CAP || 8833);
const sleep = ms => new Promise(r => setTimeout(r, ms)); const cyr = /[А-Яа-яЁё]/;
const day = k => new Date(Date.now() + 5 * 3600e3 + k * 86400e3).toISOString().slice(0, 10);
(async () => {
  const BU = U(9702, { language_code: 'ru' }), R = U(9731, { language_code: 'ru' }), Z = U(9732, { language_code: 'uz' });
  const bid = (await call('/me', undefined, BU)).body.barber.id; const sv = (await call('/barbers/' + bid, undefined, BU)).body.services.map(s => s.id);
  for (const [u, id, d] of [[R, 9731, 10], [Z, 9732, 11]]) {
    const sl = (await call(`/slots?barber=${bid}&date=${day(d)}&minutes=30`, undefined, u)).body.slots;
    const k = (await call('/book', { barber: bid, services: [sv[0]], date: day(d), time: sl[0], phone: '+998901234567' }, u)).body.id;
    await call(`/barber/bookings/${k}/status`, { status: 'confirmed' }, BU); await call(`/barber/bookings/${k}/status`, { status: 'done' }, BU);
    await call('/review', { booking: k, rating: 4, text: 'ok' }, u);
    const rid = (await call('/barber/reviews', undefined, BU)).body.find(r => r.text === 'ok' && !r.reply);
    out.length = 0; await call('/barber/reply', { review: rid.id, text: 'Thanks' }, BU); await sleep(300);
    const m = out.filter(o => o.chat_id === id).slice(-1)[0]; console.log(cyr.test(m && m.text) === (id === 9731) ? 'ok  ' : 'BAD ', 'review-reply notification language for', id, JSON.stringify(m && m.text));
  }
  // waitlist freed
  const d = day(12); const sl = (await call(`/slots?barber=${bid}&date=${d}&minutes=30`, undefined, R)).body.slots;
  console.log('waitlist API:', JSON.stringify((await call('/waitlist', { barber: bid, date: d }, R)).body));
  // announce
  out.length = 0; const an = await call('/barber/announce', { text: 'Aksiya!' }, BU); await sleep(500); console.log('announce:', an.status, JSON.stringify(an.body), JSON.stringify(out.filter(o => o.m === 'sendMessage').map(o => [o.chat_id, (o.text || '').slice(0, 60)])));
  process.exit(0);
})();
