// AUDIT2 map backend abuse: node test/audit2-map.js (BASE default :8787, worker with TILE_STUB/OVERPASS_URL stubs)
const { U, call, raw, BASE } = require('./audit-lib');
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 300)); };
const hit = async (p, h = {}, m = 'GET') => { const r = await fetch(BASE + p, { method: m, headers: h }); const b = await r.arrayBuffer(); return { s: r.status, h: r.headers, n: b.byteLength, t: new TextDecoder().decode(b.slice(0, 200)) }; };
(async () => {
  const RU = U(9301, { language_code: 'ru' }), UZ = U(9302);
  // roads validation
  const Q = '/roads?s=41.30&w=69.27&n=41.32&e=69.29&z=14';
  for (const [l, q, code] of [['ok', Q, 200], ['huge bbox', '/roads?s=30&w=60&n=45&e=75', 400], ['outside region', '/roads?s=10&w=10&n=10.01&e=10.01', 400], ['NaN', '/roads?s=a&w=b&n=c&e=d', 400], ['inverted', '/roads?s=41.4&w=69.3&n=41.3&e=69.2', 400], ['zoom NaN', Q.replace('z=14', 'z=x'), 400], ['zoom 1e9', Q.replace('z=14', 'z=1e9'), 200], ['Infinity', '/roads?s=-Infinity&w=0&n=Infinity&e=1', 400], ['tiny', '/roads?s=41.3&w=69.3&n=41.3000001&e=69.3000001', 200], ['neg zoom', Q.replace('z=14', 'z=-5'), 200]]) {
    const r = await call(q, undefined, UZ); P(r.status === code, `roads ${l} -> ${r.status} (want ${code})`, r.body && r.body.error);
  }
  // ru error localization of roads errors
  for (const q of ['/roads?s=a&w=b&n=c&e=d', '/roads?s=30&w=60&n=45&e=75', '/roads?s=10&w=10&n=10.01&e=10.01', '/roads?s=41.4&w=69.3&n=41.3&e=69.2']) {
    const r = await call(q, undefined, RU); P(r.body && /[А-Яа-я]/.test(r.body.error || ''), `roads error shown to ru user is Russian: "${r.body && r.body.error}"`);
  }
  for (const m of ['POST', 'PUT', 'DELETE']) { const r = await raw('/api/roads?s=1', { user: UZ, method: m, body: m === 'POST' ? {} : undefined }); P(r.status === 405 || r.status === 404, `roads ${m} -> ${r.status}`); }
  let r = await raw('/api/roads?s=41.3&w=69.2&n=41.31&e=69.21', { init: null }); P(r.status === 401, 'roads unauth -> 401', r.status);
  r = await raw('/api/tilecheck', { init: null }); P(r.status === 401, 'tilecheck unauth -> 401', r.status);
  // roads rate limit (distinct new cells)
  let codes = {}; const base = 41.0;
  for (let i = 0; i < 12; i++) { const s = 40 + i * 0.12, rr = await call(`/roads?s=${s}&w=69.1&n=${s + 0.1}&e=69.2&z=14`, undefined, U(9303)); codes[rr.status] = (codes[rr.status] || 0) + 1; }
  console.log('info roads 12 distinct big bboxes ->', JSON.stringify(codes));
  // tiles
  for (const [l, p, code] of [['ok', '/tiles/voyager/12/2836/1537', 200], ['z21', '/tiles/voyager/21/1/1', 404], ['x>=n', '/tiles/voyager/3/8/1', 404], ['z7 outside region', '/tiles/voyager/7/0/0', 404], ['bad style', '/tiles/foo/1/1/1', 404], ['leading zeros', '/tiles/voyager/012/002836/001537', 200], ['@2x', '/tiles/voyager/12/2836/1537@2x', 200], ['huge digits', '/tiles/voyager/1/99999999999999999999/1', 404], ['path traversal', '/tiles/voyager/1/1/1/../../..', 404], ['encoded slash', '/tiles/voyager%2f1/1/1', 404], ['query junk', '/tiles/voyager/12/2836/1537?b=1&x=' + 'a'.repeat(5000), 200]]) {
    const t = await hit(p); P(t.s === code, `tile ${l} -> ${t.s} (want ${code})`, t.t);
  }
  let t = await hit('/tiles/voyager/12/2836/1537', { 'sec-fetch-site': 'cross-site' }); P(t.s === 403, 'cross-site tile blocked', t.s);
  t = await hit('/tiles/voyager/12/2836/1537', {}, 'HEAD'); P(t.s === 200 && t.n === 0, 'HEAD tile', t.s);
  t = await hit('/tiles/voyager/12/2836/1537', {}, 'POST'); P(t.s === 405, 'POST tile 405', t.s);
  // unauthenticated + unlimited distinct tiles / cache-busting
  const t0 = Date.now(); const res = await Promise.all(Array.from({ length: 60 }, (_, i) => hit(`/tiles/voyager/16/${45378 + i}/${24580 + i}?b=1`)));
  const c = {}; res.forEach(x => c[x.s] = (c[x.s] || 0) + 1);
  P(!(c[200] > 40), `60 distinct z16 tiles with ?b=1, no auth, no rate limit: ${JSON.stringify(c)} in ${Date.now() - t0}ms (open unauthenticated tile proxy; ?b=1 bypasses circuit breaker/neg-cache)`);
  console.log(bad ? `\n${bad} BAD` : '\nALL OK'); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
