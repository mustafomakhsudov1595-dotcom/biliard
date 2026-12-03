// Xarita funksional testi (assertlar bilan): node test/map-flow.js [senariy...]
const { open, stubRoads, stubTilecheck, manyBarbers } = require('./map-lib');
const W = ms => new Promise(r => setTimeout(r, ms));
const only = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? '  PASS ' : '  FAIL ') + m); if (!c) fails++; };
const run = async (n, f) => { if (only.length && !only.includes(n)) return; console.log('# ' + n); try { await f() } catch (e) { fails++; console.log('  FAIL (exception) ' + e.message) } };
const VP = { width: 390, height: 844 };
const cls = (p, sel) => p.evaluate(s => (document.querySelector(s) || {}).className || '', sel);
const vecOn = p => p.evaluate(() => document.getElementById('map').classList.contains('mp-vec'));
const tokOn = p => p.evaluate(() => document.getElementById('map').classList.contains('mp-tok'));
async function pinTap(p, nth = 0) {
  const pts = await p.evaluate(() => [...document.querySelectorAll('.mp-pin-b')].map(e => e.getBoundingClientRect()).filter(r => r.top > 250 && r.bottom < innerHeight - 330 && r.left > 10 && r.right < innerWidth - 70).map(r => [r.left + r.width / 2, r.top + r.height / 2]));
  if (!pts.length) return false; const q = pts[Math.min(nth, pts.length - 1)]; await p.touchscreen.tap(q[0], q[1]); return true;
}

(async () => {
  await run('styles', async () => {
    const h = await open({ viewport: VP }), p = h.page; const reqs = [];
    p.on('request', r => { const m = r.url().match(/\/tiles\/(\w+)\//); if (m) reqs.push(m[1]); });
    await stubRoads(p); await p.evaluate(() => go('map')); await W(2500);
    ok(reqs.includes('voyager'), 'default style = voyager tiles');
    ok(await tokOn(p), 'tiles loaded (mp-tok)');
    await p.click('#mst'); await W(500);
    ok(!(await p.$eval('#mpn', e => e.hidden)), 'style panel opens');
    await p.click('[data-st=dark]'); await W(1800);
    ok(reqs.includes('dark'), 'switching to dark requests /tiles/dark');
    ok((await p.evaluate(() => localStorage.getItem('mp.style'))) === 'dark', 'choice persisted to localStorage');
    await p.click('#mst'); await W(400); await p.click('[data-st=sat]'); await W(1800);
    ok(reqs.includes('sat'), 'satellite requests /tiles/sat');
    await p.click('#mst'); await W(400); await p.click('[data-st=vector]'); await W(2000);
    ok(await vecOn(p), 'vector selectable by user (mp-vec)');
    ok(await p.evaluate(() => document.getElementById('map').classList.contains('mp-hasroads')), 'roads drawn');
    ok(!(await p.evaluate(() => document.querySelector('.mp-note:not([hidden])'))), 'no failure notice when vector chosen by user');
    // qayta ochilganda saqlangan uslub ishlatiladi
    await p.evaluate(() => { go('home') }); await W(300); const before = reqs.length; await p.evaluate(() => go('map')); await W(2000);
    ok(await vecOn(p), 'pref (vector) restored on re-entering the map');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('retry', async () => {
    const h = await open({ viewport: VP }), p = h.page; await stubRoads(p); await stubTilecheck(p);
    await p.route('**/tiles/**', r => r.abort()); await p.evaluate(() => go('map')); await W(3500);
    ok(await vecOn(p), 'raster failure -> automatic vector fallback');
    ok(await p.evaluate(() => { const n = document.getElementById('mnote'); return !n.hidden && /yuklab bo/.test(n.textContent) }), 'failure notice visible');
    ok(await p.evaluate(() => document.querySelectorAll('.mp-dg').length >= 3), 'tilecheck diagnostics shown');
    ok(await p.evaluate(() => document.querySelector('.mp-st[data-st=vector]').classList.contains('on')), 'style panel marks vector (auto)');
    ok(await p.evaluate(() => document.querySelectorAll('.mp-pin').length > 0), 'pins still shown in vector mode');
    await p.unroute('**/tiles/**'); // tarmoq tiklandi (harness plitkalari qaytadi)
    await p.route('**/tiles/**', r => { const m = r.request().url().match(/tiles\/(\w+)\/(\d+)\/(\d+)\/(\d+)/); r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8e2d6"/></svg>' }) });
    await W(7500); // yig'ilgan (min) holat
    ok(await p.evaluate(() => document.getElementById('mnote').classList.contains('min')), 'notice auto-collapses to a pill');
    await p.click('#mnote [data-n=retry]'); await W(2200);
    ok(!(await vecOn(p)) && await tokOn(p), 'retry returns to raster tiles');
    ok(await p.evaluate(() => document.getElementById('mnote').hidden), 'notice hidden after recovery');
    await h.close();
  });

  await run('roads502', async () => {
    const h = await open({ viewport: VP }), p = h.page; const log = await stubRoads(p, { fail: 502 });
    await p.route('**/tiles/**', r => r.abort()); await p.evaluate(() => go('map')); await W(9500);
    ok(log.length > 0, 'roads requested (' + log.length + ')');
    ok(await p.evaluate(() => document.querySelectorAll('.mp-pin').length > 0), 'pins ok when roads API fails');
    const t = await p.evaluate(() => document.getElementById('mnote').textContent);
    ok(!!t, 'a notice is shown: ' + t.slice(0, 60));
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('vector-drag', async () => {
    const h = await open({ viewport: VP }), p = h.page; const log = await stubRoads(p);
    await p.route('**/tiles/**', r => r.abort()); await p.evaluate(() => go('map')); await W(8800);
    await p.evaluate(() => S.mapObj.setView([41.3111, 69.2797], 15, { animate: false })); await W(1500);
    const n0 = log.length, c0 = await p.evaluate(() => S.mapObj.getCenter().lat);
    await p.mouse.move(200, 500); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(200 + i * 4, 500 - i * 40); await W(16) } await p.mouse.up(); await W(1600);
    const c1 = await p.evaluate(() => S.mapObj.getCenter().lat);
    ok(Math.abs(c1 - c0) > 0.002, 'map dragged (lat ' + c0.toFixed(4) + ' -> ' + c1.toFixed(4) + ')');
    ok(log.length > n0, 'new bbox requested after drag (' + (log.length - n0) + ' new)');
    ok(log.every(q => +q.n - +q.s <= 0.121 && +q.e - +q.w <= 0.121), 'every bbox <= 0.12 deg');
    ok(log.every(q => [12, 14, 16, 17].includes(+q.z)), 'z param uses server bands: ' + [...new Set(log.map(q => q.z))].join(','));
    const keys = log.map(q => [q.s, q.w, q.n, q.e, q.z].join()); ok(new Set(keys).size === keys.length, 'no duplicate bbox requests (cache): ' + keys.length);
    await p.click('#mnote [data-n=x]'); await W(300);
    // zoom out < 11: faqat maslahat, so'rov yo'q
    const n1 = log.length; await p.evaluate(() => S.mapObj.setView([41.3111, 69.2797], 9, { animate: false })); await W(1500);
    ok(log.length === n1, 'no roads requests below minZoom');
    ok(await p.evaluate(() => /yaqinlashtiring/.test(document.getElementById('mnote').textContent)), 'zoom-in hint shown');
    // qaytib kelganda keshdan (so'rovsiz) chiziladi
    await p.evaluate(() => S.mapObj.setView([41.3111, 69.2797], 15, { animate: false })); await W(1500);
    ok(log.length === n1, 'cached cells reused when returning (no new requests)');
    ok(await p.evaluate(() => document.getElementById('mnote').hidden), 'hint hidden again');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('detail-roundtrip', async () => {
    const h = await open({ viewport: VP }), p = h.page; await manyBarbers(p); await stubRoads(p);
    await p.evaluate(() => go('map')); await W(2400);
    await p.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1400);
    ok(await pinTap(p, 1), 'tapped a pin'); await W(1400);
    ok(await p.evaluate(() => !!document.querySelector('#mc .mp-card')), 'card visible');
    const name = await p.evaluate(() => document.querySelector('#mc .mp-nm b').textContent);
    const z0 = await p.evaluate(() => S.mapObj.getZoom());
    await p.evaluate(() => document.querySelector('#mc [data-act=book]').click()); await W(1500);
    ok(await p.evaluate(() => !document.getElementById('mp')), 'detail page replaces map');
    await p.evaluate(() => back()); await W(2400);
    ok(await p.evaluate(() => !!document.getElementById('mp')), 'back returns to map');
    ok(await p.evaluate(n => !!document.querySelector('#mc .mp-card') && document.querySelector('#mc .mp-nm b').textContent === n, name), 'selected card restored: ' + name);
    ok((await p.evaluate(() => S.mapObj.getZoom())) === z0, 'zoom restored (' + z0 + ')');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('card-actions', async () => {
    const h = await open({ viewport: VP }), p = h.page; await manyBarbers(p); await stubRoads(p);
    await p.evaluate(() => go('map')); await W(2400);
    await p.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1400);
    ok(await pinTap(p, 0), 'tapped a pin'); await W(1300);
    await p.evaluate(() => { document.querySelector('#mc [data-act=dir]').addEventListener('click', e => e.preventDefault(), true) });
    await p.click('#mc [data-act=dir]'); await W(300);
    ok(await p.evaluate(() => /google\.com\/maps\/dir/.test(window.__opened || '')), 'directions opens via tg.openLink: ' + await p.evaluate(() => window.__opened));
    await p.click('#mc [data-act=close]'); await W(700);
    ok(await p.evaluate(() => !document.querySelector('#mc .mp-card')), 'card closes via X');
    ok(await pinTap(p, 0), 'tapped a pin again'); await W(1200);
    await p.mouse.click(120, 330); await W(900); // xaritaga bosish yopadi
    ok(await p.evaluate(() => !document.querySelector('#mc .mp-card')), 'tap on map closes card');
    // filtr + qidiruv
    await p.click('[data-f=open]'); await W(500); const nOpen = await p.evaluate(() => +document.getElementById('mcn').textContent);
    await p.click('[data-f=top]'); await W(500); const nTop = await p.evaluate(() => +document.getElementById('mcn').textContent);
    await p.click('[data-f=all]'); await W(500); const nAll = await p.evaluate(() => +document.getElementById('mcn').textContent);
    ok(nAll === 13 && nOpen > 0 && nOpen < nAll && nTop === 1, `filters count all=${nAll} open=${nOpen} top=${nTop}`);
    await p.fill('#mq', "yo'ldoshev"); await W(500); ok((await p.evaluate(() => +document.getElementById('mcn').textContent)) === 1, "search \"yo'ldoshev\" matches 1 (apostrophe-normalised)");
    await p.fill('#mq', 'zzzz'); await W(300); await p.evaluate(() => document.getElementById('mq').blur()); await W(500);
    ok(await p.evaluate(() => !document.getElementById('mempty').hidden), 'empty state shown');
    await p.click('#mempty [data-x]'); await W(600);
    ok((await p.evaluate(() => +document.getElementById('mcn').textContent)) === 13 && (await p.evaluate(() => document.getElementById('mq').value)) === '', 'empty-state CTA resets filters');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('mini', async () => {
    const h = await open({ viewport: VP }), p = h.page; await stubRoads(p);
    await p.evaluate(() => push(() => Detail(1))); await W(1500);
    ok(await p.evaluate(() => !!document.querySelector('#dmap .leaflet-pane') && !!document.querySelector('#dmap .mp-mini-go')), 'mini map + corner button present');
    await p.evaluate(() => { document.querySelector('.mp-mini-go').click() }); await W(200);
    ok(await p.evaluate(() => /maps\/dir/.test(window.__opened || '')), 'mini "Yo\'nalish" opens directions');
    // service tanlanganda Detail qayta chiziladi -> mini qayta yaratiladi (oqish yo'q)
    for (let i = 0; i < 3; i++) { await p.evaluate(() => document.querySelector('.li[onclick]') && document.querySelector('.li[onclick]').click()); await W(400) }
    ok(await p.evaluate(() => document.querySelectorAll('#dmap .leaflet-map-pane').length === 1), 'mini re-created cleanly after re-render');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('nolib', async () => {
    const h = await open({ viewport: VP }), p = h.page;
    await p.evaluate(() => { window.L = undefined; delete window.L });
    await p.evaluate(() => go('map')); await W(1800);
    ok(await p.evaluate(() => document.querySelectorAll('.mp-lc').length >= 3), 'lite list rendered without Leaflet (' + await p.evaluate(() => document.querySelectorAll('.mp-lc').length) + ' rows)');
    await p.evaluate(() => document.querySelector('.mp-lc').click()); await W(1200);
    ok(await p.evaluate(() => !!document.getElementById('dmap')), 'tapping a row opens detail');
    // mini Leaflet'siz
    await p.evaluate(() => initMini('dmap', { id: 1, name: 'Test', lat: 41.3, lng: 69.2 })); await W(300);
    ok(await p.evaluate(() => !!document.querySelector('#dmap .mp-mini-static, #dmap .leaflet-pane')), 'mini handles missing Leaflet');
    ok(h.errors.length === 0, 'no console/page errors: ' + h.errors.join(' | '));
    await h.close();
  });

  await run('ru', async () => {
    const h = await open({ viewport: VP }), p = h.page; await manyBarbers(p); await stubRoads(p);
    await p.evaluate(() => { localStorage.setItem('lang', 'ru') }); await p.reload({ waitUntil: 'domcontentloaded' }); await W(1500);
    await p.evaluate(() => go('map')); await W(2400);
    await p.evaluate(() => S.mapObj.setView([41.3125, 69.2797], 16, { animate: false })); await W(1300);
    await pinTap(p, 1); await W(1300);
    const txt = await p.evaluate(() => document.getElementById('mp').innerText);
    ok(/Все/.test(txt) && /Открыто/.test(txt) && /ТОП/.test(txt), 'chips translated');
    ok(/Маршрут/.test(txt) && /Записаться/.test(txt), 'card buttons translated');
    ok(/Барбер или адрес/.test(await p.evaluate(() => document.getElementById('mq').placeholder)), 'placeholder translated');
    await p.screenshot({ path: '/tmp/shots/map-ru.png' });
    await h.close();
  });
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
