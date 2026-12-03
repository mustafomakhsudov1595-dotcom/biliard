// AUDIT2 cross-role journeys (customer / barber / admin / language / bot).
// Isolated worker: wrangler dev --local --port 8831 --persist-to /tmp/a2j --var TG_API:http://127.0.0.1:8832 WEBHOOK_SECRET:whsec BOT_TOKEN:123:TEST ADMIN_CODE:adm1n PAY_INFO:Card1234
// Run: BASE=http://127.0.0.1:8831 CAP=8832 node test/audit2-journey.js
const http = require('http');
const lib = require('./lib'); const { call, U, BASE } = require('./audit-lib');
const CAP = +process.env.CAP || 8832, SECRET = 'whsec';
const out = [];
http.createServer((req, res) => { let b = ''; req.on('data', d => b += d); req.on('end', () => { const m = req.url.split('/').pop(); try { out.push({ m, ...JSON.parse(b) }); } catch { out.push({ m, raw: b.slice(0, 80) }); } res.setHeader('content-type', 'application/json'); res.end('{"ok":true,"result":{}}'); }); }).listen(CAP);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const wh = body => fetch(BASE + `/tg/${SECRET}`, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': SECRET }, body: JSON.stringify(body) });
const msg = (id, text, lc) => wh({ message: { chat: { id }, from: { id, first_name: 'U' + id, language_code: lc }, text } });
const cbq = (id, data, lc, mid = 7, text = 'orig') => wh({ callback_query: { id: 'c' + Math.random(), from: { id, first_name: 'U' + id, language_code: lc }, data, message: { chat: { id }, message_id: mid, text } } });
const to = id => out.filter(o => o.chat_id === id && (o.m === 'sendMessage' || o.m === 'editMessageText'));
const last = id => to(id).slice(-1)[0] || {};
const cyr = /[А-Яа-яЁё]/;
let bad = 0; const P = (c, n, i) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, c ? '' : (typeof i === 'string' ? i : JSON.stringify(i) || '').slice(0, 500)); };
const todayTk = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

async function texts(page) {
  return page.evaluate(() => {
    const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if (p && /^(SCRIPT|STYLE)$/.test(p.tagName)) continue; o.add(t); }
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.add('@' + a + ':' + v); }));
    return [...o];
  });
}
const known = ['Azizbek', 'Jur', 'AudJ', 'Journey', 'Telegram', 'AI', 'ID ', 'aud', 'TOP', 'QR', 'Barber ', 'Cut', 'Beard', '+998'];
const latin = t => /[A-Za-z]{3,}/.test(t.replace(/^@[a-z-]+:/, '')) && !/[А-Яа-яЁё]/.test(t);
async function chkRU(page, label) {
  await page.waitForTimeout(700);
  const t = (await texts(page)).filter(latin).filter(s => !known.some(k => s.includes(k)));
  P(!t.length, 'RU complete: ' + label, t);
  await page.screenshot({ path: `/tmp/shots/audit2-j-${label}.png` });
}
async function chkUZ(page, label) {
  await page.waitForTimeout(500);
  const t = (await texts(page)).filter(s => cyr.test(s) && !/Русский|Til \/ Язык|^Язык$|^@aria-label:Til/.test(s));
  P(!t.length, 'UZ has no Cyrillic: ' + label, t);
}
const sheetOpen = page => page.evaluate(() => !!document.querySelector('.ovl,.mb-ovl,.bb-ovl'));

(async () => {
  const C = 9701, BRB = 9702, ADM = 9703;
  const CU = U(C, { language_code: 'uz', first_name: 'AudJourney', last_name: 'Mijoz' });
  const BU = U(BRB, { language_code: 'ru', first_name: 'JurRu', last_name: 'Barber' });
  // ---------------- Journey 2a: barber registers via UI (ru) ----------------
  const bp = await lib.open({ tab: 'profile', user: BU, geo: { latitude: 41.3111, longitude: 69.2797 } });
  const B = bp.page;
  await B.evaluate(() => localStorage.setItem('lang', 'ru')); await B.reload({ waitUntil: 'domcontentloaded' }); await B.waitForTimeout(1500);
  await chkRU(B, 'barber-profile-noreg');
  await B.click('button:has-text("Присоединиться как барбер")').catch(e => P(false, 'RU: "Присоединиться как барбер" button not found', e.message));
  await B.waitForTimeout(1200);
  await chkRU(B, 'barber-form');
  await B.fill('input[data-k="name"]', 'JurRu Barber'); await B.fill('input[data-k="shop"]', 'Journey Shop'); await B.fill('input[data-k="phone"]', '+998901112233'); await B.fill('input[data-k="address"]', 'Journey str 1');
  await B.click('#gl'); await B.waitForTimeout(1200);
  const coords = await B.textContent('#bbmc'); P(/41\.3\d+/.test(coords || ''), 'barber form: location set via Joylashuvim', coords);
  const svcInputs = await B.$$('.bb-svc-name'); if (svcInputs[0]) await svcInputs[0].fill('Cut');
  // work whole day for tests
  await B.evaluate(() => { document.querySelectorAll('[data-day]').forEach(x => { if (!x.classList.contains('on')) x.click(); }); });
  await B.evaluate(() => { const i = document.querySelector('input[data-f=price]'); i.value = 100000; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await B.screenshot({ path: '/tmp/shots/audit2-j-barber-form-filled.png' });
  await B.click('#sv'); await B.waitForTimeout(2000);
  let me = await call('/me', undefined, BU); P(me.body && me.body.barber, 'barber registered through UI', me.body);
  const bid = me.body.barber && me.body.barber.id;
  // set whole-day hours through API (time picker sheet is UI-heavy) so that slots exist any time
  const bb = me.body.barber;
  await call('/barber/save', { ...bb, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: 'Cut', price: 100000, minutes: 30 }, { name: 'Beard', price: 40000, minutes: 30 }], discount: 10 }, BU);
  await B.reload({ waitUntil: 'domcontentloaded' }); await B.waitForTimeout(1500);
  await B.screenshot({ path: '/tmp/shots/audit2-j-barber-dash-empty.png' });
  await chkRU(B, 'barber-dash-empty');

  // ---------------- Journey 1: customer (uz) ----------------
  const cp = await lib.open({ tab: 'home', user: CU, geo: { latitude: 41.3112, longitude: 69.2798 } });
  const P1 = cp.page;
  await P1.evaluate(() => localStorage.setItem('lang', 'uz')); await P1.reload({ waitUntil: 'domcontentloaded' }); await P1.waitForTimeout(1800);
  await chkUZ(P1, 'home');
  const cards = await P1.$$('.hm-card, .hm-c, [onclick^="hmOpen"]'); console.log('home cards', cards.length);
  const listTxt = await P1.textContent('#list').catch(() => ''); P(/Journey|JurRu/.test(listTxt || ''), 'customer sees new barber in nearest list', (listTxt || '').slice(0, 200));
  await P1.screenshot({ path: '/tmp/shots/audit2-j-home-uz.png' });
  // open detail via real click on the card
  await P1.evaluate(id => { const el = [...document.querySelectorAll('#list [onclick]')].find(e => /hmOpen\((\d+)/.test(e.getAttribute('onclick')) && +e.getAttribute('onclick').match(/hmOpen\((\d+)/)[1] === id); if (el) el.click(); else push(() => Detail(id)); }, bid);
  await P1.waitForTimeout(1500);
  await chkUZ(P1, 'detail');
  const svc = await P1.$$('.dt-svc,[data-sv],#dtsvc .li, #dtsvcs > *'); console.log('service els', svc.length);
  if (svc[0]) await svc[0].click(); await P1.waitForTimeout(400);
  const tot = await P1.textContent('#dttot').catch(() => null); console.log('detail total', tot);
  await P1.click('#go').catch(e => P(false, 'detail: #go (Bron qilish) not clickable', e.message)); await P1.waitForTimeout(1500);
  await chkUZ(P1, 'booking');
  const times = await P1.$$('#times .time, .time[data-t]'); P(times.length > 0, 'booking: free slots rendered', times.length);
  const firstT = times[0] ? await times[0].getAttribute('data-t') : null;
  if (times[0]) await times[0].click(); await P1.waitForTimeout(400);
  await P1.fill('#ph', '+998 90 123 45 67').catch(e => P(false, 'booking: phone field', e.message)); await P1.waitForTimeout(300);
  const sumTxt = await P1.textContent('#bksum').catch(() => ''); console.log('summary:', (sumTxt || '').replace(/\s+/g, ' ').slice(0, 160));
  await P1.screenshot({ path: '/tmp/shots/audit2-j-booking-filled.png' });
  const mainBtn = await P1.$('#ok'); if (!mainBtn) P(false, 'booking: #ok confirm button missing'); else { await mainBtn.click(); await P1.waitForTimeout(2200); }
  await P1.screenshot({ path: '/tmp/shots/audit2-j-booking-success.png' });
  await chkUZ(P1, 'booking-success');
  let myb = await call('/my/bookings', undefined, CU); const k1 = myb.body && myb.body[0];
  P(k1 && k1.status === 'pending' && k1.total === 90000, 'booking created with first-visit discount (10% of 100000 = 90000)', k1);
  await sleep(300);
  const nb = to(BRB).filter(o => /Cut|Новая|новая|запис/i.test(o.text || ''));
  P(nb.length && cyr.test(nb[0].text) && !/Yangi bron|Bron/.test(nb[0].text), 'barber (ru) notified of new booking in Russian', nb.map(o => o.text));
  P(nb.length && /reply_markup/.test(JSON.stringify(nb[0])) , 'new-booking notification has confirm/reject buttons', nb[0] && nb[0].reply_markup);
  // tab bookings
  await P1.evaluate("S.stack=[];S.tab='bookings';render()"); await P1.waitForTimeout(1500);
  await chkUZ(P1, 'bookings-uz');
  const card = await P1.textContent('#mb-list').catch(() => ''); P(/Cut/.test(card || ''), 'bookings tab shows booking ticket', (card || '').slice(0, 200));
  await P1.screenshot({ path: '/tmp/shots/audit2-j-bookings-uz.png' });
  // reschedule through UI
  const kRow = await P1.evaluate(() => (S._mbRows || [])[0]);
  const rbtn = await P1.$('[onclick*="ReschedP"]'); P(!!rbtn, 'bookings: reschedule action present');
  if (rbtn) {
    await rbtn.click(); await P1.waitForTimeout(1500); await chkUZ(P1, 'resched');
    const tms = await P1.$$('#rt .time'); const cur = firstT; const pick = await Promise.all(tms.map(t => t.getAttribute('data-t'))); const other = pick.findIndex(t => t !== cur);
    if (other >= 0) { await tms[other].click(); await P1.waitForTimeout(300); await P1.click('#rk'); await P1.waitForTimeout(1800); }
    else P(false, 'resched: no alternative slot', pick);
    myb = await call('/my/bookings', undefined, CU); P(myb.body[0].start !== (kRow && kRow.start) || myb.body[0].date !== (kRow && kRow.date), 'reschedule changed booking time', [kRow && kRow.time, myb.body[0].time]);
    P(myb.body[0].status === 'pending', 'rescheduled booking is pending again', myb.body[0].status);
    const rn = to(BRB).slice(-1)[0]; P(rn && cyr.test(rn.text || ''), 'barber (ru) notified about reschedule in Russian', rn && rn.text);
  }
  // cancel via UI
  await P1.evaluate("S.stack=[];S.tab='bookings';render()"); await P1.waitForTimeout(1300);
  out.length = 0;
  await P1.evaluate(() => document.querySelector('[onclick*="cancelB"]').click()); await P1.waitForTimeout(600);
  await P1.screenshot({ path: '/tmp/shots/audit2-j-cancel-confirm.png' });
  await chkUZ(P1, 'cancel-confirm');
  await P1.evaluate(() => { const b = [...document.querySelectorAll('.mb-ovl button, .ovl button')].find(x => /Ha, bekor/.test(x.textContent)); if (b) b.click(); }); await P1.waitForTimeout(1800);
  myb = await call('/my/bookings', undefined, CU); P(myb.body[0].status === 'cancelled', 'cancel through UI', myb.body[0].status);
  await sleep(300); const cn = to(BRB).slice(-1)[0]; P(cn && cyr.test(cn.text || ''), 'barber (ru) notified about cancellation in Russian', cn && cn.text);
  // slot freed: book again (API) and barber processes
  const slots = await call(`/slots?barber=${bid}&date=${todayTk()}`, undefined, CU);
  const d2 = new Date(Date.now() + 5 * 3600e3 + 86400e3).toISOString().slice(0, 10);
  const sl2 = await call(`/slots?barber=${bid}&date=${d2}&services=${bb.services && bb.services[0] ? bb.services[0].id : ''}&minutes=30`, undefined, CU);
  // fetch the saved service ids
  const bd = await call('/barbers/' + bid, undefined, CU); const sids = bd.body.services.map(s => s.id);
  out.length = 0;
  const bk = await call('/book', { barber: bid, services: [sids[0]], date: d2, time: sl2.body.slots[0], phone: '+998901234567' }, CU); P(bk.status === 200, 'rebook after cancel', bk.body);
  P(bk.body && bk.body.id, 'rebook id'); const k2 = bk.body.id;
  // barber UI: dashboard shows it; confirm via real click
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';render()"); await B.waitForTimeout(1800);
  await chkRU(B, 'barber-dash-with-booking');
  const newTxt = await B.textContent('#bl').catch(() => ''); P(/AudJourney/.test(newTxt || ''), 'barber dashboard shows pending request', (newTxt || '').slice(0, 200));
  out.length = 0;
  await B.click(`.bb-bk[data-id="${k2}"] .bb-btn.go`).catch(e => P(false, 'barber: confirm button missing', e.message)); await B.waitForTimeout(1500);
  await sleep(300);
  const cc = to(C).slice(-1)[0]; P(cc && /Tasdiq|tasdiq/i.test(cc.text || '') && !cyr.test(cc.text || ''), 'customer (uz) notified of confirm in Uzbek', cc && cc.text);
  // mark done: date is tomorrow; is "done" allowed before the time? (observe)
  await B.evaluate("S.bseg='all'"); await B.evaluate(() => bbSeg('all')); await B.waitForTimeout(800);
  const dn = await call(`/barber/bookings/${k2}/status`, { status: 'done' }, BU); P(dn.status === 200, 'barber marks future confirmed booking as done (allowed/blocked?)', dn.body);
  await sleep(300);
  const dc = to(C).slice(-1)[0]; P(dc && !cyr.test(dc.text || ''), 'customer (uz) notified of done in Uzbek (rate prompt)', dc && dc.text);
  console.log('   done msg:', dc && dc.text, JSON.stringify(dc && dc.reply_markup || ''));
  // customer rates via UI
  await P1.evaluate("S.stack=[];S.tab='bookings';S._mbWant='past';render()"); await P1.waitForTimeout(1500);
  await P1.screenshot({ path: '/tmp/shots/audit2-j-bookings-past.png' });
  const rateBtn = await P1.$('[onclick*="rate("]'); P(!!rateBtn, 'history: "Baho berish" button on done booking');
  if (rateBtn) {
    await rateBtn.click(); await P1.waitForTimeout(700); await chkUZ(P1, 'rate-sheet');
    const st = await P1.$$('.mb-star'); await st[4].click({ position: { x: 10, y: 10 } }).catch(() => { }); await P1.evaluate(() => document.querySelectorAll('.mb-star')[4].dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })));
    await P1.fill('#rt', 'Zo\'r xizmat'); await P1.click('#rs'); await P1.waitForTimeout(2200);
    const rv = await call('/barbers/' + bid, undefined, CU); P(rv.body.reviews.length === 1 && rv.body.reviews[0].rating === 5, 'review saved (5 stars)', rv.body.reviews);
  }
  // barber replies to review via UI path (ReviewsP)
  await B.evaluate("push(()=>ReviewsP())"); await B.waitForTimeout(1500); await chkRU(B, 'barber-reviews');
  const rb = await B.$('textarea, .bb-rv-in, input[type=text]'); console.log('reply input present', !!rb);
  const rp = await call('/barber/reply', { review: (await call('/barber/reviews', undefined, BU)).body[0]?.id, text: 'Rahmat!' }, BU); P(rp.status === 200, 'barber reply API', rp.body);
  // review visible, TOP rating
  await P1.evaluate("S.stack=[];S.tab='top';render()"); await P1.waitForTimeout(1500); await chkUZ(P1, 'top-uz');
  const tp = await P1.textContent('#tp').catch(() => ''); P(/JurRu|Journey/.test(tp || ''), 'leaderboard lists rated barber', (tp || '').slice(0, 200));
  await P1.screenshot({ path: '/tmp/shots/audit2-j-top-uz.png' });
  // detail shows review + reply
  await P1.evaluate(id => { S.stack = []; S.tab = 'home'; render(); push(() => Detail(id)); }, bid); await P1.waitForTimeout(1500);
  const dtx = await P1.textContent('body'); P(/Zo.r xizmat/.test(dtx) && /Rahmat!/.test(dtx), 'detail shows review text and barber reply', dtx.slice(0, 100));
  // favorites through UI heart
  const heart = await P1.$('[onclick*="fav("],#dtsave,[aria-label="Sevimli"]'); console.log('heart', !!heart);
  const fv = await call('/favorites', { barber: bid }, CU); P(fv.status === 200, 'favorite toggle API', fv.body);
  await P1.evaluate("S.stack=[];S.tab='profile';render()"); await P1.waitForTimeout(1500); await chkUZ(P1, 'profile-uz');
  const pstat = await P1.evaluate(() => [...document.querySelectorAll('.pf-st')].map(e => e.textContent.replace(/\s+/g, ' ').trim())); console.log('profile stats', pstat);
  P(pstat[0] && /^\d*[1-9]/.test(pstat[0]) && pstat[1] && /1/.test(pstat[1]) && pstat[2] && /1/.test(pstat[2]), 'profile stats: total>=1, done=1, favs=1', pstat);
  await P1.evaluate("push(()=>FavP())"); await P1.waitForTimeout(1300);
  P(/JurRu/.test(await P1.textContent('#pf-fl')), 'favorites list shows barber');

  // ---------------- Journey 2b: promo ----------------
  out.length = 0;
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';render()"); await B.waitForTimeout(1500);
  const promoNoAdmin = await call('/barber/promo', { days: 7 }, BU); P(promoNoAdmin.status === 400 && cyr.test(promoNoAdmin.body.error || ''), 'promo request with no admin -> ru error', promoNoAdmin.body);
  console.log('   (no-admin promo UX: user sees', promoNoAdmin.body && promoNoAdmin.body.error, ')');
  await msg(ADM, `/admin adm1n`, 'uz'); await sleep(400);
  P(/admin/i.test(last(ADM).text || ''), 'admin enrolls via /admin code', last(ADM).text);
  out.length = 0;
  await B.evaluate("promoSheet()"); await B.waitForTimeout(1000); await chkRU(B, 'promo-sheet');
  await B.screenshot({ path: '/tmp/shots/audit2-j-promo-sheet.png' });
  await B.click('#pg').catch(e => P(false, 'promo: send button', e.message)); await B.waitForTimeout(1500);
  await sleep(300);
  const ap = to(ADM).slice(-1)[0]; P(ap && /pr:ok:/.test(JSON.stringify(ap.reply_markup || '')), 'admin received promo request with approve button', ap);
  const bp1 = to(BRB).slice(-1)[0]; P(bp1 && cyr.test(bp1.text || '') && /Card1234/.test(bp1.text), 'barber (ru) receives promo-request ack with payment info in Russian', bp1 && bp1.text);
  const pid = ap && JSON.parse(JSON.stringify(ap.reply_markup)).inline_keyboard[0][0].callback_data;
  // pending state in UI
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';render()"); await B.waitForTimeout(1500);
  const pr1 = await B.textContent('#pr').catch(() => ''); P(/рассмотр/.test(pr1 || ''), 'barber panel shows pending promo (RU)', pr1);
  out.length = 0;
  await cbq(ADM, pid, 'uz', 9, 'req text'); await sleep(600);
  const pk = to(BRB).slice(-1)[0]; P(pk && cyr.test(pk.text || '') && /ТОП|TOP/.test(pk.text), 'barber (ru) receives promo approval in Russian', pk && pk.text);
  // customer: top tab ads + home TOP
  const topr = await call('/top', undefined, CU); P(topr.body.ads.length === 1 && topr.body.ads[0].id === bid, 'TOP ads include barber after approval', topr.body.ads.map(a => a.id));
  await P1.evaluate("S.stack=[];S.tab='top';render()"); await P1.waitForTimeout(1500);
  await P1.screenshot({ path: '/tmp/shots/audit2-j-top-ad-uz.png' });
  const tp2 = await P1.textContent('#tp'); P(/TOP|Reklama|Tavsiya/i.test(tp2), 'customer top tab shows TOP/ad section', tp2.slice(0, 200));
  await chkUZ(P1, 'top-ad-uz');
  await P1.evaluate("S.stack=[];S.tab='home';render()"); await P1.waitForTimeout(1500); await P1.screenshot({ path: '/tmp/shots/audit2-j-home-top-uz.png' });
  // barber panel promo active
  await B.evaluate("S.stack=[];S.tab='profile';S.pseg='panel';render()"); await B.waitForTimeout(1500);
  const pr2 = await B.textContent('#pr').catch(() => ''); P(/ТОП/.test(pr2 || '') && /\d/.test(pr2 || ''), 'barber panel: TOP active in RU', pr2);
  await chkRU(B, 'barber-panel-top');
  // second approve click (double) -> alert
  await cbq(ADM, pid, 'uz', 9, 'req text'); await sleep(300);

  // ---------------- Journey 3: language ----------------
  // 3a. web switch uz->ru via profile toggle, no reload needed, then reload
  await P1.evaluate("S.stack=[];S.tab='profile';render()"); await P1.waitForTimeout(1500);
  await P1.click('.pf-lang button:nth-child(3)'); await P1.waitForTimeout(1500);
  await chkRU(P1, 'profile-after-switch-ru');
  P((await P1.evaluate(() => localStorage.getItem('lang'))) === 'ru', 'lang stored ru');
  const srv1 = await call('/me', undefined, CU); P(srv1.body.lang === 'ru', 'server-side users.lang updated when user switches language in the Mini App (bot should follow)', 'server lang=' + srv1.body.lang);
  for (const [tab, lbl] of [['home', 'home'], ['map', 'map'], ['top', 'top'], ['bookings', 'bookings'], ['profile', 'profile']]) {
    await P1.evaluate(t => { S.stack = []; S.tab = t; render(); }, tab); await P1.waitForTimeout(1500); await chkRU(P1, 'ru-' + lbl);
  }
  await P1.evaluate("S.stack=[];S.tab='bookings';S._mbWant='past';render()"); await P1.waitForTimeout(1500); await chkRU(P1, 'ru-bookings-past');
  const pastTxt = await P1.evaluate(() => document.querySelector('#mb-list').innerText); console.log('past RU:', pastTxt.replace(/\n+/g, ' | ').slice(0, 300));
  P(!/so'm|daq/.test(pastTxt), 'RU history has no uz units', pastTxt);
  await P1.evaluate(id => { S.stack = []; S.tab = 'home'; render(); push(() => Detail(id)); }, bid); await P1.waitForTimeout(1500); await chkRU(P1, 'ru-detail');
  const dtr = await P1.evaluate(() => document.body.innerText); console.log('RU detail text:', dtr.replace(/\n+/g, ' | ').slice(0, 600));
  // booking flow in ru
  await P1.evaluate(() => { const s = document.querySelector('.dt-svc,#dtsvcs > *,#dtsvc > *'); if (s) s.click(); }); await P1.waitForTimeout(300);
  await P1.click('#go').catch(() => { }); await P1.waitForTimeout(1500); await chkRU(P1, 'ru-booking');
  const bkt = await P1.evaluate(() => document.body.innerText); console.log('RU booking text:', bkt.replace(/\n+/g, ' | ').slice(0, 700));
  // reload keeps ru
  await P1.reload({ waitUntil: 'domcontentloaded' }); await P1.waitForTimeout(1800);
  P((await P1.evaluate(() => LANG)) === 'ru', 'lang persists after reload');
  // 3b. bot /til as ru-user stored in DB; customer receives ru notifications. Customer currently ru in web but server? (see check above)
  out.length = 0;
  await msg(C, '/til', 'uz'); await sleep(300);
  P(/lg:ru/.test(JSON.stringify(last(C).reply_markup || '')), 'bot /til shows language picker');
  await cbq(C, 'lg:ru', 'uz', 11, 'x'); await sleep(500);
  const meAfterBot = await call('/me', undefined, CU); P(meAfterBot.body.lang === 'ru', 'bot lg:ru stored', meAfterBot.body.lang);
  P(cyr.test(last(C).text || ''), 'bot menu after lg:ru in Russian', last(C).text);
  // Now notification to customer in ru: barber confirms a new booking
  const d3 = new Date(Date.now() + 5 * 3600e3 + 2 * 86400e3).toISOString().slice(0, 10);
  const sl3 = await call(`/slots?barber=${bid}&date=${d3}&minutes=30`, undefined, CU);
  const bk3 = await call('/book', { barber: bid, services: [sids[1]], date: d3, time: sl3.body.slots[0], phone: '+998901234567' }, CU);
  out.length = 0;
  await call(`/barber/bookings/${bk3.body.id}/status`, { status: 'confirmed' }, BU); await sleep(300);
  const rc = to(C).slice(-1)[0]; P(rc && cyr.test(rc.text || ''), 'customer (ru via bot) notified of confirm in Russian', rc && rc.text);
  // web after bot switch: what does the Mini App show for a fresh device (empty localStorage)?
  const fresh = await lib.open({ tab: 'home', user: { ...CU, language_code: 'uz' } });
  await fresh.page.waitForTimeout(1000);
  const flang = await fresh.page.evaluate(() => LANG); P(flang === 'ru', 'Mini App on a fresh device follows language chosen in the bot (server lang=ru) ', 'LANG=' + flang);
  await fresh.close();
  // bot back to uz via bot, web (localStorage ru) vs server uz
  await cbq(C, 'lg:uz', 'uz', 12, 'x'); await sleep(400);
  const lUz = last(C); P(/Barber topish|Asosiy/.test(JSON.stringify(lUz)), 'bot back to uz');
  await P1.reload({ waitUntil: 'domcontentloaded' }); await P1.waitForTimeout(1500);
  P((await P1.evaluate(() => LANG)) === 'uz', 'after switching to uz in bot, Mini App (same device, localStorage ru) shows uz', 'LANG=' + await P1.evaluate(() => LANG));
  // ---------------- delete account ----------------
  await P1.evaluate(() => { localStorage.setItem('lang', 'uz'); }); await P1.reload({ waitUntil: 'domcontentloaded' }); await P1.waitForTimeout(1500);
  await P1.evaluate("S.stack=[];S.tab='profile';render()"); await P1.waitForTimeout(1500);
  out.length = 0;
  await P1.click('#pd'); await P1.waitForTimeout(600); await chkUZ(P1, 'delete-confirm'); await P1.screenshot({ path: '/tmp/shots/audit2-j-delete-confirm.png' });
  await P1.evaluate(() => { const b = [...document.querySelectorAll('.mb-ovl button, .ovl button')].find(x => /Ha, o.chirish/.test(x.textContent)); if (b) b.click(); }); await P1.waitForTimeout(2000);
  await sleep(300);
  const after = await call('/my/bookings', undefined, CU); P(after.body.length === 0, 'after delete: customer bookings gone', after.body.length);
  const fv2 = await call('/favorites', undefined, CU); P(Array.isArray(fv2.body) && !fv2.body.length, 'after delete: favorites gone', fv2.body);
  const bn = to(BRB).filter(o => /Cut|Beard|отмен/i.test(o.text || '')); console.log('   barber msgs after delete:', bn.map(o => (o.text || '').slice(0, 80)));
  P(bn.length > 0 && cyr.test(bn[bn.length - 1].text), 'barber told (ru) about cancelled active booking after customer delete', bn.map(o => o.text));
  const bslots = await call(`/slots?barber=${bid}&date=${d3}&minutes=30`, undefined, BU); P(bslots.body.slots.includes(sl3.body.slots[0]), 'slot freed after account delete');
  const rv2 = await call('/barbers/' + bid, undefined, BU); console.log('   review after customer delete:', JSON.stringify(rv2.body.reviews.map(r => [r.client_name, r.rating])), 'rating', rv2.body.rating);
  const me2 = await call('/me', undefined, CU); console.log('   /me after delete lang=', me2.body && me2.body.lang);
  await P1.screenshot({ path: '/tmp/shots/audit2-j-after-delete.png' });
  console.log('page errors customer:', cp.errors, 'barber:', bp.errors); P(!cp.errors.length && !bp.errors.length, 'no console/page errors');
  console.log('BAD count', bad);
  await cp.close(); await bp.close(); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
