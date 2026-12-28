# Changelog

All notable changes to Camí a Lluc. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.6.0] - 2026-12-28
### Added
- Share the app: a button in the footer sends its name and address to somebody (kit 1.9.0).
- Service worker cache `cami-a-lluc-0.6.0`.

## [0.5.0] - 2026-12-28
### Added
- **Upright on phones** (kit 1.8): a phone on its side shows Llum, a phone that turns and "Turn your phone upright!" (`kit/turn.js`), and the app rests under it until it is upright again. Tablets and computers never see it.
### Changed
- The two-column home of a phone on its side is gone.
- The manifest's `orientation` is `any`: `portrait` also locked the installed app on a tablet.
- Tests: 1280×720 (tablets, computers) instead of 640×360 and 844×390, and one for the turning screen.
- **Kit 1.8.0** (from 1.7.1). What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.5.0`.

## [0.4.3] - 2026-12-28
### Changed
- **Kit 1.8.0** (from 1.7.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.4.3`.

## [0.4.2] - 2026-12-23
### Changed
- **Kit 1.7.1** (from 1.6.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.4.2`.

## [0.4.1] - 2026-12-23
### Fixed
- Catalan: «Xit», not «Xxt», in the mascot's secret line.
- Service worker cache `cami-a-lluc-0.4.1`.

## [0.4.0] - 2026-12-08
### Changed
- Pick a day for your next walk, share a dated Llum invitation, and see how many outings you logged this week.
- Service worker cache `cami-a-lluc-0.4.0`.

## [0.3.3] - 2026-12-07
### Changed
- **Kit 1.6.1** (from 1.6.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.3.3`.

## [0.3.2] - 2026-12-07
### Changed
- New address: https://lluc.rvlabs.app/ (it was https://grojasv.github.io/cami-a-lluc/, which now redirects there). `app.json` has `subdomain` and the new `url`, `CNAME` holds `lluc.rvlabs.app`; `og:url`, `og:image`, the README, `SPEC.md` and `CLAUDE.md` name it.
- Share cards, group-walk invitations and march cards link to the new address; when `app.json` cannot be read they fall back to the app's own address (`Kit.base`), not a written-in one.
- `validate.mjs` checks `og:url` against `app.json` `url`; the share tests expect the new link.
- **Kit 1.6.0** (from 1.5.0): 1.5.1 adds the `subdomain` field, 1.6.0 changes only the voice recording tool; the clips are unchanged.
- Service worker cache `cami-a-lluc-0.3.2`.

## [0.3.1] - 2026-12-07
### Changed
- **Kit 1.5.0** (from 1.4.0): the language switch and Llum's speech bubble are the kit's.
- The first open follows the phone's languages: the first of Catalan, Spanish or English in its list, else English.
- The language switch is built by the kit (`L.switcher`), CA · ES · EN with 44 × 44 taps; the app only sets its look with tokens (the joined pill, a 1 px edge, muted letters, the lamp yellow when pressed). It is a little taller (40 px).
- Llum's bubble is the kit's (`kit-bubble`, `data-tail="bottom"`): the tail is joined to the outline and points down at Llum wherever she is on the route (`walk.js` sets `--kit-tail-at`), at both ends too (it was held back 10 % from each end, and pinned at 88 % after the night). The outline is an opaque 1 px edge, the shadow a drop-shadow the tail shares. 12 px between the bubble and the card on short screens, for the tail.
- `validate.mjs` checks the switch and the bubble (`langProblems`, `bubbleProblems`); browser tests for the first open, the switch and the tail.
- Service worker cache `cami-a-lluc-0.3.1`.

## [0.3.0] - 2026-12-06
### Changed
- **Kit 1.4.0** (from 1.3.2): the RV Labs family rules for mascots, icons and the name under the icon ([the skeleton's conventions, § 8](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/CONVENTIONS.md#8-the-mascot)).
- The icon is drawn by the kit's shared recipe (`kit/tools/icons.mjs`): Llum's real face, bigger, on one flat night blue (`#2b3967`), with a thicker outline; no rays, no stars and no glow round her. A maskable set of its own in 192 and 512, fitted inside the safe circle.
- `docs/mascot.svg` is in the frame all the RV Labs apps share (238 × 220, the feet on one line); Llum stands 180 high in it, not the usual 186, so the stars over her head fit the frame.
- On the dark theme Llum wears the kit's thin warm rim (`--kit-rim`) instead of the blurred blue halo. The share card keeps its own halo.
- The name under the icon is now `Lluc` (it was `Camí a Lluc`, which a launcher cut); an iPhone is told it too (`apple-mobile-web-app-title`).
- Service worker cache `cami-a-lluc-0.3.0`.

## [0.2.0] - 2026-12-06
### Added
- Challenge links: every training card's link carries your town (?reto=); a friend who opens it sees a faint second Llum waiting there and "Alguien te espera en {town}", the result celebrates catching up (a new caught pool of Llum's lines, 44 Spanish clips recorded) and its card "¡Te he alcanzado en {town}!" goes back round with their own town.
- Group Saturdays: "Proponer caminata" by the next town's date opens an invitation card for that Saturday; the log sheet's "En grupo" tick marks a walk (g: 1) with two drawn boots in the Pasagüell and "juntos" on its card; nothing else changes.

### Changed
- Service worker cache `cami-a-lluc-0.2.0`.

## [0.1.7] - 2026-12-06
### Fixed
- When Llum walks up to a higher town (the result, a stamp on the night), the route card has the sky she needs before she moves, or grows gently: it never jumps, nothing under it moves when she arrives (the bubble keeps the height of her arrival line), and her hat never reaches the bubble on the way. No animation with reduced motion.
- Llum's arms get the same wider ink edge as her legs, so they read on the light theme when she is small; link preview, docs/mascot.svg and README phones made again.
- Service worker cache `cami-a-lluc-0.1.7`.

## [0.1.6] - 2026-12-06
### Changed
- The line that says what the event is sits at the foot of the route card (it crowded the countdown and covered Llum with large text) and shows while Llum is at Palma or Pont d'Inca; Llum is always on top on the card, so a tap reaches her; the new browser tests run with reduced motion where the animation is not what they check; CI gets 20 minutes.
- Service worker cache `cami-a-lluc-0.1.6`.

## [0.1.5] - 2026-12-06
### Changed
- The night and the result, fixed: a rehearsal with ?march is never kept for the real night (and old rehearsal stamps heal), "Estoy en otra parada" for a missed stop, the undo's toast never covers Saltar; the result shows the km and the week bar filling, Compartir and Listo on screen at 360×640, Llum's line waits for her arrival and follows the language, a past week won never shows today's streak; home says what the event is, Llum floats over the stretch walked, deeper stamp inks at dawn; wording fixes, share cards say "ayer" or the weekday, Mallorcan Catalan throughout.
- Service worker cache `cami-a-lluc-0.1.5`.

## [0.1.4] - 2026-12-06
### Fixed
- A seasonal hat (or a raised arm) never covers Llum's bubble: where she stands high on the card, the card takes more sky on top, in every season, pose and size.
- Every screen has exactly one h1 (the app's name, for screen readers, where a screen has no title of its own).
- The top bar's language buttons, the brand, the Sound button and the log sheet's "Another day" take a tap of about 44 px (the language buttons are a little wider; the rest look the same).
- The Sound button is a drawn speaker in the text colour (the emoji was too dark on the night blue); it is pressed while the sound is on, as its label says.
- The Camí tab, the "where you are" card and the result's route line show the moon instead of a boot left from the earlier mascot.
- Llum's thin legs have a slightly wider ink edge, so they read on the light theme when she is small; icons, link preview and README phones made again.
- app.json shelf blurb matches the RV Labs website.
- Service worker cache `cami-a-lluc-0.1.4`.

## [0.1.3] - 2026-12-06
### Changed
- **Kit 1.3.2** (from 1.3.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.1.3`.

## [0.1.2] - 2026-12-06
### Changed
- **Kit 1.3.1** (from 1.3.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `cami-a-lluc-0.1.2`.

## [0.1.1] - 2026-12-06
### Changed
- The first towns' labels stay inside the route card with large text.
- Service worker cache `cami-a-lluc-0.1.1`.

## [0.1.0] - 2026-12-05
### Added
- Home: the countdown to the night walk, the route from Palma to Lluc as a night profile with Llum on it, the town reached,
  the next one with its target Saturday, and the week bar with the streak.
- Logging a walk: the km of each walk, today or a past day, with a result where Llum walks the stretch and says what changed.
  Short walks count for the week.
- Stamps: every town reached inks a stamp in the Pasagüell, the only reward.
- Share cards after every walk and at every town, with the app's address and no names.
- The Pasagüell: the stamps as a passport page first, the night's stamps with their times, then the totals and the walks (deletable).
- March mode for the night itself (from 18:00 on the march date, or `?march`): one big button stamps each real stop with the time,
  from the Plaça Güell to Lluc, with an undo for a mis-tap, km walked and left, a card per stop, and at Lluc the sunrise, the medal
  and a card with the total time. After the night Home keeps the medal and the time taken.
- The result after a walk can be skipped with a tap.
- Llum, a cheeky walking moon in little boots, with lines for every moment in ES, CA and EN and a recorded Spanish female voice.
- Started from [rvlabs-skeleton](https://github.com/grojasv/rvlabs-skeleton): the shared shell, the intro, the service worker and the scripts.
- Service worker cache `cami-a-lluc-0.1.0`.
