Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/solid-forklift (Forklift #6, 2026-12-22). NOT ready. In: trial/sixtyfirst 48929700, fix/solid-vehicles 69bcd53, fix/solid-world 51e34351

## Done
- One last check: Driving's vsTry (js/vehiclesolid.js) takes opts.drawn; js/liftsolid.js gives it the forklift with its load measured finely (lsBoxes, squares of 0.24) against the drawn faces (lsInDrawn). forkliftDrivePoses drives through lsGate: it stands still before a thing; after 5 s it plans round (flWayRound), after 8 tries he sets the load down there and the run ends.
- The planner looks at what is drawn (lsLeg, tiles of 0.0625, room LS_ROOM 0.09) in forkliftLeg, forkliftBackOut, flLegIn; where FL_MARGIN 0.5 leaves no way it tries FL_TIGHT 0.12. Pallets are asked one by one (lsPallets), the one it takes is not in its way (lsTaking), a taken place is refused.
- Gas cylinder: a finished push route was planned anew without a heading when any obstacle changed, he spun with the cart (js/pushroute.js, js/pushtools.js). 3 of 3 brought.
- Heavy welding: the fire extinguisher left 0.55 u to the curtain post, he needs 0.60; it stands outside the curtain now (js/weldstudio.js; Workshop #22 told, no answer seen). Finished, 772 s (main 745).
- Taurus: he stands at 0.17 from the mill, not in the casting (standOff, js/cnc.js); the gantry parks further back (l17: machines 0.0 s).
- North freight lift: car 2.5 m clear with a 5 cm roof (was 3.0 and 10 cm): it went into the drive on floor 4; the drive 0.2 higher. Model rebuilt with its script (Blender needs apt python3-numpy), 12 of 12 of its tests pass; l5 now 0.0 s (main 15.8), l15 not measured again.

## Measured (checker of this branch, one run each; seconds in things; lists and table: .claude/handoffs/fix-solid-forklift/, `node table.cjs branch-v6.json`)
- main 54cfb98c, l1 to l13, l15, l16: he 103.4 s, machines 65.3 s, every job finished.
- Here (different commits of today, so NOT one measurement): machines 0.0 in l1, l2, l3, l4, l5, l7, l9, l12, l17; 0.5 l6, 0.3 l8, 0.6 l11, 0.2 l16. l15 5.9 is the lift car's roof, before its cure.
- Jobs slower than main + 10 percent: up3 279 (222), crate 137 (119), home cylinder 76 (63), home bar stock 71 to 132 (105), north 231 (78; refused at first by free will, look).

## Next, in order
1. Tests (380 of 385 files, on the state before the last commit): `m.updateMatrixWorld is not a function` in about 10 files comes from fix/solid-vehicles (js/driving.js:52, stub meshes in the tests), indoor-roof-group.test.js (2) from fix/solid-world; both fail on those branches alone, their owners cure them. Mine (jib tests, lift car) are cured, 52 of 52 in those files. The rest after the merge again.
2. FIRST merge trial/sixtyfifth (the last check for Kelo, the newer checker: coordinator, 23:55 UTC), then measure main and here with that checker. Setting a pallet on the racking the truck still waits 5 s twice before the stack under it (48.25, -17.19: the load at y 0.61 to 1.14, mast not up yet; flSplitIn 2.5 did not cure it).
3. l13 observatory: "The way is blocked. I will wait here rather than drive off the road", 1000 s, not finished; on main 191 s. The forklift driven by js/driving.js: Driving #29 (session_014qc4kHyD31ym6uuAJmUjeK) or our own load box; find what vsTry names (vsHeld.by).
4. l4: its second job brings a second casting to P/D A1 where the first still stands (main drives into it by 81 cm). l17 is the real job. Take the casting off first in the part, and measure main l4 and l17 the same way.
5. up3 and crate: outdoor legs, 5 s waits at the kerb (26.5..34.5, -5.7..-3.5) and lift_gate_4; shorten.
6. Carts, weld crane (20 cm in s11 at 52.6, -25.5), jib and big hangar's truck (20 cm in its pallet at 25.8, -115.2) do not pass the last check yet. The hydrant on the hand truck went 17 cm into something at (33.9, 4.8).
7. l14 lighthouse to its end; the card after three failed tries live; both sides again in one go, l1 to l17; frame time in turns with main (lsBoxes and lsInDrawn run every step of a drive: not measured); old save; full gates on a clean checkout; READY.

## Unverified
- flWayRound was never seen to plan round something live; setting the load down on a dead end neither. No new unit tests for js/liftsolid.js yet.

## Commands
- `npm run build:site; LOG=1 JOBS=3 SITE=$PWD/_site node scripts/solid-check.cjs l1,l9 out.json` (a run says HELD by what, NO PLAN why, STOPPED on which way).

## Agreed
- Driving #29 owns js/vehiclesolid.js, told of opts.drawn. Solid world #1: js/solid.js only read. Electronics floor #8: flRoadRoute, not touched.
