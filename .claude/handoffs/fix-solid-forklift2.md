Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/solid-forklift2 (Forklift #8, 2026-12-23), from trial/seventythird; trial/seventyseventh and main merged

## Done
- A. The check's cost (js/liftsolid.js lsInDrawn, memo): the faces round the body are kept from picture to picture, as they stand in the world; what was moved, hidden, taken away or changed is asked for each time as before. 0.7 -> 0.2 ms a frame while the truck drives (95 percent 1.0 -> 0.4). Same answers: 1,381 live comparisons (nothing touched in them) and 400 in a test (with touches), 0 different.
- B. BUG-272, the lighthouse: since trial/seventyfourth the wild trees stand elsewhere there; the loaded truck was planned between them, the last check stopped it, he carried 1,750 blocks by hand. js/projects.js megaPalletDrop: a place counts only when the truck gets there from the road (megaTruckGets), can turn about where it lines up (MEGA_WAY), and its own shape has room all the way in what is drawn (js/liftsolid.js lsRoomAt); pallets lie 15 cm apart at least, as each lies. megaForkPallet: line up, straight in at a walking pace, back out all the way to where it lined up; no way there: another place, up to three. 48 places found (42 before, 48 needed).
- C. The card names what is in the way ("the red crate is in the way at the stack; tried 3 times, again in about 5 minutes") instead of numbers: lsNameAt, lsWhat, lsPlainWhy; also a run given up half way (flStopped). Seen on the Workshop's page in two live cases (a crate behind the stack, a crate put in its way).
- D. The checker follows the Workshop's freight lift car (scripts/solid-page.js lifters).
- E. Big hangar l8: 163 -> 113 s (main 81, where the empty pallet appears): the truck waits behind the empty pallet while he loads it (v.waits, in the save; js/northpallets.js flAwayFrom) and goes home at the end. l9: 53 s (main 43): it goes 4 m further round a thing that main drives 80 cm into.
- F. Pictures looked at: the heavy part under the crane, the turn on the yard, the load set down at a dead end (its foot on the floor to the millimetre). Nothing to cure.
- G. l1, l5 and m7a read the same with the checkers of both sides and the merged one (m7a now also says how far the hauler rolled).

## Numbers (frame time, scripts in fix-solid-forklift2/perf-truck.cjs, all in perf-truck.txt; A trial/seventysecond, B here before the later merges)
- Truck driving: High -0.9 % (+/- 1.1), Low -4.3 (2.4); the check off against on: -0.2 (1.3) and +0.7 (1.8).
- Standing: High town -0.6 (1.5), Workshop +0.2 (2.0), north +2.4 (1.7); Low -1.1 (2.0), -0.1 (2.1), 0.0 (0.3).

## Next
1. The Workshop's own jobs make the same trip home and back between empty pallet and load (js/emptypallets.js flEmptyPlan): v.waits could do there what it does in the big hangar.
2. fix/item-models11: trial/seventyseventh is merged and pushed (7b59d871; js/machines.js by hand: his resuming after a reload and the product carried home; BUG-260 as in fix/factory-line3). No gates, nothing live since. Read, not begun: BUG-245 js/printer.js setUpPrinter (the printer is made in his hands, and gone when the station is built: take the parcel's own thing with placeTakeBrought or jobLaid, set it on the bench, then the station); BUG-246 js/escooter.js scooterDockShow switches cableHooked and cablePlugged by v.plugged (needs his hand on the plug, before riding off in js/vehicles.js and after scooterWheelIn); then BUG-247, 241, the pop-check.
## Commands (from a folder with a copy of scripts/ and node_modules beside it)
- card.cjs <site> wall|mid; time.cjs <site> l8; light.cjs <site> 0|1 out.json (MAX=5400: 28 pallets of bags or 20 of blocks); drops.cjs <site> lighthouse '{}' (the places); pics.cjs <site> crane|yard|dead <dir> (solid-check-pic.patch on solid-check.cjs first); LOG=1 perf-truck.cjs <A> <B> high truck 400 2 (nothing else running).
