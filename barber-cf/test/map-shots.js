// Xarita skrinshotlari: node test/map-shots.js [senariy...]  -> /tmp/shots/map-*.png
const { open, stubRoads, stubTilecheck, manyBarbers } = require('./map-lib');
const W = ms => new Promise(r => setTimeout(r, ms));
const only = process.argv.slice(2);
const run = (n, f) => (!only.length || only.includes(n)) ? f(n).catch(e => console.log(n, 'XATO', e.message)) : Promise.resolve();
const VP = { width: 390, height: 844 };

async function toMap(h, opt = {}) {
  const { page } = h;
  if (opt.many) await manyBarbers(page);
  if (opt.roads !== false) h.roadsLog = await stubRoads(page, opt.roadsOpt || {});
  if (opt.tilecheck) await stubTilecheck(page);
  if (opt.tilesFail) await page.route('**/tiles/**', r => r.abort());
  await page.evaluate(() => go('map'));
}
const pinClick = async (page, nth = 0) => {
  const pts = await page.evaluate(() => [...document.querySelectorAll('.mp-pin-b')].map(e => e.getBoundingClientRect()).filter(r => r.top > 250 && r.bottom < innerHeight - 330 && r.left > 10 && r.right < innerWidth - 70).map(r => [r.left + r.width / 2, r.top + r.height / 2]));
  if (!pts.length) { console.log('pin yo\'q'); return false }
  const p = pts[Math.min(nth, pts.length - 1)]; await page.touchscreen.tap(p[0], p[1]); return true;
};
const shot = async (h, n) => { await h.page.screenshot({ path: `/tmp/shots/map-${n}.png` }); console.log('shot', n, 'errors:', h.errors.slice(0, 3)); };

(async () => {
  // 1) raster (sintetik plitkalar)
  await run('raster', async n => {
    const h = await open({ viewport: VP }); await toMap(h); await W(2600); await shot(h, n);
    await pinClick(h.page); await W(1400); await shot(h, n + '-card');
    await h.page.click('#mst'); await W(700); await shot(h, n + '-styles'); await h.close();
  });
  // 2) raster ishlamaydi -> avtomatik vektor
  await run('fallback', async n => {
    const h = await open({ viewport: VP }); await toMap(h, { tilesFail: true, tilecheck: true }); await W(2500); await shot(h, n + '-early'); await W(5200); await shot(h, n); console.log('requests', (h.roadsLog || []).length); await h.close();
  });
  // 3) vektor, turli zoomlar
  await run('vector', async n => {
    const h = await open({ viewport: VP }); await toMap(h, { tilesFail: true }); await W(7200);
    for (const z of [12, 14, 16, 17, 18]) {
      await h.page.evaluate(z => S.mapObj.setView([41.3111, 69.2797], z, { animate: false }), z); await W(1500); await shot(h, `${n}-z${z}`);
    }
    await h.page.evaluate(() => S.mapObj.panBy([220, -140], { animate: false })); await W(1500); await shot(h, n + '-pan'); await h.close();
  });
  await run('size', async n => {
    for (const [w, hh] of [[320, 640], [430, 932]]) {
      const h = await open({ viewport: { width: w, height: hh } }); await toMap(h, { tilesFail: true, tilecheck: true, many: true }); await W(7600); await shot(h, `${n}-${w}-fb`);
      await h.page.evaluate(() => { const b = S.mapObj; b.setView([41.3111, 69.2797], 16, { animate: false }) }); await W(1200);
      await pinClick(h.page, 1); await W(1300); await shot(h, `${n}-${w}-card`); await h.close();
    }
  });
  await run('cluster', async n => {
    const h = await open({ viewport: VP }); await toMap(h, { many: true }); await W(2400);
    await h.page.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 14, { animate: false })); await W(1400); await shot(h, n + '-z14');
    await h.page.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1400); await shot(h, n + '-z16'); await h.close();
  });
  await run('search', async n => {
    const h = await open({ viewport: VP }); await toMap(h, { many: true }); await W(2200);
    await h.page.fill('#mq', 'bar'); await W(700); await shot(h, n + '-sugg');
    await h.page.fill('#mq', 'zzzz'); await W(900); await shot(h, n + '-empty');
    await h.page.fill('#mq', ''); await h.page.click('[data-f=top]'); await W(1200); await shot(h, n + '-top'); await h.close();
  });
  await run('mini', async n => {
    for (const [tag, o] of [['tiles', {}], ['vec', { tilesFail: true }], ['none', { tilesFail: true, roadsOpt: { fail: 502 } }]]) {
      const h = await open({ viewport: VP }); const p = h.page;
      if (o.tilesFail) await p.route('**/tiles/**', r => r.abort());
      await stubRoads(p, o.roadsOpt || {});
      await p.evaluate(() => push(() => Detail(1))); await W(1200);
      await p.evaluate(() => document.getElementById('dmap').scrollIntoView({ block: 'center' })); await W(tag === 'tiles' ? 1200 : 7000);
      await p.screenshot({ path: `/tmp/shots/map-${n}-${tag}.png` }); console.log('shot mini', tag, h.errors.slice(0, 3)); await h.close();
    }
  });
  await run('loading', async n => {
    const h = await open({ viewport: VP }); const p = h.page;
    await p.route('**/api/barbers?**', async r => { await W(2500); r.continue() });
    await p.route('**/tiles/**', async r => { await W(1800); const m = r.request().url().match(/tiles\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8e2d6"/><path d="M0 80H256M90 0V256" stroke="#fff" stroke-width="10"/></svg>' }) });
    await stubRoads(p); await p.evaluate(() => go('map')); await W(700); await shot(h, n + '-a'); await W(1200); await shot(h, n + '-b'); await h.close();
  });
  await run('verified', async n => {
    const h = await open({ viewport: VP }); await toMap(h, { many: true }); await W(2200);
    await h.page.fill('#mq', 'test'); await W(500); await h.page.press('#mq', 'Enter'); await W(1900); await shot(h, n);
    await h.page.click('#mst'); await W(600); await shot(h, n + '-panel'); await h.close();
  });
  await run('topcard', async n => {
    const h = await open({ viewport: VP, scale: 3 }); await toMap(h, { many: true }); await W(2200);
    await h.page.fill('#mq', 'Barber 5'); await W(500); await h.page.press('#mq', 'Enter'); await W(2000);
    await h.page.screenshot({ path: `/tmp/shots/map-${n}.png`, clip: { x: 0, y: 330, width: 390, height: 514 } });
    await h.page.screenshot({ path: `/tmp/shots/map-${n}-pin.png`, clip: { x: 90, y: 180, width: 220, height: 200 } });
    console.log('shot', n, h.errors); await h.close();
  });
  await run('styles2', async n => {
    for (const st of ['dark', 'sat']) {
      const h = await open({ viewport: VP }); await toMap(h, { many: true }); await W(2000);
      await h.page.click('#mst'); await W(400); await h.page.click(`[data-st=${st}]`); await W(1800); await h.page.mouse.click(300, 700); await W(500);
      await h.page.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1800); await shot(h, n + '-' + st); await h.close();
    }
  });
  await run('small', async n => {
    const h = await open({ viewport: { width: 320, height: 640 } }); await toMap(h, { many: true }); await W(2400);
    await h.page.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1400);
    const pts = await h.page.evaluate(() => [...document.querySelectorAll('.mp-pin-b')].map(e => e.getBoundingClientRect()).filter(r => r.top > 200 && r.bottom < innerHeight - 280 && r.left > 10 && r.right < innerWidth - 70).map(r => [r.left + r.width / 2, r.top + r.height / 2]));
    console.log('pins', pts.length); if (pts.length) await h.page.touchscreen.tap(pts[0][0], pts[0][1]); await W(1500); await shot(h, n + '-card');
    await h.page.click('#mst'); await W(600); await shot(h, n + '-panel'); await h.close();
  });
  await run('nolib', async n => {
    const h = await open({ viewport: VP }); await h.page.route('**/vendor/leaflet.js', r => r.abort());
    await h.page.evaluate(() => { window.__L = typeof L; });
    // Leaflet allaqachon yuklangan: L ni olib tashlab MapView ni chaqiramiz
    await h.page.evaluate(() => { window.L = undefined; try { delete window.L } catch (e) {} });
    const t = await h.page.evaluate(() => typeof L); console.log('typeof L =', t);
    await h.page.evaluate(() => go('map')); await W(1800); await shot(h, n); await h.close();
  });
})();
