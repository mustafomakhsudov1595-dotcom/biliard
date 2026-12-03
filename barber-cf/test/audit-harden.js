// AUDIT (6)(7): payload hardening, noto'g'ri turlar, katta hajm, SQL-ga o'xshash satrlar, sana/vaqt chekka holatlari
const { U, call, raw, sign, BASE } = require('./audit-lib');
const log = (...a) => console.log(...a);
const iso = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const H = U(3558, { first_name: 'AudHard' }), A = U(3550), V = U(3559);
const base = { name: 'AUD Hard Barber', shop: 'x', phone: '+998901112244', address: 'a', lat: 41.31, lng: 69.28, work_start: '09:00', work_end: '21:00', days: '1111111', services: [{ name: 'AUD s', price: 50000, minutes: 30 }] };
const save = (o, u = H) => call('/barber/save', { ...base, ...o }, u);
const short = r => `${r.status} ${r.text.slice(0, 90)}`;

(async () => {
  log('--- barber/save validation');
  log('ok baseline', short(await save({})));
  const me = (await call('/me', undefined, H)).body.barber; const bid = me.id; log('barber id', bid);
  const cases = {
    'price negative': { services: [{ name: 's', price: -5, minutes: 30 }] },
    'price 0': { services: [{ name: 's', price: 0, minutes: 30 }] },
    'price 1e300': { services: [{ name: 's', price: 1e300, minutes: 30 }] },
    'price "1e3"': { services: [{ name: 's', price: '1e3', minutes: 30 }] },
    'price 9007199254740993': { services: [{ name: 's', price: 9007199254740993, minutes: 30 }] },
    'minutes 0': { services: [{ name: 's', price: 1000, minutes: 0 }] },
    'minutes 5': { services: [{ name: 's', price: 1000, minutes: 5 }] },
    'minutes 9999': { services: [{ name: 's', price: 1000, minutes: 9999 }] },
    'minutes 10.4': { services: [{ name: 's', price: 1000, minutes: 10.4 }] },
    'services number': { services: 5 },
    'services string': { services: 'abc' },
    'services obj': { services: { a: 1 } },
    'services null entries': { services: [null] },
    'services 25 items': { services: Array.from({ length: 25 }, (_, i) => ({ name: 's' + i, price: 1000, minutes: 30 })) },
    'name 1 char': { name: 'A' },
    'name 100k': { name: 'x'.repeat(100000) },
    'name number': { name: 12345 },
    'name object': { name: { a: 1 } },
    'phone letters': { phone: 'abcdefghij' },
    'phone 11 digits': { phone: '12345678901' },
    'phone "+-()- -()- -"': { phone: '1--------()-----' },
    'lat NaN str': { lat: 'abc' },
    'lat 41.3abc': { lat: '41.3abc' },
    'lat 1e999': { lat: '1e999' },
    'lat 0 lng 0': { lat: 0, lng: 0 },
    'lat 95': { lat: 95 },
    'lat New York': { lat: 40.7, lng: -74 },
    'days abc': { days: 'abc' }, 'days 0000000': { days: '0000000' }, 'days num': { days: 1111111 },
    'ws 99:99': { work_start: '99:99', work_end: '99:99' }, 'ws 24:00-25:00': { work_start: '24:00', work_end: '25:30' }, 'ws 21:00-09:00': { work_start: '21:00', work_end: '09:00' },
    'ws 9:00': { work_start: '9:00' }, 'ws 09:00-09:10': { work_start: '09:00', work_end: '09:10' },
    'discount 99': { discount: 99 }, 'discount -5': { discount: -5 }, 'discount "x"': { discount: 'x' },
    'active string false': { active: 'false' },
    'bio html': { bio: '<img src=x onerror=alert(1)>' + 'b'.repeat(3000) },
  };
  for (const [k, o] of Object.entries(cases)) { const r = await save(o); log(k.padEnd(26), short(r)); }
  await save({}); // restore baseline

  log('--- body shapes');
  for (const [k, b] of Object.entries({ 'array': [], 'null': 'null', 'string': '"str"', 'number': '5', 'malformed': '{', 'empty': '' })) {
    for (const p of ['/book', '/barber/save', '/review', '/profile', '/favorites', '/waitlist', '/report']) {
      const r = await raw('/api' + p, { user: A, method: 'POST', body: b, headers: { 'Content-Type': 'application/json' } });
      if (r.status >= 500) log('  5xx', k, p, short(r));
    }
  }
  log('--- /book type confusion');
  const bd = (await call('/barbers/' + bid, undefined, A)).body; const sid = bd.services[0].id;
  const bk = o => call('/book', { barber: bid, services: [sid], date: iso(1), time: '10:00', phone: '+998901234567', ...o }, A);
  for (const [k, o] of Object.entries({
    'services number': { services: 5 }, 'services string "12"': { services: String(sid) }, 'services obj': { services: { a: 1 } }, 'services null': { services: null },
    'barber abc': { barber: 'abc' }, 'barber null': { barber: null }, 'barber obj': { barber: {} }, 'barber -1': { barber: -1 }, 'barber 1e999': { barber: 1e999 },
    'date 2027-02-30 (nonexistent)': { date: '2027-02-30' }, 'date 2027-13-01': { date: '2027-13-01' }, 'date 2099-01-01': { date: '2099-01-01' }, 'date 0000-01-01': { date: '0000-01-01' }, 'date yesterday': { date: iso(-1) },
    'date number': { date: 20270101 }, 'date array': { date: ['2027-01-01'] }, 'time 99:99': { time: '99:99' }, 'time 10:00 array': { time: ['10:00'] }, 'time 10:07': { time: '10:07' },
    'phone array': { phone: ['+998901234567'] }, 'phone 20+ chars': { phone: '+998 90 123 45 67 89 00 11' }, 'phone html': { phone: '+998<b>901' }, 'phone only digits 8': { phone: '12345678' },
    'note 1MB': { note: 'n'.repeat(1_000_000), time: '10:30' }, 'note obj': { note: { a: 1 }, time: '11:00' },
  })) { const r = await bk(o); log(k.padEnd(30), short(r)); if (r.status === 200) { await call(`/bookings/${r.body.id}/cancel`, {}, A); } }
  // far future / invalid calendar date booking really stored?
  let r = await bk({ date: '2027-02-30', time: '10:00' }); log('2027-02-30 stored ->', short(r));
  if (r.status === 200) { const mine = (await call('/my/bookings', undefined, A)).body.find(x => x.id === r.body.id); log('   stored date', mine && mine.date); await call(`/bookings/${r.body.id}/cancel`, {}, A); }
  r = await bk({ date: '2099-01-01', time: '10:00' }); log('2099-01-01 ->', short(r)); if (r.status === 200) await call(`/bookings/${r.body.id}/cancel`, {}, A);

  log('--- slots endpoint abuse');
  for (const q of ['barber=' + bid + '&date=abc', 'barber=' + bid, 'barber=abc&date=' + iso(1), 'barber=' + bid + '&date=' + iso(1) + '&minutes=-600', 'barber=' + bid + '&date=' + iso(1) + '&minutes=0.001', 'barber=' + bid + '&date=' + iso(1) + '&minutes=99999', 'barber=' + bid + '&date=2099-01-01&services=' + sid, 'barber=' + bid + '&date=' + iso(1) + '&services=' + 'x,'.repeat(1000)]) {
    const rr = await call('/slots?' + q, undefined, A); log(q.slice(0, 70).padEnd(72), rr.status, JSON.stringify(rr.body).slice(0, 110));
  }
  log('--- /barbers query abuse');
  for (const q of ["q=' OR 1=1 --", 'q=%25', 'q=_', 'q=' + 'a'.repeat(5000), 'lat=abc&lng=abc', 'lat=NaN&lng=NaN', 'lat=1e999&lng=1', 'lat=41&lng=', "lat=41'&lng=69", 'q=' + encodeURIComponent('<script>alert(1)</script>')]) {
    const rr = await call('/barbers?' + q, undefined, A); log(q.slice(0, 50).padEnd(52), rr.status, Array.isArray(rr.body) ? rr.body.length + ' rows; first distance=' + JSON.stringify(rr.body[0] && rr.body[0].distance) : rr.text.slice(0, 80));
  }
  for (const p of ['/barbers/abc', '/barbers/1e3', '/barbers/1%20OR%201=1', '/barbers/-1', '/barbers/99999999999999999999', '/barbers/0']) { const rr = await call(p, undefined, A); log(p.padEnd(32), rr.status, rr.text.slice(0, 60)); }
  const sanity = await call('/barbers', undefined, A); log('barbers still list after SQLi strings:', sanity.status, sanity.body.length);

  log('--- review / profile abuse');
  for (const [k, o] of Object.entries({ 'rating "abc"': { rating: 'abc' }, 'rating 0': { rating: 0 }, 'rating 6': { rating: 6 }, 'rating 4.5': { rating: 4.5 }, 'rating 0.5': { rating: 0.5 }, 'rating true': { rating: true }, 'rating [5]': { rating: [5] }, 'rating "5"': { rating: '5' }, 'rating null': { rating: null }, 'booking abc': { booking: 'abc', rating: 5 } })) {
    const rr = await call('/review', { booking: 1, rating: 5, ...o }, A); log(k.padEnd(18), short(rr));
  }
  for (const [k, o] of Object.entries({ 'phone letters': { phone: 'abc' }, 'phone 1MB': { phone: '1'.repeat(1e6) }, 'phone html': { phone: '<b>+99890</b>' }, 'phone empty': { phone: '' }, 'phone array': { phone: ['+998901234567'] }, 'notify "false"': { phone: '', notify: 'false' } })) {
    const rr = await call('/profile', o, V); log(('profile ' + k).padEnd(26), short(rr));
  }
  await call('/profile', { phone: '', notify: true }, V);

  log('--- photo / gallery payloads');
  let rr = await call('/barber/photo', { image: 'data:image/jpeg;base64,!!!notbase64!!!' }, H); log('photo invalid base64', short(rr));
  if (rr.status === 200) { const im = await raw(rr.body.photo.split('?')[0]); log('   GET', rr.body.photo.split('?')[0], '->', im.status, im.text.slice(0, 60)); const list = (await call('/barbers', undefined, A)).body.find(b => b.id === bid); log('   barber now in list with photo url', list && list.photo); }
  rr = await call('/barber/photo', { image: 'data:image/jpeg;base64,' + 'A'.repeat(1_400_001) }, H); log('photo >1.4MB', short(rr));
  rr = await call('/barber/photo', { image: 'data:image/png;base64,iVBORw0KGgo=' }, H); log('photo png', short(rr));
  rr = await call('/barber/photo', { image: ['x'] }, H); log('photo array', short(rr));
  rr = await call('/barber/gallery', { image: 'data:image/jpeg;base64,<script>alert(1)</script>' }, H); log('gallery junk', short(rr));
  if (rr.status === 200) { const g = await raw(rr.body.url); log('   GET gallery', g.status, g.text.slice(0, 50)); await call('/barber/gallery', { delete: rr.body.id }, H); }

  log('--- 20MB JSON body');
  const t0 = Date.now(); rr = await call('/profile', { phone: '', notify: true, junk: 'z'.repeat(20_000_000) }, V); log('20MB profile', rr.status, Date.now() - t0, 'ms');

  log('--- manual booking / misc fields');
  const bd2 = (await call('/barbers/' + bid, undefined, H)).body; const s2 = bd2.services[0].id;
  rr = await call('/barber/manual', { name: 'n'.repeat(10000), phone: 'p'.repeat(1000), date: iso(2), time: '10:00', services: [s2] }, H); log('manual long name/phone', short(rr));
  rr = await call('/barber/manual', { name: '<img src=x onerror=alert(1)>', phone: '"><script>', date: iso(2), time: '10:30', services: [s2] }, H); log('manual html name', short(rr));
  const bb = (await call('/barber/bookings', undefined, H)).body.bookings.filter(x => x.client_id === 0); log('stored manual rows', bb.map(x => [x.client_name.slice(0, 30), x.client_phone.slice(0, 30)]));

  log('--- cleanup (own account)'); rr = await call('/profile/delete', { confirm: true }, H); log('delete hard barber', short(rr));
})().catch(e => console.error('FATAL', e));
