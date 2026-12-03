// AUDIT2: emoji in rendered Mini App chrome (uz + ru). BASE=http://127.0.0.1:8795 node test/audit2-emoji.js
const lib = require('./lib'); const { call, U } = require('./audit-lib');
const EMO = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{FE0F}\u{2705}\u{274C}]/u;
(async () => {
  const BR = U(9801, { language_code: 'uz', first_name: 'Emo' }), CL = U(9802, { language_code: 'uz', first_name: 'Emc' });
  const r = await call('/barber/save', { name: 'Emo Barber', phone: '+998901112233', lat: 41.3111, lng: 69.2797, work_start: '00:00', work_end: '23:30', days: '1111111', services: [{ name: 'Cut', price: 50000, minutes: 30 }] }, BR);
  const bid = r.body.id;
  const sl = (await call(`/slots?barber=${bid}&date=${new Date(Date.now() + 5 * 3600e3 + 2 * 86400e3).toISOString().slice(0, 10)}&services=1`, undefined, CL)).body.slots;
  for (const lang of ['uz', 'ru']) {
    for (const [who, user, screens] of [['client', CL, ['S.tab="home";S.stack=[];render()', 'S.tab="top";S.stack=[];render()', 'S.tab="bookings";S.stack=[];render()', 'S.tab="profile";S.stack=[];render()', 'S.tab="map";S.stack=[];render()', `S.tab="home";S.stack=[];render();push(()=>Detail(${bid}))`]], ['barber', BR, ['S.me=await api("/me");S.tab="profile";S.stack=[];S.pseg="panel";BarberDash("new")', 'S.stack=[];push(()=>BarberForm(S.me.barber))', 'S.stack=[];push(()=>ShareP())', 'S.stack=[];push(()=>ManualP())', 'S.stack=[];push(()=>StatsP())']]]) {
      const { page, close } = await lib.open({ tab: 'home', user });
      await page.evaluate(l => localStorage.setItem('lang', l), lang); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
      for (const code of screens) {
        await page.evaluate(`(async()=>{${code}})()`).catch(() => { }); await page.waitForTimeout(1300);
        const t = await page.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, s = n.textContent.trim(); if (s && !/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)) o.push(s); } document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute(a); if (v) o.push('@' + a + ':' + v); })); return o; });
        const hit = t.filter(s => EMO.test(s)); console.log(hit.length ? 'EMOJI ' : 'clean ', lang, who, code.slice(0, 60), hit.length ? JSON.stringify(hit) : '');
      }
      await close();
    }
  }
  process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(2); });
