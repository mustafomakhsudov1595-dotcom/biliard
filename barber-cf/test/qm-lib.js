// qm: xarita sinov yordamchilari (real Worker + stub). Foydalanuvchi id: 3300-3399.
// QM=scratch -> o'zimning Worker (8788) + stub (8798) juftligim; aks holda umumiy dev server (8787) + stub (8799)
if (process.env.QM === 'scratch') process.env.BASE = 'http://127.0.0.1:8788';
const { open, api, initData, BASE } = require('./lib');
const STUB = process.env.QM === 'scratch' ? 'http://127.0.0.1:8798' : 'http://127.0.0.1:8799';
const ctl = async (b) => (await fetch(STUB + '/ctl', { method: 'POST', body: JSON.stringify(b) })).json();
const reset = async () => { await fetch(STUB + '/ctl/reset'); await fetch(STUB + '/stats/reset'); };
const stats = async () => (await fetch(STUB + '/stats')).json();
const U = (n = 0) => ({ id: 3300 + n, first_name: 'QM' + n, last_name: 'Tester', language_code: 'uz' });
const get = async (path, user = U(0)) => { const t0 = Date.now(); const r = await fetch(BASE + '/api' + path, { headers: { 'X-Init-Data': initData(user) } }); const txt = await r.text(); return { status: r.status, headers: Object.fromEntries(r.headers), text: txt, ms: Date.now() - t0 }; };
const W = ms => new Promise(r => setTimeout(r, ms));
const shot = async (h, n) => { await h.page.screenshot({ path: `/tmp/shots/qm-${n}.png` }); console.log('shot', n, h.errors.length ? 'ERR ' + JSON.stringify(h.errors.slice(0, 3)) : ''); };
// real Worker: tiles:false -> /tiles/** to'g'ridan-to'g'ri Worker + stub'ga ketadi
// uniq: xaritani tasodifiy joyga qo'yamiz — Worker'ning lokal Cache API'si (dev'da ishlaydi) oldingi testlardan plitkalarni qaytarib yubormasin
const openMap = async (o = {}) => {
  const h = await open({ user: U(o.u || 0), tiles: false, ...o });
  if (o.at) await h.page.evaluate(([a, b, c]) => { MP.last = { c: [a, b], z: c, sel: null, filt: 'all', q: '', t: Date.now() }; }, o.at);
  else if (o.uniq !== false) { const wide = !!o.wide, la = wide ? 38 + Math.random() * 8 : 41.15 + Math.random() * 0.3, ln = wide ? 58 + Math.random() * 16 : 69.05 + Math.random() * 0.45, z = o.z || (wide ? 14 : 13); await h.page.evaluate(([a, b, c]) => { MP.last = { c: [a, b], z: c, sel: null, filt: 'all', q: '', t: Date.now() }; }, [la, ln, z]); }
  if (o.pre) await o.pre(h);
  if (!o.stay) await h.page.evaluate(() => go('map'));
  return h;
};
module.exports = { open, api, initData, BASE, STUB, ctl, reset, stats, U, get, W, shot, openMap };
