/* The route's rules, pure (no DOM, no storage, no clock), so scripts/test.mjs can test them in Node.
 * The route is data/route.json; a walk is { id, d: 'YYYY-MM-DD', km }; the march log is { stopId: 'YYYY-MM-DDTHH:MM' }.
 * Your longest single walk is how far along the route you have got; every km counts for the week (Monday to Sunday).
 * Days are 'YYYY-MM-DD' strings in local time. They are never parsed with new Date('YYYY-MM-DD') (that is UTC):
 * they become whole day numbers built from their parts, so weeks and gaps never drift with summer time.
 * Every function that needs the date takes it (`today` as 'YYYY-MM-DD' or a Date, `now` as a Date or 'YYYY-MM-DDTHH:MM').
 * Browser: <script src="route.js"></script> then Route.reached(route, walks). Node: require('./route.js'). */
(function (root) {
  'use strict';

  // ---------- days ----------
  const pad = (n) => String(n).padStart(2, '0');
  const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  // A local Date or a 'YYYY-MM-DD…' string as 'YYYY-MM-DD'.
  function iso(x) {
    if (x instanceof Date) return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    return String(x).slice(0, 10);
  }
  // 'YYYY-MM-DD' as a whole day number (days since 1970-01-01 on the calendar; UTC here is only arithmetic).
  function num(x) {
    const m = DAY_RE.exec(iso(x));
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : NaN;
  }
  function fromNum(n) {
    const t = new Date(n * 86400000);
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
  }
  // A real calendar day written as 'YYYY-MM-DD' (no 2027-02-30).
  const isDay = (s) => typeof s === 'string' && DAY_RE.test(s) && fromNum(num(s)) === s;
  const addDays = (day, n) => fromNum(num(day) + n);
  const between = (a, b) => num(b) - num(a); // whole days from a to b
  const weekday = (day) => (((num(day) + 3) % 7) + 7) % 7; // 0 Monday … 5 Saturday, 6 Sunday
  // The Monday that starts the week of day.
  const weekStart = (day) => addDays(iso(day), -weekday(day));
  const round1 = (x) => Math.round(x * 10) / 10;

  // ---------- the route ----------
  const training = (route) => route.stops.filter((s) => !s.march);
  const stop = (route, id) => (id && typeof id === 'object' ? id : route.stops.find((s) => s.id === id) || null);
  const list = (walks) => (Array.isArray(walks) ? walks : []);
  const lengthOf = (x) => (typeof x === 'number' ? x : longest(x));

  // The largest km of a single walk (0 with none).
  function longest(walks) {
    return list(walks).reduce((m, w) => Math.max(m, Number(w.km) || 0), 0);
  }
  // The last training stop whose km is at most the longest walk (Palma with no walks). Never a march stop.
  function reached(route, walks) {
    const far = lengthOf(walks);
    return training(route).filter((s) => s.km <= far).pop();
  }
  // The training stop after the one reached, or null once Caimari is reached.
  function next(route, walks) {
    const t = training(route);
    return t[t.indexOf(reached(route, walks)) + 1] || null;
  }
  // The stops newly reached between two states (walk lists, or longest km): a first walk of 14 km gives three at once.
  function fresh(route, before, after) {
    const a = reached(route, before).n, b = reached(route, after).n;
    return training(route).filter((s) => s.n > a && s.n <= b);
  }
  // The day each training stop was first reached ({ id: 'YYYY-MM-DD' }), keeping the days already in prev:
  // a stamp stays when the walk that earned it is deleted.
  function stamps(route, walks, prev) {
    const out = { ...(prev || {}) };
    for (const s of training(route)) {
      if (!s.km || out[s.id]) continue;
      const days = list(walks).filter((w) => Number(w.km) >= s.km).map((w) => w.d).sort();
      if (days.length) out[s.id] = days[0];
    }
    return out;
  }
  // Where Llum stands in training: the stop reached, the next one, the km still missing to it,
  // and the position from 0 to 1 along the whole route for the drawing (training never goes past Caimari).
  function progress(route, walks) {
    const far = longest(walks), at = reached(route, far), nx = next(route, far);
    const t = training(route), last = t[t.length - 1].km;
    return { longest: far, stop: at, next: nx, toNext: nx ? round1(nx.km - far) : 0, fraction: Math.min(far, last) / route.total };
  }

  // ---------- the week ----------
  // The km walked in the week (Monday to Sunday) of day.
  function weekKm(walks, day) {
    const mon = weekStart(day), sun = addDays(mon, 6);
    return round1(list(walks).filter((w) => w.d >= mon && w.d <= sun).reduce((t, w) => t + (Number(w.km) || 0), 0));
  }
  // The week's goal: the goal of the stop reached by the walks dated before its Monday, so a town reached never moves
  // it mid-week. Halved (rounded) for the weeks that start in the last 14 days before the march.
  function weekGoal(route, walks, day) {
    const mon = weekStart(day);
    const goal = reached(route, list(walks).filter((w) => w.d < mon)).goal;
    const left = between(mon, route.march);
    return left >= 0 && left <= 14 ? Math.round(goal / 2) : goal;
  }
  // The week of day in one go, for the bar: { km, goal, won, fill } (fill from 0 to 1).
  function week(route, walks, day) {
    const km = weekKm(walks, day), goal = weekGoal(route, walks, day);
    return { km, goal, won: km >= goal, fill: goal > 0 ? Math.min(1, km / goal) : 1 };
  }
  // The week in words, never a number (the home screen's status): 'zero' (nothing yet), 'started' (under half), 'half' (half or
  // more), 'almost' (85 % or more), 'won'. Takes what week() gives.
  function weekWord(wk) {
    const f = wk && wk.fill > 0 ? wk.fill : 0;
    return wk && wk.won ? 'won' : f <= 0 ? 'zero' : f < 0.5 ? 'started' : f < 0.85 ? 'half' : 'almost';
  }
  // Consecutive won weeks ending with last week, plus this week once it is won. A week in progress never breaks it.
  function streak(route, walks, today) {
    const days = list(walks).map((w) => w.d).filter(isDay).sort();
    if (!days.length) return 0;
    const first = weekStart(days[0]), mon = weekStart(today);
    let n = week(route, walks, mon).won ? 1 : 0;
    for (let m = addDays(mon, -7); m >= first && week(route, walks, m).won; m = addDays(m, -7)) n++;
    return n;
  }

  // The next town is near: within 2 km of the longest walk (never before the first walk, never after Caimari).
  function near(route, walks) {
    const p = progress(route, walks);
    return !!p.next && p.longest > 0 && p.toNext <= 2;
  }

  // ---------- dates ----------
  // Whole days from today to the march (0 on the day and after it).
  function daysLeft(route, today) {
    return Math.max(0, between(iso(today), route.march));
  }
  // The date shown for a stop: its own Saturday while it is today or later; once passed, the first Saturday at least
  // 14 days after today, never past the march. March stops: the march date. Palma (no date): null.
  function targetDate(route, which, today) {
    const s = stop(route, which);
    if (!s) return null;
    if (s.march) return route.march;
    if (!s.date) return null;
    const t = iso(today);
    if (s.date >= t) return s.date;
    const d = addDays(t, 14);
    const sat = addDays(d, (5 - weekday(d) + 7) % 7);
    return sat < route.march ? sat : route.march;
  }
  // Llum's mood: fresh (a walk today or yesterday), ready (2 to 4 days), sleepy (5 days or more). With no walk yet:
  // ready, and sleepy once 7 days have passed since `since` (the first open). Walks dated after today are ignored.
  function mood(walks, today, since) {
    const t = iso(today);
    const past = list(walks).map((w) => w.d).filter((d) => isDay(d) && d <= t).sort();
    if (!past.length) return since && between(iso(since), t) >= 7 ? 'sleepy' : 'ready';
    const gap = between(past[past.length - 1], t);
    return gap <= 1 ? 'fresh' : gap <= 4 ? 'ready' : 'sleepy';
  }
  // 'training' until 18:00 on the march date, 'march' until 14:00 the next day, then 'after'. Local time.
  function phase(route, now) {
    const at = now instanceof Date ? `${iso(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}` : String(now).slice(0, 16);
    if (at < `${route.march}T18:00`) return 'training';
    if (at < `${addDays(route.march, 1)}T14:00`) return 'march';
    return 'after';
  }

  // ---------- the night ----------
  const STAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  // A rehearsal: march mode forced (?march) while the clock is outside the march window. Its stamps never reach marchLog.
  const rehearsal = (route, now, forced) => !!forced && phase(route, now) !== 'march';
  // The log of the night with only what counts: known stops stamped 'YYYY-MM-DDTHH:MM' inside the edition's window (the march
  // date 18:00 to 14:00 the next day). A stamp from any other time (a rehearsal kept by an older version) is ignored, so a
  // phone that has one heals by itself. anyTime: a rehearsal's own log, which lives outside the window by definition.
  function nightLog(route, marchLog, anyTime) {
    const log = marchLog && typeof marchLog === 'object' ? marchLog : {}, out = {};
    for (const s of route.stops) {
      const at = log[s.id];
      if (typeof at === 'string' && STAMP_RE.test(at) && (anyTime || phase(route, at) === 'march')) out[s.id] = at;
    }
    return out;
  }
  // March mode goes through every stop, Palma included (the start is stamped too). The last stop tapped is the furthest
  // one in the log, and the next is the one after it (a stop forgotten on the way is skipped, never asked again).
  // { last: stop | null, next: stop | null, done: true once Lluc is stamped, count: stops stamped,
  //   ahead: the stops after the last one (the next included), skipped: the stops before the last one left unstamped }
  function marchState(route, marchLog, anyTime) {
    const log = nightLog(route, marchLog, anyTime);
    const tapped = route.stops.filter((s) => log[s.id]);
    const last = tapped.length ? tapped[tapped.length - 1] : null;
    const i = last ? route.stops.indexOf(last) : -1;
    const nx = route.stops[i + 1] || null;
    return { last, next: nx, done: !nx, count: tapped.length, ahead: route.stops.slice(i + 1), skipped: route.stops.slice(0, Math.max(0, i)).filter((s) => !log[s.id]) };
  }

  // ---------- the walks ----------
  // The km typed: 0.1 to 60 with at most one decimal, comma or dot. A number (from the +/- buttons) is rounded to one
  // decimal. Returns the number or null.
  function parseKm(text) {
    let km;
    if (typeof text === 'number') km = round1(text);
    else {
      const s = String(text == null ? '' : text).trim();
      if (!/^\d{1,3}(?:[.,]\d)?$/.test(s)) return null;
      km = Number(s.replace(',', '.'));
    }
    return Number.isFinite(km) && km >= 0.1 && km <= 60 ? km : null;
  }
  // A new walk added (walk: { d, km, g }; g true: walked with the group): { walks, id } with a new list (the one given is never changed), or null when the km is not valid,
  // the day is not a real day, or the day is after today. Ids are never reused: the caller keeps the last id given out
  // (lastId, e.g. in storage) and the new id is one more than both lastId and every id still in the list.
  function add(walks, walk, today, lastId) {
    const km = parseKm(walk && walk.km), d = walk && walk.d;
    if (km === null || !isDay(d) || d > iso(today)) return null;
    const id = list(walks).reduce((m, w) => Math.max(m, Number(w.id) || 0), Number(lastId) || 0) + 1;
    return { walks: [...list(walks), { id, d, km, ...(walk.g ? { g: 1 } : {}) }], id }; // g: 1, walked in a group (a mark, nothing more)
  }
  // The list without the walk with that id (a new list).
  const remove = (walks, id) => list(walks).filter((w) => w.id !== id);
  // Every km walked, to one decimal.
  const totalKm = (walks) => round1(list(walks).reduce((t, w) => t + (Number(w.km) || 0), 0));

  // ---------- a friend's challenge (?reto=<stop id>) ----------
  // The stop a challenge link names: a training stop after Palma (Pont d'Inca to Caimari), else null (unknown, Palma, the night's).
  function challengeStop(route, id) {
    if (typeof id !== 'string' || !id) return null;
    const s = training(route).find((x) => x.id === id);
    return s && s.n > 0 ? s : null;
  }
  // The challenge link a phone sends: the stop its walks have reached, or null while still in Palma.
  function challengeOf(route, walks) {
    const s = reached(route, walks);
    return s.n > 0 ? s.id : null;
  }
  // The challenge to keep, of the one kept and the one arriving: the furthest still ahead of where the walks have got,
  // or null when neither is (one at or behind your own place is never kept).
  function keepChallenge(route, kept, incoming, walks) {
    const at = reached(route, walks).n;
    const ahead = [kept, incoming].map((id) => challengeStop(route, id)).filter((s) => s && s.n > at);
    return ahead.length ? ahead.reduce((a, b) => (b.n > a.n ? b : a)).id : null;
  }
  // Caught: the walks have reached the challenge's town, or gone past it.
  function caught(route, id, walks) {
    const s = challengeStop(route, id);
    return !!s && reached(route, walks).n >= s.n;
  }

  // ---------- a group walk ----------
  // The walk to propose to the group: the next town on the date the screen shows for it (targetDate), { stop, km, date };
  // after Caimari, a walk of Caimari's km on the next Saturday after today, { stop: null, km, date }. null when that date is
  // the march or later (the night is not a training walk).
  function groupWalk(route, walks, today) {
    const t = iso(today), nx = next(route, walks);
    if (nx) {
      const date = targetDate(route, nx, t);
      return date && date < route.march ? { stop: nx, km: nx.km, date } : null;
    }
    const tr = training(route), sat = addDays(t, (5 - weekday(t) + 7) % 7 || 7);
    return sat < route.march ? { stop: null, km: tr[tr.length - 1].km, date: sat } : null;
  }

  const Route = {
    longest, reached, next, fresh, stamps, progress, near,
    weekKm, weekGoal, week, weekWord, streak, weekStart,
    daysLeft, targetDate, mood, phase, marchState, nightLog, rehearsal,
    parseKm, add, remove, totalKm,
    challengeStop, challengeOf, keepChallenge, caught, groupWalk,
    training, stop, isDay, addDays, between, weekday,
  };
  if (typeof module === 'object' && module.exports) module.exports = Route;
  else root.Route = Route;
})(typeof self !== 'undefined' ? self : this);
