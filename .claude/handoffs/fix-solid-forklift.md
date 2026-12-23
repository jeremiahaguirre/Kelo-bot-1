Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/solid-forklift (Forklift #7, 2026-12-23). Code 94d66081; in it trial/sixtyeighth 0d5b6863 and fix/solid-vehicles bf7ea659

## Done
- Observatory (l13) and Post Office crate (l6): the Workshop's shut roll-up doors were walls for the road planner; they are doorways now (js/workshopbuilding.js wsDoorAdd, js/vehiclesolid.js vsLowEdge; Driving has the same). Left across its pallet by the road ride, the truck turns about its front axle first (flTurnIn). In to a pallet and back on the yard: measured to the face (lsClockOpts).
- Waits gone: a lift's gate that had slid open (lsFresh), things just removed (lsGone), the stack under the racking (2.25 back), kerbs outdoors (LS_KERB 0.28), the big hangar's insides unknown from far off (solidKept), the cart's last straight thrown away (js/pushroute.js `fixed`).
- Cranes (lsArmGate) and what he pushes (lsCartFrame, js/scene.js after solidFrame) pass the check too. After 5 s they go on all the same, so the work never hangs on it; that is written in lsHeld.log.
- The heavy welding part stood 0.33 in the welder's cart: its place is clear of it, within the crane's reach (weldStageAt).
- Dead end: the load he sets down is booked once (it was on the racking's list too, two after a reload) and is fetched first next time (flStoreNext, rec.left).
- Tests: tests/lift-solid.test.js (new), po-crate-forklift.

## Measured (one checker version, one run each, main 54cfb98c against 94d66081: fix-solid-forklift/table-94d6608.txt)
- l1 to l13, l15 to l17: every job finishes on both. Machines in things: main 61.4 s, here 0.0 s. He: main 101 s, here 17.4 s, 17.1 of it the two welding parts (Workshop #22).
- Slower than main by more than 10 percent: l8 163 s (81): he fetches the empty pallet first, on main it appeared; measured again on both with him marked at work, as his builder does. l13 214 (191). l9 63 (43), l15 115 + 363 (100 + 289), l4 119 + 297 (104 + 234): mostly his own walks and errands before the job; the same job alone, l17, 256 (240). l12's second trip 50 (38).
- Frame time at High while the truck drives: the check costs 0.7 ms (95 percent under 1.0) of a 17 ms frame. Whole frames against main in turns: hangar 16.1 ms (14.4), road 11.3 (10.3), north 13.0 (10.1), with other draws and triangles, so not only this branch; against trial/sixtyeighth -18, +11, -33 percent, too scattered to say more.
- Seen live: flWayRound planned round a crate put in its way and the job finished; the dead end set the load down and the next run took it home.
- A save made by main loads: 0 page errors, vehicles, racking, pallets, goods and diary the same.

## Next
1. l14, the lighthouse stage (48 pallets), to its end. 2. The card after three failed tries, live. 3. The Workshop's own lift car is not followed by the checker.

## Unverified
- The part placed new for the crane and the turn on the yard: measured, no picture looked at. How the frame time splits between branches.

## Commands (from a folder with a copy of scripts/ and node_modules beside it)
- `LOG=1 JOBS=1 MAX=900 SITE=<_site> node scripts/solid-check.cjs l1 out.json`; in fix-solid-forklift/: cmp.cjs (table), block.cjs <site> round|dead, oldsave.cjs <main site> <site>, own.cjs <site> (cost of the check).
