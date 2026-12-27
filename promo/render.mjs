// node render.mjs            -> frames/*.jpg (960 frames, 30 fps)
// node render.mjs 0.5 2.9 .. -> stills/<t>.jpg
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
const FPS = 30, N = 32 * FPS, W = 6, times = process.argv.slice(2).map(Number);
const m = JSON.parse(readFileSync('shots/meta.json')), META = { ...m.landing, score: m.job.score };
const dir = times.length ? 'stills' : 'frames'; mkdirSync(dir, { recursive: true });
const jobs = times.length ? times.map((t) => [t, String(t)]) : Array.from({ length: N }, (_, i) => [i / FPS, String(i).padStart(4, '0')]);
await Promise.all(Array.from({ length: Math.min(W, jobs.length) }, async (_, w) => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.addInitScript((x) => { window.META = x; }, META);
  await p.goto('file://' + process.cwd() + '/promo.html'); await p.evaluate(() => ready());
  for (let i = w; i < jobs.length; i += W) { await p.evaluate((t) => seek(t), jobs[i][0]); await p.screenshot({ path: `${dir}/${jobs[i][1]}.jpg`, type: 'jpeg', quality: 95 }); }
  await b.close();
}));
