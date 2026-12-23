Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line11, Electronics floor #17 (after #16, fix-factory-line10.md). trial/eightythird 51821b97 and trial/eightyfourth 06fb772e merged in, no conflicts. NOT switched on, nothing live: lineNewGame() has no caller.

## Done
- 800afa18c0e04125cff1caa70683a308ffd63ead (own commit on trial/eightyfourth, for part 2, BUG-396): the Workshop elevator's gate track lies in the floor, the signs hang 3.05 u up. Picture: fix-factory-line11/gate-before-after.jpg.
- The oven's whole way (js/electronicsheavytrip.js). l24 with the measuring, from the order to the kit home: true, 687 game s, 0 page errors (on d03a08c0, the last code commit), hands within 20 cm, he 0.8 s in things (was 30 s and more), platform 0 s (was 65 s).
- "Elevator platform 124 cm in the tug": the checker takes what does not hang on wsLift for a thing in its way. What rides now hangs on it (hvyRides; lineRide for the pallet truck).
- Everything on floor 2 was drawn 0.05 u (3 cm) too low while worked with: wsFloorY is local already, the group's height was taken off twice.
- What he pushes was never measured. Measured now (thru.js): the tug went through the swarf bin, the skates through the roll cabinet, lift posts and a column, the oven through the parked pallet truck. All cured: HVY_WAYS, HVY_HOME, home by the platform's open north end.
- The pallet truck's place is on floor 1 beside the kit (LINE_TRUCK, lineBackWay, new state 'back'); on floor 2 it stood before the call button and in the oven's way. l18, l19, l20 with the measuring: true, 0.0 to 0.1 s in things.
- wsBuildModel builds no machine of the line that is not placed (js/electronicsmove.js): the checker's nearBy() had made the placer stand in the oven's way.
- The AOI's crate: its lid stays on (1.95 m up, he reaches 1.5), 8.5 cm of room, the forks lift 3 cm level (lineTake). machine-crate.glb made again by its script.
- Real page reloads (reload.cjs, the same browser profile) at 150, 330, 440 and 580 game s: each goes on from there to the end, 0 page errors. Run on 83413e88, before the last commit.
- Looked at 84 pictures of the whole way (every 7 s): nothing wrong but him in the pallet truck's forks at the tug's lid, cured after, that moment not looked at again.

## Open
- He brushes the jack's lever (9 cm, 0.4 s) at local (3.64, -3.15), and the crossbar 3 cm, in l24.
- LOM touch 3.6 to 3.8 cm: Part 2 #1 has it. Prices as in #16's note: placer 26,000 and DEK 16,000 are est.
- Affected tests against 06fb772e: 187 files passed (code of d03a08c0). Full gates, frame time and old saves not run.
- Workshop North's gates: only read in the code.

## Next
0. Solid world #10 (its message, not tried here): the checker on fix/solid-world8, commit "whatever he pushes counts", measures what he pushes once it is marked. Set userData.solidPushed = 'the tug' (its name) on the tug, each skate pair, the machine and the pallet truck, each with the others in userData.solidWith (hvyShow sets solidWith already; lineRig only the truck's). Then thru.js is not needed any more; compare the two once.
1. The placer (HVY_TRIP.pnp). Set down and pushed on at way[0] (5.86, 3.93, 0), leg 0, by hand: run fix-factory-line6/line-push.cjs with only 'he' for `by`. At its place only 0.9 m lie before it and the ESD bench stands at x 2.26 to 3.46: the left pair comes straight out, the right one (its side on the jack, the left already down on its feet) has to slide under it to the left pair's line (0.74 m) and out there. Its jack's gap to the oven is 0.28 m: the lever has to be upright when the jack is drawn out (0.7 m forward, he at 1.4 m from its middle), low only when it is in: let hvySide and HVY_HE.lever take the lever's angle from how far out it is.
2. The DEK (HVY_TRIP.paste): left side open, 0.5 m to the placer, room before it: the standard way may do.
3. Forklift trips past a machine at HVY_DOWN. 4. BUG-386 weather station; BUG-358 (ask Workshop work #28 first). 5. Laser pictures, frame time, old saves, full gates, READY.

## Commands (npm run build:site first; each about 1 to 2 min)
- JOBS=1 LOG=1 node scripts/solid-check.cjs l24 out.json     (l25 to l28 from saves, l18 to l20 the small ones)
- cd .claude/handoffs/fix-factory-line11; node probe.cjs l24 "$(cat hands.js thru.js)" quick     (hands over 20 cm, and what he pushes in things; GAME=165 stops early; map.js draws floors 1 and 2)
- node reload.cjs l24 330     - node scripts/solid-film.cjs _site out/a l24 "clear 4.5" 7000 28 690
- Blender: pip install --target np --python-version 3.12 --only-binary=:all: 'numpy<2', then PYTHONPATH=np blender -b --python tools/blender/workshop/machine_crate.py
