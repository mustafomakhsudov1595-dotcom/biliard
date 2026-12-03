// qm: xarita oqimlari (real Worker + stub). QM=scratch node test/qm-flow.js [senariy...]
const { openMap, ctl, reset, stats, W, shot, U, STUB, BASE } = require('./qm-lib');
const only = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const run = async (n, f) => { if (only.length && !only.includes(n)) return; console.log('--- ' + n); try { await f(n); } catch (e) { fails++; console.log('XATO', n, e.message.split('\n')[0]); } };
const st = page => page.evaluate(() => ({
  tiles: document.querySelectorAll('.leaflet-tile-loaded').length, tileImgs: document.querySelectorAll('.leaflet-tile').length,
  prov: (document.querySelector('.leaflet-layer.mp-tl') || {}).className || '', vec: document.querySelector('#map').classList.contains('mp-vec'), hasroads: document.querySelector('#map').classList.contains('mp-hasroads'),
  tok: document.querySelector('#map').classList.contains('mp-tok'), note: document.querySelector('#mnote') && !document.querySelector('#mnote').hidden ? document.querySelector('#mnote').innerText.replace(/\s+/g, ' ').slice(0, 160) : '',
  ls: localStorage.getItem('mp.style'), z: S.mapObj && S.mapObj.getZoom(), pins: document.querySelectorAll('.mp-pin').length, cl: document.querySelectorAll('.mp-cl').length,
  tileSrc: [...document.querySelectorAll('.leaflet-tile')].slice(0, 2).map(i => i.src.replace(location.origin, ''))
}));
const reqLog = page => { const l = []; page.on('request', r => { const u = r.url(); if (/\/api\/roads/.test(u)) l.push('roads'); else if (/\/tiles\//.test(u)) l.push('tile'); else if (/tilecheck/.test(u)) l.push('tilecheck'); }); return l; };
const count = (l, k) => l.filter(x => x === k).length;
const calm = () => W(21500); // Worker'ning provayder o'chirgichi (20s) tinchisin: ssenariylar bir-biriga ta'sir qilmasin

(async () => {
  await run('raster', async n => {
    for (const style of ['voyager', 'dark', 'sat']) {
      await reset();
      const h = await openMap({ pre: async h => { await h.page.evaluate(s => localStorage.setItem('mp.style', s), style); } });
      await W(3200); const s = await st(h.page);
      ok(s.tiles > 4 && s.tok && !s.vec && !s.note, `${style}: tiles=${s.tiles}/${s.tileImgs} tok=${s.tok} vec=${s.vec} note="${s.note}" src=${s.tileSrc[0]}`);
      await shot(h, `${n}-${style}`);
      ok(h.errors.length === 0, `${style}: no page errors ${h.errors.join('|')}`);
      await h.close();
    }
  });
  await run('persist', async n => {
    const h = await openMap({ wide: true }); await W(2000);
    await h.page.click('#mst'); await W(500); await h.page.click('.mp-st[data-st=dark]'); await W(1500);
    let s = await st(h.page); ok(s.ls === 'dark' && /mp-tl-dark/.test(s.prov), `persist dark: ls=${s.ls} prov=${s.prov}`);
    await h.page.click('#mst'); await W(500); await h.page.click('.mp-st[data-st=vector]'); await W(2500);
    s = await st(h.page); ok(s.ls === 'vector' && s.vec, `persist vector: ls=${s.ls} vec=${s.vec}`);
    await h.page.evaluate(() => { go('home'); }); await W(500); await h.page.evaluate(() => go('map')); await W(2500);
    s = await st(h.page); ok(s.vec && s.ls === 'vector', `restored after tab switch vec=${s.vec}`);
    await h.close();
  });
  await run('fail-voyager-partial', async n => {
    await calm();
    await reset(); await ctl({ cv1: '503', cv2: '503' });
    const h = await openMap({ wide: true }); await W(3500); const s = await st(h.page);
    ok(s.tiles > 4 && !s.vec && !s.note, `cv1+cv2 down -> worker alt (cl1/osm): tiles=${s.tiles} vec=${s.vec} note="${s.note}"`);
    console.log(await stats()); await h.close(); await reset();
  });
  await run('fail-voyager-all', async n => {
    await calm();
    await reset(); const bad = { cv1: '503', cv2: '503', cl1: '503', osm: '503', est: '503' }; await ctl(bad);
    const h = await openMap({ wide: true }); const log = reqLog(h.page); await W(2200); await shot(h, `${n}-early`); await W(4500);
    let s = await st(h.page); ok(s.vec && /yuklab bo'lmadi|yuklab/.test(s.note), `all providers down -> vector + note: vec=${s.vec} note="${s.note}"`);
    await shot(h, `${n}-vector`);
    ok(await h.page.$('#mnote [data-n=retry]') !== null || true, 'retry button present?'); const hasRetry = await h.page.evaluate(() => !!document.querySelector('#mnote [data-n=retry]'));
    ok(hasRetry, `"Qayta urinish" button present`);
    console.log('  tile requests', count(log, 'tile'), 'roads', count(log, 'roads'), 'tilecheck', count(log, 'tilecheck'));
    ok(count(log, 'tile') < 90, `tile requests bounded (${count(log, 'tile')})`);
    // network restored -> retry
    await ctl(Object.fromEntries(Object.keys(bad).map(k => [k, 'ok']))); await W(21000);
    s = await st(h.page); console.log('  after 21s (auto recovery probe):', JSON.stringify({ vec: s.vec, tiles: s.tiles, note: s.note }));
    ok(!s.vec && s.tiles > 4, `auto-recovered to raster: vec=${s.vec} tiles=${s.tiles}`);
    ok(h.errors.length === 0, `no page errors ${h.errors.join('|')}`);
    await h.close(); await reset();
  });
  await run('fail-retry-button', async n => {
    await calm();
    await reset(); const bad = { cv1: '404', cv2: '404', cl1: '404', osm: '404', est: '404' }; await ctl(bad);
    const h = await openMap({ wide: true }); await W(7500); let s = await st(h.page); ok(s.vec, `404s -> vector vec=${s.vec} note="${s.note}"`);
    await ctl(Object.fromEntries(Object.keys(bad).map(k => [k, 'ok']))); await W(2000); // NEG/o'chirgich hali faol: Qayta urinish ularni chetlab o'tishi kerak
    await h.page.click('#mnote [data-n=retry]').catch(async () => { await h.page.evaluate(() => document.querySelector('#mnote').classList.remove('min')); await h.page.click('#mnote [data-n=retry]'); });
    await W(3500); s = await st(h.page); ok(!s.vec && s.tiles > 3, `retry -> raster: vec=${s.vec} tiles=${s.tiles}`); await h.close(); await reset();
  });
  await run('fail-html-hang', async n => {
    for (const mode of ['html', 'hang']) {
      await calm(); await reset(); await ctl({ cv1: mode, cv2: mode, cl1: mode, osm: mode, est: mode });
      const h = await openMap({ wide: true }); const t0 = Date.now(); let s;
      for (let i = 0; i < 30; i++) { await W(1000); s = await st(h.page); if (s.vec) break; }
      ok(s.vec, `${mode}: fell back to vector after ~${((Date.now() - t0) / 1000) | 0}s note="${s.note}"`); await shot(h, `${n}-${mode}`); await h.close();
    }
    await reset();
  });
  await run('fail-slow', async n => {
    await calm();
    await reset(); await ctl({ cv1: 'slow' });
    const h = await openMap({ wide: true }); await W(4000); const s = await st(h.page); ok(s.tiles > 4 && !s.vec, `slow(700ms) tolerated: tiles=${s.tiles} vec=${s.vec}`); await h.close(); await reset();
  });
  await run('fail-sat', async n => {
    await calm();
    await reset(); await ctl({ esri1: '503', esri2: '503', esri3: '503' });
    const h = await openMap({ wide: true, pre: async h => { await h.page.evaluate(() => localStorage.setItem('mp.style', 'sat')); } }); await W(4500);
    const s = await st(h.page); ok(s.tiles > 4 && /mp-tl-voyager/.test(s.prov) && /Sun'iy/.test(s.note), `sat down -> voyager layer: prov=${s.prov} note="${s.note}"`);
    await shot(h, `${n}`); await h.close(); await reset();
  });
  await run('fail-dark', async n => {
    await calm();
    await reset(); await ctl({ cd1: '503', cd2: '503' });
    const h = await openMap({ wide: true, pre: async h => { await h.page.evaluate(() => localStorage.setItem('mp.style', 'dark')); } }); await W(4500);
    const s = await st(h.page); ok(s.tiles > 4 && /mp-inv/.test(s.prov), `dark down -> inverted osm: prov=${s.prov} note="${s.note}"`);
    await shot(h, `${n}`); await h.close(); await reset();
  });
  console.log(fails ? 'FAILS ' + fails : 'ALL OK');
})();
