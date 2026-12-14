# 2026-12-14: merges, two fixes from runA4, step 2 reloads, the yard (not done)

Branch `fix/std-workshop`. Head is `7175d72`: main (`1c3c627`) merged in, and the branch merges cleanly with main.

**Gates on the head:**
- node --check: OK;
- `npm test`: 357/357;
- build:site and build:web: OK;
- no duplicate top-level names in `js/*.js` (vendor excluded);
- the built site loads with 0 page errors; the wallet runs without LA, and LA loads after.

## Done
- **`e78d256`: merged main.**
  - The wallet (in the main bundle on this branch) no longer starts behind main's LA ready gate. Behind the gate it never started without LA, and in the bundle it threw.
  - `tests/bundle-load.test.js` fails without the fix and passes with it.
- **`c34805c`: his own choice of machine.**
  - The ready machines were ranked by how many kinds of supply they use, so the table saw always beat the 3D printer (160 vs 106). They are now ranked by the share of supplies he has, with ties picked at random.
  - `tests/workshop-pick.test.js` fails before the fix.
- **`7d5e73e`: Jeremiah's queued Run was lost.**
  - The free queue started the job during an indoor trip. `fetchFromStorehouse` refuses then (`js/storehouse.js:1203-1206`), so the job was used up without running. Reproduced live with `fdmrun.js`.
  - The queue now waits for the trip to end. `tests/free-queue-indoor.test.js` fails before the fix.
  - **Live, `runA6-log.txt`:** Run on the printer was pressed at 342 s, and the print started at 843 s (an FDM-printed PETG bracket, a 90-minute world-clock cycle). The run was cut off by the usage limit before the Haas job, pressed at 952 s, started.
- **Step 2, old-save reloads** (`../fixes-2026-12-14/step2-reload-log.txt`): a save from before step 1 and one from after it both load.
  - The game builds the north building itself: 12 P/D points, 16 wall pieces.
  - The forklift is at its charger, and the build keeps its progress.
  - 0 page errors.

## Not done: the vehicle yard (B1)
- **The "inlet" is the Disposal Pit.** It is `DISPOSAL_PIT` at (20, −9), r 2.3 (`js/disposal.js:6`), not an inlet, so it is kept. It was described wrongly to Jeremiah earlier.
- **The layout tried** (`yard-B1-wip2.diff`, not committed):
  - ground levelled west and south of the building, with short blends so the lake stays;
  - 4 bays: three facing north at x −4.3, −0.8 and 2.7, z −26.2, and one at (11.0, −19.6) facing west;
  - concrete kerbs on the lake edges;
  - the dump truck and excavator moved to the Machine Park (`machineParkV` 5);
  - old-yard vehicles moved once on load;
  - the yard manoeuvre keeps a 0.5 u margin.
- **manPlan results** (`yard-manplan-results.txt`): five vehicle types, the other three bays occupied, every pose rechecked at 0.5 u.
  - Every out-leg: 0 hits.
  - In-legs: mostly 0 hits. The rest are "no plan" (the snowmobile for all three south bays, the pickup for one bay, the bicycle for one bay) and one 1-hit pass (the pickup into the east bay).
- **Live drive** (`yard-live-drive-log.txt`): it fails.
  - The game's route stopped at (−6.1, −20.3) instead of reaching the Post Office.
  - 73 margin hits against the parked boat trailer while turning out.
  - `routeprobe.js`: the route planner leaves the yard only by squeezing north between buildings at x ≈ 4.4, and fails to route into the bay from the lane or the Post Office.
- **Not committed:** the yard is not proven.
- **Still needed:** a way in and out that the game's own route planner uses, probably a proper drive from the lane past the building's west side, then a live drive in and out with 0 hits, then an old save with vehicles in the old yard.
