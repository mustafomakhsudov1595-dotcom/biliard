const { openMap, ctl, reset, stats, W, shot, U } = require('./qm-lib');
(async () => {
  await reset();
  let h = await openMap({}); await W(3500); await shot(h, 'base-raster');
  await h.page.evaluate(() => { document.querySelector('#mst').click(); }); await W(800); await shot(h, 'base-styles');
  console.log(h.errors); console.log(await stats()); await h.close();
})();
