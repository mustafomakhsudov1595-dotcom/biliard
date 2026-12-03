// Xarita testi uchun yordamchilar: sintetik /api/roads (DESIGN.md 7 shartnomasi), plitka muvaffaqiyatsizligi, ko'p barber.
const { open } = require('./lib');

const CLS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'service', 'path'];
const minClassIdx = z => (z <= 12 ? 2 : z <= 14 ? 4 : z <= 16 ? 6 : 7); // z<=12: motorway..primary; 13-14: ..tertiary; 15-16: ..service; >=17: +path

// Absolyut koordinatalarga bog'langan (shuning uchun qo'shni bo'laklar uzluksiz) ko'cha to'ri + diagonal prospektlar + daryo + park
function synth(s, w, n, e, z, dense = 1) {
  const roads = [], water = [], parks = [];
  const lim = minClassIdx(z);
  const step = (z <= 12 ? 0.02 : z <= 14 ? 0.006 : 0.0025) / dense;
  const names = ["Amir Temur ko'chasi", 'Navoiy ko\'chasi', 'Shota Rustaveli', 'Bobur ko\'chasi', 'Mustaqillik', 'Yunusobod', 'Chilonzor', 'Mirzo Ulugbek', 'Buyuk Ipak Yo\'li', 'Furqat', 'Amir Temur', 'Oybek'];
  const clip = (pts) => pts.filter(p => p[0] >= s - 0.001 && p[0] <= n + 0.001 && p[1] >= w - 0.001 && p[1] <= e + 0.001);
  // gorizontal (lat) chiziqlar
  let k = 0;
  for (let lat = Math.floor(s / step) * step; lat <= n; lat += step, k++) {
    const idx = Math.round(lat / step);
    const c = idx % 12 === 0 ? 'primary' : idx % 6 === 0 ? 'secondary' : idx % 3 === 0 ? 'tertiary' : idx % 2 ? 'residential' : 'service';
    if (CLS.indexOf(c) > lim) continue;
    const pts = []; for (let lng = w; lng <= e + 1e-9; lng += (e - w) / 24) pts.push([+(lat + Math.sin(lng * 400) * step * 0.04).toFixed(5), +lng.toFixed(5)]);
    roads.push({ c, n: c === 'primary' || c === 'secondary' ? names[Math.abs(idx) % names.length] : (c === 'tertiary' ? names[(Math.abs(idx) + 3) % names.length] : undefined), p: pts });
  }
  for (let lng = Math.floor(w / step) * step; lng <= e; lng += step) {
    const idx = Math.round(lng / step);
    const c = idx % 10 === 0 ? 'primary' : idx % 5 === 0 ? 'secondary' : idx % 3 === 0 ? 'tertiary' : idx % 2 ? 'residential' : 'service';
    if (CLS.indexOf(c) > lim) continue;
    const pts = []; for (let lat = s; lat <= n + 1e-9; lat += (n - s) / 24) pts.push([+lat.toFixed(5), +(lng + Math.sin(lat * 400) * step * 0.04).toFixed(5)]);
    roads.push({ c, n: c === 'primary' || c === 'secondary' ? names[(Math.abs(idx) + 5) % names.length] : undefined, p: pts });
  }
  // diagonal prospektlar: lat = 41.31 + 0.9*(lng-69.28) va boshqa
  const diag = [[41.31, 69.28, 0.9, 'trunk', 'Buyuk Ipak Yo\'li'], [41.31, 69.26, -0.55, 'primary', 'Shahrisabz ko\'chasi'], [41.29, 69.3, 0.35, 'motorway', 'Halqa yo\'l']];
  diag.forEach(([la, lo, m, c, nm]) => {
    if (CLS.indexOf(c) > lim) return;
    const pts = []; for (let lng = w; lng <= e + 1e-9; lng += (e - w) / 40) { const lat = la + m * (lng - lo) + Math.sin(lng * 260) * 0.0012; if (lat >= s && lat <= n) pts.push([+lat.toFixed(5), +lng.toFixed(5)]); }
    if (pts.length > 1) roads.push({ c, n: nm, p: pts });
  });
  // daryo (ochiq chiziq) — Anhor kabi
  const river = []; for (let lng = w; lng <= e + 1e-9; lng += (e - w) / 40) { const lat = 41.325 + Math.sin(lng * 180) * 0.012 - (lng - 69.28) * 0.15; if (lat >= s && lat <= n) river.push([+lat.toFixed(5), +lng.toFixed(5)]); }
  if (river.length > 1) water.push(river);
  // ko'l (yopiq poligon)
  const lake = []; for (let a = 0; a <= 360; a += 20) lake.push([+(41.298 + Math.sin(a * Math.PI / 180) * 0.006).toFixed(5), +(69.318 + Math.cos(a * Math.PI / 180) * 0.009).toFixed(5)]);
  if (lake.some(p => p[0] >= s && p[0] <= n && p[1] >= w && p[1] <= e)) water.push(lake);
  // parklar (to'rtburchaklar)
  [[41.314, 69.268, 0.006, 0.01], [41.305, 69.29, 0.005, 0.008], [41.33, 69.25, 0.008, 0.012], [41.3, 69.26, 0.004, 0.006]].forEach(([la, lo, h, ww]) => {
    const r = [[la, lo], [la, lo + ww], [la + h, lo + ww], [la + h, lo], [la, lo]];
    if (r.some(p => p[0] >= s && p[0] <= n && p[1] >= w && p[1] <= e)) parks.push(r);
  });
  return { v: 1, bbox: [s, w, n, e], roads, water, parks };
}

async function stubRoads(page, opt = {}) {
  const log = [];
  await page.route('**/api/roads**', r => {
    const u = new URL(r.request().url()), q = Object.fromEntries(u.searchParams);
    log.push(q);
    if (opt.fail) return r.fulfill({ status: opt.fail, contentType: 'application/json', body: JSON.stringify({ error: 'Overpass javob bermadi' }) });
    const j = synth(+q.s, +q.w, +q.n, +q.e, +q.z, opt.dense || 1);
    setTimeout(() => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }), opt.delay || 40);
  });
  return log;
}

// /api/tilecheck stubi (diagnostika)
async function stubTilecheck(page, body) {
  await page.route('**/api/tilecheck**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body || { voyager: { ok: false, status: 502, ms: 812 }, dark: { ok: true, status: 200, ms: 140 }, osm: { ok: true, status: 200, ms: 210 }, sat: { ok: true, status: 200, ms: 320 }, overpass: { ok: true, status: 200, ms: 640 } }) }));
}

// Ko'p barber (klaster testi uchun): /api/barbers javobini kengaytiradi
async function manyBarbers(page, extra = 8) {
  await page.route('**/api/barbers?**', async r => {
    const res = await r.fetch(); const j = await res.json();
    const base = j[0] || { id: 1, name: 'A', lat: 41.3111, lng: 69.2797 };
    for (let i = 0; i < extra; i++) j.push({ ...base, id: 100 + i, name: 'Mehmon Barber ' + (i + 1), shop: 'Salon ' + (i + 1), lat: 41.3111 + (i % 3) * 0.0018 + 0.001, lng: 69.2797 + Math.floor(i / 3) * 0.0022 - 0.002, photo: null, open_now: i % 2 === 0, promoted: i === 4, rating: 4 + (i % 10) / 10, reviews: 10 + i, distance: 0.1 + i * 0.05 });
    r.fulfill({ response: res, body: JSON.stringify(j) });
  });
}

async function openMap(opts = {}) {
  const { stub = true, roads = {}, preRoute, ...rest } = opts;
  const h = await open({ ...rest });
  return h;
}
module.exports = { synth, stubRoads, stubTilecheck, manyBarbers, openMap, open };
