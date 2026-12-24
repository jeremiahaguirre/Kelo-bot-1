Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving trips #3 (2026-12-24), branch fix/driving-trips3, from 89dac851. For update 4. No PR, no AI lines
## Done (all played on High's checker, scripts below)
1. v9, fuel trailer: 303 s, now 259 to 265 (seeds 7, 11, 23, with and without LA; no touch). The nine places under a rig's sides (BUG-545) each asked for the ground grid: one look for a way 3.4 s, now 0.09 s, same ways (57e61800: 0.6 s). BUG-554: a way is found at once (wider last curves, FUEL_TOW_BENDS: on its tightest circle the short trailer folds too far), one drive, no getting out and in. The clock gains nothing by it: planned ways are driven at 2.4 u/s times up to 1.6 (js/manoeuvre.js, vmax), a plain drive at about 10. That is where the rest of the time is.
2. v8: the ball was dragged out of the coupler as the truck set off, after unhitching. Trailers stand on a jack now, he cranks it (js/trips.js tripJack, tripStandTrailer). 0 touches, 4 plays; 276 s, was 262. Looked at in pictures while hitching up, not while unhitching.
3. BUG-547: (a) the leather gloves on his hands held the excavator; (b) sent to load beside the parked paver, only its middle was looked at (LA); (c) no whole way for the rig past the grid's edge (articWholeWay `gate`) or from a folded stand; (d) it backed along its own tracks into the excavator it had let down (articBackClear, drvArticLeaves).
   Played: without LA from the excavator chained on the rig, seeds 7 and 11: "crushing", 468 and 449 s, rig home. With LA the shift after the blast, seed 7: "crushing", on an earlier build (n6, before (d) and the folded stand). NOT played: the shift from the drilling on the final code, "quarry:from the start", LA on the final code.
4. BUG-548: a machine that stands in its place is left there. Whole job true: seed 7 without LA 1636 s, seed 23 with LA 1677 s.
5. js/fuelhose.js cure of 382edad6 taken over (0ab8569c).
## The table, seed 7, 20 parts, start (89dac851) / now (95d4106f), 80 plays, all to the end
no LA: vehicles in things 0.26 / 0.06 s, he 2.48 / 1.96 s, trips not finished 6 / 6, 3230 / 3204 s. LA: 0.26 / 0.06 s, he 1.78 / 1.36 s, 7 / 7, 3349 / 3315 s. No part longer by a tenth; v9 265 s, was 303 (LA 297). Live not played again.
test:affected from 89dac851: 224 of 224 files pass (on 95d4106f's code).
## New, not cured
- The low-loader goes through the deck of the quarry's weighbridge, (-169,-160): a plate 4.8 x 28.8 u, 0.3 high, up to 163 cm by the checker, 1 to 1.8 s. He himself stands on it (js/quarry.js, "What he stands on at the weighbridge"), wheels do not. Live not looked at.
- The checker counts the gloves on his hands as touched by what he drives: its fault; res.py leaves them out.
## Next
BUG-549, 522, the paver's haul (v4b, seed 7: refused at once, 0 s, on the start too: "runs on tracks: it goes to another site on a low-loader, and ...", the rest cut off; js/lowloader.js says that only where lowloaderFor finds no rig. Why it finds none there: not looked into), 553 (grain haul, farmPark), hooks of grader and combine, 507, 511, 515. For 522 see fix-driving-trips2.md, and try B.bends in js/maintenance.js's articWayJob call.
## Not run
Frame times, old save (trailers of an old save stand with the jack up: only a unit test), build:web.
## Tools (folder; paths are this session's)
setup.sh of trial-eightysixth/last-round, then these into <scratch>/t. bs.sh NAME builds a site. tr.cjs: P=v9, part xv9, any part with a timeline; jt.cjs: J, PREP, RUN: any job; q3.sh the quarry from the loaded rig, q5.sh the rig home; fw.cjs what a look for the fuel trailer's way costs; res.py results in short, trc.py NAME 'pattern' from to: the timeline.
