Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models9 (Item models #11; trial/fortysixth 744b512 merged in at f09192a)
## Done
- PART 1 = f09192a, reported: full gates 3070 pass, 0 fail; both builds, smoke 154 / 0. Old saves from main: long boards ok to the end of the next job; the shovel one loads (nothing missing, 0 errors), its next job was cut off by a time limit.
- Post Office trip: a pallet waits at HEAVY_POST_PALLETS (43.5, -2) by Workshop Road (js/heavygoods.js). Live, rendering off: yard and truck home 95 s without snow, 283 s in deep snow; 0 jumps against keloSim's steps, hands 6.6 / 6.8 cm, no stop over 3 s with the truck in hand.
- js/pushroute.js: a leg may be backed straight; 200 nodes for all legs first, then 1500; out of patience it takes the best whole way it has; pushRouteAhead looks for the way while he pumps. js/scene.js pathLegSteps: the walk past the grid's edge a little at a time for the planner (longest step 31 ms, 67 to 92 before).
- js/jobtools.js jobHeldAtLoad: what he had out is in his hands from the start after loading (3 of 3 loads).
- BUG-104: js/loadingbays.js trolleySupplies (js/machines.js wsFetchSupplies, two or more things off the shelves), trolleyBringHome. Live through wsFetchSupplies with the resin printer's three supplies, deep snow: 192 s, hands 5.2 cm, him 0 jumps. No whole machine job run with it. The coordinator was asked to tell Workshop #19 about the lines in js/machines.js; no answer yet.
- BUG-173: js/plantcare.js pcCanModel/pcHoldCan: the can he brought is the one he pours with (it was swapped for one at 62 % size); a whole planting job: at most 13 cm. js/kelo-handoff.js keloHandlesReach: post driver, two whole fence jobs: at most 13 cm walking. Before the last fix one run showed 21 cm for a moment as he set off to put it back; not seen in the two runs after it.
## Next
1. BUG-172, NOT started: backpack (js/itemmodels.js:789 imBackpackModel) and burlap sack (js/items3d.js:31, a stretched ball) soft: SURFACES[..].soft (js/surfaces.js), softBoxGeometry (js/softness.js:76). Real models: camera tripod, canoe paddle, bamboo pole, flag pole, cello, crowbar, rolled rug. Surfboard (2.74 m) crosswise: too wide for a door.
2. HEAVY_POST (x 18.4 to 23.2, z 1.5): the hand truck's four places lie in or at the edge of the forklift's crate aisle (SITE.poCratePad.aisle, z -2.9 to 3.1). Find places outside it; the test 'places on dry ground' in tests/heavy-goods.test.js does not look at the aisle.
3. Full gates on the head (so far: affected tests 3044 pass, 0 fail in 352 files; both builds; smoke), then READY with the sha.
## Open, unverified
- To the Workshop's front from the final pallet place: only run in deep snow (297 s, hands 12.4 cm at 6x speed), not without snow.
- A second pallet while one waits still appears in the pallet yard, as before.
- Truck, load and trolley shift 9 to 12 cm in his hands in frames of 5 to 10 steps (time sped up, slow computer); at 1.5x at most 3.5 cm. Not measured on a real graphics card.
- An ordinary walk past the grid's edge still takes 60 to 90 ms in one go when there is no way (js/scene.js pathOffGridLeg; walks are fix/ways').
- Asleep or riding when loaded: what he had out still comes into his hands only when he puts it back.
## Commands (NODE_PATH=$(npm root -g); build:site first, copy _site for each run; run gates in a separate git worktree, never edit js/ under a running npm test)
scripts/item-probes/: [DRY=1] posttrip.cjs SITE PORT yard|53.5,4.4 [warp] [name] [out.jpg] (pictures stall the clock: no numbers from such a run) | [DRY=1] trolley.cjs SITE PORT [warp] ["a|b|c"] [out.jpg] | livejob.cjs SITE PORT plant|fence 2 [0.99] | oldsave.cjs OLD NEW PORT plant|bar
