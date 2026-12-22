Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line3 (from fix/factory-line2 ef648fc, origin/main 8866b6bf merged). Electronics floor #7. No PR, no AI attribution.

## Part A is NOT finished: do these first (coordinator's messages, read only after the report)
1. Merge origin/main (25c5644d or later: trial/fiftieth with fix/forklift-real2 506c4cd, the two-stage mast). Expect conflicts in js/liftpallets.js; restored hangar pallets must also be added to the scene.
2. BUG-203: liftPalletSetDown leaves the pallet 5 cm too low on the shelf with the new mast (told by Forklift #3): use flSetDown(v, pallet, deckY + P.y, fg). Check liftForksTo and liftPartsTake the same way: they work out the height from a carriage 1 u higher too. My live trips below were on the OLD one-stage mast, which by the coordinator's sum reaches only about 2.86 u of the shelf's 3.42: they do not prove the height.
3. Live again on the merge: one trip to the shelf, one with a reload on the way, one parts trip (scripts/live-lift-pallet.cjs). Run tests/forklift-real.test.js with the line in.
4. The board on the running line at REAL pace, from the start of the line until he is off the floor: it must never leap while seen (2.5 and 3.8 m seen with the shortened wait). Not done.
5. One whole new job to its end, MAX_S=900, with hands and jumps measured. Seen to its end only from an old save (from the mill on, waits shortened, no hands or jumps measured).
6. Full gates again, then report the sha.

## Part A, done so far (before that merge)
- The pallet shelf live (scripts/live-lift-pallet.cjs): up with the forklift, 0 jumps, 0 page errors. Found and fixed: a reload on the way lost the pallet from sight (its record left the hangar at pick-up); the record now stays until the pallet stands upstairs.
- Parts from the shelf: liftPartsTrip (js/liftpallets.js), chosen by liftPalletNext when no pallet waits and the parts shelving has room. A pallet of machine parts is 8 cartons (record `left`), two stand on the shelving's fourth shelf (state.workshop.partsStock), a board uses half of one. Reload while carrying: carton back on the pallet, none lost or doubled. Hands: 2 to 8 cm taking, at most 16 cm setting down. Once in 3 live runs the drive with the empty pallet to the hangar did not start (cause not found): it stays on the forks and is the next trip (liftPalletNext); that second start is unit-tested, not seen live.
- parts-storage.glb: the small bins moved to the top, the fourth shelf free (his hands stop 50 cm short of the top).
- Save from main (half-done board job in the old line, pallet on the old spot, glass on floor 3): the job goes on in the new line to its end, one weather station made, once; both pallets kept, 0 page errors.
- Frame times, floor 2, JS ms, main against branch, taking turns in one page, both ways round (scripts/perf-two-builds.cjs). Low, 4 seats: -0.4% and -1.2%, so no slower (measured before the fix below, not again after it). High before the fix below: +4%. Cause: the printer bench took no shadows, so its parts were joined with nobody's; now 63 joined shapes against main's about 72. High after it, by seat: seat 1 even; seat 4 +4 to +12% in the shared page (6 of 6), but alone in a page (profiler, 300 frames, twice) 17.90/16.89 against 17.72/17.62. main against itself: up to 9% a seat, 2.6% over all. So High is NOT proven beyond doubt in the shared page.

- Full gates on 227eaa8: npm test 3034 pass, 0 fail, 0 skipped; both builds, smoke 153 / 0, old save ok, syntax, no duplicate names. After it only js/liftpallets.js (the empty pallet's second start): affected tests and one live run.

## Conflicts to expect
- fix/forklift-real in js/liftpallets.js: as in fix-factory-line2.md. New here: palletModel is wrapped (cartons, empty pallet), liftPalletSetDown takes `own` (the record it replaces), liftForksTo and liftPartsTake lift by the load group's height: check with its new fork heights. Both keep the record in the hangar on the way: keep one.

## Bug for the coordinator to number (main too, js/look.js lookRoofApply)
- A visitor on the Workshop's floor 2 with roofs on Auto and Kelo outside sees no deck under the machines: the deck is in cutawayRoofMeshes and is hidden every frame because the camera is in the building.

## Next: part B, the delivery for new games: step 4 of fix-factory-line2.md, with the Juki's way as the coordinator decided (skid inside the hangar door, skates, toe jacks, tugger, lift).
