# North building round 4 (fix/std-workshop) — proofs

## 1. NW stair, live (stairwalk.js, built _site/, fix/std-workshop 3e1cbb0)
- A test-only bench registered in the page on floor 2 (no real machine is on floors 2-3) gives the game's own
  north visit a one-floor change, so runNorthBuildingVisit -> wnChangeFloor -> wnTakeStair walks it. The job
  holds him the way runMachineJob does (workshopJobRunning + isPracticing), so no other routine starts.
- Result [true]: walked over, in at the south door, stair up to floor 2, worked, stair down, out.
- 58 stair samples (page ran under 1 fps on SwiftShader, one sample per ~1.6 s), 9 over a tread: feet within
  0.145 u (0.09 m) of that tread's top (riser 0.354 u). 0 samples off the stair, 0 hits on floor-1/2
  obstacles and columns, 0 page errors, 0 console errors. Screenshot: kelo-on-stair.png (night, on a flight).
- Found on the way, fixed in 3e1cbb0: the visit waited a straight-line time (15 s + 1.5 s/unit) for him to reach
  the south door; his real route is longer, so he gave up 36.9 units short and the visit returned false.
  Now it waits while he keeps closing in (1 unit per 15 s), up to 5 min.
- Not checked: per-tread contact at real frame rates (unit test tests/north-stair.test.js covers every tread).

## 2. Forklift up the 20 t lift to router P/D R5 on floor 4, live (flrun4.js, built _site/, fix/std-workshop 66f47124)
- forkliftNorthBuildingDelivery('R5') started from the harness (no game routine calls it yet), the job holding him as
  runMachineJob does. Result true: "The router sheets are at P/D R5 on floor 4 of the north building. Forklift back
  on charge at 99%." 12 legs: hangar bay 1 pick-up -> rear door -> road -> south door -> lift (called down) -> up ->
  out on floor 4 -> R5 -> set down -> back into the lift -> down -> out -> home. 153 s of driving, 0.77% battery.
- 336 drawn frames checked with the 0.5 margin (floor 1: world or Workshop walls; floor 4: its machines by real
  footprint, columns, shaft walls, counterweight, stair, walls): 2 flags, both the first two frames backing off the
  set-down pallet (the forks still leaving its slots; the checker counts the pallet then). 0 others.
- Ride: 89 frames moving, truck on the cab floor in all (0 off by > 0.02); top 20.05 = floor 4's top; cab back at
  floor 1. Pallet saved at floor 4, (38.1, -63.6) = R5. Frame-to-frame x/z moves within speed (max 1.46 u at < 1 fps).
- 5 small height steps flagged on the floor-1 legs (0.04-0.12 u, at the south-door sill and the Workshop entry): the
  existing outside-height rule (slab top vs ground), not a jump in position. Not changed here.
- Earlier tries returned false before planning: once he went to learn the forklift (NetNode, the game's rule); once
  with readyToOperate true it still returned false (cause not traced; did not repeat).
- Planning took 264 s in this SwiftShader page (flplan4.js) - slow; not measured on a real GPU.
- forklift-floor4.png: the truck with the pallet beside the router row on floor 4.

## 3. A floor-4 router job to the end, live (routerjob.js, built _site/, fix/std-workshop 66f47124)
- Setup only: Avid PRO4896 marked known, its 7 supplies put in his belongings (by their real names).
- The game's own runMachineJob('avid4896'): a north visit (avid4896 on floor 4: by the 20 t lift), [true],
  "Clean letters. A little sanding and it is a real sign."; workshop log ok: "An Avid-routed plywood sign".
- 1566 position samples, 1041 on floor 4 (top 20.05): 0 hits on floor 4's machines' walking circles and columns,
  0 in the stair hole, 0 page errors, 0 console errors. About 37 min real time (SwiftShader).
