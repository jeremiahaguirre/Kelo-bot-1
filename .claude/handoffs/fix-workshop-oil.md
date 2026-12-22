Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-oil (Workshop work #18), on trial/thirtyseventh + origin/main 8866b6bf (the large update). No attribution lines.
Done
- 1 BUG-82, js/oilchange.js (new; the oil parts of js/maintenance.js and js/garage.js are gone). One sequence, three set-ups (garageLiftFor): lift4 cars, columns
  big machines on wheels (raised so the underside is 2.62 u over the floor, plug at 2.12), floor tracked and drum ones (drain valve and filter at the side).
  The coordinator's yes for the column lifts and the floor; bay 2 is a plain garage bay now (BUG-168, Jeremiah 2026-12-22): grating, rail and texts gone.
  Things in the hall: oilKitMake (pan, wrenches, shelf, drums with pump, dolly with hose). Rolling: oilPushPoses / oilEasePoses / oilRoll. What is done is saved in v.oilDone;
  an old save's v.hallWork.oil (steps of the old pit) becomes that (oilDone).
  Live, complete, even clock: pickup result true, 0 jumps (its funnel moved beside the jug after that run, that stage again: worst hand 14.7 cm); dump truck true, 0 jumps, 17.8 cm;
  bulldozer true, 0 jumps, 22.8 cm at the filter; cured since, that stage again 10.2 cm. A save made in the old build's pit after the drain step: goes on at the filter, true, 17.8 cm. 0 page errors in all.
- 2 BUG-166: dining table live to its end: result true, worst hand 18.0 cm, nothing left in his hands, 0 page errors. The 0.89 u step: he rides the e-scooter there at 17-18 u/s, one slow frame; no jump.
  js/machines.js wsSetDownLow (bends down with the supplies), js/woodshop.js woodPieceUp(piece, ctx), woodBend, hands slide along the board at the sander.
- 3 js/benchtools.js: soldering (iron from its holder, reel in the left hand), drill press and band saw on a bench of their own right of the sawhorses (BENCH_MACH).
  Live to the end: result true, 0 jumps, 0 page errors; iron 8.8 cm, saw 18.0 cm, press 20.5 cm in one frame (the feed handle's rest moved since, that frame not run again).
- 4 (Workshop #21) BUG-194, a garage job gone on with after a reload, live (scripts/live-oil-reload.cjs, a save at each stage, each loaded in a page of its own):
  oil change on the pickup at 8 stages (draining, plug, filter, hood, refill, dipstick, gloves, reversing) and a hydraulic repair on the dump truck at 3 (seals, refill, columns back):
  each booked once, no supply twice, hands and gloves empty, home, wear 0, 0 page errors. One step of 0.37 u as the page loads with him under the truck, before he goes on.
  A reload before a job's first timed step still loses the job (no cycle is saved yet; true of every machine job): the vehicle stands on the yard, v.oilDone / v.hallWork keep what is done.
  v.oilDone: drained, plug, filter, air, emptied, poured (supply taken), filled, all; pan [x, z, h, heavy] and lv: where the pan stands with what lies on it (oilPanAsLeft).
  v.hallDone: every step done but not booked (plan.over(): 'drive' or 'book', js/machines.js wsCollectCycle). Both go in the plan's finish.
- 5 Glove box glovesG2 between the doors of bays 2 and 3 (0, 12.45); no 'pit' left in the code. Truck hydraulics: seals 5 and refill 4 game minutes (30 and 30 before), gone on with by v.hallWork.hydraulics.
- 7 READY: 1ad26e7 (main 7227f270 and trial/fiftyfifth 519e64d merged), clean checkout: 3156 pass, 0 fail, 0 skipped; syntax, duplicate names, build:site, build:web, smoke 154 / 0, old save from main 54cfb98c,
  an old save half way through the pit (dump truck, from main's build) to its end, 0 page errors. After the merge again live: 3 reload stages of the oil change, 2 of the hydraulic repair, the oil change on the dump truck,
  soldering, drill press and band saw (0 jumps); the tube notching ran with 0 page errors, its hands not measured. Moves of js/metalbench.js, js/trackservice.js, js/benchtools.js go by keloClock (coordinator's order; tests/plain-clock-moves).
  The hall's own cost of the oil things, on and off in turns on one page: 0.3 ms Low, 0.2 ms High (quartiles -0.5 to 0.8). In the old-save run he moves up to 6 u a frame in the first 0.7 s: the script had just put him at the truck; cause not looked into.
- 6 Frame time of the hall (scripts/perf-hall-ab.cjs, in turns, both orders) against main 7fbee9c: High 13.2 / 13.2 ms, Low 9.68 / 9.93 (four pairs, swings of 0.9). From 82ceb04 (Workshop #20), changed here: oilStillOn's copy
  has its own materials (the red drum stood lit in the shade on High: three.js mixes up a material shared by meshes with and without receiveShadow), is made anew at another graphics level (oilStillLook), and all plain
  paints are one piece with roughness and metal per vertex. Still against real, same camera: 8 of 921,600 pixels off by at most 3 of 255, Low and High.
Next, in order
0. When fix/workshop-next merges this: keep this branch's oilStillOn / oilStillPlain / oilStillLook; its hyd stop (c93b0e8) needs `rest: true` beside `resumable: true` (a reload after the drain left out the refill) and
   v.hydDone deleted in finish, not in oilChange (which marks 'all' now).
1. Contact sheets, the drill press hand (BUG-185, 19.0 to 20.8 cm in one frame as he lifts the bar away, still leaning: js/benchtools.js benchMachineBack) and the tracked machines' other jobs (BUG-186): Workshop #19, fix/workshop-next. scripts/floor-views.cjs draws floors 2 and 3 without decks and machines: go by js/shopvisit.js areas instead.
Open
- Climbing down from the bulldozer after backing out he moves up to 0.29 u a frame at 30 fps (about 9 u/s) for some frames (vehClimbOut, js/vehicles.js, Driving's).
- Tires and hydraulics of tracked machines still go on the column lifts ("under the track frames"); only the oil change was changed.
- Truck hydraulics (wheels, on a lift) still without real tools: hands on the drain and the hood, no caddy to be seen. Workshop #20's hydraulic dolly and drain (oilJob.hyd, c93b0e8) do it for tracked machines: use them for trucks once merged.
Commands (all on their own fast clock, scripts/live-clock.cjs)
- MAX_S=1500 SAVES=<file> node scripts/live-oil-reload.cjs [site]     (15 min for 8 stages; SERVICE=hydraulics NAME='A dump truck' STAGES='New seals,Refilling')
- node scripts/live-oil.cjs "A pickup truck" [shots dir]     (about 2.5 min; SKIP=1, TO=<step>, DONE=... for a stage; OLD=<site of main> STORE=<file> for the old save)
- TOOL=machines node scripts/live-bench-tools.cjs _site shed     (3-4 min)
- WARP=1 QUICK=1 UP=1 MAX_S=700 node scripts/live-wood-job.cjs woodshop '{"make":"dining table"}'     (6 min)
