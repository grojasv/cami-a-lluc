// Tests for the pure logic: node scripts/test.mjs. No dependencies, no browser.
// Pure files are UMD (like route.js and mascot.js), so Node can require them as they are.
// Every rule change in a pure file gets a test here.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Mascot = require(join(root, 'mascot.js'));
const Season = require(join(root, 'kit/season.js'));
const Backup = require(join(root, 'kit/backup.js'));
const News = require(join(root, 'kit/news.js'));
const I18n = require(join(root, 'kit/i18n.js'));
const Sound = require(join(root, 'kit/sound.js'));
const Share = require(join(root, 'kit/share.js'));
const { inspect, release, bump } = await import('../kit/tools/release.mjs');
// The skeleton's own tools (the audit, the kit update, docs/KIT.md) are not in an app made by new-app.mjs: their tests run here only.
const SKELETON = existsSync(join(root, 'scripts/kit-update.mjs')) && existsSync(join(root, 'scripts/audit.mjs')) && existsSync(join(root, 'docs/KIT.md'));
const { compare: kitCompare, plan: kitPlan } = SKELETON ? await import('./kit-update.mjs') : {};
const SKELETON_TESTS = /^(audit|kit update|sound: the jingle table)/;

let failed = 0, count = 0;
function test(name, fn) {
  if (!SKELETON && SKELETON_TESTS.test(name)) return;
  count++;
  try { fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n').join('\n  ')}`); }
}

// ---------- the mascot ----------
test('mascot: every pose draws, with the parts the app animates, and no text or external assets', () => {
  for (const pose of Mascot.POSES) {
    const svg = Mascot.svg(pose);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    for (const part of ['mascot-body', 'mascot-eyes', 'mascot-mouth', 'mascot-crown', 'mascot-puffs', 'mascot-glow']) assert.ok(svg.includes(part), `${pose}: no ${part}`);
    assert.ok(!/<text|<image|href="http|<script|<style/.test(svg), `${pose}: text, a script, a style or an external asset`);
  }
  assert.ok(Mascot.svg('idle').includes('mascot-pupils'), 'idle has pupils that can follow a tap');
  assert.ok(!Mascot.head('cheer').includes('mascot-arm') && !Mascot.head('cheer').includes('mascot-boot'), 'the head has no arms and no boots');
  assert.equal(Mascot.NAME, 'Llum');
  assert.equal(Mascot.GEAR, undefined, 'no gear: the stamps are the only rewards');
  for (const pose of Mascot.POSES) assert.equal((Mascot.svg(pose).match(/class="mascot-boot"/g) || []).length, 2, `${pose}: two little boots`);
});
test('mascot: an unknown pose falls back to idle, and two moons on one page do not share a clip path or a glow', () => {
  assert.ok(Mascot.svg('nope').includes('pose-idle'));
  const id = (s) => s.match(/clipPath id="([^"]+)"/)[1];
  assert.notEqual(id(Mascot.svg()), id(Mascot.svg()));
  const gid = (s) => s.match(/radialGradient id="([^"]+)"/)[1];
  assert.notEqual(gid(Mascot.head()), gid(Mascot.head()));
});

// ---------- the kit (pure parts) ----------
const day = (s) => new Date(`${s}T12:00`);
test('season: the date picks the costume, the first match wins', () => {
  const at = (d, o) => Season.pick(day(d), o);
  assert.equal(at('2026-12-01'), 'christmas');
  assert.equal(at('2026-12-31'), 'christmas');
  assert.equal(at('2027-01-06'), 'christmas', 'until Epiphany');
  assert.equal(at('2027-01-07'), null);
  assert.equal(at('2027-01-01'), 'newyear', 'New Year beats Christmas');
  assert.equal(at('2026-04-23'), 'santjordi');
  assert.equal(at('2026-04-24'), null);
  assert.equal(at('2026-10-23'), null);
  assert.equal(at('2026-10-24'), 'halloween');
  assert.equal(at('2026-10-31'), 'halloween');
  assert.equal(at('2026-11-01'), null);
  assert.equal(at('2026-07-01'), 'summer');
  assert.equal(at('2026-08-31'), 'summer');
  assert.equal(at('2026-09-01'), null);
  assert.equal(at('2026-12-05', { birthday: '12-05' }), 'birthday', 'the birthday beats Christmas');
  assert.equal(at('2026-07-10', { birthday: '2025-07-10' }), 'birthday', 'a full date counts by month and day');
  assert.equal(at('2026-07-10', { skip: ['summer'] }), null);
  assert.equal(at('2026-12-05', { birthday: '12-05', skip: ['birthday'] }), 'christmas');
});
test('season: every accessory draws as plain SVG, no text, no scripts, no external assets', () => {
  for (const name of ['santa', 'party', 'partyGold', 'witch', 'rose', 'shades', 'gift', 'balloon', 'balloonGold', 'pumpkin', 'lolly', 'roseStem']) {
    const a = Season.art(name, '#123456', 4);
    assert.ok(a.length > 50, `${name} draws`);
    assert.ok(!/<text|<image|href=|<script|<style|NaN|undefined/.test(a), `${name}: clean`);
  }
});
test('season: place() puts each accessory on its anchor, per pose and per season, and modes decide head or hand', () => {
  const c = { into: '.body', head: { x: 100, y: 30, w: 50, into: '.cork' }, eyes: { x: 100, y: 118, w: 80 }, hand: { x: 170, y: 180, w: 40 },
    poses: { cheer: { head: { y: 20, tilt: -8 } } }, seasons: { halloween: { mode: 'beside' } } };
  const hat = Season.place('christmas', c, 'idle');
  assert.equal(hat.parts.length, 1);
  assert.equal(hat.parts[0].into, '.cork', 'the head anchor names its own group');
  assert.match(hat.parts[0].svg, /translate\(100 30\) rotate\(0\) scale\(0\.5\)/);
  assert.match(Season.place('christmas', c, 'cheer').parts[0].svg, /translate\(100 20\) rotate\(-8\)/, 'the pose moves it');
  const glasses = Season.place('summer', c, 'idle');
  assert.equal(glasses.parts[0].into, '.body', 'sunglasses on the eyes, in the costume\'s group');
  assert.match(glasses.parts[0].svg, /translate\(100 118\)/);
  assert.match(Season.place('halloween', c, 'idle').parts[0].svg, /translate\(170 180\)/, 'beside: a pumpkin in the hand, nothing on the head');
  assert.match(Season.place('summer', { head: c.head, hand: c.hand }, 'idle').parts[0].svg, /translate\(170 180\)/, 'no eyes anchor: an ice lolly in the hand');
  const rep = Season.place('birthday', { head: c.head, mode: 'replace', hide: '.hat' }, 'idle');
  assert.deepEqual(rep.hide, ['.hat'], 'replace hides the mascot\'s own hat');
  const twins = Season.place('christmas', [{ into: '.kid-a', head: { x: 100, y: 40, w: 60 } }, { into: '.kid-b', head: { x: 180, y: 40, w: 60 } }], 'idle');
  assert.deepEqual(twins.parts.map((p) => p.into), ['.kid-a', '.kid-b'], 'one hat per head');
  assert.equal(Season.place('nope', c, 'idle').parts.length, 0);
  assert.match(Season.place('christmas', c, 'idle').parts[0].svg, /stroke-width="7"/, 'the outline matches the mascot: 3.5 units at half scale');
});
test('season: the room a costume needs can be set in app.json, per season and per pose', () => {
  const c = { head: { x: 100, y: 30, w: 50 }, hand: { x: 170, y: 180, w: 40 }, room: { christmas: 0.2 },
    poses: { cheer: { room: { christmas: 0.3 } } }, seasons: { halloween: { room: 0.25 } } };
  assert.equal(Season.place('christmas', c, 'idle').room, 0.2, 'per season');
  assert.equal(Season.place('christmas', c, 'cheer').room, 0.3, 'per pose and season');
  assert.equal(Season.place('halloween', c, 'idle').room, 0.25, 'in seasons');
  assert.equal(Season.place('birthday', c, 'idle').room, null, 'a season left out is measured on the page');
  assert.equal(Season.place('birthday', { ...c, room: 0.1 }, 'idle').room, 0.1, 'a plain number for every season');
  assert.equal(Season.place('nope', c, 'idle').room, null);
});
// A localStorage stand-in for the backup tests.
function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), dump: () => Object.fromEntries(m) };
}
test('backup: pack takes every key under the prefix, JSON as values and plain strings as they are, and nothing else', () => {
  const st = fakeStorage({ 'app.found': '["sea"]', 'app.lang': 'es', 'app.mute': 'true', 'app.backupAt': '"2026-01-01"', 'other.x': '1', 'appx.y': '2' });
  const f = Backup.pack(st, { id: 'app', prefix: 'app', kit: '1.0.0', version: '0.2.0', date: '2026-12-05T10:00:00.000Z' });
  assert.deepEqual(f, { rvlabs: 'backup', app: 'app', kit: '1.0.0', version: '0.2.0', date: '2026-12-05T10:00:00.000Z', prefix: 'app', data: { found: ['sea'], mute: true }, raw: { lang: 'es' } });
  assert.deepEqual(Object.keys(Backup.pack(st, { id: 'app', prefix: 'app', keys: ['found'] }).data), ['found'], 'app.json backup.keys narrows it');
});
test('backup: check refuses another app, a broken shape and odd keys; accepts an older { app, data } file', () => {
  assert.equal(Backup.check({ app: 'other', data: {} }, { id: 'app' }).error, 'app');
  assert.equal(Backup.check(null, { id: 'app' }).error, 'shape');
  assert.equal(Backup.check({ app: 'app', data: [] }, { id: 'app' }).error, 'shape');
  assert.equal(Backup.check({ app: 'app', data: { 'a b': 1 } }, { id: 'app' }).error, 'shape');
  assert.equal(Backup.check({ app: 'app', data: {}, raw: { x: 1 } }, { id: 'app' }).error, 'shape');
  assert.deepEqual(Backup.check({ app: 'app', version: '0.8.0', at: 'x', data: { log: [], tubs: [] } }, { id: 'app' }), { ok: true, app: 'app', count: 2 });
});
test('backup: restore replaces exactly the app\'s keys, round trip is exact, other apps untouched', () => {
  const st = fakeStorage({ 'app.found': '["sea"]', 'app.lang': 'es', 'app.old': '1', 'app.backupAt': '"x"', 'other.keep': 'yes' });
  const file = JSON.parse(JSON.stringify(Backup.pack(st, { id: 'app', prefix: 'app' })));
  const p0 = Backup.plan(st, file, { prefix: 'app' });
  assert.deepEqual([p0.current, p0.incoming], [3, 3]);
  st.setItem('app.found', '["sun"]'); st.setItem('app.extra', '5'); st.removeItem('app.lang');
  const p = Backup.restore(st, file, { prefix: 'app' });
  assert.deepEqual(p.remove, ['app.extra']);
  assert.deepEqual(st.dump(), { 'app.found': '["sea"]', 'app.old': '1', 'app.backupAt': '"x"', 'other.keep': 'yes', 'app.lang': 'es' });
});
test('backup: a file with extra (data from outside localStorage) passes the check, and extra never reaches localStorage', () => {
  const file = { rvlabs: 'backup', app: 'app', data: { found: ['sea'] }, extra: { db: [{ id: 1 }] } };
  assert.deepEqual(Backup.check(file, { id: 'app' }), { ok: true, app: 'app', count: 1 });
  const st = fakeStorage({});
  Backup.restore(st, file, { prefix: 'app' });
  assert.deepEqual(st.dump(), { 'app.found': '["sea"]' });
});
test('core: Kit.base never throws, on about:blank or a data: page; Kit.url keeps a path as it is then', () => {
  const src = readFileSync(join(root, 'kit/core.js'), 'utf8');
  for (const href of ['about:blank', 'data:text/html,<p>icons</p>']) {
    const box = { URL, location: { href }, document: { currentScript: null, baseURI: href, documentElement: { lang: 'es' } } };
    box.self = box;
    vm.runInNewContext(src, box);
    assert.equal(box.Kit.base, '', href);
    assert.equal(box.Kit.url('app.json'), 'app.json');
  }
  const box = { URL, location: { href: 'https://x.github.io/app/games/quiz/' }, document: { currentScript: { src: 'https://x.github.io/app/kit/core.js' } } };
  box.self = box;
  vm.runInNewContext(src, box);
  assert.equal(box.Kit.base, 'https://x.github.io/app/', 'from core.js\'s own address, at any depth');
  assert.equal(box.Kit.url('data/lines.json'), 'https://x.github.io/app/data/lines.json');
});
test('news: entries are kit-news-item (not .card unless asked), with an optional subtitle', () => {
  const box = { Kit: { esc: (x) => String(x), t: (o) => (typeof o === 'string' ? o : o.en), locale: () => 'en-GB', store: () => ({ get: () => 1, set() {} }) } };
  box.self = box;
  vm.runInNewContext(readFileSync(join(root, 'kit/news.js'), 'utf8'), box);
  const items = [{ id: 1, version: '1.0.0', date: '2026-12-05', emoji: '✨', text: { en: 'Hi' } }];
  assert.match(box.Kit.news.create({ items }).list(), /<li class="kit-news-item">/);
  assert.match(box.Kit.news.create({ items, itemClass: 'card' }).list(), /<li class="kit-news-item card">/);
});
// Runs the audit on a copy of the skeleton's own files, changed by edit(tmp), and returns its JSON and exit code.
function audit(edit) {
  const tmp = mkdtempSync(join(tmpdir(), 'rvlabs-audit-'));
  try {
    for (const f of ['index.html', 'app.js', 'app.json', 'style.css', 'sw.js', 'CHANGELOG.md', 'README.md']) cpSync(join(root, f), join(tmp, f));
    mkdirSync(join(tmp, 'scripts'));
    edit(tmp);
    let out, code = 0;
    try { out = execFileSync(process.execPath, [join(root, 'scripts/audit.mjs'), tmp, '--json'], { encoding: 'utf8' }); } catch (e) { out = e.stdout; code = e.status; }
    const r = JSON.parse(out);
    return { ...r, code, byId: Object.fromEntries(r.checks.map((c) => [c.id, c])) };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
const appJsonIn = (tmp, change) => { const f = join(tmp, 'app.json'); writeFileSync(f, JSON.stringify(change(JSON.parse(readFileSync(f, 'utf8'))))); };
test('audit: a phone test is a browser test; a title without the mascot passes when app.json says so; the smallest screen is in the browser tests', () => {
  const r = audit((tmp) => {
    writeFileSync(join(tmp, 'scripts/test-phone.mjs'), "import { chromium } from 'playwright-core';\nfor (const [w, h] of [[360, 640], [390, 844]]) {}\nawait test('x', { width: 640, height: 360 });\n");
    appJsonIn(tmp, (j) => ({ ...j, title: 'Skeleton' }));
    writeFileSync(join(tmp, 'index.html'), readFileSync(join(tmp, 'index.html'), 'utf8').replace(/<title>[^<]*<\/title>/, '<title>Skeleton</title>'));
  });
  assert.equal(r.byId['pure-tests'].status, 'FAIL', 'test-phone.mjs drives Chrome: it is no pure test');
  assert.equal(r.byId.title.status, 'PASS', r.byId.title.reason);
  assert.equal(r.byId['smallest-screen'].status, 'PASS', r.byId['smallest-screen'].reason);
  assert.equal(r.byId['short-screens'], undefined, 'no check asks for a max-height media query any more');
  const old = audit((tmp) => writeFileSync(join(tmp, 'scripts/test-browser.mjs'), "import { chromium } from 'playwright-core';\nconst S = [[320, 568], [390, 844], [568, 320]];\n"));
  assert.equal(old.byId['smallest-screen'].status, 'FAIL', 'the old sizes miss the floor');
  assert.match(old.byId['smallest-screen'].reason, /360×640 \(portrait\) or 640×360 \(landscape\)/);
});
test('audit: app.json accept marks a known difference as ACCEPTED, counted apart; a stale entry is a warning', () => {
  const r = audit((tmp) => {
    writeFileSync(join(tmp, 'scripts/test-browser.mjs'), "import { chromium } from 'playwright-core';\n// intro, reducedMotion\nconst S = [[360, 640], [640, 360]];\n");
    writeFileSync(join(tmp, 'app.js'), readFileSync(join(tmp, 'app.js'), 'utf8').replace(/const STORE = '[^']+'/, "const STORE = 'skel'"));
    appJsonIn(tmp, (j) => ({ ...j, accept: { 'storage-prefix': 'data stays under skel.; renaming needs a migration', 'html-lang': 'passes anyway', 'no-such-check': 'typo' } }));
  });
  const sp = r.byId['storage-prefix'];
  assert.equal(sp.status, 'ACCEPTED');
  assert.equal(sp.accepted, 'data stays under skel.; renaming needs a migration');
  assert.match(sp.reason, /^data stays under skel\.; renaming needs a migration \(found: keys under/, 'the reason, then what the check found');
  assert.equal(r.accepted, 1);
  assert.ok(!r.checks.some((c) => c.status === 'FAIL' && c.id === 'storage-prefix'));
  assert.equal(r.byId['html-lang'].status, 'PASS');
  assert.deepEqual(r.warnings.map((w) => w.match(/"([^"]+)"/)[1]).sort(), ['html-lang', 'no-such-check'], 'a passing check and an unknown id are warnings');
  assert.equal(r.warnings.length, 2);
  const only = audit((tmp) => appJsonIn(tmp, (j) => ({ ...j, accept: { x: 'y' } })));
  assert.equal(only.byId['app-json'].status, 'PASS', 'app.json takes the accept field');
  const bad = audit((tmp) => appJsonIn(tmp, (j) => ({ ...j, accept: { 'storage-prefix': '' } })));
  assert.equal(bad.byId['app-json'].status, 'FAIL', 'an empty reason is not valid');
});
test('audit: the exit code ignores accepted checks', () => {
  // The skeleton's own files fail only checks this copy cannot pass (kit, docs, CI): accept them all and the audit exits 0.
  const first = audit(() => {});
  const failing = first.checks.filter((c) => c.status === 'FAIL').map((c) => c.id);
  assert.ok(failing.length > 0);
  const r = audit((tmp) => appJsonIn(tmp, (j) => ({ ...j, accept: Object.fromEntries(failing.map((id) => [id, 'not in this copy'])) })));
  assert.deepEqual([r.fail, r.accepted, r.code], [0, failing.length, 0]);
});
test('news: a first visit counts everything as seen, a returning player gets the newest; the changelog Markdown', () => {
  const items = [{ id: 3 }, { id: 2 }, { id: 1 }];
  assert.equal(News.firstSeen(items, null, false), 3);
  assert.equal(News.firstSeen(items, null, true), 2);
  assert.equal(News.firstSeen(items, 1, true), 1, 'a saved value stays');
  assert.equal(News.md('## [1.0.0] - x\n- **Bold** and `code` [link](https://a.b)\n\ntext <b>'), '<h3>[1.0.0] - x</h3><ul><li><b>Bold</b> and <code>code</code> link</li></ul><p>text &lt;b&gt;</p>');
});
test('i18n (kit 1.5): the saved choice, else the first of CA, ES or EN in the phone’s list, else English', () => {
  const ALL = ['es', 'ca', 'en'];
  assert.equal(I18n.pick('ca', ['en-GB'], ALL), 'ca', 'the saved choice wins');
  assert.equal(I18n.pick(null, ['fr-FR', 'en-US'], ALL), 'en', 'any of the phone\'s languages');
  assert.equal(I18n.pick(null, ['fr-FR', 'ca-ES'], ALL), 'ca');
  assert.equal(I18n.pick(null, ['es-MX'], ALL), 'es');
  assert.equal(I18n.pick('de', ['fr'], ALL), 'en', 'neither saved nor on the phone: English, not the old Catalan default');
  assert.equal(I18n.pick(null, [], ALL), 'en');
});

// ---------- kit 1.3: the sound identity (kit/sound.js) ----------
test('sound: notes are named with their octave; A4 is 440 Hz', () => {
  assert.equal(Sound.note('A4'), 440);
  assert.equal(Sound.note('A5'), 880);
  assert.equal(Math.round(Sound.note('C4')), 262);
  assert.equal(Sound.note('C#4'), Sound.note('Db4'));
  assert.equal(Sound.note('H2'), null);
  assert.equal(Sound.note('C'), null, 'the octave is needed');
});
test('sound: a jingle is a few readable notes: beats, rests and chords on a tempo', () => {
  const p = Sound.parse({ notes: 'C5:0.5 E5 r:1/2 G5+C6:2', tempo: 120 });
  assert.deepEqual(p.problems, []);
  assert.deepEqual(p.events.map((e) => [e.at, e.d, e.f.length]), [[0, 0.25, 1], [0.25, 0.5, 1], [1, 1, 2]], 'a beat is half a second at 120; the rest takes time and makes no sound');
  assert.equal(p.length, 2);
  assert.deepEqual(Sound.parse({ notes: ['C5', 'E5:2'], tempo: 60 }).events.map((e) => e.d), [1, 2], 'a list works as well as a string');
  assert.equal(Sound.parse({ notes: 'C5' }).events[0].d, 0.3333, 'the default tempo is 180');
  assert.match(Sound.parse({ notes: 'C5 Q9' }).problems.join(), /Q9: not a note/);
  assert.match(Sound.parse({ notes: 'C5:0' }).problems.join(), /beats/);
  assert.match(Sound.parse({ notes: 'C5', tempo: 900 }).problems.join(), /tempo/);
});
test('sound: app.json "sound" is checked: jingle length, timbre, transpose, unknown fields', () => {
  assert.deepEqual(Sound.check(undefined), []);
  assert.deepEqual(Sound.check(JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).sound), [], 'Llum\'s own');
  assert.match(Sound.check({ jingle: { notes: 'C5:16 C5:16', tempo: 60 } }).join(), /lasts 32\.00 s/);
  assert.match(Sound.check({ jingle: { notes: 'C5:0.25', tempo: 200 } }).join(), /lasts 0\.07 s/);
  assert.match(Sound.check({ timbre: 'kazoo' }).join(), /not one of soft, glass/);
  assert.deepEqual(Sound.check({ timbre: { base: 'bell', release: 1.2 } }), []);
  assert.match(Sound.check({ timbre: { base: 'bell', wave: 'noise' } }).join(), /wave/);
  assert.match(Sound.check({ transpose: 1.5 }).join(), /transpose/);
  assert.match(Sound.check({ jingel: {} }).join(), /unknown field jingel/);
});
test('sound: every name in the palette plays something; win ends on the jingle; transpose moves the palette', () => {
  const pip = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).sound;
  for (const name of Sound.NAMES) assert.ok(Sound.plan(name, pip).events.length > 0, name);
  assert.equal(Sound.plan('tap', pip).events.length, 0, 'no sound for an ordinary tap');
  const win = Sound.plan('win', pip), jingle = Sound.plan('jingle', pip);
  assert.ok(win.length > jingle.length);
  assert.deepEqual(win.events.slice(-jingle.events.length).map((e) => e.f), jingle.events.map((e) => e.f), 'the fanfare ends on the mascot\'s jingle');
  const up = Sound.plan('success', { transpose: 12 }), base = Sound.plan('success', {});
  assert.equal(Math.round(up.events[0].f[0]), Math.round(base.events[0].f[0] * 2), 'twelve semitones up is an octave');
  assert.ok(Sound.plan('jingle', { jingle: { notes: 'nonsense' } }).events.length > 0, 'a broken jingle falls back to the default one');
});
test('sound: vibration patterns are short and follow the sound', () => {
  assert.deepEqual(Sound.pattern('pop'), [12]);
  for (const name of Sound.NAMES) {
    const p = Sound.pattern(name, { jingle: { notes: 'C5:0.5 E5:0.5 G5:0.5 C6:1.5', tempo: 180 } });
    assert.ok(p.length % 2 === 1 && p.every((x) => Number.isInteger(x) && x > 0), `${name}: pulse, gap, pulse… (${p})`);
    assert.ok(p.reduce((a, b) => a + b, 0) <= 2300, `${name}: about two seconds at most`);
  }
  assert.equal(Sound.pattern('jingle', { jingle: { notes: 'C5 E5 G5', tempo: 120 } }).filter((_, i) => i % 2 === 0).length, 3, 'a pulse per note');
});
test('sound: the jingle table in docs/KIT.md: Llum\'s and seven suggestions, valid and distinct', () => {
  const doc = readFileSync(join(root, 'docs/KIT.md'), 'utf8');
  const block = doc.match(/<!-- jingles -->\s*```json\n([\s\S]*?)```/);
  assert.ok(block, 'docs/KIT.md has the jingles block');
  const all = JSON.parse(block[1]);
  assert.deepEqual(Object.keys(all).sort(), ['bitacora', 'economics-game', 'gym-coach', 'heladero-loco', 'laboratorio-mellis', 'padel-score', 'cami-a-lluc', 'school-menu']);
  assert.deepEqual(all['cami-a-lluc'], JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).sound, 'Llum\'s row is her app.json sound');
  for (const [app, s] of Object.entries(all)) {
    assert.deepEqual(Sound.check(s), [], app);
    const len = Sound.parse(s.jingle).length;
    assert.ok(len >= 1 && len <= 2, `${app}: ${len} s, 1 to 2 is the brief`);
  }
  assert.equal(new Set(Object.values(all).map((s) => s.jingle.notes)).size, 8, 'eight different motifs');
  assert.ok(!Object.values(all).some((s) => s.jingle.notes === Sound.DEFAULT_JINGLE.notes), 'none is the placeholder');
});

// ---------- kit 1.3: share cards (kit/share.js), the pure part ----------
const fakeMeasure = (s, size = 10) => Array.from(String(s)).length * size * 0.55;
test('share: wrap never cuts text: words move to the next line, a word longer than a line is split', () => {
  const m = (s) => fakeMeasure(s, 10);
  const lines = Share.wrap(m, 'the quick brown fox jumps over the lazy dog', 60);
  assert.ok(lines.length > 1);
  assert.ok(lines.every((l) => m(l) <= 60), lines.join('|'));
  assert.equal(lines.join(' '), 'the quick brown fox jumps over the lazy dog', 'nothing lost');
  const long = Share.wrap(m, 'Supercalifragilisticexpialidocious', 40);
  assert.equal(long.join(''), 'Supercalifragilisticexpialidocious');
  assert.ok(long.every((l) => m(l) <= 40));
  assert.deepEqual(Share.wrap(m, 'a\nb', 100), ['a', 'b'], 'a line break stays');
});
test('share: the layout fits everything in every size, long text shrinks the mascot first and then the type', () => {
  const measure = (s, size, w) => fakeMeasure(s, size) * (w >= 800 ? 1.08 : 1);
  const short = { title: 'My lab with Llum', value: '7/10', label: 'discoveries', lines: ['💧 Steam', '🌋 Lava'], mascot: true, name: 'Camí a Lluc', url: 'grojasv.github.io/cami-a-lluc' };
  const long = { ...short, title: 'A very long headline that goes on and on about the wonderful afternoon in the lab with Llum and friends', value: '123456789012345678', lines: Array(4).fill('A rather long line of text that has to wrap at least once or twice on a card') };
  for (const [W, H] of Object.values(Share.SIZES)) {
    for (const spec of [short, long]) {
      const L = Share.layout(measure, spec, W, H);
      assert.ok(L.fits, `${W}×${H}`);
      for (const b of L.blocks) for (const l of b.lines) {
        assert.ok(measure(l.text, b.size, b.weight) <= L.inner + 0.5, `${W}×${H} ${b.kind}: «${l.text}» is wider than the card`);
        assert.ok(l.y + b.size / 2 <= L.band.y, `${W}×${H} ${b.kind}: «${l.text}» runs into the footer`);
      }
      assert.ok(L.mascot && L.mascot.y >= 0 && L.mascot.y + L.mascot.h <= L.band.y, 'the mascot is on the card');
      assert.equal(L.blocks.flatMap((b) => b.lines).map((l) => l.text).join(' ').replace(/\s+/g, ''), [spec.title, spec.value, spec.label, ...spec.lines].join('').replace(/\s+/g, ''), 'every word is there');
    }
    const a = Share.layout(measure, short, W, H), b = Share.layout(measure, long, W, H);
    assert.ok(b.mascot.h < a.mascot.h, `${W}×${H}: the mascot made room`);
  }
  const a = Share.layout(measure, short, 1080, 1350);
  assert.equal(a.k, 1, 'a short card keeps the full type size');
  assert.equal(a.blocks.find((x) => x.kind === 'value').lines.length, 1, 'the big value stays on one line');
  const noMascot = Share.layout(measure, { ...short, mascot: false }, 1080, 1350);
  assert.equal(noMascot.mascot, null);
  assert.equal(noMascot.band.name.text, 'Camí a Lluc');
});
test('share: card colours keep their contrast, light and dark', () => {
  const c = { light: '#eef3ff', dark: '#0b0b3d', theme: '#0000a8', og: '#0000a8', ogInk: '#fefe54' };
  for (const dark of [false, true]) {
    const p = Share.palette(c, dark);
    assert.ok(Share.contrast(p.ink, p.bg) >= 7, `ink on bg (${dark ? 'dark' : 'light'})`);
    assert.ok(Share.contrast(p.accent, p.bg) >= 3, `the big value on bg (${dark ? 'dark' : 'light'}: ${p.accent})`);
    assert.ok(Share.contrast(p.bandInk, p.band) >= 3, 'the footer');
  }
});

// ---------- kit 1.3: releases and kit updates by themselves ----------
const tmpApps = [];
// A small app of either shape, on disk: single (app.js) or hub (shared/app.js), with the heading style it uses.
function fixture({ hub = false, version = '0.3.4', sep = ' - ', id = 'star-cards', kit = null, edit } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'rvlabs-release-'));
  tmpApps.push(d);
  const core = hub ? 'shared/app.js' : 'app.js';
  if (hub) mkdirSync(join(d, 'shared'));
  writeFileSync(join(d, 'index.html'), '<!doctype html><title>x</title>');
  writeFileSync(join(d, 'app.json'), JSON.stringify({ id }));
  writeFileSync(join(d, core), `(() => {\n  const VERSION = '${version}'; // keep in sync\n  const ID = '${id}';\n})();\n`);
  writeFileSync(join(d, 'sw.js'), `const CACHE = '${id}-${version}';\nconst SHELL = ['./'];\n`);
  writeFileSync(join(d, 'CHANGELOG.md'), `# Changelog\n\nIntro.\n\n## [${version}]${sep}2026-12-01\n### Fixed\n- Something.\n\n## [0.0.1]${sep}2026-01-01\n- First.\n`);
  if (kit) {
    cpSync(join(root, 'kit'), join(d, 'kit'), { recursive: true });
    writeFileSync(join(d, 'kit/VERSION'), `${kit}\n`);
    const m = JSON.parse(readFileSync(join(d, 'kit/MANIFEST.json'), 'utf8'));
    writeFileSync(join(d, 'kit/MANIFEST.json'), JSON.stringify({ ...m, kit }));
  }
  edit?.(d, core);
  return { d, core, read: (f) => readFileSync(join(d, f), 'utf8') };
}
test('release: bump', () => {
  assert.deepEqual(['patch', 'minor', 'major'].map((k) => bump('1.44.1', k)), ['1.44.2', '1.45.0', '2.0.0']);
  assert.throws(() => bump('1.2', 'patch'));
});
test('release: a single app (app.js) and a hub (shared/app.js), each in its own heading style', () => {
  for (const [hub, sep] of [[false, ' - '], [true, ' — ']]) {
    const f = fixture({ hub, sep });
    assert.deepEqual(inspect(f.d).problems, []);
    const r = release(f.d, { kind: 'patch', notes: ['**Kit 1.3.0** (from 1.2.1).'], date: '2026-12-06' });
    assert.deepEqual([r.from, r.to], ['0.3.4', '0.3.5']);
    assert.deepEqual(r.files.sort(), [f.core, 'CHANGELOG.md', 'sw.js'].sort());
    assert.match(f.read(f.core), /const VERSION = '0\.3\.5'; \/\/ keep in sync/, 'the comment after it stays');
    assert.match(f.read('sw.js'), /const CACHE = 'star-cards-0\.3\.5';/);
    const log = f.read('CHANGELOG.md');
    assert.ok(log.startsWith(`# Changelog\n\nIntro.\n\n## [0.3.5]${sep}2026-12-06\n### Changed\n- **Kit 1.3.0** (from 1.2.1).\n- Service worker cache \`star-cards-0.3.5\`.\n\n## [0.3.4]${sep}2026-12-01`), log);
    assert.equal(inspect(f.d).version, '0.3.5', 'the app agrees with itself afterwards');
  }
});
test('release: it fails loudly, and changes nothing, when it would have to guess', () => {
  const cases = [
    ['VERSION somewhere unusual', (d, core) => { rmSync(join(d, core)); writeFileSync(join(d, 'version.js'), "const VERSION = '0.3.4';\n"); }, /unusual place/],
    ['no VERSION at all', (d, core) => writeFileSync(join(d, core), 'const V = 1;\n'), /where does this app keep its version/],
    ['two VERSION lines', (d, core) => writeFileSync(join(d, core), "const VERSION = '0.3.4';\nconst VERSION = '0.3.4';\n"), /2 VERSION lines/],
    ['a second VERSION elsewhere', (d) => { mkdirSync(join(d, 'games')); writeFileSync(join(d, 'games/quiz.js'), "const VERSION = '9.9.9';\n"); }, /another VERSION in games\/quiz\.js/],
    ['a cache that disagrees', (d) => writeFileSync(join(d, 'sw.js'), "const CACHE = 'star-cards-v7';\n"), /sw\.js CACHE is 'star-cards-v7'/],
    ['a changelog that disagrees', (d) => writeFileSync(join(d, 'CHANGELOG.md'), '## [0.3.3] - 2026-12-01\n'), /newest section is 0\.3\.3/],
    ['an Unreleased section', (d) => writeFileSync(join(d, 'CHANGELOG.md'), '## [Unreleased]\n- x\n\n## [0.3.4] - 2026-12-01\n'), /Unreleased/],
    ['no app.json', (d) => rmSync(join(d, 'app.json')), /no app\.json/],
  ];
  for (const [what, edit, re] of cases) {
    const f = fixture({ edit });
    const before = ['sw.js', 'CHANGELOG.md'].map((x) => f.read(x));
    assert.throws(() => release(f.d, { kind: 'patch', notes: ['x'] }), re, what);
    assert.deepEqual(['sw.js', 'CHANGELOG.md'].map((x) => f.read(x)), before, `${what}: nothing written`);
  }
  const f = fixture();
  assert.throws(() => release(f.d, { to: '0.3.4', notes: ['x'] }), /not newer/);
  assert.throws(() => release(f.d, { kind: 'patch', notes: [] }), /say what changed/);
  release(f.d, { kind: 'minor', notes: ['x'], dry: true });
  assert.match(f.read('sw.js'), /0\.3\.4/, 'a dry run writes nothing');
});
test('kit update: same major updates, a new major never, an older or equal kit nothing', () => {
  assert.equal(kitCompare('1.2.1', '1.3.0'), 'update');
  assert.equal(kitCompare('1.2.1', '1.2.2'), 'update');
  assert.equal(kitCompare('1.3.0', '1.3.0'), 'none');
  assert.equal(kitCompare('1.3.1', '1.3.0'), 'ahead');
  assert.equal(kitCompare('1.9.9', '2.0.0'), 'major');
  assert.equal(kitCompare(null, '1.3.0'), 'nokit');
  assert.equal(kitCompare('1.10.0', '1.9.0'), 'ahead', 'numbers, not text');
  const v = readFileSync(join(root, 'kit/VERSION'), 'utf8').trim();
  assert.deepEqual(kitPlan(root), { action: 'self', from: v, to: v }, 'the skeleton has nothing to update from');
});
test('kit update: an app with an older kit gets the new one and a patch release; a new major changes nothing', () => {
  const kitNow = readFileSync(join(root, 'kit/VERSION'), 'utf8').trim();
  const run = (d, ...a) => execFileSync(process.execPath, [join(root, 'scripts/kit-update.mjs'), d, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const kv = (s) => Object.fromEntries(s.trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)));
  for (const hub of [false, true]) {
    const f = fixture({ hub, sep: hub ? ' — ' : ' - ', kit: '1.2.0' });
    assert.deepEqual(kv(run(f.d, '--plan')), { action: 'update', from: '1.2.0', to: kitNow });
    const out = kv(run(f.d));
    assert.equal(out.version, '0.3.5');
    assert.deepEqual(out.files.split(' ').sort(), [f.core, 'CHANGELOG.md', 'sw.js'].sort());
    assert.equal(f.read('kit/VERSION').trim(), kitNow, 'the kit is synced');
    execFileSync(process.execPath, [join(f.d, 'kit/tools/check.mjs')], { stdio: 'ignore' }); // and verifies
    assert.match(f.read('CHANGELOG.md'), new RegExp(`## \\[0\\.3\\.5\\]${hub ? ' — ' : ' - '}\\d{4}-\\d{2}-\\d{2}\\n### Changed\\n- \\*\\*Kit ${kitNow.replace(/\./g, '\\.')}\\*\\* \\(from 1\\.2\\.0\\)`));
    assert.deepEqual(kv(run(f.d, '--plan')).action, 'none', 'and the next run finds nothing to do');
  }
  const major = fixture({ kit: '0.9.0' });
  const before = major.read('sw.js');
  assert.equal(kv(run(major.d)).action, 'major');
  assert.equal(major.read('kit/VERSION').trim(), '0.9.0', 'a new major version is never applied by itself');
  assert.equal(major.read('sw.js'), before);
});
for (const d of tmpApps) rmSync(d, { recursive: true, force: true });

// ---------- the route (route.js) ----------
const Route = require(join(root, 'route.js'));
const route = JSON.parse(readFileSync(join(root, 'data/route.json'), 'utf8'));
const W = (...pairs) => pairs.map(([d, km], i) => ({ id: i + 1, d, km }));
const ids = (stops) => stops.map((s) => s.id);
test('route: longest is the largest single walk, 0 with none, in any order', () => {
  assert.equal(Route.longest([]), 0);
  assert.equal(Route.longest(undefined), 0);
  assert.equal(Route.longest(W(['2026-12-10', 5], ['2026-12-01', 9.5], ['2026-12-05', 3])), 9.5);
  assert.equal(Route.longest(W(['2026-12-05', 4], ['2026-12-05', 4])), 4, 'two walks on one day are two walks, never added up');
});
test('route: reached and next follow the longest walk; Palma before any walk', () => {
  assert.equal(Route.reached(route, []).id, 'palma');
  assert.equal(Route.next(route, []).id, 'pontdinca');
  assert.equal(Route.reached(route, W(['2026-12-05', 3.9])).id, 'palma');
  assert.equal(Route.reached(route, W(['2026-12-05', 4])).id, 'pontdinca', 'exactly the km of a town reaches it');
  assert.equal(Route.reached(route, W(['2026-12-05', 12.9])).id, 'figueral', '12.9 km is still Es Figueral');
  assert.equal(Route.next(route, W(['2026-12-05', 12.9])).id, 'santamaria');
  assert.equal(Route.reached(route, W(['2026-12-05', 13])).id, 'santamaria');
  assert.equal(Route.reached(route, W(['2026-12-05', 2], ['2026-11-01', 20], ['2026-12-01', 6])).id, 'binissalem', 'unsorted walks');
});
test('route: training stops at Caimari, even with 40 km or more than 45 km', () => {
  for (const km of [35, 40, 43, 45, 50]) {
    assert.equal(Route.reached(route, W(['2027-07-01', km])).id, 'caimari', `${km} km`);
    assert.equal(Route.next(route, W(['2027-07-01', km])), null);
  }
});
test('route: fresh gives the stops newly reached, several at once', () => {
  assert.deepEqual(ids(Route.fresh(route, [], W(['2026-12-05', 14]))), ['pontdinca', 'figueral', 'santamaria'], 'a first walk of 14 km');
  const before = W(['2026-12-05', 14]);
  const after = [...before, { id: 2, d: '2026-12-06', km: 3 }];
  assert.deepEqual(Route.fresh(route, before, after), [], 'a 3 km walk adds no stop');
  assert.deepEqual(ids(Route.fresh(route, before, [...before, { id: 2, d: '2026-12-12', km: 17 }])), ['consell']);
  assert.deepEqual(ids(Route.fresh(route, 30, 50)), ['selva', 'caimari'], 'numbers work too, and never a march stop');
  assert.deepEqual(Route.fresh(route, 20, 10), [], 'going back (a deleted walk) gives nothing');
});
test('route: no gear: the stamps are the only rewards', () => {
  assert.equal(Route.gear, undefined);
  assert.ok(route.stops.every((s) => !('gear' in s)), 'no stop carries gear');
});
test('route: stamps keep the first day each stop was reached, and keep old days', () => {
  const walks = W(['2026-12-12', 9], ['2026-12-05', 5], ['2026-12-20', 13]);
  assert.deepEqual(Route.stamps(route, walks), { pontdinca: '2026-12-05', figueral: '2026-12-12', santamaria: '2026-12-20' });
  assert.deepEqual(Route.stamps(route, W(['2026-12-05', 5]), { figueral: '2026-12-12' }), { figueral: '2026-12-12', pontdinca: '2026-12-05' }, 'a deleted walk keeps its stamp');
  assert.deepEqual(Route.stamps(route, []), {});
});
test('route: progress gives the stop, the next, the km to it and the drawing position', () => {
  assert.deepEqual(Route.progress(route, []), { longest: 0, stop: route.stops[0], next: route.stops[1], toNext: 4, fraction: 0 });
  const p = Route.progress(route, W(['2026-12-05', 12.9]));
  assert.equal(p.stop.id, 'figueral');
  assert.equal(p.toNext, 0.1);
  assert.equal(p.fraction, 12.9 / 45);
  const far = Route.progress(route, W(['2027-07-01', 50]));
  assert.equal(far.next, null);
  assert.equal(far.toNext, 0);
  assert.equal(far.fraction, 35 / 45, 'training never draws Llum past Caimari');
});
test('route: weekStart is the Monday, across months and the year boundary', () => {
  assert.equal(Route.weekStart('2026-12-07'), '2026-12-07', 'a Monday');
  assert.equal(Route.weekStart('2026-12-13'), '2026-12-07', 'a Sunday belongs to the week before it');
  assert.equal(Route.weekStart('2026-12-31'), '2026-12-28');
  assert.equal(Route.weekStart('2027-01-03'), '2026-12-28', 'the week across the new year');
  assert.equal(Route.weekStart('2027-03-01'), '2027-03-01');
  assert.equal(Route.weekStart('2028-03-01'), '2028-02-28', 'a leap year');
  assert.equal(Route.weekStart(new Date(2027, 0, 2, 23, 59)), '2026-12-28', 'a local Date late at night');
  assert.equal(Route.weekStart(new Date(2027, 0, 4, 0, 1)), '2027-01-04', 'a local Date just after midnight');
});
test('route: weeks and day gaps ignore summer time (Europe/Madrid)', () => {
  const tz = process.env.TZ;
  process.env.TZ = 'Europe/Madrid';
  try {
    assert.equal(Route.weekStart(new Date(2027, 2, 28, 0, 30)), '2027-03-22', 'Sunday the clocks go forward, just after midnight');
    assert.equal(Route.weekStart(new Date(2027, 2, 28, 23, 30)), '2027-03-22');
    assert.equal(Route.weekStart(new Date(2027, 2, 29, 0, 0)), '2027-03-29');
    assert.equal(Route.weekStart(new Date(2026, 9, 25, 23, 59)), '2026-10-19', 'the clocks go back');
    assert.equal(Route.between('2027-03-27', '2027-03-29'), 2);
    assert.equal(Route.between('2026-10-24', '2026-10-26'), 2);
    const walks = W(['2027-03-22', 5], ['2027-03-28', 6], ['2027-03-29', 1]);
    assert.equal(Route.weekKm(walks, new Date(2027, 2, 28, 12)), 11);
    assert.equal(Route.mood(walks.slice(0, 2), new Date(2027, 2, 29, 0, 10)), 'fresh', 'yesterday, across the change');
    assert.equal(Route.daysLeft(route, new Date(2027, 2, 28, 1)), 132);
  } finally {
    if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz;
  }
});
test('route: weekKm adds every walk of the week, Monday to Sunday', () => {
  const walks = W(['2026-12-06', 7], ['2026-12-07', 2.1], ['2026-12-07', 0.2], ['2026-12-13', 5], ['2026-12-14', 9]);
  assert.equal(Route.weekKm(walks, '2026-12-10'), 7.3, 'two walks on one day both count, with no float dust');
  assert.equal(Route.weekKm(walks, '2026-12-06'), 7);
  assert.equal(Route.weekKm([], '2026-12-10'), 0);
  assert.equal(Route.weekKm(W(['2026-12-30', 4], ['2027-01-02', 3]), '2027-01-03'), 7, 'a week across the new year');
});
test('route: weekGoal is set by the stop reached before Monday, and a 3 km walk changes the week but not the stop', () => {
  assert.equal(Route.weekGoal(route, [], '2026-12-10'), 8, 'Palma');
  const walks = W(['2026-12-08', 5]);
  assert.equal(Route.weekGoal(route, walks, '2026-12-10'), 8, 'Pont d\'Inca reached this week: the goal stays');
  assert.equal(Route.weekGoal(route, walks, '2026-12-14'), 10, 'from next Monday');
  const more = [...walks, { id: 2, d: '2026-12-15', km: 3 }];
  assert.equal(Route.reached(route, more).id, 'pontdinca');
  assert.equal(Route.weekKm(more, '2026-12-15'), 3);
  assert.equal(Route.weekGoal(route, W(['2027-07-03', 50]), '2027-07-12'), 35, 'Caimari');
  assert.equal(Route.weekGoal(route, W(['2026-12-20', 30]), '2026-12-14'), 8, 'a walk later than the week does not count');
});
test('route: weekGoal is halved for the weeks starting in the last 14 days before the march', () => {
  const walks = W(['2027-07-03', 35]);
  assert.equal(Route.weekGoal(route, walks, '2027-07-24'), 35, 'week of Monday 19 July: 19 days before');
  assert.equal(Route.weekGoal(route, walks, '2027-07-26'), 18, 'Monday 26 July: half of 35, rounded');
  assert.equal(Route.weekGoal(route, walks, '2027-08-07'), 18, 'the march week');
  assert.equal(Route.weekGoal(route, W(['2027-07-03', 8]), '2027-08-02'), 7, 'half of 14');
  assert.equal(Route.weekGoal(route, walks, '2027-08-09'), 35, 'after the march: the full goal');
});
test('route: week gives km, goal, won and the bar fill', () => {
  assert.deepEqual(Route.week(route, W(['2026-12-08', 4]), '2026-12-09'), { km: 4, goal: 8, won: false, fill: 0.5 });
  assert.deepEqual(Route.week(route, W(['2026-12-08', 4], ['2026-12-09', 6]), '2026-12-09'), { km: 10, goal: 8, won: true, fill: 1 });
});
test('route: streak counts won weeks back from last week, plus this one once won', () => {
  assert.equal(Route.streak(route, [], '2026-12-10'), 0);
  const won2 = W(['2026-11-30', 3.5], ['2026-12-01', 3.5], ['2026-12-02', 1], ['2026-12-07', 3], ['2026-12-08', 3]);
  // Week of 30 Nov: 8 km, goal 8 (Palma) -> won. Week of 7 Dec: 6 km, goal 8 (3.5 km does not reach Pont d'Inca) -> lost.
  assert.equal(Route.streak(route, won2, '2026-12-14'), 0, 'last week lost');
  const run = [...won2, { id: 9, d: '2026-12-09', km: 2 }]; // week of 7 Dec: 8 km -> won
  assert.equal(Route.streak(route, run, '2026-12-14'), 2, 'two weeks, this week in progress does not break it');
  assert.equal(Route.streak(route, run, '2026-12-16'), 2);
  const now = [...run, { id: 10, d: '2026-12-15', km: 8 }];
  assert.equal(Route.streak(route, now, '2026-12-16'), 3, 'this week already won counts');
  assert.equal(Route.streak(route, run, '2026-12-21'), 0, 'a whole week missed breaks it');
  assert.equal(Route.streak(route, W(['2026-12-08', 8]), '2026-12-10'), 1, 'only this week, already won');
  const goalUp = W(['2026-12-07', 8], ['2026-12-14', 8]); // first week reaches Es Figueral: the next goal is 14
  assert.equal(Route.streak(route, goalUp, '2026-12-21'), 0, 'the goal grew with the town');
  assert.equal(Route.streak(route, W(['2026-12-28', 4], ['2027-01-03', 4]), '2027-01-05'), 1, 'a week across the new year');
});
test('route: weekWord says the week in words, from the fill', () => {
  assert.equal(Route.weekWord({ km: 0, goal: 8, won: false, fill: 0 }), 'zero');
  assert.equal(Route.weekWord({ km: 1, goal: 8, won: false, fill: 0.125 }), 'started');
  assert.equal(Route.weekWord({ km: 4, goal: 8, won: false, fill: 0.5 }), 'half', 'half is half');
  assert.equal(Route.weekWord({ km: 6.8, goal: 8, won: false, fill: 0.85 }), 'almost');
  assert.equal(Route.weekWord({ km: 8, goal: 8, won: true, fill: 1 }), 'won');
  assert.equal(Route.weekWord(undefined), 'zero');
  assert.equal(Route.weekWord(Route.week(route, W(['2026-12-01', 3]), '2026-12-05')), 'started', 'straight from week()');
});
test('route: near is within 2 km of the next town, never with no walk or after Caimari', () => {
  assert.equal(Route.near(route, []), false, 'no walk yet: Pont d\'Inca is 4 km away, and nothing is near before a first walk');
  assert.equal(Route.near(route, W(['2026-12-01', 2])), true, '2 km from Pont d\'Inca');
  assert.equal(Route.near(route, W(['2026-12-01', 1.9])), false);
  assert.equal(Route.near(route, W(['2026-12-01', 11.5])), true, 'Santa Maria at 13');
  assert.equal(Route.near(route, W(['2026-12-01', 13])), false, 'reached: Consell is 4 km on');
  assert.equal(Route.near(route, W(['2026-12-01', 40])), false, 'after Caimari');
});
test('route: daysLeft counts calendar days to the march, 0 on the day and after', () => {
  assert.equal(Route.daysLeft(route, '2026-12-05'), 245);
  assert.equal(Route.daysLeft(route, '2027-08-06'), 1);
  assert.equal(Route.daysLeft(route, '2027-08-07'), 0);
  assert.equal(Route.daysLeft(route, '2027-09-01'), 0);
  assert.equal(Route.daysLeft(route, new Date(2027, 7, 6, 23, 59)), 1);
});
test('route: targetDate keeps the stop\'s Saturday until it passes, then a later Saturday, never past the march', () => {
  assert.equal(Route.targetDate(route, 'pontdinca', '2026-12-05'), '2026-12-19');
  assert.equal(Route.targetDate(route, 'pontdinca', '2026-12-19'), '2026-12-19', 'on the day itself');
  assert.equal(Route.targetDate(route, 'pontdinca', '2026-12-20'), '2027-01-09', 'Sunday 20 Dec: 14 days is Sunday 3 Jan, the Saturday after it');
  assert.equal(Route.targetDate(route, 'pontdinca', '2026-12-26'), '2027-01-09', 'a Saturday plus 14 days is a Saturday');
  assert.equal(Route.weekday(Route.targetDate(route, 'figueral', '2027-02-02')), 5);
  assert.equal(Route.targetDate(route, route.stops[8], '2027-07-11'), '2027-07-31');
  assert.equal(Route.targetDate(route, 'caimari', '2027-07-20'), '2027-08-07', 'capped at the march');
  assert.equal(Route.targetDate(route, 'caimari', '2027-07-30'), '2027-08-07');
  assert.equal(Route.targetDate(route, 'lluc', '2026-12-05'), '2027-08-07', 'march stops: the march');
  assert.equal(Route.targetDate(route, 'palma', '2026-12-05'), null);
  assert.equal(Route.targetDate(route, 'nope', '2026-12-05'), null);
});
test('route: mood from the last walk dated today or before', () => {
  assert.equal(Route.mood(W(['2026-12-05', 3]), '2026-12-05'), 'fresh');
  assert.equal(Route.mood(W(['2026-12-04', 3]), '2026-12-05'), 'fresh', 'yesterday');
  assert.equal(Route.mood(W(['2026-12-03', 3]), '2026-12-05'), 'ready');
  assert.equal(Route.mood(W(['2026-12-01', 3]), '2026-12-05'), 'ready', '4 days');
  assert.equal(Route.mood(W(['2026-11-30', 3]), '2026-12-05'), 'sleepy', '5 days');
  assert.equal(Route.mood(W(['2026-12-04', 3], ['2026-11-01', 9]), '2026-12-05'), 'fresh', 'unsorted');
  assert.equal(Route.mood(W(['2026-11-20', 3], ['2026-12-20', 9]), '2026-12-05'), 'sleepy', 'a walk dated later is ignored');
  assert.equal(Route.mood(W(['2026-12-31', 3]), '2027-01-01'), 'fresh', 'across the new year');
  assert.equal(Route.mood([], '2026-12-05'), 'ready', 'no walks and no first-open day');
  assert.equal(Route.mood([], '2026-12-11', '2026-12-05'), 'ready', '6 days since the first open');
  assert.equal(Route.mood([], '2026-12-12', '2026-12-05'), 'sleepy', 'a week since the first open');
});
test('route: phase is training, then the march from 18:00 to 14:00 the next day, then after', () => {
  assert.equal(Route.phase(route, '2027-08-07T17:59'), 'training');
  assert.equal(Route.phase(route, '2027-08-07T18:00'), 'march');
  assert.equal(Route.phase(route, '2027-08-08T13:59'), 'march');
  assert.equal(Route.phase(route, '2027-08-08T14:00'), 'after');
  assert.equal(Route.phase(route, new Date(2026, 11, 5, 12)), 'training');
  assert.equal(Route.phase(route, new Date(2027, 7, 7, 23, 0)), 'march', 'a local Date');
  assert.equal(Route.phase(route, new Date(2027, 7, 8, 14, 0)), 'after');
});
test('route: marchState walks the stops in order from Palma to Lluc', () => {
  assert.deepEqual(Route.marchState(route, {}), { last: null, next: route.stops[0], done: false, count: 0, ahead: route.stops, skipped: [] });
  assert.deepEqual(Route.marchState(route, undefined).next.id, 'palma');
  const s = Route.marchState(route, { palma: '2027-08-07T23:00', pontdinca: '2027-08-07T23:55' });
  assert.equal(s.last.id, 'pontdinca');
  assert.equal(s.next.id, 'figueral');
  assert.equal(s.count, 2);
  assert.equal(Route.marchState(route, { palma: '2027-08-07T23:00', santamaria: '2027-08-08T02:00' }).next.id, 'consell', 'a forgotten stop is skipped');
  const end = Route.marchState(route, { coll: '2027-08-08T08:00', lluc: '2027-08-08T09:30' });
  assert.equal(end.last.id, 'lluc');
  assert.equal(end.next, null);
  assert.equal(end.done, true);
});
test('route: marchState lists the stops ahead and the ones skipped on the way', () => {
  const s = Route.marchState(route, { palma: '2027-08-07T23:00', santamaria: '2027-08-08T02:00' });
  assert.deepEqual(s.skipped.map((x) => x.id), ['pontdinca', 'figueral'], 'jumped over: left unstamped');
  assert.deepEqual(s.ahead.map((x) => x.id), ['consell', 'binissalem', 'lloseta', 'selva', 'caimari', 'coll', 'lluc']);
  assert.equal(s.count, 2);
  assert.deepEqual(Route.marchState(route, { lluc: '2027-08-08T09:00' }).ahead, [], 'nothing ahead at Lluc');
  assert.deepEqual(Route.marchState(route, {}).skipped, [], 'nothing skipped before the start');
  assert.deepEqual(Route.marchState(route, { pontdinca: '2027-08-07T23:40' }).skipped.map((x) => x.id), ['palma'], 'the start forgotten');
});
test('route: only stamps inside the edition\'s window count; a rehearsal stamp from December heals away', () => {
  const log = { palma: '2026-12-06T19:00', pontdinca: '2027-08-07T23:55', figueral: '2027-08-08T14:00', santamaria: '2027-08-07T17:59', consell: 'bad', nope: '2027-08-07T23:00' };
  assert.deepEqual(Route.nightLog(route, log), { pontdinca: '2027-08-07T23:55' }, '18:00 on the march date to 14:00 the next day, known stops only');
  const ms = Route.marchState(route, { palma: '2026-12-06T19:00' });
  assert.equal(ms.last, null, 'a rehearsal stamp kept by an older version is ignored');
  assert.equal(ms.next.id, 'palma', 'the night starts at the Plaça Güell again');
  assert.equal(Route.marchState(route, { palma: '2026-12-06T19:00', lluc: '2026-12-06T19:05' }).done, false, 'nor does it finish the night');
  assert.deepEqual(Route.nightLog(route, null), {});
  assert.deepEqual(Route.nightLog(route, { palma: '2026-12-06T19:00' }, true), { palma: '2026-12-06T19:00' }, 'a rehearsal reads its own log at any time');
  assert.equal(Route.marchState(route, { palma: '2026-12-06T19:00' }, true).last.id, 'palma');
});
test('route: march mode forced outside the window is a rehearsal; inside it is the real night', () => {
  assert.equal(Route.rehearsal(route, '2026-12-06T19:00', true), true);
  assert.equal(Route.rehearsal(route, '2027-08-07T23:00', true), false, '?march on the night itself');
  assert.equal(Route.rehearsal(route, '2027-08-08T14:00', true), true, 'after the window');
  assert.equal(Route.rehearsal(route, '2026-12-06T19:00', false), false, 'not forced: no march mode at all');
  assert.equal(Route.rehearsal(route, new Date(2027, 7, 7, 18, 0), true), false, 'a local Date');
});
test('route: parseKm takes 0.1 to 60 with one decimal, comma or dot', () => {
  assert.equal(Route.parseKm('5'), 5);
  assert.equal(Route.parseKm('5,2'), 5.2);
  assert.equal(Route.parseKm(' 12.5 '), 12.5);
  assert.equal(Route.parseKm('0.1'), 0.1);
  assert.equal(Route.parseKm('60'), 60);
  assert.equal(Route.parseKm('60,0'), 60);
  for (const bad of ['0', '0,0', '60.1', '61', '5.25', '5,', ',5', '-3', '5 km', '', '1e1', 'abc', null, undefined, NaN, '5.2.1'])
    assert.equal(Route.parseKm(bad), null, `${bad}`);
  assert.equal(Route.parseKm(5.300000001), 5.3, 'a number from the buttons is rounded');
  assert.equal(Route.parseKm(0.04), null);
});
test('route: add returns a new list and an id that is never reused; nothing after today', () => {
  const a = Route.add([], { d: '2026-12-05', km: '5,2' }, '2026-12-05', 0);
  assert.deepEqual(a, { walks: [{ id: 1, d: '2026-12-05', km: 5.2 }], id: 1 });
  const b = Route.add(a.walks, { d: '2026-12-01', km: 3 }, '2026-12-05', a.id);
  assert.equal(b.id, 2);
  assert.deepEqual(a.walks.length, 1, 'the list given is never changed');
  const gone = Route.remove(b.walks, 2);
  assert.equal(Route.add(gone, { d: '2026-12-05', km: 1 }, '2026-12-05', b.id).id, 3, 'the newest deleted: its id is not given again');
  assert.equal(Route.add(W(['2026-12-01', 1], ['2026-12-02', 1]), { d: '2026-12-05', km: 1 }, '2026-12-05').id, 3, 'with no lastId, after the ids in the list');
  assert.equal(Route.add([{ id: 9, d: '2026-12-01', km: 1 }], { d: '2026-12-05', km: 1 }, '2026-12-05', 4).id, 10, 'a list imported from a backup');
  assert.equal(Route.add([], { d: '2026-12-06', km: 5 }, '2026-12-05', 0), null, 'tomorrow');
  assert.equal(Route.add([], { d: '2026-02-30', km: 5 }, '2026-12-05', 0), null, 'not a real day');
  assert.equal(Route.add([], { d: '2026-12-05', km: 0 }, '2026-12-05', 0), null);
  assert.equal(Route.add([], { d: '2026-12-05', km: 61 }, '2026-12-05', 0), null);
  assert.equal(Route.add([], { d: '2026-12-05', km: 5 }, new Date(2026, 11, 5, 23, 59), 0).id, 1, 'today as a Date');
});
test('route: remove and totalKm', () => {
  const walks = W(['2026-12-01', 5.1], ['2026-12-02', 0.2], ['2026-12-03', 3]);
  assert.deepEqual(Route.remove(walks, 2).map((w) => w.id), [1, 3]);
  assert.equal(walks.length, 3, 'the list given is never changed');
  assert.deepEqual(Route.remove(walks, 99), walks);
  assert.equal(Route.totalKm(walks), 8.3);
  assert.equal(Route.totalKm([]), 0);
});
test('route: a group walk is stored with g: 1 and changes nothing else (stop, stamps, week, streak)', () => {
  const a = Route.add([], { d: '2026-12-05', km: 5, g: true }, '2026-12-05', 0);
  assert.deepEqual(a.walks, [{ id: 1, d: '2026-12-05', km: 5, g: 1 }]);
  assert.deepEqual(Route.add([], { d: '2026-12-05', km: 5, g: false }, '2026-12-05', 0).walks, [{ id: 1, d: '2026-12-05', km: 5 }], 'no flag when alone');
  const alone = W(['2026-11-30', 9], ['2026-12-05', 5]), group = alone.map((w) => ({ ...w, g: 1 }));
  assert.equal(Route.reached(route, group).id, Route.reached(route, alone).id);
  assert.deepEqual(Route.stamps(route, group), Route.stamps(route, alone));
  assert.deepEqual(Route.week(route, group, '2026-12-05'), Route.week(route, alone, '2026-12-05'));
  assert.equal(Route.streak(route, group, '2026-12-07'), Route.streak(route, alone, '2026-12-07'));
});
test('route: a challenge names a training town after Palma; anything else is ignored', () => {
  assert.equal(Route.challengeStop(route, 'consell').name, 'Consell');
  assert.equal(Route.challengeStop(route, 'pontdinca').n, 1);
  assert.equal(Route.challengeStop(route, 'caimari').n, 8);
  for (const bad of ['palma', 'coll', 'lluc', 'madrid', '', null, undefined, 4, 'Consell', 'consell ']) assert.equal(Route.challengeStop(route, bad), null, String(bad));
});
test('route: the challenge sent is the town reached, nothing in Palma', () => {
  assert.equal(Route.challengeOf(route, []), null);
  assert.equal(Route.challengeOf(route, W(['2026-12-01', 3.9])), null);
  assert.equal(Route.challengeOf(route, W(['2026-12-01', 17.2])), 'consell');
  assert.equal(Route.challengeOf(route, W(['2026-12-01', 44])), 'caimari', 'never a night stop');
});
test('route: the challenge kept is the furthest still ahead; one at or behind your place is never kept', () => {
  const at = (km) => (km ? W(['2026-12-01', km]) : []);
  assert.equal(Route.keepChallenge(route, null, 'consell', at(0)), 'consell');
  assert.equal(Route.keepChallenge(route, 'consell', 'figueral', at(0)), 'consell', 'a nearer one arriving later');
  assert.equal(Route.keepChallenge(route, 'figueral', 'consell', at(0)), 'consell', 'a further one arriving later');
  assert.equal(Route.keepChallenge(route, null, 'consell', at(17)), null, 'already there');
  assert.equal(Route.keepChallenge(route, null, 'figueral', at(13)), null, 'behind');
  assert.equal(Route.keepChallenge(route, 'selva', 'nope', at(13)), 'selva', 'an unknown id leaves the kept one');
  assert.equal(Route.keepChallenge(route, 'selva', 'lluc', at(13)), 'selva');
  assert.equal(Route.keepChallenge(route, 'figueral', null, at(9)), null, 'a kept one now behind is dropped');
  assert.equal(Route.keepChallenge(route, null, null, at(0)), null);
});
test('route: a challenge is caught when the walks reach its town or pass it', () => {
  assert.equal(Route.caught(route, 'consell', W(['2026-12-01', 16.9])), false);
  assert.equal(Route.caught(route, 'consell', W(['2026-12-01', 17])), true);
  assert.equal(Route.caught(route, 'consell', W(['2026-12-01', 5], ['2026-12-02', 21])), true, 'passed');
  assert.equal(Route.caught(route, 'nope', W(['2026-12-01', 40])), false);
  assert.equal(Route.caught(route, null, W(['2026-12-01', 40])), false);
});
test('route: a group walk is proposed to the next town on its date, a later Saturday once passed, never on the night', () => {
  assert.deepEqual(Route.groupWalk(route, [], '2026-12-05'), { stop: route.stops[1], km: 4, date: '2026-12-19' });
  assert.deepEqual(Route.groupWalk(route, W(['2026-12-01', 9]), '2026-12-05'), { stop: route.stops[3], km: 13, date: '2027-02-13' });
  const late = Route.groupWalk(route, [], '2027-01-04'); // Pont d'Inca's Saturday has passed: the kind date
  assert.equal(late.date, Route.targetDate(route, 'pontdinca', '2027-01-04'));
  assert.equal(Route.weekday(late.date), 5);
  const after = Route.groupWalk(route, W(['2027-06-01', 36]), '2027-06-02'); // after Caimari: its km, the next Saturday
  assert.deepEqual(after, { stop: null, km: 35, date: '2027-06-05' });
  assert.equal(Route.groupWalk(route, W(['2027-06-01', 36]), '2027-06-05').date, '2027-06-12', 'on a Saturday: the next one');
  assert.equal(Route.groupWalk(route, W(['2027-06-01', 36]), '2027-08-01'), null, 'the next Saturday is the march');
  assert.equal(Route.groupWalk(route, W(['2027-06-01', 33]), '2027-07-28'), null, 'the kind date would be the march');
});
test('route: days are local calendar days built from parts', () => {
  assert.equal(Route.isDay('2028-02-29'), true);
  assert.equal(Route.isDay('2027-02-29'), false);
  assert.equal(Route.isDay('2027-1-1'), false);
  assert.equal(Route.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(Route.between('2026-12-05', '2027-08-07'), 245);
  assert.equal(Route.weekday('2027-08-07'), 5, 'the march is a Saturday');
});

if (failed) { console.error(`\n✗ ${failed} of ${count} tests failed`); process.exit(1); }
console.log(`test: ✓ ${count} tests`);
