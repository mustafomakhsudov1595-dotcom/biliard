// AUDIT (5): auth — har bir /api marshruti: initData yo'q / buzilgan hash / boshqa user / eskirgan auth_date / auth_date yo'q
const { sign, U, raw, call } = require('./audit-lib');
const crypto = require('crypto');

const ROUTES = [
  ['GET', '/api/barbers'], ['GET', '/api/top'], ['GET', '/api/barbers/1'], ['GET', '/api/slots?barber=1&date=2030-01-01'], ['GET', '/api/my/bookings'], ['GET', '/api/me'],
  ['GET', '/api/barber/bookings'], ['GET', '/api/profile'], ['GET', '/api/barber/reviews'], ['GET', '/api/favorites'], ['GET', '/api/barber/daysoff'], ['GET', '/api/barber/stats'],
  ['GET', '/api/barber/promo'], ['GET', '/api/roads?s=41.28&w=69.24&n=41.33&e=69.32&z=14'], ['GET', '/api/tilecheck'],
  ['POST', '/api/book', {}], ['POST', '/api/bookings/1/cancel', {}], ['POST', '/api/review', {}], ['POST', '/api/barber/save', {}], ['POST', '/api/barber/photo', {}],
  ['POST', '/api/barber/bookings/1/status', {}], ['POST', '/api/profile', {}], ['POST', '/api/profile/delete', {}], ['POST', '/api/bookings/1/reschedule', {}], ['POST', '/api/waitlist', {}],
  ['POST', '/api/report', {}], ['POST', '/api/barber/reply', {}], ['POST', '/api/barber/announce', {}], ['POST', '/api/favorites', {}], ['POST', '/api/barber/gallery', {}],
  ['POST', '/api/barber/daysoff', {}], ['POST', '/api/barber/manual', {}], ['POST', '/api/barber/promo', {}], ['GET', '/api/nonexistent'], ['POST', '/api/'],
];
(async () => {
  const u = U(3555);
  const good = sign(u);
  const bad = {
    none: undefined,
    empty: '',
    garbage: 'foo=bar',
    tamperedHash: good.replace(/hash=[0-9a-f]{4}/, 'hash=0000'),
    tamperedUser: (() => { const p = new URLSearchParams(good); p.set('user', JSON.stringify({ ...u, id: 3556 })); return p.toString(); })(),
    noHash: (() => { const p = new URLSearchParams(good); p.delete('hash'); return p.toString(); })(),
    expired8d: sign(u, { authDate: Math.floor(Date.now() / 1000) - 8 * 86400 }),
    expired30d: sign(u, { authDate: Math.floor(Date.now() / 1000) - 30 * 86400 }),
  };
  const leaks = [];
  for (const [m, p, body] of ROUTES) {
    for (const [k, init] of Object.entries(bad)) {
      const r = await raw(p, { init: init === undefined ? null : init, method: m, body });
      if (r.status !== 401) leaks.push(`${m} ${p} [${k}] -> ${r.status} ${r.text.slice(0, 80)}`);
    }
  }
  console.log('auth leaks (non-401 on bad auth):', leaks.length); leaks.forEach(l => console.log('  ' + l));

  // replay window: 6 days / 25 h / 7d+1m
  for (const [label, age] of [['25h', 25 * 3600], ['6d', 6 * 86400], ['6d23h', 6 * 86400 + 23 * 3600], ['7d+1h', 7 * 86400 + 3600]]) {
    const r = await call('/me', undefined, u, { authDate: Math.floor(Date.now() / 1000) - age });
    console.log('replay age', label, '->', r.status);
  }
  // future auth_date, missing auth_date (validly signed by test token)
  const fut = await raw('/api/me', { init: sign(u, { authDate: Math.floor(Date.now() / 1000) + 10 * 365 * 86400 }) });
  console.log('auth_date +10y ->', fut.status);
  const noad = await raw('/api/me', { init: sign(u, { dropAuthDate: true }) });
  console.log('NO auth_date (signed) ->', noad.status);
  const nan = await raw('/api/me', { init: sign(u, { authDate: 'abc' }) });
  console.log('auth_date=abc (signed) ->', nan.status);
  // user json without id (signed)
  const noid = await raw('/api/me', { init: sign({ first_name: 'x' }) });
  console.log('signed user without id ->', noid.status, noid.text.slice(0, 100));
  // header alternatives: X-Dev-User only
  const dev = await raw('/api/me', { headers: { 'X-Dev-User': '3555' } });
  console.log('X-Dev-User only ->', dev.status);
  // tgWebAppData in query/hash?
  const q = await raw('/api/me?tgWebAppData=' + encodeURIComponent(good));
  console.log('initData via query ->', q.status);
  // other unauthenticated surfaces
  for (const p of ['/img/1', '/gal/1', '/tg/x', '/tiles/voyager/5/17/10', '/legal.html']) { const r = await raw(p); console.log('public', p, r.status); }
  const wh = await raw('/tg/anything', { method: 'POST', body: {} }); console.log('webhook wrong secret ->', wh.status);
  // method override / HEAD / OPTIONS on api
  for (const m of ['OPTIONS', 'HEAD', 'PUT', 'DELETE']) { const r = await raw('/api/barbers', { init: good, method: m }); console.log('method', m, '->', r.status, r.text.slice(0, 40)); }
  // roads: non-GET
  const rp = await raw('/api/roads?s=41.28&w=69.24&n=41.33&e=69.32&z=14', { init: good, method: 'POST', body: {} }); console.log('roads POST ->', rp.status);
})();
