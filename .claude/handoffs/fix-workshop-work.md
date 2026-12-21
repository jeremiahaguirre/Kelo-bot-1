Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). main b92cf8d merged at 286576f. Head: this handoff (#8 -> #9). Reported "ready for trial".
Jeremiah: hands on what he works with (<20 cm), heavy by forklift, small Kelo (arm 0.44 m), short game times, unattended machines = start, leave, come back.

Done (#8)
- 1be3c6b forkliftSheetToBed(pdKey, bedY = 0.88, { what, onBed }) js/forklift.js (forkliftSheetBedPlan, flBedCreep, flSheetPush, flSlideSheet, flMastForDeck; new run legs 'mast' and 'slide'; 'lower' takes leg.what). Lift up, pallet off the router P/D, deck to bed height, creeps to 5 cm off the loading end, Kelo pushes the sheet on in two pushes (side edge, then back edge), empty pallet back, home. onBed(sheet, meshes) hands the drawn sheet to cnc.js; without it workshopTrip.sheetOnBed. tests/forklift-sheet-bed 2/2 (R1-R5 clear, hands 23-37 cm). NOT run live.
- beab23d wsHandsFree() js/machines.js: wsCollectCycle and wsCycleTick wait while carriedObject or a held reach is on (test in workshop-fixes; fails on the old code).
- 13b057a js/woodshop.js WOOD_FURNITURE_MIN {small 60, heavy 150} (WOOD_FURNITURE_HEAVY words), WOOD_MILL_PARTS_MIN 15, woodWorkFill (measure/saw/pare/sand/dry-fit, hands on the board), milling board after board per stop. tests/wood-job-times 3/3.
- 89e2774 js/projects.js PROJECT_STEP_MIN 15: passes over the piece (measuring, sanding, joints) to the step's time; bay squat pickup (squatFor/squatTo). tests/project-bench-work 4/4. live-workshop-work.cjs: GRIP / HELD WORST lines.
- f090b92 js/garage.js garageStepTo(ctx, at, size): steps to the near face before take/set-down. Live tires/dirt bike (3 runs, 0 page errors): grip gap balancer 26 -> 3.8 cm, turntable 12 -> 0, hub 15.7-22.1 -> 19.8.
- 8d502cb far-side walk removed (never went round live; that run's forklift drive returned interrupted). Live picnic: result true, 0 page errors, placing median 3.6, max 151.6 cm; passes median 3.4-5.1, max 63-65.
- Gates at 8d502cb: npm test 1779/1787 pass 0 fail 8 skipped; build:site; build:web; smoke 104 models 0 errors; old save from main (localStorage copied in before the game's scripts) loads: workshop jobs and diary kept, 0 page errors.

Next
1. Picnic placing max 151.6 cm: far-side parts. In the bay he stays on the open side (js/projects.js bayStop stepTo); the far bench is out of reach. Trace with scripts/live-bench-build.cjs "far reach frames" (targets z -10.1..-10.7, Kelo z -8.02). The fill passes' 63-65 cm max frames are untraced.
2. Garage bead-breaker pad pickup 28 cm: garageStepTo does not move him there (his distance to the wheel's middle stays 54 cm); find out whether routeInsideOrNull refuses the spot (js/garage.js garageStepTo).
3. forkliftSheetToBed live, once Glass+CNC wires it in js/cnc.js.

Open findings
- The interrupted forklift drive (picnic run 1, 8d502cb's parent) was not traced; run 2 passed.
- Snow status "Wading through snow again" outside replaces "Walking to the electric forklift" (from #7).

Commands
- `npm run test:affected`; `node --test tests/forklift-sheet-bed.test.js tests/wood-job-times.test.js tests/project-bench-work.test.js tests/workshop-fixes.test.js`
- `npm run build:site && PORT=8957 MAX_S=2000 node scripts/live-bench-build.cjs picnic`
- `CYCLE_MS=20000 MAX_MS=900000 JOB_OPTS='{"service":"tires","vehicle":"A dirt bike"}' node scripts/live-workshop-work.cjs garage` (GRIP lines)
