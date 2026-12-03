// AUDIT2: RU leftovers through booking flow + bookings actions. BASE=http://127.0.0.1:8795 node test/audit2-ruflow.js
const lib = require('./lib'); const { call, U } = require('./audit-lib');
const latin = t => /[A-Za-z]{3,}/.test(t.replace(/^@[a-z-]+:/, '')) && !/[А-Яа-яЁё]/.test(t);
const known = ['Azizbek', 'Dilshod', 'Ruflow', "O'zbekcha"];
async function texts(page) {
  return page.evaluate(() => {
    const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if (p && /^(SCRIPT|STYLE)$/.test(p.tagName)) continue; o.add(t); }
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.add('@' + a + ':' + v); }));
    return [...o];
  });
}
(async () => {
  const BR = U(9601, { language_code: 'ru', first_name: 'Ruflow' }), CL = U(9602, { language_code: 'ru', first_name: 'Ruflow2' });
  const r = await call('/barber/save', { name: 'Ruflow Barber', shop: 'Ruflow Shop', phone: '+998901112233', address: 'Ruflow str', lat: 41.3111, lng: 69.2797, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: 'Cut', price: 50000, minutes: 30 }, { name: 'Beard', price: 20000, minutes: 30 }], discount: 10 }, BR);
  const bid = r.body.id;
  const { page, errors, close } = await lib.open({ tab: 'home', user: CL });
  await page.evaluate(() => localStorage.setItem('lang', 'ru')); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
  const snap = async l => {
    await page.waitForTimeout(900);
    const t = (await texts(page)).filter(latin).filter(s => !known.some(k => s.includes(k)));
    console.log(t.length ? 'RU-LEFT' : 'ru-ok  ', l, t.length ? JSON.stringify(t) : '');
    await page.screenshot({ path: `/tmp/shots/audit2-ru-${l}.png` });
  };
  await page.evaluate(`S.tab='home';S.stack=[];render();push(()=>Detail(${bid}))`); await page.waitForTimeout(1500); await snap('detail');
  const svc = await page.$$('.dt-svc'); console.log('service els', svc.length); if (svc[0]) await svc[0].click(); await page.waitForTimeout(400); await snap('detail-sel');
  await page.click('#go').catch(() => console.log('no #go')); await page.waitForTimeout(1500); await snap('booking-1');
  const times = await page.$$('.bk-slot, .bk-tm, .bk-time, [data-t]'); console.log('time els', times.length); if (times[0]) await times[0].click(); await page.waitForTimeout(500); await snap('booking-time');
  const ph = await page.$('input[type=tel], #ph, #bkph, input[inputmode=tel]'); if (ph) await ph.fill('+998901234567'); await page.waitForTimeout(300); await snap('booking-phone');
  await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(300); await snap('booking-bottom');
  console.log('buttons', await page.$$eval('button', b => b.map(x => x.className + '|' + x.textContent.trim().slice(0, 30)).slice(0, 12)));
  const main = await page.$('#bkNext, .bk-next, #nx'); if (main) { await main.click().catch(() => { }); await page.waitForTimeout(1800); await snap('booking-after-submit'); }
  await page.evaluate("S.tab='bookings';S.stack=[];S.seg='up';render()"); await page.waitForTimeout(1500); await snap('bookings');
  const card = await page.$('.mb-card'); if (card) { await card.click().catch(() => { }); await page.waitForTimeout(800); await snap('bk-sheet'); }
  console.log('errors', errors); await close(); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
