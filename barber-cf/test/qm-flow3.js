// qm: xarita oqimlari 3 (so'rovlar hisobi, unumdorlik, mini xarita, o'lchamlar). QM=scratch node test/qm-flow3.js [senariy...]
const { openMap, open, ctl, reset, stats, W, shot, U, STUB, BASE, api } = require('./qm-lib');
const only = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const run = async (n, f) => { if (only.length && !only.includes(n)) return; console.log('--- ' + n); try { await f(n); } catch (e) { fails++; console.log('XATO', n, (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); } };
const reqLog = page => { const l = []; page.on('request', r => { const u = r.url(); if (/\/api\/roads/.test(u)) l.push('roads'); else if (/\/tiles\//.test(u)) l.push('tile'); }); return l; };
const cnt = (l, k) => l.filter(x => x === k).length;
const setView = (page, lat, lng, z) => page.evaluate(([a, b, c]) => { S.mapObj.setView([a, b], c, { animate: false }); }, [lat, lng, z]);
const cdps = new WeakMap();
const drag = async (page, dx, dy) => { // haqiqiy sensorli surish (CDP Input.dispatchTouchEvent)
  let c = cdps.get(page); if (!c) { c = await page.context().newCDPSession(page); cdps.set(page, c); }
  const x0 = 195, y0 = 560, t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await t('touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await t('touchMove', x0 + dx * i / 8, y0 + dy * i / 8); await W(16); } await t('touchEnd');
};
const center = page => page.evaluate(() => { const c = S.mapObj.getCenter(); return [c.lat, c.lng]; });
const heap = async cdp => { await cdp.send('HeapProfiler.collectGarbage'); const m = await cdp.send('Performance.getMetrics'); const g = n => (m.metrics.find(x => x.name === n) || {}).value; return { heap: g('JSHeapUsedSize') / 1048576, nodes: g('Nodes'), task: g('TaskDuration') }; };

(async () => {
  await run('storm', async n => {
    for (const style of ['voyager', 'vector']) {
      await reset();
      const h = await openMap({ pre: async h => { await h.ctx.clearPermissions(); await h.page.evaluate(s => localStorage.setItem('mp.style', s), style); }, z: 15 }); const log = reqLog(h.page); await W(3500);
      const base = { t: cnt(log, 'tile'), r: cnt(log, 'roads') };
      let cp = await center(h.page), moved = 0; for (let i = 0; i < 12; i++) { await drag(h.page, (i % 2 ? 1 : -1) * 120, (i % 3 - 1) * 90); await W(150); const cn = await center(h.page); moved += Math.hypot(cn[0] - cp[0], cn[1] - cp[1]); cp = cn; }
      await W(2500); const afterDrags = { t: cnt(log, 'tile') - base.t, r: cnt(log, 'roads') - base.r };
      for (const dz of [1, -1, 1, 1, -1]) { await h.page.evaluate(d => { S.mapObj.setZoom(S.mapObj.getZoom() + d, { animate: false }); }, dz); await W(250); }
      await W(2500); const afterZoom = { t: cnt(log, 'tile') - base.t - afterDrags.t, r: cnt(log, 'roads') - base.r - afterDrags.r };
      const info = await h.page.evaluate(() => ({ z: S.mapObj.getZoom(), cells: MP.vcache.size }));
      console.log(`  ${style}: initial tile=${base.t} roads=${base.r} | 12 drags: tile+${afterDrags.t} roads+${afterDrags.r} | 5 zooms: tile+${afterZoom.t} roads+${afterZoom.r} | z=${info.z} vcache=${info.cells}`, JSON.stringify(await stats()));
      ok(moved > 0.0005, `${style}: touch drags really moved the map (d=${moved.toFixed(5)} deg)`);
      ok(afterDrags.t < 160 && afterDrags.r < 120, `${style}: no request storm (drags tile+${afterDrags.t} roads+${afterDrags.r})`);
      ok(afterZoom.t < 120 && afterZoom.r < 120, `${style}: no request storm on zoom (tile+${afterZoom.t} roads+${afterZoom.r})`);
      await shot(h, `${n}-${style}`); ok(h.errors.length === 0, 'no errors ' + h.errors.join('|')); await h.close();
    }
  });

  await run('perf', async n => {
    // zich hudud (stub: lat 43-44 -> ~hajm limiti) va realistik shahar; vektor rejimda uzluksiz pan
    for (const [label, la, ln, z] of [['city z16', 41.3111, 69.2797, 16], ['dense z17', 43.4, 69.3, 17]]) {
      await reset();
      const h = await openMap({ pre: async h => { await h.ctx.clearPermissions(); await h.page.evaluate(s => localStorage.setItem('mp.style', s), 'vector'); }, at: [la, ln, z] });
      await h.page.evaluate(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (e) { } });
      const cdp = await h.page.context().newCDPSession(h.page); await cdp.send('Performance.enable');
      await W(3500); const zc = await h.page.evaluate(() => S.mapObj.getZoom()); ok(zc === z, `${label}: started at z${zc}`); const h0 = await heap(cdp);
      const cA = await center(h.page);
      for (let i = 0; i < 40; i++) { const a = -0.5 + i / 40 * 1.0; await h.page.evaluate(([x, y]) => { S.mapObj.panBy([x, y], { animate: false }); }, [Math.cos(a) * 170, -Math.sin(a) * 120 - 40]); await W(150); }
      await W(2500); const h1 = await heap(cdp);
      const cB = await center(h.page); const dist = Math.hypot(cB[0] - cA[0], cB[1] - cA[1]);
      const lt = await h.page.evaluate(() => window.__lt); const big = lt.filter(x => x > 100);
      const cells = await h.page.evaluate(() => MP.vcache.size);
      console.log(`  ${label}: heap ${h0.heap.toFixed(1)} -> ${h1.heap.toFixed(1)} MB, DOM nodes ${h0.nodes} -> ${h1.nodes}, longtasks=${lt.length} (>100ms: ${big.length}, max ${Math.max(0, ...lt)}ms), vcache=${cells}, panned ${dist.toFixed(3)} deg, upstream ${JSON.stringify(await stats())}`);
      ok(dist > 0.03, `${label}: panned a real distance (${dist.toFixed(3)} deg)`);
      ok(h1.heap - h0.heap < 60 && cells <= 90, `${label}: memory bounded (+${(h1.heap - h0.heap).toFixed(1)} MB, cells=${cells})`);
      ok(big.length <= 6, `${label}: few long tasks >100ms (${big.length})`);
      await shot(h, `${n}-${label.replace(/\W/g, '')}`); ok(h.errors.length === 0, 'no errors ' + h.errors.join('|')); await h.close();
    }
  });

  await run('mini', async n => {
    await reset();
    const list = await api('/barbers', undefined, U(5)); const b = (list.body || []).find(x => x.lat != null) || { id: 1 };
    for (const mode of ['raster', 'vector', 'notiles-novec']) {
      await reset();
      const h = await open({ user: U(5), tiles: false, viewport: { width: 390, height: 844 } });
      if (mode === 'vector') await h.page.evaluate(() => localStorage.setItem('mp.style', 'vector'));
      if (mode === 'notiles-novec') { await h.page.route('**/tiles/**', r => r.fulfill({ status: 502, contentType: 'text/plain', body: 'x' })); await h.page.route('**/api/roads**', r => r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"x"}' })); }
      await h.page.evaluate(id => { MP.last = null; push(() => Detail(id)); }, b.id); await W(mode === 'notiles-novec' ? 11500 : 3500);
      const info = await h.page.evaluate(() => { const el = document.querySelector('#dmap'); const r = el && el.getBoundingClientRect(); return { has: !!el, w: r && r.width, h: r && r.height, tiles: document.querySelectorAll('#dmap .leaflet-tile-loaded').length, vec: !!(el && el.querySelector('canvas')), go: !!(el && el.querySelector('.mp-mini-go')), cls: el && el.className }; });
      console.log('  ', mode, JSON.stringify(info));
      ok(info.has && info.go && (mode === 'raster' ? info.tiles > 0 : mode === 'vector' ? info.vec : info.tiles === 0), `mini ${mode}`);
      await h.page.evaluate(() => { const e = document.querySelector('#dmap'); if (e) e.scrollIntoView({ block: 'center' }); }); await W(500);
      await shot(h, `${n}-${mode}`); ok(h.errors.length === 0, 'no errors ' + h.errors.join('|')); await h.close();
    }
    await reset();
  });

  await run('sizes', async n => {
    for (const [w, hh] of [[320, 640], [360, 780], [390, 844], [430, 932], [844, 390]]) {
      await reset();
      const h = await openMap({ viewport: { width: w, height: hh } }); await W(3000);
      await h.page.evaluate(() => { S.mapObj.setView([41.3111, 69.2797], 16, { animate: false }); }); await W(1800);
      const pt = await h.page.evaluate(() => { const r = [...document.querySelectorAll('.mp-pin-b')].map(e => e.getBoundingClientRect()).filter(r => r.top > 150 && r.bottom < innerHeight - 280 && r.left > 10 && r.right < innerWidth - 70)[0]; return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; });
      if (pt) { await h.page.touchscreen.tap(pt[0], pt[1]); await W(1400); }
      const ov = await h.page.evaluate(() => ({ sx: document.documentElement.scrollWidth > innerWidth + 1, bars: [...document.querySelectorAll('.mp-top, .mp-card, .mp-fabs, #mnote')].map(e => { const r = e.getBoundingClientRect(); return r.width ? [e.className.split(' ')[0], Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)] : null; }).filter(Boolean) }));
      ok(!ov.sx, `${w}x${hh}: no horizontal scroll`); console.log('  ', JSON.stringify(ov.bars));
      await shot(h, `${n}-${w}x${hh}`); ok(h.errors.length === 0, 'no errors ' + h.errors.join('|')); await h.close();
    }
  });
  console.log(fails ? 'FAILS ' + fails : 'ALL OK');
})();
