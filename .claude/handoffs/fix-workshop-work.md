Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). main 25aca26 (merged at 1a9f62a; main had not moved at the start of #5). Head: see git log.
Jeremiah: "his hands are empty ... you should be able to see his progress", every workshop machine. The game shows the SMALL Kelo (arm 0.44 m, shoulders 0.21 m each side).

Done (#5)
- a079803 lathe: woodGripReach runs woodGougePoseNow (gouge.userData.poseFn) so the gouge is placed for the frame before the arm IK reads its grips (was placed by its own rAF callback after the IK: hands reached last frame's grips). js/machines.js machineStep restores the previous reach with its held flag and time left (was set back plain: the gouge was let go of on the walk back, reachW 0.52). Live woodturning, render-time: max 55.3 -> 21.4 cm, median 3.5, frames >20 cm 14 -> 4 of ~300, none walking. Test in tests/workshop-fixes.test.js (fails without the fix).
- 9ebabf0 furniture js/projects.js: buildProject goes into the Workshop to the 'bench' station (goIntoWorkshop); projectBenchWork: stack set down on the bench, sawn, each part carried off the stack along the bench front into its place (held reach while walking, part posed inside the reach fn), stack shrinks, finished by hand (ray onto the surface), the piece itself lifted off (setCarriedObject clone, from: wip). Live garden bench: hands to reach median 7-9 cm placing parts (was 83), finishing 18; 0 page errors. tests/project-bench-work.test.js 2/2. scripts/live-bench-build.cjs.
- eaddf12 garage js/garage.js garageTake/garageSetDown: wheel off the hub -> tire changer pad -> turntable -> balancer -> back on the car; rotor to the brake lathe and back. Live dirt bike tires: carried 166.9-173.1 s, pad to turntable 177.9-180.2 s; run ended before the balancer (not seen). Live script: JOB_OPTS='{"service":"tires","vehicle":"A dirt bike"}' (vehicle given, maintPartsMissing stubbed), CARRY lines.
- Affected tests pass (62 files) at 9ebabf0. Full gates NOT run on this head.

Next
1. Full gates on head: npm test, build:site, build:web, npm run smoke, old-save load (scratchpad oldsave.cjs recipe in GEMINI.md / #4 handoff: main's _site saves, this branch loads, same port).
2. Garage live to the end (balancer, wheels back on): CYCLE_MS=20000 MAX_MS=600000 with the JOB_OPTS above; check CARRY lines and shots. Brakes path (service brakes) not run live.
3. Furniture: outliers up to ~150 cm (parts at the back/top of a 2.4-unit piece out of his arm); heavy pieces (picnic, doghouse, kayakrack, treehouse) still carried by hand: need a forklift run from the bench (see js/forklift.js forkliftCarryBuildParts ~1015 for the in-Workshop plan pattern). Welded builds (weld table) not moved indoors.
4. Then the #4 survey order: electronics js/electronics.js carry() 131, laser 85/92; additive js/additive.js postStop 94-110; CNC js/cnc.js 284-286/314, 162/167; glass js/glassstudio.js 256/258/319; welding js/welding.js 851/894/939/1068, js/workshop.js 184/225; Explore camera (js/explore.js). The garageTake/garageSetDown pattern (js/garage.js) fits most of these.

Open findings
- Lathe: ~20 cm for a moment standing at the rest (grip ~0.45 m from his shoulder, past his 0.44 m arm).
- Walking indoors his root is ~0.42 world units lower in render frames (keloGroup.y 12.62 vs 13.04 standing, lathe run): not traced.
- Garage: an interrupted tire job may leave the wheel in his hands (no finally sets it down).
- "Wading through snow again" status inside the Workshop overrides step titles (seen again). Rack boards taken stay hidden until the Workshop is rebuilt (#4).
- The default save has no garage vehicle; the pickup goes to the garage hall (js/workshopnorth.js, not changed).

Commands
- `node --test tests/workshop-fixes.test.js tests/project-bench-work.test.js tests/woodshop-lathe.test.js tests/kelo-held-reach.test.js`; `npm run test:affected`
- `npm run build:site` then one at a time: `PORT=8956 CYCLE_MS=30000 MAX_MS=200000 node scripts/live-workshop-work.cjs woodturning`; `node scripts/live-bench-build.cjs bench <shots>`; garage as in Next 2.
