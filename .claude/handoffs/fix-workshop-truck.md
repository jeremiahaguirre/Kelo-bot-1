Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-truck (Workshop work #23), from fix/workshop-oil 1ad26e7. No attribution lines.
Done
- 1 Hydraulic repair on trucks: the sequence of the tracked machines (js/oilchange.js with oilJob.hyd), now for every machine. New in js/trackservice.js: hydLineMake (the leaking line at the tank), hydSeals (wrench off the grate,
  fitting apart by hand, worn O-ring laid on the old filter, a new one from the tin on the pan's grate, oiled, together, tight): 5 game minutes (4 on the floor); refill 3 + sight glass 1. A dump truck's box goes up and down
  twice on the yard (trackBleed). Saved in v.hydDone; an old save's v.hallWork.hydraulics (1 to 3) becomes that (oilDone(v, true)).
  Live to the end, even clock: dump truck, heavy tow truck, grader, excavator: result true, 0 page errors. Hands at the tools at most 19.0 cm; 23 cm in one frame as his hand gets to the pump's pipe (js/oilchange.js oilEmpty, there before).
  Cured with it: the grader's nozzle was 1.5 m out of his hand, in its oil change too (S.fill). The tow truck: steps of 0.26 to 0.28 u a frame as he climbs out (Driving's vehClimbOut, known).
  A reload lost the whole job, on tracked machines too: only steps in js/machines.js WS_CYCLES.garage are saved, now 'Hydraulic oil draining' is one. Before the oil runs a reload still loses the job (true of every machine job).
  Reload, live, dump truck, 8 stages (drain, old filter, O-ring, pumping, dolly, refill, sight glass, cylinders): each booked once, hands and gloves empty, home, wear 0, 0 page errors; at the refill and the sight glass
  one step of 0.36 and 0.37 u in the frame the page loads (the oil change has it too).
  A save made on main 40b53976 at its 'New seals' step (main keeps only the running cycle, no v.hallWork): goes on by itself, whole job, booked once, 0 page errors. That one drain takes over main's 30 game minutes, once.
- 2 BUG-225: js/lighting.js keloModelColors, called by wshGlb and woodGlb. Not the define KELO_LINEAR_COLORS: clone() drops it. Sheet: fix-workshop-truck/bug-225-colours.jpg (High and Low, noon and 22 h); share of white pixels
  0.00 to 0.01 %. The garage hall's machines look the same as before: they had the Workshop's own finishes already.
  js/additive.js WSH_SAYS_LINEAR: metal-bench, metal-hand-tools, work-bench, weld-tools mark their colours themselves (Workshop #22).
- 3 BUG-117 seen live, whole job, twice: fix/solid-vehicles 69bcd53d (the build Driving #28 named) and fix/driving-hands2 f01c5426: true, 0 jumps, 0 in the town, 0 page errors. Set up: concrete stock full, jobs shortened, nothing drawn.
  trial/fiftyeighth: the mixer gives up at (58, -31), so the set with this needs Driving's branch.
- 4 BUG-166 is in the trials. BUG-206: b40ae869 cherry-picked, its own live proof is Workshop #20's.
- READY: 2518290c (trial/sixtythird merged), clean checkout: 3237 pass, 0 fail, 0 skipped; syntax, duplicate names, build:site, build:web, smoke 161 real models / 0 page errors, old save from main 40b53976 ok. On that build again
  live: the dump truck's hydraulics (true, 0 jumps), three of the colour pictures. The reload stages ran before the last two merges (gate build of 97eba4f1 for the save from main).
Next (coordinator's order, 2026-12-22 21:19 UTC), on a new branch fix/workshop-truck2 from origin/trial/sixtyfifth (this branch is joined there); nothing of it is begun
1. Frame times in turns with main at the plain bay with a truck in it, High and Low (scripts/perf-hall-ab.cjs <main site> <site> high|fast, nothing else running); scripts/solid-check.cjs on the garage parts, main against the trial.
2. BUG-250: js/workshopnorth.js (north_building.glb, pillar_jib.glb) and js/weldcrane.js (weld_jib.glb): keloModelColors(gltf.scene) where rec.scene is set. Tell Workshop #22 about weldcrane.js first. Pictures by day and night:
   scripts/workshop-colors.cjs has the views north1, wood, metal; a view on the cranes is to be added. Look for clad, frame and deck: some get their own materials in northApplyGlb.
3. BUG-206 live once: SERVICE=engine node scripts/live-oil.cjs "A dump truck" (not tried with that service; SERVICE is passed on to the job).
4. BUG-249: a machine job survives a reload before its long step has begun, for all machine jobs, booked once, nothing used twice. Cause as read: a job is saved only once a step listed in js/machines.js WS_CYCLES begins (wsCollectCycle takes it
   up again). Build on cdd7121 and 2713281 of fix/factory-line3 (where he stands after a reload inside). Check: scripts/live-oil-reload.cjs with STAGES of the first steps ('Rolling the column lifts,Raising the').
Then full gates (OUT=<dir> .claude/handoffs/full-gates.sh <worktree>) and READY.
Open
- Not run: scripts/solid-check.cjs (its parts do not cover the garage hall on foot), frame times (nothing is drawn more while no job runs but a tin and a ring in the still copy).
- The north building (north_building.glb) and the jib cranes (pillar_jib.glb, weld_jib.glb) are loaded by js/workshopnorth.js and js/weldcrane.js without either cure: read in the code, not measured.
- Mixer and grain truck: hydraulic repair only by unit test (they do not wear hydraulics, only when asked for).
Commands
- OLD=<main's site> OLDAT='New seals' STORE=<file> SERVICE=hydraulics node scripts/live-oil.cjs "A dump truck"     (a job begun on main)
- SERVICE=hydraulics node scripts/live-oil.cjs "A dump truck"     (1 min)
- SERVICE=hydraulics NAME='A dump truck' STAGES='Hydraulic oil draining,Refilling' MAX_S=1500 node scripts/live-oil-reload.cjs     (about 5 min a stage, three at once)
- node scripts/workshop-colors.cjs <site> <out> high|fast 12.5|22     (1 min)
