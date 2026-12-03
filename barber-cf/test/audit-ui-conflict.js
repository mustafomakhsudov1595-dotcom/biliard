// AUDIT (2)(3): UI poygasi (bir xil slot), kutish ro'yxati, ko'chirish, ikki marta bekor/baholash (eskirgan ekran)
const { open, call, U } = require('./audit-lib');
const SH = '/tmp/shots/audit-c-';
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const toast = p => p.$eval('.toast', e => e.textContent).catch(() => null);
const iso = n => new Date(Date.now() + 5 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const C1 = U(3562, { first_name: 'AudRaceA' }), C2 = U(3563, { first_name: 'AudRaceB' }), BQ = U(3554, { first_name: 'AudPlain' }), C3 = U(3564, { first_name: 'AudWait' }), C4 = U(3560, { first_name: 'AudMijoz', last_name: 'Yangi' });

async function toBooking(page, bid) {
  await page.evaluate(id => { S.stack = []; S.tab = 'home'; push(() => Detail(id)); }, bid); await page.waitForSelector('.dt-svc'); await sleep(700);
  await page.click('.dt-svc'); await sleep(300); await page.click('#go'); await page.waitForSelector('.bk-time'); await sleep(700);
}
(async () => {
  const bq = (await call('/me', undefined, BQ)).body.barber.id;
  // ---- UI race
  const A = await open({ tab: 'home', user: C1 }), B = await open({ tab: 'home', user: C2 });
  await toBooking(A.page, bq); await toBooking(B.page, bq);
  const pickTime = async (p, t) => { await p.evaluate(t => document.querySelector(`.bk-time[data-t="${t}"]`).click(), t); await sleep(200); };
  await A.page.fill('#ph', '+998 90 111 11 11'); await B.page.fill('#ph', '+998 90 222 22 22');
  const slot = await A.page.$$eval('.bk-time', e => e[e.length - 2].dataset.t); log('race slot', slot);
  await pickTime(A.page, slot); await pickTime(B.page, slot);
  await Promise.all([A.page.click('#ok'), B.page.click('#ok')]); await sleep(1800);
  const states = [];
  for (const [n, p] of [['A', A.page], ['B', B.page]]) {
    const ok = await p.$('.bk-ticket'); states.push(n + ':' + (ok ? 'WIN' : 'LOSE'));
    if (!ok) {
      log(n, 'loser toast:', await toast(p), '| inline warn:', await p.$eval('.bk-warn', e => e.textContent).catch(() => null), '| slot still offered:', !!(await p.$(`.bk-time[data-t="${slot}"]`)), '| ok btn disabled:', await p.$eval('#ok', e => e.disabled));
      await p.screenshot({ path: SH + 'race-loser.png' });
    }
  }
  log('race result', states.join(' '));
  await A.close(); await B.close();

  // ---- waitlist: fill a whole day via manual bookings
  const D = iso(6); const bd = (await call('/barbers/' + bq, undefined, C3)).body; const svc = bd.services.find(s => s.minutes === 30) || bd.services[0];
  for (let m = 9 * 60; m < 21 * 60; m += 30) { const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; await call('/barber/manual', { name: 'FULL', phone: '', date: D, time: t, services: [svc.id] }, BQ); }
  const full = (await call(`/slots?barber=${bq}&date=${D}&services=${svc.id}`, undefined, C3)).body.slots; log('slots left on full day', full.length);
  const W = await open({ tab: 'home', user: C3 }); await toBooking(W.page, bq);
  await W.page.click(`.bk-date[data-d="${D}"]`); await sleep(1200);
  log('empty state:', await W.page.$eval('.bk-none', e => e.textContent.replace(/\s+/g, ' ')).catch(() => null));
  await W.page.screenshot({ path: SH + 'waitlist-empty.png' });
  await W.page.click('#wl'); await sleep(800);
  log('waitlist click toast:', await toast(W.page), '| btn:', await W.page.$eval('#wl', e => e.textContent + ' disabled=' + e.disabled).catch(() => null));
  await W.page.screenshot({ path: SH + 'waitlist-done.png' });
  // switch day away and back: state of waitlist button
  await W.page.click('.bk-date:not(.off) >> nth=1'); await sleep(900); await W.page.click(`.bk-date[data-d="${D}"]`); await sleep(1000);
  log('after toggling days, wl btn:', await W.page.$eval('#wl', e => e.textContent + ' disabled=' + e.disabled).catch(() => null));
  await W.close();
  // free the day: cancel the manual rows? (no API to delete manual rows except status) -> barber cancels them => waitlist notify; use status cancel
  const rows = (await call('/barber/bookings', undefined, BQ)).body.bookings.filter(x => x.date === D && x.client_name === 'FULL');
  for (const r of rows) { await call(`/barber/bookings/${r.id}/status`, { status: 'cancelled' }, BQ); }
  log('cleaned manual FULL rows', rows.length);

  // ---- reschedule + cancel in UI (user 3560)
  let r = await call('/book', { barber: bq, services: [svc.id], date: iso(2), time: '15:00', phone: '+998901234567' }, C4); log('book for resched', r.status, r.body); const kid = r.body.id;
  await call(`/barber/bookings/${kid}/status`, { status: 'confirmed' }, BQ);
  const P1 = await open({ tab: 'bookings', user: C4 }), P2 = await open({ tab: 'bookings', user: C4 });
  await sleep(1200);
  log('P1 card status:', await P1.page.$eval(`.mb-tw[data-id="${kid}"] .mb-pill`, e => e.textContent));
  // reschedule
  await P1.page.click(`.mb-tw[data-id="${kid}"] .mb-a >> nth=1`); await P1.page.waitForSelector('.bk-time'); await sleep(900);
  log('resched: preselected date', await P1.page.$eval('#bkdl', e => e.textContent), '| times offered:', (await P1.page.$$eval('.bk-time', e => e.map(x => x.dataset.t))).join(','));
  await P1.page.screenshot({ path: SH + 'resched.png' });
  await P1.page.evaluate(() => document.querySelector('.bk-time[data-t="15:00"]') ? document.querySelector('.bk-time[data-t="15:00"]').click() : 0); await sleep(300);
  log('resched: same time 15:00 selectable:', await P1.page.$eval('#rk', e => !e.disabled));
  await P1.page.click('#rk'); await sleep(1500);
  log('resched same-slot -> toast', await toast(P1.page), '| status now', await P1.page.$eval(`.mb-tw[data-id="${kid}"] .mb-pill`, e => e.textContent).catch(() => null));
  // cancel in P1; P2 stale cancel
  await P1.page.click(`.mb-tw[data-id="${kid}"] .mb-a.danger`); await sleep(600);
  await P1.page.screenshot({ path: SH + 'cancel-sheet.png' });
  await P1.page.click('.mb-cf-b [data-r="1"]'); await sleep(1800);
  log('P1 cancel toast:', await toast(P1.page));
  await P2.page.click(`.mb-tw[data-id="${kid}"] .mb-a.danger`); await sleep(600); await P2.page.click('.mb-cf-b [data-r="1"]'); await sleep(1500);
  log('P2 (stale) second cancel toast:', await toast(P2.page), '| card still in upcoming list:', !!(await P2.page.$(`.mb-tw[data-id="${kid}"] .mb-a.danger`)));
  await P2.page.screenshot({ path: SH + 'cancel-twice.png' });

  // ---- rate twice from two stale screens: booking 181 already rated by 3560; use fresh done booking
  r = await call('/book', { barber: bq, services: [svc.id], date: iso(3), time: '16:00', phone: '+998901234567' }, C4); const k2 = r.body.id;
  await call(`/barber/bookings/${k2}/status`, { status: 'confirmed' }, BQ); await call(`/barber/bookings/${k2}/status`, { status: 'done' }, BQ);
  for (const P of [P1, P2]) { await P.page.evaluate(() => { S._mbAt = 0; Bookings('past', true); }); }
  await sleep(1500);
  async function rateUI(P, n, txt) {
    await P.page.click(`.mb-tw[data-id="${k2}"] .mb-b.gold`); await sleep(600);
    const st = await P.page.$$('.mb-star'); await st[n - 1].click(); await P.page.fill('#rt', txt); await P.page.click('#rs'); await sleep(1200);
    return await P.page.$eval('.mb-done h3', e => e.textContent).catch(async () => await toast(P.page));
  }
  log('P1 rates 5:', await rateUI(P1, 5, 'birinchi baho'));
  await sleep(2400);
  log('P2 (stale, no rating yet) rates 1:', await rateUI(P2, 1, 'ikkinchi baho (stale)'));
  const rv = (await call('/barbers/' + bq, undefined, C4)).body.reviews.filter(x => /baho/.test(x.text || '')); log('stored reviews for k2:', JSON.stringify(rv.map(x => [x.rating, x.text])));
  log('errors:', P1.errors, P2.errors);
  await P1.close(); await P2.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
