// AUDIT2 journey part 2: RU rendering of modal/sheet/booking states + phone formatting + tabbar after reload.
// BASE=http://127.0.0.1:8831 node test/audit2-journey-ru.js   (run after audit2-journey.js on the same worker)
const lib = require('./lib'); const { call, U } = require('./audit-lib');
const latin = t => /[A-Za-z]{3,}/.test(t.replace(/^@[a-z-]+:/, '')) && !/[А-Яа-яЁё]/.test(t);
const known = ['JurRu', 'Journey', 'AudJ', 'Zo', 'Telegram', "O'zbekcha", 'AI', 'TOP', 'QR', 'aud', 'Cut', 'Beard', 'OpenStreetMap', 'JavaScript'];
async function texts(page) { return page.evaluate(() => { const o = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if ((p && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) || (p && p.closest('noscript'))) continue; o.add(t); } document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.add('@' + a + ':' + v); })); return [...o]; }); }
let n = 0; const chk = async (page, l) => { await page.waitForTimeout(700); const t = (await texts(page)).filter(latin).filter(s => !known.some(k => s.includes(k))); console.log(t.length ? 'RU-LEFT' : 'ru-ok  ', l, t.length ? JSON.stringify(t) : ''); await page.screenshot({ path: `/tmp/shots/audit2-jr-${++n}-${l}.png` }); };
(async () => {
  const CU = U(9711, { language_code: 'ru', first_name: 'AudRuCl' });
  const bd = (await call('/barbers', undefined, CU)).body; const b = bd.find(x => x.name === 'JurRu Barber'); if (!b) { console.log('no barber'); process.exit(1); }
  const { page, errors, close } = await lib.open({ tab: 'home', user: CU });
  await page.evaluate(() => localStorage.setItem('lang', 'ru')); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1800);
  console.log('tabbar after reload (ru):', await page.$$eval('.tabbar span', e => e.map(x => x.textContent)), 'aria-label nav:', await page.$eval('.tabbar', e => e.getAttribute('aria-label')));
  await chk(page, 'home');
  await page.evaluate(id => { push(() => Detail(id)); }, b.id); await page.waitForTimeout(1500); await chk(page, 'detail');
  { const sv = await page.$$('.dt-svc,[data-sv],#dtsvc .li, #dtsvcs > *'); if (sv[0]) await sv[0].click(); } await page.waitForTimeout(400);
  await page.click('#go'); await page.waitForTimeout(1500); await chk(page, 'booking');
  const t = await page.$$('#times .time'); if (t[0]) await t[0].click();
  const ph = await page.$('#ph'); console.log('phone prefilled:', await ph.inputValue());
  await ph.fill(''); await ph.type('+998901234567', { delay: 30 }); console.log('typed +998901234567 ->', await ph.inputValue());
  await ph.fill('+998 90 123 45 67'); console.log('fill "+998 90 123 45 67" ->', await ph.inputValue());
  await ph.fill(''); await ph.type('901234567', { delay: 30 }); console.log('typed 901234567 ->', await ph.inputValue());
  await ph.fill(''); await ph.type('+998 90 123 45 67', { delay: 30 }); console.log('typed with spaces ->', await ph.inputValue());
  await page.waitForTimeout(300); await chk(page, 'booking-filled');
  await ph.fill('12'); await page.waitForTimeout(300); console.log('invalid phone -> #ok disabled', await page.$eval('#ok', e => e.disabled).catch(() => null));
  await ph.fill(''); await ph.type('+998901234567', { delay: 20 }); await page.click('#ok'); await page.waitForTimeout(2200); await chk(page, 'success');
  await page.evaluate("S.stack=[];S.tab='bookings';render()"); await page.waitForTimeout(1500); await chk(page, 'bookings');
  console.log('ticket RU:', await page.evaluate(() => document.querySelector('#mb-list').innerText.replace(/\n+/g, ' | ')));
  await page.evaluate(() => document.querySelector('[onclick*="cancelB"]').click()); await page.waitForTimeout(700); await chk(page, 'cancel-confirm');
  console.log('cancel confirm RU:', await page.evaluate(() => (document.querySelector('.mb-ovl,.ovl') || { innerText: '' }).innerText.replace(/\n+/g, ' | ')));
  await page.evaluate(() => [...document.querySelectorAll('.mb-ovl button,.ovl button')].forEach(b => { if (/Нет|Оставить|Назад/.test(b.textContent)) b.click(); })); await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('[onclick*="ReschedP"]').click()); await page.waitForTimeout(1500); await chk(page, 'resched');
  console.log('resched RU:', (await page.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(0, 400));
  await page.evaluate("S.stack=[];S.tab='profile';render()"); await page.waitForTimeout(1500); await chk(page, 'profile');
  await page.evaluate("push(()=>FavP())"); await page.waitForTimeout(1200); await chk(page, 'favorites-empty');
  await page.evaluate("S.stack=[];S.tab='profile';render()"); await page.waitForTimeout(1200);
  await page.click('#pd'); await page.waitForTimeout(600); await chk(page, 'delete-confirm');
  console.log('delete confirm RU:', (await page.evaluate(() => (document.querySelector('.mb-ovl,.ovl') || { innerText: '' }).innerText)).replace(/\n+/g, ' | '));
  await page.evaluate("document.querySelectorAll('.mb-ovl,.ovl').forEach(e=>e.style.display='none');S.stack=[];S.tab='home';render()"); await page.waitForTimeout(1200);
  await page.fill('#q', 'zzzzzz'); await page.waitForTimeout(1000); await chk(page, 'search-empty');
  await page.context().setOffline(true); await page.evaluate("S.stack=[];S.tab='bookings';render()"); await page.waitForTimeout(1500); await chk(page, 'offline-bookings'); await page.context().setOffline(false);
  console.log('errors', errors); await close(); process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
