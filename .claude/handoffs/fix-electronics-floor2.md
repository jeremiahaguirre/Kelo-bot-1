Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/electronics-floor2 (from fix/electronics-real-size 5b9581c0; origin/trial/thirtyfifth a289389 merged, which holds main 3b61ef0). Electronics floor #4. No PR, no AI attribution.
Jeremiah chose layout A (through the coordinator, 2026-12-22): DEK Horizon 03iX, Juki RS-1R, Heller 1505, bench-top solder machine, separate test bench. Positions, sizes, moving order: fix-electronics-floor2-plan.md, last two sections. NOTHING of A is built yet.

## Done
- BUG-160: not the floor. Indoors he went round corners at full speed while his body still turned, a planted foot stayed up to 57 cm behind and his hips sank to it (29 cm live, Workshop floor 1). js/basements.js indoorPace slows him for corners and turns him first; js/kelo-ik.js: on a level indoor floor no foot goes on a thing over 10 cm high (a machine's bed, 27 cm). Live now: Workshop floor 1 8.7 cm, floor 2 9.8, north 1 6.4, north 2 10.4, north 4 6.4 (a straight walk's own stride is about 8); more only at stair edges (floor 3 13, north 3 24). A walk with corners takes longer (6 units with a right angle 3.2 -> 4.2 s). On main: same code path, main itself not measured (the run timed out). Other indoor places (Storehouse, Museum, LA rooms) use the same walk, not looked at live. tests/indoor-corner-feet.test.js.
- BUG-159: js/liftpallets.js. A pallet that stands in the hangar goes up (glass to floor 3, small parts to floor 2), set down north of the platform through a sliding gate, in the save (state.workshop.pallets: floor, lift: true), drawn again after a load; the truck drives home empty to its charger. The lift's cross beams raised to 2.8 m over floor 3 (the mast went through). Live: pallet 0 cm off the deck, largest step 7.5 cm, 0 page errors. tests/lift-pallets.test.js. Not looked at live: floor 2's trip, a reload in the middle.
- Benches, glove stations, lift gates joined per material: esd 60 -> 46 draws, scopebench 33 -> 24, testbench 32 -> 17, gloves2 28 -> 6; before and after pictures the same but for JPEG noise and a few edge pixels.
- Frame times, floor 2, this branch against main 3b61ef0, side by side, two rounds, JS ms a frame, medians of 4 seats added up: High 97 and 100 against 104 and 107; Low 85 and 81 against 91 and 86. By seat: 1 about the same, 3 faster (19 against 32), 2 and 4 slower by 0.5 to 5 ms (more machines in view). Draws no more overall. Not measured: drawn frames on a real graphics card.
- Tests: affected files 1301/1301 after the merge, then 347/347 for the forklift change, lift-pallets 5/5 after its last change. Smoke: 151 models, 0 page errors. NOT run: the full gates, an old save.

## Next
1. Machines at real size (within 5%), Blender models (tools/blender/workshop/, see electronics_benches.py, electronics_test_solder.py), materials from js/materials.js, joined per material (elBenchMat, mmJoin with wholeParts; delete o.userData.name first), colliders, measuring tests: DEK, Juki, Heller, conveyor 0.5 m, then mill, laser, AOI. The solder machine and the three benches are right already.
2. Move them to the plan's spots (e2 defs js/electronics.js:450-496); keep the KEYS (paste, pnp, reflow, aoi, wave, pcbmill, laser) and the stop numbers, for half-done jobs in old saves.
3. They come up by lift and forklift, in the order oven, Juki, DEK, side row; new gear only by Post Office request, nothing pops in. The new north gate (1.5 m wide) opens straight onto the bay where the oven stands: maybe a shorter way in than the west gate (not worked out). The oven then takes floor 2's pallet place: liftPalletRoom(2) says no by itself.
4. pcbline live to its end, old save half done, frame times again (seats 2 and 4 are the ones to win back), full gates once.

## Found, not fixed, no number yet
- The forklift's forks rest 33 cm over the floor at their lowest (mast foot 0.35 up in forkliftModel), so they go through the goods, not under the pallet (seen, measured).
- forkliftMovePallet adds a pallet at the racking while the racking's own stay drawn; the pallet it sets down in the hangar has the same place each time (read in the code).
- After a long stall (tests running beside it) a forklift leg caught up 8.5 m in one frame: wsAnimate goes by the clock (measured once).

## Commands (npm run build:site first; look.cjs = .claude/handoffs/fix-ws-plasma-probes/look.cjs)
- MODE=ws1|ws2|ws3|north1..4|scan node look.cjs .claude/handoffs/fix-electronics-feet-probe.js <shots>
- node look.cjs .claude/handoffs/fix-electronics-pallet-probe.js <shots>   (3 min; alone, nothing else running)
- node scripts/perf-floors.cjs <siteDir> <out.json> high|fast f2
