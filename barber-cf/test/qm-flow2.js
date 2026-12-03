// qm: xarita oqimlari 2 (roads xatolari, geolokatsiya, o'zaro ta'sir, Leaflet yo'q, mini xarita, o'lchamlar, so'rovlar hisobi, unumdorlik)
// QM=scratch node test/qm-flow2.js [senariy...]
const { openMap, open, ctl, reset, stats, W, shot, U, STUB, BASE, api } = require('./qm-lib');
const only = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const run = async (n, f) => { if (only.length && !only.includes(n)) return; console.log('--- ' + n); try { await f(n); } catch (e) { fails++; console.log('XATO', n, (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); } };
const note = page => page.evaluate(() => { const n = document.querySelector('#mnote'); return n && !n.hidden ? n.innerText.replace(/\s+/g, ' ').slice(0, 200) : ''; });
const info = page => page.evaluate(() => ({ vec: document.querySelector('#map').classList.contains('mp-vec'), roads: document.querySelector('#map').classList.contains('mp-hasroads'), z: S.mapObj && S.mapObj.getZoom(), c: S.mapObj && S.mapObj.getCenter(), pins: document.querySelectorAll('.mp-pin').length, cl: document.querySelectorAll('.mp-cl').length, card: !!document.querySelector('#mc .mp-card'), tiles: document.querySelectorAll('.leaflet-tile-loaded').length }));
const reqLog = page => { const l = []; page.on('request', r => { const u = r.url(); if (/\/api\/roads/.test(u)) l.push({ k: 'roads', t: Date.now(), u }); else if (/\/tiles\//.test(u)) l.push({ k: 'tile', t: Date.now(), u }); }); return l; };
const cnt = (l, k) => l.filter(x => x.k === k).length;
const setView = (page, lat, lng, z) => page.evaluate(([a, b, c]) => { S.mapObj.setView([a, b], c, { animate: false }); }, [lat, lng, z]);
const vecMode = async h => { await h.page.evaluate(() => localStorage.setItem('mp.style', 'vector')); };

(async () => {
  await run('roads502', async n => {
    await reset();
    const h = await openMap({ pre: vecMode }); const log = reqLog(h.page); await W(3000);
    let s = await info(h.page); ok(s.vec && s.roads, `vector ok first: roads=${s.roads} reqs=${cnt(log, 'roads')}`);
    for (const [lat, name] of [[44.1, '504'], [45.1, '429'], [46.1, 'hang(12s)'], [47.1, 'remark']]) {
      const before = cnt(log, 'roads'); await setView(h.page, lat, 69.28, 15); await W(name.startsWith('hang') ? 9000 : 5000);
      const nt = await note(h.page); s = await info(h.page);
      ok(/mavjud emas|Yo'l ma'lumotlari/.test(nt) && s.pins >= 0, `${name}: UI alive, note="${nt}" reqs+${cnt(log, 'roads') - before}`);
      await shot(h, `${n}-${name.replace(/\W/g, '')}`);
      // interfeys ishlashda davom etadimi: filtr chip
      await h.page.click('#mchips [data-f=open]'); await h.page.click('#mchips [data-f=all]');
    }
    const t0 = cnt(log, 'roads'); await W(30000); console.log('  idle 30s in failing zone: +' + (cnt(log, 'roads') - t0) + ' requests');
    ok(cnt(log, 'roads') - t0 <= 20, `no retry storm while idle (+${cnt(log, 'roads') - t0})`);
    await setView(h.page, 41.3111, 69.2797, 15); await W(3500); s = await info(h.page); const nt2 = await note(h.page);
    ok(s.roads && !/mavjud emas/.test(nt2), `recovers when panning back: roads=${s.roads} note="${nt2}"`);
    ok(h.errors.length === 0, `no page errors ${h.errors.join('|')}`); await h.close(); await reset();
  });

  await run('geo', async n => {
    // 1) ruxsat berilgan (standart)
    let h = await openMap({}); await W(2800);
    let s = await info(h.page); const me1 = await h.page.evaluate(() => !!document.querySelector('.mp-me'));
    ok(me1, `granted: me dot present, z=${s.z}`); await shot(h, `${n}-granted`);
    await h.page.click('#loc'); await W(1500); ok(await h.page.evaluate(() => document.querySelector('#loc').classList.contains('on')), 'locate FAB goes on'); await h.close();
    // 2) rad etilgan
    h = await open({ user: U(2), tiles: false, geo: undefined }); await h.ctx.clearPermissions(); await h.page.evaluate(() => go('map')); await W(2800);
    s = await info(h.page); ok(s.pins >= 0 && s.z >= 11, `denied: map alive z=${s.z} pins=${s.pins} tiles=${s.tiles}`);
    await h.page.click('#loc'); await W(900); const toast = await h.page.evaluate(() => (document.querySelector('.toast') || {}).innerText || ''); ok(/ruxsat/i.test(toast), `denied: toast "${toast.trim()}"`);
    ok(!(await h.page.evaluate(() => document.querySelector('#loc').classList.contains('busy'))), 'denied: FAB not stuck busy'); await shot(h, `${n}-denied`);
    ok(h.errors.length === 0, 'denied: no errors ' + h.errors.join('|')); await h.close();
    // 3) sekin (6s) va umuman javob bermaydigan
    for (const [label, delay] of [['slow6s', 6000], ['never', 1e9]]) {
      h = await open({ user: U(3), tiles: false });
      await h.page.addInitScript(d => { navigator.geolocation.getCurrentPosition = (ok) => { setTimeout(() => ok({ coords: { latitude: 41.3111, longitude: 69.2797, accuracy: 40 } }), d); }; }, delay);
      await h.page.reload(); await W(1500); await h.page.evaluate(() => go('map')); await W(2500);
      s = await info(h.page); ok(s.pins > 0 && s.tiles > 0, `${label}: map interactive before fix (pins=${s.pins} tiles=${s.tiles})`);
      if (delay < 1e8) { await W(5000); ok(await h.page.evaluate(() => !!document.querySelector('.mp-me')), `${label}: me dot appears later`); }
      else { await h.page.click('#loc'); await W(500); ok(await h.page.evaluate(() => document.querySelector('#loc').classList.contains('busy')), 'never: FAB busy'); await W(11500); ok(!(await h.page.evaluate(() => document.querySelector('#loc').classList.contains('busy'))), 'never: FAB released after watchdog'); }
      await h.close();
    }
  });

  await run('interact', async n => {
    await reset();
    const h = await openMap({}); await W(3000);
    await h.page.evaluate(() => { S.mapObj.setView([41.3111, 69.2797], 16, { animate: false }); }); await W(1800);
    let s = await info(h.page); console.log('  pins', s.pins, 'clusters', s.cl);
    // pin bosish
    const pt = await h.page.evaluate(() => { const r = [...document.querySelectorAll('.mp-pin-b')].map(e => e.getBoundingClientRect()).filter(r => r.top > 200 && r.bottom < innerHeight - 330 && r.left > 10 && r.right < innerWidth - 70)[0]; return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; });
    ok(!!pt, 'pin visible'); if (pt) { await h.page.touchscreen.tap(pt[0], pt[1]); await W(1500); s = await info(h.page); ok(s.card, 'card opened'); await shot(h, `${n}-card`); }
    const dir = await h.page.evaluate(() => { const a = document.querySelector('.mp-card [data-act=dir]'); return a ? a.href : ''; }); ok(/google\.com\/maps\/dir/.test(dir), `Yo'nalish href ${dir.slice(0, 60)}`);
    await h.page.click('.mp-card [data-act=dir]'); await W(300); ok(!!(await h.page.evaluate(() => window.__opened)), 'Yo\'nalish -> tg.openLink');
    await h.page.click('.mp-card [data-act=book]'); await W(1200); ok(await h.page.evaluate(() => /Xizmatni tanlang|Barber haqida/i.test(document.body.innerText) && !document.querySelector('#map')), 'Bron qilish -> Detail page'); await shot(h, `${n}-detail`);
    await h.page.evaluate(() => back()); await W(1800); s = await info(h.page); ok(s.card || s.pins > 0, `back to map: card=${s.card} pins=${s.pins} z=${s.z}`);
    // chip + qidiruv
    await h.page.click('#mchips [data-f=top]'); await W(1200); const e1 = await h.page.evaluate(() => !document.querySelector('#mempty').hidden); console.log('  TOP chip: empty state=' + e1); await shot(h, `${n}-topchip`);
    await h.page.click('#mchips [data-f=all]'); await W(600);
    await h.page.fill('#mq', 'jasur'); await W(600); const sg = await h.page.evaluate(() => document.querySelectorAll('.mp-sg').length); ok(sg > 0, `search suggestions=${sg}`); await shot(h, `${n}-search`);
    await h.page.fill('#mq', 'zzzz'); await W(900); ok(await h.page.evaluate(() => !document.querySelector('#msg').hidden || !document.querySelector('#mempty').hidden), 'search empty state'); await h.page.fill('#mq', ''); await W(300);
    // ro'yxat FAB
    await h.page.click('#lst'); await W(1200); ok(await h.page.evaluate(() => S.tab === 'home'), 'list FAB -> home'); await h.page.evaluate(() => go('map')); await W(1500);
    ok(h.errors.length === 0, 'no errors ' + h.errors.join('|')); await h.close();
  });

  await run('noleaflet', async n => {
    const h = await open({ user: U(4), tiles: false });
    await h.page.route('**/vendor/leaflet.js*', r => r.abort()); await h.page.reload(); await W(1500); await h.page.evaluate(() => go('map')); await W(2200);
    const t = await h.page.evaluate(() => document.querySelector('.mp-lite-note') ? document.querySelector('.mp-lite-note').innerText.replace(/\s+/g, ' ') : ''); ok(/Xarita yuklanmadi/.test(t), `Leaflet missing -> list fallback: "${t}"`);
    await shot(h, `${n}`); ok(await h.page.evaluate(() => document.querySelectorAll('.mp-lc').length > 0), 'list items shown');
    await h.page.evaluate(() => push(() => Detail(1))); await W(1500); await shot(h, `${n}-detail`);
    ok(await h.page.evaluate(() => !!document.querySelector('.mp-mini-static') || !!document.querySelector('#dmap')), 'detail mini static'); await h.close();
  });

  console.log(fails ? 'FAILS ' + fails : 'ALL OK');
})();
