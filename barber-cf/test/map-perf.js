// Xarita unumdorligi + tashqi domenlar tekshiruvi: node test/map-perf.js
const { open, stubRoads } = require('./map-lib');
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const h = await open({ viewport: { width: 390, height: 844 } }), p = h.page;
  const hosts = new Set(); p.on('request', r => { try { const u = new URL(r.url()); if (u.protocol.startsWith('http')) hosts.add(u.host) } catch (e) {} });
  const log = await stubRoads(p, { dense: +(process.env.DENSE||4) });
  await p.route('**/tiles/**', r => r.abort());
  await p.evaluate(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] }) } catch (e) {} });
  await p.evaluate(() => go('map')); await W(9000);
  let pts = 0; const sz = await p.evaluate(() => { let n = 0, np = 0; MP.vcache.forEach(c => { n++; c.j.roads.forEach(r => np += r.p.length) }); return [n, np] });
  console.log('chunks cached', sz[0], 'points', sz[1]);
  await p.evaluate(() => { window.__lt.length = 0; S.mapObj.setView([41.3111, 69.2797], 16, { animate: false }) }); await W(2500);
  console.log('z16 after setView: longtasks', await p.evaluate(() => window.__lt), 'requests', log.length);
  const t0 = Date.now();
  for (let i = 0; i < 8; i++) { await p.evaluate(() => S.mapObj.panBy([140, 60], { animate: false })); await W(700) }
  console.log('8 pans done in', Date.now() - t0, 'ms; longtasks', await p.evaluate(() => window.__lt));
  const info = await p.evaluate(() => { const c = document.querySelectorAll('.mp-rl').length; let n = 0, np = 0; MP.vcache.forEach(x => { n++; x.j.roads.forEach(r => np += r.p.length) }); return { labels: c, chunks: n, pts: np, canvases: document.querySelectorAll('#map canvas').length } });
  console.log(info);
  await p.evaluate(() => { window.__lt.length = 0; S.mapObj.setZoom(17) }); await W(2500);
  console.log('zoom 17 longtasks', await p.evaluate(() => window.__lt));
  console.log('hosts contacted:', [...hosts].join(', '));
  console.log('errors', h.errors);
  await h.close();
})();
