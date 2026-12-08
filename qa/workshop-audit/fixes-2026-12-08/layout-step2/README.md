# (b), (c), layout step 2, and the item 2 reruns (2026-12-08)

Branch `fix/std-workshop`. Head is `7fe4630`:

| Commit | What |
|---|---|
| `2bf6e35` | (b) slab heights |
| `eac51fc` | step 2: the north building |
| `7fe4630` | step 2: forklift deliveries |

All runs used the repo checkout in headless Chromium.

## (b) Apron and road heights (`2bf6e35`)
- Under the apron, its threshold, the forklift road and the north building's dock apron, the ground now comes up to 3 cm below each slab's top, so Kelo, parked vehicles and the plane stand on the slab.
- The forklift is drawn on the slab's top, or on the north building's floor. Before this, it was up to 0.12 u low.
- Verified by the gates and by the live runs below. No separate height measurement was taken.

## (c) The haul from his own build job, no stubs (`../haul-own-job/`)
- **Seeded save state:**
  - he owns the shop forklift and knows how to drive it (`state.knowHow`);
  - a finished plane is parked in bay 1;
  - a plane build in big-hangar bay 3 is ready to build its wings (96 lb, so they come on a pallet).
- **What happened:** nothing was called by the harness. His own `assemblyTick` started `buildNextSubAssembly`, which ran `forkliftCarryBuildParts` with `forkliftHaulPlan`.
- **On the way, in his own words:** first a bike practice, then "the big hangar needs a forklift of its own… I have $190… I'll save up", and then the haul.
- **The haul:** charger → hangar parking 1 → rear door → forklift road → pass → haul road → bay 3 → home.
  - 464 drawn-frame poses: 51 in the Workshop, 286 outside, 127 in the big hangar; 219 loaded.
  - **0 hits** with the 0.5 u margin.
  - 264 s of driving, 1.33% of the battery; back at its charger; 0 page errors.

## Step 2: the north building (`eac51fc`, `7fe4630`)
**What was built:**
- **Size and position:** 16.6 × 25 m (26.5 × 40 u), three storeys, centred at (37.25, −53.6).
  - It is 2 u north of the plan, because the road built in step 1 runs to z −33.6.
- **Inside:** decks for floors 2 and 3 on columns, and the freight lift's shaft and cab (2.5 × 5.0 m) in the north-west corner.
- **Doors:**
  - the south door is straight across the road from the hangar's rear door (x 41.9);
  - the dock door is on the east side, with a concrete apron onto the pass.
- **Floor 1:** three aisles of 5.6 u (main, dock, lift), and 12 P/D spots painted on the floor: A1–A6, B1–B4, the dock and the lift.
- **Obstacles:** the walls (open at the doors), the lift shaft and the columns.

**Planned** (`planned-all-PD-log.txt`): for each of the 12 P/D points, a full run was planned and every pose rechecked: pick-up in hangar parking 1, carry, set down, back off, home.
- 452–790 poses each; **0 hits** for every point.

**Live** (`live-log.txt`): the harness started these deliveries; no machine job uses P/D points until step 3. Nothing was stubbed. He was marked busy in the same tick the delivery started, as his own jobs do.

| P/D | Drawn poses | Loaded | Hits | Back at charger |
|---|---|---|---|---|
| A1 | 90 | 38 | 0 | yes |
| B4 | 140 | 63 | 0 | yes |
| dock | 106 | 48 | 0 | yes |
| lift | 164 | 75 | 0 | yes |

0 page errors.

**Gates** (`gates.txt`):
- node --check: OK;
- `npm test`: 233/233 (new `tests/north-building.test.js`);
- build:site and build:web: OK;
- no duplicate top-level names across `js/*.js` (vendor excluded).
- **Correction:** the step-1 report's "no duplicate top-level names" was not actually verified then. The check it used matched no files, because index.html writes `./js/…`. Re-run now with the fixed check, step 1's head is also clean.

**Look:**
- `north-building-from-the-south-east.png`;
- `road-crossing-rear-door-to-south-door.png`.

Two other shots were unusable (follow camera, or the camera inside the building) and are not included.

**Not done:**
- Floors 2 and 3 are not reachable yet: the lift cab does not move, and there are no stairs. That comes with zones D–G in step 3.
- No old-save reload was run for step 2. It adds no saved state, but that has not been tested separately.
- The live delivery text reads "The test are at P/D …": the harness passed "Test" as the load's name.

## Item 2 reruns on `_site` (`../item2-reruns/`)
- **runB4 (weld, and a website sale without LA): passed.**
  - He welded "A welded steel bracket" on his own (at 6,367 s).
  - The harness then forced his own listing routine. Jeremiah's sell click paid the wallet 446 → 474 (+$28, a `shop` row: "workshop builds sold").
  - LA was not loaded.
  - 0 jumps and 0 page errors.
- **runA4 (3D print and Haas job): not passed.**
  - In about 10,170 s he never started the print or the Haas job, although both were "learn" clicked. He made "A handmade cherry wall shelf" in the woodshop instead.
  - The run was then killed by a worker restart, so it has no END line.
  - Not re-run yet.
