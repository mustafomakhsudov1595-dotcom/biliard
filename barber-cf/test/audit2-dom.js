// AUDIT2 DOM-level: XSS (text + attribute contexts) in Mini App + RU leftovers. BASE=http://127.0.0.1:8795 node test/audit2-dom.js
const lib = require('./lib'); const { call, U } = require('./audit-lib');
const P1 = `<img src=x onerror="window.__x=(window.__x||0)+1">`, P2 = `" autofocus onfocus="window.__x=(window.__x||0)+10" x="`, P3 = `' onmouseover='window.__x=(window.__x||0)+100' y='`, P4 = `</script><svg onload="window.__x=(window.__x||0)+1000">`;
const day = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 500)); };
const mk = (id, lc, extra = {}) => U(id, { language_code: lc, ...extra });
const DATA = [P1, P2, P3, P4];
const latin = t => /[A-Za-z]{3,}/.test(t) && !/[А-Яа-яЁё]/.test(t);
async function probe(page, label, lang, known) {
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => ({ x: window.__x || 0, evil: [...document.querySelectorAll('*')].filter(e => e.hasAttribute('onfocus') || e.hasAttribute('onmouseover') || e.hasAttribute('onload') || e.hasAttribute('onerror') || e.hasAttribute('autofocus')).map(e => e.tagName + '.' + e.className).slice(0, 5) }));
  P(r.x === 0 && !r.evil.length, `[${lang}] ${label}: no script execution / injected attrs`, r);
  if (lang === 'ru') {
    const t = await page.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if (p && /^(SCRIPT|STYLE)$/.test(p.tagName)) continue; const cs = p && getComputedStyle(p); if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue; o.add(t) } document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.add('@' + a + ':' + v) })); return [...o] });
    const left = t.filter(latin).filter(s => !known.some(k => s.includes(k)));
    console.log(left.length ? 'RU-LEFT' : 'ru-ok  ', label, left.length ? JSON.stringify(left) : '');
    return left;
  }
  return [];
}
(async () => {
  const BR = mk(9501, 'uz', { first_name: 'Azizbek' }), CL = mk(9502, 'uz', { first_name: P1, last_name: P2 }), CL2 = mk(9503, 'uz', { first_name: 'Dilshod' });
  let r = await call('/barber/save', { name: P1 + 'N', shop: P2, phone: '+998901112233', bio: P4 + P1, address: P3, lat: 41.3111, lng: 69.2797, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: P1, price: 50000, minutes: 30 }, { name: P3, price: 20000, minutes: 30 }], discount: 10 }, BR);
  const bid = r.body.id; const bd = (await call('/barbers/' + bid, undefined, CL)).body; const sv = bd.services[0].id;
  const sl = (await call(`/slots?barber=${bid}&date=${day(2)}&services=${sv}`, undefined, CL)).body.slots;
  const b1 = await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[0], note: P1 + P2 }, CL);
  await call(`/barber/bookings/${b1.body.id}/status`, { status: 'confirmed' }, BR); await call(`/barber/bookings/${b1.body.id}/status`, { status: 'done' }, BR);
  await call('/review', { booking: b1.body.id, rating: 5, text: P1 + P3 }, CL); const rv = (await call('/barber/reviews', undefined, BR)).body; await call('/barber/reply', { review: rv[0].id, text: P4 + P2 }, BR);
  const b2 = await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(2), time: sl[3], note: P3 }, CL);
  const b3 = await call('/book', { barber: bid, services: [sv], phone: '+998901234567', date: day(3), time: sl[1], note: P1 }, CL2);
  await call('/barber/manual', { services: [sv], date: day(2), time: sl[5], name: P1, phone: P2 }, BR);
  await call('/favorites', { barber: bid }, CL); await call('/barber/gallery', { image: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' }, BR);
  const known = [P1, P2, P3, P4, 'Azizbek', 'Dilshod', 'x="', 'onerror', 'onfocus', 'Test', 'Barber Book', 'Telegram', 'Unsplash', 'OpenStreetMap', 'CARTO', 'Leaflet', 'Esri'];
  const allLeft = {};
  for (const lang of ['uz', 'ru']) {
    for (const [who, user, screens] of [['client', CL, [['home', "S.tab='home';S.stack=[];render()"], ['top', "S.tab='top';S.stack=[];render()"], ['bookings-up', "S.tab='bookings';S.stack=[];S.seg='up';render()"], ['bookings-past', "S.tab='bookings';S.stack=[];S.seg='past';render()"], ['profile', "S.tab='profile';S.stack=[];render()"], ['map', "S.tab='map';S.stack=[];render()"], ['detail', `S.tab='home';S.stack=[];render();push(()=>Detail(${bid}))`], ['favs', "S.tab='profile';S.stack=[];render();push(()=>FavP())"]]],
      ['barber', BR, [['dash-new', "S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('new')"], ['dash-all', "S.me=await api('/me');S.tab='profile';S.stack=[];S.pseg='panel';BarberDash('all')"], ['reviews', "S.stack=[];push(()=>ReviewsP())"], ['stats', "S.stack=[];push(()=>StatsP())"], ['manual', "S.stack=[];push(()=>ManualP())"], ['daysoff', "S.stack=[];push(()=>OffP())"], ['announce', "S.stack=[];push(()=>AnnounceP())"], ['gallery', "S.stack=[];push(()=>GalleryP())"], ['form', "S.stack=[];push(()=>BarberForm(S.me.barber))"], ['share', "S.stack=[];push(()=>ShareP())"], ['profile-barber', "S.me=await api('/me');S.tab='profile';S.stack=[];render()"]]]]) {
      const { page, errors, close } = await lib.open({ tab: 'home', user, extraQuery: `&style=${encodeURIComponent(P1)}` });
      await page.evaluate(l => { localStorage.setItem('lang', l) }, lang); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
      if (!(await page.evaluate(() => typeof S !== 'undefined'))) { P(false, 'app boot', errors); await close(); continue; }
      await probe(page, `${who} boot(?style=XSS)`, lang, known);
      for (const [name, code] of screens) {
        try { await page.evaluate(`(async()=>{${code}})()`); } catch (e) { console.log('nav err', name, e.message.slice(0, 100)); }
        await page.waitForTimeout(1300);
        const left = await probe(page, `${who}/${name}`, lang, known); if (left.length) allLeft[`${who}/${name}`] = left;
        await page.evaluate(() => { document.querySelectorAll('.pop,.sheet,.mb-ovl,.ovl').forEach(e => e.remove()) });
      }
      // flows that render user data in sheets: booking detail sheet, cancel confirm
      if (who === 'client') { await page.evaluate("S.tab='bookings';S.stack=[];S.seg='up';render()"); await page.waitForTimeout(1200); const c = await page.$('.mb-card, .mb-c'); if (c) { await c.click().catch(() => { }); await probe(page, 'client/booking-sheet', lang, known); } }
      P(errors.length === 0, `[${lang}] ${who} console/page errors`, errors); await close();
    }
  }
  console.log('\nSUMMARY RU leftovers:', JSON.stringify(allLeft, null, 1));
  console.log(bad ? `\n${bad} BAD` : '\nALL OK'); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
