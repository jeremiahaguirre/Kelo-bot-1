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
Next, in order
0. When fix/gloves3 (23ad6d8) meets this branch in js/workshopnorth.js garageHallVisit / garageGloveCtx: the plain bay wins; its glove box by the pit goes to the oil change's place at the
   column lifts (bay 3, stand by js/garagehall.js hallLiftSpot('columns')); its fix of the half-way stop was for the pit's own walk (bay.kind 'pit'), which no longer exists: keep garageGloveCtx(bay), check the oil change on a dump truck still passes.
1. (Workshop #19) Contact sheets (task 4): scripts/floor-views.cjs has spots for all floors now (workshop1b ... north4b, weldwing, garagehallb), but it draws floors 2 and 3 without
   decks and machines (the game shows them only for the floor he or a visitor is on), so its day sheet is no base for suggestions. Use js/shopvisit.js areas (as scripts/perf-floor-ab.cjs SEAT does), day 12.5 and night 22.
2. Then the short list of suggestions to the coordinator; build nothing from it.
Open
- Climbing down from the bulldozer after backing out he moves up to 0.29 u a frame at 30 fps (about 9 u/s) for some frames (vehClimbOut, js/vehicles.js, Driving's).
- Tires and hydraulics of tracked machines still go on the column lifts ("under the track frames"); only the oil change was changed.
- Not measured: frame times with the new things in the hall (static ones are joined per material).
Commands (all on their own fast clock, scripts/live-clock.cjs)
- node scripts/live-oil.cjs "A pickup truck" [shots dir]     (about 2.5 min; SKIP=1, TO=<step>, DONE=... for a stage; OLD=<site of main> STORE=<file> for the old save)
- TOOL=machines node scripts/live-bench-tools.cjs _site shed     (3-4 min)
- WARP=1 QUICK=1 UP=1 MAX_S=700 node scripts/live-wood-job.cjs woodshop '{"make":"dining table"}'     (6 min)
