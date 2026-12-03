process.env.BASE = process.env.BASE || 'http://127.0.0.1:8788';
const { open, W, shot, U } = require('./qm-lib');
const zs = (process.argv[2] || '13,14,15,16,17,18').split(',').map(Number);
(async () => {
  const h = await open({ user: U(1), tiles: false, viewport: { width: 390, height: 844 } });
  await h.page.evaluate(() => { localStorage.setItem('mp.style', 'vector'); go('map'); }); await W(3500);
  for (const z of zs) {
    await h.page.evaluate(z => { S.mapObj.setView([41.3111, 69.2797], z, { animate: false }) }, z); await W(2600); await shot(h, `vec-z${z}`);
  }
  console.log(h.errors); await h.close();
})();
