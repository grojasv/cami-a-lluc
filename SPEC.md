# Camí a Lluc: spec (v1)

Decisions are made with Guille and dated; the code follows this page, not the other way round. All decisions below: 2026-12-05.

## Goal
1. **Get a group of friends to Lluc.** Each one trains alone for the *Des Güell a Lluc a peu* night walk (Palma to the Santuari de Lluc,
   about 45 km on asphalt, expected Saturday 7 August 2027, 23:00). The app makes progress visible, fun and easy to show.
2. **Pull more people in.** Every walk and every town makes a good-looking card to send to the chat, with the link to the app.
3. Stay tiny: log a walk, see where you are, share. No plan, no accounts, no advice.

The users are a mixed group, mostly beginners. A slow start must never read as failing: no red, no "late".

## The idea
- The real route has ten stops, each at its real road distance from Plaça Güell.
- **Your longest single walk** is how far along the route you have got. Walk 13 km in one go, anywhere, and Llum has reached
  Santa Maria del Camí, because that is how far it is from the start. A town reached gives a **stamp** in the Pasagüell: the stamps are the only rewards.
- Training stamps go up to Caimari (35 km). Coll de sa Batalla and Lluc are stamped only on the night, in march mode.
- **The week:** every km of every walk adds to a weekly goal that grows with your town. A week won keeps the **streak**.
- The two never mix on screen: **the route speaks in towns (yellow), the week is a bar that fills with no numbers (green).**

## Decisions

| Topic | Decision |
|---|---|
| Audience | A group of friends, mostly beginners, each on their own phone. No accounts; all data stays on the phone. |
| Repo | `grojasv/cami-a-lluc` → `https://grojasv.github.io/cami-a-lluc/`. Public, Pages from `main`. |
| Languages | ES / CA / EN, choice remembered. **ES is the source.** Town names are never translated. |
| Mascot | **Llum** ("light"; she, "la Llum" like "la lluna"), a round full moon in warm cream-yellow with a soft glow and a few craters, huge shiny eyes, rosy cheeks, thin bendy arms with mittens, thin legs and two chunky little coral walking boots. She keeps you company through the night and hands over to the sun at Lluc. ES "Llum" with no article, CA "na Llum", EN she/her. Female voice. Poses: idle, cheer, think, oops, sleepy, stretch, walk. 2026-12-06: the boot (Petja) was replaced by Llum, a walking moon; the boot's drawing style stays. The route card's sky has no other moon. |
| Style | **Night walk:** deep night blue (`#0b1437`), head-lamp yellow (`#ffd75e`), sunrise orange at Lluc (`#ff9a4d`), mint green for the week (`#6fe3c1`), stars. Dark is the home look; light mode is a soft dawn version. Must look attractive: this is a key requirement. |
| Logging | Only the km of each walk (one decimal). Date is today, or a past day chosen. Walks can be deleted. |
| Guidance | None. The app shows where you are, the next town and its target date. No training plan, no medical or nutrition advice. |
| Behind | Kind. When a town's target date has passed, the date shown quietly becomes a later Saturday. Never "late", never red. |
| First open | Straight in: Llum in Palma, the countdown and the button. No questions, no name. |
| Sharing | Share cards (`Kit.share.open`) after any walk and at each town reached. **No name on the card.** The card carries the app's address. |
| Short walks | Count for the week only. The screen says so in one line after logging. 2026-12-06: the result shows the km just saved and the week's bar filling from where it was to the new place (no numbers on the bar; at once with reduced motion). A past week won says only that week is won, never today's streak. |
| Event line | 2026-12-06: at the foot of the route card, under the countdown, one line says what this is ("De Palma a Lluc a pie: 45 km de noche"), for a friend arriving from a shared card. Training only, while Llum is at Palma or Pont d'Inca (further on, the screen needs the room at 360×640). Inside the pill it crowded the Lluc label and covered Llum with large text. |
| Catalan | 2026-12-06: Mallorcan throughout, UI and Llum alike ("Som a…", "Caminam", "Surt cap a Lluc!", "Guarda", "quasi"). |
| Stamp inks | 2026-12-06: on screen an inked stamp takes `--ink-N` from the page: deep inks on the light (dawn) page, the bright ones at night. Share cards always use the bright ones. |
| Total | 45 km (measured on the map). The organizers quote 43 and 48; we show the measured one so each town's km is honest. |
| March date | `2027-08-07` in `data/route.json`, unconfirmed (first Saturday of August). One place to change it. |
| Rewards | Stamps only, no gear (2026-12-05). Llum is drawn with `Mascot.svg(pose)`, never dressed by progress. |
| March mode | Home becomes the night while `phase` is `march` or with `?march`. One big button stamps the next stop with the time; Palma is the first tap. A mis-tap is fixed with **Deshacer** for the last stamp (2 minutes), not a confirm before each stamp: tired walkers learn to tap through confirms, and an undo costs nothing when the tap was right. After a stamp the button rests 1.5 s, so a double tap never stamps two stops. No GPS, no wake lock, no permissions. A stop forgotten on the way is skipped, never asked again. 2026-12-06: under the big button (always the expected stop) a quiet **"Estoy en otra parada"** lists the stops further on; choosing one stamps it and leaves the ones jumped over unstamped ("sin sellar" in tonight's list, dashed in the Pasagüell). Undo works the same. |
| Rehearsal | 2026-12-06: `?march` outside the march window is a **rehearsal**: the pill says "Ensayo de la noche", the hint under the button says nothing is kept, and its stamps live in memory only (gone on reload), never in `marchLog`. Only stamps inside the window (the march date 18:00 to 14:00 the next day) count anywhere, so a rehearsal stamp kept by 0.1.x heals by itself. |
| Night time | The total on the Lluc card runs from the first stamp of the night (the Plaça Güell unless it was forgotten) to the Lluc stamp, in minutes. |
| After the night | With Lluc stamped: Home keeps the finished route at sunrise, the medal and a keepsake line with the date and the time taken (walking can still be logged). With stamps but no Lluc: the training look with one kind line saying how far the night went. With none: the training look; the pill says "¡Hasta la próxima marcha!", never a negative count. |
| Challenge link | 2026-12-06: the link on every training card (walk, town, caught, invitation) carries the sender's town, `?reto=<stop id>` (Pont d'Inca to Caimari; nothing from Palma; no name, nothing else), through the kit's `url` option, so the card's footer shows it too. Opening it keeps the challenge in `reto` and takes the parameter off the address at once (`history.replaceState`): a reload or the installed app keeps it, and a link shared on never carries it by accident. Unknown ids are ignored; of several, only the furthest town is kept; one at or behind your own place is not kept. Home shows a faint second Llum (the same drawing, smaller, eyes still, not tappable) at that town, under Llum, and one line at the foot of the route card: "Alguien te espera en {town}". Not in march mode. A walk that reaches or passes the town celebrates it on the result (one line and a `caught` line of Llum's); Share there opens "¡Te he alcanzado en {town}!", whose link carries your own town, so it goes back round the chat. The challenge is then cleared: deleting walks never brings it back. No new reward: no stamp, no km. |
| Group Saturdays | 2026-12-06: a quiet link **"Proponer caminata"** at the end of the next town's date line opens an invitation card: "Sábado 19 de diciembre: ¿vamos juntos a Pont d'Inca? 4 km", the date being the one the screen shows (`targetDate`). After Caimari it proposes a walk of Caimari's km on the next Saturday after today ("¿Caminamos juntos 35 km?"). Hidden when that date would be the march or later, and in march mode. Its link carries your own town, like every training card. The log sheet has one tick **"En grupo"** (off, never remembered): the walk is stored with `g: 1`, shows two little drawn boots in the Pasagüell, and its walk card says "Entrenando juntos". Nothing else changes: no stamp, no km, no streak effect. |
| Dropped | Strength exercises, the hikes list, fitness levels, steps, phases (all from the legacy app). |

## The route (`data/route.json`)
Measured on the map along the roads of the traffic-closure notices (Ma-13A, Ma-2111, Ma-2113, Ma-2114, Ma-2130, Ma-10). ±0.3 km.
The march does **not** pass through Inca.

| n | id | Name | km | Altitude m | Target Saturday | Weekly goal km (once reached) |
|---|---|---|---|---|---|---|
| 0 | `palma` | Palma, Plaça Güell | 0 | 29 | start | 8 |
| 1 | `pontdinca` | Pont d'Inca | 4 | 35 | 2026-12-19 | 10 |
| 2 | `figueral` | Es Figueral | 8 | 84 | 2027-01-16 | 14 |
| 3 | `santamaria` | Santa Maria del Camí | 13 | 134 | 2027-02-13 | 18 |
| 4 | `consell` | Consell | 17 | 156 | 2027-03-13 | 22 |
| 5 | `binissalem` | Binissalem | 20 | 133 | 2027-04-10 | 25 |
| 6 | `lloseta` | Lloseta | 26 | 142 | 2027-05-15 | 30 |
| 7 | `selva` | Selva | 32 | 161 | 2027-06-19 | 35 |
| 8 | `caimari` | Caimari | 35 | 187 | 2027-07-10 | 35 |
| 9 | `coll` | Coll de sa Batalla | 43 | 595 | march night | |
| 10 | `lluc` | Santuari de Lluc | 45 | 495 | march night | |

Extra profile points for drawing only (not stops): Biniamar km 28 at 198 m, the Ma-2112 junction km 29.4 at 163 m.
Stops 9 and 10 have `"march": true`: never reached by training.

## Rules (`route.js`, pure, tested)
- `longest(walks)`: the largest km of a single walk (0 with none).
- `reached(route, walks)`: the last training stop whose km ≤ longest. `next(...)`: the stop after it, or `null` after Caimari.
- `fresh(route, before, after)`: the stops newly reached by a walk (a 14 km first walk gives three stamps at once).
- Weeks run Monday to Sunday, local time. `weekKm(walks, day)`, `weekGoal(route, walks, day)`: the goal of the stop reached at the
  start of that week, so reaching a town never moves the goal mid-week. In the last 14 days before the march the goal is halved.
- `streak(route, walks, today)`: consecutive won weeks ending with last week, plus this week when it is already won.
  A week still in progress never breaks it.
- `daysLeft(route, today)`, `targetDate(route, stop, today)`: the stop's target Saturday, or, once it has passed, the first Saturday at
  least 14 days ahead (never past the march).
- `mood(walks, today)`: `fresh` (walked today or yesterday), `ready` (2 to 4 days), `sleepy` (5 or more, or never after the first week).
- `phase(route, now)`: `training`, `march` (from 18:00 on the march date to 14:00 the next day), `after`.
- `nightLog(route, log, anyTime)`: the log with only known stops stamped inside the window (anyTime: a rehearsal's own log).
  `marchState(route, log, anyTime)` reads through it and also gives `ahead` (the stops after the last one) and `skipped`.
  `rehearsal(route, now, forced)`: march mode forced outside the window.
- Km input: 0.1 to 60, one decimal, comma or dot. `add(walks, { d, km, g })`: `g` true stores `g: 1` (a group walk), nothing else.
- `challengeStop(route, id)`: the training stop a `?reto=` names (Pont d'Inca to Caimari), else null. `challengeOf(route, walks)`: the
  one to send (the stop reached; null in Palma). `keepChallenge(route, kept, incoming, walks)`: the furthest of the two still ahead of
  the stop reached, else null. `caught(route, id, walks)`: the walks have reached that stop or passed it.
- `groupWalk(route, walks, today)`: `{ stop, km, date }` for the next town on its `targetDate`; after Caimari `{ stop: null, km: 35 }`
  on the next Saturday after today; null when the date is the march or later.

## Screens
- **Home** (`#/`, tab "Camí"): the countdown pill; the route as a night profile with Llum on it (mood pose, tap to talk);
  "Has llegado a {town}" and the next town with "una caminata de {km} km" and its date; the week bar (no numbers) with the streak;
  the big button **He caminado hoy**. One screen at 360×640 with the button visible. With a friend's challenge: the faint second Llum at
  its town and "Alguien te espera en {town}" at the foot of the route card. "Proponer caminata" at the end of the date line.
- **Log** (a sheet from the button): km field with big +/− and quick chips, optional other day, the tick "En grupo", Save. Then the **result**: Llum walks
  the stretch on the route with steps and sound (her bubble says she is on her way; the line for the arrival waits until she gets there, and
  follows a language switch), arrives, and two lines say what happened to the week (with the km and the bar) and to the route; a new town shows its stamp thumping in. A tap anywhere (or **Saltar**, which takes the place of the buttons while she walks) ends the show at once, with the same end state. A **Share** button opens the card. Share and Done stay on screen above the bottom nav at 360×640, at any text size (sticky).
- **Pasagüell** (`#/pass`, tab): the stamps as a passport page (reached ones inked and dated, the others dashed with their km) first,
  on screen at 360×640; the night's stamps with their times once there are any; then the totals and the walks (newest first, deletable; a group walk with two little boots).
- **March mode** (replaces Home while `phase` is `march`; `?march` forces it, on any host): the same route card, now for the night (all
  eleven stops, the yellow stretch is what has been walked tonight, Llum at the last stop tapped). One big button (76 px tall)
  "Estoy en {next stop}" (first "Estoy en la Plaça Güell") stamps it with the time into `marchLog`; Llum walks the stretch (skippable,
  none with reduced motion), says a `march` line, sound `success`; `App.busy` around it. Under it: **Deshacer** for the last stamp,
  how far along in words, km walked and km left to Lluc, the next stop and its distance, and tonight's stamps (newest first) with their
  times, each with its card "Ya estoy en {town}" (time, km walked, km left, the night scene with Llum and the stamp; the start's card is
  "¡Salgo hacia Lluc!"). At Lluc: the sunrise over the card, the medal, `win`, a `lluc` line and the big "¡He llegado a Lluc!" card with
  the total time. No name on any card.
- **What's new** (`#/news`) and the **changelog** (`#/changelog`), from the footer. Backup from the footer (`Kit.backup`).

## Llum
- **Tap to talk:** a spoken line for the moment (mood, how near the next town is, the season, the night walk).
- **Moods:** sleepy when nobody has walked for days, stretching when a walk is due, dancing after one.
- **Walks along:** logging a walk animates Llum along the route to the new place (skipped with reduced motion).

## Data

### `data/lines.json`: the mascot's line pools, keyed by moment
Same number of lines per language; 12 words at most, no emoji, symbols or digits. Pools: `hello`, `poke`, `fresh`, `ready`, `sleepy`,
`near` (next town is close), `logged`, `short` (counts for the week), `weekWon`, `town` (with `{name}`), `caught` (a friend's challenge caught, with `{name}`), `streak`, `night`, `march`,
`lluc`, `secret`, plus what the kit needs.

### `data/news.json`: What's new, newest first

### `data/route.json`
```jsonc
{ "march": "2027-08-07", "start": "23:00", "total": 45,
  "stops": [{ "n": 1, "id": "pontdinca", "name": "Pont d'Inca", "km": 4, "alt": 35, "date": "2026-12-19", "goal": 10 }],
  "profile": [[0, 29], [4, 35]] }   // km, altitude: the stops plus the extra drawing points
```

### On the phone (`localStorage`, prefix `cami-a-lluc.`)
| Key | What |
|---|---|
| `lang`, `mute`, `newsSeen`, `lastVersion` | the shell's |
| `walks` | `[{ "id": 1, "d": "2026-12-05", "km": 5.2 }]`, ids never reused; `"g": 1` on a walk logged "En grupo" |
| `reto` | `"consell"`: a friend's challenge, the furthest town still ahead (cleared once caught) |
| `stamps` | `{ "pontdinca": "2026-12-12" }`: the day each training stop was first reached (kept when a walk is deleted) |
| `marchLog` | `{ "consell": "2027-08-08T02:10" }`: the stops tapped on the night, local time to the minute (the undo window lives in memory only). Entries outside the window are ignored and dropped on the next stamp. A rehearsal never writes here. |
| `walkId` | the last walk id given, so ids are never reused even after a delete |
| `since` | the day the app was first opened (for the mood before any walk) |

Clarifications from building the screens:
- Where Llum stands comes from the walks (the longest one), so deleting the longest walk moves Llum back; the stamps in `stamps`
  stay inked.
- Palma is the starting point: its stamp, like Coll and Lluc, is inked only on the night (`marchLog`), never by training.
- The walk share card shows the km as the big value with "hoy", "ayer", "el martes" (the past week) or "el 16 de febrero" as its label (2026-12-06: a short "mar" read as "mar", the sea); the town card shows the town's km with the
  label "desde Palma" (a 14 km walk may ink three towns, so a bare number confused).
- `?today=YYYY-MM-DDTHH:MM` also fixes the time (the clock then runs on from the page's opening): march mode and its stamps in tests.
- `?today=YYYY-MM-DD` fixes the day for tests and screenshots, on localhost and 127.0.0.1 only.

## Shell
Shared with every RV Labs app: see the [RV Labs conventions](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/CONVENTIONS.md).

## Later
- The organizers' own km table (their "Anexo 1") when the 2027 edition is announced; confirm the date.
