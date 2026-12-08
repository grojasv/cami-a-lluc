// Camí a Lluc: the screens. Home (the route at night with Llum on it, where you are, the week, the big button), the log sheet,
// the result (Llum walks the stretch, stamps thump onto the page), the share cards, the Pasagüell and march mode.
// Every rule is in route.js (Route); this file only draws and stores. Llum's lines come from data/lines.json through App.say.
// "Today" is read through today() only: ?today=YYYY-MM-DD fixes it, on localhost only (the browser test uses it).
// March mode (the night itself) replaces home while Route.phase is 'march', or with ?march. App.walk exposes the pieces for tests.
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
    afterMarch: { es: '¡Hasta la próxima marcha!', ca: 'Fins a la pròxima marxa!', en: 'See you at the next walk!' },
    routeAria: { es: 'La ruta de Palma a Lluc. Llum está en {town}.', ca: 'La ruta de Palma a Lluc. Na Llum és a {town}.', en: 'The route from Palma to Lluc. Llum is at {town}.' },
    atPalma: { es: 'Estás en Palma, en la Plaça Güell', ca: 'Ets a Palma, a la Plaça Güell', en: 'You are in Palma, at Plaça Güell' },
    reachedTown: { es: 'Has llegado a {town}', ca: 'Has arribat a {town}', en: 'You have reached {town}' },
    firstTown: { es: 'Primer pueblo: {next}. Llegas con una caminata de {km} km.', ca: 'Primer poble: {next}. Hi arribes amb una caminada de {km} km.', en: 'First town: {next}. A {km} km walk gets you there.' },
    nextTown: { es: 'Siguiente pueblo: {next}. Llegas con una caminata de {km} km.', ca: 'Següent poble: {next}. Hi arribes amb una caminada de {km} km.', en: 'Next town: {next}. A {km} km walk gets you there.' },
    kindDate: { es: 'Sin prisa: hacia el {date}.', ca: 'Sense pressa: cap al {date}.', en: 'No rush: around {date}.' },
    lastNight: { es: 'Tienes todos los sellos de entreno: solo queda la noche de verdad.', ca: 'Tens tots els segells d’entrenament: només queda la nit de veritat.', en: 'Every training stamp is yours: only the real night is left.' },
    weekWalk1: { es: '1 caminata esta semana', ca: '1 caminada aquesta setmana', en: '1 walk this week' },
    weekWalkN: { es: '{n} caminatas esta semana', ca: '{n} caminades aquesta setmana', en: '{n} walks this week' },
    planPrompt: { es: '¿Cuándo sales a caminar?', ca: 'Quan surts a caminar?', en: 'When’s your next walk?' },
    planNext: { es: 'Próxima caminata', ca: 'Pròxima caminada', en: 'Next walk' },
    planChoose: { es: 'Elige un día', ca: 'Tria un dia', en: 'Pick a day' },
    planChange: { es: 'Cambiar día', ca: 'Canvia el dia', en: 'Change day' },
    planAfterWalk: { es: 'Planear otra caminata', ca: 'Planeja una altra caminada', en: 'Pick my next walk' },
    planTomorrow: { es: 'Mañana', ca: 'Demà', en: 'Tomorrow' },
    planRemove: { es: 'Quitar día', ca: 'Lleva el dia', en: 'Clear planned day' },
    planInvalid: { es: 'Elige un día entre hoy y la víspera de la marcha.', ca: 'Tria un dia entre avui i la vigília de la marxa.', en: 'Pick a day from today to the day before the march.' },
    planInvite: { es: 'Invitar', ca: 'Convida', en: 'Invite friends' },
    planIncoming: { es: 'Te invitan a caminar', ca: 'Et conviden a caminar', en: 'You’re invited for a walk' },
    planAccept: { es: 'Guardar este día', ca: 'Guarda aquest dia', en: 'Save this day' },
    planOwnDay: { es: 'Elegir otro día', ca: 'Tria un altre dia', en: 'Pick another day' },
    planDismiss: { es: 'Cerrar invitación', ca: 'Tanca la invitació', en: 'Dismiss invite' },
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
    save: { es: 'Guardar', ca: 'Guarda', en: 'Save' },
    // what the event is, by the countdown (a friend opening a shared link sees it first)
    eventLine: { es: 'De Palma a Lluc a pie: 45 km de noche', ca: 'De Palma a Lluc a peu: 45 km de nit', en: 'Palma to Lluc on foot: 45 km at night' },
    // the result
    doneWeekCount: { es: '{km} guardados · {count}', ca: '{km} guardats · {count}', en: '{km} saved · {count}' },
    donePastWalk: { es: '{km} guardados para el {date}.', ca: '{km} guardats per al {date}.', en: '{km} saved for {date}.' },
    doneStay: { es: 'Sigues en {town}. Para {next} hace falta una de {km} km.', ca: 'Encara ets a {town}. Per a {next} en cal una de {km} km.', en: 'Still in {town}. {next} takes a {km} km walk.' },
    doneStayLast: { es: 'Sigues en {town}. Solo queda la noche de verdad.', ca: 'Encara ets a {town}. Només queda la nit de veritat.', en: 'Still in {town}. Only the real night is left.' },
    onWay: { es: 'Allá voy, paso a paso…', ca: 'Allà vaig, passa a passa…', en: 'On my way, step by step…' },
    doneTown: { es: '¡Has llegado a {town}!', ca: 'Has arribat a {town}!', en: 'You made it to {town}!' },
    doneTowns: { es: '¡Has llegado a {town}! {n} sellos de golpe.', ca: 'Has arribat a {town}! {n} segells de cop.', en: 'You made it to {town}! {n} stamps at once.' },
    share: { es: 'Compartir', ca: 'Comparteix', en: 'Share' },
    done: { es: 'Listo', ca: 'Fet', en: 'Done' },
    // share cards
    shWalkTitle: { es: 'Entrenando para ir a Lluc', ca: 'Entrenant per anar a Lluc', en: 'Training for Lluc' },
    shToday: { es: 'hoy', ca: 'avui', en: 'today' },
    shYesterday: { es: 'ayer', ca: 'ahir', en: 'yesterday' },
    shOnDay: { es: 'el {day}', ca: 'el {day}', en: 'on {day}' },
    shWhere: { es: 'Llum ya está en {town}. Siguiente: {next}.', ca: 'Na Llum ja és a {town}. Següent: {next}.', en: 'Llum is at {town} now. Next: {next}.' },
    shStart: { es: 'Llum sale de Palma. Primer pueblo: {next}.', ca: 'Na Llum surt de Palma. Primer poble: {next}.', en: 'Llum sets off from Palma. First town: {next}.' },
    shLast: { es: 'Llum ya está en {town}. Solo queda la noche de verdad.', ca: 'Na Llum ja és a {town}. Només queda la nit de veritat.', en: 'Llum is at {town}. Only the real night is left.' },
    shDays: { es: 'Faltan {n} días para la marcha.', ca: 'Falten {n} dies per a la marxa.', en: '{n} days until the walk.' },
    shDays1: { es: 'Falta 1 día para la marcha.', ca: 'Falta 1 dia per a la marxa.', en: '1 day until the walk.' },
    shDare: { es: '¿Y tú, hasta dónde llegas?', ca: 'I tu, fins on arribes?', en: 'How far can you go?' },
    shTownTitle: { es: 'He llegado a {town}', ca: 'He arribat a {town}', en: 'I made it to {town}' },
    shJoin: { es: 'Entrena tú también con Llum: {url}', ca: 'Entrena tu també amb na Llum: {url}', en: 'Train with Llum too: {url}' },
    // the Pasagüell
    passHint: { es: 'Tu pasaporte del camino: un sello por pueblo.', ca: 'El teu passaport del camí: un segell per poble.', en: 'Your route passport: one stamp per town.' },
    stampsTitle: { es: 'Sellos', ca: 'Segells', en: 'Stamps' },
    marchNight: { es: 'la noche de la marcha', ca: 'la nit de la marxa', en: 'the night of the walk' },
    startStamp: { es: 'La salida', ca: 'La sortida', en: 'The start' },
    stampOn: { es: '{town}: sellado el {date}', ca: '{town}: segellat el {date}', en: '{town}: stamped on {date}' },
    stampOff: { es: '{town}: con una caminata de {km} km', ca: '{town}: amb una caminada de {km} km', en: '{town}: with a {km} km walk' },
    stampNight: { es: '{town}: la noche de la marcha', ca: '{town}: la nit de la marxa', en: '{town}: the night of the walk' },
    totWalks: { es: 'Caminatas', ca: 'Caminades', en: 'Walks' },
    totKm: { es: 'Km en total', ca: 'Km en total', en: 'Total km' },
    totLong: { es: 'La más larga', ca: 'La més llarga', en: 'Longest' },
    totStreak: { es: 'Semanas de racha', ca: 'Setmanes de ratxa', en: 'Weeks in a row' },
    walksTitle: { es: 'Tus caminatas', ca: 'Les teves caminades', en: 'Your walks' },
    noWalks: { es: 'Todavía no hay ninguna. La primera está a un toque, en Camí.', ca: 'Encara no n’hi ha cap. La primera és a un toc, a Camí.', en: 'None yet. The first one is a tap away, on Camí.' },
    delLabel: { es: 'Borrar la caminata del {date}', ca: 'Esborra la caminada del {date}', en: 'Delete the walk from {date}' },
    delAsk: { es: '¿Borrar esta caminata? Los sellos se quedan.', ca: 'Vols esborrar aquesta caminada? Els segells es queden.', en: 'Delete this walk? Your stamps stay.' },
    delYes: { es: 'Sí, borrar', ca: 'Sí, esborra', en: 'Yes, delete' },
    delNo: { es: 'No, déjala', ca: 'No, deixa-la', en: 'No, keep it' },
    deleted: { es: 'Caminata borrada. Los sellos siguen en su sitio.', ca: 'Caminada esborrada. Els segells segueixen al seu lloc.', en: 'Walk deleted. Your stamps stay where they are.' },
    // what a backup holds (kit/backup.js)
    bkWalks: { es: '{n} caminatas, {km} km en total', ca: '{n} caminades, {km} km en total', en: '{n} walks, {km} km in total' },
    bkWalk1: { es: '1 caminata, {km} km', ca: '1 caminada, {km} km', en: '1 walk, {km} km' },
    bkNone: { es: 'Ninguna caminata todavía', ca: 'Cap caminada encara', en: 'No walks yet' },
    bkTown: { es: 'Llum ha llegado a {town}', ca: 'Na Llum ha arribat a {town}', en: 'Llum has reached {town}' },
    bkPalma: { es: 'Llum aún está en Palma', ca: 'Na Llum encara és a Palma', en: 'Llum is still in Palma' },
    skip: { es: 'Saltar', ca: 'Salta', en: 'Skip' },
    shFromPalma: { es: 'desde Palma', ca: 'des de Palma', en: 'from Palma' },
    // march mode: the night itself
    marchPill: { es: 'La noche de la marcha', ca: 'La nit de la marxa', en: 'The night of the walk' },
    marchAt: { es: 'Estoy en {town}', ca: 'Som a {town}', en: 'I am at {town}' },
    marchAtStart: { es: 'Estoy en la Plaça Güell', ca: 'Som a la Plaça Güell', en: 'I am at Plaça Güell' },
    marchBtnHint: { es: 'Toca al llegar: se guarda la hora.', ca: 'Toca en arribar: es guarda l’hora.', en: 'Tap when you get there: the time is saved.' },
    marchOther: { es: 'Estoy en otra parada', ca: 'Som a una altra parada', en: 'I am at another stop' },
    otherTitle: { es: '¿En qué parada estás?', ca: 'A quina parada ets?', en: 'Which stop are you at?' },
    otherHint: { es: 'Las paradas que te saltes se quedan sin sellar.', ca: 'Les parades que et botis queden sense segell.', en: 'Any stop you skip stays unstamped.' },
    notStamped: { es: 'sin sellar', ca: 'sense segell', en: 'not stamped' },
    rehearsalPill: { es: 'Ensayo de la noche', ca: 'Assaig de la nit', en: 'Night rehearsal' },
    rehearsalHint: { es: 'Es un ensayo: nada de esto se guarda para la noche.', ca: 'És un assaig: res d’això es guarda per a la nit.', en: 'Just a rehearsal: nothing here is kept for the night.' },
    undoBtn: { es: 'Deshacer: {town}', ca: 'Desfés: {town}', en: 'Undo: {town}' },
    undone: { es: 'Hecho: {town} vuelve a estar sin sellar.', ca: 'Fet: {town} torna a estar sense segell.', en: 'Done: {town} is unstamped again.' },
    mwStart: { es: 'A punto de salir', ca: 'A punt de sortir', en: 'About to set off' },
    mwGoing: { es: 'En marcha', ca: 'En marxa', en: 'On the way' },
    mwFirst: { es: 'Primera mitad', ca: 'Primera meitat', en: 'First half' },
    mwHalf: { es: 'Más de la mitad', ca: 'Més de la meitat', en: 'Past halfway' },
    mwClimb: { es: 'Solo queda la subida', ca: 'Només queda la pujada', en: 'Only the climb is left' },
    mwLast: { es: 'La recta final', ca: 'La recta final', en: 'The home stretch' },
    mwDone: { es: '¡En Lluc!', ca: 'A Lluc!', en: 'At Lluc!' },
    kmWalked: { es: 'caminados', ca: 'caminats', en: 'walked' },
    kmLeft: { es: 'hasta Lluc', ca: 'fins a Lluc', en: 'to Lluc' },
    marchNext: { es: 'Siguiente: {next}, a {km} km.', ca: 'Següent: {next}, a {km} km.', en: 'Next: {next}, {km} km on.' },
    marchNextStart: { es: 'Lo primero: sellar la salida en la Plaça Güell.', ca: 'El primer: segellar la sortida a la Plaça Güell.', en: 'First: stamp the start at Plaça Güell.' },
    tonight: { es: 'Esta noche', ca: 'Aquesta nit', en: 'Tonight' },
    tonightNone: { es: 'Aún no hay sellos. El primero, en la salida.', ca: 'Encara no hi ha segells. El primer, a la sortida.', en: 'No stamps yet. The first one is at the start.' },
    shareStop: { es: 'Compartir: {town} a las {time}', ca: 'Comparteix: {town} a les {time}', en: 'Share: {town} at {time}' },
    shAtTitle: { es: 'Ya estoy en {town}', ca: 'Ja som a {town}', en: 'I am at {town} now' },
    shStartTitle: { es: '¡Salgo hacia Lluc!', ca: 'Surt cap a Lluc!', en: 'Off to Lluc!' },
    shStartLabel: { es: 'salida desde la Plaça Güell', ca: 'sortida des de la Plaça Güell', en: 'setting off from Plaça Güell' },
    shAtTime: { es: 'A las {time}, de noche y a pie.', ca: 'A les {time}, de nit i a peu.', en: 'At {time}, at night, on foot.' },
    shLeft: { es: 'Faltan {km} km para Lluc.', ca: 'Falten {km} km per a Lluc.', en: '{km} km to go to Lluc.' },
    shTonight: { es: 'Esta noche camino de Palma a Lluc.', ca: 'Aquesta nit camín de Palma a Lluc.', en: 'Tonight I walk from Palma to Lluc.' },
    llucTitle: { es: '¡He llegado a Lluc!', ca: 'He arribat a Lluc!', en: 'I made it to Lluc!' },
    llucFrom: { es: 'de Palma a Lluc', ca: 'de Palma a Lluc', en: 'from Palma to Lluc' },
    llucKm: { es: '{km} km a pie, toda la noche.', ca: '{km} km a peu, tota la nit.', en: '{km} km on foot, all night long.' },
    dur: { es: '{h} h {m} min', ca: '{h} h {m} min', en: '{h} h {m} min' },
    durMin: { es: '{m} min', ca: '{m} min', en: '{m} min' },
    keepTitle: { es: '¡Llegaste a Lluc!', ca: 'Vas arribar a Lluc!', en: 'You made it to Lluc!' },
    keepsake: { es: 'El {date} fuiste a pie de Palma a Lluc en {time}.', ca: 'El {date} vas anar a peu de Palma a Lluc en {time}.', en: 'On {date} you walked from Palma to Lluc in {time}.' },
    // a friend's challenge (?reto=<town>): a faint Llum waits at that town until a walk gets there
    retoWaits: { es: 'Alguien te espera en {town}', ca: 'Algú t’espera a {town}', en: 'Someone is waiting for you in {town}' },
    doneCaught: { es: '¡Has alcanzado a quien te esperaba en {town}!', ca: 'Has atrapat qui t’esperava a {town}!', en: 'You caught up with the friend waiting in {town}!' },
    shCaughtTitle: { es: '¡Te he alcanzado en {town}!', ca: 'T’he atrapat a {town}!', en: 'I caught up with you in {town}!' },
    // a walk invitation, and a tick in the log sheet
    invTitle: { es: '¿Caminamos juntos?', ca: 'Caminam plegats?', en: 'Fancy a walk?' },
    invFlexible: { es: '¿No te va bien? Elige otro día.', ca: 'No et va bé? Tria un altre dia.', en: 'Busy that day? Pick your own.' },
    invLink: { es: 'Guarda el día o elige otro: {url}', ca: 'Guarda el dia o tria’n un altre: {url}', en: 'Save the day or choose another: {url}' },
    groupTick: { es: 'En grupo', ca: 'En grup', en: 'With the group' },
    groupWalk: { es: 'en grupo', ca: 'en grup', en: 'with the group' },
    shWalkTitleG: { es: 'Entrenando juntos para ir a Lluc', ca: 'Entrenant plegats per anar a Lluc', en: 'Training together for Lluc' },
    keepPartial: { es:'La noche de la marcha llegaste hasta {town}: {km} km. ¡Qué noche!', ca: 'La nit de la marxa vas arribar fins a {town}: {km} km. Quina nit!', en: 'On the night of the walk you got to {town}: {km} km. What a night!' },
  });

  // ---------- data, storage, today ----------
  App.need('route', { march: '2027-08-07', start: '23:00', total: 45, stops: [{ n: 0, id: 'palma', name: 'Palma, Plaça Güell', km: 0, alt: 29, goal: 8 }], profile: [[0, 29], [45, 495]] });
  const R = () => data.route;
  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const params = new URLSearchParams(location.search);
  // ?today=YYYY-MM-DD fixes the day (the real time of day goes on); ?today=YYYY-MM-DDTHH:MM fixes the clock too, which then runs on
  // from the moment the page opened (march mode and its stamps in tests). Localhost only.
  const fixed = (() => {
    const m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(params.get('today') || '');
    return LOCAL && m && Route.isDay(m[1]) && (m[2] === undefined || (+m[2] < 24 && +m[3] < 60)) ? { day: m[1], h: m[2] === undefined ? null : +m[2], min: +m[3] || 0 } : null;
  })();
  const opened = Date.now();
  // Now as a Date, and today as 'YYYY-MM-DD'.
  const now = () => {
    const d = new Date();
    if (!fixed) return d;
    const [y, m, dd] = fixed.day.split('-').map(Number);
    return fixed.h === null ? new Date(y, m - 1, dd, d.getHours(), d.getMinutes()) : new Date(new Date(y, m - 1, dd, fixed.h, fixed.min).getTime() + (d.getTime() - opened));
  };
  const today = () => isoDay(now());
  const FORCE_MARCH = params.has('march'); // ?march: march mode on any day and any host (to try it before the night)
  const plannedDay = () => Route.planDay(R(), store.get('walkPlan', null), today());
  const incomingDay = () => Route.planDay(R(), new URLSearchParams(location.search).get('walk'), today());
  const walks = () => { const w = store.get('walks', []); return Array.isArray(w) ? w : []; };
  // ?march outside the march window is a rehearsal: its stamps live in memory only (gone on reload) and never touch marchLog,
  // so trying it in December never spoils the real night. The real log only ever counts the stamps inside the window.
  const rehearsing = () => Route.rehearsal(R(), now(), FORCE_MARCH);
  let rehearsalLog = {};
  const realLog = () => Route.nightLog(R(), store.get('marchLog', {}));
  const marchLog = () => (rehearsing() ? Route.nightLog(R(), rehearsalLog, true) : realLog());
  const setMarchLog = (log) => { if (rehearsing()) rehearsalLog = log; else store.set('marchLog', log); };
  const marchState = (log) => Route.marchState(R(), log, rehearsing());
  if (!store.get('since')) store.set('since', today()); // the first open: Llum gets sleepy a week after it with no walk

  // ---------- a friend's challenge: ?reto=<town> ----------
  // Every training card's link carries the sender's town. Opening it keeps the challenge (`reto`: one town, the furthest still
  // ahead of you) and takes the parameter off the address at once, so a reload, the installed app or a link shared on from
  // here never carries it by accident. It is weighed once the route has loaded (the first render), against your own walks.
  let retoIn = params.get('reto');
  if (retoIn !== null) {
    const q = new URLSearchParams(location.search);
    q.delete('reto');
    history.replaceState(history.state, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
  }
  function absorbReto() {
    if (retoIn === null || !R() || R().stops.length < 3) return; // the route not loaded yet
    const keep = Route.keepChallenge(R(), store.get('reto', null), retoIn, walks());
    retoIn = null;
    if (keep) store.set('reto', keep); else store.del('reto');
  }
  // The challenge to show: a town still ahead of you, or null.
  const activeReto = () => { const id = store.get('reto', null); return id && !Route.caught(R(), id, walks()) ? Route.challengeStop(R(), id) : null; };
  // The app's link with your own town as a challenge (nothing while you are in Palma).
  const retoLink = (url, w = walks()) => {
    const id = Route.challengeOf(R(), w);
    try { const u = new URL(url); if (id) u.searchParams.set('reto', id); return u.href; } catch (e) { return url; }
  };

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

  // ---------- Llum's lines: a pool that is missing (data/lines.json still being written) falls back, never throws ----------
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
  // What Llum says when tapped: how near the next town is, the night walk, the streak, or the mood.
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
    play('jingle'); // Llum's own jingle; the line waits for it
    if (mode() !== 'training') { talk(marchLog().lluc ? ['lluc', 'march'] : ['march'], null, { pose: 'cheer' }); return; } // the night: lines for the night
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
  // The bubble's tail (--kit-tail-at) points down at Llum: her x on the chart, which is as wide as the bubble above it (the kit keeps the tail clear of the corners).
  const tailAt = (x) => `${r2(x)}%`;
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
  const standAt = (w) => Math.min(Route.longest(w), lastTraining()); // where Llum stands: training never goes past Caimari
  // A few stars in fixed places (the same every time), the brightest ones twinkle.
  const STARS = [[8, 10, 2], [17, 24, 1], [26, 8, 1.5], [35, 18, 1], [44, 6, 2], [52, 27, 1], [63, 14, 1.5], [71, 5, 1], [79, 20, 2], [88, 9, 1], [94, 26, 1.5],
    [12, 38, 1], [31, 34, 1], [48, 40, 1.5], [58, 36, 1], [22, 48, 1], [40, 52, 1], [67, 44, 1]];
  // Llum on the chart: a tap makes her talk (home), or a plain drawing that walks (the result).
  function walker({ k, pose, tap }) {
    const p = at(k), svg = window.Mascot ? Mascot.svg(pose) : '';
    const style = `--x:${r2(p.x)}%;--y:${r2(p.y)}%`;
    return tap
      ? `<button type="button" class="mascot walker" id="heroMascot" data-act="mascot" aria-label="${esc(t('mascotLabel'))}" style="${style}">${svg}</button>`
      : `<div class="mascot walker" id="walker" style="${style}">${svg}</div>`;
  }
  // Llum's room for the walk ahead: hidden copies of her at the highest point of the stretch from k0 to k1, in the poses she walks
  // and arrives in, so the card takes all the sky she will need before she moves (app.js, clearBubble) and never grows under her.
  function ahead([k0, k1]) {
    const k = [k0, k1, ...R().profile.map(([km]) => km).filter((km) => km > k0 && km < k1)].reduce((a, b) => (at(b).y < at(a).y ? b : a));
    const p = at(k), svg = (pose) => (window.Mascot ? Mascot.svg(pose) : '');
    return ['walk', 'cheer'].map((pose) => `<div class="mascot walker ghost" aria-hidden="true" style="--x:${r2(p.x)}%;--y:${r2(p.y)}%">${svg(pose)}</div>`).join('');
  }
  // The route card: the night sky (with no moon of its own: Llum is the moon), the profile (the stretch reached in yellow, Lluc in sunrise orange), the stops, a few labels,
  // and Llum standing on the line at k km. march: { last, next } (Route.marchState) draws the night instead: every stop is real,
  // the yellow stretch is what has been walked tonight, and sunrise: true paints the dawn over Lluc.
  // ghost: a stop where a faint second Llum waits (a friend's challenge): drawn under Llum, never tappable, eyes still.
  function routeCard({ k, pose = 'idle', tap = true, pill = '', sub = '', march = null, sunrise = false, to = null, ghost = null }) {
    const r = R(), tr = Route.training(r), end = r.stops[r.stops.length - 1], lastT = lastTraining();
    const at0 = march ? march.last || r.stops[0] : Route.reached(r, k);
    const nx = march ? march.next : tr[tr.indexOf(at0) + 1] || null;
    const upTo = march ? (march.last ? march.last.n : -1) : at0.n, stopAt = march ? r.total : lastT;
    const dots = r.stops.map((s) => {
      const q = at(s.km);
      const cls = march
        ? `${s.n <= upTo ? 'on' : nx && s.n === nx.n ? 'next' : ''}${s === end ? ' lluc' : ''}`
        : s.march ? (s === end ? 'lluc' : 'night') : s.n <= at0.n ? 'on' : nx && s.n === nx.n ? 'next' : '';
      return `<i class="stop ${cls}" style="left:${r2(q.x)}%;top:${r2(q.y)}%"></i>`;
    }).join('');
    // Labels: row 1 the start and the stop reached (yellow), row 2 the next one; Lluc by its dot. Few, so they stay legible.
    const lab = (s, row, cls = '') => `<span class="rl r${row} ${cls}${xAt(s.km) < 24 ? ' edge' : ''}" style="left:${r2(xAt(s.km))}%">${esc(label(s))}</span>`;
    const start = r.stops[0];
    const startOn = !march || upTo >= 0 ? 'on' : '';
    const labels = [
      at0.n === 0 ? lab(start, 1, startOn) : (xAt(at0.km) - xAt(0) >= 20 ? lab(start, 1) : '') + (at0 === end ? '' : lab(at0, 1, 'on')),
      nx && nx !== end && nx !== at0 ? lab(nx, 2) : '',
    ].join('');
    const lq = at(end.km);
    return `<div class="route-card${march ? ' march' : ''}${sunrise ? ' sunrise' : ''}" data-end="${stopAt}">
      <div class="sky" aria-hidden="true">${STARS.map(([x, y, s], i) => `<i class="star${i % 4 ? '' : ' tw'}" style="left:${x}%;top:${y}%;--s:${s}px;--d:${(i % 5) * 0.7}s"></i>`).join('')}<i class="dawn"></i>${sunrise ? '<i class="sun"></i>' : ''}</div>
      <div class="chart" role="img" aria-label="${esc([sub, t('routeAria', { town: townOf(at0) })].filter(Boolean).join('. '))}">
        ${pill ? `<span class="count-pill">${sunrise ? '🌅' : '🌙'} ${esc(pill)}</span>` : ''}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="hill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="hill-a"/><stop offset="1" class="hill-b"/></linearGradient>
            <linearGradient id="dawnLine" x1="0" x2="1" y1="0" y2="0"><stop offset="0" class="dl-a"/><stop offset="1" class="dl-b"/></linearGradient></defs>
          <path class="hill" d="${path(0, r.total)} L${r2(xAt(r.total))} 100 L${r2(xAt(0))} 100 Z"/>
          <path class="todo" d="${path(k, stopAt)}" vector-effect="non-scaling-stroke"/>
          ${march ? '' : `<path class="night-line" d="${path(lastT, r.total)}" vector-effect="non-scaling-stroke"/>`}
          <path class="reached" id="donePath" d="${path(0, k)}" vector-effect="non-scaling-stroke"/>
        </svg>
        ${dots}
        <span class="rl lluc-l" style="left:${r2(lq.x)}%;top:${r2(lq.y)}%">${esc(label(end))}</span>
        ${ghost && window.Mascot ? `<div class="ghost-llum" aria-hidden="true" style="--x:${r2(at(ghost.km).x)}%;--y:${r2(at(ghost.km).y)}%">${Mascot.svg('idle')}</div>` : ''}
        ${walker({ k, pose, tap })}${to != null && to > k ? ahead([k, to]) : ''}
      </div>
      <div class="route-labels" aria-hidden="true">${labels}</div>
      ${sub ? `<p class="event-line" aria-hidden="true">${esc(sub)}</p>` : ''}
      ${ghost ? `<p class="reto-line" id="retoLine"><span class="reto-ic" aria-hidden="true">${window.Mascot ? Mascot.head('idle') : ''}</span><span>${rich('retoWaits', { town: B(ghost.name) })}</span></p>` : ''}
    </div>`;
  }
  // Moves Llum (and the end of the yellow stretch) to k km.
  function place(card, k) {
    const w = card.querySelector('.walker'), p = at(k), d = card.querySelector('#donePath'), todo = card.querySelector('.todo');
    if (w) { w.style.setProperty('--x', `${r2(p.x)}%`); w.style.setProperty('--y', `${r2(p.y)}%`); }
    if (d) d.setAttribute('d', path(0, k));
    if (todo) todo.setAttribute('d', path(k, +card.dataset.end || lastTraining()));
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
  // On screen an inked stamp takes its colour from the page (--ink-N: darker at dawn, bright at night); card: true (the share
  // card, always night blue) writes the bright ink itself.
  function stampSvg(s, { state = 'on', day = '', size, sub: subText = '', card = false } = {}) {
    const ink = state === 'on' && card ? INKS[s.n % INKS.length] : 'currentColor';
    const name = s.n === 0 ? 'Palma' : s.name, ls = splitName(name), fs = ls.some((x) => x.length > 11) ? 12.5 : 14;
    const sub = subText || (state === 'on' ? (day ? fmtDay(day, { day: 'numeric', month: 'short' }) : t('startStamp')) : state === 'night' ? t('marchNight') : `${fmtKm(s.km)} km`);
    const subLs = sub.length > 14 ? splitName(sub) : [sub];
    const y0 = 54 - (ls.length - 1) * 8 - (subLs.length - 1) * 5;
    const dash = state === 'on' ? '' : ' stroke-dasharray="5 5"';
    return `<svg class="stamp-svg ${state}${state === 'on' ? ` ink-${s.n % INKS.length}` : ''}" viewBox="0 0 120 120"${size ? ` width="${size}" height="${size}"` : ''} aria-hidden="true">
      <g fill="none" stroke="${ink}"${dash}><circle cx="60" cy="60" r="55" stroke-width="4"/><circle cx="60" cy="60" r="46" stroke-width="1.5"/></g>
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
  // Two little coral boots mark a group walk.
  const BOOT = (x) => `<g transform="translate(${x} 0)"><path d="M2.2 1.6q0-.9.9-.9h5.6q.9 0 .9.9v5.5l1.4.4c2.6.8 4 2 4 3.6v1.2H2.2z" fill="#ff8a6b"/><rect x="1.6" y="12" width="13.8" height="2.8" rx="1.3" fill="#7a2e1d"/>
    <path d="M8.6 3.7H5.6M8.6 6H5.6" stroke="#fff3e6" stroke-width="1.1" stroke-linecap="round"/></g>`;
  const BOOTS = `<svg class="boots" viewBox="0 0 32 15" aria-hidden="true">${BOOT(0)}${BOOT(16)}</svg>`;
  const cap = (x) => x.charAt(0).toLocaleUpperCase(Kit.locale(App.lang)) + x.slice(1);
  function whereBlock(p) {
    const r = R(), at0 = p.stop, nx = p.next;
    const title = at0.n === 0 ? esc(t('atPalma')) : rich('reachedTown', { town: B(at0.name) });
    let sub;
    if (!nx) sub = esc(t('lastNight'));
    else {
      const date = Route.targetDate(r, nx, today());
      sub = `${rich(at0.n === 0 ? 'firstTown' : 'nextTown', { next: B(nx.name), km: fmtKm(nx.km) })}${date ? ` <span class="kind">${esc(t('kindDate', { date: kindDate(date) }))}</span>` : ''}`;
    }
    return `<section class="where card"><h2 class="where-title"><span class="where-ic" aria-hidden="true">🌙</span> <span>${title}</span></h2><p class="where-next">${sub}</p></section>`;
  }

  const weekCount = (w, day) => {
    const n = Route.weekWalks(w, day);
    return t(n === 1 ? 'weekWalk1' : 'weekWalkN', { n });
  };

  function weekBlock(w, day, training) {
    const plan = training && plannedDay(), invite = training && incomingDay();
    return `<section class="week card">
      <p class="week-state">${esc(weekCount(w, day))}</p>
      ${invite ? `<div class="plan-row"><h2>${esc(t('planIncoming'))} <span>${esc(cap(kindDate(invite)))}</span></h2>
        <button type="button" class="plan-dismiss" data-act="dismissInvite" aria-label="${esc(t('planDismiss'))}">×</button></div>
        <div class="plan-actions"><button type="button" class="plan-link" id="acceptInvite" data-act="acceptInvite">${esc(t('planAccept'))}</button>
        <button type="button" class="plan-link" data-act="planWalk">${esc(t('planOwnDay'))}</button></div>`
        : training ? `<div class="plan-row"><h2>${plan ? `${esc(t('planNext'))} <span>${esc(cap(kindDate(plan)))}</span>` : esc(t('planPrompt'))}</h2>
        <div class="plan-actions"><button type="button" class="plan-link" id="planBtn" data-act="planWalk">${esc(t(plan ? 'planChange' : 'planChoose'))}</button>
        ${plan ? `<button type="button" class="plan-link invite-link" id="inviteBtn" data-act="inviteWalk">${BOOTS}${esc(t('planInvite'))}</button>` : ''}</div></div>` : ''}
    </section>`;
  }

  function clearInvite() {
    const url = new URL(location.href);
    if (!url.searchParams.has('walk')) return;
    url.searchParams.delete('walk');
    history.replaceState(history.state, '', url.href);
  }

  function setPlan(day) {
    if (day) store.set('walkPlan', day);
    else store.del('walkPlan');
    clearInvite();
    if (day && location.hash === '#/done') {
      location.hash = '#/';
      return;
    }
    App.route();
    view.querySelector('#planBtn, #donePlan')?.focus({ preventScroll: true });
  }

  acts.dismissInvite = () => {
    clearInvite();
    App.route();
    view.querySelector('#planBtn')?.focus({ preventScroll: true });
  };
  acts.acceptInvite = () => {
    const day = incomingDay();
    if (day) setPlan(day);
  };
  acts.planWalk = () => {
    const day = today(), max = Route.addDays(R().march, -1), plan = plannedDay(), invite = incomingDay();
    if (FORCE_MARCH || day > max) return;
    const tomorrow = Route.addDays(day, 1);
    const sheet = Kit.sheet.open({
      title: t(invite ? 'planOwnDay' : 'planChoose'),
      className: 'plan-sheet',
      body: `<form class="plan-form" novalidate>
        <div class="chips">
          <button type="button" class="chip" data-plan="${day}">${esc(t('today'))}</button>
          ${tomorrow <= max ? `<button type="button" class="chip" data-plan="${tomorrow}">${esc(t('planTomorrow'))}</button>` : ''}
        </div>
        <label class="day-pick"><span>${esc(t('otherDay'))}</span>
          <input type="date" id="planDate" min="${day}" max="${max}" value="${plan || ''}" aria-describedby="planMessage"></label>
        <p class="km-msg" id="planMessage" role="alert" hidden>${esc(t('planInvalid'))}</p>
        <button type="submit" class="btn go-btn" id="savePlan">${esc(t('save'))}</button>
        ${plan && !invite ? `<button type="button" class="plan-link" id="clearPlan">${esc(t('planRemove'))}</button>` : ''}
      </form>`,
    });
    const input = sheet.body.querySelector('#planDate'), message = sheet.body.querySelector('#planMessage');
    const choose = (value) => {
      const next = Route.planDay(R(), value, today());
      if (!next) { message.hidden = false; input.focus(); return; }
      sheet.close();
      setPlan(next);
    };
    sheet.body.querySelectorAll('[data-plan]').forEach((btn) => btn.addEventListener('click', () => choose(btn.dataset.plan)));
    sheet.body.querySelector('#clearPlan')?.addEventListener('click', () => { sheet.close(); setPlan(null); });
    input.addEventListener('input', () => { message.hidden = true; });
    sheet.body.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); choose(input.value); });
  };

  // Home is the night itself while the march is on (or with ?march), the finished route once Lluc is stamped and the night is
  // over, and the training look otherwise (also after a night with no stamps, or a night that stopped before Lluc).
  function mode() {
    const ph = Route.phase(R(), now());
    if (FORCE_MARCH || ph === 'march') return 'march';
    return ph === 'after' && marchLog().lluc ? 'finished' : 'training';
  }
  // The event line (what this is, one line at the foot of the route card) shows while Llum is in the first stretch (Palma, Pont d'Inca):
  // that is when a newcomer reads it, and the screen has room for it.
  const EVENT_KM = 7.9; // Palma and Pont d'Inca
  function renderHome() {
    homeKey = keyNow();
    const md = mode();
    if (md === 'march') return renderMarch();
    if (md === 'finished') return renderFinished();
    absorbReto();
    const r = R(), w = walks(), day = today(), p = Route.progress(r, w), { m, pose } = mood();
    const k = standAt(w), reto = activeReto();
    const log = marchLog(), ms = marchState(log);
    const partial = Route.phase(r, now()) === 'after' && ms.last ? `<p class="keep-line card"><span aria-hidden="true">🌙</span> ${rich('keepPartial', { town: B(townOf(ms.last)), km: fmtKm(ms.last.km) })}</p>` : '';
    view.innerHTML = `
      <section class="hero home">
        <p class="bubble kit-bubble" data-tail="bottom" id="bubble" style="--kit-tail-at:${tailAt(at(k).x)}">${esc(lineFor(w.length ? [m, 'hello'] : ['hello']))}</p>
        ${routeCard({ k, pose, pill: countdown(), sub: Route.phase(r, now()) === 'training' && k <= EVENT_KM ? t('eventLine') : '', ghost: reto })}
      </section>
      ${weekBlock(w, day, Route.phase(r, now()) === 'training' && day < r.march)}
      <button type="button" class="btn go-btn" id="logBtn" data-act="log"><span aria-hidden="true">👣</span> ${esc(t('logBtn'))}</button>
      ${partial}${whereBlock(p)}
      ${App.newsCard()}
      ${App.homeCards.map((f) => f()).join('')}`;
  }
  routes.home = { render: renderHome, tab: 'home' };
  tabs[0].icon = '🌙';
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
        <label class="group-tick"><input type="checkbox" id="groupIn"> ${BOOTS}<span>${esc(t('groupTick'))}</span></label>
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
      if (!save(k, d, box.querySelector('#groupIn').checked)) { say('kmBad'); return; }
      saving = true;
      sheet.close();
      if (history.state && history.state.logSheet) history.replaceState(null, '', '#/done'); // the result takes the sheet's place in history
      else history.pushState(null, '', '#/done');
      App.route();
    });
  }

  // ---------- saving a walk ----------
  let last = null; // the walk just saved, for the result screen (kept while the app is open)
  function save(km, d, g = false) {
    absorbReto();
    const r = R(), before = walks(), day = today();
    const res = Route.add(before, { d, km, g }, day, store.get('walkId', 0));
    if (!res) return false;
    // A friend's challenge reached (or passed) by this walk: celebrated once, then gone for good (deleting walks never brings it back).
    const reto = store.get('reto', null);
    const caught = reto && !Route.caught(r, reto, before) && Route.caught(r, reto, res.walks) ? Route.challengeStop(r, reto) : null;
    if (reto && !Route.keepChallenge(r, reto, null, res.walks)) store.del('reto');
    store.set('walks', res.walks);
    store.set('walkId', res.id);
    store.set('stamps', Route.stamps(r, res.walks, store.get('stamps', {}) || {}));
    const walk = res.walks[res.walks.length - 1];
    if (walk.d === plannedDay()) store.del('walkPlan');
    last = { walk, before, after: res.walks, fresh: Route.fresh(r, before, res.walks), shown: false, caught };
    last.pools = caught ? ['caught', 'town', 'logged'] : last.fresh.length ? ['town', 'logged'] : ['logged'];
    last.vars = caught ? { name: caught.name } : last.fresh.length ? { name: last.fresh[last.fresh.length - 1].name } : null;
    // Llum's line is picked once (its pool and place in it) and said in the language on screen, so a language switch follows.
    const pool = firstPool(last.pools), list = pool && data.lines[pool];
    last.pick = pool ? { pool, i: Math.floor(Math.random() * ((list[App.lang] || list.es).length)) } : null;
    return true;
  }
  // The result's line in the language on screen (the pools have the same number of lines in every language).
  function resultLine(L) {
    if (!L.pick) return t('hello');
    const list = data.lines[L.pick.pool], pool = (list[App.lang] && list[App.lang].length ? list[App.lang] : list.es);
    return Kit.fill(pool[L.pick.i % pool.length], L.vars);
  }

  // The bottom nav's height, for what must stay above it (the result's buttons): it grows with the player's text size.
  const navEl = $('nav');
  if (navEl && window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--nav-h', `${navEl.offsetHeight}px`)).observe(navEl);

  // ---------- the result ----------
  // A show that can be cut short: stage.sleep(ms) waits (0 with reduced motion), stage.skip() ends every wait at once, so the
  // rest of the show runs straight to the same end state. A tap anywhere on the screen (or the Saltar button) skips.
  function stage() {
    const st = { skipped: false, waits: new Set() };
    st.sleep = (ms) => (calm() || st.skipped ? Promise.resolve() : new Promise((ok) => {
      const w = () => { clearTimeout(tm); st.waits.delete(w); ok(); };
      const tm = setTimeout(w, ms);
      st.waits.add(w);
    }));
    st.skip = () => { if (st.skipped) return; st.skipped = true; [...st.waits].forEach((w) => w()); };
    st.quiet = () => calm() || st.skipped; // no thumps, steps or bursts once skipped
    return st;
  }
  let showing = null; // the show on screen, for the skip control
  const hideToast = () => { const el = $('toast'); if (el) el.hidden = true; };
  acts.skip = () => showing?.skip();
  view.addEventListener('click', (e) => { if (showing && !e.target.closest('a, button, input, [data-act]')) showing.skip(); });
  // The bubble keeps the height of the line Llum says on arrival (or of the one it shows, if longer), so nothing under it moves then.
  function holdBubble(next) {
    const b = $('bubble');
    if (!b) return;
    const was = b.textContent, h0 = b.offsetHeight;
    b.textContent = next;
    const h1 = b.offsetHeight;
    b.textContent = was;
    b.style.minHeight = `${Math.max(h0, h1)}px`;
  }
  const skipBtn = (cls = '') => `<button type="button" class="skip-btn ${cls}" id="skipBtn" data-act="skip">${esc(t('skip'))} <span aria-hidden="true">⏭</span></button>`;
  // Llum walks from k0 to k1 km on the card with small steps (none with reduced motion or once skipped).
  async function walkAlong(card, k0, k1, st, alive) {
    if (k1 <= k0 || st.quiet()) return;
    await st.sleep(350);
    await new Promise((done) => {
      const ms = Math.max(900, Math.min(2600, (k1 - k0) * 140)), t0 = performance.now();
      let step = 0;
      const frame = (tm) => {
        if (!alive()) return done();
        const f = st.skipped ? 1 : Math.min(1, (tm - t0) / ms), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        place(card, k0 + (k1 - k0) * e);
        if (tm - t0 > step * 330 && f < 0.95) { step++; play('pop', { again: true, vibrate: false, gain: 0.35 }); } // small steps
        if (f < 1) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
  }
  // The week's line, with the km just saved: a week won this week says the streak; a past week won says only that week.
  function weekText(L) {
    const km = B(`${fmtKm(L.walk.km)}\u00a0km`), day = today();
    if (Route.weekStart(L.walk.d) === Route.weekStart(day)) {
      return rich('doneWeekCount', { km, count: weekCount(L.after, day) });
    }
    return rich('donePastWalk', { km, date: kindDate(L.walk.d) });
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
    // While Llum walks, the bubble says she is on her way; the line for the arrival waits until she gets there.
    view.innerHTML = `
      <section class="hero result">
        <p class="bubble kit-bubble${anim ? ' on-way' : ''}" data-tail="bottom" id="bubble" style="--kit-tail-at:${tailAt(at(anim ? k0 : k1).x)}">${esc(anim ? t('onWay') : resultLine(L))}</p>
        ${routeCard({ k: anim ? k0 : k1, pose: anim ? 'walk' : 'cheer', tap: false, to: anim ? k1 : null })}
      </section>
      <ul class="done-lines">
        <li class="dl dl-week${anim ? ' pending' : ''}" id="dlWeek"><span class="dl-ic" aria-hidden="true">👟</span>
          <div class="dl-body"><span>${weekText(L)}</span>
            ${!FORCE_MARCH && today() < r.march ? `<button type="button" class="plan-link" id="donePlan" data-act="planWalk">${esc(t(plannedDay() ? 'planChange' : 'planAfterWalk'))}</button>` : ''}</div></li>
        <li class="dl dl-route${anim ? ' pending' : ''}" id="dlRoute"><span class="dl-ic" aria-hidden="true">🌙</span><span>${routeText(L)}</span></li>
        ${L.caught ? `<li class="dl dl-caught${anim ? ' pending' : ''}" id="dlCaught"><span class="dl-ic" aria-hidden="true">${window.Mascot ? Mascot.head('cheer') : ''}</span><span>${rich('doneCaught', { town: B(L.caught.name) })}</span></li>` : ''}
      </ul>
      ${L.fresh.length ? `<div class="new-stamps n${Math.min(L.fresh.length, 3)}" id="newStamps">${L.fresh.map((s, i) => `<figure class="new-stamp${anim ? ' pending' : ' inked'}" data-i="${i}" role="img" aria-label="${esc(t('stampOn', { town: s.name, date: kindDate(L.walk.d) }))}">
        <div class="stamp-ink">${stampSvg(s, { state: 'on', day: L.walk.d })}</div></figure>`).join('')}</div>` : ''}
      <div class="done-actions${anim ? ' showing' : ''}">
        ${anim ? skipBtn('in-row') : ''}
        <button type="button" class="btn go-btn share-btn" id="shareBtn" data-act="shareLast"><span aria-hidden="true">📤</span> ${esc(t('share'))}</button>
        <a class="btn ghost" id="doneBtn" href="#/">${esc(t('done'))}</a>
      </div>`;
    if (anim) holdBubble(resultLine(L));
    if (!L.shown) { L.shown = true; celebrate(L, { anim, k0, k1 }); }
  }
  routes.done = { tab: 'home', render() { if (!last) { location.replace('#/'); return; } renderDone(); } };

  // Llum walks from k0 to k1 with small steps, arrives, the two lines show, then each new town's stamp thumps onto the page.
  async function celebrate(L, { anim, k0, k1 }) {
    App.busy(true, 'walk'); // an update waits until the celebration is over
    const st = stage(), sleep = st.sleep;
    showing = st;
    hideToast();
    try {
      const card = view.querySelector('.route-card');
      let w = $('walker');
      const alive = () => w && w.isConnected;
      if (anim && k1 > k0) await walkAlong(card, k0, k1, st, alive);
      else if (anim) await sleep(500);
      if (!alive()) return;
      card.outerHTML = routeCard({ k: k1, pose: 'cheer', tap: false }); // arrived: the stops and labels for the new place
      w = $('walker');
      w.classList.add('arrive');
      play(L.fresh.length ? 'win' : 'success');
      $('bubble')?.classList.remove('on-way');
      $('bubble')?.style.setProperty('--kit-tail-at', tailAt(at(k1).x));
      show(resultLine(L)); // the arrival line, in the bubble and spoken
      for (const id of ['dlWeek', 'dlRoute', 'dlCaught'].filter((x) => $(x))) {
        $(id).classList.remove('pending');
        if (id === 'dlCaught' && !st.quiet()) App.fx?.burst($(id).querySelector('.dl-ic'), { n: 10, colors: ['#ffd75e', '#6fe3c1', '#fff'] });
        await sleep(450);
      }
      for (const [i, s] of L.fresh.entries()) {
        await sleep(i ? 700 : 300);
        const el = view.querySelector(`.new-stamp[data-i="${i}"]`);
        if (!el || !alive()) return;
        el.classList.remove('pending');
        if (!st.quiet()) { el.classList.add('thump'); if (i) play('notice'); }
        el.classList.add('inked');
        if (!st.quiet()) App.fx?.burst(el, { n: 10, colors: ['#ffd75e', '#6fe3c1', '#ff9a4d', '#fff'] });
        await sleep(420);
      }
    } finally {
      if (showing === st) showing = null;
      $('skipBtn')?.remove();
      view.querySelector('.done-actions')?.classList.remove('showing');
      App.busy(false, 'walk');
    }
  }

  // ---------- share cards (kit/share.js) ----------
  // The picture on the card: stars (no other moon: Llum is the moon), the route's line with the stretch reached, Llum on it, and a stamp for a town.
  function scene({ k, pose = 'cheer', stamp = null, sunrise = false }) {
    // A framed night picture (the card itself is drawn by the kit): the route bleeds off both sides of the frame.
    const S = 260, sx = (x) => -6 + (x / 100) * 272, sy = (y) => 78 + y * 1.72;
    const pts = R().profile.map(([km]) => at(km)).map((q) => [sx(q.x), sy(q.y)]);
    const yOn = (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1); } return pts[pts.length - 1][1]; };
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r2(x)} ${r2(y)}`).join(' ');
    const done = path(0, k).replace(/([ML])([\d.]+) ([\d.]+)/g, (_, c, x, y) => `${c}${r2(sx(+x))} ${r2(sy(+y))}`);
    const pw = stamp ? 128 : 144, cx = Math.max(pw / 2 + 2, Math.min(S - pw / 2 - 2, sx(at(k).x))), foot = yOn(cx);
    const llum = (window.Mascot ? Mascot.svg(pose) : '').replace('<svg ', `<svg x="${r2(cx - pw / 2)}" y="${r2(foot - pw * 1.03)}" width="${pw}" height="${r2(pw * 1.1)}" `);
    const end = pts[pts.length - 1];
    const st = stamp ? `<g transform="translate(${cx > S / 2 ? 10 : S - 106} 10) rotate(-12 48 48)" color="#ffd75e">${stampSvg(stamp.stop, { state: stamp.state || 'on', day: stamp.day, sub: stamp.sub, size: 96, card: true }).replace('<svg ', '<svg x="0" y="0" ')}</g>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" class="mascot-svg pose-${pose}">
      <defs><linearGradient id="cardSky" x1="0" x2="0" y1="0" y2="1">${(sunrise ? ['#2a2a72', '#b0558f', '#ff9a4d'] : ['#060d29', '#16226a', '#2d2a66']).map((c, i) => `<stop offset="${[0, 0.7, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
        <radialGradient id="cardDawn"><stop offset="0" stop-color="#ff9a4d" stop-opacity="0.65"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient>
        <radialGradient id="cardLamp"><stop offset="0" stop-color="#ffd75e" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd75e" stop-opacity="0"/></radialGradient>
        <linearGradient id="cardHill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8b9bf0" stop-opacity="0.5"/><stop offset="1" stop-color="#8b9bf0" stop-opacity="0.04"/></linearGradient>
        <clipPath id="cardFrame"><rect width="${S}" height="${S}" rx="30"/></clipPath>
        <filter id="cardHalo" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="#c8d6ff"/></filter></defs>
      <g clip-path="url(#cardFrame)">
        <rect width="${S}" height="${S}" fill="url(#cardSky)"/>
        <circle cx="${r2(end[0])}" cy="${r2(end[1] + 30)}" r="${sunrise ? 200 : 120}" fill="url(#cardDawn)"/>${sunrise ? `<circle cx="${r2(cx - 100)}" cy="${r2(end[1] + 46)}" r="58" fill="url(#cardLamp)"/><circle cx="${r2(cx - 100)}" cy="${r2(end[1] + 46)}" r="24" fill="#ffd27a"/>` : ''}
        ${STARS.map(([x, y, s]) => `<circle cx="${r2(x * 2.6)}" cy="${r2(y * 2)}" r="${s * 0.8}" fill="#fff" opacity="${sunrise ? 0.35 : 0.85}"/>`).join('')}
        <path d="${d} L${S + 10} ${S} L-10 ${S} Z" fill="url(#cardHill)"/>
        <path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${done}" fill="none" stroke="#ffd75e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${r2(Math.min(end[0], S - 14))}" cy="${r2(end[1])}" r="7" fill="#ff9a4d" stroke="#fff" stroke-width="2"/>
        <ellipse cx="${r2(cx)}" cy="${r2(foot)}" rx="${pw * 0.45}" ry="16" fill="url(#cardLamp)"/>
        <g filter="url(#cardHalo)">${llum}</g>${st}
      </g>
      <rect x="1.5" y="1.5" width="${S - 3}" height="${S - 3}" rx="29" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="3"/></svg>`;
  }
  // The card is always night blue. The kit is asked for its light drawing with night colours, because its dark one puts a light halo
  // around the whole picture (made for a bare mascot): the picture here is framed and gives Llum her own halo.
  const CARD = { bg: '#0b1437', ink: '#f3f5ff', accent: '#ffd75e', muted: '#a9b2e0', band: '#16215a', bandInk: '#ffd75e', glow: '#3d55c9' };
  // When a walk was, in words a friend reads at once: "hoy", "ayer", "el martes" (this past week), "el 16 de febrero" (before).
  function walkDay(d) {
    const ago = Route.between(d, today());
    if (ago <= 0) return t('shToday');
    if (ago === 1) return t('shYesterday');
    return t('shOnDay', { day: fmtDay(d, ago < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' }) });
  }
  const days = () => { const n = Route.daysLeft(R(), today()); return n === 1 ? t('shDays1') : t('shDays', { n }); };
  // A card for a walk, for a town reached (stop given), or for a friend's challenge caught (caught: its town). No name on it: the
  // walk, where Llum is, the days left, a dare. Its link carries your own town as a challenge (?reto=), for the friend who opens it.
  async function shareCard({ walk, stop, caught } = {}) {
    const r = R(), w = walks(), p = Route.progress(r, w);
    const app = await Kit.app().catch(() => ({}));
    const url = retoLink(app.url || Kit.base, w);
    let o;
    if (caught) {
      o = { title: t('shCaughtTitle', { town: caught.name }), value: `${fmtKm(caught.km)} km`, label: t('shFromPalma'),
        lines: [days(), t('shDare')],
        mascot: scene({ k: standAt(w), stamp: { stop: caught, day: (store.get('stamps', {}) || {})[caught.id] || today() } }), file: `cami-a-lluc-reto-${caught.id}.png` };
    } else if (stop) {
      o = { title: t('shTownTitle', { town: stop.name }), value: `${fmtKm(stop.km)} km`, label: t('shFromPalma'), // the town's own km, said so (a 14 km walk may give three towns)
        lines: [days(), t('shDare')],
        mascot: scene({ k: stop.km, stamp: { stop, day: (store.get('stamps', {}) || {})[stop.id] || today() } }), file: `cami-a-lluc-${stop.id}.png` };
    } else {
      const where = !p.next ? t('shLast', { town: p.stop.name }) : p.stop.n === 0 ? t('shStart', { next: p.next.name }) : t('shWhere', { town: p.stop.name, next: p.next.name });
      o = { title: t(walk && walk.g ? 'shWalkTitleG' : 'shWalkTitle'), value: `${fmtKm(walk ? walk.km : p.longest)} km`, // the big value on one line, the day under it
        label: walk ? walkDay(walk.d) : '', lines: [where, days(), t('shDare')], mascot: scene({ k: standAt(w) }) };
    }
    o.text = [`${o.title}: ${[o.value, o.label].filter(Boolean).join(' ')}`, ...o.lines, t('shJoin', { url })].join('\n');
    return Kit.share.open({ ...o, url, pose: 'cheer', theme: 'light', colors: CARD });
  }
  acts.shareLast = () => {
    if (!last) return;
    const town = last.fresh[last.fresh.length - 1];
    shareCard(last.caught ? { caught: last.caught } : town ? { stop: town } : { walk: last.walk });
  };
  async function inviteCard() {
    const day = plannedDay();
    if (!day || FORCE_MARCH) return null;
    const app = await Kit.app().catch(() => ({}));
    const link = new URL(app.url || Kit.base, location.href);
    link.searchParams.set('walk', day);
    const title = t('invTitle'), date = cap(kindDate(day)), flexible = t('invFlexible');
    return Kit.share.open({
      title, value: date, lines: [flexible], url: link.href,
      text: [title, date, flexible, t('invLink', { url: link.href })].join('\n'),
      mascot: scene({ k: standAt(walks()), pose: 'walk' }), file: `cami-a-lluc-juntos-${day}.png`,
      theme: 'light', colors: CARD,
    });
  }
  acts.inviteWalk = () => inviteCard();
  acts.shareTown = (el) => { const s = R().stops.find((x) => x.id === el.dataset.id); if (s) shareCard({ stop: s }); };

  // ---------- the Pasagüell ----------
  let asking = null; // the walk whose delete is being confirmed
  function renderPass() {
    const r = R(), w = walks(), day = today(), log = realLog(); // the real night only, never a rehearsal
    const stamps = Route.stamps(r, w, store.get('stamps', {}) || {}); // the saved days, plus any walk the list has that they miss
    const list = [...w].sort((a, b) => (b.d === a.d ? b.id - a.id : b.d < a.d ? -1 : 1));
    // A training stop is inked by its training stamp, or on the night when it was tapped in march mode (its card is then the night's).
    const stampOf = (s) => {
      const night = s.march || s.n === 0, trained = !night && stamps[s.id], tapped = log[s.id];
      const st = trained || tapped ? 'on' : night ? 'night' : 'off';
      const dayOn = trained || (tapped || '').slice(0, 10);
      const aria = st === 'on' ? t('stampOn', { town: s.name, date: kindDate(dayOn) }) : st === 'night' ? t('stampNight', { town: s.name }) : t('stampOff', { town: s.name, km: fmtKm(s.km) });
      const inner = `${stampSvg(s, { state: st, day: dayOn })}`;
      return `<li class="pass-stamp ${st}" style="--tilt:${((s.n * 37) % 11) - 5}deg">${st === 'on'
        ? `<button type="button" class="stamp-btn" data-act="${trained ? 'shareTown' : 'marchShare'}" data-id="${s.id}" aria-label="${esc(`${aria}. ${t('share')}`)}">${inner}</button>`
        : `<span role="img" aria-label="${esc(aria)}">${inner}</span>`}</li>`;
    };
    const night = r.stops.some((s) => log[s.id]);
    const total = Route.totalKm(w), longest = Route.longest(w), streak = Route.streak(r, w, day);
    view.innerHTML = `
      <h1 class="title">📘 ${esc(t('tabPass'))}</h1>
      <p class="muted pass-hint">${esc(t('passHint'))}</p>
      <ul class="pass-stamps" aria-label="${esc(t('stampsTitle'))}">${r.stops.map(stampOf).join('')}</ul>
      ${night ? `<h2 class="sec">🌙 ${esc(t('marchPill'))}</h2>${stampList(log, Route.marchState(r, log))}` : ''}
      <ul class="totals">
        <li><b>${w.length}</b><span>${esc(t('totWalks'))}</span></li>
        <li><b>${esc(fmtKm(total))}</b><span>${esc(t('totKm'))}</span></li>
        <li><b>${esc(fmtKm(longest))} km</b><span>${esc(t('totLong'))}</span></li>
        <li><b>${streak}</b><span>${esc(t('totStreak'))}</span></li>
      </ul>
      <h2 class="sec">${esc(t('walksTitle'))}</h2>
      ${list.length ? `<ul class="walks">${list.map((x) => `<li class="walk-row${asking === x.id ? ' asking' : ''}" data-id="${x.id}">
        <span class="walk-day">${esc(shortDay(x.d))}</span><b class="walk-km">${esc(fmtKm(x.km))} km</b>${x.g ? `<span class="walk-group" role="img" aria-label="${esc(t('groupWalk'))}">${BOOTS}</span>` : ''}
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

  // ---------- march mode: the night itself (SPEC "March mode") ----------
  // One big button stamps the next stop with the time. A mis-tap is undone with the "Deshacer" button under it (two minutes, the last
  // stamp only): safer at 4 am than a confirm, which tired thumbs learn to tap through. After a stamp the big button rests a moment,
  // so a double tap never stamps two stops. No GPS, no wake lock, no permissions.
  const UNDO_MS = 120000, LOCK_MS = 1500;
  let undo = null, undoTimer = 0, lockUntil = 0, marching = null;
  const stampTime = () => { const d = now(); return `${isoDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const hhmm = (iso) => String(iso).slice(11, 16);
  const toDate = (iso) => {
    const [d, tm = '00:00'] = String(iso).split('T'), [y, m, dd] = d.split('-').map(Number), [h, mi] = tm.split(':').map(Number);
    return new Date(y, m - 1, dd, h, mi);
  };
  const firstStamp = (log) => R().stops.find((s) => log[s.id]) || null;
  // From the first stamp of the night (the Plaça Güell, unless it was forgotten) to Lluc: "7 h 40 min".
  function nightTime(log) {
    const first = firstStamp(log);
    if (!log.lluc || !first) return '';
    const mins = Math.max(0, Math.round((toDate(log.lluc) - toDate(log[first.id])) / 60000)), h = Math.floor(mins / 60), m = mins % 60;
    return h ? (m ? t('dur', { h, m }) : `${h} h`) : t('durMin', { m });
  }
  // How far along, in words.
  function marchWord(ms) {
    if (ms.done) return 'mwDone';
    if (!ms.last) return 'mwStart';
    if (ms.next.id === 'lluc') return 'mwLast';
    if (ms.next.id === 'coll') return 'mwClimb';
    if (ms.last.n === 0) return 'mwGoing';
    return ms.last.km / R().total < 0.5 ? 'mwFirst' : 'mwHalf';
  }
  const MEDAL = `<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M27 0h17l15 48H42z" fill="#ff9a4d"/><path d="M73 0H56L41 48h17z" fill="#6fe3c1"/>
    <circle cx="50" cy="82" r="38" fill="#ffd75e" stroke="#ff9a4d" stroke-width="5"/><circle cx="50" cy="82" r="28" fill="none" stroke="#b86a00" stroke-width="2" stroke-dasharray="3 4"/>
    <text x="50" y="89" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="19" font-weight="900" fill="#7a4f00">LLUC</text></svg>`;
  // Tonight's stamps, newest first, each with its time and its card.
  // A stop jumped over on the way (marchState's skipped) shows in its place, unstamped.
  function stampList(log, ms) {
    const rows = R().stops.filter((s) => log[s.id] || ms.skipped.includes(s));
    if (!rows.length) return `<p class="card muted march-none">${esc(t('tonightNone'))}</p>`;
    return `<ol class="march-log">${rows.reverse().map((s) => (log[s.id] ? `<li><time datetime="${esc(log[s.id])}">${esc(hhmm(log[s.id]))}</time>
      <span class="ml-town">${esc(townOf(s))}</span><span class="ml-km">${esc(fmtKm(s.km))} km</span>
      <button type="button" class="icon-btn ml-share" data-act="marchShare" data-id="${s.id}" aria-label="${esc(t('shareStop', { town: townOf(s), time: hhmm(log[s.id]) }))}">📤</button></li>`
      : `<li class="ml-skipped"><span class="ml-dash" aria-hidden="true">–</span><span class="ml-town">${esc(townOf(s))}</span><span class="ml-km">${esc(t('notStamped'))}</span></li>`)).join('')}</ol>`;
  }
  const llucCard = (log, cls = '') => `<section class="lluc-card card ${cls}" id="llucCard">
      <div class="medal">${MEDAL}</div>
      <h2 class="lluc-title">${esc(t(cls.includes('keep') ? 'keepTitle' : 'llucTitle'))}</h2>
      ${cls.includes('keep')
        ? `<p class="keep-text">${esc(t('keepsake', { date: kindDate(log[firstStamp(log).id].slice(0, 10)), time: nightTime(log) }))}</p>`
        : `<p class="lluc-time"><b>${esc(nightTime(log))}</b> <span>${esc(t('llucFrom'))}</span></p>`}
      <button type="button" class="btn go-btn" id="llucShare" data-act="marchShare" data-id="lluc"><span aria-hidden="true">📤</span> ${esc(t('share'))}</button>
    </section>`;
  // from: the state before a stamp ({ k, ms, text }) while Llum walks to the new stop.
  function renderMarch({ from = null } = {}) {
    const r = R(), log = marchLog(), ms = marchState(log), k = ms.last ? ms.last.km : 0, fin = ms.done;
    const kk = from ? from.k : k, ms0 = from ? from.ms : ms;
    const text = from ? from.text : lineFor(fin ? ['lluc', 'march'] : ['march']);
    const u = undo && undo.until > Date.now() && ms.last && ms.last.id === undo.id;
    const resting = !!from || Date.now() < lockUntil, rehearsal = rehearsing();
    const others = ms.ahead.length > 1; // a stop further on than the expected one: the night goes on when one is missed
    view.innerHTML = `
      <section class="hero home march-hero">
        ${from ? skipBtn() : ''}
        <p class="bubble kit-bubble" data-tail="bottom" id="bubble" style="--kit-tail-at:${tailAt(at(kk).x)}">${esc(text)}</p>
        ${routeCard({ k: kk, pose: from ? 'walk' : ms.last ? 'cheer' : 'stretch', tap: !from, pill: t(rehearsal ? 'rehearsalPill' : 'marchPill'), march: ms0, sunrise: fin && !from, to: from ? from.to : null })}
      </section>
      ${fin ? '' : `<button type="button" class="btn go-btn march-btn" id="marchBtn" data-act="marchStamp"${resting ? ' disabled' : ''} aria-describedby="marchHint">
        <span aria-hidden="true">📍</span> <span>${esc(ms.next.n === 0 ? t('marchAtStart') : t('marchAt', { town: ms.next.name }))}</span></button>
        <p class="march-hint muted${rehearsal ? ' rehearsal' : ''}" id="marchHint">${esc(t(rehearsal ? 'rehearsalHint' : 'marchBtnHint'))}</p>
        ${others ? `<button type="button" class="link march-other" id="otherStop" data-act="marchOther"${resting ? ' disabled' : ''}>${esc(t('marchOther'))}</button>` : ''}`}
      ${u ? `<button type="button" class="btn ghost undo-btn" id="undoBtn" data-act="marchUndo"><span aria-hidden="true">↩</span> ${esc(t('undoBtn', { town: townOf(ms.last) }))}</button>` : ''}
      ${fin ? llucCard(log, from ? 'pending' : '') : `<section class="march-now card">
        <p class="mn-word">${esc(t(marchWord(ms)))}</p>
        <div class="mn-nums"><p><b>${esc(fmtKm(k))} km</b><span>${esc(t('kmWalked'))}</span></p><p><b>${esc(fmtKm(round1(r.total - k)))} km</b><span>${esc(t('kmLeft'))}</span></p></div>
        <p class="mn-next">${ms.last ? rich('marchNext', { next: B(townOf(ms.next)), km: fmtKm(round1(ms.next.km - k)) }) : esc(t('marchNextStart'))}</p>
      </section>`}
      <h2 class="sec">${esc(t('tonight'))}</h2>
      ${stampList(log, ms)}`;
    if (resting && !from) setTimeout(() => { for (const b of [$('marchBtn'), $('otherStop')]) if (b && !marching) b.disabled = false; }, lockUntil - Date.now());
  }
  // After the night, with Lluc stamped: the finished route, the medal and a keepsake line.
  function renderFinished() {
    const r = R(), log = marchLog(), ms = marchState(log);
    view.innerHTML = `
      <section class="hero home">
        <p class="bubble kit-bubble" data-tail="bottom" id="bubble" style="--kit-tail-at:${tailAt(at(r.total).x)}">${esc(lineFor(['lluc', 'march']))}</p>
        ${routeCard({ k: r.total, pose: 'cheer', pill: t('afterMarch'), march: ms, sunrise: true })}
      </section>
      ${llucCard(log, 'keep')}
      <button type="button" class="btn go-btn" id="logBtn" data-act="log"><span aria-hidden="true">👣</span> ${esc(t('logBtn'))}</button>
      ${App.newsCard()}
      ${App.homeCards.map((f) => f()).join('')}`;
  }
  acts.marchStamp = () => stampStop();
  // "Estoy en otra parada": the stops further on, in a sheet; the ones jumped over stay unstamped.
  acts.marchOther = () => {
    if (marching || Date.now() < lockUntil) return;
    const ms = marchState(marchLog());
    const sheet = Kit.sheet.open({ title: t('otherTitle'), className: 'other-sheet',
      body: `<p class="muted other-hint">${esc(t('otherHint'))}</p><div class="other-stops">${ms.ahead.slice(1).map((s) => `<button type="button" class="btn ghost other-stop" data-act="marchStampAt" data-id="${s.id}"><span>${esc(townOf(s))}</span> <span class="muted">${esc(fmtKm(s.km))} km</span></button>`).join('')}</div>` });
    otherSheet = sheet;
  };
  let otherSheet = null;
  acts.marchStampAt = (el) => { otherSheet?.close(); otherSheet = null; stampStop(el.dataset.id); };
  // Stamps the next stop, or the one given (further on), with the time.
  function stampStop(id) {
    if (marching || Date.now() < lockUntil) return;
    const before = marchLog(), ms0 = marchState(before);
    const s = id ? ms0.ahead.find((x) => x.id === id) : ms0.next;
    if (!s) return;
    setMarchLog({ ...before, [s.id]: stampTime() });
    undo = { id: s.id, until: Date.now() + UNDO_MS };
    lockUntil = Date.now() + LOCK_MS;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => { undo = null; $('undoBtn')?.remove(); }, UNDO_MS);
    hideToast(); // a toast (an undo's) never sits over the skip control
    marchShow(s, ms0, before);
  }
  // Llum walks the stretch, arrives and says a line; at Lluc the sunrise, the medal and the final card.
  async function marchShow(s, ms0, before) {
    const r = R(), st = stage(), k0 = ms0.last ? ms0.last.km : 0;
    marching = st; showing = st;
    App.busy(true, 'march'); // an update waits until Llum has arrived
    let w = null;
    const alive = () => !!w && w.isConnected;
    try {
      const arrival = lineFor(marchState(marchLog()).done ? ['lluc', 'march'] : ['march']); // what she says on arrival
      renderMarch({ from: { k: k0, to: s.km, ms: ms0, text: $('bubble')?.textContent || '' } });
      holdBubble(arrival);
      w = view.querySelector('.walker');
      await walkAlong(view.querySelector('.route-card'), k0, s.km, st, alive);
      if (!alive()) return;
      const ms = marchState(marchLog()), fin = ms.done;
      view.querySelector('.route-card').outerHTML = routeCard({ k: s.km, pose: 'cheer', pill: t('marchPill'), march: ms, sunrise: fin });
      w = view.querySelector('.walker');
      w.classList.add('arrive');
      play(fin ? 'win' : 'success');
      if (!st.quiet()) App.fx?.burst(w, { n: 10, colors: ['#ffd75e', '#6fe3c1', '#ff9a4d', '#fff'] });
      show(arrival, { pose: 'cheer' });
      if (fin) {
        await st.sleep(700);
        const card = $('llucCard');
        card?.classList.remove('pending');
        if (card && !st.quiet()) App.fx?.burst(card.querySelector('.medal'), { n: 22, colors: ['#ffd75e', '#ff9a4d', '#ffb27a', '#fff'] });
      }
    } finally {
      if (showing === st) showing = null;
      marching = null;
      $('skipBtn')?.remove();
      $('llucCard')?.classList.remove('pending');
      for (const b of [$('marchBtn'), $('otherStop')]) if (b) setTimeout(() => { if (b.isConnected && !marching) b.disabled = false; }, Math.max(0, lockUntil - Date.now()));
      App.busy(false, 'march');
    }
  }
  acts.marchUndo = () => {
    if (marching || !undo) return;
    const r = R(), log = { ...marchLog() }, ms = marchState(log), s = ms.last;
    if (s && s.id === undo.id) { delete log[s.id]; setMarchLog(log); }
    undo = null; clearTimeout(undoTimer); lockUntil = 0;
    renderMarch();
    if (s) App.toast(t('undone', { town: townOf(s) }), { pose: 'think' });
  };
  // A card for a stop stamped on the night: "Ya estoy en {town}" with the time, the km walked and left; Lluc's is the final one.
  acts.marchShare = (el) => {
    const log = el.closest('.pass-stamps') || document.body.dataset.route === 'pass' ? realLog() : marchLog(); // the Pasagüell keeps the real night only
    const s = R().stops.find((x) => x.id === el.dataset.id);
    if (s && log[s.id]) marchCard(s, log);
  };
  async function marchCard(stop, log = marchLog()) {
    const r = R(), time = hhmm(log[stop.id]), day = log[stop.id].slice(0, 10);
    const app = await Kit.app().catch(() => ({}));
    const url = app.url || Kit.base;
    let o;
    if (stop.id === 'lluc') {
      o = { title: t('llucTitle'), value: nightTime(log) || `${fmtKm(stop.km)} km`, label: t('llucFrom'),
        lines: [t('llucKm', { km: fmtKm(r.total) }), kindDate(log[firstStamp(log).id].slice(0, 10))],
        mascot: scene({ k: stop.km, stamp: { stop, day, sub: time }, sunrise: true }), file: 'cami-a-lluc-lluc.png' };
    } else if (stop.n === 0) {
      o = { title: t('shStartTitle'), value: time, label: t('shStartLabel'), lines: [t('shTonight'), t('shLeft', { km: fmtKm(r.total) })],
        mascot: scene({ k: 0, stamp: { stop, day, sub: time } }), file: 'cami-a-lluc-salida.png' };
    } else {
      o = { title: t('shAtTitle', { town: stop.name }), value: `${fmtKm(stop.km)} km`, label: t('kmWalked'),
        lines: [t('shAtTime', { time }), t('shLeft', { km: fmtKm(round1(r.total - stop.km)) })],
        mascot: scene({ k: stop.km, stamp: { stop, day, sub: time } }), file: `cami-a-lluc-noche-${stop.id}.png` };
    }
    o.text = [`${o.title}: ${[o.value, o.label].filter(Boolean).join(' ')}`, ...o.lines, t('shJoin', { url })].join('\n');
    return Kit.share.open({ ...o, pose: 'cheer', theme: 'light', colors: CARD });
  }
  // The day turns, or the night begins or ends, while the app stays open: home is drawn again (never mid-show or with a sheet open).
  let homeKey = '';
  const keyNow = () => `${today()}|${mode()}`;
  function freshen() {
    if (document.hidden || !R()) return;
    const k = keyNow();
    if (homeKey && k !== homeKey && document.body.dataset.route === 'home' && !Kit.update.isBusy() && !document.querySelector('dialog[open]')) App.route();
  }
  setInterval(freshen, 30000);
  document.addEventListener('visibilitychange', freshen);

  // ---------- your data (kit/backup.js): what a backup holds, in the player's words ----------
  Kit.backup.start({
    describe: (saved) => {
      const w = Array.isArray(saved.walks) ? saved.walks : [], total = fmtKm(Route.totalKm(w));
      const at0 = R() ? Route.reached(R(), w) : null;
      return [w.length ? (w.length === 1 ? t('bkWalk1', { km: total }) : t('bkWalks', { n: w.length, km: total })) : t('bkNone'),
        at0 && at0.n > 0 ? t('bkTown', { town: at0.name }) : t('bkPalma')];
    },
  });

  App.walk = { today, now, mode, at, path, routeCard, place, stampSvg, scene, shareCard, inviteCard, retoLink, marchCard, nightTime, walks, fmtKm, kindDate, standAt };
})();
