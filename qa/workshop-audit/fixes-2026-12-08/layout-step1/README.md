# Layout step 1: hangar 24 × 17, the apron, the forklift road, and old saves (2026-12-08)

Branch `fix/std-workshop`, commits `7e8141c`, `875bac4`, `c90969c`, `6a49255`. All runs used the repo checkout in headless Chromium (SwiftShader). The scripts and logs are in this folder.

## What changed
- **Hangar:** 24 × 17 u (was 21 × 14). The front wall and the east wall (door 5) stay where they were; the back wall moves 3 u north and the west wall 3 u west.
  - Bay 1 is 17 × 12.7 u.
  - The old parking 2 is now the forklift lane, 5.8 u wide, from a new rear door (6.7 u) to the big door.
  - The big door is 22.8 u wide (14.25 m), so the lane and bay 1 both open onto the apron.
  - The plan said 22 wide; the lane's 5.8 u and bay 1's 17 u need 24.
- **Apron:** a concrete slab in front of the big door, level with the hangar floor at the door and falling 1.5% to a drain channel and edge beam. It stays above the levelled ground all the way out.
- **Forklift road:** concrete, behind the hangar and the wing, from the back wall to the pass, with a centre line. Grass is kept off the apron and the road.
- **Forklift margin:** no pose of the truck, its forks or its load comes within 0.5 u (0.31 m) of a wall, door jamb, machine, rack or anything parked (`FL_MARGIN`). This applies to both hit checks, indoors and outdoors.
- **Haul run to the big hangar:** it now goes from hangar parking 1, down the lane, out of the rear door, along the forklift road into the pass, and up the haul road. The old way, through the shop, had only 0.07 u to spare by the router.
- **Old saves:** `state.workshop.layoutVersion` 0 → 1 on load.
  - Hangar builds are re-sited in their bay, with their progress kept and the same overlap rules as a new build.
  - Vehicles in the hangar move to the same place in the new bays.
  - A vehicle in the old parking 2 (now the lane) goes to its own parking place outside.
  - The migration is logged once, with a diary line when anything moved.

## Proof

**A. Old save, real reload** (`A-B-D-log.txt`). The seeded save used layout-0 positions: a plane build in old bay 1 with progress, and a pickup in old parking 2. It had no layoutVersion. It was saved and the page reloaded.
- layoutVersion became 1.
- The build is in build bay 1, re-sited, with progress `{steps: 7}` and status `building` kept.
- The pickup went to its yard slot (21.4, −4.6), outside the hangar.
- There was one migration console line and one diary line. The diary line names both, and ends "Nothing of mine is lost."
- 0 page errors.

**B. Parts to the plane in bay 1, live.** Route: charger → door 5 → pallet in parking 1 → set down beside the plane → back on charge.
- 112 drawn-frame poses were checked with the margin: **0 hits** (16 of them loaded).
- The truck ended at the charger.
- This run was before the last fixes to the haul route and the apron's height; it does not use either.

**C. Haul run to big-hangar bay 3, live** (`C-haul-log.txt`, `C-haul-forklift-poses.json`).
- 491 drawn-frame poses were checked: 72 in the Workshop, 286 outside, 133 in the big hangar. 225 were loaded. **0 hits** against the margin.
- Drive time 276 s, 1.4% of the battery. The truck ended back at its charger, and there were 0 page errors.
- Hits against the build itself and the set-down pallet are not counted: the forks are at them at the P/D point.
- **Harness note:** for this run, Kelo's own outings (NetNode, photo browsing) were stubbed out. Without that, he walked off during the visit, three times. In play, the forklift run starts from his own building job, so this race does not apply there.

**D. Planned and checked, not driven** (`A-B-D-log.txt`). Each route was planned empty and loaded, and every pose was rechecked: **0 hits** on each.

| Route | Poses (empty / loaded) |
|---|---|
| Charger → door 5 → lane → rear door → forklift road | 135 / 135 |
| The same, on to the road's east end | 185 / 185 |
| Charger → big door → apron | 294 / 296 |

**Gates** (`gates.txt`, final code):
- `node --check` on everything: OK;
- `npm test`: 232/232;
- `build:site` and `build:web`: OK;
- no duplicate top-level names.

**Look:**
- `hangar-24x17-from-above.png`;
- `rear-door-and-forklift-road.png`: the rear door with its coil box, guides and bollard; concrete runs from the wall;
- `apron-from-above.png`.

Three other shots missed: the camera ended up inside a wall, or the follow camera took over. They are not included.

## Not done / open
- **Truck height on the apron:** outdoors the truck is drawn at the ground height. On the apron, whose top is 0.02–0.12 u above the ground, it sits up to 0.12 u (7 cm) low. This has not been fixed yet.
- **Yard slots on the apron:** two of the vehicle yard's six slots, (28.4, −4.6) and (28.4, −1.2), are on the apron in front of the big door. They were already in front of the old door. A vehicle parked there would be in the plane's way out. This is a layout decision.
- **Frame gaps:** the renderer draws about 1–1.5 frames a second, so consecutive drawn poses are up to 2.1 u apart. Every planned pose was also checked before driving.
