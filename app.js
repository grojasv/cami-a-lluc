// Camí a Lluc: the core (storage, languages, data, router, mascot lines) and the hub, on the RV Labs kit (kit/, docs/KIT.md):
// the kit does the shared parts (languages, footer, install, What's new, updates, backup, costumes, secrets), this file the app's own.
// No build step. Feature screens live in their own files and register themselves on window.App:
//   App.routes[name] = { render(arg), tab }   a screen at #/name or #/name/arg
//   App.acts[name] = (el, event) => …         a tap on any element with data-act="name"
//   App.tabs.push({ id, hash, icon, label })  a button in the bottom nav (shown from 2 tabs)
//   App.homeCards.push(() => html)            a card on the hub, under its main action
//   App.need('file', fallback)                a data/file.json to load before the first render
//   Object.assign(App.T, { key: { es, ca, en } })  strings
window.App = (() => {
  const VERSION = '0.3.1'; // keep in sync with CHANGELOG.md and CACHE in sw.js (scripts/validate.mjs checks)
  // The names below come from app.json (node kit/tools/app-json.mjs checks that they agree, and --write sets them).
  const ID = 'cami-a-lluc'; // the repo name: intro key, cache name, URL
  const STORE = 'cami-a-lluc'; // the storage prefix: the repo name too, unless an older app keeps its own
  const NAME = 'Camí a Lluc';
  const LANGS = ['es', 'ca', 'en'];
  Kit.config({ id: ID, name: NAME, version: VERSION, prefix: STORE });

  const T = {
    tabHome: { es: 'Camí', ca: 'Camí', en: 'Camí' },
    mute: { es: 'Sonido', ca: 'So', en: 'Sound' },
    mascotLabel: { es: 'Llum, la luna: tócala para que hable', ca: 'Na Llum, la lluna: toca-la perquè xerri', en: 'Llum, the moon: tap to hear her talk' },
    hello: { es: '¡Hola! Soy Llum. ¿Caminamos hacia Lluc?', ca: 'Hola! Som na Llum. Caminam cap a Lluc?', en: 'Hi! I am Llum. Shall we walk to Lluc?' },
    updated: { es: '¡Nueva versión {v}! Mira las novedades.', ca: 'Versió nova {v}! Mira les novetats.', en: 'New version {v}! Have a look at what’s new.' },
  };

  // ---------- storage and languages (the kit: one prefix, the saved choice or the phone's language) ----------
  const store = Kit.store(STORE);
  const L = Kit.i18n({ langs: LANGS, store, strings: T });
  const t = L.t;
  const fill = Kit.fill;
  const esc = Kit.esc;
  const $ = (id) => document.getElementById(id);
  const view = $('view'), foot = $('foot'), nav = $('nav'), toastEl = $('toast');
  const dateFmt = (iso) => new Intl.DateTimeFormat(Kit.locale(L.lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${iso}T12:00`));
  const calm = Kit.calm;

  // ---------- data: data/<name>.json, loaded once before the first render ----------
  const data = {};
  const wanted = { lines: {}, news: [] };
  const need = (name, fallback) => { wanted[name] = fallback; };
  let news = Kit.news.create({ items: [], store }); // What's new: filled once data/news.json is in

  // ---------- the mascot: lines, bubble, toast, voice ----------
  const mascot = (pose, opts) => (window.Mascot ? window.Mascot.svg(pose, opts) : '');
  const lastLine = {};
  // A random line from data/lines.json, never the same one twice in a row. Falls back to T[key].
  function line(key, vars) {
    const pool = data.lines?.[key]?.[L.lang] || data.lines?.[key]?.es;
    if (!pool?.length) return t(key, vars);
    let i = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && i === lastLine[key]) i = (i + 1) % pool.length;
    lastLine[key] = i;
    return fill(pool[i], vars);
  }
  let toastTimer = 0;
  function toast(text, { pose = 'cheer', ms = 4200 } = {}) {
    toastEl.innerHTML = `<span class="toast-head">${window.Mascot ? window.Mascot.head(pose) : ''}</span><span>${esc(text)}</span>`;
    toastEl.hidden = false;
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }
  // Shows a line: in the hub's bubble when it is on screen, else in a toast. Spoken unless quiet.
  function show(text, { quiet = false, pose } = {}) {
    const bubble = $('bubble');
    if (bubble) {
      bubble.textContent = text;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      if (pose && $('heroMascot')) $('heroMascot').innerHTML = mascot(pose);
    } else toast(text, { pose });
    if (!quiet) window.Sound?.speak(text, L.lang);
    return text;
  }
  // The mascot says a line from data/lines.json.
  const say = (key, vars, opts) => show(line(key, vars), opts);
  Kit.config({ say: (text) => show(text, { pose: 'cheer' }), toast: (text) => toast(text) }); // the kit speaks through Llum

  // ---------- routes, actions, tabs ----------
  const routes = {}, acts = {}, homeCards = [];
  const tabs = [{ id: 'home', hash: '#/', icon: '🏠', label: 'tabHome' }];
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  // What's new on the hub: a card for the newest entry the player has not seen ('' when there is none).
  function newsCard() {
    const fresh = news.fresh();
    return fresh ? `<a class="card news-card" href="#/news"><span class="pill">${esc(Kit.t('newsFresh'))}</span> <span aria-hidden="true">${esc(fresh.emoji)}</span> ${esc(t(fresh.text))}</a>` : '';
  }
  // The hub. walk.js replaces it with the route (App.routes.home); this plain one is only the fallback.
  function renderHome() {
    view.innerHTML = `
      <section class="hero">
        <button type="button" class="mascot" id="heroMascot" data-act="mascot" aria-label="${esc(t('mascotLabel'))}">${mascot('idle')}</button>
        <p class="bubble kit-bubble" data-tail="bottom" id="bubble">${esc(line('hello'))}</p>
      </section>
      ${newsCard()}
      ${homeCards.map((f) => f()).join('')}`;
  }
  routes.home = { render: renderHome, tab: 'home' };

  acts.mascot = (el) => {
    el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle');
    window.Sound?.play('jingle'); // Llum's own jingle (app.json "sound"); her line waits for it to end
    say('poke');
  };
  acts.mute = () => {
    window.Sound?.setMuted(!window.Sound.muted);
    renderMute();
    window.Sound?.play('notice'); // only heard when the tap switched the sound on
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && acts[el.dataset.act]) acts[el.dataset.act](el, e);
  });

  let current = '';
  function route() {
    if (!loaded) return;
    const [, name = 'home', arg] = location.hash.match(/^#\/([\w-]+)(?:\/(.+))?$/) || [];
    const r = routes[name] || routes.home;
    current = routes[name] ? name : 'home';
    document.body.dataset.route = current;
    toastEl.hidden = true;
    if (Kit.update.apply()) return; // a new version arrived while the app was busy: it reloads now
    r.render(arg ? decodeURIComponent(arg) : undefined);
    renderNav(r.tab);
    window.scrollTo(0, 0);
  }
  function renderNav(active) {
    nav.hidden = tabs.length < 2;
    nav.innerHTML = tabs.map((x) => `<a href="${x.hash}" class="${x.id === active ? 'active' : ''}"${x.id === active ? ' aria-current="page"' : ''}><span aria-hidden="true">${x.icon}</span>${esc(t(x.label))}</a>`).join('');
  }

  // ---------- What's new (data/news.json, for players) and the changelog (CHANGELOG.md, technical): the kit draws both ----------
  routes.news = { tab: 'home', render() { news.page(view); footer.render(); } };
  routes.changelog = { tab: 'home', render() { Kit.news.changelog(view); } };

  // ---------- shell: footer (version, What's new, More, RV Labs, install), mute, language ----------
  const footer = Kit.footer.mount(foot, { name: NAME, version: VERSION, news: { href: '#/news', unseen: () => news.unseen() } });
  // The Sound button: a drawn speaker in the text colour (an emoji speaker was too dark to see on the night blue), crossed out
  // while muted. Its label says "Sound", so it is pressed while the sound is on.
  const SPEAKER = '<path d="M3.5 9.2h3.6L12 5v14l-4.9-4.2H3.5z" fill="currentColor"/>';
  const ICON_ON = `${SPEAKER}<path d="M15.6 9.1a4 4 0 0 1 0 5.8M18.2 6.5a7.6 7.6 0 0 1 0 11"/>`;
  const ICON_OFF = `${SPEAKER}<path d="M16 9.5l5 5M21 9.5l-5 5"/>`;
  function renderMute() {
    const b = $('muteBtn'), m = window.Sound?.muted;
    b.innerHTML = `<svg class="mute-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${m ? ICON_OFF : ICON_ON}</svg>`;
    b.classList.toggle('off', !!m);
    b.setAttribute('aria-label', t('mute'));
    b.setAttribute('aria-pressed', m ? 'false' : 'true');
  }
  const langs = document.querySelector('.langs');
  L.switcher(langs);
  L.onChange(() => { renderMute(); route(); }); // the footer redraws itself on a language change
  window.addEventListener('hashchange', route);

  // ---------- every screen, after it is drawn: one h1, and room over Llum for a hat ----------
  // A screen with no heading of its own (home, the night, the result) gets the app's name as a heading for screen readers, so
  // every page has exactly one h1 (conventions). It is added straight away, before the screen is painted.
  function heading() {
    if (view.firstElementChild && !view.querySelector('h1')) view.insertAdjacentHTML('afterbegin', `<h1 class="sr">${esc(NAME)}</h1>`);
  }
  // Llum stands on the route's line, which can be high on the card, and a seasonal hat (or a raised arm) adds to her height: where
  // her top would come up into the bubble over the card, the card gets that much more sky on top (--lift), so nothing of her ever
  // covers a word, in any season, pose or size. Measured on the drawing itself (not its glow), after the costume is on, from the
  // SVG's own geometry, so her bob, a wiggle or a hop at that moment never moves the card.
  function drawnTop(svg) { // the highest drawn point, in the SVG's units (its viewBox starts at 0)
    let top = Infinity;
    svg.querySelectorAll('path, ellipse, circle, polygon, rect').forEach((el) => {
      if (el.closest('.mascot-glow, .mascot-shadow, defs, clipPath, radialGradient')) return;
      let b;
      try { b = el.getBBox(); } catch { return; }
      if (!b.width && !b.height) return;
      let m = new DOMMatrix();
      for (let e = el; e && e !== svg; e = e.parentNode) {
        const tr = e.transform?.baseVal?.consolidate();
        if (tr) m = DOMMatrix.fromMatrix(tr.matrix).multiply(m);
      }
      for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) top = Math.min(top, m.transformPoint(new DOMPoint(x, y)).y);
    });
    return top;
  }
  // The card never jumps (0.1.6): a screen gets its sky before its first frame; where Llum is about to walk, walk.js draws hidden
  // copies of her (.walker.ghost) at the highest point of the stretch, in the poses she walks and arrives in (with room for the
  // arrival's hop), so the sky is all there before she moves. A card redrawn on the same screen (her arrival, a stamp, a language)
  // starts from the sky it had and only grows, gently (the --lift transition in style.css, none with reduced motion). Only where
  // she needs more room at that very moment (a higher pose on a tap) does it grow at once, so nothing of her ever covers a word.
  const sky = { card: null, hash: '', lift: 0, fresh: true };
  function setLift(card, px, instant) {
    const v = `${Math.max(0, px)}px`;
    if (card.style.getPropertyValue('--lift') === v) return;
    if (instant) card.style.transition = 'none';
    card.style.setProperty('--lift', v);
    if (instant) { getComputedStyle(card).getPropertyValue('--lift'); card.style.removeProperty('transition'); }
  }
  function clearBubble() {
    const bubble = $('bubble'), card = view.querySelector('.route-card');
    if (!bubble || !card) return;
    const now = parseFloat(getComputedStyle(card).getPropertyValue('--lift')) || 0; // the sky it has at this moment, mid-change too
    const under = bubble.getBoundingClientRect().bottom;
    let need = 0, here = 0;
    card.querySelectorAll('.walker').forEach((walker) => {
      const svg = walker.querySelector('svg');
      if (!svg?.viewBox?.baseVal?.width) return;
      const top = drawnTop(svg);
      if (top === Infinity) return;
      const box = walker.getBoundingClientRect(), pad = parseFloat(getComputedStyle(walker).paddingTop) || 0;
      const y = box.top + pad + top * (walker.clientWidth / svg.viewBox.baseVal.width);
      const ghost = walker.classList.contains('ghost');
      const lift = Math.ceil(now + under + (ghost ? 20 : 6) - y); // 6: a small gap, and her 4 px bob; 20: and her 14 px hop on arrival
      need = Math.max(need, lift);
      if (!ghost) here = Math.max(here, lift);
    });
    if (sky.fresh) setLift(card, need, true); // a new screen: its sky from the first frame
    else {
      need = Math.max(need, sky.lift); // the same screen: never less sky than it had
      if (here > now) setLift(card, here, true); // she needs more room right now
      setLift(card, need, false);
    }
    Object.assign(sky, { card, hash: location.hash, lift: need, fresh: false });
  }
  function newCard() { // straight after a change to the screen, before it is painted
    const card = view.querySelector('.route-card');
    if (!card) { sky.card = null; return; }
    if (card === sky.card) return;
    sky.fresh = !(sky.card && sky.hash === location.hash); // a redraw of the same screen keeps its sky
    if (!sky.fresh) setLift(card, sky.lift, true); // and grows from it (at once: the screen may have been measured already)
    sky.card = card;
  }
  let clearing = 0;
  const later = () => { cancelAnimationFrame(clearing); clearing = requestAnimationFrame(clearBubble); };
  new MutationObserver(() => { heading(); newCard(); later(); }).observe(view, { childList: true, subtree: true });
  addEventListener('resize', () => setTimeout(() => { sky.fresh = true; later(); }, 60)); // after the kit has measured the hat again for the new size
  document.fonts?.ready.then(later);

  // ---------- updates: the kit checks on return and reloads once, never while busy (App.busy) ----------
  Kit.update.start();

  let loaded = false;
  const get = (name, d) => fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(name); return r.json(); }).catch(() => d);
  // Runs after every script has registered its routes, tabs and data.
  window.addEventListener('DOMContentLoaded', () => {
    const names = Object.keys(wanted);
    Promise.all(names.map((n) => get(n, wanted[n]))).then((all) => {
      names.forEach((n, i) => { data[n] = all[i]; });
      news = Kit.news.create({ items: data.news, store }); // a first visit counts everything as seen
      footer.render(); // the dot for unseen news
      loaded = true;
      L.set(L.lang);
      if (Kit.update.justUpdated({ version: VERSION, store })) setTimeout(() => say('updated', { v: VERSION }, { quiet: true, pose: 'cheer' }), Kit.intro.on ? 2400 : 600);
    });
  });

  return {
    VERSION, ID, STORE, NAME, LANGS, T, t, esc, $, view, store, data, need, mascot, line, say, show, toast, calm, newsCard,
    routes, acts, tabs, homeCards, go, route, dateFmt, busy: (on, who) => Kit.update.busy(on, who),
    get lang() { return L.lang; },
  };
})();
