Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/forklift-real2 (Forklift #3, 2026-12-22), trial/fortyfourth merged at 19f9b67 (main's docs commits after it are not in)

## Done
- Part 1, sha 7d21db2: trial/fortyfourth + the two-stage mast. npm test 3058/3058 on a clean checkout, builds, smoke, an old save from main's build, a live run to E3. (The first "3043" was a checkout with the files from before the merge: compare `git status` and the number of test files first.)
- Old saves with a lost crate: the books count the goods, the EBM job runs, nothing lost (live, lost-crate.js).
- Floor 2's top shelf with fix/factory-line3 (throwaway merge): reached; their set-down left the pallet 5 cm low, flSetDown(v, pallet, deckY + P.y, fg) puts it at 0. Told the coordinator, floor #7 has it.
- BUG-180 (5df13f2, 917a021), js/emptypallets.js: ONE stack at the welding's spot (state.weldSetup.pallets; new game 5, old save its own count, at most 8). A parts run takes the top one to bay 1, he loads it, the used one comes back when the next load needs it (from that P/D first, else when only the welding's last one is left). A pallet that is out: userData.own, saved in state.workshop.ownPallets, drawn again after a reload. A finished part in bay 1 goes to the hangar's place or the racking first. Goods that stand in their crate go in that crate. After three failed tries for an empty one the old way (a pallet appears), so no job stops for good. Live with 2 on the stack: the EBM job, one pallet all the way, 0 jumps, 0 page errors.
- BUG-205: the lift gates on north floors 2 to 4 go up 4.6 u and shut (js/workshopnorth.js wnLiftGateSlide), tests/north-lift-gate.test.js.
- Wall check, frame by frame, against the drawn triangles: walls.js (in jobs3.js).

- Measured on the run to E3 (917a021, every frame): the load never nearer than 38 cm to anything (its P/D's machine), roller doors and lift gate clear, truck body 8 cm off the lift's wall in the car. ONE hit: the truck's body goes through a sawhorse in build bay 2 (js/workshopbuilding.js:1806, no obstacle in wsObstacles; the trestles and cart in bay 1 have none either).
- megaHaulLoads live, one pallet of concrete bags: hauled, 0 jumps, 0 page errors; the pallet appears before the forks in view at the Storehouse; set down on a slope two corners stand 5 and 7 cm off the ground.

## Next
1. Full gates of the head: see "Results" below; then an old save on it, smoke, and READY.
2. BUG-200 (js/welding.js WELD_PALLET, js/weldcrane.js): the way to the welder is 3.5 u wide between racking and plasma table; with the pallet as it lies at most 1.0 m stays clear, turned a quarter and to one side 1.2 m. Turned it is taken from its short side: weldPalletModel, WELD_PALLET_PIECE, weldPalletSpot, the crane's reach and tests/welding-pallet.test.js go with it. Map: scratch script, wsObstacles(1) + weldFloorCircles().
3. Not live yet: a plane part's run with an empty pallet, a crate run, the welding taking one after a parts run (all three only in tests/empty-pallets.test.js); the gates on foot.
4. Still from nothing: the big hangar's own forklift's pallet (forkliftNorthPlan), pallets left in its bays 3 and 4 never come back, and js/projects.js megaHaulLoads puts a pallet before the forks at the Storehouse and never records it.
5. The errand that brings a used pallet back onto the stack when fewer than 3 are left (flEmptyBack, looked at once a minute) is tested, not seen live.

## Commands (npm run build:site first; copy _site for each run)
- node --test tests/empty-pallets.test.js tests/north-lift-gate.test.js
- SEED=$D/lost-crate-seed.js SITE=<site> PORT=89xx node $D/look-seed.cjs $D/lost-crate.js <shots>   (D=.claude/handoffs/fix-forklift-real2-probes; SITE2: load the save on another build; old-save-seed.js + old-save.js)
- MODE=north2|haul|own SITE= PORT= node .claude/handoffs/fix-ws-plasma-probes/look.cjs $D/jobs3.js <shots> ; $D/megahaul.js the same way
- C='[[x,z]]' node --test --test-reporter=spec $D/survey-rack.js ; survey-stack.js
