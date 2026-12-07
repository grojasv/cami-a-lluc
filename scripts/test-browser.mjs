// The app in a real browser (Google Chrome through playwright-core): node scripts/test-browser.mjs
// Needs `npm install` once (dev tooling only: the app itself has no dependencies) and Google Chrome.
// Covers: the intro (plays, never flashes the hub, a tap skips it, no replay, ?intro, reduced motion), the language
// switch, the screens (home with the route, the log sheet, the result and its skip, share cards, the Pasagüell, march mode), persistence, the footer,
// What's new, mute and install help, the kit (costumes, backup, secrets, sound, share), the update flow and offline, and the
// smallest supported screen (docs/CONVENTIONS.md § 10): nothing cut off at 360×640, 390×844, 412×915 and in landscape
// 640×360 and 844×390, light and dark; the main action on screen without scrolling at 360×640; text at 130 % on 360×640
// and 160 % on 390×844. Any page error fails the test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const ID = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const ID = '([^']+)'/)[1];
const STORE = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const STORE = '([^']+)'/)[1]; // the storage prefix
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
let bumped = false; // the update test flips this to serve a newer sw.js
const server = await serve({ rewrite: (file, body) => (bumped && file === '/sw.js' ? body.toString().replace(/const CACHE = '([^']+)'/, "const CACHE = '$1-next'") : body) });
const URL_ = server.url;
const browser = await chromium.launch({ channel: 'chrome' });

let passed = 0, failed = 0;
// text: the player's text size in per cent (130 = 130 %): the browser's default font size, as a text-size setting sets it.
// It reaches what the app sizes in rem/em (so the app writes its font sizes in rem/em, not px, on html and body).
// ONLY=<regular expression> runs only the tests whose name matches (while working on one feature).
async function test(name, { width = 390, height = 844, dark = false, motion = 'no-preference', sw = false, setup, text = 100, locale = 'es-ES' } = {}, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: motion, locale, hasTouch: true, serviceWorkers: sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Muted, so the test makes no noise; the first-paint probe records what the first frame would show.
  await page.addInitScript(([id, s]) => {
    try {
      if (!sessionStorage.getItem('test.init')) { sessionStorage.setItem('test.init', '1'); localStorage.setItem(`${id}.mute`, 'true'); for (const [k, v] of Object.entries(s || {})) localStorage.setItem(`${id}.${k}`, JSON.stringify(v)); }
    } catch { /* about:blank and data: pages have no storage */ }
    requestAnimationFrame(() => {
      const top = document.querySelector('.top');
      window.__firstFrame = { intro: document.documentElement.classList.contains('kit-intro'), hubShown: !!top && getComputedStyle(top).visibility !== 'hidden' };
    });
  }, [STORE, setup]);
  if (text !== 100) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } });
  try {
    await fn(page, ctx);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${width}×${height}${dark ? ' dark' : ''}${text !== 100 ? ` text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 8).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const playing = (page) => page.evaluate(() => document.documentElement.classList.contains('kit-intro'));
const stored = (page, k) => page.evaluate(([id, key]) => JSON.parse(localStorage.getItem(`${id}.${key}`)), [STORE, k]);
async function hub(page, url = URL_) { // open the app and wait until the intro (if any) is over
  await page.goto(url);
  await page.locator('.hero').waitFor({ state: 'attached' });
  await page.waitForFunction(() => !document.documentElement.classList.contains('kit-intro') && !document.getElementById('intro'), null, { timeout: 4000 });
}
// Nothing wider than the screen, nothing that leaves it sideways, and no text cut by its own box.
async function fits(page, selectors, where) {
  const bad = await page.evaluate((sels) => {
    const out = [], W = innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) {
      const all = document.querySelectorAll(sel);
      if (!all.length) out.push(`${sel} is missing`);
      for (const e of all) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue; // hidden at this size
        const text = `${sel} «${e.textContent.trim().slice(0, 24)}»`;
        if (r.left < -1 || r.right > W + 1) out.push(`${text} leaves the screen (${Math.round(r.left)} to ${Math.round(r.right)})`);
        const cs = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`${text} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
      }
    }
    return out;
  }, selectors);
  assert.deepEqual(bad, [], where);
}
// The bottom nav must not hide the last thing on the page: scrolled to the end, the footer sits above it.
async function clearOfNav(page, where) {
  const gap = await page.evaluate(() => {
    scrollTo(0, document.documentElement.scrollHeight);
    const nav = document.getElementById('nav');
    return nav.hidden ? 1 : nav.getBoundingClientRect().top - document.querySelector('.foot .ver').getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 0, `${where}: the footer is under the bottom nav (${gap}px)`);
}
const SHELL = ['.top', '.brand', '.langs', '#muteBtn', '.foot .ver', '.nav a'];

// ---------- the app's own: a fixed day (?today=, honoured on localhost only), walks, the screens ----------
const DAY = '2026-12-05'; // a Saturday, 245 days before the march
const on = (day = DAY, hash = '') => `${URL_}?today=${day}${hash}`;
const W = (...pairs) => pairs.map(([d, km], i) => ({ id: i + 1, d, km }));
// Opens the log sheet, types the km (and another day), saves, and waits for the result screen.
async function logWalk(page, km, { day, wait = true } = {}) {
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').fill(String(km));
  if (day) { await page.locator('#otherDay').click(); await page.locator('#dayIn').fill(day); await page.locator('#dayIn').dispatchEvent('change'); }
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  if (wait) await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 }); // the celebration is over
}
const MID = { walks: W(['2027-02-01', 5], ['2027-02-06', 14], ['2027-02-08', 6], ['2027-02-15', 7]), walkId: 4, stamps: { pontdinca: '2027-02-06', figueral: '2027-02-06', santamaria: '2027-02-06' } };

// ---------- the smallest supported screen (docs/CONVENTIONS.md § 10) ----------
// The floor is 360×640 in portrait and 640×360 in landscape; 390×844 and 412×915 are the common phones. Below the floor nothing is tested.
const SIZES = [[360, 640], [390, 844], [412, 915], [640, 360], [844, 390]];
async function everyScreen(page) { // home, the log sheet, the result with new towns, the Pasagüell, What's new, changelog
  await hub(page, on());
  await fits(page, [...SHELL, '.hero', '.bubble', '.route-card', '.count-pill', '.walker', '.rl', '.where', '.where-title', '#proposeBtn', '.week', '.week-state', '#logBtn', '#installBtn'], 'home');
  await clearOfNav(page, 'home');
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').waitFor();
  await page.locator('#otherDay').click();
  await fits(page, ['.kit-sheet', '.kit-sheet-head h2', '.km-row', '.km-step', '.km-box', '.chip', '#otherDay', '.day-pick', '.group-tick', '#saveBtn'], 'log sheet');
  await page.locator('#groupIn').check(); // a walk with the group: its boots in the Pasagüell
  await page.locator('#kmIn').fill('14');
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  await fits(page, [...SHELL, '.bubble', '.route-card', '.dl', '.new-stamp', '#shareBtn', '#doneBtn'], 'result');
  await clearOfNav(page, 'result');
  await page.locator('#doneBtn').click();
  await page.locator('.where').waitFor();
  await fits(page, [...SHELL, '.where-title', '.week', '.streak', '#logBtn'], 'home with a town and a streak');
  await page.locator('.nav a[href="#/pass"]').click();
  await page.locator('.pass-stamps').waitFor();
  await fits(page, [...SHELL, '.pass-stamp', '.totals li', '.walk-row', '.walk-group', '.walk-del'], 'Pasagüell');
  await page.locator('.walk-del').first().click();
  await fits(page, ['.walk-ask', '[data-act=delYes]', '[data-act=delNo]'], 'Pasagüell, asking before a delete');
  await clearOfNav(page, 'Pasagüell');
  await page.goto(on(DAY, '#/news'));
  await fits(page, [...SHELL, '.news li', '.news p'], 'What\'s new');
  await page.locator('a[href="#/changelog"]').click();
  await page.locator('#clog h3').first().waitFor();
  await fits(page, [...SHELL, '#clog', '#clog li'], 'changelog');
}
// The main action is on screen without scrolling: inside the viewport and above the bottom nav.
async function onScreen(page, sel, where) {
  const r = await page.evaluate((s) => {
    const nav = document.getElementById('nav'), b = document.querySelector(s).getBoundingClientRect();
    return { top: b.top, bottom: b.bottom, limit: nav && !nav.hidden ? nav.getBoundingClientRect().top : innerHeight, scrolled: scrollY };
  }, sel);
  assert.ok(r.scrolled === 0 && r.top >= 0 && r.bottom <= r.limit + 1, `${where}: ${sel} is not on screen without scrolling (${Math.round(r.top)} to ${Math.round(r.bottom)}, visible to ${Math.round(r.limit)})`);
}
for (const [width, height] of SIZES) for (const dark of [false, true]) {
  await test('screens fit: home, log sheet, result, Pasagüell, What\'s new, changelog', { width, height, dark }, everyScreen);
}
await test('text at 130 % on the floor: screens fit', { width: 360, height: 640, text: 130 }, everyScreen);
await test('text at 160 % on 390×844: screens fit', { width: 390, height: 844, text: 160 }, everyScreen);
for (const lang of ['es', 'ca', 'en']) {
  await test(`one screen at the floor (${lang}): home's button shows without scrolling, first open and mid-way`, { width: 360, height: 640, setup: { lang } }, async (page) => {
    await hub(page, on());
    await onScreen(page, '#logBtn', 'home, first open');
    await page.evaluate(([id, s]) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(`${id}.${k}`, JSON.stringify(v)); }, [STORE, MID]);
    await page.goto(on('2027-02-17'));
    await page.locator('.where').waitFor();
    assert.match(await page.locator('.where-title').innerText(), /Santa Maria del Camí/);
    await onScreen(page, '#logBtn', 'home with Santa Maria del Camí, the longest name');
    await onScreen(page, '.week .bar', 'home: the week');
  });
}
await test('landscape 640×360: home in two columns, the button reachable, nothing sideways', { width: 640, height: 360 }, async (page) => {
  await hub(page, on());
  const [hero, where] = await Promise.all([page.locator('.hero').boundingBox(), page.locator('.where').boundingBox()]);
  assert.ok(where.x > hero.x + hero.width - 2, 'the route on the left, the rest on the right');
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').waitFor();
});

// ---------- the intro ----------
await test('intro: plays with no flash of the hub, a tap skips it, no replay, ?intro forces it, the hub works after', {}, async (page) => {
  await page.goto(URL_);
  await page.locator('#intro').waitFor();
  assert.ok(await playing(page), 'the intro plays when the app opens');
  const first = await page.evaluate(() => window.__firstFrame);
  assert.ok(first.intro && !first.hubShown, `the first frame hides the hub (${JSON.stringify(first)})`);
  assert.equal(await page.locator('.top').evaluate((e) => getComputedStyle(e).visibility), 'hidden', 'the hub is hidden under the intro');
  await page.mouse.click(8, 600); // a tap anywhere
  assert.ok(!(await playing(page)), 'a tap skips the intro');
  await page.locator('#intro').waitFor({ state: 'detached', timeout: 600 });
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.ok(!(await playing(page)) && !(await page.locator('#intro').count()), 'a reload in the same session does not replay it');
  await page.goto(`${URL_}?intro`);
  await page.locator('#intro').waitFor();
  assert.ok(await playing(page), '?intro forces the intro');
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 3000 }); // it ends by itself, in about 2 s
  await page.locator('#logBtn').click(); // the hub works after the intro: nothing left on top of it
  await page.locator('#kmIn').waitFor();
});
await test('intro: never on a deep link', {}, async (page) => {
  await page.goto(`${URL_}#/pass`);
  await page.locator('.pass-stamps').waitFor();
  assert.ok(!(await playing(page)) && !(await page.locator('#intro').count()), 'no intro outside the hub');
});
await test('reduced motion: no intro even with ?intro; the result is there at once: Llum arrived, stamps on, no bursts', { motion: 'reduce' }, async (page) => {
  await page.goto(`${on()}&intro`);
  await page.locator('.hero').waitFor();
  assert.ok(!(await playing(page)) && !(await page.locator('#intro').count()), 'no intro with reduced motion');
  await logWalk(page, 14, { wait: false });
  assert.equal(await page.locator('.pending').count(), 0, 'nothing waits to appear');
  assert.equal(await page.locator('.new-stamp.inked').count(), 3, 'every stamp at once');
  assert.ok(await page.locator('#walker svg.pose-cheer').count(), 'Llum has arrived');
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 3000 });
  assert.equal(await page.locator('.fx-bubble, .fx-star').count(), 0, 'no burst with reduced motion');
});

// ---------- languages ----------
await test('languages: ES from the phone, EN and CA by tap, remembered', {}, async (page) => {
  await hub(page, on());
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'es', 'Spanish from the phone\'s language');
  assert.equal((await page.locator('.nav a').first().innerText()).trim().split('\n').pop(), 'Camí');
  assert.match(await page.locator('.where-title').innerText(), /Estás en Palma, en la Plaça Güell/);
  assert.match(await page.locator('#logBtn').innerText(), /He caminado hoy/);
  await page.locator('.langs [data-lang=en]').click();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.match(await page.locator('.nav').innerText(), /Camí[\s\S]*Pasagüell/);
  assert.match(await page.locator('.where-title').innerText(), /You are in Palma/);
  assert.match(await page.locator('.where-next').innerText(), /First town: Pont d'Inca\. A 4 km walk gets you there\. No rush: around Saturday 19 December\./);
  assert.match(await page.locator('.count-pill').innerText(), /245 days to go/);
  assert.equal(await page.locator('.langs [data-lang=en]').getAttribute('aria-pressed'), 'true');
  await page.reload();
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'the choice is remembered');
  await page.locator('.langs [data-lang=ca]').click();
  assert.match(await page.locator('.where-title').innerText(), /Ets a Palma/);
  assert.match(await page.locator('#logBtn').innerText(), /Avui he caminat/);
  assert.match(await page.locator('.count-pill').innerText(), /Falten 245 dies/);
  assert.equal(await stored(page, 'lang'), 'ca');
  await logWalk(page, 14);
  assert.match(await page.locator('.dl-route').innerText(), /Has arribat a Santa Maria del Camí! 3 segells de cop\./, 'the result in Catalan, the town untranslated');
  assert.equal(await page.locator('.new-stamp.inked').count(), 3);
});

// ---------- home ----------
await test('home: a first open is Llum in Palma, the countdown, the week not started, and the button', {}, async (page) => {
  await hub(page, on());
  assert.match(await page.locator('.count-pill').innerText(), /Faltan 245 días/);
  assert.match(await page.locator('.where-next').innerText(), /Primer pueblo: Pont d'Inca\. Llegas con una caminata de 4 km\. Sin prisa: hacia el sábado, 19 de diciembre\./);
  assert.match(await page.locator('.week-state').innerText(), /Por empezar/);
  assert.equal(await page.locator('.streak').count(), 0, 'no streak yet: no flame');
  assert.equal(await page.locator('.week .bar i').evaluate((e) => e.getBoundingClientRect().width), 0, 'an empty bar');
  assert.ok(!/\d/.test(await page.locator('.week').innerText()), 'the week shows no numbers');
  const [x, start] = await page.evaluate(() => [document.querySelector('#heroMascot').style.getPropertyValue('--x'), App.walk.at(0).x]);
  assert.equal(parseFloat(x), start, 'Llum stands at the start');
  assert.ok(await page.locator('#heroMascot svg.pose-stretch').count(), 'ready for a first walk: stretching');
  assert.equal(await page.locator('#heroMascot .mascot-gear').count(), 0, 'no gear: the stamps are the only rewards');
  assert.equal(await page.locator('.sky .moon').count(), 0, 'no moon in the sky: Llum is the moon');
  assert.equal(await page.locator('.rl.on').innerText(), 'Palma');
  assert.equal(await stored(page, 'since'), DAY, 'the first open is remembered (Llum gets sleepy a week after it)');
});
await test('home: Llum stands on the line, wears no gear, and her pose follows the mood (sleepy after days with no walk)', { setup: MID }, async (page) => {
  await hub(page, on('2027-02-27'));
  assert.ok(await page.locator('#heroMascot svg.pose-sleepy').count(), 'twelve days with no walk: sleepy');
  assert.equal(await page.locator('#heroMascot .mascot-gear').count(), 0, 'three towns, still no gear: the stamps are the rewards');
  // the moon floats just over the line (a fifth of her width), so the stretch walked shows under her boots
  const gap = await page.evaluate(() => {
    const w = document.getElementById('heroMascot'), chart = document.querySelector('.chart').getBoundingClientRect(), b = w.querySelector('svg').getBoundingClientRect();
    const k = Math.min(14, 35), p = App.walk.at(k);
    return Math.abs((chart.top + (chart.height * p.y) / 100) - (b.top + b.height * (206 / 220)) - w.getBoundingClientRect().width * 0.2);
  });
  assert.ok(gap < 4, `Llum floats just over the line (${gap.toFixed(1)}px off)`);
  await hub(page, on('2027-02-16'));
  assert.ok(await page.locator('#heroMascot svg.pose-idle').count(), 'walked yesterday: fresh and calm');
  assert.match(await page.locator('.week-state').innerText(), /Semana empezada/, '7 km of 18: under half, in words');
  assert.match(await page.locator('.where-next').innerText(), /Siguiente pueblo: Consell\. Llegas con una caminata de 17 km\. Sin prisa: hacia el sábado, 13 de marzo\./);
  await hub(page, on('2027-04-03'));
  assert.match(await page.locator('.where-next').innerText(), /hacia el sábado, 17 de abril/, 'a target date gone by quietly becomes a later Saturday');
});
await test('home: before the first walk Llum talks when tapped, with a line for the moment', {}, async (page) => {
  await hub(page, on());
  const before = await page.locator('#bubble').innerText();
  await page.locator('#heroMascot').click();
  await page.waitForTimeout(50);
  const after = await page.locator('#bubble').innerText();
  assert.notEqual(after, before, 'a tap on Llum gets a new line');
  assert.ok(after.length > 3 && !/^(near|ready|poke|night|streak)$/.test(after), `a real line, not a pool name (${after})`);
});
await test('home: the march night does not break it; after Caimari the last stretch is the real night', { setup: { walks: W(['2027-07-01', 36]), walkId: 1 } }, async (page) => {
  await hub(page, on('2027-08-07T12:00')); // the morning of the march day: still training (march mode starts at 18:00)
  assert.match(await page.locator('.count-pill').innerText(), /¡La marcha es hoy!/);
  assert.match(await page.locator('.where-next').innerText(), /solo queda la noche de verdad/);
  await hub(page, on('2027-08-20'));
  assert.ok(await page.locator('.count-pill').innerText());
});

// ---------- logging a walk ----------
await test('log: 3 km on a first open: the week moves, the town does not; the line says so', {}, async (page) => {
  await hub(page, on());
  await logWalk(page, 3);
  assert.deepEqual(await stored(page, 'walks'), [{ id: 1, d: DAY, km: 3 }]);
  assert.equal(await stored(page, 'walkId'), 1);
  assert.match(await page.locator('.dl-week').innerText(), /3\skm más para tu semana\./, 'the km just saved');
  assert.match(await page.locator('.dl-route').innerText(), /Sigues en Palma\. Para Pont d'Inca hace falta una de 4 km\./);
  assert.equal(await page.locator('.new-stamp').count(), 0, 'no stamp');
  await page.locator('#doneBtn').click();
  await page.locator('.where').waitFor();
  assert.match(await page.locator('.week-state').innerText(), /Semana empezada/, '3 of 8: the bar fills, in words');
  await page.waitForFunction(() => document.querySelector('.week .bar i').getBoundingClientRect().width > 10, null, { timeout: 3000 }); // the bar fills
  assert.match(await page.locator('.where-title').innerText(), /Estás en Palma/, 'the town has not');
});
await test('log: a first walk of 14 km gives three stamps at once, Santa Maria del Camí; a later 5 km moves only the week', {}, async (page) => {
  await hub(page, on());
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').fill('14');
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  assert.ok(await page.evaluate(() => Kit.update.isBusy()), 'busy while Llum walks: an update waits');
  assert.ok(await page.locator('#walker svg.pose-walk').count(), 'Llum walks the stretch');
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  assert.ok(await page.locator('#walker svg.pose-cheer').count(), 'and arrives');
  assert.match(await page.locator('.dl-route').innerText(), /¡Has llegado a Santa Maria del Camí! 3 sellos de golpe\./);
  assert.match(await page.locator('.dl-week').innerText(), /¡Semana ganada con 14\skm! Racha de 1 semana\./);
  assert.equal(await page.locator('.new-stamp.inked').count(), 3, 'three stamps');
  assert.deepEqual(await page.locator('.new-stamp').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))),
    ['Pont d\'Inca: sellado el sábado, 5 de diciembre', 'Es Figueral: sellado el sábado, 5 de diciembre', 'Santa Maria del Camí: sellado el sábado, 5 de diciembre']);
  assert.equal(await page.locator('.new-stamps figcaption').count(), 0, 'only the stamps thump in: no gear lines');
  assert.deepEqual(await stored(page, 'stamps'), { pontdinca: DAY, figueral: DAY, santamaria: DAY });
  assert.ok((await page.locator('#bubble').innerText()).length > 3, 'Llum says a line');
  await page.locator('#doneBtn').click();
  await page.locator('.where').waitFor();
  assert.match(await page.locator('.where-title').innerText(), /Has llegado a Santa Maria del Camí/);
  assert.match(await page.locator('.streak').innerText(), /🔥 1 semana/);
  await logWalk(page, 5, { day: '2026-12-04' });
  assert.match(await page.locator('.dl-route').innerText(), /Sigues en Santa Maria del Camí\. Para Consell hace falta una de 17 km\./);
  assert.match(await page.locator('.dl-week').innerText(), /5\skm más para tu semana\./);
  assert.equal(await page.locator('.new-stamp').count(), 0);
});
await test('log: the +/− buttons and chips, a typed "12,5", a bad value says so and saves nothing', {}, async (page) => {
  await hub(page, on());
  await page.locator('#logBtn').click();
  const km = page.locator('#kmIn');
  assert.equal(await km.inputValue(), '5', 'five to start with');
  await page.locator('.km-step[data-step="0.5"]').click();
  assert.equal(await km.inputValue(), '5,5', 'half a km more, with a comma in Spanish');
  await page.locator('.km-step[data-step="-0.5"]').click();
  await page.locator('.km-step[data-step="-0.5"]').click();
  assert.equal(await km.inputValue(), '4,5');
  await page.locator('.chip[data-km="10"]').click();
  assert.equal(await km.inputValue(), '10');
  assert.equal(await page.locator('.chip[data-km="10"]').getAttribute('aria-pressed'), 'true');
  await km.fill('abc');
  await page.locator('#saveBtn').click();
  assert.match(await page.locator('#kmMsg').innerText(), /entre 0,1 y 60 km/);
  assert.equal(await stored(page, 'walks'), null, 'nothing saved');
  await km.fill('12,5');
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  assert.deepEqual((await stored(page, 'walks')).map((w) => w.km), [12.5]);
  await page.locator('#doneBtn').click();
  await page.locator('#logBtn').click();
  assert.equal(await page.locator('#kmIn').inputValue(), '12,5', 'the next sheet starts from the last walk');
});
await test('log: another day, never a future one', {}, async (page) => {
  await hub(page, on());
  await page.locator('#logBtn').click();
  await page.locator('#otherDay').click();
  assert.equal(await page.locator('#dayIn').getAttribute('max'), DAY, 'the picker stops at today');
  await page.locator('#dayIn').fill('2026-12-06');
  await page.locator('#dayIn').dispatchEvent('change');
  await page.locator('#saveBtn').click();
  assert.match(await page.locator('#kmMsg').innerText(), /hoy o un día pasado/);
  assert.equal(await stored(page, 'walks'), null);
  await page.locator('#dayIn').fill('2026-11-28');
  await page.locator('#dayIn').dispatchEvent('change');
  assert.match(await page.locator('#dayNow').innerText(), /28/);
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  assert.deepEqual(await stored(page, 'walks'), [{ id: 1, d: '2026-11-28', km: 5 }]);
  assert.match(await page.locator('.dl-week').innerText(), /5\skm más para la semana del 23 de noviembre\./, 'a walk of an earlier week says which');
});
await test('log: Escape and the back button close the sheet; back from the result goes home', {}, async (page) => {
  await hub(page, on());
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').waitFor();
  assert.ok(await page.locator('#kmIn').evaluate((e) => !!e.closest('dialog[open]')), 'a modal dialog');
  await page.keyboard.press('Escape');
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').waitFor();
  await page.goBack();
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => location.hash), '', 'still home');
  await page.locator('.where').waitFor();
  await logWalk(page, 2, { wait: false });
  assert.equal(await page.evaluate(() => location.hash), '#/done');
  await page.goBack();
  await page.locator('.where').waitFor();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 2000 }); // leaving mid-celebration frees the app
});

// ---------- share cards ----------
await test('share: after a walk the card opens; no name, where Llum is, the days left, a dare and the address', {}, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page, on());
  await logWalk(page, 3);
  await page.locator('#shareBtn').click();
  await page.locator('.kit-sh-img').waitFor();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  assert.equal(dl.suggestedFilename(), 'cami-a-lluc-share.png');
  await page.locator('.kit-sh-msg:not([hidden])').waitFor();
  assert.equal((await page.evaluate(() => window.__copied))[0],
    'Entrenando para ir a Lluc: 3 km hoy\nLlum sale de Palma. Primer pueblo: Pont d\'Inca.\nFaltan 245 días para la marcha.\n¿Y tú, hasta dónde llegas?\nEntrena tú también con Llum: https://grojasv.github.io/cami-a-lluc/');
  await page.keyboard.press('Escape');
  await page.locator('#doneBtn').click();
  await logWalk(page, 8.4);
  await page.locator('#shareBtn').click();
  await page.locator('.kit-sh-img').waitFor();
  await page.locator('.kit-sh-save').click();
  await page.waitForFunction(() => window.__copied.length === 2, null, { timeout: 3000 });
  assert.match((await page.evaluate(() => window.__copied))[1], /^He llegado a Es Figueral: 8 km desde Palma\nFaltan 245 días para la marcha\./, 'a town reached: its own card');
  assert.match((await page.evaluate(() => window.__copied))[1], /Entrena tú también con Llum: https:\/\/grojasv\.github\.io\/cami-a-lluc\/\?reto=figueral$/, 'its link carries the town as a challenge, nothing else');
});
await test('share: the card is drawn with Llum and a stamp, in the night colours', {}, async (page) => {
  await hub(page, on());
  const r = await page.evaluate(async () => {
    const s = App.walk.scene({ k: 13, stamp: { stop: App.data.route.stops[3], day: '2026-12-05' } });
    const c = await Kit.share.card({ title: 'x', value: '13 km', mascot: s, theme: 'light', colors: { bg: '#0b1437', ink: '#f3f5ff', accent: '#ffd75e' } });
    const bmp = await createImageBitmap(c.blob), cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
    cv.getContext('2d').drawImage(bmp, 0, 0);
    return { svg: s, bg: Array.from(cv.getContext('2d').getImageData(4, 600, 1, 1).data.slice(0, 3)).join(), mascot: !!c.layout.mascot };
  });
  assert.ok(r.svg.includes('mascot-svg') && r.svg.includes('Santa Maria') && !r.svg.includes('mascot-gear'), 'Llum, no gear, the stamp names the town');
  assert.equal((r.svg.match(/class="mascot-glow"/g) || []).length, 1, 'one moon on the card: Llum, glowing');
  assert.equal(r.bg, '11,20,55', 'night blue');
  assert.ok(r.mascot, 'the picture is on the card');
});

// ---------- the Pasagüell ----------
await test('pass: stamps inked with their day, the others dashed with km, the night ones marked; totals; delete asks, keeps the stamps', { setup: MID }, async (page) => {
  await page.goto(on('2027-02-17', '#/pass'));
  await page.locator('.pass-stamps').waitFor();
  assert.equal(await page.locator('.pass-stamp').count(), 11, 'eleven stamps');
  assert.equal(await page.locator('.pass-stamp.on').count(), 3, 'three inked');
  assert.match(await page.locator('.pass-stamp.on').first().locator('[aria-label]').getAttribute('aria-label'), /Pont d'Inca: sellado el sábado, 6 de febrero/);
  assert.equal(await page.locator('.pass-stamp.night').count(), 3, 'Palma, Coll and Lluc: the night of the walk');
  assert.match(await page.locator('.pass-stamp.night').last().innerText(), /la noche de\s*la marcha/);
  assert.match(await page.locator('.pass-stamp.off').first().innerText(), /Consell[\s\S]*17 km/);
  assert.equal(await page.locator('.gear, .pass-gear').count(), 0, 'no gear lists: the stamps, then totals and walks');
  assert.deepEqual(await page.locator('.totals b').allInnerTexts(), ['4', '32', '14 km', '0']);
  assert.deepEqual(await page.locator('.walk-km').allInnerTexts(), ['7 km', '6 km', '14 km', '5 km'], 'newest first');
  await page.locator('.walk-row[data-id="2"] .walk-del').click();
  assert.match(await page.locator('.walk-ask').innerText(), /Los sellos se quedan/);
  await page.locator('[data-act=delNo]').click();
  assert.equal(await page.locator('.walk-row').count(), 4, 'no: nothing deleted');
  await page.locator('.walk-row[data-id="2"] .walk-del').click();
  await page.locator('[data-act=delYes]').click();
  assert.equal(await page.locator('.walk-row').count(), 3);
  assert.match(await page.locator('#toast').innerText(), /Los sellos siguen en su sitio/);
  assert.equal(await page.locator('.pass-stamp.on').count(), 3, 'the stamps stay');
  assert.deepEqual(Object.keys(await stored(page, 'stamps')).sort(), ['figueral', 'pontdinca', 'santamaria']);
  assert.deepEqual((await stored(page, 'walks')).map((w) => w.id), [1, 3, 4]);
  await page.reload();
  await page.locator('.pass-stamps').waitFor();
  assert.equal(await page.locator('.walk-row').count(), 3, 'kept after a reload');
  await page.locator('.nav a[href="#/"]').click();
  assert.match(await page.locator('.where-title').innerText(), /Pont d'Inca/, 'home follows the walks that are left (the longest is 7 km now)');
  await logWalk(page, 3);
  assert.equal(await stored(page, 'walkId'), 5, 'a deleted id is never given again');
});
for (const dark of [false, true]) await test('pass: at the floor the stamps are the first thing, on screen without scrolling', { width: 360, height: 640, dark, setup: MID }, async (page) => {
  await page.goto(on('2027-02-17', '#/pass'));
  await page.locator('.pass-stamps').waitFor();
  const r = await page.evaluate(() => {
    const first = document.querySelectorAll('.pass-stamp')[3].getBoundingClientRect(), totals = document.querySelector('.totals').getBoundingClientRect();
    return { bottom: first.bottom, nav: document.getElementById('nav').getBoundingClientRect().top, totals: totals.top, stamps: document.querySelector('.pass-stamps').getBoundingClientRect().top };
  });
  assert.ok(r.bottom <= r.nav, `the first row of stamps and the next one start on screen (${Math.round(r.bottom)} > ${Math.round(r.nav)})`);
  assert.ok(r.stamps < r.totals, 'the stamps come before the totals and the walks');
});
await test('pass: an empty passport invites the first walk; an inked stamp opens its card', {}, async (page) => {
  await page.goto(on(DAY, '#/pass'));
  await page.locator('.no-walks').waitFor();
  assert.equal(await page.locator('.pass-stamp.on').count(), 0);
  await page.locator('.nav a[href="#/"]').click();
  await logWalk(page, 4.2);
  await page.goto(on(DAY, '#/pass'));
  await page.locator('.stamp-btn').click();
  await page.locator('.kit-sh-img').waitFor();
});

// ---------- skipping the result ----------
await test('result: a long celebration is skipped by a tap (or Saltar), with the same end state', {}, async (page) => {
  await hub(page, on());
  await logWalk(page, 14, { wait: false });
  await page.locator('#skipBtn').waitFor();
  assert.ok(await page.evaluate(() => Kit.update.isBusy()), 'the show is on');
  await page.locator('#skipBtn').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 1500 }); // at once, not 7 s later
  assert.equal(await page.locator('.pending').count(), 0, 'every line shows');
  assert.equal(await page.locator('.new-stamp.inked').count(), 3, 'every stamp');
  assert.ok(await page.locator('#walker svg.pose-cheer').count(), 'Llum has arrived');
  assert.equal(await page.locator('#skipBtn').count(), 0, 'the control goes once the show is over');
  await page.locator('#doneBtn').click();
  await logWalk(page, 20, { wait: false });
  await page.mouse.click(30, 300); // a tap anywhere that is not a button
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 1500 });
  assert.equal(await page.locator('.new-stamp.inked').count(), 2);
});

await test('result: while Llum walks the bubble says she is on her way; the arrival line comes with her, and follows the language', {}, async (page) => {
  await hub(page, on());
  await logWalk(page, 14, { wait: false });
  assert.match(await page.locator('#bubble').innerText(), /Allá voy, paso a paso/, 'no "¡Llegamos!" before she arrives');
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  const es = await page.locator('#bubble').innerText();
  assert.doesNotMatch(es, /Allá voy/);
  assert.match(es, /Santa Maria del Camí/, 'the town line');
  const lines = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8')).town;
  const i = lines.es.findIndex((l) => l.replace('{name}', 'Santa Maria del Camí') === es);
  assert.ok(i >= 0, 'a line from the town pool');
  await page.locator('.langs [data-lang=en]').click();
  assert.equal(await page.locator('#bubble').innerText(), lines.en[i].replace('{name}', 'Santa Maria del Camí'), 'the same line, in English');
  await page.locator('.langs [data-lang=ca]').click();
  assert.equal(await page.locator('#bubble').innerText(), lines.ca[i].replace('{name}', 'Santa Maria del Camí'), 'and in Catalan');
});
await test('result: Saltar takes the place of the buttons while Llum walks, never over them or the install button', { width: 390, height: 844 }, async (page) => {
  await hub(page, on());
  await logWalk(page, 14, { wait: false });
  await page.locator('#skipBtn').waitFor();
  const r = await page.evaluate(() => {
    const box = (q) => document.querySelector(q)?.getBoundingClientRect();
    const s = box('#skipBtn'), hit = (q) => { const b = box(q); return !!b && b.width > 0 && !(b.bottom <= s.top || b.top >= s.bottom || b.right <= s.left || b.left >= s.right); };
    const seen = (q) => getComputedStyle(document.querySelector(q)).visibility !== 'hidden';
    return { install: hit('#installBtn'), foot: hit('.foot'), share: seen('#shareBtn') && hit('#shareBtn'), done: seen('#doneBtn') && hit('#doneBtn') };
  });
  assert.deepEqual(r, { install: false, foot: false, share: false, done: false });
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  assert.equal(await page.locator('#skipBtn').count(), 0);
  assert.ok(await page.locator('#shareBtn').isVisible() && await page.locator('#doneBtn').isVisible(), 'the buttons, once she has arrived');
});
for (const text of [100, 130]) await test('result at the floor: Compartir and Listo on screen without scrolling after a walk to a new town', { width: 360, height: 640, text, motion: 'reduce' }, async (page) => {
  await hub(page, on());
  await logWalk(page, 14);
  await onScreen(page, '#shareBtn', 'result');
  await onScreen(page, '#doneBtn', 'result');
  await page.locator('#doneBtn').click();
  await logWalk(page, 3, { day: '2026-12-04' });
  await onScreen(page, '#shareBtn', 'result, a short walk');
});
await test('result: a past week won says only that week, never today\'s streak', { motion: 'reduce' }, async (page) => {
  await hub(page, on('2026-12-06'));
  await logWalk(page, 8, { day: '2026-11-15' });
  const week = await page.locator('.dl-week').innerText();
  assert.match(week, /8\skm y la semana del 9 de noviembre, ganada\./);
  assert.doesNotMatch(week, /Racha/);
});
await test('result: a short walk shows its km and the week bar fills from where it was to the new place', { setup: { walks: W(['2026-11-20', 9], ['2026-12-07', 4]), walkId: 2, stamps: { pontdinca: '2026-11-20', figueral: '2026-11-20' } } }, async (page) => {
  await hub(page, on('2026-12-08'));
  await logWalk(page, 3, { wait: false });
  const bar = page.locator('.dl-week .dl-bar i');
  assert.deepEqual(await bar.evaluate((e) => [e.style.getPropertyValue('--from'), e.style.getPropertyValue('--fill')]), ['0.29', '0.5'], 'from 4 to 7 of 14 km (Es Figueral reached before the week)');
  assert.doesNotMatch(await page.locator('.dl-week .dl-bar').innerText(), /\d/, 'no numbers on the bar');
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  await page.waitForFunction(() => { const i = document.querySelector('.dl-week .dl-bar i'), b = i.parentElement; return Math.abs(i.getBoundingClientRect().width / b.getBoundingClientRect().width - 0.5) < 0.02; }, null, { timeout: 3000 });
  assert.match(await page.locator('.dl-week').innerText(), /3\skm más para tu semana\./);
});
await test('share: a walk from another day says "ayer" or the weekday, never a short "mar"', { motion: 'reduce', setup: { walks: W(['2026-11-20', 9]), walkId: 1 } }, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page, on('2026-12-08'));
  const said = async (km, day) => {
    await logWalk(page, km, { day });
    const n = await page.evaluate(() => window.__copied.length);
    await page.locator('#shareBtn').click();
    await page.locator('.kit-sh-save').click();
    await page.waitForFunction((k) => window.__copied.length === k, n + 1, { timeout: 3000 });
    await page.keyboard.press('Escape');
    await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
    await page.locator('#doneBtn').click();
    return (await page.evaluate(() => window.__copied.at(-1))).split('\n')[0];
  };
  assert.equal(await said(3, '2026-12-07'), 'Entrenando para ir a Lluc: 3 km ayer');
  assert.equal(await said(4, '2026-12-05'), 'Entrenando para ir a Lluc: 4 km el sábado');
  assert.equal(await said(5, '2026-11-24'), 'Entrenando para ir a Lluc: 5 km el 24 de noviembre');
});

// ---------- home: what the event is, the stretch walked, the stamps' inks ----------
await test('home: one line by the countdown says what the event is, and the button stays on screen at the floor', { width: 360, height: 640 }, async (page) => {
  await hub(page, on());
  assert.match(await page.locator(".route-card .event-line").innerText(), /De Palma a Lluc a pie: 45 km de noche/);
  await onScreen(page, '#logBtn', 'home with the event line');
  await page.locator('.langs [data-lang=en]').click();
  assert.match(await page.locator('.event-line').innerText(), /Palma to Lluc on foot: 45 km at night/);
  assert.match(await page.locator('.chart').getAttribute('aria-label'), /Palma to Lluc on foot/, 'read out with the route');
  await page.evaluate(([id, s]) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(`${id}.${k}`, JSON.stringify(v)); }, [STORE, MID]);
  await page.goto(on('2027-02-17'));
  await page.locator('.where').waitFor();
  assert.equal(await page.locator('.event-line').count(), 0, 'further along, the line gives its room back');
});
for (const [width, height] of [[360, 640], [390, 844]]) for (const dark of [false, true]) await test('home: after a first short walk the yellow stretch shows under Llum', { width, height, dark, setup: { walks: W([DAY, 2.5]), walkId: 1 } }, async (page) => {
  await hub(page, on());
  const r = await page.evaluate(() => {
    const path = document.getElementById('donePath'), svg = path.ownerSVGElement.getBoundingClientRect(), box = path.getBBox();
    const w = document.querySelector('.walker svg').getBoundingClientRect();
    const end = { x: svg.left + ((box.x + box.width) / 100) * svg.width, y: svg.top + ((box.y + box.height / 2) / 100) * svg.height };
    return { feet: w.bottom, line: end.y, size: w.width };
  });
  assert.ok(r.feet < r.line - 4, `Llum's boots stand clear of the line (${Math.round(r.feet)} over ${Math.round(r.line)})`);
  assert.ok(r.size <= 82, `a smaller walker on the card (${Math.round(r.size)}px)`);
});
for (const dark of [false, true]) await test('pass: the stamps\' inks read on the page (deep at dawn, bright at night)', { dark, setup: MID }, async (page) => {
  await page.goto(on('2027-02-17', '#/pass'));
  await page.locator('.pass-stamps').waitFor();
  const inks = await page.locator('.pass-stamp.on .stamp-svg').evaluateAll((els) => els.map((e) => getComputedStyle(e).color));
  const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const page_ = dark ? lum('rgb(11, 20, 55)') : lum('rgb(244, 241, 251)');
  for (const c of inks) {
    const ratio = (Math.max(lum(c), page_) + 0.05) / (Math.min(lum(c), page_) + 0.05);
    assert.ok(ratio >= 3, `${c} on the ${dark ? 'night' : 'dawn'} page: contrast ${ratio.toFixed(2)}`);
  }
  assert.equal(inks.length, 3);
});

// ---------- every line fits at the floor ----------
await test('one screen at the floor: no line of Llum\'s, in any language, pushes the button off home', { width: 360, height: 640, setup: MID }, async (page) => {
  await hub(page, on('2027-02-17'));
  const lines = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8'));
  const bad = [];
  for (const lang of ['es', 'ca', 'en']) {
    await page.locator(`.langs [data-lang=${lang}]`).click();
    await page.locator('#logBtn').waitFor();
    const all = Object.values(lines).flatMap((p) => (p[lang] || []).map((l) => l.replace('{name}', 'Santa Maria del Camí')));
    bad.push(...await page.evaluate((all) => all.filter((l) => {
      document.getElementById('bubble').textContent = l;
      return document.getElementById('logBtn').getBoundingClientRect().bottom > document.getElementById('nav').getBoundingClientRect().top;
    }), all));
  }
  assert.deepEqual(bad, [], 'lines that push the button under the nav');
});
await test('home: the countdown follows the real date (no ?today)', {}, async (page) => {
  await hub(page);
  const [pill, expected] = await page.evaluate(() => {
    const d = new Date(), n = Math.round((Date.UTC(2027, 7, 7) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return [document.querySelector('.count-pill').textContent, n];
  });
  if (expected > 1) assert.match(pill, new RegExp(`Faltan ${expected} días`));
});

// ---------- march mode: the night itself ----------
const NIGHT = (hash = '', at = '2027-08-07T23:00') => `${URL_}?march&today=${at}${hash}`;
const FULL = { marchLog: { palma: '2027-08-07T23:04', pontdinca: '2027-08-07T23:52', figueral: '2027-08-08T00:41', santamaria: '2027-08-08T01:39', consell: '2027-08-08T02:30',
  binissalem: '2027-08-08T03:08', lloseta: '2027-08-08T04:20', selva: '2027-08-08T05:31', caimari: '2027-08-08T06:09', coll: '2027-08-08T07:52', lluc: '2027-08-08T08:44' } };
const stamp = async (page) => { await page.locator('#marchBtn:not([disabled])').click(); await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 }); };
await test('march: home becomes the night; the first tap stamps Palma with the time; undo takes it back; a double tap stamps once', { motion: 'reduce' }, async (page) => {
  await hub(page, NIGHT());
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en la Plaça Güell/);
  assert.equal(await page.locator('#logBtn, .week').count(), 0, 'no training on the night');
  assert.match(await page.locator('.count-pill').innerText(), /La noche de la marcha/);
  assert.match(await page.locator('.march-now').innerText(), /A punto de salir[\s\S]*0 km[\s\S]*45 km/);
  await stamp(page);
  assert.deepEqual(await stored(page, 'marchLog'), { palma: '2027-08-07T23:00' }, 'the start, stamped with the time');
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en Pont d'Inca/);
  assert.match(await page.locator('.march-log').innerText(), /23:00\s*Palma/);
  assert.match(await page.locator('.mn-next').innerText(), /Siguiente: Pont d'Inca, a 4 km\./);
  assert.equal(await page.locator('.rl.on').first().innerText(), 'Palma');
  await page.locator('#undoBtn').click();
  assert.deepEqual(await stored(page, 'marchLog'), {}, 'undone');
  assert.match(await page.locator('#toast').innerText(), /Palma vuelve a estar sin sellar/);
  assert.match(await page.locator('#marchBtn').innerText(), /Plaça Güell/);
  assert.equal(await page.locator('#undoBtn').count(), 0);
  await page.evaluate(() => { const b = document.getElementById('marchBtn'); b.click(); b.click(); document.getElementById('marchBtn').click(); }); // big thumbs
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 5000 });
  assert.deepEqual(Object.keys(await stored(page, 'marchLog')), ['palma'], 'three quick taps stamp one stop');
  assert.ok(await page.locator('#marchBtn[disabled]').count(), 'the button rests a moment after a stamp');
  await page.locator('#marchBtn:not([disabled])').waitFor({ timeout: 3000 });
});
await test('march: tapping through to Lluc: Llum walks, the finale with the medal, the sunrise and the win', { setup: { mute: false } }, async (page) => {
  await page.addInitScript(() => { window.__played = []; window.addEventListener('DOMContentLoaded', () => { const p = window.Sound.play; window.Sound.play = (n, o) => { window.__played.push(n); return p(n, o); }; }); });
  await hub(page, NIGHT());
  await page.locator('#marchBtn').click(); // Palma
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 5000 });
  await page.locator('#marchBtn:not([disabled])').click(); // Pont d'Inca: Llum walks the stretch
  assert.ok(await page.locator('.walker svg.pose-walk').count(), 'Llum walks');
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 8000 });
  assert.ok(await page.locator('#heroMascot svg.pose-cheer').count(), 'and arrives, tappable again');
  for (let i = 0; i < 3; i++) await stamp(page); // Es Figueral, Santa Maria, Consell
  assert.equal(await page.locator('.mascot-gear').count(), 0, 'no gear on the night either');
  assert.match(await page.locator('.march-now').innerText(), /17 km[\s\S]*28 km/);
  assert.ok((await page.locator('#bubble').innerText()).length > 3, 'Llum says a line');
  const before = await page.evaluate(() => window.__played.length);
  for (let i = 0; i < 6; i++) await stamp(page); // to Lluc
  assert.equal(await page.locator('#marchBtn').count(), 0, 'nothing left to stamp');
  await page.locator('#llucCard:not(.pending)').waitFor();
  assert.match(await page.locator('#llucCard').innerText(), /¡He llegado a Lluc![\s\S]*min[\s\S]*de Palma a Lluc/);
  assert.ok(await page.locator('.route-card.sunrise .sun').count(), 'the sunrise over the card');
  assert.ok(await page.locator('#llucCard .medal svg').count(), 'the medal');
  assert.ok((await page.evaluate(() => window.__played)).slice(before).includes('win'), 'the win sound at Lluc');
  assert.equal(Object.keys(await stored(page, 'marchLog')).length, 11, 'all eleven stops');
});
await test('march: skipping a stamp\'s walk, the Pasagüell shows the night, share cards per stop and at Lluc', { setup: FULL }, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page, NIGHT('', '2027-08-08T09:00'));
  assert.match(await page.locator('.lluc-time').innerText(), /9 h 40 min/, 'total time from the Palma stamp');
  assert.deepEqual(await page.locator('.march-log time').allInnerTexts(), ['08:44', '07:52', '06:09', '05:31', '04:20', '03:08', '02:30', '01:39', '00:41', '23:52', '23:04'], 'newest first');
  await page.locator('.ml-share[data-id=consell]').click();
  await page.locator('.kit-sh-img').waitFor();
  await page.locator('.kit-sh-save').click();
  await page.waitForFunction(() => window.__copied.length === 1, null, { timeout: 3000 });
  assert.match((await page.evaluate(() => window.__copied))[0], /^Ya estoy en Consell: 17 km caminados\nA las 02:30, de noche y a pie\.\nFaltan 28 km para Lluc\.\nEntrena tú también con Llum: /);
  await page.keyboard.press('Escape');
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  await page.locator('#llucShare').click();
  await page.locator('.kit-sh-img').waitFor();
  await page.locator('.kit-sh-save').click();
  await page.waitForFunction(() => window.__copied.length === 2, null, { timeout: 3000 });
  const lluc = (await page.evaluate(() => window.__copied))[1];
  assert.match(lluc, /^¡He llegado a Lluc!: 9 h 40 min de Palma a Lluc\n45 km a pie, toda la noche\./);
  assert.ok(!/\{/.test(lluc), 'no placeholder left');
  await page.keyboard.press('Escape');
  await page.locator('.nav a[href="#/pass"]').click();
  await page.locator('.pass-stamps').waitFor();
  assert.equal(await page.locator('.pass-stamp.on').count(), 11, 'every stop inked by the night');
  assert.match(await page.locator('.pass-stamp.on').last().locator('[aria-label]').getAttribute('aria-label'), /Santuari de Lluc: sellado el domingo, 8 de agosto/);
  assert.equal(await page.locator('.march-log li').count(), 11, 'the night\'s stamps with their times');
  await page.locator('.stamp-btn[data-id=coll]').click();
  await page.locator('.kit-sh-img').waitFor();
});
await test('march: a stamp\'s walk is skipped by a tap', { setup: { marchLog: { palma: '2027-08-07T23:04' } } }, async (page) => {
  await hub(page, NIGHT());
  await page.locator('#marchBtn').click();
  await page.locator('#skipBtn').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 1500 });
  assert.ok(await page.locator('#heroMascot svg.pose-cheer').count(), 'arrived at once');
});
await test('march: ?march outside the night is a rehearsal: said so, nothing kept; the real night starts clean, old rehearsal stamps heal', { motion: 'reduce' }, async (page) => {
  await hub(page, `${URL_}?march&today=2026-12-06T19:00`);
  assert.match(await page.locator('.count-pill').innerText(), /Ensayo de la noche/);
  assert.match(await page.locator('#marchHint').innerText(), /Es un ensayo: nada de esto se guarda para la noche\./);
  await stamp(page);
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en Pont d'Inca/, 'the rehearsal goes on as the night would');
  assert.equal(await stored(page, 'marchLog'), null, 'nothing stored');
  await page.locator('#undoBtn').click();
  assert.match(await page.locator('#marchBtn').innerText(), /Plaça Güell/, 'undo works in a rehearsal too');
  await stamp(page);
  await hub(page, on('2027-08-07T23:10'));
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en la Plaça Güell/, 'the real night starts at the start');
  assert.match(await page.locator('.march-none').innerText(), /Aún no hay sellos/);
  assert.match(await page.locator('#marchHint').innerText(), /se guarda la hora/);
  // a phone that kept a rehearsal stamp with an older version
  await page.evaluate((id) => localStorage.setItem(`${id}.marchLog`, JSON.stringify({ palma: '2026-12-06T19:00' })), STORE);
  await hub(page, on('2027-08-07T23:10'));
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en la Plaça Güell/, 'healed');
  await page.locator('.nav a[href="#/pass"]').click();
  await page.locator('.pass-stamps').waitFor();
  assert.equal(await page.locator('.pass-stamp.on').count(), 0, 'no December stamp in the Pasagüell');
  await page.goto(on('2027-08-07T23:20'));
  await page.locator('#marchBtn').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 5000 });
  assert.deepEqual(await stored(page, 'marchLog'), { palma: '2027-08-07T23:20' }, 'the stale stamp is gone, the real one kept');
  await hub(page, on('2027-08-09T10:00'));
  assert.equal(await page.locator('.lluc-card').count(), 0);
});
await test('march: a missed stop: "Estoy en otra parada" stamps a stop further on, the skipped one stays unstamped, undo works', { motion: 'reduce', setup: { marchLog: { palma: '2027-08-07T23:04' } } }, async (page) => {
  await hub(page, NIGHT('', '2027-08-08T00:30'));
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en Pont d'Inca/, 'the big button for the expected stop');
  await page.locator('#otherStop').click();
  assert.deepEqual((await page.locator('.other-stop').allInnerTexts()).map((x) => x.split(/\s+\d/)[0].trim()), ['Es Figueral', 'Santa Maria del Camí', 'Consell', 'Binissalem', 'Lloseta', 'Selva', 'Caimari', 'Coll de sa Batalla', 'Santuari de Lluc']);
  await page.locator('.other-stop[data-id=figueral]').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 5000 });
  assert.deepEqual(await stored(page, 'marchLog'), { palma: '2027-08-07T23:04', figueral: '2027-08-08T00:30' });
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en Santa Maria del Camí/);
  assert.match(await page.locator('.march-now').innerText(), /8 km[\s\S]*37 km/, 'km walked and left');
  assert.match(await page.locator('.march-log').innerText(), /00:30\s*Es Figueral[\s\S]*Pont d'Inca\s*sin sellar[\s\S]*23:04\s*Palma/);
  await page.locator('#undoBtn').click();
  assert.deepEqual(await stored(page, 'marchLog'), { palma: '2027-08-07T23:04' }, 'undone');
  assert.match(await page.locator('#marchBtn').innerText(), /Estoy en Pont d'Inca/);
  await page.locator('#otherStop:not([disabled])').click();
  await page.locator('.other-stop[data-id=consell]').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 5000 });
  await page.locator('.nav a[href="#/pass"]').click();
  await page.locator('.pass-stamps').waitFor();
  assert.deepEqual(await page.locator('.pass-stamp.on .stamp-svg').evaluateAll((els) => els.length), 2, 'Palma and Consell inked; the ones jumped over are not');
  assert.equal(await page.locator('.march-log .ml-skipped').count(), 3);
});
await test('march: the undo\'s toast never takes the tap meant for Saltar', { setup: { marchLog: { palma: '2027-08-07T23:04' } } }, async (page) => {
  await hub(page, NIGHT('', '2027-08-07T23:30'));
  await stamp(page);
  await page.locator('#undoBtn').click();
  await page.locator('#marchBtn:not([disabled])').click();
  await page.locator('#skipBtn').waitFor();
  assert.equal(await page.evaluate(() => { const b = document.getElementById('skipBtn').getBoundingClientRect(); return !!document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2).closest('#skipBtn'); }), true, 'Saltar is on top');
  await page.locator('#skipBtn').click();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 1500 });
});
await test('march: it starts by itself at 18:00 on the march date, with no ?march', {}, async (page) => {
  await hub(page, on('2027-08-07T19:00'));
  await page.locator('#marchBtn').waitFor();
  await hub(page, on('2027-08-07T17:30'));
  await page.locator('#logBtn').waitFor();
});
await test('march: after the night, Home keeps the finished route with the medal and a keepsake line', { setup: FULL }, async (page) => {
  await hub(page, on('2027-08-09T10:00'));
  assert.match(await page.locator('.lluc-card.keep').innerText(), /¡Llegaste a Lluc![\s\S]*El sábado, 7 de agosto fuiste a pie de Palma a Lluc en 9 h 40 min\./);
  assert.ok(await page.locator('.route-card.sunrise').count());
  assert.equal(await page.locator('#marchBtn').count(), 0);
  assert.match(await page.locator('.count-pill').innerText(), /¡Hasta la próxima marcha!/);
  await page.locator('#logBtn').click(); // walking goes on
  await page.locator('#kmIn').waitFor();
});
await test('march: after a night with no stamps Home is the training look, kind, no countdown below zero; a night cut short is remembered kindly', {}, async (page) => {
  await hub(page, on('2027-08-09T10:00'));
  assert.match(await page.locator('.count-pill').innerText(), /¡Hasta la próxima marcha!/);
  assert.ok(!/-\d/.test(await page.locator('main').innerText()), 'no negative numbers');
  await page.locator('#logBtn').waitFor();
  await page.evaluate((id) => localStorage.setItem(`${id}.marchLog`, JSON.stringify({ palma: '2027-08-07T23:04', pontdinca: '2027-08-07T23:52', figueral: '2027-08-08T00:41', santamaria: '2027-08-08T01:39' })), STORE);
  await hub(page, on('2027-08-09T10:00'));
  assert.match(await page.locator('.keep-line').innerText(), /La noche de la marcha llegaste hasta Santa Maria del Camí: 13 km/);
});
for (const [width, height] of SIZES) for (const dark of [false, true]) {
  await test('march: fits, the big button on screen at the start and mid-way, the finale fits', { width, height, dark, motion: 'reduce', setup: { marchLog: { palma: '2027-08-07T23:04', pontdinca: '2027-08-07T23:52', figueral: '2027-08-08T00:41', santamaria: '2027-08-08T01:39' } } }, async (page) => {
    await hub(page, NIGHT());
    await fits(page, [...SHELL, '.bubble', '.route-card', '.count-pill', '.walker', '.rl', '#marchBtn', '.march-now', '.mn-nums p', '.march-log li', '.ml-share'], 'march, mid-way');
    if (height >= 600) await onScreen(page, '#marchBtn', 'march, mid-way');
    const b = await page.locator('#marchBtn').boundingBox();
    assert.ok(b.height >= 64, `a big target (${b.height}px)`);
    await stamp(page);
    await fits(page, ['#undoBtn'], 'the undo');
    await clearOfNav(page, 'march');
    await page.evaluate(([id, log]) => localStorage.setItem(`${id}.marchLog`, JSON.stringify(log)), [STORE, FULL.marchLog]);
    await hub(page, NIGHT());
    await fits(page, [...SHELL, '.route-card', '.lluc-card', '.lluc-title', '.lluc-time', '#llucShare', '.march-log li'], 'march, the finale');
    await hub(page, `${URL_}?today=2027-08-09T10:00`);
    await fits(page, [...SHELL, '.route-card', '.lluc-card', '.keep-text', '#logBtn'], 'after the night');
  });
}
for (const lang of ['es', 'ca', 'en']) await test(`march: the start at the floor (${lang}), the button on screen`, { width: 360, height: 640, motion: 'reduce', setup: { lang } }, async (page) => {
  await hub(page, NIGHT());
  await onScreen(page, '#marchBtn', 'march, the start');
  await fits(page, ['#marchBtn', '.march-now', '.march-none'], 'march, the start');
});
await test('march: text at 130 % on the floor fits', { width: 360, height: 640, text: 130, motion: 'reduce', setup: FULL }, async (page) => {
  await hub(page, NIGHT());
  await fits(page, [...SHELL, '.route-card', '.lluc-card', '.lluc-title', '#llucShare', '.march-log li', '.ml-town'], 'march finale at 130 %');
});

// ---------- persistence ----------
await test('persistence: walks, stamps and the town survive a reload and a new visit', {}, async (page, ctx) => {
  await hub(page, on());
  await logWalk(page, 9);
  await page.reload();
  await page.locator('.result, .where').first().waitFor();
  await page.goto(on());
  assert.match(await page.locator('.where-title').innerText(), /Es Figueral/);
  const page2 = await ctx.newPage();
  await page2.goto(on());
  await page2.locator('.where').waitFor();
  assert.match(await page2.locator('.where-title').innerText(), /Es Figueral/, 'another tab sees the same');
  assert.deepEqual(Object.keys(await stored(page2, 'stamps')).sort(), ['figueral', 'pontdinca']);
});
await test('?today is honoured only on localhost', {}, async (page) => {
  const src = readFileSync(join(ROOT, 'walk.js'), 'utf8');
  assert.match(src, /LOCAL = \/\^\(localhost\|127\\\.0\\\.0\\\.1\)\$\/\.test\(location\.hostname\)/);
  await hub(page, on('2027-08-01'));
  assert.match(await page.locator('.count-pill').innerText(), /Faltan 6 días/);
});

// ---------- the shell ----------
await test('shell: footer, What\'s new, mute, install help, mascot', {}, async (page) => {
  await hub(page);
  const lab = page.locator('.foot .ver a.lab');
  assert.equal(await lab.getAttribute('href'), 'https://rvlabs.app/');
  assert.equal((await lab.innerText()).trim(), 'RV Labs');
  assert.ok((await page.locator('.foot .ver').innerText()).includes(`v${VERSION}`), 'the footer shows the version');
  assert.equal(await page.locator('.news-card').count(), 0, 'a first visit has no news to show');
  await page.evaluate((id) => localStorage.setItem(`${id}.newsSeen`, '0'), STORE); // as if a release came out since the last visit
  await page.reload();
  await page.locator('.news-card').waitFor();
  assert.equal(await page.locator('.foot .kit-dot').count(), 1, 'the footer marks the news');
  assert.equal(await page.locator('.foot .dot').count(), 0, 'with the kit\'s own class only, so an app\'s .dot never styles it');
  const dot = await page.locator('.foot .kit-dot').evaluate((e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return [Math.round(r.width), Math.round(r.height), cs.borderRadius, cs.backgroundColor]; });
  assert.deepEqual(dot, [8, 8, '50%', 'rgb(255, 59, 107)'], 'kit.css draws the dot by itself');
  await page.locator('.news-card').click();
  await page.locator('.news li').first().waitFor();
  assert.ok(await page.locator('.news li.kit-news-item').count() > 0 && !(await page.locator('.news li.card').count()), 'What\'s new entries carry the kit\'s own class, not the app\'s .card');
  await page.goto(URL_);
  assert.equal(await page.locator('.news-card').count(), 0, 'seen news leave the hub');
  // The button says "Sound": pressed while the sound is on, a drawn speaker in the text colour (no emoji, which was too dark at night).
  const muteIcon = () => page.locator('#muteBtn').evaluate((b) => ({ text: b.textContent.trim(), svg: !!b.querySelector('svg.mute-ic'), lines: b.querySelectorAll('svg path').length, stroke: b.querySelector('svg')?.getAttribute('stroke') }));
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'false', 'muted: the Sound button is not pressed');
  assert.deepEqual(await muteIcon(), { text: '', svg: true, lines: 2, stroke: 'currentColor' }, 'muted: a crossed-out speaker, drawn');
  await page.locator('#muteBtn').click();
  assert.equal(await stored(page, 'mute'), false, 'one tap unmutes, saved');
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'true', 'sound on: pressed');
  assert.equal((await muteIcon()).svg, true);
  await page.locator('#muteBtn').click();
  assert.equal(await stored(page, 'mute'), true);
  assert.ok(await page.locator('#installHelp').isHidden());
  await page.locator('#installBtn').click(); // no install prompt in a test browser: the help shows instead
  assert.ok(await page.locator('#installHelp').isVisible(), 'the install help shows when the browser cannot prompt');
  const before = await page.locator('#bubble').innerText();
  await page.locator('#heroMascot').click();
  await page.waitForTimeout(50);
  assert.notEqual(await page.locator('#bubble').innerText(), before, 'a tap on Llum gets a new line');
});

// ---------- the kit: costumes, backup, secrets ----------
await test('costume: ?season= dresses Llum inside her own groups, follows a redraw, ?season=none leaves her bare', {}, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  await page.locator('#heroMascot svg[data-kit-costume="christmas"] .mascot-crown .kit-costume-christmas').waitFor({ state: 'attached' });
  await page.locator('#heroMascot').click(); // Llum is drawn again with another pose: the costume comes back by itself
  await page.waitForTimeout(50);
  assert.equal(await page.locator('#heroMascot .kit-costume').count(), 1, 'one hat, also after a redraw');
  await hub(page, `${URL_}?season=summer`);
  await page.locator('#heroMascot .mascot-body > .kit-costume-summer').waitFor({ state: 'attached' });
  await hub(page, `${URL_}?season=none`);
  await page.waitForTimeout(100);
  assert.equal(await page.locator('.kit-costume').count(), 0, 'no costume when forced off');
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [640, 360, 100], [390, 844, 160]]) for (const dark of [false, true]) {
  await test('backup sheet fits', { width, height, dark, text }, async (page) => {
    await hub(page);
    await page.locator('.kit-more-btn').click();
    await page.locator('.kit-bk-export').waitFor();
    await fits(page, ['.kit-sheet', '.kit-sheet-head h2', '.kit-bk-hint', '.kit-bk-export', '.kit-bk-import'], 'More sheet');
  });
}
await test('backup: export a file, change things, import it back: exactly restored; another app\'s file is refused', { setup: { walks: [{ id: 1, d: '2026-12-01', km: 5 }, { id: 2, d: '2026-12-03', km: 9.5, g: 1 }], walkId: 2, lang: 'en', reto: 'consell' } }, async (page) => {
  await hub(page);
  await page.locator('.kit-more-btn').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-bk-export').click()]);
  assert.match(dl.suggestedFilename(), new RegExp(`^${ID}-\\d{4}-\\d{2}-\\d{2}\\.json$`));
  const file = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  assert.equal(file.app, ID);
  assert.equal(file.version, VERSION);
  assert.deepEqual(file.data.walks.map((w) => w.km), [5, 9.5]);
  assert.ok(!('backupAt' in file.data), 'the kit\'s own note is not in the file');
  assert.match(await page.locator('.kit-bk-last').innerText(), /Last copy/, 'the sheet says when');
  await page.evaluate((id) => { localStorage.setItem(`${id}.walks`, '[{"id":1,"d":"2026-12-02","km":1}]'); localStorage.setItem(`${id}.junk`, '1'); }, STORE);
  const input = page.locator('.kit-bk-import input');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...file, app: 'padel-score' })) });
  await page.locator('.kit-bk-msg').waitFor();
  assert.match(await page.locator('.kit-bk-msg').innerText(), /another app \(padel-score\)/);
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
  await page.waitForFunction(() => /not a Camí a Lluc copy/.test(document.querySelector('.kit-bk-msg').textContent), null, { timeout: 2000 }); // the file is read asynchronously
  await input.setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await page.locator('.kit-bk-confirm').waitFor();
  const facts = await page.locator('.kit-bk-facts').innerText();
  assert.match(facts, /2 walks, 14\.5 km in total[\s\S]*Llum has reached Es Figueral/, 'the app describes what the file holds, in the player\'s words');
  assert.match(facts, /What is on this phone now is wiped and the copy takes its place/, 'the count line in plain words');
  await page.locator('.kit-bk-no').click(); // cancel changes nothing
  assert.equal((await stored(page, 'walks')).length, 1, 'cancel changes nothing');
  await input.setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  const reloaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.deepEqual((await stored(page, 'walks')).map((w) => w.km), [5, 9.5], 'restored');
  assert.deepEqual((await stored(page, 'walks')).map((w) => w.g), [undefined, 1], 'a group walk keeps its mark');
  assert.equal(await stored(page, 'reto'), 'consell', 'a friend\'s challenge too');
  assert.equal(await stored(page, 'junk'), null, 'what the copy did not have is gone');
  assert.match(await page.locator('.where-title').innerText(), /Es Figueral/);
});
await test('secrets: five quick taps make Llum do something silly and say a secret line; the Konami code starts the party', {}, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  for (let i = 0; i < 5; i++) await page.locator('#heroMascot').click();
  await page.waitForFunction(() => /secret|dizzy/i.test(document.getElementById('bubble').textContent), null, { timeout: 2000 });
  assert.ok(await page.evaluate(() => !!document.querySelector('#heroMascot.kit-spin, #heroMascot.kit-jump')), 'a silly move');
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  await page.locator('.kit-party img').first().waitFor({ state: 'attached' });
  assert.ok(await page.locator('.kit-party img').count() > 10, 'it rains Llums');
  assert.equal(await page.locator('.kit-party').evaluate((e) => getComputedStyle(e).pointerEvents), 'none', 'the party never takes a tap');
  await page.locator('.nav a[href="#/pass"]').click(); // the app works under it
  await page.locator('.pass-stamps').waitFor();
});
await test('secrets: a long press on the version starts the party; never while busy', {}, async (page) => {
  await hub(page);
  await page.evaluate(() => App.busy(true));
  await page.locator('.kit-ver-name').evaluate((e) => e.scrollIntoView({ block: 'center' })); // clear of the bottom nav, whatever home holds
  const v = await page.locator('.kit-ver-name').boundingBox();
  await page.mouse.move(v.x + 5, v.y + 5); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  assert.equal(await page.locator('.kit-party').count(), 0, 'no party while busy');
  await page.evaluate(() => App.busy(false));
  await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  await page.locator('.kit-party').waitFor({ state: 'attached' });
});
for (const dark of [false, true]) await test('secrets: with reduced motion nothing moves, the mascot glows over its own filter, the party is a still row', { motion: 'reduce', dark }, async (page) => {
  await hub(page);
  for (let i = 0; i < 5; i++) await page.locator('#heroMascot').click();
  await page.locator('#heroMascot.kit-glow').waitFor({ state: 'attached' });
  const filter = await page.locator('#heroMascot').evaluate((e) => getComputedStyle(e).filter);
  assert.match(filter, /rgb\(255, 210, 63\)/, `the glow wins over the app's .mascot filter (${filter})`);
  if (dark) assert.match(filter, /rgba\(245, 231, 204, 0\.78\)/, 'and the app\'s own rim (the kit\'s --kit-rim, on dark) stays under it');
  assert.equal(await page.locator('#heroMascot.kit-spin, #heroMascot.kit-jump, .kit-confetti').count(), 0);
  await page.evaluate(() => Kit.secrets.party());
  await page.locator('.kit-party-calm').waitFor();
  assert.equal(await page.locator('.kit-party-calm img').first().evaluate((e) => getComputedStyle(e).animationName), 'none');
});

// ---------- kit 1.2: the fixes the apps asked for ----------
await test('intro: a held tap skips it and ends there: the button under the finger is not tapped', {}, async (page, ctx) => {
  await page.goto(URL_);
  await page.locator('#intro').waitFor();
  await page.locator('#logBtn').waitFor({ state: 'attached' });
  const b = await page.locator('#logBtn').boundingBox(); // laid out under the intro, hidden
  const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const cdp = await ctx.newCDPSession(page); // a real finger: touch down, hold, lift
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(450);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  assert.ok(!(await playing(page)), 'the tap skipped the intro');
  assert.equal(await page.locator('dialog.kit-sheet').count(), 0, 'the lift did not open the log sheet');
  await page.locator('#logBtn').click(); // and the next tap works as usual
  await page.locator('#kmIn').waitFor();
});
await test('intro: a first open on a deep link does not use up the session: the hub still gets it', {}, async (page) => {
  await page.goto(`${URL_}#/pass`);
  await page.locator('.pass-stamps').waitFor();
  assert.equal(await page.evaluate((id) => sessionStorage.getItem(`${id}.intro`), ID), null, 'not marked as played');
  await page.goto(URL_);
  await page.locator('#intro').waitFor();
});
await test('intro: plays in place inside an element, and the rest of the page shows and works', {}, async (page) => {
  await page.route(`${URL_}inplace.html*`, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><head>
    <script src="kit/intro.js" data-id="fixture" data-inplace></script><link rel="stylesheet" href="kit/kit.css"></head>
    <body><header id="top">Top</header><div id="box" style="width:200px;height:120px;margin:20px"></div><button id="under" onclick="window.tapped=1">Tap</button>
    <script src="kit/core.js"></script><script>window.r = Kit.intro.play({ html: '<p>Hi</p>', into: '#box', ms: 1200, layerClass: 'mine' });</script></body></html>` }));
  await page.goto(`${URL_}inplace.html?intro`);
  await page.locator('#box > #intro.kit-intro-layer.mine').waitFor({ state: 'attached' });
  assert.equal(await page.locator('#top').evaluate((e) => getComputedStyle(e).visibility), 'visible', 'the page is not hidden');
  const [layer, box] = await Promise.all([page.locator('#intro').boundingBox(), page.locator('#box').boundingBox()]);
  assert.deepEqual([layer.x, layer.y, layer.width, layer.height], [box.x, box.y, box.width, box.height], 'the layer covers the box only');
  await page.locator('#under').click();
  assert.equal(await page.evaluate(() => window.tapped), 1, 'the page works while it plays');
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 2500 });
});
await test('core: Kit.base never throws, on about:blank or a data: page', {}, async (page) => {
  const core = readFileSync(join(ROOT, 'kit/core.js'), 'utf8');
  for (const where of ['about:blank', 'data:text/html,<p>icons</p>']) {
    await page.goto(where);
    await page.addScriptTag({ content: core });
    const r = await page.evaluate(async () => ({ base: Kit.base, url: Kit.url('app.json'), app: await Kit.app() }));
    assert.equal(typeof r.base, 'string', where);
    assert.equal(r.url, 'app.json', `${where}: a path stays a path`);
    assert.deepEqual(r.app, {}, `${where}: no app.json, no error`);
  }
});
await test('secrets: five taps count even when the app redraws the mascot inside its own click handler', {}, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.evaluate(() => document.getElementById('heroMascot').addEventListener('click', (e) => { e.currentTarget.innerHTML = App.mascot('think'); }));
  for (let i = 0; i < 5; i++) await page.locator('#heroMascot').click();
  await page.waitForFunction(() => /secret|dizzy/i.test(document.getElementById('bubble').textContent), null, { timeout: 2000 });
});
await test('footer: redraws itself on a language change; before as a function, extra links, version only', {}, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.waitForFunction(() => document.querySelector('.foot .kit-more-btn')?.textContent === 'More', null, { timeout: 1000 });
  const r = await page.evaluate(async () => {
    const el = document.body.appendChild(document.createElement('div'));
    let n = 0, clicked = 0;
    Kit.footer.mount(el, { install: false, before: () => `<p class="b">draw ${++n}</p>`,
      links: [{ label: { es: 'Ayuda', ca: 'Ajuda', en: 'Help' }, href: '#/help' }, { key: 'news', onClick: () => { clicked++; } }] });
    const first = el.querySelector('.b').textContent;
    el.querySelector('.kit-link-btn').click();
    document.querySelector('.langs [data-lang=ca]').click();
    await new Promise((ok) => setTimeout(ok, 50));
    const v = document.body.appendChild(document.createElement('div'));
    Kit.footer.mount(v, { versionOnly: true, name: 'Quiz', version: '1.0.0', before: '<p>Hi</p>' });
    return { first, after: el.querySelector('.b').textContent, help: el.querySelector('a.kit-link').textContent, href: el.querySelector('a.kit-link').getAttribute('href'),
      btn: el.querySelector('.kit-link-btn').textContent, clicked, line: el.querySelector('.kit-ver').textContent.replace(/\s+/g, ' '), only: v.textContent.replace(/\s+/g, ' ').trim(), lab: v.querySelectorAll('.kit-lab, .kit-more-btn').length };
  });
  assert.equal(r.first, 'draw 1');
  assert.equal(r.after, 'draw 2', 'before() is called again on the redraw a language change makes');
  assert.deepEqual([r.help, r.href, r.btn, r.clicked], ['Ajuda', '#/help', 'Novetats', 1], 'links in the current language; onClick runs');
  assert.match(r.line, /Ajuda · Novetats · RV Labs$/, 'the links sit before RV Labs');
  assert.equal(r.only, 'HiQuiz v1.0.0');
  assert.equal(r.lab, 0, 'version only: nothing else on the line');
  assert.equal(await page.locator('.foot .kit-more-btn').innerText(), 'Més', 'the app\'s own footer followed too, with no render() call');
});
await test('costume: the room a hat needs is reported and reserved, so the hat stays below the top bar', {}, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  await page.locator('#heroMascot svg[data-kit-costume]').waitFor({ state: 'attached' });
  const r = await page.evaluate(() => {
    const m = document.getElementById('heroMascot'), cs = getComputedStyle(m);
    return { share: Kit.season.room('#heroMascot svg'), v: cs.getPropertyValue('--kit-hat-room').trim(), px: cs.getPropertyValue('--kit-hat-room-px').trim(), pad: cs.paddingTop,
      hat: m.querySelector('.kit-costume').getBoundingClientRect().top, top: document.querySelector('.top').getBoundingClientRect().bottom };
  });
  assert.ok(r.share > 0.05 && r.share < 0.6, `a Santa hat needs room (${r.share})`);
  assert.equal(+r.v, r.share);
  assert.equal(r.pad, r.px, 'Llum\'s holder reserves it (style.css)');
  assert.ok(r.hat >= r.top - 4, `the hat (${r.hat}) stays below the top bar (${r.top})`);
  await hub(page, `${URL_}?season=summer`);
  await page.locator('#heroMascot svg[data-kit-costume]').waitFor({ state: 'attached' });
  assert.ok(await page.evaluate(() => Kit.season.room('#heroMascot svg')) < 0.03, 'sunglasses need no room');
});
await test('backup: collect() puts outside data in the file, restore() gets it back before the reload; a failing restore changes nothing', { setup: { found: ['sea'] } }, async (page) => {
  await hub(page);
  await page.evaluate(() => Kit.backup.start({ collect: async () => ({ db: [1, 2, 3] }), restore: async () => { throw new Error('no db'); }, icons: { export: '', import: '⬆️' } }));
  await page.locator('.kit-more-btn').click();
  assert.equal((await page.locator('.kit-bk-export').innerText()).trim(), 'Exportar mis datos', 'no icon when the app says so');
  assert.match(await page.locator('.kit-bk-import').innerText(), /^⬆️ Importar/);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-bk-export').click()]);
  const file = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  assert.deepEqual(file.extra, { db: [1, 2, 3] }, 'collect() went into the file');
  await page.evaluate((id) => localStorage.setItem(`${id}.found`, '["steam"]'), STORE);
  const input = page.locator('.kit-bk-import input');
  await input.setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await page.locator('.kit-bk-yes').click();
  await page.locator('.kit-bk-fail').waitFor();
  assert.match(await page.locator('.kit-bk-fail').innerText(), /No se ha podido recuperar/);
  assert.deepEqual(await stored(page, 'found'), ['steam'], 'a failing restore() leaves localStorage alone');
  await page.locator('.kit-bk-no').click();
  await page.evaluate(() => Kit.backup.start({ restore: async (extra, f) => { await new Promise((ok) => setTimeout(ok, 50)); localStorage.setItem('test.restored', JSON.stringify([extra, f.app])); } }));
  await input.setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  const reloaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('test.restored'))), [{ db: [1, 2, 3] }, ID], 'restore() was awaited with the extra data');
  assert.deepEqual(await stored(page, 'found'), ['sea'], 'then localStorage was restored');
});
await test('backup: accept() sees every chosen file first and may take it over (a shared journal); anything else goes on as usual', { setup: { found: ['sea'], lang: 'en' } }, async (page) => {
  await hub(page);
  await page.evaluate(() => {
    window.seen = [];
    Kit.backup.start({ accept: async (file, parsed, { box, close }) => {
      window.seen.push([file.name, parsed && Object.keys(parsed).sort().join(), !!box]);
      if (parsed && parsed.trip) { await new Promise((ok) => setTimeout(ok, 30)); close(); window.opened = parsed.trip; return true; }
      if (parsed && parsed.boom) throw new Error('broken');
    } });
  });
  await page.locator('.kit-more-btn').click();
  const input = page.locator('.kit-bk-import input');
  await input.setInputFiles({ name: 'trip.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'bitacora-journal', trip: { id: 7 } })) });
  await page.waitForFunction(() => window.opened, null, { timeout: 2000 });
  assert.deepEqual(await page.evaluate(() => window.opened), { id: 7 }, 'the app opened it as its own');
  assert.equal(await page.locator('dialog.kit-sheet').count(), 0, 'close() closed the More sheet');
  assert.equal(await page.locator('.kit-bk-confirm, .kit-bk-msg:not([hidden])').count(), 0, 'the kit neither asked nor complained');
  assert.deepEqual(await stored(page, 'found'), ['sea'], 'nothing imported');
  await page.locator('.kit-more-btn').click();
  await input.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('not json') });
  await page.waitForFunction(() => /not a Camí a Lluc copy/.test(document.querySelector('.kit-bk-msg').textContent), null, { timeout: 2000 });
  await input.setInputFiles({ name: 'boom.json', mimeType: 'application/json', buffer: Buffer.from('{"boom":1}') });
  await page.waitForFunction(() => window.seen.length === 3, null, { timeout: 2000 });
  assert.match(await page.locator('.kit-bk-msg').innerText(), /not a Camí a Lluc copy/, 'a throwing accept() stops with the plain message');
  const copy = { rvlabs: 'backup', app: ID, version: VERSION, date: '2026-12-05T10:00:00.000Z', data: { found: ['sun'] } };
  await input.setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(copy)) });
  await page.locator('.kit-bk-confirm').waitFor();
  assert.deepEqual(await page.evaluate(() => window.seen), [['trip.json', 'app,trip', true], ['bad.json', null, true], ['boom.json', 'boom', true], ['copy.json', 'app,data,date,rvlabs,version', true]],
    'accept() got each file, its JSON (null when not JSON) and the box');
  await page.locator('.kit-bk-no').click();
  const r = await page.evaluate(async () => {
    const f = new File([JSON.stringify({ trip: { id: 8 } })], 't.json', { type: 'application/json' });
    const skip = Kit.backup.importFile(f, null, { accept: false }); // straight to the kit: not a copy, says so
    return [await skip, window.seen.length];
  });
  assert.deepEqual(r, [{ ok: false, error: 'shape' }, 4], '{ accept: false } skips the hook');
});
await test('voice picker: a long voice name wraps inside the sheet at 160 % text on the smallest phone', { width: 360, height: 640, text: 160 }, async (page) => {
  await hub(page);
  await page.evaluate(() => {
    const sh = Kit.sheet.open({ title: 'Voz' });
    sh.body.innerHTML = '<div class="kit-row"><select class="kit-sp-pick"><option>Automática: Microsoft Helena Online (Natural) - Spanish (Spain)</option></select><button type="button" class="btn small kit-btn kit-sp-try">🔈 Probar la voz</button></div>';
  });
  await fits(page, ['.kit-sheet', '.kit-sp-pick', '.kit-sp-try'], 'voice picker at 160 %');
});
await test('voice picker: in boxes sized to their content (a fieldset grid, an inline grid, a flex item) it never grows past the screen', { width: 360, height: 640, text: 160 }, async (page) => {
  await hub(page);
  await page.evaluate(() => {
    const row = '<div class="kit-row"><select class="kit-sp-pick"><option>Automática: Microsoft Helena Online (Natural) - Spanish (Spain), a very long name</option></select><button type="button" class="btn small kit-btn kit-sp-try">🔈 Probar la voz</button></div>';
    const box = document.createElement('section');
    box.id = 'shrink';
    box.innerHTML = `<fieldset style="border:0;margin:0;padding:0;display:grid;gap:8px"><legend>Voz</legend><div class="voice">${row}</div></fieldset>
      <div style="display:inline-grid"><div>${row}</div></div><div style="display:flex"><div>${row}</div></div>`;
    document.querySelector('main').prepend(box);
  });
  await fits(page, ['#shrink fieldset', '#shrink .kit-sp-pick', '#shrink .kit-sp-try'], 'voice picker in shrink-to-fit boxes at 160 %');
});

// ---------- kit 1.3: the sound identity (kit/sound.js) ----------
// Counts what Web Audio is asked to make and what the phone is asked to vibrate (Linux Chrome has no vibration: a stub records it).
const audioProbe = () => {
  window.__osc = 0; window.__vib = [];
  const A = window.AudioContext;
  if (A) { const make = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc++; return make.call(this); }; }
  Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value(p) { window.__vib.push(p); return true; } });
};
const probe = (page) => page.evaluate(() => ({ osc: window.__osc, vib: window.__vib.length, last: window.__vib[window.__vib.length - 1] || null }));
await test('sound: nothing before the first tap; a tap on Llum plays her jingle and vibrates with a pattern; ordinary taps stay silent', { setup: { mute: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page);
  assert.equal(await page.evaluate(() => Kit.sound.play('success')), 0, 'no sound before a gesture');
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null });
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
  const after = await probe(page);
  assert.ok(after.osc >= 6, `the jingle scheduled its notes (${after.osc} oscillators)`);
  assert.ok(Array.isArray(after.last) && after.last.length >= 3 && after.last.every((x) => x > 0), `vibrated with a pattern (${JSON.stringify(after.last)})`);
  assert.ok(await page.evaluate(() => Kit.sound.unlocked && Kit.sound.context.state === 'running'), 'the tap started the AudioContext');
  assert.ok(await page.evaluate(() => Kit.sound.left()) > 0, 'the voice knows how long to wait');
  await page.waitForTimeout(2600); // the jingle is over
  await page.waitForFunction(() => !Kit.speech.talking && Kit.sound.left() === 0, null, { timeout: 9000 }); // and so is her line: the kit never plays over the voice
  await page.locator('.nav a[href="#/pass"]').click();
  const before = (await probe(page)).osc;
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.nav a[href="#/"]').click();
  await page.locator('#logBtn').click();
  await page.locator('.chip[data-km="3"]').click();
  await page.locator('.km-step[data-step="0.5"]').click();
  assert.equal((await probe(page)).osc, before, 'a tab, a language, the sheet, a chip and +/− make no sound');
  await page.locator('#saveBtn').click();
  await page.waitForFunction((b) => window.__osc > b, before, { timeout: 4000 }); // a walk saved is a moment: steps, then success
});
await test('sound: muted means silent and still; the app\'s own vibration setting may still vibrate; never over the voice', { setup: { mute: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page);
  await page.locator('.nav a[href="#/pass"]').click(); // the first gesture
  await page.locator('#muteBtn').click(); // muted now
  const m = await probe(page);
  assert.equal(await page.evaluate(() => Kit.sound.play('win')), 0);
  assert.deepEqual(await probe(page), m, 'muted: no sound, no vibration');
  await page.evaluate(() => Kit.sound.start({ vibrate: () => true })); // the app asks for vibration on its own
  assert.equal(await page.evaluate(() => Kit.sound.play('error')), 0);
  const v = await probe(page);
  assert.equal(v.osc, m.osc, 'still no sound');
  assert.equal(v.vib, m.vib + 1, 'but the vibration the app asked for separately');
  await page.evaluate(() => Kit.sound.start({ vibrate: true }));
  await page.locator('#muteBtn').click(); // sound on
  await page.evaluate(() => Object.defineProperty(Kit.speech, 'talking', { configurable: true, get: () => true }));
  const t0 = (await probe(page)).osc;
  assert.equal(await page.evaluate(() => Kit.sound.play('jingle')), 0, 'a jingle never talks over a line');
  assert.equal((await probe(page)).osc, t0);
  assert.ok(await page.evaluate(() => Kit.sound.play('jingle', { overSpeech: true })) > 0, 'unless the app asks');
});
await test('sound: every sound of the palette plays after a tap; a town reached is a win', { setup: { mute: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page, on());
  await page.locator('.nav a[href="#/pass"]').click(); // the first gesture
  for (const n of ['error', 'jingle', 'notice', 'pop', 'success', 'win']) {
    const before = (await probe(page)).osc;
    assert.ok(await page.evaluate((x) => window.Sound.play(x, { again: true, overSpeech: true }), n) > 0, `${n} plays`);
    assert.ok((await probe(page)).osc > before, `${n} makes notes`);
  }
  await page.evaluate(() => Kit.sound.stop());
  await page.evaluate(() => { window.__played = []; const p = window.Sound.play; window.Sound.play = (n, o) => { window.__played.push(n); return p(n, o); }; });
  await page.locator('.nav a[href="#/"]').click();
  await logWalk(page, 9);
  const played = await page.evaluate(() => window.__played);
  assert.ok(played.includes('pop'), `small steps while Llum walks (${played})`);
  assert.ok(played.includes('win') && !played.includes('success'), `a town reached is a win (${played})`);
  assert.ok(played.includes('notice'), `the second stamp has its own ding (${played})`);
});
await test('sound: no Web Audio at all is a silent no-op, never an error', {}, async (page) => {
  await page.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; });
  await hub(page);
  await page.locator('#muteBtn').click();
  await page.locator('#heroMascot').click();
  assert.equal(await page.evaluate(() => Kit.sound.play('win')), 0);
});

// ---------- kit 1.3: share cards (kit/share.js) ----------
// What a card looks like, read back from its PNG: size, colours, and whether the mascot's box holds a drawing.
const readCard = (page, opts) => page.evaluate(async (o) => {
  const c = await Kit.share.card(o);
  const head = new Uint8Array(await c.blob.slice(0, 8).arrayBuffer());
  const bmp = await createImageBitmap(c.blob);
  const cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0);
  const px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)).join();
  const colours = new Set();
  for (let y = 5; y < bmp.height; y += 37) for (let x = 5; x < bmp.width; x += 37) colours.add(px(x, y));
  let inked = 0, total = 0;
  const m = c.layout.mascot;
  if (m) { const bg = px(3, Math.round(m.y + m.h / 2)); for (let y = m.y; y < m.y + m.h; y += 9) for (let x = m.x; x < m.x + m.w; x += 9) { total++; if (px(x, y) !== bg) inked++; } }
  // every line, measured with the font it was drawn in, is inside the card's margins and above the footer
  const gm = c.canvas.getContext('2d'), out = [];
  for (const b of c.layout.blocks) for (const l of b.lines) {
    gm.font = `${b.weight} ${b.size.toFixed(1)}px ${getComputedStyle(document.body).fontFamily}`;
    const w = gm.measureText(l.text).width;
    if (w > c.layout.inner + 1 || l.y + b.size / 2 > c.layout.band.y) out.push(`${b.kind} «${l.text}» ${Math.round(w)} > ${c.layout.inner}`);
  }
  return { png: Array.from(head).join() === '137,80,78,71,13,10,26,10', type: c.blob.type, w: bmp.width, h: bmp.height, colours: colours.size,
    mascot: m ? inked / total : 0, cut: out, fits: c.layout.fits, k: c.layout.k, text: c.text, name: c.name, lines: c.layout.blocks.flatMap((b) => b.lines.map((l) => l.text)) };
}, opts);
await test('share: a card is a PNG of the asked size, not blank, with Llum drawn and the app\'s footer, in every size', {}, async (page) => {
  await hub(page);
  for (const [size, w, h] of [[undefined, 1080, 1350], ['square', 1080, 1080], ['story', 1080, 1920]]) {
    const r = await readCard(page, { title: 'Mi laboratorio', value: '7/10', label: 'descubrimientos', lines: ['💧 Vapor', '🌋 Lava'], size });
    assert.ok(r.png && r.type === 'image/png', 'a PNG');
    assert.deepEqual([r.w, r.h], [w, h], `${size || 'portrait'}: the asked size`);
    assert.ok(r.colours >= 6, `not blank (${r.colours} colours)`);
    assert.ok(r.mascot > 0.15, `Llum is drawn (${Math.round(r.mascot * 100)} % of her box)`);
    assert.deepEqual(r.cut, [], 'nothing cut');
  }
  const r = await readCard(page, { title: { es: 'Hola', ca: 'Hola', en: 'Hello' }, value: '1' });
  assert.match(r.text, /^Hola: 1\nJuega tú también en Camí a Lluc: https:\/\/grojasv\.github\.io\/cami-a-lluc\/$/, 'the text in the app\'s language, with the address');
  assert.equal(r.name, 'cami-a-lluc-share.png');
});
for (const dark of [false, true]) await test('share: long text still fits (it wraps and shrinks, never cut), light and dark, with today\'s costume', { dark }, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  const long = 'Un titular larguísimo que no cabe de ninguna manera en una sola línea de la tarjeta y que sigue y sigue';
  const r = await readCard(page, { title: long, value: '12345678901234567890', label: 'puntos de experiencia acumulados', lines: Array(4).fill('Una línea bastante larga que tendrá que partirse en dos o más trozos para caber'), size: 'square' });
  assert.ok(r.fits, 'it fits');
  assert.deepEqual(r.cut, []);
  assert.equal(r.lines.join(' ').replace(/\s+/g, ''), [long, '12345678901234567890', 'puntos de experiencia acumulados', ...Array(4).fill('Una línea bastante larga que tendrá que partirse en dos o más trozos para caber')].join('').replace(/\s+/g, ''), 'every word is on the card');
  assert.ok(r.mascot > 0.1, 'Llum is still there');
});
await test('share: with no navigator.share (GitHub\'s Linux Chrome) Save downloads the image and copies the text', {}, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page, on());
  await page.locator('.langs [data-lang=en]').click();
  await logWalk(page, 2.5);
  await page.locator('.share-btn').click();
  await page.locator('.kit-sh-img').waitFor();
  assert.equal(await page.locator('.kit-sh-share').count(), 0, 'no Share button where the browser cannot share');
  assert.equal(await page.locator('.kit-sh-hint').innerText(), 'This is what you send:');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  assert.equal(dl.suggestedFilename(), 'cami-a-lluc-share.png');
  const buf = readFileSync(await dl.path());
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1080, 1350], 'the downloaded PNG');
  await page.locator('.kit-sh-msg:not([hidden])').waitFor();
  assert.match(await page.locator('.kit-sh-msg').innerText(), /Image saved and text copied/);
  const copied = await page.evaluate(() => window.__copied);
  assert.equal(copied.length, 1);
  assert.equal(copied[0], 'Training for Lluc: 2.5 km today\nLlum sets off from Palma. First town: Pont d\'Inca.\n245 days until the walk.\nHow far can you go?\nTrain with Llum too: https://grojasv.github.io/cami-a-lluc/');
  assert.equal(await page.evaluate(async () => { const c = await Kit.share.card({ title: 'x' }); return Kit.share.send(c); }), 'saved', 'send() takes the same fallback');
});
await test('share: where the phone can share files, Share sends the PNG through navigator.share', {}, async (page) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async (d) => { window.__shared.push({ files: (d.files || []).map((f) => [f.name, f.type, f.size]), text: d.text, url: d.url }); } });
  });
  await hub(page, on());
  await logWalk(page, 1.5);
  await page.locator('.share-btn').click();
  await page.locator('.kit-sh-share:not([disabled])').click();
  await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 3000 });
  const [s] = await page.evaluate(() => window.__shared);
  assert.equal(s.files.length, 1);
  assert.deepEqual(s.files[0].slice(0, 2), ['cami-a-lluc-share.png', 'image/png']);
  assert.ok(s.files[0][2] > 20000, 'a real image');
  assert.match(s.text, /cami-a-lluc/);
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  const text = await page.evaluate(async () => {
    window.__shared = [];
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: () => false });
    const c = await Kit.share.card({ title: 'x', value: '1' });
    return [await Kit.share.send(c), window.__shared[0]];
  });
  assert.equal(text[0], 'text', 'no file sharing: the text and the link');
  assert.deepEqual([text[1].files, text[1].url], [[], 'https://grojasv.github.io/cami-a-lluc/']);
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [390, 844, 160], [640, 360, 100]]) for (const dark of [false, true]) {
  await test('share sheet fits', { width, height, dark, text }, async (page) => {
    await hub(page, on());
    await logWalk(page, 13, { wait: false });
    await page.locator('.share-btn').click();
    await page.locator('.kit-sh-img').waitFor();
    await page.locator('.kit-sh-img').evaluate((img) => img.decode());
    await fits(page, ['.kit-sheet', '.kit-sh-hint', '.kit-sh-img', '.kit-sh-save'], 'share sheet');
  });
}

// ---------- updates and offline (a real service worker) ----------
// ---------- the polish of 0.1.4: hats clear of the bubble, one h1, 44 px taps, Llum's own icons ----------
// A hat never covers a word: Llum stands high on the card at Caimari and at the Coll, and the hat adds to her height; the card
// then takes more sky on top, so the highest drawn point of her (hat included) stays under the bubble. Every season with something
// on her head, at the floor in both orientations and on the wider landscape phone.
const HIGH = { walks: W(['2027-07-03', 35]), walkId: 1 };
const COLL = { marchLog: Object.fromEntries(Object.entries(FULL.marchLog).filter(([k]) => k !== 'lluc')) };
for (const [width, height, text] of [[360, 640, 100], [640, 360, 100], [844, 390, 100], [360, 640, 130]]) {
  await test('hats: in every season and pose Llum stays under the bubble, never over its words', { width, height, text, motion: 'reduce' }, async (page) => {
    for (const [where, seed, extra] of [['Caimari', HIGH, ''], ['the Coll at night', COLL, '&march'], ['Lluc at night', FULL, '&march'], ['Palma', {}, '']]) {
      for (const season of ['christmas', 'newyear', 'birthday', 'halloween', 'santjordi', 'none']) {
        await page.goto('about:blank');
        await page.goto(`${URL_}?today=2027-07-05&season=${season}${extra}`);
        await page.evaluate(([id, s]) => { localStorage.clear(); sessionStorage.setItem(`${id}.intro`, '1'); localStorage.setItem(`${id}.mute`, 'true'); for (const [k, v] of Object.entries(s)) localStorage.setItem(`${id}.${k}`, JSON.stringify(v)); }, [STORE, seed]);
        await page.reload();
        await page.locator('.walker svg').waitFor();
        if (season !== 'none') await page.locator('.walker .kit-costume').waitFor({ state: 'attached' });
        await page.waitForTimeout(120); // the measure runs on the next frame
        const gap = await page.evaluate(() => {
          const b = document.getElementById('bubble').getBoundingClientRect(), svg = document.querySelector('.walker svg');
          let top = Infinity;
          svg.querySelectorAll('path, ellipse, circle, polygon').forEach((el) => { if (el.closest('.mascot-glow, .mascot-shadow, defs')) return; const r = el.getBoundingClientRect(); if (r.height) top = Math.min(top, r.top); });
          return Math.round(top - b.bottom);
        });
        assert.ok(gap >= 0, `${where}, ${season}: Llum reaches ${-gap}px into the bubble`);
      }
    }
    await page.goto(`${URL_}?today=2027-07-05&season=christmas`);
    await page.locator('.walker .kit-costume').waitFor({ state: 'attached' });
    await page.waitForTimeout(120);
    const lift = await page.locator('.route-card').evaluate((c) => c.style.getPropertyValue('--lift'));
    await page.locator('#heroMascot').click(); // a new line and pose: the card stays where it is
    await page.waitForTimeout(120);
    const after = await page.locator('.route-card').evaluate((c) => c.style.getPropertyValue('--lift'));
    assert.ok(Math.abs((parseFloat(after) || 0) - (parseFloat(lift) || 0)) <= 6, `a tap on Llum moves the card only for a higher pose (${lift} → ${after})`);
  });
}
// The card never jumps (0.1.6): Llum walks up to a higher town (past the 28 km hill on the result, up to the Coll at night) with a
// hat on, and every painted frame is recorded: from one frame to the next the card's height and the top of what is under the
// bubble (the card's top, from the bubble's) move by 4 px at most from the screen's first frame (the night: from the tap's redraw) (the sky is there before she moves, or grows gently), and her hat never reaches the bubble.
const UP_FRAMES = () => {
  window.__frames = [];
  const sample = () => {
    const card = document.querySelector('.route-card'), b = document.getElementById('bubble'), svg = card?.querySelector('.walker svg');
    if (!card || !b || !svg) return;
    let top = Infinity;
    svg.querySelectorAll('path, ellipse, circle, polygon').forEach((el) => { if (el.closest('.mascot-glow, .mascot-shadow, defs')) return; const r = el.getBoundingClientRect(); if (r.height) top = Math.min(top, r.top); });
    window.__frames.push({ result: !!document.querySelector('.result'), walking: !!document.getElementById('skipBtn'), h: card.getBoundingClientRect().height, y: card.offsetTop - b.offsetTop, /* layout, not the pop's scale */ gap: top - b.getBoundingClientRect().bottom });
  };
  const loop = () => { requestAnimationFrame(loop); setTimeout(sample, 0); }; // just after each frame is painted
  requestAnimationFrame(loop);
};
for (const [width, height] of [[360, 640], [640, 360]]) {
  await test('arrival: the route card grows before Llum walks up, or gently, never with a jump, and her hat stays under the bubble', { width, height, setup: { walks: W(['2027-06-01', 20]), walkId: 1 } }, async (page) => {
    const check = async (where, from) => {
      const fr = (await page.evaluate(() => window.__frames)).slice(from);
      assert.ok(fr.length > 60, `${where}: frames recorded (${fr.length})`);
      for (let i = 1; i < fr.length; i++) {
        assert.ok(Math.abs(fr[i].h - fr[i - 1].h) <= 4, `${where}: the card jumps ${Math.round(fr[i - 1].h)} → ${Math.round(fr[i].h)} px between two frames`);
        assert.ok(Math.abs(fr[i].y - fr[i - 1].y) <= 4, `${where}: the card moves ${Math.round(fr[i - 1].y)} → ${Math.round(fr[i].y)} px under the bubble between two frames`);
      }
      const gap = Math.min(...fr.map((f) => f.gap));
      assert.ok(gap >= 0, `${where}: Llum's hat reaches ${Math.round(-gap)}px into the bubble`);
    };
    await hub(page, `${URL_}?today=2027-07-05&season=christmas`);
    await page.locator('#logBtn').click();
    await page.locator('#kmIn').fill('35');
    await page.evaluate(UP_FRAMES);
    await page.locator('#saveBtn').click();
    await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
    await check('the result, 20 to 35 km', await page.evaluate(() => window.__frames.findIndex((f) => f.result)));
    const night = { palma: '2027-08-07T23:04', pontdinca: '2027-08-07T23:52', figueral: '2027-08-08T00:41', santamaria: '2027-08-08T01:39', consell: '2027-08-08T02:30', binissalem: '2027-08-08T03:08', lloseta: '2027-08-08T04:20', selva: '2027-08-08T05:31', caimari: '2027-08-08T06:09' };
    await page.evaluate(([id, log]) => localStorage.setItem(`${id}.marchLog`, JSON.stringify(log)), [STORE, night]);
    await page.goto(NIGHT('', '2027-08-08T06:30').replace('?march', '?season=christmas&march'));
    await page.locator('#marchBtn:not([disabled])').waitFor();
    await page.waitForTimeout(300);
    await page.evaluate(UP_FRAMES);
    await page.locator('#marchBtn').click();
    await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
    await page.waitForTimeout(600); // and the gentle growth after the arrival, if any
    // from the tap's redraw on (the tap may give the bubble the height of her arrival line at once: a tap's own change, not hers)
    await check('the night, Caimari to the Coll', await page.evaluate(() => window.__frames.findIndex((f) => f.walking)));
  });
}
await test('headings: every screen has exactly one h1, the app\'s name where the screen has no title of its own', { motion: 'reduce', setup: MID }, async (page) => {
  const h1 = () => page.evaluate(() => [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()));
  await hub(page, on('2027-02-17'));
  assert.deepEqual(await h1(), ['Camí a Lluc'], 'home');
  await page.locator('#logBtn').click(); await page.locator('#kmIn').fill('21'); await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  assert.deepEqual(await h1(), ['Camí a Lluc'], 'the result');
  await page.goto(on('2027-02-17', '#/pass')); await page.locator('.pass-stamps').waitFor();
  assert.equal((await h1()).length, 1, 'the Pasagüell has its own');
  await page.goto(on('2027-02-17', '#/news')); await page.locator('.news').waitFor();
  assert.equal((await h1()).length, 1, 'What\'s new has its own');
  await page.goto(`${URL_}?today=2027-02-17&march`); await page.locator('#marchBtn').waitFor();
  assert.deepEqual(await h1(), ['Camí a Lluc'], 'march mode');
  await page.locator('#marchBtn').click(); await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  assert.deepEqual(await h1(), ['Camí a Lluc'], 'march mode, redrawn after a stamp');
});
// How big a tap a finger finds, the way the skeleton's audit measures it: from the middle outwards with elementFromPoint.
const tapSize = (page, sel) => page.locator(sel).evaluateAll((els) => els.map((el) => {
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
  const reach = (dx, dy) => { let n = 0; while (n < 60 && hit(cx + dx * (n + 1), cy + dy * (n + 1))) n++; return n; };
  return [el.textContent.trim().slice(0, 12) || el.getAttribute('aria-label'), reach(-1, 0) + reach(1, 0) + 1, reach(0, -1) + reach(0, 1) + 1];
}));
for (const [width, height, text] of [[360, 640, 100], [390, 844, 100], [360, 640, 130]]) {
  await test('taps: the top bar, the nav and the log sheet\'s controls take a tap of about 44 px', { width, height, text, setup: MID }, async (page) => {
    await hub(page, on('2027-02-17'));
    const small = (list) => list.filter(([, w, h]) => w < 42 || h < 42);
    assert.deepEqual(small([...await tapSize(page, '.brand'), ...await tapSize(page, '#muteBtn'), ...await tapSize(page, '.langs button'), ...await tapSize(page, '.nav a')]), [], 'top bar and nav');
    await page.locator('#logBtn').click(); await page.locator('#otherDay').waitFor();
    assert.deepEqual(small([...await tapSize(page, '#otherDay'), ...await tapSize(page, '.chip'), ...await tapSize(page, '.km-step'), ...await tapSize(page, '.group-tick')]), [], 'log sheet');
    await page.goto('about:blank'); // a fresh page: the sheet is gone
    await page.goto(on('2027-02-17', '#/pass'));
    await page.locator('.walk-del').first().evaluate((e) => e.scrollIntoView({ block: 'center' })); // clear of the bottom nav
    assert.deepEqual(small((await tapSize(page, '.walk-del')).slice(0, 1)), [], 'Pasagüell');
  });
}
// ---------- a friend's challenge (?reto=) ----------
const copyHook = () => {
  delete Navigator.prototype.share; delete Navigator.prototype.canShare;
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
};
async function copiedCard(page, open) { // opens a card, saves it, and gives the text that goes with it
  const n = await page.evaluate(() => window.__copied.length);
  await open();
  await page.locator('.kit-sh-img').waitFor();
  await page.locator('.kit-sh-save').click();
  await page.waitForFunction((k) => window.__copied.length > k, n, { timeout: 3000 });
  const text = (await page.evaluate(() => window.__copied)).at(-1);
  await page.keyboard.press('Escape');
  await page.locator('.kit-share').waitFor({ state: 'detached' });
  return text;
}
// Llum stays on top: the middle of her face is hers to tap, never the ghost's.
const llumOnTop = (page) => page.evaluate(() => {
  const r = document.getElementById('heroMascot').getBoundingClientRect();
  return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.45)?.closest('#heroMascot');
});
await test('reto: a challenge link is kept and taken off the address; the furthest one wins; one behind or unknown is ignored', { setup: { walks: W(['2026-12-01', 9]), walkId: 1 } }, async (page) => {
  await hub(page, `${on()}&reto=consell`);
  assert.equal(await stored(page, 'reto'), 'consell');
  assert.equal(await page.evaluate(() => location.search), `?today=${DAY}`, 'the parameter is gone from the address, the rest stays');
  assert.equal(await page.locator('#retoLine').innerText(), 'Alguien te espera en Consell');
  const g = await page.evaluate(() => { const e = document.querySelector('.ghost-llum'); return { x: Math.round(parseFloat(e.style.getPropertyValue('--x'))), at: Math.round(App.walk.at(17).x), hidden: e.getAttribute('aria-hidden'), pe: getComputedStyle(e).pointerEvents, svg: !!e.querySelector('svg.mascot-svg'), mascot: e.classList.contains('mascot') }; });
  assert.deepEqual(g, { x: g.at, at: g.at, hidden: 'true', pe: 'none', svg: true, mascot: false }, 'a faint Llum at Consell: the same drawing, not tappable, eyes still');
  assert.ok(await llumOnTop(page), 'Llum stays on top');
  await page.reload();
  await page.locator('.ghost-llum').waitFor();
  for (const [id, want] of [['figueral', 'consell'], ['santamaria', 'consell'], ['selva', 'selva'], ['madrid', 'selva'], ['lluc', 'selva'], ['palma', 'selva']]) {
    await page.goto(`${on()}&reto=${id}`);
    await page.locator('.where').waitFor();
    assert.equal(await stored(page, 'reto'), want, `after ?reto=${id}`);
  }
  assert.equal(await page.locator('#retoLine').innerText(), 'Alguien te espera en Selva');
});
await test('reto: a challenge at or behind your own place is not kept, and Palma sends none', { setup: { walks: W(['2026-12-01', 17.5]), walkId: 1 } }, async (page) => {
  await hub(page, `${on()}&reto=consell`);
  assert.equal(await stored(page, 'reto'), null);
  assert.equal(await page.locator('.ghost-llum, #retoLine').count(), 0);
  assert.equal(await page.evaluate(() => location.search), `?today=${DAY}`);
  assert.equal(await page.evaluate(() => App.walk.retoLink('https://grojasv.github.io/cami-a-lluc/')), 'https://grojasv.github.io/cami-a-lluc/?reto=consell');
  assert.equal(await page.evaluate(() => App.walk.retoLink('https://grojasv.github.io/cami-a-lluc/', [])), 'https://grojasv.github.io/cami-a-lluc/', 'nothing from Palma');
});
await test('reto: catching up: the result says so with a caught line, its card goes back round with my town; the challenge is gone for good', { setup: { walks: W(['2026-12-01', 9]), walkId: 1, reto: 'consell' } }, async (page) => {
  await page.addInitScript(copyHook);
  await hub(page, on());
  await logWalk(page, 3);
  assert.equal(await page.locator('.dl-caught').count(), 0, 'a short walk catches nobody');
  assert.equal(await stored(page, 'reto'), 'consell');
  await page.locator('#doneBtn').click();
  await page.locator('.ghost-llum').waitFor();
  await logWalk(page, 17.5);
  assert.equal(await page.locator('.dl-caught').innerText(), '¡Has alcanzado a quien te esperaba en Consell!');
  const caught = await page.evaluate(() => App.data.lines.caught.es.map((l) => Kit.fill(l, { name: 'Consell' })));
  assert.ok(caught.includes(await page.locator('#bubble').innerText()), 'Llum says a caught line');
  assert.equal(await stored(page, 'reto'), null, 'the challenge is cleared');
  const text = await copiedCard(page, () => page.locator('#shareBtn').click());
  assert.match(text, /^¡Te he alcanzado en Consell!: 17 km desde Palma\n/);
  assert.match(text, /https:\/\/grojasv\.github\.io\/cami-a-lluc\/\?reto=consell$/, 'the card carries my own town');
  await page.goto(on(DAY, '#/pass'));
  const row = page.locator('.walk-row', { hasText: '17,5 km' });
  await row.locator('.walk-del').click();
  await page.locator('[data-act=delYes]').click();
  await page.goto(on());
  await page.locator('.where').waitFor();
  assert.equal(await page.locator('.ghost-llum').count(), 0, 'deleting the walk does not bring the challenge back');
  assert.equal(await stored(page, 'reto'), null);
});
await test('reto: no ghost in march mode', { motion: 'reduce', setup: { walks: W(['2026-12-01', 9]), walkId: 1, reto: 'consell' } }, async (page) => {
  await page.goto(`${on()}&march`);
  await page.locator('#marchBtn').waitFor();
  assert.equal(await page.locator('.ghost-llum, #retoLine, #proposeBtn').count(), 0);
});
for (const [width, height] of [[360, 640], [390, 844]]) for (const dark of [false, true]) for (const lang of ['es', 'ca', 'en']) {
  await test(`reto (${lang}): the ghost, its line and Proponer caminata fit; Llum, her town and the button stay in view`, { width, height, dark, setup: { walks: W(['2027-02-06', 14]), walkId: 1, lang, reto: 'binissalem' } }, async (page) => {
    await hub(page, on('2027-02-17'));
    await fits(page, [...SHELL, '.route-card', '.ghost-llum', '#retoLine', '.rl', '.walker', '.where-next', '#proposeBtn', '#logBtn'], 'home with a challenge');
    await onScreen(page, '#logBtn', 'home with a challenge');
    assert.ok(await llumOnTop(page), 'Llum stays on top');
    const clear = await page.evaluate(() => { // the ghost never covers a town label
      const g = document.querySelector('.ghost-llum').getBoundingClientRect();
      return [...document.querySelectorAll('.rl')].every((l) => { const r = l.getBoundingClientRect(); return r.bottom <= g.top || r.top >= g.bottom || r.right <= g.left || r.left >= g.right; });
    });
    assert.ok(clear, 'the town labels stay clear of the ghost');
  });
}
for (const [width, height, text] of [[360, 640, 130], [390, 844, 160]]) await test('reto: large text: the ghost\'s line and Proponer caminata fit', { width, height, text, setup: { walks: W(['2027-02-06', 14]), walkId: 1, lang: 'ca', reto: 'binissalem' } }, async (page) => {
  await hub(page, on('2027-02-17'));
  await fits(page, [...SHELL, '.route-card', '.ghost-llum', '#retoLine', '.where-next', '#proposeBtn', '#logBtn'], 'home with a challenge');
});

// ---------- group walks ----------
await test('group: Proponer caminata invites to the next town on its date, with its km; my town in the link; after Caimari a walk of its km; never on the night', { setup: { walks: W(['2026-12-01', 9]), walkId: 1 } }, async (page) => {
  await page.addInitScript(copyHook);
  await hub(page, on());
  const [btn, log] = await Promise.all([page.locator('#proposeBtn span').boundingBox(), page.locator('#logBtn').boundingBox()]);
  assert.ok(btn.height < log.height / 2, 'quiet next to the big button');
  assert.match(await page.locator('.where-next').innerText(), /13 de febrero\.\s+Proponer caminata$/, 'by the next town\'s date');
  assert.equal(await copiedCard(page, () => page.locator('#proposeBtn').click()),
    'Sábado 13 de febrero: ¿vamos juntos a Santa Maria del Camí? 13 km\nCada uno a su ritmo, todos juntos.\nEntrena tú también con Llum: https://grojasv.github.io/cami-a-lluc/?reto=figueral');
  await page.locator('.langs [data-lang=ca]').click();
  assert.match(await copiedCard(page, () => page.locator('#proposeBtn').click()), /^Dissabte 13 de febrer: anam plegats a Santa Maria del Camí\? 13 km\n/);
  await page.locator('.langs [data-lang=es]').click();
  await page.evaluate((id) => localStorage.setItem(`${id}.walks`, '[]'), STORE);
  await page.goto(on());
  assert.equal(await copiedCard(page, () => page.locator('#proposeBtn').click()),
    'Sábado 19 de diciembre: ¿vamos juntos a Pont d\'Inca? 4 km\nCada uno a su ritmo, todos juntos.\nEntrena tú también con Llum: https://grojasv.github.io/cami-a-lluc/', 'from Palma: the plain link');
  await page.evaluate((id) => localStorage.setItem(`${id}.walks`, '[{"id":1,"d":"2027-06-01","km":36}]'), STORE);
  await page.goto(on('2027-07-01'));
  assert.match(await copiedCard(page, () => page.locator('#proposeBtn').click()), /^Sábado 3 de julio: ¿caminamos juntos 35 km\?\n/, 'after Caimari');
  await page.goto(on('2027-08-01'));
  await page.locator('.where').waitFor();
  assert.equal(await page.locator('#proposeBtn').count(), 0, 'the next Saturday is the night itself');
  await page.goto(`${on()}&march`);
  await page.locator('#marchBtn').waitFor();
  assert.equal(await page.locator('#proposeBtn').count(), 0, 'hidden in march mode');
});
await test('group: the tick "En grupo" is off and forgotten each time; a group walk keeps a mark, two boots in the Pasagüell and "juntos" on its card', {}, async (page) => {
  await page.addInitScript(copyHook);
  await hub(page, on());
  await page.locator('#logBtn').click();
  assert.equal(await page.locator('#groupIn').isChecked(), false, 'off by default');
  await page.locator('#groupIn').check();
  await page.locator('#kmIn').fill('3');
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  assert.deepEqual(await stored(page, 'walks'), [{ id: 1, d: DAY, km: 3, g: 1 }]);
  assert.match(await copiedCard(page, () => page.locator('#shareBtn').click()), /^Entrenando juntos para ir a Lluc: 3 km hoy\n/);
  await page.locator('#doneBtn').click();
  await page.locator('#logBtn').click();
  assert.equal(await page.locator('#groupIn').isChecked(), false, 'not remembered');
  await page.locator('#kmIn').fill('2');
  await page.locator('#saveBtn').click();
  await page.locator('.result').waitFor();
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  assert.equal((await stored(page, 'walks'))[1].g, undefined, 'alone: no mark');
  await page.goto(on(DAY, '#/pass'));
  assert.equal(await page.locator('.walk-group').count(), 1);
  assert.equal(await page.locator('.walk-group').getAttribute('aria-label'), 'en grupo');
  assert.equal(await page.locator('.walk-group svg.boots path[fill="#ff8a6b"]').count(), 2, 'two drawn boots');
});

await test('icons: the Camí tab and "where you are" show the moon, Llum, not a boot', { setup: MID }, async (page) => {
  await hub(page, on('2027-02-17'));
  assert.equal((await page.locator('.nav a[href="#/"] span').innerText()).trim(), '🌙');
  assert.equal((await page.locator('.where-ic').innerText()).trim(), '🌙');
  assert.ok(!(await page.evaluate(() => document.body.innerText)).includes('🥾'), 'no boot left from the earlier mascot');
});

await test('updates: no reload on first install, waits while busy, reloads once, works offline', { sw: true }, async (page, ctx) => {
  bumped = false;
  await hub(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
  await page.evaluate(() => { window.__same = 1; });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.__same), 1, 'the first install does not reload the page');
  const cache = await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))); // recorded voice clips live in their own cache, kept across releases
  assert.deepEqual(cache, [`${ID}-${VERSION}`], 'the cache is named after the version');
  bumped = true; // a new release is out
  await page.evaluate(() => { App.busy(true); document.dispatchEvent(new Event('visibilitychange')); }); // the app comes back to the screen
  await page.waitForFunction((v) => navigator.serviceWorker.controller && caches.keys().then((k) => k.includes(v)), `${ID}-${VERSION}-next`, { timeout: 8000, polling: 200 });
  await page.waitForFunction(() => Kit.update.pending, null, { timeout: 15000, polling: 200 }); // the new version has taken over (its cache appears at the start of its install)
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__same), 1, 'no reload while the app is busy');
  const reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.evaluate(() => App.busy(false));
  await reloaded;
  await page.locator('.hero').waitFor();
  assert.equal(await page.evaluate(() => window.__same), undefined, 'reloaded once the app was free');
  assert.deepEqual(await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))), [`${ID}-${VERSION}-next`], 'the old cache is gone');
  bumped = false;
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('.hero').waitFor();
  await page.goto(`${URL_}#/pass`);
  await page.locator('.pass-stamp').first().waitFor();
  assert.equal(await page.locator('.pass-stamp').count(), 11, 'offline, the app and its data (the route) load from the cache');
  await ctx.setOffline(false);
});

// ---------- kit 1.5: the language switch and the first open are the kit's ----------
await test('languages (kit 1.5): the kit builds the switch, CA · ES · EN, each a 44 × 44 tap', { width: 360, height: 640 }, async (page) => {
  await hub(page, on());
  const sw = await page.locator('.langs').evaluate((g) => ({ cls: g.className, role: g.getAttribute('role'), label: g.getAttribute('aria-label'),
    buttons: [...g.children].map((b) => [b.dataset.lang, b.textContent, b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]) }));
  assert.match(sw.cls, /\bkit-langs\b/);
  assert.equal(sw.role, 'group');
  assert.ok(sw.label, 'the group has a label');
  assert.deepEqual(sw.buttons, [['ca', 'CA', 'Català', 'false'], ['es', 'ES', 'Español', 'true'], ['en', 'EN', 'English', 'false']]);
  const pressed = await page.locator('.langs [aria-pressed=true]').evaluate((b) => getComputedStyle(b).backgroundColor);
  assert.equal(pressed, 'rgb(255, 215, 94)', 'the pressed language has the lamp yellow');
  const top = await page.evaluate(() => [document.querySelector('.top').scrollWidth, innerWidth]);
  assert.ok(top[0] <= top[1], 'the top bar fits at 360');
  const row = await page.evaluate(() => ['.brand', '#muteBtn', '.langs'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, Math.round(r.left), Math.round(r.right), Math.round(r.top + r.height / 2)]; }));
  assert.ok(row.every((r) => Math.abs(r[3] - row[0][3]) <= 2), `the brand, mute and the switch share one row at 360: ${JSON.stringify(row)}`);
});
for (const [locale, lang] of [['ca-ES', 'ca'], ['es-MX', 'es'], ['en-GB', 'en'], ['fr-FR', 'en'], ['de-DE', 'en']]) {
  await test(`languages (kit 1.5): a ${locale} phone opens in ${lang}`, { locale }, async (page) => {
    await hub(page, on());
    assert.equal(await page.evaluate(() => document.documentElement.lang), lang);
  });
}

// ---------- kit 1.5: the speech bubble is the kit's, its tail under it points down at Llum wherever she is on the route ----------
const tailVsLlum = (page) => page.evaluate(() => {
  const b = document.getElementById('bubble'), r = b.getBoundingClientRect(), cs = getComputedStyle(b), be = getComputedStyle(b, '::before');
  const m = document.querySelector('.walker:not(.ghost) .mascot-mouth').getBoundingClientRect();
  return { kit: b.classList.contains('kit-bubble'), side: b.dataset.tail, tail: r.left + parseFloat(cs.borderLeftWidth) + parseFloat(be.left), mouth: m.left + m.width / 2, h: r.height };
});
for (const [width, height] of [[360, 640], [390, 844]]) {
  await test('bubble (kit 1.5): the tail points down at Llum at both ends of the route and in between, for one line or three', { width, height, motion: 'reduce' }, async (page) => {
    for (const [where, seed, url] of [['Palma', {}, on()], ['Pont d\'Inca', { walks: W(['2027-01-01', 4]) }, on()], ['Santa Maria', { walks: W(['2027-03-01', 15]) }, on()],
      ['Caimari', HIGH, on()], ['Palma at night', { marchLog: { palma: '2027-08-07T23:04' } }, NIGHT('', '2027-08-07T23:10')], ['the Coll at night', COLL, NIGHT('', '2027-08-08T08:00')],
      ['Lluc, finished', FULL, on('2027-08-09')]]) {
      await page.goto('about:blank');
      await page.goto(url);
      await page.evaluate(([id, s]) => { localStorage.clear(); sessionStorage.setItem(`${id}.intro`, '1'); localStorage.setItem(`${id}.mute`, 'true'); for (const [k, v] of Object.entries(s)) localStorage.setItem(`${id}.${k}`, JSON.stringify(v)); }, [STORE, seed]);
      await page.reload();
      await page.locator('.walker:not(.ghost) svg').waitFor();
      const one = await tailVsLlum(page);
      assert.ok(one.kit && one.side === 'bottom', `${where}: the bubble is the kit's, with its tail at the bottom`);
      assert.ok(Math.abs(one.tail - one.mouth) <= 3, `${where}: the tail is at ${Math.round(one.tail)}px, Llum's mouth at ${Math.round(one.mouth)}px`);
      await page.evaluate(() => { const b = document.getElementById('bubble'); b.style.minHeight = ''; b.textContent = 'Hola.'; });
      const short = await tailVsLlum(page);
      await page.evaluate(() => { document.getElementById('bubble').textContent = 'Un paso y otro paso, y otro más: la noche es larga, pero vamos juntas hasta Lluc, sin prisa y sin parar nunca.'; });
      const long = await tailVsLlum(page);
      assert.ok(long.h > short.h + 30, `${where}: the long line takes three lines or more`);
      assert.ok(Math.abs(long.tail - short.tail) < 0.5, `${where}: the tail stays put for one line or three (${short.tail} → ${long.tail})`);
    }
  });
}
await test('bubble (kit 1.5): on the result the tail follows Llum from where she was to where she arrives', { width: 360, height: 640, setup: { walks: W(['2027-06-01', 20]) } }, async (page) => {
  await hub(page, on('2027-07-05'));
  const home = await tailVsLlum(page);
  await page.locator('#logBtn').click();
  await page.locator('#kmIn').fill('35');
  await page.locator('#saveBtn').click();
  await page.locator('.result #bubble.on-way').waitFor();
  const from = await page.evaluate(() => { const b = document.getElementById('bubble'); return b.getBoundingClientRect().left + parseFloat(getComputedStyle(b).borderLeftWidth) + parseFloat(getComputedStyle(b, '::before').left); });
  assert.ok(Math.abs(from - home.tail) <= 1 && Math.abs(home.tail - home.mouth) <= 3, `setting off, the tail is where Llum starts (${Math.round(from)}px, Llum at home ${Math.round(home.mouth)}px)`);
  await page.waitForFunction(() => !Kit.update.isBusy(), null, { timeout: 15000 });
  const to = await tailVsLlum(page);
  assert.ok(to.tail - from > 40, 'the tail moved along with her');
  assert.ok(Math.abs(to.tail - to.mouth) <= 3, `arrived: tail ${Math.round(to.tail)}px, Llum ${Math.round(to.mouth)}px`);
});

await browser.close();
await server.close();
console.log(`test-browser: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
