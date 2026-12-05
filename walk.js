// Camí a Lluc: the screens. Home (the route at night with Petja on it, where you are, the week, the big button), the log sheet,
// the result (Petja walks the stretch, stamps thump onto the page, gear goes on), the share cards and the Pasagüell.
// Every rule is in route.js (Route); this file only draws and stores. Petja's lines come from data/lines.json through App.say.
// "Today" is read through today() only: ?today=YYYY-MM-DD fixes it, on localhost only (the browser test uses it).
// For the march-mode builder: App.walk exposes the pieces to reuse (routeCard, place, stampSvg, scene, shareCard, today, now).
(() => {
  const { T, t, esc, $, view, store, routes, acts, tabs, data, show, line } = App;
  const calm = () => App.calm();
  const play = (name, opts) => window.Sound?.play(name, opts) || 0;

  Object.assign(T, {
    tabPass: { es: 'Pasagüell', ca: 'Pasagüell', en: 'Pasagüell' },
    // home
    daysLeft: { es: 'Faltan {n} días', ca: 'Falten {n} dies', en: '{n} days to go' },
    daysLeft1: { es: 'Falta 1 día', ca: 'Falta 1 dia', en: '1 day to go' },
    marchToday: { es: '¡La marcha es hoy!', ca: 'La marxa és avui!', en: 'The walk is today!' },
    afterMarch: { es: '¡Hasta la próxima marcha!', ca: 'Fins a la propera marxa!', en: 'See you at the next walk!' },
    routeAria: { es: 'La ruta de Palma a Lluc. Petja está en {town}.', ca: 'La ruta de Palma a Lluc. En Petja és a {town}.', en: 'The route from Palma to Lluc. Petja is at {town}.' },
    atPalma: { es: 'Estás en Palma, en la Plaça Güell', ca: 'Ets a Palma, a la Plaça Güell', en: 'You are in Palma, at Plaça Güell' },
    reachedTown: { es: 'Has llegado a {town}', ca: 'Has arribat a {town}', en: 'You have reached {town}' },
    firstTown: { es: 'Primer pueblo: {next}. Llegas con una caminata de {km} km.', ca: 'Primer poble: {next}. Hi arribes amb una caminada de {km} km.', en: 'First town: {next}. A {km} km walk gets you there.' },
    nextTown: { es: 'Siguiente pueblo: {next}. Llegas con una caminata de {km} km.', ca: 'Següent poble: {next}. Hi arribes amb una caminada de {km} km.', en: 'Next town: {next}. A {km} km walk gets you there.' },
    kindDate: { es: 'Sin prisa: hacia el {date}.', ca: 'Sense pressa: cap al {date}.', en: 'No rush: around {date}.' },
    lastNight: { es: 'Tienes todos los sellos de entreno: solo queda la noche de verdad.', ca: 'Tens tots els segells d’entrenament: només queda la nit de veritat.', en: 'Every training stamp is yours: only the real night is left.' },
    weekLabel: { es: 'Esta semana', ca: 'Aquesta setmana', en: 'This week' },
    wkZero: { es: 'Por empezar', ca: 'Per començar', en: 'Not started yet' },
    wkStarted: { es: 'Semana empezada', ca: 'Setmana començada', en: 'Week started' },
    wkHalf: { es: 'Más de la mitad', ca: 'Més de la meitat', en: 'Past halfway' },
    wkAlmost: { es: 'Ya casi', ca: 'Ja gairebé', en: 'Nearly there' },
    wkWon: { es: '¡Semana ganada!', ca: 'Setmana guanyada!', en: 'Week won!' },
    streak1: { es: '1 semana', ca: '1 setmana', en: '1 week' },
    streakN: { es: '{n} semanas', ca: '{n} setmanes', en: '{n} weeks' },
    streakAria: { es: 'Racha: {n}', ca: 'Ratxa: {n}', en: 'Streak: {n}' },
    logBtn: { es: 'He caminado hoy', ca: 'Avui he caminat', en: 'I walked today' },
    // the log sheet
    logTitle: { es: '¿Cuánto has caminado?', ca: 'Quant has caminat?', en: 'How far did you walk?' },
    kmLabel: { es: 'Kilómetros', ca: 'Quilòmetres', en: 'Kilometres' },
    less: { es: 'Medio kilómetro menos', ca: 'Mig quilòmetre menys', en: 'Half a kilometre less' },
    more: { es: 'Medio kilómetro más', ca: 'Mig quilòmetre més', en: 'Half a kilometre more' },
    quick: { es: 'Distancias rápidas', ca: 'Distàncies ràpides', en: 'Quick distances' },
    kmBad: { es: 'Escribe una distancia entre 0,1 y 60 km.', ca: 'Escriu una distància entre 0,1 i 60 km.', en: 'Type a distance between 0.1 and 60 km.' },
    today: { es: 'Hoy', ca: 'Avui', en: 'Today' },
    otherDay: { es: 'Otro día', ca: 'Un altre dia', en: 'Another day' },
    whichDay: { es: '¿Qué día?', ca: 'Quin dia?', en: 'Which day?' },
    dayBad: { es: 'Elige hoy o un día pasado.', ca: 'Tria avui o un dia passat.', en: 'Pick today or a past day.' },
    save: { es: 'Guardar', ca: 'Desa', en: 'Save' },
    // the result
    doneWeekWon: { es: '¡Semana ganada! Racha de {n}.', ca: 'Setmana guanyada! Ratxa de {n}.', en: 'Week won! Streak of {n}.' },
    doneWeekAdds: { es: 'Suma a tu semana.', ca: 'Suma a la teva setmana.', en: 'It adds to your week.' },
    doneWeekPast: { es: 'Suma a la semana del {date}.', ca: 'Suma a la setmana del {date}.', en: 'It adds to the week of {date}.' },
    doneStay: { es: 'Sigues en {town}. Para {next} hace falta una de {km} km.', ca: 'Continues a {town}. Per a {next} en cal una de {km} km.', en: 'Still at {town}. {next} takes a {km} km walk.' },
    doneStayLast: { es: 'Sigues en {town}. Solo queda la noche de verdad.', ca: 'Continues a {town}. Només queda la nit de veritat.', en: 'Still at {town}. Only the real night is left.' },
    doneTown: { es: '¡Has llegado a {town}!', ca: 'Has arribat a {town}!', en: 'You made it to {town}!' },
    doneTowns: { es: '¡Has llegado a {town}! {n} sellos de golpe.', ca: 'Has arribat a {town}! {n} segells de cop.', en: 'You made it to {town}! {n} stamps at once.' },
    gearOn: { es: 'Petja estrena {gear}.', ca: 'En Petja estrena {gear}.', en: 'Petja gets {gear}.' },
    share: { es: 'Compartir', ca: 'Comparteix', en: 'Share' },
    done: { es: 'Listo', ca: 'Fet', en: 'Done' },
    // share cards
    shWalkTitle: { es: 'Entrenando para ir a Lluc', ca: 'Entrenant per anar a Lluc', en: 'Training for Lluc' },
    shToday: { es: 'hoy', ca: 'avui', en: 'today' },
    shWhere: { es: 'Petja ya está en {town}. Siguiente: {next}.', ca: 'En Petja ja és a {town}. Següent: {next}.', en: 'Petja is at {town} now. Next: {next}.' },
    shStart: { es: 'Petja sale de Palma. Primer pueblo: {next}.', ca: 'En Petja surt de Palma. Primer poble: {next}.', en: 'Petja sets off from Palma. First town: {next}.' },
    shLast: { es: 'Petja ya está en {town}. Solo queda la noche de verdad.', ca: 'En Petja ja és a {town}. Només queda la nit de veritat.', en: 'Petja is at {town}. Only the real night is left.' },
    shDays: { es: 'Faltan {n} días para la marcha.', ca: 'Falten {n} dies per a la marxa.', en: '{n} days until the walk.' },
    shDays1: { es: 'Falta 1 día para la marcha.', ca: 'Falta 1 dia per a la marxa.', en: '1 day until the walk.' },
    shDare: { es: '¿Y tú, hasta dónde llegas?', ca: 'I tu, fins on arribes?', en: 'How far can you go?' },
    shTownTitle: { es: 'He llegado a {town}', ca: 'He arribat a {town}', en: 'I made it to {town}' },
    shJoin: { es: 'Entrena tú también con Petja: {url}', ca: 'Entrena tu també amb en Petja: {url}', en: 'Train with Petja too: {url}' },
    // the Pasagüell
    passHint: { es: 'Tu pasaporte del camino: un sello por pueblo.', ca: 'El teu passaport del camí: un segell per poble.', en: 'Your route passport: one stamp per town.' },
    stampsTitle: { es: 'Sellos', ca: 'Segells', en: 'Stamps' },
    marchNight: { es: 'la noche de la marcha', ca: 'la nit de la marxa', en: 'the night of the walk' },
    startStamp: { es: 'La salida', ca: 'La sortida', en: 'The start' },
    stampOn: { es: '{town}: sellado el {date}', ca: '{town}: segellat el {date}', en: '{town}: stamped on {date}' },
    stampOff: { es: '{town}: con una caminata de {km} km', ca: '{town}: amb una caminada de {km} km', en: '{town}: with a {km} km walk' },
    stampNight: { es: '{town}: la noche de la marcha', ca: '{town}: la nit de la marxa', en: '{town}: the night of the walk' },
    gearTitle: { es: 'Lo que lleva Petja', ca: 'El que porta en Petja', en: 'What Petja wears' },
    gearNone: { es: 'Nada todavía: el primer regalo espera en Pont d’Inca.', ca: 'Res encara: el primer regal espera a Pont d’Inca.', en: 'Nothing yet: the first gift waits at Pont d’Inca.' },
    gearTodo: { es: 'Por ganar', ca: 'Per guanyar', en: 'Still to earn' },
    gearAt: { es: 'en {town}', ca: 'a {town}', en: 'at {town}' },
    totWalks: { es: 'Caminatas', ca: 'Caminades', en: 'Walks' },
    totKm: { es: 'Km en total', ca: 'Km en total', en: 'Km in all' },
    totLong: { es: 'La más larga', ca: 'La més llarga', en: 'Longest' },
    totStreak: { es: 'Semanas de racha', ca: 'Setmanes de ratxa', en: 'Weeks in a row' },
    walksTitle: { es: 'Tus caminatas', ca: 'Les teves caminades', en: 'Your walks' },
    noWalks: { es: 'Todavía no hay ninguna. La primera está a un toque, en Camí.', ca: 'Encara no n’hi ha cap. La primera és a un toc, a Camí.', en: 'None yet. The first one is a tap away, on Camí.' },
    delLabel: { es: 'Borrar la caminata del {date}', ca: 'Esborra la caminada del {date}', en: 'Delete the walk of {date}' },
    delAsk: { es: '¿Borrar esta caminata? Los sellos se quedan.', ca: 'Vols esborrar aquesta caminada? Els segells es queden.', en: 'Delete this walk? Your stamps stay.' },
    delYes: { es: 'Sí, borrar', ca: 'Sí, esborra', en: 'Yes, delete' },
    delNo: { es: 'No, déjala', ca: 'No, deixa-la', en: 'No, keep it' },
    deleted: { es: 'Caminata borrada. Los sellos siguen en su sitio.', ca: 'Caminada esborrada. Els segells continuen al seu lloc.', en: 'Walk deleted. Your stamps stay where they are.' },
    // what a backup holds (kit/backup.js)
    bkWalks: { es: '{n} caminatas, {km} km en total', ca: '{n} caminades, {km} km en total', en: '{n} walks, {km} km in all' },
    bkWalk1: { es: '1 caminata, {km} km', ca: '1 caminada, {km} km', en: '1 walk, {km} km' },
    bkNone: { es: 'Ninguna caminata todavía', ca: 'Cap caminada encara', en: 'No walks yet' },
    bkTown: { es: 'Petja ha llegado a {town}', ca: 'En Petja ha arribat a {town}', en: 'Petja has reached {town}' },
    bkPalma: { es: 'Petja aún está en Palma', ca: 'En Petja encara és a Palma', en: 'Petja is still in Palma' },
  });
  // The gear, in words: a name for lists, and with its article for a sentence ("Petja estrena una gorra").
  const GEAR = {
    laces: [{ es: 'Cordones de colores', ca: 'Cordons de colors', en: 'Bright laces' }, { es: 'unos cordones de colores', ca: 'uns cordons de colors', en: 'bright laces' }, '🪢'],
    socks: [{ es: 'Calcetines de rayas', ca: 'Mitjons de ratlles', en: 'Striped socks' }, { es: 'unos calcetines de rayas', ca: 'uns mitjons de ratlles', en: 'striped socks' }, '🧦'],
    lamp: [{ es: 'Linterna frontal', ca: 'Llanterna frontal', en: 'Head lamp' }, { es: 'una linterna frontal', ca: 'una llanterna frontal', en: 'a head lamp' }, '🔦'],
    cap: [{ es: 'Gorra', ca: 'Gorra', en: 'Cap' }, { es: 'una gorra', ca: 'una gorra', en: 'a cap' }, '🧢'],
    pack: [{ es: 'Mochila pequeña', ca: 'Motxilla petita', en: 'Little backpack' }, { es: 'una mochila pequeña', ca: 'una motxilla petita', en: 'a little backpack' }, '🎒'],
    scarf: [{ es: 'Bufanda', ca: 'Bufanda', en: 'Scarf' }, { es: 'una bufanda', ca: 'una bufanda', en: 'a scarf' }, '🧣'],
    bottle: [{ es: 'Cantimplora', ca: 'Cantimplora', en: 'Water bottle' }, { es: 'una cantimplora', ca: 'una cantimplora', en: 'a water bottle' }, '🥤'],
    star: [{ es: 'Estrella', ca: 'Estrella', en: 'Star' }, { es: 'una estrella', ca: 'una estrella', en: 'a star' }, '⭐'],
    flag: [{ es: 'Banderín', ca: 'Banderí', en: 'Little flag' }, { es: 'un banderín', ca: 'un banderí', en: 'a little flag' }, '🚩'],
    medal: [{ es: 'Medalla de Lluc', ca: 'Medalla de Lluc', en: 'Lluc medal' }, { es: 'la medalla de Lluc', ca: 'la medalla de Lluc', en: 'the Lluc medal' }, '🏅'],
  };
  const gearName = (id) => (GEAR[id] ? t(GEAR[id][0]) : id);
  const gearWith = (id) => (GEAR[id] ? t(GEAR[id][1]) : id);
  const gearIcon = (id) => (GEAR[id] ? GEAR[id][2] : '✨');

  // ---------- data, storage, today ----------
  App.need('route', { march: '2027-08-07', start: '23:00', total: 45, stops: [{ n: 0, id: 'palma', name: 'Palma, Plaça Güell', km: 0, alt: 29, goal: 8 }], profile: [[0, 29], [45, 495]] });
  const R = () => data.route;
  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const fixedDay = (() => { const d = new URLSearchParams(location.search).get('today'); return LOCAL && Route.isDay(d || '') ? d : null; })();
  // Today as 'YYYY-MM-DD', and now as a Date (the fixed day keeps the real time of day).
  const today = () => fixedDay || isoDay(new Date());
  const now = () => { const d = new Date(); if (!fixedDay) return d; const [y, m, dd] = fixedDay.split('-').map(Number); return new Date(y, m - 1, dd, d.getHours(), d.getMinutes()); };
  const walks = () => { const w = store.get('walks', []); return Array.isArray(w) ? w : []; };
  const marchLog = () => store.get('marchLog', {}) || {};
  const gearNow = () => Route.gear(R(), walks(), marchLog());
  App.wear(() => (R() ? gearNow() : []));
  if (!store.get('since')) store.set('since', today()); // the first open: Petja gets sleepy a week after it with no walk

  // ---------- words and numbers ----------
  const fmtKm = (x) => new Intl.NumberFormat(Kit.locale(App.lang), { maximumFractionDigits: 1 }).format(x);
  const fmtDay = (iso, o) => new Intl.DateTimeFormat(Kit.locale(App.lang), o).format(new Date(`${iso}T12:00`));
  const kindDate = (iso) => fmtDay(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDay = (iso) => fmtDay(iso, { weekday: 'short', day: 'numeric', month: 'short' });
  const SHORT = { palma: 'Palma', santamaria: 'Santa Maria', coll: 'Coll', lluc: 'Lluc' }; // the chart's labels: shortened, never translated
  const label = (s) => SHORT[s.id] || s.name;
  const townOf = (s) => (s.n === 0 ? 'Palma' : s.name);
  // A string with some values in bold: rich('nextTown', { next: B('Consell'), km: '17' }).
  const B = (text) => ({ b: text });
  function rich(key, vars) {
    const plain = {}, bold = {};
    for (const [k, v] of Object.entries(vars || {})) {
      if (v && typeof v === 'object') { plain[k] = `\u0001${k}\u0002`; bold[k] = v.b; } else plain[k] = v;
    }
    let s = esc(t(key, plain));
    for (const [k, v] of Object.entries(bold)) s = s.split(`\u0001${k}\u0002`).join(`<b>${esc(v)}</b>`);
    return s;
  }

  // ---------- Petja's lines: a pool that is missing (data/lines.json still being written) falls back, never throws ----------
  const has = (p) => { const x = data.lines?.[p]; return !!(x && ((x[App.lang] && x[App.lang].length) || (x.es && x.es.length))); };
  const firstPool = (names) => [].concat(names).find(has) || null;
  const lineFor = (names, vars) => { const p = firstPool(names); return p ? line(p, vars) : t('hello'); };
  const talk = (names, vars, opts) => show(lineFor(names, vars), opts);

  const POSE = { fresh: 'cheer', ready: 'stretch', sleepy: 'sleepy' };
  function mood() {
    const w = walks(), day = today(), m = Route.mood(w, day, store.get('since'));
    const walkedToday = w.some((x) => x.d === day);
    return { m, pose: m === 'fresh' && !walkedToday ? 'idle' : POSE[m] };
  }
  // What Petja says when tapped: how near the next town is, the night walk, the streak, or the mood.
  function moment() {
    const r = R(), w = walks(), p = Route.progress(r, w), { m, pose } = mood(), roll = Math.random();
    const h = now().getHours(), dark = h >= 20 || h < 6;
    if (Route.near(r, w) && roll < 0.5) return { names: ['near', m], vars: { name: p.next.name }, pose: 'cheer' };
    if (roll > (dark ? 0.6 : 0.85)) return { names: ['night', m], pose };
    if (Route.streak(r, w, today()) >= 2 && roll > 0.45 && roll < 0.6) return { names: ['streak', m], pose: 'cheer' };
    if (roll < 0.12) return { names: ['poke', m], pose };
    return { names: [m, 'poke'], pose };
  }
  acts.mascot = (el) => {
    el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle');
    play('jingle'); // Petja's own jingle; the line waits for it
    const { names, vars, pose } = moment();
    talk(names, vars, { pose });
  };

  // ---------- the route, drawn ----------
  // The chart is a box; every point is in per cent of it, so the drawing stretches to any width while the dots stay round.
  // Altitude goes through a square root, so the gentle plain still shows its slopes next to the climb to the Coll.
  const X0 = 6, XW = 88, Y0 = 86, Y1 = 14, A0 = 4, A1 = 25;
  const xAt = (k) => X0 + (Math.max(0, Math.min(k, R().total)) / R().total) * XW;
  const yAlt = (alt) => Y0 - ((Math.sqrt(alt) - A0) / (A1 - A0)) * (Y0 - Y1);
  const r2 = (v) => Math.round(v * 100) / 100;
  // The point on the line at k km: { x, y } in per cent of the chart.
  function at(k) {
    const p = R().profile;
    k = Math.max(0, Math.min(k, R().total));
    for (let i = 1; i < p.length; i++) {
      if (k <= p[i][0]) {
        const f = (k - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1);
        return { x: xAt(k), y: yAlt(p[i - 1][1]) + (yAlt(p[i][1]) - yAlt(p[i - 1][1])) * f };
      }
    }
    return { x: xAt(k), y: yAlt(p[p.length - 1][1]) };
  }
  // The line from a to b km as an SVG path (viewBox 0 0 100 100).
  function path(a, b) {
    const pts = [at(a), ...R().profile.filter(([k]) => k > a && k < b).map(([k]) => at(k)), at(b)];
    return pts.map((q, i) => `${i ? 'L' : 'M'}${r2(q.x)} ${r2(q.y)}`).join(' ');
  }
  const lastTraining = () => { const tr = Route.training(R()); return tr[tr.length - 1].km; };
  const standAt = (w) => Math.min(Route.longest(w), lastTraining()); // where Petja stands: training never goes past Caimari
  // A few stars in fixed places (the same every time), the brightest ones twinkle.
  const STARS = [[8, 10, 2], [17, 24, 1], [26, 8, 1.5], [35, 18, 1], [44, 6, 2], [52, 27, 1], [63, 14, 1.5], [71, 5, 1], [79, 20, 2], [88, 9, 1], [94, 26, 1.5],
    [12, 38, 1], [31, 34, 1], [48, 40, 1.5], [58, 36, 1], [22, 48, 1], [40, 52, 1], [67, 44, 1]];
  // The moon keeps out of Petja's way.
  const moonAt = (x) => (x < 50 ? 'left:68%;top:8%' : x < 66 ? 'left:24%;top:34%' : 'left:46%;top:8%');
  // Petja on the chart: a tap makes it talk (home), or a plain drawing that walks (the result).
  function walker({ k, pose, gear, tap }) {
    const p = at(k), svg = window.Mascot ? Mascot.svg(pose, { gear }) : '';
    const style = `--x:${r2(p.x)}%;--y:${r2(p.y)}%`;
    return tap
      ? `<button type="button" class="mascot walker" id="heroMascot" data-act="mascot" aria-label="${esc(t('mascotLabel'))}" style="${style}">${svg}</button>`
      : `<div class="mascot walker" id="walker" style="${style}">${svg}</div>`;
  }
  // The route card: the night sky, the profile (the stretch reached in yellow, Lluc in sunrise orange), the stops, a few labels,
  // and Petja standing on the line at k km.
  function routeCard({ k, pose = 'idle', gear = [], tap = true, pill = '' }) {
    const r = R(), at0 = Route.reached(r, k), tr = Route.training(r), nx = tr[tr.indexOf(at0) + 1] || null;
    const end = r.stops[r.stops.length - 1], lastT = lastTraining();
    const dots = r.stops.map((s) => {
      const q = at(s.km);
      const cls = s.march ? (s === end ? 'lluc' : 'night') : s.n <= at0.n ? 'on' : nx && s.n === nx.n ? 'next' : '';
      return `<i class="stop ${cls}" style="left:${r2(q.x)}%;top:${r2(q.y)}%"></i>`;
    }).join('');
    // Labels: row 1 the start and the stop reached (yellow), row 2 the next one; Lluc by its dot. Few, so they stay legible.
    const lab = (s, row, cls = '') => `<span class="rl r${row} ${cls}${xAt(s.km) < 12 ? ' edge' : ''}" style="left:${r2(xAt(s.km))}%">${esc(label(s))}</span>`;
    const start = r.stops[0];
    const labels = [
      at0.n === 0 ? lab(start, 1, 'on') : (xAt(at0.km) - xAt(0) >= 20 ? lab(start, 1) : '') + lab(at0, 1, 'on'),
      nx ? lab(nx, 2) : '',
    ].join('');
    const lq = at(end.km);
    return `<div class="route-card">
      <div class="sky" aria-hidden="true">${STARS.map(([x, y, s], i) => `<i class="star${i % 4 ? '' : ' tw'}" style="left:${x}%;top:${y}%;--s:${s}px;--d:${(i % 5) * 0.7}s"></i>`).join('')}<i class="moon" style="${moonAt(at(k).x)}"></i><i class="dawn"></i></div>
      ${pill ? `<span class="count-pill">🌙 ${esc(pill)}</span>` : ''}
      <div class="chart" role="img" aria-label="${esc(t('routeAria', { town: townOf(at0) }))}">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="hill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="hill-a"/><stop offset="1" class="hill-b"/></linearGradient>
            <linearGradient id="dawnLine" x1="0" x2="1" y1="0" y2="0"><stop offset="0" class="dl-a"/><stop offset="1" class="dl-b"/></linearGradient></defs>
          <path class="hill" d="${path(0, r.total)} L${r2(xAt(r.total))} 100 L${r2(xAt(0))} 100 Z"/>
          <path class="todo" d="${path(k, lastT)}" vector-effect="non-scaling-stroke"/>
          <path class="night-line" d="${path(lastT, r.total)}" vector-effect="non-scaling-stroke"/>
          <path class="reached" id="donePath" d="${path(0, k)}" vector-effect="non-scaling-stroke"/>
        </svg>
        ${dots}
        <span class="rl lluc-l" style="left:${r2(lq.x)}%;top:${r2(lq.y)}%">${esc(label(end))}</span>
        ${walker({ k, pose, gear, tap })}
      </div>
      <div class="route-labels" aria-hidden="true">${labels}</div>
    </div>`;
  }
  // Moves Petja (and the end of the yellow stretch) to k km.
  function place(card, k) {
    const w = card.querySelector('.walker'), p = at(k), d = card.querySelector('#donePath'), todo = card.querySelector('.todo');
    if (w) { w.style.setProperty('--x', `${r2(p.x)}%`); w.style.setProperty('--y', `${r2(p.y)}%`); }
    if (d) d.setAttribute('d', path(0, k));
    if (todo) todo.setAttribute('d', path(k, lastTraining()));
  }

  // ---------- a stamp: an ink ring with the town, its km and the day (or dashed with the km, or the night of the march) ----------
  const INKS = ['#ffd75e', '#6fe3c1', '#ff9a4d', '#b79bff', '#7fb2ff', '#ff8fb0'];
  function splitName(name) { // two lines at most, split near the middle
    const w = name.split(' ');
    if (name.length <= 11 || w.length < 2) return [name];
    let best = 1, diff = 99;
    for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < diff) { diff = d; best = i; } }
    return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
  }
  // state: 'on' (inked, with the day), 'off' (dashed, with the km), 'night' (dashed, the night of the march). Plain SVG text, so the
  // share card can draw it too.
  function stampSvg(s, { state = 'on', day = '', size } = {}) {
    const ink = state === 'on' ? INKS[s.n % INKS.length] : 'currentColor';
    const name = s.n === 0 ? 'Palma' : s.name, ls = splitName(name), fs = ls.some((x) => x.length > 11) ? 12.5 : 14;
    const sub = state === 'on' ? (day ? fmtDay(day, { day: 'numeric', month: 'short' }) : t('startStamp')) : state === 'night' ? t('marchNight') : `${fmtKm(s.km)} km`;
    const subLs = sub.length > 14 ? splitName(sub) : [sub];
    const y0 = 54 - (ls.length - 1) * 8 - (subLs.length - 1) * 5;
    const dash = state === 'on' ? '' : ' stroke-dasharray="5 5"';
    return `<svg class="stamp-svg ${state}" viewBox="0 0 120 120"${size ? ` width="${size}" height="${size}"` : ''} aria-hidden="true">
      <g fill="none" stroke="${ink}"${dash}><circle cx="60" cy="60" r="55" stroke-width="4"/><circle cx="60" cy="60" r="46" stroke-width="1.5"/></g>
      ${state === 'on' && s.gear ? `<text x="60" y="27" text-anchor="middle" font-size="13">${esc(gearIcon(s.gear))}</text>` : ''}
      <g text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" fill="${ink}">
        ${ls.map((x, i) => `<text x="60" y="${y0 + i * 16}" font-size="${fs}" font-weight="900">${esc(x)}</text>`).join('')}
        ${subLs.map((x, i) => `<text x="60" y="${y0 + ls.length * 16 + 4 + i * 11}" font-size="10" font-weight="700" opacity="0.9">${esc(x)}</text>`).join('')}
      </g></svg>`;
  }

  // ---------- home ----------
  function countdown() {
    const r = R(), ph = Route.phase(r, now());
    if (ph === 'march') return t('marchToday');
    if (ph === 'after') return t('afterMarch');
    const n = Route.daysLeft(r, today());
    return n === 0 ? t('marchToday') : n === 1 ? t('daysLeft1') : t('daysLeft', { n });
  }
  function whereBlock(p) {
    const r = R(), at0 = p.stop, nx = p.next;
    const title = at0.n === 0 ? esc(t('atPalma')) : rich('reachedTown', { town: B(at0.name) });
    let sub;
    if (!nx) sub = esc(t('lastNight'));
    else {
      const date = Route.targetDate(r, nx, today());
      sub = `${rich(at0.n === 0 ? 'firstTown' : 'nextTown', { next: B(nx.name), km: fmtKm(nx.km) })}${date ? ` <span class="kind">${esc(t('kindDate', { date: kindDate(date) }))}</span>` : ''}`;
    }
    return `<section class="where card"><h2 class="where-title"><span class="where-ic" aria-hidden="true">🥾</span> <span>${title}</span></h2><p class="where-next">${sub}</p></section>`;
  }
  const WEEK_WORD = { zero: 'wkZero', started: 'wkStarted', half: 'wkHalf', almost: 'wkAlmost', won: 'wkWon' };
  const weekState = (wk) => WEEK_WORD[Route.weekWord(wk)];
  function weekBlock(wk, streak) {
    const state = t(weekState(wk));
    return `<section class="week card${wk.won ? ' won' : ''}">
      <div class="week-head"><span class="week-label">${esc(t('weekLabel'))}</span><b class="week-state">${esc(state)}</b>
        ${streak >= 1 ? `<span class="streak" aria-label="${esc(t('streakAria', { n: streak }))}"><span aria-hidden="true">🔥</span> ${esc(streak === 1 ? t('streak1') : t('streakN', { n: streak }))}</span>` : ''}</div>
      <div class="bar" role="img" aria-label="${esc(`${t('weekLabel')}: ${state}`)}"><i style="--fill:${wk.fill > 0 ? r2(Math.max(0.05, wk.fill)) : 0}"></i></div>
    </section>`;
  }
  function renderHome() {
    const r = R(), w = walks(), day = today(), p = Route.progress(r, w), { m, pose } = mood();
    const k = standAt(w);
    view.innerHTML = `
      <section class="hero home">
        <p class="bubble" id="bubble" style="--tail:${r2(Math.max(10, Math.min(90, at(k).x)))}%">${esc(lineFor(w.length ? [m, 'hello'] : ['hello']))}</p>
        ${routeCard({ k, pose, gear: gearNow(), pill: countdown() })}
      </section>
      ${whereBlock(p)}
      ${weekBlock(Route.week(r, w, day), Route.streak(r, w, day))}
      <button type="button" class="btn go-btn" id="logBtn" data-act="log"><span aria-hidden="true">👣</span> ${esc(t('logBtn'))}</button>
      ${App.newsCard()}
      ${App.homeCards.map((f) => f()).join('')}`;
  }
  routes.home = { render: renderHome, tab: 'home' };
  tabs[0].icon = '🥾';
  tabs.push({ id: 'pass', hash: '#/pass', icon: '📘', label: 'tabPass' });

  // ---------- the log sheet ----------
  const round1 = (x) => Math.round(x * 10) / 10;
  acts.log = () => openLog();
  function openLog() {
    const day = today(), prev = walks()[walks().length - 1];
    let value = prev ? prev.km : 5;
    let saving = false;
    const onPop = () => sheet.close();
    const sheet = Kit.sheet.open({
      title: t('logTitle'), className: 'log-sheet',
      onClose() {
        removeEventListener('popstate', onPop);
        if (!saving && history.state && history.state.logSheet) history.back(); // the entry the sheet added
      },
      body: `<form class="log" id="logForm" novalidate>
        <div class="km-row">
          <button type="button" class="km-step" data-step="-0.5" aria-label="${esc(t('less'))}">−</button>
          <label class="km-box"><span class="sr">${esc(t('kmLabel'))}</span>
            <input id="kmIn" class="km-in" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${esc(fmtKm(value))}" aria-describedby="kmMsg">
            <span class="km-unit" aria-hidden="true">km</span></label>
          <button type="button" class="km-step" data-step="0.5" aria-label="${esc(t('more'))}">+</button>
        </div>
        <div class="chips" role="group" aria-label="${esc(t('quick'))}">${[3, 5, 8, 10, 15, 20].map((n) => `<button type="button" class="chip" data-km="${n}" aria-pressed="${n === value}">${n} km</button>`).join('')}</div>
        <p class="km-msg" id="kmMsg" role="alert" hidden></p>
        <div class="day-row">
          <span class="day-now" id="dayNow">📅 ${esc(t('today'))}</span>
          <button type="button" class="link day-other" id="otherDay" aria-expanded="false" aria-controls="dayPick">${esc(t('otherDay'))}</button>
          <label class="day-pick" id="dayPick" hidden><span>${esc(t('whichDay'))}</span><input type="date" id="dayIn" max="${day}" value="${day}"></label>
        </div>
        <button type="submit" class="btn go-btn" id="saveBtn">${esc(t('save'))}</button>
      </form>`,
    });
    history.pushState({ logSheet: 1 }, ''); // the phone's back button closes the sheet, not the app
    addEventListener('popstate', onPop);
    const box = sheet.body, input = box.querySelector('#kmIn'), msg = box.querySelector('#kmMsg'), dayIn = box.querySelector('#dayIn');
    const say = (k) => { msg.textContent = k ? t(k) : ''; msg.hidden = !k; };
    const sync = () => box.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.km === value)));
    const set = (v) => { value = v; input.value = fmtKm(v); say(''); sync(); };
    box.addEventListener('click', (e) => {
      const step = e.target.closest('.km-step'), chip = e.target.closest('.chip');
      if (step) {
        const now = Route.parseKm(input.value) ?? value, d = +step.dataset.step;
        set(Math.min(60, Math.max(d < 0 ? Math.min(now, 0.5) : 0.1, round1(now + d))));
      } else if (chip) set(+chip.dataset.km);
      else if (e.target.closest('#otherDay')) {
        const pick = box.querySelector('#dayPick'), btn = box.querySelector('#otherDay');
        pick.hidden = !pick.hidden;
        btn.setAttribute('aria-expanded', String(!pick.hidden));
        if (!pick.hidden) dayIn.focus();
      }
    });
    input.addEventListener('input', () => { const v = Route.parseKm(input.value); if (v !== null) { value = v; sync(); } say(''); });
    dayIn.addEventListener('change', () => {
      const d = dayIn.value;
      box.querySelector('#dayNow').textContent = `📅 ${Route.isDay(d) && d !== day ? shortDay(d) : t('today')}`;
      say(Route.isDay(d) && d <= day ? '' : 'dayBad');
    });
    box.querySelector('#logForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const k = Route.parseKm(input.value.trim()), d = dayIn.value || day;
      if (k === null) { say('kmBad'); input.focus(); return; }
      if (!Route.isDay(d) || d > day) { say('dayBad'); dayIn.focus(); return; }
      if (!save(k, d)) { say('kmBad'); return; }
      saving = true;
      sheet.close();
      if (history.state && history.state.logSheet) history.replaceState(null, '', '#/done'); // the result takes the sheet's place in history
      else history.pushState(null, '', '#/done');
      App.route();
    });
  }

  // ---------- saving a walk ----------
  let last = null; // the walk just saved, for the result screen (kept while the app is open)
  function save(km, d) {
    const r = R(), before = walks(), day = today();
    const res = Route.add(before, { d, km }, day, store.get('walkId', 0));
    if (!res) return false;
    store.set('walks', res.walks);
    store.set('walkId', res.id);
    store.set('stamps', Route.stamps(r, res.walks, store.get('stamps', {}) || {}));
    const walk = res.walks[res.walks.length - 1];
    const wb = Route.week(r, before, d), wa = Route.week(r, res.walks, d);
    last = { walk, before, after: res.walks, fresh: Route.fresh(r, before, res.walks), weekWon: wa.won && !wb.won, thisWeek: Route.weekStart(d) === Route.weekStart(day), streak: Route.streak(r, res.walks, day), shown: false };
    last.pools = last.fresh.length ? ['town', 'logged'] : last.weekWon ? ['weekWon', 'logged'] : km < Route.progress(r, res.walks).longest ? ['short', 'logged'] : ['logged'];
    last.vars = last.fresh.length ? { name: last.fresh[last.fresh.length - 1].name } : null;
    return true;
  }

  // ---------- the result ----------
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, calm() ? 0 : ms));
  function weekText(L) {
    if (L.weekWon) return esc(t('doneWeekWon', { n: L.streak }));
    if (L.thisWeek) return esc(t('doneWeekAdds'));
    return esc(t('doneWeekPast', { date: fmtDay(Route.weekStart(L.walk.d), { day: 'numeric', month: 'long' }) }));
  }
  function routeText(L) {
    const p = Route.progress(R(), L.after);
    if (L.fresh.length > 1) return rich('doneTowns', { town: B(p.stop.name), n: L.fresh.length });
    if (L.fresh.length) return rich('doneTown', { town: B(p.stop.name) });
    if (!p.next) return rich('doneStayLast', { town: B(townOf(p.stop)) });
    return rich('doneStay', { town: B(townOf(p.stop)), next: B(p.next.name), km: fmtKm(p.next.km) });
  }
  function renderDone() {
    const L = last, r = R(), anim = !L.shown && !calm();
    const k0 = standAt(L.before), k1 = standAt(L.after);
    const g0 = Route.gear(r, L.before, marchLog()), g1 = Route.gear(r, L.after, marchLog());
    if (!L.text) L.text = lineFor(L.pools, L.vars);
    view.innerHTML = `
      <section class="hero result">
        <p class="bubble" id="bubble" style="--tail:${r2(Math.max(10, Math.min(90, at(k1).x)))}%">${esc(L.text)}</p>
        ${routeCard({ k: anim ? k0 : k1, pose: anim ? 'walk' : 'cheer', gear: anim ? g0 : g1, tap: false })}
      </section>
      <ul class="done-lines">
        <li class="dl dl-week${anim ? ' pending' : ''}" id="dlWeek"><span class="dl-ic" aria-hidden="true">${L.weekWon ? '🔥' : '👟'}</span><span>${weekText(L)}</span></li>
        <li class="dl dl-route${anim ? ' pending' : ''}" id="dlRoute"><span class="dl-ic" aria-hidden="true">🥾</span><span>${routeText(L)}</span></li>
      </ul>
      ${L.fresh.length ? `<div class="new-stamps n${Math.min(L.fresh.length, 3)}" id="newStamps">${L.fresh.map((s, i) => `<figure class="new-stamp${anim ? ' pending' : ' worn'}" data-i="${i}">
        <div class="stamp-ink">${stampSvg(s, { state: 'on', day: L.walk.d })}</div>
        <figcaption><span aria-hidden="true">${gearIcon(s.gear)}</span> ${esc(t('gearOn', { gear: gearWith(s.gear) }))}</figcaption></figure>`).join('')}</div>` : ''}
      <div class="done-actions">
        <button type="button" class="btn go-btn share-btn" id="shareBtn" data-act="shareLast"><span aria-hidden="true">📤</span> ${esc(t('share'))}</button>
        <a class="btn ghost" id="doneBtn" href="#/">${esc(t('done'))}</a>
      </div>`;
    if (!L.shown) { L.shown = true; celebrate(L, { anim, k0, k1, g0 }); }
  }
  routes.done = { tab: 'home', render() { if (!last) { location.replace('#/'); return; } renderDone(); } };

  // Petja walks from k0 to k1 with small steps, arrives, the two lines show, then each new town: its stamp, then its gear.
  async function celebrate(L, { anim, k0, k1, g0 }) {
    App.busy(true, 'walk'); // an update waits until the celebration is over
    try {
      const card = view.querySelector('.route-card');
      let w = $('walker');
      const alive = () => w && w.isConnected;
      if (anim && k1 > k0) {
        await sleep(350);
        await new Promise((done) => {
          const ms = Math.max(900, Math.min(2600, (k1 - k0) * 140)), t0 = performance.now();
          let step = 0;
          const frame = (tm) => {
            if (!alive()) return done();
            const f = Math.min(1, (tm - t0) / ms), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
            place(card, k0 + (k1 - k0) * e);
            if (tm - t0 > step * 330 && f < 0.95) { step++; play('pop', { again: true, vibrate: false, gain: 0.35 }); } // small steps
            if (f < 1) requestAnimationFrame(frame); else done();
          };
          requestAnimationFrame(frame);
        });
      } else if (anim) await sleep(500);
      if (!alive()) return;
      let gear = g0.slice();
      card.outerHTML = routeCard({ k: k1, pose: 'cheer', gear, tap: false }); // arrived: the stops and labels for the new place
      w = $('walker');
      w.classList.add('arrive');
      play(L.fresh.length ? 'win' : 'success');
      show(L.text); // the line, spoken (the bubble shows it already)
      for (const id of ['dlWeek', 'dlRoute']) { $(id)?.classList.remove('pending'); await sleep(450); }
      for (const [i, s] of L.fresh.entries()) {
        await sleep(i ? 700 : 300);
        const el = view.querySelector(`.new-stamp[data-i="${i}"]`);
        if (!el || !alive()) return;
        el.classList.remove('pending');
        if (anim) el.classList.add('thump');
        if (i) play('notice');
        await sleep(520);
        gear = [...gear, s.gear];
        w.innerHTML = Mascot.svg('cheer', { gear });
        el.classList.add('worn');
        App.fx?.burst(w, { n: 10, colors: ['#ffd75e', '#6fe3c1', '#ff9a4d', '#fff'] });
      }
    } finally { App.busy(false, 'walk'); }
  }

  // ---------- share cards (kit/share.js) ----------
  // The picture on the card: stars, the route's line with the stretch reached, Petja on it wearing its gear, and a stamp for a town.
  function scene({ k, gear = [], pose = 'cheer', stamp = null }) {
    // A framed night picture (the card itself is drawn by the kit): the route bleeds off both sides of the frame.
    const S = 260, sx = (x) => -6 + (x / 100) * 272, sy = (y) => 78 + y * 1.72;
    const pts = R().profile.map(([km]) => at(km)).map((q) => [sx(q.x), sy(q.y)]);
    const yOn = (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1); } return pts[pts.length - 1][1]; };
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r2(x)} ${r2(y)}`).join(' ');
    const done = path(0, k).replace(/([ML])([\d.]+) ([\d.]+)/g, (_, c, x, y) => `${c}${r2(sx(+x))} ${r2(sy(+y))}`);
    const pw = stamp ? 128 : 144, cx = Math.max(pw / 2 + 2, Math.min(S - pw / 2 - 2, sx(at(k).x))), foot = yOn(cx);
    const petja = (window.Mascot ? Mascot.svg(pose, { gear }) : '').replace('<svg ', `<svg x="${r2(cx - pw / 2)}" y="${r2(foot - pw * 1.03)}" width="${pw}" height="${r2(pw * 1.1)}" `);
    const end = pts[pts.length - 1];
    const st = stamp ? `<g transform="translate(${cx > S / 2 ? 10 : S - 106} 10) rotate(-12 48 48)">${stampSvg(stamp.stop, { state: 'on', day: stamp.day, size: 96 }).replace('<svg ', '<svg x="0" y="0" ')}</g>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" class="mascot-svg pose-${pose}">
      <defs><linearGradient id="cardSky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#060d29"/><stop offset="0.7" stop-color="#16226a"/><stop offset="1" stop-color="#2d2a66"/></linearGradient>
        <radialGradient id="cardDawn"><stop offset="0" stop-color="#ff9a4d" stop-opacity="0.65"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient>
        <radialGradient id="cardLamp"><stop offset="0" stop-color="#ffd75e" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd75e" stop-opacity="0"/></radialGradient>
        <linearGradient id="cardHill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8b9bf0" stop-opacity="0.5"/><stop offset="1" stop-color="#8b9bf0" stop-opacity="0.04"/></linearGradient>
        <clipPath id="cardFrame"><rect width="${S}" height="${S}" rx="30"/></clipPath>
        <filter id="cardHalo" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="#c8d6ff"/></filter></defs>
      <g clip-path="url(#cardFrame)">
        <rect width="${S}" height="${S}" fill="url(#cardSky)"/>
        <circle cx="${r2(end[0])}" cy="${r2(end[1] + 30)}" r="120" fill="url(#cardDawn)"/>
        ${STARS.map(([x, y, s]) => `<circle cx="${r2(x * 2.6)}" cy="${r2(y * 2)}" r="${s * 0.8}" fill="#fff" opacity="0.85"/>`).join('')}
        ${stamp ? '' : `<path d="M${cx > S / 2 ? 46 : S - 56} 28 a11 11 0 1 0 9 17 a9 9 0 1 1 -9 -17 z" fill="#ffe9a8"/>`}
        <path d="${d} L${S + 10} ${S} L-10 ${S} Z" fill="url(#cardHill)"/>
        <path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${done}" fill="none" stroke="#ffd75e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${r2(Math.min(end[0], S - 14))}" cy="${r2(end[1])}" r="7" fill="#ff9a4d" stroke="#fff" stroke-width="2"/>
        <ellipse cx="${r2(cx)}" cy="${r2(foot)}" rx="${pw * 0.45}" ry="16" fill="url(#cardLamp)"/>
        <g filter="url(#cardHalo)">${petja}</g>${st}
      </g>
      <rect x="1.5" y="1.5" width="${S - 3}" height="${S - 3}" rx="29" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="3"/></svg>`;
  }
  // The card is always night blue. The kit is asked for its light drawing with night colours, because its dark one puts a light halo
  // around the whole picture (made for a bare mascot): the picture here is framed and gives Petja its own halo.
  const CARD = { bg: '#0b1437', ink: '#f3f5ff', accent: '#ffd75e', muted: '#a9b2e0', band: '#16215a', bandInk: '#ffd75e', glow: '#3d55c9' };
  const days = () => { const n = Route.daysLeft(R(), today()); return n === 1 ? t('shDays1') : t('shDays', { n }); };
  // A card for a walk, or for a town reached (stop given). No name on it: the walk, where Petja is, the days left, a dare.
  async function shareCard({ walk, stop } = {}) {
    const r = R(), w = walks(), p = Route.progress(r, w), g = gearNow();
    const app = await Kit.app().catch(() => ({}));
    const url = app.url || 'https://grojasv.github.io/cami-a-lluc/';
    let o;
    if (stop) {
      o = { title: t('shTownTitle', { town: stop.name }), value: `${fmtKm(stop.km)} km`,
        lines: [t('gearOn', { gear: gearWith(stop.gear) }), days(), t('shDare')],
        mascot: scene({ k: stop.km, gear: g, stamp: { stop, day: (store.get('stamps', {}) || {})[stop.id] || today() } }), file: `cami-a-lluc-${stop.id}.png` };
    } else {
      const where = !p.next ? t('shLast', { town: p.stop.name }) : p.stop.n === 0 ? t('shStart', { next: p.next.name }) : t('shWhere', { town: p.stop.name, next: p.next.name });
      const isToday = !walk || walk.d === today();
      o = { title: t('shWalkTitle'), value: `${fmtKm(walk ? walk.km : p.longest)} km`, // the big value on one line, the day under it
        label: walk ? (isToday ? t('shToday') : shortDay(walk.d)) : '', lines: [where, days(), t('shDare')], mascot: scene({ k: standAt(w), gear: g }) };
    }
    o.text = [`${o.title}: ${[o.value, o.label].filter(Boolean).join(' ')}`, ...o.lines, t('shJoin', { url })].join('\n');
    return Kit.share.open({ ...o, pose: 'cheer', theme: 'light', colors: CARD });
  }
  acts.shareLast = () => {
    if (!last) return;
    const town = last.fresh[last.fresh.length - 1];
    shareCard(town ? { stop: town } : { walk: last.walk });
  };
  acts.shareTown = (el) => { const s = R().stops.find((x) => x.id === el.dataset.id); if (s) shareCard({ stop: s }); };

  // ---------- the Pasagüell ----------
  let asking = null; // the walk whose delete is being confirmed
  function renderPass() {
    const r = R(), w = walks(), day = today(), g = gearNow(), log = marchLog();
    const stamps = Route.stamps(r, w, store.get('stamps', {}) || {}); // the saved days, plus any walk the list has that they miss
    const list = [...w].sort((a, b) => (b.d === a.d ? b.id - a.id : b.d < a.d ? -1 : 1));
    const all = r.stops.filter((s) => s.gear), todo = all.filter((s) => !g.includes(s.gear));
    const stampOf = (s) => {
      const night = s.march || s.n === 0;
      const st = night ? (log[s.id] ? 'on' : 'night') : stamps[s.id] ? 'on' : 'off';
      const dayOn = night ? (log[s.id] || '').slice(0, 10) : stamps[s.id];
      const aria = st === 'on' ? t('stampOn', { town: s.name, date: kindDate(dayOn) }) : st === 'night' ? t('stampNight', { town: s.name }) : t('stampOff', { town: s.name, km: fmtKm(s.km) });
      const inner = `${stampSvg(s, { state: st, day: dayOn })}`;
      return `<li class="pass-stamp ${st}" style="--tilt:${((s.n * 37) % 11) - 5}deg">${st === 'on' && !night
        ? `<button type="button" class="stamp-btn" data-act="shareTown" data-id="${s.id}" aria-label="${esc(`${aria}. ${t('share')}`)}">${inner}</button>`
        : `<span role="img" aria-label="${esc(aria)}">${inner}</span>`}</li>`;
    };
    const total = Route.totalKm(w), longest = Route.longest(w), streak = Route.streak(r, w, day);
    view.innerHTML = `
      <h1 class="title">📘 ${esc(t('tabPass'))}</h1>
      <p class="muted pass-hint">${esc(t('passHint'))}</p>
      <section class="pass-petja card">
        <div class="mascot pass-mascot">${App.mascot(g.length ? 'cheer' : 'idle')}</div>
        <div class="gear-list">
          <h2 class="sec">${esc(t('gearTitle'))}</h2>
          ${g.length ? `<ul class="gear on">${g.map((id) => `<li><span aria-hidden="true">${gearIcon(id)}</span> ${esc(gearName(id))}</li>`).join('')}</ul>` : `<p class="muted">${esc(t('gearNone'))}</p>`}
        </div>
        ${todo.length ? `<div class="gear-todo"><h3 class="gear-todo-h">${esc(t('gearTodo'))}</h3><ul class="gear todo">${todo.map((s) => `<li><span aria-hidden="true">${gearIcon(s.gear)}</span> ${esc(gearName(s.gear))} <small>${esc(t('gearAt', { town: label(s) }))}</small></li>`).join('')}</ul></div>` : ''}
      </section>
      <h2 class="sec">${esc(t('stampsTitle'))}</h2>
      <ul class="pass-stamps">${r.stops.map(stampOf).join('')}</ul>
      <ul class="totals">
        <li><b>${w.length}</b><span>${esc(t('totWalks'))}</span></li>
        <li><b>${esc(fmtKm(total))}</b><span>${esc(t('totKm'))}</span></li>
        <li><b>${esc(fmtKm(longest))} km</b><span>${esc(t('totLong'))}</span></li>
        <li><b>${streak}</b><span>${esc(t('totStreak'))}</span></li>
      </ul>
      <h2 class="sec">${esc(t('walksTitle'))}</h2>
      ${list.length ? `<ul class="walks">${list.map((x) => `<li class="walk-row${asking === x.id ? ' asking' : ''}" data-id="${x.id}">
        <span class="walk-day">${esc(shortDay(x.d))}</span><b class="walk-km">${esc(fmtKm(x.km))} km</b>
        ${asking === x.id
          ? `<span class="walk-ask" role="alert">${esc(t('delAsk'))}</span><span class="walk-ask-btns"><button type="button" class="btn small danger" data-act="delYes" data-id="${x.id}">${esc(t('delYes'))}</button><button type="button" class="btn small ghost" data-act="delNo">${esc(t('delNo'))}</button></span>`
          : `<button type="button" class="icon-btn walk-del" data-act="delAsk" data-id="${x.id}" aria-label="${esc(t('delLabel', { date: kindDate(x.d) }))}">🗑️</button>`}
      </li>`).join('')}</ul>` : `<p class="card muted no-walks">${esc(t('noWalks'))}</p>`}`;
  }
  routes.pass = { render: renderPass, tab: 'pass' };
  acts.delAsk = (el) => { asking = +el.dataset.id; renderPass(); view.querySelector('[data-act=delNo]')?.focus(); };
  acts.delNo = () => { const id = asking; asking = null; renderPass(); view.querySelector(`.walk-row[data-id="${id}"] .walk-del`)?.focus(); };
  acts.delYes = (el) => {
    const id = +el.dataset.id;
    asking = null;
    store.set('walks', Route.remove(walks(), id)); // the stamps stay (SPEC): only the list changes
    if (last && last.walk.id === id) last = null;
    renderPass();
    App.toast(t('deleted'), { pose: 'think' });
  };
  window.addEventListener('hashchange', () => { asking = null; });

  // ---------- your data (kit/backup.js): what a backup holds, in the player's words ----------
  Kit.backup.start({
    describe: (saved) => {
      const w = Array.isArray(saved.walks) ? saved.walks : [], total = fmtKm(Route.totalKm(w));
      const at0 = R() ? Route.reached(R(), w) : null;
      return [w.length ? (w.length === 1 ? t('bkWalk1', { km: total }) : t('bkWalks', { n: w.length, km: total })) : t('bkNone'),
        at0 && at0.n > 0 ? t('bkTown', { town: at0.name }) : t('bkPalma')];
    },
  });

  App.walk = { today, now, at, path, routeCard, place, stampSvg, scene, shareCard, walks, gearName, gearWith, gearIcon, fmtKm, kindDate, standAt };
})();
