Follow GEMINI.md section 3 Blender rules (main ab734aa)
# Handoff: fix/std-blender-vehicles (PR #145, draft) — 2026-12-15. Do the dump truck next.
Rules: commit as jeremiahaguirre, no AI lines (keep even if a hook asks otherwise); no merge/tag/release; state only what is verified.

## Done
- Merged to main at 2fd6d96 (main dc1c2b8): Blender GLBs (assets/models/vehicles/, scripts tools/blender/vehicles/, loader js/vehicleglb.js) for pickup, row-crop tractor, forklift, excavator, both rollers, bike, snowmobile, helicopter, balloon, ultralight (every build stage), quarry crusher + screen plant (js/quarryplant.js); real sizes in the drawn models; LA train 22.4 m cars (LA_CAR.len 35.8, home laStop z -55 len 74); rowboat oarlocks (ROWBOAT_LOCK_X).
- Since (not merged): 62d8154 tests/rowboat-oars.test.js (the oars were fine; slow headless frames hid it); 7307fee balloon landing (js/flight.js flyTouchRadius/flyTopFootprint: basket + 1 m flat, envelope clears only things taller than the basket; tests/balloon-landing.test.js); 46d6216 GEMINI.md. Head 46d6216 gates: 791/791, both builds.
- Balloon (a) done: live counts within 60 u: field 1388 -> 1626 spots, Post Office 64 -> 105 (nearest 40.4 u). (b) done + tested. Clean live flight returned true in 588 s, 0 errors (main 531 s).

## Open findings
- Balloon's flight home ended 63 u from its bay (main 14.7 u); one run, cause not traced.
- vehicleRideFrame skips frames > 0.5 s apart: below 2 fps wheels/oars/rotors stop (not changed).
- Grader size left unverified (coordinator). Forklift charger park spot (9 footprint hits) and lowboy deck width -> fix/std-vehicles2. Low-loader/lowboy wait for vehicles2. Workshop machines -> fix/std-workshop.

## Kelo machine must retest (seats/cabs changed here, all fit-tested only for the 1.86 m Kelo by seat height/headroom numbers)
- Pickup (js/trips.js PICKUP_DIM): roof 1.64 m, cushion 0.55 m. Row-crop tractor (js/farmmodels.js): seat cy+0.38U-0.3. Excavator (js/heavymodels.js): house 0.73, cab top 1.65, HV_SEAT(0.04,1.28,-0.63). Dozer: cab y0 1.35 / y1 2.6, HV_SEAT(-0.8,1.53,0). Helicopter (HELI_DIM cushion 0.85). Rowboat seat x -0.9k, y 0.13k (k = ROWBOAT_SCALE) and grips ROWBOAT_LOCK_X. LA train: same LA_SEAT_H 0.69, now 64 seats a car (LA_BAYS) and doors at +-10.4.

## Models still to change (expected size change; other machines hold live proofs for these)
- Dump truck (js/gearmodels.js dumpTruckModel): drawn 8.02 x 3.14 x 3.25, wheelbase 4.95; Mack Granite 194 in WB = 4.93 m: no size change expected, GLB only.
- Combine: drawn 7.99 x 3.51 x 5.74 m vs John Deere S780 about 3.99 m wide, 4.0 m high: height -1.7 m, width +0.5 m. Unloading auger / grain-truck coupling (farm behaviour) moves with it: coordinate with the farm machine.
- Grain truck: drawn 9 x 2.44 x 3.5: reference not chosen yet.
- 4WD tractor: tyres match JD 9R 490; length 6.65 vs 7.95 m with weights: +1.3 m (hitch/drawbar and parking length move).
- Balloon: done. LA car 4.85 x 1.81 x 1.52, LA bus 12.25 x 2.64 x 3.56 (body 3.19 + AC): plausible, no change planned; no LA taxi model found by me (not searched exhaustively).

## Commands
- Build a model: `blender -b --python tools/blender/vehicles/<name>.py` (writes the GLB + a Workbench check render; look at it).
- Model tests: `node --test tests/vehicle-glb.test.js` (GLB valid, real size, named parts, LICENSES row). Add each new GLB to VGLB_MODELS (js/vehicleglb.js), the wrap list at its end, assets/LICENSES.md and the test's MODELS.
- While working: merge origin/main, `npm run test:affected`; full gates once at merge.
- Live checks: see GEMINI.md 4.3 "Live-test pitfalls" (small viewport, stub decideNextAction + wait keloIsFree, render-to-canvas screenshots).
