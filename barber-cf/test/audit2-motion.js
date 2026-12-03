const { open } = require('./lib');
const CUST = { id: 3601, first_name: 'Muhammadamin', language_code: 'uz' };
(async () => {
  for (const mode of ['reduce', 'lite', 'normal']) {
    const { page, close } = await open({ tab: 'home', user: CUST, viewport: { width: 360, height: 740 } });
    if (mode === 'reduce') await page.emulateMedia({ reducedMotion: 'reduce' });
    if (mode === 'lite') await page.evaluate(() => document.documentElement.classList.add('lite'));
    for (const t of ['home', 'top', 'profile', 'bookings']) {
      await page.evaluate(t => { S.stack = []; go(t) }, t); await page.waitForTimeout(1500);
      const r = await page.evaluate(() => {
        const inf = [...document.querySelectorAll('body *, body *::before')].filter(e => { const s = getComputedStyle(e); return s.animationName !== 'none' && s.animationIterationCount === 'infinite' && parseFloat(s.animationDuration) > .05 }).map(e => (typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + ':' + getComputedStyle(e).animationName);
        const bf = [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return (s.backdropFilter && s.backdropFilter !== 'none') }).length;
        return { inf: [...new Set(inf)].slice(0, 8), backdrop: bf };
      });
      console.log(mode, t, JSON.stringify(r));
      if (t === 'home' || t === 'profile') await page.screenshot({ path: `/tmp/shots/audit2-mode-${mode}-${t}.png` });
    }
    await close();
  }
})();
