// AUDIT (1)(2)(3)(4): cross-role API oqimlari — raqobat, avtorizatsiya, reschedule/cancel/review, kunlik dam, qo'lda bron
const { U, call } = require('./audit-lib');
const T = () => { const d = new Date(Date.now() + 5 * 3600e3); return d; };
const iso = d => d.toISOString().slice(0, 10);
const day = n => iso(new Date(T().getTime() + n * 86400e3));
const log = (...a) => console.log(...a);
const A = U(3550), B = U(3551), C = U(3552), BP = U(3553, { first_name: 'AudDisc' }), BQ = U(3554, { first_name: 'AudPlain' }), X = U(3555), CAP = U(3557);

const mkBarber = (u, o = {}) => call('/barber/save', {
  name: o.name, shop: 'AUD Shop', phone: '+998901112233', bio: 'audit', address: 'Audit ko\'chasi', lat: 41.3111 + (o.dy || 0), lng: 69.2797 + (o.dx || 0),
  work_start: '09:00', work_end: '21:00', days: '1111111', discount: o.discount || 0,
  services: [{ name: 'AUD Soch', price: 70000, minutes: 30 }, { name: 'AUD Soqol', price: 40000, minutes: 30 }, { name: 'AUD Kombo', price: 100000, minutes: 60 }],
}, u);

(async () => {
  // ---- setup
  let r = await mkBarber(BP, { name: 'AUD Disc Barber', discount: 15, dy: 0.001 }); log('save BP', r.status, r.body);
  r = await mkBarber(BQ, { name: 'AUD Plain Barber', dy: -0.001 }); log('save BQ', r.status, r.body);
  const list = (await call('/barbers', undefined, A)).body;
  const bp = list.find(b => b.name === 'AUD Disc Barber'), bq = list.find(b => b.name === 'AUD Plain Barber');
  log('appear immediately in list:', !!bp, !!bq, 'discount', bp && bp.discount, bq && bq.discount);
  const dP = (await call('/barbers/' + bp.id, undefined, A)).body, dQ = (await call('/barbers/' + bq.id, undefined, A)).body;
  const sP = dP.services.map(s => s.id), sQ = dQ.services.map(s => s.id);
  const D1 = day(1);

  // ---- (1) discount
  r = await call('/profile', { phone: '+998 90 111 22 33', notify: true }, A); log('profile save', r.status);
  r = await call('/profile', undefined, A); log('profile get phone', r.body.phone);
  r = await call('/book', { barber: bp.id, services: [dP.services[0].id], date: D1, time: '10:00', phone: '+998901234567', note: 'audit-1' }, A); log('book disc#1', r.status, r.body); const k1 = r.body.id;
  r = await call('/book', { barber: bp.id, services: [dP.services[0].id], date: D1, time: '12:00', phone: '+998901234567' }, A); log('book disc#2 (same barber again)', r.status, r.body); const k1b = r.body.id;
  let my = (await call('/my/bookings', undefined, A)).body;
  log('totals: first=', my.find(x => x.id === k1).total, '(expect 59500) note=', my.find(x => x.id === k1).note, '| second=', my.find(x => x.id === k1b).total, '(expect 70000)');
  r = await call('/book', { barber: bq.id, services: [dQ.services[0].id], date: D1, time: '10:00', phone: '+998901234567' }, A); log('book plain', r.status, r.body);
  const kPlain = r.body.id;
  log('plain total', (await call('/my/bookings', undefined, A)).body.find(x => x.id === kPlain).total, '(expect 70000)');
  // booking own barber
  r = await call('/book', { barber: bp.id, services: [dP.services[0].id], date: D1, time: '14:00', phone: '+998901234567' }, BP); log('book self', r.status, r.body);

  // ---- (2) race: B and C for the same slot, parallel x3 rounds
  for (let round = 0; round < 3; round++) {
    const t = ['15:00', '16:00', '17:00'][round];
    const rs = await Promise.all([B, C, CAP, X].map(u => call('/book', { barber: bq.id, services: [dQ.services[1].id], date: D1, time: t, phone: '+998901234567' }, u)));
    log('race', t, rs.map(x => x.status).join(','), rs.filter(x => x.status === 200).length === 1 ? 'OK exactly one' : 'BAD');
  }
  // overlapping different-length race: 60min vs 30min at overlapping start
  const ov = await Promise.all([call('/book', { barber: bq.id, services: [dQ.services[2].id], date: D1, time: '18:00', phone: '+998901234567' }, B), call('/book', { barber: bq.id, services: [dQ.services[0].id], date: D1, time: '18:30', phone: '+998901234567' }, C)]);
  log('overlap race', ov.map(x => x.status).join(','));
  // cap of 5 active: parallel bursts by one user at distinct slots
  const burst = await Promise.all(['09:00', '09:30', '10:30', '11:00', '11:30', '12:30', '13:00', '13:30'].map(t => call('/book', { barber: bq.id, services: [dQ.services[1].id], date: day(2), time: t, phone: '+998901234567' }, CAP)));
  const okc = burst.filter(x => x.status === 200).length;
  const capActive = (await call('/my/bookings', undefined, CAP)).body.filter(x => ['pending', 'confirmed'].includes(x.status)).length;
  log('burst by one user: statuses', burst.map(x => x.status).join(','), 'active now', capActive, capActive > 5 ? 'CAP BYPASSED (limit 5)' : 'cap ok');
  // sequential after cap
  r = await call('/book', { barber: bq.id, services: [dQ.services[1].id], date: day(3), time: '09:00', phone: '+998901234567' }, CAP); log('sequential after cap', r.status, r.body);

  // ---- (3) authorization on booking objects
  r = await call(`/bookings/${k1}/cancel`, {}, X); log('X cancels A booking ->', r.status, r.body);
  r = await call(`/bookings/${k1}/reschedule`, { date: D1, time: '19:00' }, X); log('X reschedules A booking ->', r.status, r.body);
  r = await call('/review', { booking: k1, rating: 5, text: 'x' }, X); log('X rates A booking (pending) ->', r.status, r.body);
  r = await call('/review', { booking: k1, rating: 5, text: 'x' }, A); log('A rates own pending booking ->', r.status, r.body);
  r = await call(`/barber/bookings/${k1}/status`, { status: 'confirmed' }, BQ); log('other barber BQ confirms BP booking ->', r.status, r.body);
  r = await call(`/barber/bookings/${k1}/status`, { status: 'confirmed' }, X); log('non-barber confirms ->', r.status, r.body);
  r = await call(`/barber/bookings/${k1}/status`, { status: 'done' }, BP); log('BP sets done on PENDING ->', r.status, r.body);
  r = await call(`/barber/bookings/${k1}/status`, { status: 'confirmed' }, BP); log('BP confirms ->', r.status);
  // future booking marked done by barber (appointment is TOMORROW 10:00)
  r = await call(`/barber/bookings/${k1}/status`, { status: 'done' }, BP); log('BP marks TOMORROW booking done (before appointment) ->', r.status, r.body);
  r = await call('/review', { booking: k1, rating: 5, text: 'Ajoyib usta (audit)' }, A); log('A rates (booking is tomorrow, marked done early) ->', r.status, r.body);
  // rate twice -> reply loss
  const rv1 = (await call('/barber/reviews', undefined, BP)).body; log('barber reviews', JSON.stringify(rv1.map(x => [x.id, x.rating, x.text, x.reply])));
  r = await call('/barber/reply', { review: rv1[0].id, text: 'Rahmat! (audit reply)' }, BP); log('reply ->', r.status);
  r = await call('/review', { booking: k1, rating: 1, text: 'Endi yomon (second rating)' }, A); log('A rates AGAIN ->', r.status, r.body);
  const rv2 = (await call('/barber/reviews', undefined, BP)).body; log('after re-rate: ', JSON.stringify(rv2.map(x => [x.id, x.rating, x.text, x.reply])));
  const pub = (await call('/barbers/' + bp.id, undefined, B)).body; log('public detail reviews', JSON.stringify(pub.reviews.map(x => [x.rating, x.text, x.reply])), 'rating', pub.rating, pub.reviews_count);
  // reply authorization
  const rvId = rv2[0].id;
  r = await call('/barber/reply', { review: rvId, text: 'hack' }, BQ); log('other barber replies to BP review ->', r.status, r.body);
  r = await call('/barber/reply', { review: rvId, text: 'x'.repeat(5000) }, BP); log('reply 5000 chars ->', r.status);
  // reply and review stored lengths
  r = await call('/review', { booking: k1b, rating: 5, text: 'x' }, A); log('rate pending k1b', r.status, r.body);
  // cancel twice
  r = await call(`/bookings/${kPlain}/cancel`, {}, A); log('cancel #1', r.status, r.body);
  r = await call(`/bookings/${kPlain}/cancel`, {}, A); log('cancel #2', r.status, r.body);
  r = await call(`/barber/bookings/${kPlain}/status`, { status: 'confirmed' }, BQ); log('barber confirms cancelled', r.status, r.body);
  r = await call(`/bookings/999999/cancel`, {}, A); log('cancel nonexistent', r.status, r.body);
  r = await call(`/bookings/${k1}/cancel`, {}, A); log('cancel DONE booking', r.status, r.body);

  // ---- reschedule semantic
  r = await call(`/barber/bookings/${k1b}/status`, { status: 'confirmed' }, BP); log('confirm k1b', r.status);
  r = await call(`/bookings/${k1b}/reschedule`, { date: D1, time: '12:00' }, A); log('reschedule to SAME slot ->', r.status, r.body);
  my = (await call('/my/bookings', undefined, A)).body; log('k1b status after same-slot reschedule:', my.find(x => x.id === k1b).status, '(was confirmed)');
  r = await call(`/bookings/${k1b}/reschedule`, { date: D1, time: '10:30' }, A); log('reschedule to overlap with k1 (10:00-10:30 done booking not blocking) ->', r.status, r.body);
  r = await call(`/bookings/${k1b}/reschedule`, { date: day(1), time: '15:00' }, A); log('reschedule to free', r.status);
  const t2 = await Promise.all([B, C].map(u => call('/book', { barber: bp.id, services: [dP.services[0].id], date: D1, time: '13:00', phone: '+998901234567' }, u))); log('race 2 on BP', t2.map(x => x.status).join(','));

  // ---- waitlist
  r = await call('/waitlist', { barber: bq.id, date: D1 }, A); log('waitlist join', r.status, r.body);
  r = await call('/waitlist', { barber: bq.id, date: D1 }, A); log('waitlist join again', r.status, r.body);
  r = await call('/waitlist', { barber: 99999, date: D1 }, A); log('waitlist NONEXISTENT barber', r.status, r.body);
  r = await call('/waitlist', { barber: 'abc', date: '2020-01-01' }, A); log('waitlist barber=abc past date', r.status, r.body);
  r = await call('/waitlist', { barber: bq.id, date: '9999-99-99' }, A); log('waitlist date 9999-99-99', r.status, r.body);
  r = await call('/favorites', { barber: 99999 }, A); log('favorite NONEXISTENT barber', r.status, r.body);
  r = await call('/favorites', { barber: 'abc' }, A); log('favorite barber=abc', r.status, r.body);
  log('profile favs count', (await call('/profile', undefined, A)).body.favs, 'favorites ids', JSON.stringify((await call('/favorites', undefined, A)).body));
  // clean junk favorite
  await call('/favorites', { barber: 99999 }, A);

  // ---- days off & manual
  const dOff = day(4);
  r = await call('/barber/daysoff', { date: dOff, off: true }, BQ); log('day off set', r.status, r.body);
  r = await call('/slots?barber=' + bq.id + '&date=' + dOff + '&services=' + sQ[0], undefined, A); log('slots on day-off', JSON.stringify(r.body));
  r = await call('/book', { barber: bq.id, services: [sQ[0]], date: dOff, time: '10:00', phone: '+998901234567' }, A); log('book on day-off', r.status, r.body);
  r = await call('/barber/daysoff', { date: day(1), off: true }, BQ); log('day-off on day with active bookings', r.status, r.body);
  r = await call('/barber/manual', { name: 'Walk-in <b>x</b>', phone: '', date: day(5), time: '10:00', services: [sQ[0]] }, BQ); log('manual', r.status, r.body);
  r = await call('/slots?barber=' + bq.id + '&date=' + day(5) + '&services=' + sQ[0], undefined, A); log('slots after manual 10:00 blocked?', !r.body.slots.includes('10:00'), !r.body.slots.includes('09:30') ? 'also 09:30 blocked?' : '');
  r = await call('/book', { barber: bq.id, services: [sQ[0]], date: day(5), time: '10:00', phone: '+998901234567' }, A); log('book on manual slot', r.status, r.body);
  r = await call('/barber/daysoff', { date: dOff, off: false }, BQ); log('day off removed', r.status);
  // announce / promo
  r = await call('/barber/announce', { text: 'Aksiya <script>alert(1)</script>' }, BQ); log('announce', r.status, r.body);
  r = await call('/barber/announce', { text: 'second today' }, BQ); log('announce 2nd', r.status, r.body);
  r = await call('/barber/promo', { days: 7 }, BQ); log('promo request (no admins)', r.status, r.body);
  r = await call('/barber/promo', undefined, BQ); log('promo get', r.status, JSON.stringify(r.body));
  r = await call('/barber/promo', { days: 7 }, X); log('promo as non-barber', r.status, r.body);
  r = await call('/barber/bookings', undefined, X); log('barber/bookings as non-barber', r.status, r.body);
  r = await call('/barber/stats', undefined, X); log('barber/stats as non-barber', r.status, r.body);
  r = await call('/barber/reviews', undefined, X); log('barber/reviews as non-barber', r.status);
  r = await call('/barber/daysoff', undefined, X); log('barber/daysoff as non-barber', r.status);
  r = await call('/barber/photo', { image: 'data:image/jpeg;base64,AAAA' }, X); log('photo as non-barber', r.status, r.body);
  r = await call('/barber/gallery', { delete: 1 }, X); log('gallery delete as non-barber', r.status, r.body);
  // report flood
  let rr = []; for (let i = 0; i < 12; i++) rr.push((await call('/report', { barber: bq.id, reason: 'spam spam ' + i }, X)).status); log('report flood x12', rr.join(','));
  console.log('IDS', JSON.stringify({ bp: bp.id, bq: bq.id, k1, k1b, kPlain }));
})().catch(e => { console.error('FATAL', e); });
