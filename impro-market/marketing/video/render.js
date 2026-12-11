// Deterministic frame render: 1080x1920, 30 fps, 57 s -> frames/f00000.jpg ... in parallel workers.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const FPS = 30, DUR = 56, N = FPS * DUR, WORKERS = 4;
const OUT = path.join(__dirname, 'frames');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const br = await chromium.launch();
  let done = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const p = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.join(__dirname, 'video.html'));
    await p.evaluate(() => window.__ready);
    for (let i = w; i < N; i += WORKERS) {
      await p.evaluate((t) => window.__seek(t), i / FPS);
      await p.screenshot({ path: path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 94 });
      if (++done % 100 === 0) console.log(done + '/' + N, Math.round((Date.now() - t0) / 1000) + 's');
    }
    await p.close();
  }));
  console.log('DONE', N, 'frames', Math.round((Date.now() - t0) / 1000) + 's');
  await br.close();
})();
