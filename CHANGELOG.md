# Changelog

All notable changes to Camí a Lluc. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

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
