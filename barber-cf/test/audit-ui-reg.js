// AUDIT (4): barber ro'yxatdan o'tish — UI orqali noldan: validatsiya, xarita tanlagich, rasm, ro'yxat/xaritada darrov ko'rinish
const { open, call, U } = require('./audit-lib');
const fs = require('fs'), path = require('path');
const SH = '/tmp/shots/audit-reg-';
const log = (...a) => console.log(...a);
const R = U(3561, { first_name: 'AudReg', last_name: 'Barber' });
(async () => {
  // jpeg fayl (canvas orqali Node'da emas — oddiy kichik JPEG base64)
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=', 'base64');
  fs.writeFileSync('/tmp/shots/audit-test.jpg', jpg);
  const { page, errors, close } = await open({ tab: 'profile', user: R });
  await page.waitForTimeout(800);
  await page.screenshot({ path: SH + '0-profile.png' });
  await page.click('.pf-cta .btn');
  await page.waitForSelector('.bb-form'); await page.waitForTimeout(900);
  await page.screenshot({ path: SH + '1-form.png', fullPage: true });
  // 1) empty submit
  await page.click('#sv'); await page.waitForTimeout(500);
  log('empty submit: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null), '| flagged:', await page.$$eval('.bad', e => e.map(x => x.dataset.f || x.dataset.sec)));
  // 2) name only, bad phone
  await page.fill('[data-k=name]', 'AUD Reg Barber');
  await page.click('#sv'); await page.waitForTimeout(500);
  log('name only: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null));
  await page.fill('[data-k=phone]', 'abc123');
  await page.click('#sv'); await page.waitForTimeout(500);
  log('bad phone: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null));
  await page.fill('[data-k=phone]', '+998 90 777 66 55');
  await page.click('#sv'); await page.waitForTimeout(500);
  log('no location: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null), '| flagged:', await page.$$eval('.bad', e => e.map(x => x.dataset.f || x.dataset.sec)));
  await page.screenshot({ path: SH + '2-noloc.png' });
  // 3) map picker: click map
  const mb = await page.$eval('#bbm', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => document.querySelector('#bbm').scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
  const mb2 = await page.$eval('#bbm', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.mouse.click(mb2.x + mb2.w * 0.35, mb2.y + mb2.h * 0.4); await page.waitForTimeout(600);
  const co = await page.$eval('#bbmc', e => e.textContent); log('coords after map click:', co);
  const f1 = await page.evaluate(() => { const c = document.querySelector('#bbmc'); return c.textContent; });
  // drag pin
  const pin = await page.$('.bb-pin-ic'); const pb = await pin.boundingBox();
  await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height - 6); await page.mouse.down(); await page.mouse.move(pb.x + pb.width / 2 + 60, pb.y + pb.height + 30, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500);
  const co2 = await page.$eval('#bbmc', e => e.textContent); log('coords after drag:', co2, co2 !== co ? '(moved)' : '(NOT moved)');
  await page.screenshot({ path: SH + '3-map.png' });
  // satellite toggle
  await page.click('#ms'); await page.waitForTimeout(600); await page.click('#ms');
  // 4) work hours sheet
  await page.click('[data-tm=work_start]'); await page.waitForTimeout(400);
  await page.click('.bb-tm-g.h [data-h="10"]'); await page.click('.bb-tm-g.m [data-m="30"]'); await page.click('.bb-tm-ok'); await page.waitForTimeout(400);
  await page.click('[data-tm=work_end]'); await page.waitForTimeout(400);
  await page.click('.bb-tm-g.h [data-h="9"]'); await page.click('.bb-tm-ok'); await page.waitForTimeout(400);
  log('hours shown:', await page.$$eval('[data-tm] b', e => e.map(x => x.textContent)));
  await page.click('#sv'); await page.waitForTimeout(600);
  log('end<start: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null), '| flagged:', await page.$$eval('.bad', e => e.map(x => x.dataset.f || x.dataset.sec)));
  await page.click('[data-tm=work_end]'); await page.waitForTimeout(400);
  await page.click('.bb-tm-g.h [data-h="20"]'); await page.click('.bb-tm-ok'); await page.waitForTimeout(400);
  // days: toggle all off then save
  for (let i = 0; i < 7; i++) await page.evaluate(i => { const b = document.querySelector(`[data-day="${i}"]`); if (b.classList.contains('on')) b.click(); }, i);
  await page.click('#sv'); await page.waitForTimeout(600);
  log('no days: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null));
  // enable Mon..Sat except Sunday? (index 6 = Yakshanba): keep Sunday OFF to test days-off respected
  for (let i = 0; i < 6; i++) await page.evaluate(i => document.querySelector(`[data-day="${i}"]`).click(), i);
  // services: delete all then save
  await page.evaluate(() => document.querySelectorAll('[data-del]').forEach(x => x.click())); await page.waitForTimeout(500);
  await page.click('#sv'); await page.waitForTimeout(600);
  log('no services: toast=', await page.$eval('.toast', e => e.textContent).catch(() => null));
  // add services: valid + invalid minutes=5 + blank name
  await page.click('#asv'); await page.waitForTimeout(500);
  const rows = async () => page.$$('.bb-svc');
  let rs = await rows();
  await rs[0].$eval('.bb-svc-name', (e) => { e.value = 'AUD Klassik'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await rs[0].$eval('[data-f=price]', (e) => { e.value = '60000'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#asv'); await page.waitForTimeout(500); rs = await rows();
  await rs[1].$eval('.bb-svc-name', (e) => { e.value = 'AUD Qisqa 5min'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await rs[1].$eval('[data-f=minutes]', (e) => { e.value = '5'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#asv'); await page.waitForTimeout(500); rs = await rows(); // blank name row
  // discount 15
  await page.click('.bb-dpre [data-v="15"]');
  await page.fill('[data-k=shop]', 'AUD Reg Shop <b>x</b>'); await page.fill('[data-k=address]', 'Audit manzil "q" & <i>');
  await page.fill('[data-k=bio]', 'Bio <script>window.__xss=1</script> text');
  await page.screenshot({ path: SH + '4-filled.png', fullPage: true });
  await page.click('#sv'); await page.waitForTimeout(1500);
  log('SAVE -> toast:', await page.$eval('.toast', e => e.textContent).catch(() => null), '| page now:', await page.$eval('.page', e => e.className + ' ' + (e.querySelector('h1') || {}).textContent).catch(() => null));
  await page.screenshot({ path: SH + '5-dash.png', fullPage: true });
  const me = (await call('/me', undefined, R)).body.barber;
  log('server barber:', JSON.stringify({ id: me.id, name: me.name, shop: me.shop, days: me.days, ws: me.work_start, we: me.work_end, lat: me.lat, lng: me.lng, discount: me.discount, active: me.active, services: me.services.map(s => [s.name, s.price, s.minutes]) }));
  // photo upload from edit form
  await page.evaluate(() => push(() => BarberForm(true))); await page.waitForTimeout(900);
  const fi = await page.$('#pf'); await fi.setInputFiles('/tmp/shots/audit-test.jpg'); await page.waitForTimeout(1500);
  log('photo toast:', await page.$eval('.toast', e => e.textContent).catch(() => null));
  const me2 = (await call('/me', undefined, R)).body.barber; log('photo url on server:', me2.photo);
  await page.screenshot({ path: SH + '6-edit-photo.png' });
  // appears in customer list/map immediately
  const lst = (await call('/barbers', undefined, U(3550))).body.find(b => b.id === me.id);
  log('in public list immediately:', !!lst, lst && lst.photo, 'discount', lst && lst.discount, 'open_now', lst && lst.open_now);
  log('page errors:', errors);
  await close();
  console.log('REG_ID', me.id);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
