Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/forklift-real2 (Forklift #4, 2026-12-22). trial/fiftyfifth 519e64d and main 54cfb98 are in

## Done by Forklift #4 (after part 2, 506c4cd, which is in trial/fiftieth and later)
- Live, every frame, 0 pallet or truck jumps, 0 page errors (live4.js, MODE plane|crate|trigger|gates): a plane part's run on an empty pallet; the standing crate itself off the racking to P6; the once-a-minute errand by itself (after 55 s); the north lift's gate 4.6 u up each time he walks through on floor 3.
- BUG-180, js/northpallets.js: the big hangar's own stack of 3 empties by its back wall (hangar-local 8.5, -13.9), put there unseen once its forklift is set up (state.workshop.northStackAt; records in state.workshop.ownPallets with stack: 'north'). Off the stack to parking 4, loaded there by hand, to the build, back onto the stack (flEmptyBack). Without a forklift there the Workshop's brings one down the haul road (flNorthBackPlan). Live: north-stack.js MODE own|back.
- Three failed tries (js/emptypallets.js flFetch): he rests 5 minutes, the Workshop card and the build's card say so (flFetchText), then tries again; a build waits twice, then its parts go by hand. No pallet is made up. In tests only, not live.
- The planner in the big hangar: the same ways in 2 s instead of 35 s in node (flNorthFloor has clear cells and a flat slab now, and only 16 u of yard).
- BUG-216, js/projects.js megaPalletPut, megaPalletDrop, megaForkPallet: the pallet stands by the lane at (10, -35) before he comes, never put there in the picture; if it cannot be, or the truck finds no way, four loads go the other way and it is tried again. Bags and blocks drawn at their real size. Each pallet has its own clear place at the site. Live: 2 of 2 pallets (megahaul.js).
- BUG-200: WELD_PALLET (3.3, 2.45), its short side to the aisle, 1.22 m between it and the racking; the stack of empties lies the same way now, so nothing is turned on the forks. An old save's pallet is drawn at the new spot on loading; pieces that went out before keep their pallet (creation.pallet.along). The crane slews to 276 degrees. Live (weld-heavy.js): a pallet brought, a heavy piece welded; hands within 15.5 cm at the piece. The piece out again on its pallet by the forklift, live too (MODE=out). At the gas valve and the regulator's knob 10 to 12 cm with a real cylinder (the 22.9 first measured was a probe with no cylinder on the cart): he has his own spot there now, WELD_SPOTS.valve, 0.1 and 0.2 cm live.
- BUG-208: the north lift's car hangs 0.076 u lower (WN_LIFT_SINK), plate flush with the floor. His lowest point is about 3.6 cm under the floor everywhere in the north building, 3.8 in the lift: that is his body indoors, not the lift; told the coordinator.
- BUG-215: js/workshopbuilding.js wsHangarThings, js/forklift.js flHangarThings; the ways to 7 of the north P/Ds and into both bays plan, about 4 s longer.

- BUG-217, js/projects.js megaPalletLie, megaPalletDown (heavyLie of js/heavygoods.js): the pallet comes down level until its highest foot stands, then over onto the slope, the forks tilting with it (js/forklift.js flEntryTilt; nothing changes for a level load). One pallet live: every foot within 0.2 cm. Across a kerb one foot was still 8 cm up, so a place must be even as well (megaPalletDrop).
- Places at the big sites (counted in the browser): lighthouse 41 (a stage there takes 48 pallets; the rest goes by pallet truck), observatory, bridge and boathouse 50 or more, ferry pier 2.

## READY: game code 26efb05 (2026-12-22)
- Clean checkout: npm test 3167 of 3168; the one failure is tests/plain-clock-moves.test.js, three movements of js/metalbench.js and js/trackservice.js that came with trial/fiftyfifth (Workshop #20's). Both builds, smoke 154 models and 0 errors, an old save from main's build unchanged.
- Frame time against main and against trial/fiftyfifth (scripts/perf-forklift-ab.cjs, both orders), High and Low, hangar and road: no steady difference. High hangar standing still 3 to 4% either way, main against itself 3%. Low road: the scene settles in one of two pictures (about 235 or 310 draws, mostly Kelo in view or not) in either build, and the one with more draws is dearer; with equal draws 3% dearer in one run, 4% cheaper in another against the trial. Always run both orders and WHERE=1 before believing a difference there.
- In tests only, not live: the card's words after three failed tries.

## Next
- js/forklift.js flRoadRoute: Electronics floor #8 changes it on fix/factory-line3 (agreed); keep off it here.

## Commands (npm run build:site first; copy _site for each run)
- node --test tests/empty-pallets.test.js tests/north-pallets.test.js tests/hangar-things.test.js tests/welding-pallet.test.js tests/north-lift-gate.test.js
- MODE=.. SITE=<site> PORT=89xx node .claude/handoffs/fix-ws-plasma-probes/look.cjs $D/live4.js|north-stack.js|megahaul.js|weld-heavy.js <shots>   (D=.claude/handoffs/fix-forklift-real2-probes)
- MODE=north2|haul|own ... $D/jobs3.js: one run with the wall check, every frame
- SEED=$D/old-save-seed.js SITE=<main's build> SITE2=<this build> PORT= node $D/look-seed.cjs $D/old-save.js <shots>
