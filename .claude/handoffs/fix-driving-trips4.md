Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving trips #4 (2026-12-24), branch fix/driving-trips4, from 2cf871db. Base of update 4. No PR, no AI lines
Game code c4b81e44. All plays on High's checker, seed 7, one play each unless said. "Live" is 8c6d6d21.
## Cured and played
1. Quarry shift from the drilling: "crushing", 1567 s without LA, 1546 s with LA (start build: "machine out of reach"). No vehicle in a thing. Two causes: (a) past the planner's grid and over 160 u from its place the loaded rig drove straight at it, stuck at (-100,-128) and arrived slanting: now by a point of the Quarry Haul Road (js/lowloader.js articOver); a rig given up as "stuck" backs out and plans again (js/vehicles.js heldUp). (b) the dump truck turned where it had been loaded and met the excavator: 10 u straight ahead first (js/quarry.js).
2. BUG-558 (live too, 2.8 s): the weighbridge is flush, in a level bed (js/quarry.js quarryScaleBed; stripping the yard takes 0.5 u off it aslant), at z -170, was -165. The real cause was the trailer: rigid with the tractor, a degree of slope put its tail 0.3 u into the ground anywhere. It has its own slope now (llTrailerPitch). Low-loader both ways: 0.
3. BUG-553 (live too, does not even reach the bins): 788 s with and without LA, truck in its bay. farmGo did not know the drive's "near enough".
4. BUG-522, pickup at (66,-90) with LA (live fails): 230 s, 0 touches. Which end is lifted now asks for the whole way (maintTowEnds); 8 s of planning.
5. Hooks of grader and combine: towed to the hall. Live fails with both. js/maintenance.js MAINT_LIFT_TRUCK.
6. BUG-507: he rides to the level place below the bank without a refusal, that counts as there, and home. Live: "false".
## Not faults
- BUG-549: the mixer breaks down on the way (low oil pressure, tow asked); wt.cjs gives him no wrecker. Unbroken it gets home, here and live.
- v4b's paver is refused because that part has no low-loader. With one (x4.cjs p4) live refuses both ways; here it is carried to the site, stops 3.4 u short of its mark ("false", something drawn at (73.9,-139.9)), and gets home (true).
## NOT cured
- Quarry from the start, without LA: steps 0 to 4 true, then the rig with the crusher, coming south at x 65.8, is held by the parked grader at (66,-147); backing out 8, 16, 30 u finds no way (3 tries). With LA the same step: the rig goes round by the lake and clips something at (91,33). Live (played without LA) stops at step 3. Ideas: drive the grader aside first, or a whole way to the grid's edge from (110,-53) (it finds none in 0.1 s).
- Tows from (20,-30) and (40,-28): the planner has no way out for the wrecker from either end; live fails too.
- BUG-511 not worked on beyond one play: the bike stops at (5.5,-6.8) and (-5.3,6.7). BUG-515: not seen in 5 trips with LA round the hall (hc of x4.cjs).
## Beware
- A play put down half way (mk3.sh from (-22,-86)) ends well on the start build too: only the whole shift shows the fault.
- LATE=1 sets the quarry to stage 5; "from the start" sets it back itself.
- run.sh takes one of four locks (slot/1 to 4), so any number of lists may wait together: never more than four browsers.
## Gates on c4b81e44
build:web ready; smoke 168 real models, 0 page errors, 0 local 4xx; a save of live loads, 0 page errors, LA, vehicle and planted edit kept (its wallet was 0: money not proven). test:affected and the table: running, see below when done.
## Not run
Full npm test, frame times, pictures of the weighbridge's new place and of the leaning trailer (measured only, never looked at).
