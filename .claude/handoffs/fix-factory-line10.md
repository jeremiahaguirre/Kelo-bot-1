Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line10, Electronics floor #16 (after #15, fix-factory-line9.md), trial/eightythird cddb0a03 merged in without conflicts. NOT switched on, nothing live: lineNewGame() has no caller.

## Done
- js/electronicsheavytrip.js (new, after electronicsheavy.js in index.html): the oven's whole way, HVY_TRIP.reflow. The save has where each thing stands (its head says how): line.kit = { jack, l, r, tug }, line[key].m; hvyNextStep does the next step from there, hvyShow draws it, hvyCircles are the obstacles.
- Order, wallet and papers go through the small machines' code (js/electronicscrate.js: LINE_BUY, openParcel, linePending, lineBringIn). hvyDelivered: the machine stands there once he opens the papers, only when he is over 25 u away, nobody is in the Workshop, the forklift is not at work and the place is free; else the papers wait in the box.
- Kit's place: floor 1, north-west corner (HVY_HOME, x -6.9 to -6.6, z -6.6 to -3.4 local).
- Oven: pairs 0.33 m from the middle (was 0.55), toe 132 mm (was 125): at its place only 0.9 m lie before it, so the pairs come out through the elevator's north gate. tests/line-heavy.test.js 12 of 12 with that.
- Up on floor 2 he pushes by hand: behind it, then its right side, then its left (HVY_TRIP by).
- Skates are pulled behind him by one hand; the tug is always before him (behind him his arm ended 50 cm short).

## Checked (scripts/solid-check.cjs; each starts from a save written by hand, as after a reload there)
- l28 (kit home) and l27 (oven at its place on its skates: jack, pairs out, placed, kit home) run to their end, 0 page errors. l27: 319 game s, he 0.3 s in things in the run before the last.
- Tests line-heavy, line-in, line-roll, line-ways, smt-line: 47 pass.
- l24 with QUICK=1, the whole way in one go from the order (wallet $19,500 paid, papers opened, carrier) to placed and the kit home: runs to its end, 638 game s, 0 page errors, no page reload in it. QUICK measures nothing against what is drawn. Staged: he starts outside, the money is given, the two waits are cut short.
- l25 with the measuring, from the oven on its skates downstairs: placed on floor 2; my limit of 420 game s ended it with only the jack still to go home. The limit has to be longer there.
- l26 (from the platform) last ran before the hand-push bug was cured (his position became NaN); not run since. A real page reload (F5) was not done, only starts from such a save.
- Affected tests against cddb0a03: were still running when this was written, see the last commit for the result.

## Open
- Hands over 20 cm: jack picked up from and set on the floor (36 cm, 18 to 50 frames), the tug's turns (40 cm, 13 frames), pulling the pair (27 cm, 13 to 29 frames), one frame at 32 cm as he sets off with the jack.
- l25, l27: the elevator's platform "in" tug, jack and pairs, 124 cm, 65 s, during the rides. Not cleared up: they stand on it. indoorTrip.into = the tug in hvyLiftTo changed nothing (it can go out again); the pallet truck showed 0 touches in l19, find the difference.
- The jack touches his trunk as he bends (7 cm, 0.5 s, floor 2) and its lever as he carries it to the tug (12.5 cm, 0.1 s).
- Nothing of this seen in pictures. solid-film.cjs does not run the lifts parts (its play has no `free`).
- The placer's touch of its pull rod: he now stands 12 cm inward of the rod (HVY_HE.rod), l22 not run since.
- LOM touch at world (52.1, -4.24): not cured by fix/solid-world8. That branch moves the LOM's stand at local (-0.9, 4.35); the touch is at local (-1.8, 2.2), where the top view shows a red cart. Not proven which thing it is.
- Prices: oven $19,500 is the asking price of a Heller 1707EXL (bigger than ours, search summary, listing of 2023). Placer 26,000 and DEK 16,000 are est., no price found.
- At floor 2's call button the pallet truck's tiller is in his way (stopped at local (2.58, 5.53)); the trip goes up from floor 1 with the platform instead. lineTrip still calls from there: look whether l18 passes.
- The forklift's trips while a machine stands at HVY_DOWN: not played.
- A reload while he pushes the oven off the platform puts it back on the platform as it was pushed on.

## Next
1. l24 and l26 with the measuring, the points above, pictures. 2. HVY_TRIP for pnp (turns 90 degrees on the platform; by hand from its front) and paste (left to 1.885, then back): line-push.cjs with only 'he' says so. 3. Forklift trips past a standing machine. 4. #16's old list: laser pictures, frame time, old save, full gates, weather station, BUG-358 (ask the coordinator).

## Commands (npm run build:site first)
- JOBS=1 LOG=1 node scripts/solid-check.cjs l27 out.json     (l24 whole way from the order, l25 from both pairs under it, l26 from the platform, l27 at its place, l28 kit home; l27, l28 about 90 s, side by side is fine)
- npm run test:affected -- cddb0a03
