# fix/la-station: LA Station after the drawing (LA station #1 -> #2)

Read first: `.claude/plans/la-station.md` (the drawing point by point, numbers), then `js/lastation.js` (all of the station; new file).
Drawing: `git show origin/design/map-plan:docs/design/la/la-station-studio-concept.jpg`. Axes: x from the glass front (LA-local 294.53), z from the hall's
middle (LA-local 131.26; south +), y over the street; 1.6 = 1 m. The drawing's own viewpoint: camera LA-local (239, 10.5, 194.8) to (317, 12.5, 132.8), 77 deg wide.

## Stands
- Models: `tools/blender/la-station/hall.py`, `line.py`, `stkit.py`, numbers in `plan.json` (repeated in js LA_HALL, compared by tests/la-station-look.test.js).
  Build: `PYTHONPATH=<numpy 1.x for python 3.12> blender -b --python-use-system-env --python <script>` (pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2").
- Hall: roof line, trellis, leaning column, glass front with the round corner, canopy on five wedges, letters (two rows back to back, one-sided material:
  read right from the street and from the gallery), white wing with a cafe front.
- Line: rail 7.24, platform 9.0, 6 in 100 down to the mouth at rail 1.67, the hill (laBuildTunnelHill), three stairs, two lifts (stand still), platform roofs.
- Hall inside: gallery from the mezzanine to the upper door; ticket machines, board, seats. Ways: W.station.toMezz / toPlaza / fromPlaza / toPlatform; the footbridge from the mezzanine: stationBridge.across.
- The models load with LA's scripts; js/latrip.js waits up to 12 s for them; without them laStationPlain stands (seen: it works).
- Parking 21 u north; bus and taxi at the kerb; no palms between the street and the hall.

## Known, open
- The footbridge hides the wing's upper storey from the drawing's viewpoint (deck at eye height). It can only stand between bank and cafe (z 99 to 139): to be told to Jeremiah.
- laBoard's "no ticket" way back (js/latrip.js) walks straight from the platform to the machine: it needs the stair (toPlatform reversed).
- Part 4, plaza: cafe tables with umbrellas (by the leaning column and before the wing), sign board, beds with trees and bushes (x 12 to 19 and 25 to 31, z 29 to 43; under
  the front stair and its post), people with cases, a cyclist, people behind the glass, a second bus. W.walkBlocks for all of it; the way along z 0 to the door and the stairs' feet stay free.
- Part 5, the train against the drawing: not begun. Outside stairs: floors and points are there (W.station.stairs), nobody walks them yet.
- Not run: frame time against the trial, entering LA's time, old saves, night pictures, footbridge both ways, going home, Kuber and bus, touches, whole affected tests, build:web, smoke.

## Run so far (30 December)
- Trip out (play-check --part latrain1) and home (latrain2), Medium, 9:00: both "done", 0 page errors, no long stands; the only jumps are the change of world and the train's start. Walked: platform, gallery,
  footbridge out, front door in, ticket, hall stair up, platform, train. NOT walked: hall stair down and out by the front door on arrival; footbridge in; anything at night.
- Affected tests: `node scripts/affected-tests.mjs 386443be` (origin/main has no merge base in a shallow clone): 86 of 718 files, one failure (the bin's place in the source), cured, that file and bundle-load 312 of 312 after it;
  the 86 were not run again as a whole. build:site, build:web, smoke (0 page errors).
- Sheets: docs/la-station/sheet-1.jpg, sheet-2.jpg, by scripts/la-still.cjs; hours 9.2 and 17.4 (7.6 is night at this season). The train is missing in them: put one at W.station.stopS before Jeremiah sees them.

## Seen in the pictures, to do
- The glass is greyer than the drawing's warm front, most of all in the morning; the girders in shade go very dark blue; the front stair's steps are open underneath (drawn closed).
- The south edge of the plaza ends straight against bare ground (z +60).
- The models took 3.5 s to load under the software renderer, 12.4 s with two browsers at once (the trip waits 12 s at most): measure entering LA against the trial, and make the files smaller if needed (0.95 MB each).

## From the coordinator (plan approved 30 December; the message arrived after the work above)
1. The tunnel's hill must look like land that belongs there: from the street, from Explore above, from the train. Seen so far only from the line and small in the trip's pictures: it stands alone on flat ground, so it needs work.
2. Check what hung on the old numbers: Kuber and bus stops, traffic at the kerb (the standing bus and taxi are new there), the station parking, explore.js's station view, lalook / lashops / lalife. Changed so far: lacity (camera box), lashops (hall lamp), lalook (flag), labridge, latrip.
3. The ride: out of the tunnel he should see the town come up. Now he sits facing east, over the other tracks (play-check --part latrain1 --from 134 --to 160).
