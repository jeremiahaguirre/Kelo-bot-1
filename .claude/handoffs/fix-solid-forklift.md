# Handoff: fix/solid-forklift (Forklift #5, 2026-12-22). NOT ready. trial/fiftyeighth and fix/solid-world 5a124724 are in

## Done
- Checker: scripts/solid-page.js follows what lifts and carries (function lifters): the forklift with its forks as high as they are and its load, the pallet truck, hand truck and cylinder cart with their goods, the weld crane's and the big jib's arm with what hangs on it, the north freight lift's car. Shapes are taken anew when forks, load or arm have moved. Metres of machines are counted. The Workshop's own lift car is not followed yet.
- scripts/solid-parts-lifts.cjs, parts l1 to l17: every job by the game's own functions to its end, with how it ended, the last words on the card, ways he did not find (NO WAY from to) and what stopped him (STOPPED at .. by ..). LOG=1 JOBS=4 MAX=100 SITE=.. node scripts/solid-check.cjs l1,l9 out.json (about 1 to 2 min for four parts), then node scripts/solid-sum.cjs a.json b.json. scripts/solid-check.cjs, solid-page.js: Solid world's newest + Driving's ownOf.
- Cured: he stood in the forklift when he got off at its charger (js/vehicles.js boardingSpotClear, last in js/kelo-cab.js). l3: he and the truck 0 touches in 444 game s; before 0.6 s. l1 and l9: only the stack below is left.
- The far picture of the big hangar (wnFarBox) was solid when the camera was far off; Solid world cured the same.

## Measured (first version of the checker, camera not with him; the big hangar's far box, 56 x 12.5 x 32, is a FALSE touch: he 128 s on main and 261 s on the base, the truck 5.0 s on both)
- main 54cfb98c, l1 to l13 and l15: machines 62.0 s in things over 2546 m = 2.44 s per 100 m. Base (trial/fiftyeighth + fix/solid-world 3ebc4e1): 4.3 s over 515 m (l1, l6, l11, l12) and 33.9 s over 1719 m (the rest; l13 cut short by the clock). Lists: .claude/handoffs/fix-solid-forklift/. To be measured again on main with the newest checker (camera with him) before any comparison.
- Now, l1, l3, l9, l10: machines 2.8 s over 580 m = 0.48 s per 100 m.
- Finished on main and not on the base: weld (l10), the gas cylinder brought to (6, -14) (l12: "not brought", place not looked for), taurus (l4: running on main; here he is stopped). The big hangar's own forklift (l8) false once, true once. l13 (observatory) was cut short, not seen to its end here.
- taurus ends as "running" on main: the unloading by the jib after it is not in the part yet.

## Causes found, not cured
1. His scooter, left at the Workshop's door (53.7, 2.2) or the north building's (41.7, -32), stops him: solidTripWatch gives up after 9 s, the welding and taurus visits end. Told Solid world #1; no answer seen yet.
2. Welding: no way inside from (0.30, 6.30) to (-2.80, -16.35) (Workshop's own frame): the way to the welding table is closed by drawn things at (-2.4, -15.6) and the table's edge. Not told to anyone yet: Solid world #1 and Workshop #22.
3. The load's corner goes 13 cm (l1, l9) and 50 cm (l10, weldPalletBringPlan) into the top of the stack of empties (48.3, -20.8) as the truck turns after backing out. Tried and taken back: the stack as an obstacle, as circles and as its true outline with 8 cm: then there is no way at all and the jobs end. The wing is too narrow for that swing with FL_MARGIN 0.5 to everything else. To try: a smaller margin for that one leg, the stack about 0.2 deeper (WELD_SPARES z), or a lower stack.
4. Taurus: the loaded forklift goes up to 81 cm into the casting on its skid in the north building (at 41.4, -38.6, thing 39.0, -40.4), and the jib's hook 22 cm into something at the machine (32.4, 2.2, -38.5; main).
5. The freight lift's car on floor 4 meets part of north_building_glb 1.6 x 1.1 x 2 at y 24.2 for 17 to 19 s (l5): look whether it is the lift's own head, then name it as its own.
6. The crate from the Post Office (l6), up3 (l2) and the observatory (l13): driven outdoors through a lamp (39, 1.6), the fence or hedge pieces at (35.6, -6.2) and the hangar's corner (44.5, -8). These are steps he drives: js/vehiclesolid.js on fix/solid-vehicles (Driving #28) should catch them; its forkliftAnim uses vsClock. forkliftDrivePoses does not pass any last check yet.

- Tests run on this state: the files that name boardingSpot, kelo-cab or scripts/solid (456 pass, 0 fail), empty-pallets and welding-pallet (21 pass). Not run: the rest of the affected tests, full gates.

## Next
- Give forkliftDrivePoses, the carts (js/pushtools.js pushFollow) and the cranes the last check against js/solid.js solidNear with the load as part of the body; planned as a small new file js/liftsolid.js, not begun.
- Not begun: the lighthouse stage (48 pallets, 41 places) live to its end; the card after three failed tries live; frame time; an old save; full gates; the newest trial (trial/sixtieth) merged.

## Agreed
- Driving #28: js/vehiclesolid.js and forkliftAnim are theirs. Electronics floor #8: flRoadRoute, not written to yet. Solid world #1: js/solid.js is only read here.
