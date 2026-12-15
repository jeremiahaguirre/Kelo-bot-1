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
