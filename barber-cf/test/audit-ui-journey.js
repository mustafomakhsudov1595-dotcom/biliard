// AUDIT (1): to'liq mijoz<->barber sayohati UI orqali (ikki brauzer konteksti)
const { open, call, U } = require('./audit-lib');
const SH = '/tmp/shots/audit-j-';
const log = (...a) => console.log(...a);
const CUST = U(3560, { first_name: 'AudMijoz', last_name: 'Yangi' }), BARB = U(3561, { first_name: 'AudReg', last_name: 'Barber' });
const toast = p => p.$eval('.toast', e => e.textContent).catch(() => null);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const me = (await call('/me', undefined, BARB)).body.barber; const bid = me.id;
  const C = await open({ tab: 'home', user: CUST }); const cp = C.page;
  const Bk = await open({ tab: 'profile', user: BARB }); const bp = Bk.page;
  await sleep(800);
  // 1. profil: telefon
  await cp.evaluate(() => go('profile')); await cp.waitForSelector('#pp'); await sleep(500);
  await cp.fill('#pp', '90 123 45 67'); await cp.press('#pp', 'Enter'); await sleep(900);
  log('profile phone after save: input=', await cp.$eval('#pp', e => e.value), 'toast=', await toast(cp));
  log('server profile phone:', (await call('/profile', undefined, CUST)).body.phone);
  await cp.screenshot({ path: SH + '1-profile.png' });
  // 2. ro'yxatda topish (qidiruv) + sevimli
  await cp.evaluate(() => go('home')); await cp.waitForSelector('#q'); await sleep(900);
  await cp.fill('#q', 'AUD Reg'); await sleep(1200);
  const cards = await cp.$$eval('.hm-card', e => e.map(x => x.textContent.replace(/\s+/g, ' ').slice(0, 120)));
  log('search AUD Reg ->', cards.length, 'cards;', cards[0]);
  await cp.click('.hm-card .hm-heart'); await sleep(700);
  log('after heart: aria-pressed=', await cp.$eval('.hm-card .hm-heart', e => e.getAttribute('aria-pressed')), 'server favs:', JSON.stringify((await call('/favorites', undefined, CUST)).body));
  log('profile favs count:', (await call('/profile', undefined, CUST)).body.favs);
  await cp.screenshot({ path: SH + '2-list.png' });
  // 2b. xarita
  await cp.evaluate(() => go('map')); await sleep(2500);
  const pinSel = `.leaflet-marker-icon[title="AUD Reg Barber"]`;
  const hasPin = await cp.$(pinSel); log('pin on map:', !!hasPin);
  if (hasPin) { await hasPin.click({ force: true }); await sleep(700); log('map card:', await cp.$eval('.mp-card', e => e.textContent.replace(/\s+/g, ' ').slice(0, 160)).catch(() => null)); await cp.screenshot({ path: SH + '2b-map.png' }); }
  // 3. detail -> booking
  await cp.evaluate(id => { S.stack = []; S.tab = 'home'; push(() => Detail(id)); }, bid); await cp.waitForSelector('.dt-svc'); await sleep(900);
  log('detail discount banner:', await cp.$eval('.dt-deal', e => e.textContent.replace(/\s+/g, ' ')).catch(() => 'none'));
  await cp.click('.dt-svc'); await sleep(500);
  log('CTA:', await cp.$eval('.dt-cta', e => e.textContent.replace(/\s+/g, ' ')));
  await cp.screenshot({ path: SH + '3-detail.png' });
  await cp.click('#go'); await cp.waitForSelector('.bk-time'); await sleep(900);
  log('booking: selected date', await cp.$eval('#bkdl', e => e.textContent), '| phone prefilled:', await cp.$eval('#ph', e => e.value));
  const times = await cp.$$eval('.bk-time', e => e.map(x => x.textContent)); log('times:', times.slice(0, 6).join(','), '… n=', times.length);
  await cp.click('.bk-time >> nth=1'); await sleep(400);
  await cp.fill('#nt', 'Audit izoh <b>bold</b>');
  await cp.screenshot({ path: SH + '4-booking.png' });
  await cp.click('#ok'); await cp.waitForSelector('.bk-ticket'); await sleep(1500);
  log('ticket:', await cp.$eval('.bk-ticket', e => e.textContent.replace(/\s+/g, ' ').slice(0, 260)));
  await cp.screenshot({ path: SH + '5-ticket.png' });
  // 4. Bronlar
  await cp.click('.bk-ok-act .btn >> nth=0'); await cp.waitForSelector('.mb-tw'); await sleep(1000);
  log('Bronlar card:', await cp.$eval('.mb-tw', e => e.textContent.replace(/\s+/g, ' ').slice(0, 200)));
  await cp.screenshot({ path: SH + '6-bronlar.png' });
  // 5. Barber panel: confirm
  await bp.evaluate(() => { S.pseg = 'panel'; go('profile'); }); await bp.waitForSelector('.bb-bk', { timeout: 8000 }); await sleep(800);
  log('barber panel pending cards:', await bp.$$eval('.bb-bk', e => e.map(x => x.textContent.replace(/\s+/g, ' ').slice(0, 170))));
  await bp.screenshot({ path: SH + '7-panel.png' });
  await bp.click('.bb-bk.s-pending .bb-btn.go'); await sleep(1200);
  log('barber confirm toast:', await toast(bp));
  // customer sees status change: (a) without action  (b) after visibility event  (c) after re-enter
  await sleep(500);
  log('customer card status (no refresh):', await cp.$eval('.mb-pill', e => e.textContent).catch(() => null));
  await cp.evaluate(() => { S._mbAt = 0; Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(1500);
  log('customer card status (visibilitychange):', await cp.$eval('.mb-pill', e => e.textContent).catch(() => null));
  // 6. barber done
  await bp.evaluate(() => bbSeg('all')); await sleep(500);
  await bp.click('.bb-bk.s-confirmed .bb-btn.go'); await sleep(1200);
  log('barber done toast:', await toast(bp));
  await cp.evaluate(() => go('bookings')); await sleep(1500);
  await cp.evaluate(() => Bookings('past', true)); await sleep(1200);
  log('customer history card:', await cp.$$eval('.mb-tw', e => e.map(x => x.textContent.replace(/\s+/g, ' ').slice(0, 160))));
  await cp.screenshot({ path: SH + '8-history.png' });
  // 7. rate in UI
  await cp.click('.mb-b.gold'); await sleep(700);
  await cp.screenshot({ path: SH + '9-rate.png' });
  const star = await cp.$$('.mb-star'); await star[4].click(); await sleep(300);
  await cp.fill('#rt', 'Zo\'r usta! <img src=x onerror="window.__xss=1"> "quotes" & more'); await cp.click('#rs'); await sleep(1000);
  log('rate toast/done:', await cp.$eval('.mb-done', e => e.textContent).catch(() => null));
  await sleep(2200);
  log('history after rating:', await cp.$$eval('.mb-tw', e => e.map(x => x.textContent.replace(/\s+/g, ' ').slice(0, 160))));
  await cp.screenshot({ path: SH + '10-rated.png' });
  // 8. rating on detail, list, top
  await cp.evaluate(id => { S.stack = []; S.tab = 'home'; push(() => Detail(id)); }, bid); await cp.waitForSelector('.dt-rv'); await sleep(1200);
  log('detail rating block:', await cp.$eval('.dt-rvbox', e => e.textContent.replace(/\s+/g, ' ').slice(0, 220)));
  log('XSS flag:', await cp.evaluate(() => window.__xss), '| injected img in review:', await cp.$$eval('.dt-rv img', e => e.length));
  await cp.screenshot({ path: SH + '11-detail-review.png', fullPage: false });
  await cp.evaluate(() => { S.q = ''; S.stack = []; go('home'); }); await sleep(1500);
  log('list card rating:', await cp.$$eval('.hm-card', e => e.filter(x => /AUD Reg/.test(x.textContent)).map(x => x.querySelector('.hm-r1').textContent.replace(/\s+/g, ' '))));
  // home 'Reyting' chip order vs Top tab
  await cp.click('.chip[data-k=top]'); await sleep(900);
  const homeTop = await cp.$$eval('.hm-card .hm-nm span:first-child', e => e.slice(0, 6).map(x => x.textContent));
  const homeTopR = await cp.$$eval('.hm-card .hm-rate', e => e.slice(0, 6).map(x => x.textContent.replace(/\s+/g, ' ')));
  log('HOME top chip order:', JSON.stringify(homeTop), JSON.stringify(homeTopR));
  await cp.evaluate(() => go('top')); await sleep(2200);
  const topOrder = await cp.$$eval('.tp-p .tp-pn, .tp-row .tp-nm b', e => e.map(x => x.textContent));
  log('TOP tab order:', JSON.stringify(topOrder));
  await cp.screenshot({ path: SH + '12-top.png' });
  const api = (await call('/top', undefined, CUST)).body.ranked.map(b => [b.name.slice(0, 18), b.rating, b.reviews, b.score]); log('API ranked:', JSON.stringify(api));
  // 9. barber reply in UI
  await bp.evaluate(() => { S.stack = []; push(() => ReviewsP()); }); await bp.waitForSelector('.bb-rv'); await sleep(1000);
  log('barber sees review:', await bp.$eval('.bb-rv', e => e.textContent.replace(/\s+/g, ' ').slice(0, 160)), '| xss:', await bp.evaluate(() => window.__xss), 'img:', await bp.$$eval('.bb-rv img', e => e.length));
  await bp.fill('.bb-rin', 'Rahmat! <script>window.__xss=2</script> kutamiz'); await bp.press('.bb-rin', 'Enter'); await sleep(1200);
  log('barber reply toast:', await toast(bp)); await bp.screenshot({ path: SH + '13-reply.png' });
  await cp.evaluate(id => { S.stack = []; S.tab = 'home'; push(() => Detail(id)); }, bid); await cp.waitForSelector('.dt-rv'); await sleep(1200);
  log('customer sees reply:', await cp.$eval('.dt-reply', e => e.textContent.replace(/\s+/g, ' ')).catch(() => 'NONE'), '| xss:', await cp.evaluate(() => window.__xss));
  await cp.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await sleep(600);
  await cp.screenshot({ path: SH + '14-reply-cust.png' });
  log('errors cust:', C.errors, 'barber:', Bk.errors);
  await C.close(); await Bk.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
