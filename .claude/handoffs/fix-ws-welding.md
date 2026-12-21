Follow GEMINI.md section 3 Blender rules and 4.5 owners. Owner: WS welding #1 — js/welding.js, the welding/sculpture parts of js/workshop.js, tests/welding-work.test.js, scripts/live-weld.cjs.

Branch fix/ws-welding (from fix/workshop-work 3e263a70; origin/fix/workshop-work merged at 75ba69b). Head: see git log.
Jeremiah: "his hands are empty ... you should be able to see his progress". Small Kelo: shoulder 1.66 u, x ±0.33, arm 0.36 + 0.32 u.

Done
- Heights: WELD_TOP = WELD_TABLE_TOP.y (1.44). WELD_JOINT.y was 0.936 (the plates and bead were under the 1.44 table top, out of sight); gun rest, clamp, left-hand rest, spark floor now go by the top.
- Hands: weldHandStep eases every hand target at WELD_HAND_SPEED (1.3 u/s), arms ease down (weldArmEase) instead of dropping; weldSolveArm sets the angles it searched with (the search had +0.1 / -0.16 offsets the arm never got). weldReach waits for the hand to arrive.
- Held things: weldGrab / weldLetGo / weldHeldFollow (any parent, scaled too); weldSetDown carries a held thing to a world point (turning to its pose) and lets go. Carried steady at his chest while walking.
- Plates (shop jobs): lie on a stock pile on the table (WELD_PILE), taken to the joint, held by his left hand (weldRig.leftAt) while tacked, bead, gun laid back, ground with the angle grinder (rig part, sparks thrown forward; the studio's painted grinder is hidden), back onto the pile.
- Bead: ripples kept in the piece's frame (weldRig.beadFrame) so they go with it; grindWeldRipples flattens them.
- Sculpture (js/workshop.js): showBenchWorkpiece builds the piece at WELD_PIECE_AT, 0.35 scale, turned as he faces; layWeldKit lays its parts cut in two stacks on the stock (first used on top), weight as 3 mm sheet steel (userData.kgEach); the kit is laid while he is on his way (kitReady). weldPieceParts: each part off the stack, set in place, held by the left hand, two tacks, bead round its foot, gun down; all welds ground. He walks back to 'fit' and lifts the piece off the table himself (setCarriedObject clone, from: the table piece); the old setKeloReach target that pulled his hands off the gun is gone.
- Gear (~846): gear brought ahead is set down on the floor by the welder (WELD_GEAR_FLOOR, weldWaiting) and picked up there (from: that model); the cylinder, spool, hood and gloves are set down where the rig's model takes over (weldPutCarried). Kept gear not yet in place lies there after a reload (weldWaitingSync). Hood comes off his head by hand; gloves off at the welder.
- tests/welding-work.test.js 6/6 (0/6 on the old code). Affected tests passed (12 files) at 3513617.

Live (scripts/live-weld.cjs, BEAD_MS=30000, rig preset SETUP): see the latest report numbers in the commit log / below.

Open
- Heavy sculptures: kgEach is measured but no forklift path yet (#6's js/projects.js heavy-furniture forklift from parking bay 1 is the pattern; the weld bay is screened, so the forklift would collect from the table front or the bay aisle). The test piece is ~3 kg a part.
- js/shopmaker.js makerWeldRun (not mine) still grows its product from 0.05 scale on the table and removes it at the end; it could pass work = { piece, parts } to weldTheJob like the sculpture.
- A piece welded before a reload (creation.welded) is not on the table after the reload: it is still put in his hands when he sets off (old fallback).
- The kit appears in front of him only if the AI design arrives after he reaches the table.
- Not live-checked yet: the first-time gear setup (cylinder, spool, hood, gloves set down / picked up), the shop job plates path.

Commands
- `node --test tests/welding-work.test.js tests/workshop-fixes.test.js`; `npm run test:affected`
- `npm run build:site` then `BEAD_MS=30000 node scripts/live-weld.cjs <shots dir>` (SETUP=0 for the first-time gear setup).
