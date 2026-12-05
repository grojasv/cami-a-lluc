// Phone screenshots of the app for the README: node scripts/shots.mjs [outDir]
// Shoots the real screens at 390 × 844 (deviceScaleFactor 3), English UI, the dark night look, on a fixed day with seeded walks:
// home mid-way (Santa Maria del Camí, a streak), the result of a walk that reaches a new town, and the Pasagüell.
// Then frames them into docs/phones.png. The single shots stay in outDir (default: a temporary folder) to look at.
import { chromium } from 'playwright-core';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';
import { frame } from './frame.mjs';

const ID = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const ID = '([^']+)'/)[1];
const STORE = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const STORE = '([^']+)'/)[1]; // the storage prefix
const out = process.argv[2] || mkdtempSync(join(tmpdir(), `${ID}-shots-`));
const DAY = '2027-02-17'; // a Wednesday mid-way through training (?today= is honoured on localhost)
const SEED = {
  lang: 'en', mute: true, since: '2027-01-10', walkId: 6,
  walks: [{ id: 1, d: '2027-01-24', km: 5 }, { id: 2, d: '2027-01-30', km: 9 }, { id: 3, d: '2027-02-06', km: 14 }, { id: 4, d: '2027-02-09', km: 6 },
    { id: 5, d: '2027-02-13', km: 8.5 }, { id: 6, d: '2027-02-16', km: 7 }],
  stamps: { pontdinca: '2027-01-30', figueral: '2027-01-30', santamaria: '2027-02-06' },
};
const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'en-GB', colorScheme: 'dark', hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.addInitScript(([id, seed]) => {
  if (sessionStorage.getItem('shots')) return;
  sessionStorage.setItem('shots', '1');
  sessionStorage.setItem(`${id}.intro`, '1'); // no intro
  for (const [k, v] of Object.entries(seed)) localStorage.setItem(`${id}.${k}`, JSON.stringify(v));
}, [STORE, SEED]);
// A real phone has a status bar on top (env(safe-area-inset-top)); the frame's camera pill stands for it, so leave it room.
const shot = async (name) => { await page.addStyleTag({ content: '.top { padding-top: 40px !important; }' }); await page.waitForTimeout(300); await page.screenshot({ path: join(out, `${name}.png`) }); };
const url = (hash = '') => `${server.url}?today=${DAY}&season=none${hash}`;

await page.goto(url()); await page.locator('#logBtn').waitFor();
await page.evaluate(() => { document.getElementById('bubble').textContent = 'Still dusty from the road, and I love it!'; });
await shot('1-home');
await page.locator('#logBtn').click(); await page.locator('#kmIn').fill('17.5'); await page.locator('#saveBtn').click();
await page.locator('.result').waitFor(); await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
await shot('2-result');
await page.goto(url('#/pass')); await page.locator('.pass-stamps').waitFor();
await shot('3-pass');

await browser.close(); await server.close();
await frame(join(ROOT, 'docs', 'phones.png'), ['1-home', '2-result', '3-pass'].map((n) => ({ file: join(out, `${n}.png`) })));
console.log(`docs/phones.png (single shots in ${out})`);
