# Workshop fixes: hangar routing, forklift and the hangar view (2026-12-08)

Branch `fix/std-workshop`. All runs used the repo checkout in headless Chromium (SwiftShader), 960×600 at device scale 2. Scripts and logs are in this folder.

## 1. The hangar is part of the indoor routes (door 5)

Live walk (`door5-live-walk.js`, log `door5-live-walk-log.txt`):

| Leg | Result |
|---|---|
| Outside → staff door → shop → door 4 → wing → door 5 → hangar bay 1 | arrived |
| Hangar → door 5 → wing → welding table | arrived |
| Welding table → door 5 → hangar bay 2 | arrived |
| To the wing side of door 5 | arrived (picture: `door5-kelo-in-the-doorway.png`) |
| Walk out | by the hangar door (the nearest clear door) |

**Every straight piece of every walk** (the exact polylines he was sent along, 19 inside the buildings) was checked against every wall and machine circle on floor 1:
- 0 touches;
- 0 crossings of the hangar/wing wall outside door 5.

**Position samples** (every 100 ms and every drawn frame): 0 of the 208 samples taken inside were in a wall or a machine, and there were 0 page errors.

**Limit of this renderer:** it draws about 1.3 frames a second (median gap between samples 790 ms, longest 6.25 s), so true 100 ms spacing was not possible here.

**The one jump:** a single pair of samples 4 ms apart jumped 11.5 units, from door 5 to the end of the first walk. That is the hidden-tab safeguard (`walkMaxMs` in `js/basements.js`), which finishes a walk that has run too long. Here it was triggered by the slow frames. It moves him along the route, not straight; the straight line between those two samples crosses the wall, which is why the sample check counts one wall crossing.

**No straight-line fallback any more.** He leaves by the nearest door with a clear route (the staff door, or the hangar door along its width). With none he says so and stays where he is, and the clean-up never puts him outside. Tests: `tests/workshop-hangar-route.test.js`.

## 2. Forklift at real size, with a manoeuvre planner

**Reference:** Toyota 8FBE20U listing (ritchiespecs.com, lectura-specs.com):
- width about 1.05–1.08 m;
- 1.96 m to the fork face;
- outside turning radius about 1.6 m;
- standard forks 42 in.

**The model now:**
- 1.09 m wide;
- 2.01 m to the fork face;
- 1.03 m forks.

**Guard height:** 2.17 m. This was not checked against a spec sheet; the listing's "mast lowered" figure is about 1.97 m.

**Planner:**
- the truck moves on a 0.25-unit grid, forwards or in reverse;
- it turns on the spot about the drive axle, in 5° steps (from the 1.6 m radius this point is 7 cm from the axle's middle, taken as on it);
- every pose is checked: the body, the forks and the load against every wall, door edge, machine, rack and parked thing.

**Charger moved.** At the old charger spot (1.3 units from the shop wall) the truck could not turn at all: its counterweight swings 1.57 m. The charger is now on the shop's back wall, and the parking box is in the wing aisle where it can turn.

**Live run** (`hangar-forklift-live.js`, part B), on a go-kart build in hangar bay 2:
- charger → door 5 → pallet of frame parts in parking bay 1 → set down beside the go-kart → back on charge;
- 38 drawn-frame poses checked, 0 hits;
- door 5 crossed twice, 0 wall crossings, 0 page errors;
- picture: `B-forklift-carrying-to-build.png`. A look-only hold (`__wsHold = 'forklift'`) paused it half way for the shot.

**Not covered: the plane.** At its real size the ultralight (6.6 m long, 9.9 m span) is longer than build bay 1 is deep (9.7 units, about 6.1 m). So a new plane build goes to the big hangar's bay 3, over the pass, and the forklift cannot drive there yet. This is Jeremiah's choice:
- (a) the forklift drives the haul road to the big hangar;
- (b) a charger and forklift in the big hangar;
- (c) a deeper bay 1.

Tests: `tests/forklift-hangar.test.js`.

## 3. Jeremiah's hangar, after the fix (`A-same-view-as-jeremiah.png`)

**The old save:** his finished plane and a new plane build, both in bay 1, plus a second forklift record in the hangar's north-east corner. It was saved, then the page reloaded, so the real load path ran:
- one forklift, at its charger;
- diary line: "a second forklift was showing that never came in the mail; I took it off the floor, nothing of mine is gone; and my forklift was standing away from its charger, so I parked it back in its charging box in the north wing";
- the build moved to build bay 3 in the big hangar, with a diary line saying so, its progress kept;
- the finished plane stays in bay 1, ready to fly.

**The picture:** one plane in bay 1, nothing through the east wall, and the forklift at its charger, seen through door 5.

It is night in the game clock, so the pictures are dark; the roofs were switched off with the game's own roof setting.

## 4. Wallet after LA loads (`wallet-after-la.js`, log `wallet-after-la-log.txt`)

Each run booked one online order ($10) and one website sale in the shop's book ($5) before LA loaded, then the same again after `ensureLaLoaded()`. After each pair it waited 12 s (two ticks of the wallet watcher).

- **Built site (`_site`):**
  - only `kelo-la.<hash>.js` was added;
  - `walletEarn`, `walletWatch`, `walletState`, `walletAdd` and `laOnReady` are the same functions after LA loads (no second init);
  - before and after: order +10, website +5, nothing more after the ticks, one ledger row per sale;
  - 0 page errors.
- **Repo checkout (separate files):** the same results, and no second `lawallet.js` among the scripts loaded.
- **The extra money in some runs:**
  - in two of the four repo runs, money arrived during the 12 s wait;
  - the ledger diff names one of them: a `life` row, "Picked fresh Okanagan orchard fruit #1 (+$26)!" — Kelo's own earning, not a second credit of a sale;
  - the other ($75) came before the diff was added, so its row was not logged.

## 5. Look: bay lights (M17) and weathering (M15) (`look/`)

Each `cmp-*.png` is **main** (left) and **this branch** (right), from the same camera in the same world at 7 am game time (dark). Roofs are off through the game's own roof setting.

- **`cmp-shop-floor1.png`:** shop floor 1 from above. On main it is near black; here it is lit by the new bay light, so the machines, aisles and floor markings read.
- **`cmp-hangar.png`:** the hangar is lit. The concrete shows the new scuffing; the cladding gets a low dirt band and worn edges, which are subtle.
- **`cmp-outside-front.png`:** from the lane, the lit shop shows through door 1 and the staff door.
- **`cmp-home.png`:** his house, the reference for warm interior light. It is unchanged between the two.

**The lights:** three point lights (shop floor 1, north wing, hangar), with strengths in `KELO_LIGHTING.lamps.workshopBay` / `hangarBay`. They stay in the scene and only change intensity, so switching never recompiles a material. Three more lights are the cost.

**The wing shot was dropped:** the camera ended up inside the shop's back wall.

**Not done:**
- a Haas mid-cut look shot on this head;
- **M20 real sizes.** The models are compact on purpose (`js/machinemodels.js` header: "a bit compact so a whole real shop fits"). Real sizes would not fit the current floor plan, so that is a layout decision for Jeremiah.
