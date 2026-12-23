Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line9, Electronics floor #15 (after #14, fix-factory-line8.md), trial/eightythird c51195b8 merged in without conflicts. NOT switched on, nothing live: lineNewGame() has no caller.

## Done
- Agreed with the coordinator: no hangar (the forklift's parking place at its charger blocks the wing's aisle), not outside door 1 either (6 cm step, narrow paving), but indoors at door 4, one floor level onto the elevator. The spot agreed was (5.85, -10.9); in the game its front was 1.2 u from the plasma table, so HVY_DOWN is (5.6, -5.6), between door 4 and the elevator, facing the elevator. The coordinator is told of that change in the report with this note, no answer yet.
- Upstairs he moves it by hand on the skates: the tug cannot go sideways out of the elevator's gate. LINE_PUSH still names the tug for those legs, to be changed.
- js/electronicsheavy.js: hvySide(ctx, rig, side, into) = jack slid in at a side by its lever, 7 strokes, the skate pair rolled in (or out) from the front by its pull rod, valve, jack out. He never goes behind a machine (0.5 m behind the placer).
- Models: machine_mover.py: node skatepair (pair_reach, pair_rod), the jack's lever 0.95 m (est.). smt_line.py: oven, placer and DEK have their lead and air in the node `hookup`; triangles and bounds per material are the same as before. A bare machine also leaves its conveyors and the oven's duct behind.

## Checked
- solid-check l21 (oven), l22 (placer), l23 (DEK), on and off the skates, about 190 game s each: hands at most 14 cm off, 0 page errors; touches 0, 1, 0. STAGED: machine and kit are put there.
- tests/line-heavy.test.js 12 of 12 (feet, clearance over the pads, tilt under 1.5 degrees, room for the jack at each place). Affected tests against 53071fd: 43 files pass.
- Pictures looked at: he walks up and holds the lever, all three machines, from before the one-hand hold.

## Open
- Placer: he brushes his own pull rod's grip, 4.1 cm for 0.07 s, at world (60.02, -7.73). A circle round the grip in wsObstacles changed nothing (taken out again).
- Not seen in pictures: the pair rolling in, the rod, the tilt, the hand on the lever as it is now. scripts/live-line-heavy.cjs is too slow in real time (150 s did not finish one side): better pictures on the checker's clock (scripts/solid-film.cjs).
- He holds the lever with the hand on its side only: with both, the far one was 27 cm off.
- The forklift's trips through door 4 while a machine stands there: not looked at. hvyOn is only in wsObstacles while he works on it.
- The oven's duct and the leads will be there at once when a machine is placed, as with the small ones.

## Next
1. The kit's place on floor 1 (two pairs 1.3 m long, jack 22.7 kg, tug), clear of the forklift's way; now it only appears at the machine.
2. Tug: couples at the machine's back (room through door 4), straight push from HVY_DOWN onto the platform (LINE_WAYS start at (5.86, 3.93)); elevator; by hand along LINE_WAYS; hvySide(.., false) twice; pairs, jack and tug home. Steps saved with lineAdvance, a reload at each. Follow lineRigGo and lineTrip (js/electronicsroll.js).
3. LINE_BUY for the three (prices need a source), linePending and lineBringIn for them (they look only at LINE_ROLL keys). The oven first.
4. Not begun: the coordinator's points 2 (touch by the LOM: seen again walking in, 3.4 and 4.3 cm at (52.1, -4.24)), 3 (laser pictures, frame time, old save, full gates) and 4 (weather station; BUG-358 when told). lineNewGame() last.

## Commands (npm run build:site first)
- JOBS=3 LOG=1 node scripts/solid-check.cjs l21,l22,l23 out.json     (45 s)
- PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python tools/blender/workshop/smt_line.py -- assets/models/workshop --only oven     (the folder must come first)
- npm run test:affected -- 53071fd
