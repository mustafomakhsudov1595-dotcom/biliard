const { open, W, shot, U } = require('./qm-lib');
const only = process.argv.slice(2);
(async () => {
  for (const [w, h] of [[390, 844]]) {
    const hh = await open({ user: U(0), tiles: true, viewport: { width: w, height: h } });
    await hh.page.evaluate(() => go('map')); await W(3000); await shot(hh, `s1-${w}-voyager`);
    // pin tap
    const pts = await hh.page.evaluate(() => [...document.querySelectorAll('.mp-pin-b, .mp-cl')].map(e => e.getBoundingClientRect()).map(r => [r.left + r.width / 2, r.top + r.height / 2, r.width]));
    console.log('markers', pts.length);
    await hh.page.evaluate(() => { localStorage.setItem('mp.style', 'dark'); go('map'); }); await W(2500); await shot(hh, `s1-${w}-dark`);
    await hh.page.evaluate(() => { localStorage.setItem('mp.style', 'sat'); go('map'); }); await W(2500); await shot(hh, `s1-${w}-sat`);
    console.log(hh.errors);
    await hh.close();
  }
})();
