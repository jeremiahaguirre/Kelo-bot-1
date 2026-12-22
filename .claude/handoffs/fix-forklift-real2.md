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

## Next (the coordinator's order; all of these are this branch's)
1. Part 2 (BUG-180, 205) is READY: game code 15c2213, npm test 3071/3071 on a clean checkout, builds, smoke, old save from main's build. Merge main or the new trial first, then go on here.
2. BUG-200, agreed: turn the weld pallet a quarter and put it to one side, about 1.2 m clear to the welder (the way is 3.5 u wide between racking and plasma table; as it lies at most 1.0 m). The forks still take it from an open side without a jump, his place moves with it (hands within 20 cm), a pallet lying there in an old save is moved on loading, unseen. js/welding.js WELD_PALLET, WELD_PALLET_PIECE, weldPalletSpot, weldPalletModel; js/weldcrane.js; js/workshop.js:130; tests/welding-pallet.test.js.
   With it BUG-208: in the north lift's car his feet stand over 3 cm inside the 5 cm plate (js/workshopnorth.js, lift_car_platform is 0.08 u thick, the ride puts him at the floor's height).
3. BUG-215: the sawhorses in build bay 2 and the trestles and parts cart in bay 1 (js/workshopbuilding.js:1794 to 1806) as obstacles for the planner: only their colliders, the ways must still plan.
4. BUG-216: megaHaulLoads' pallet (js/projects.js) stands at the Storehouse before he comes, or is made up out of view; never in sight.
5. BUG-217: its corners on a slope: use heavyLie (js/heavygoods.js on fix/item-models9) once both are in one trial; do not write a second one.

Also open:
- Live (stack-round.js, 2 on the stack): off the stack, loaded, to A1, back to bay 1, onto the stack, then the welding took one: 0 pallet jumps, 0 page errors.
- Not live yet: a plane part's run with an empty pallet and a crate run (both only in tests/empty-pallets.test.js); the gates on foot; the once-a-minute trigger of the errand.
- Still from nothing: the big hangar's own forklift's pallet (forkliftNorthPlan), pallets left in its bays 3 and 4 never come back, and js/projects.js megaHaulLoads puts a pallet before the forks at the Storehouse and never records it.
- After runs from bay 1 an old-style record "empty pallet" can stay in state.workshop.pallets; nothing is drawn from it.

## Commands (npm run build:site first; copy _site for each run)
- node --test tests/empty-pallets.test.js tests/north-lift-gate.test.js
- SEED=$D/lost-crate-seed.js SITE=<site> PORT=89xx node $D/look-seed.cjs $D/lost-crate.js <shots>   (D=.claude/handoffs/fix-forklift-real2-probes; SITE2: load the save on another build; old-save-seed.js + old-save.js)
- MODE=north2|haul|own SITE= PORT= node .claude/handoffs/fix-ws-plasma-probes/look.cjs $D/jobs3.js <shots> ; $D/megahaul.js the same way
- C='[[x,z]]' node --test --test-reporter=spec $D/survey-rack.js ; survey-stack.js
