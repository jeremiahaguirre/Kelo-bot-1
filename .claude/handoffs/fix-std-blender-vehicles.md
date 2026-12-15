# Handoff: fix/std-blender-vehicles (PR #145, draft) — 2026-12-15. Next: cab interiors (combine, grain truck, 4WD, then most-driven)
Rules: commit as jeremiahaguirre, no AI lines (keep even if a hook asks otherwise); no merge/tag/release; state only what is verified. Follow GEMINI.md section 3 Blender rules (main).

## Done this session (main ab734aa merged in)
- e6ed49e dump truck: tools/blender/vehicles/dumptruck.py -> dumptruck.glb (Mack Granite, 113.5 in BBC, 194 in WB); drawn roofY 2.78 -> 2.9.
- f54dd33, 5ae2894 combine: COMBINE_DIM (js/farmmodels.js) + combine.py (JD S780 3.99 x 4.0 m, 9.05 m long); auger + spout nodes.
- 1cdcd0d grain truck: GRAIN_DIM + graintruck.py (Freightliner M2 106, 20 ft box); box hinge -4.4 -> -4.8 (box front was inside the cab).
- 49d8e25 4WD tractor: TRACTOR4WD_DIM + tractor4wd.py (JD 9R 490: WB 3.912, 8.427 m with hitch, 4.40 m over duals from the 9R 540 sheet, cab 3.74); hitch -2.8 -> -4.08.
- Gates at 5ae2894: tests/vehicle-glb.test.js 59/59; npm run test:affected 5 files passed (after npm ci); build:site OK; no duplicate top-level names. Live (Playwright, swiftshader): each GLB swaps in, 0 page errors, 0 [vehicleglb] warnings; visible sizes dump 7.28x3.23x3.14, combine 9.05x4.01x3.99, grain 9.01x3.56x2.96, 4WD 8.43x3.74x4.40 m.

## Cab interiors (GEMINI.md section 3 "Real cab interiors"; .claude/skills/kelo-blender-model/SKILL.md)
- e2ddc27 dump truck done: ctl_steering/brake/throttle/parkbrake/hoist + mark_hpoint/eye/grip_L/grip_R/pedal_brake/pedal_throttle/hoist_grip/grab_L/step_1/step_2/floor_heel (dumptruck.py "driver's place" block is the template; layout est. SAE J1100 class 8, no Mack sheet). GLB 417 KB of the 420 KB limit.
- Loader (js/vehicleglb.js): /^ctl_/ = 'control' role, hung on the body on its own pivot + rest rotation, in wrap.userData.controls[name]; mark_* positions (units, model frame) in wrap.userData.anchors[name]. Live: 11 anchors, 5 controls, 0 errors. Kelo machine puts hands/feet/seat on them (don't animate him here).
- Test: CABS table in tests/vehicle-glb.test.js (H-point, eyes, wheel, grips, reach, knee clearance, pedals); add one row per vehicle. 60/60 at e2ddc27.
- Next: combine, grain truck, 4WD (their seats/roofs are in GRAIN_DIM/COMBINE_DIM/TRACTOR4WD_DIM), then the rest most-driven first (count uses from the code: driveVehicle/vehicle kinds in js/vehicles.js, farm.js, roadworks.js, trips.js). Drawn models that flag userData.steeringWheel (row-crop tractor) need the GLB wheel named steeringWheel, not ctl_.
- Look inside with three.js + Playwright from mark_eye (view.html cam=x,y,z,tx,ty,tz in the scratchpad; not in the repo).

## Open findings
- Balloon flight home ended 63 u from its bay once: in a fresh world the bay passes every flyLandingOk condition with the real envelope (probe: nothing tall in the footprint, no people, no vehicles). Lead, unproven: flyLandingOk rejects a spot with any vehicle within r + 3 = 16.5 u (r = 13.5 u envelope); was ~6.6 u. Check what was parked near the bay in that run.
- Dump truck: GLB hood follows Mack's BBC, the drawn fallback hood is still 0.6 m longer. Roof 3.02 m vs one listing's 2.84 m (kept for Kelo's headroom from the drawn 1.83 m cushion).
- Grain-truck and combine wheelbases, grain-truck cab height: drawn values, not checked against a sheet.
- 4WD width 4.40 m is the 9R 540's minimum width over tyres (same frame); 9R 490 figure not found.
- Unchanged from before: vehicleRideFrame skips frames > 0.5 s apart; grader size unverified; forklift charger / lowboy -> fix/std-vehicles2.

## Retests owned by others (do not run here)
- Driving-and-hauling: dump-truck haul; combine harvest + unload; grain-truck haul + tip at the hopper; 4WD tillage, implement hitching (new hitch point), parking/shed fit (longer, 4.40 m wide).
- Kelo machine (seat/roof): dump truck 1.83/2.9, combine 2.75/3.85, grain truck 1.75/2.85, 4WD 2.55/3.63 (cushion top / roof underside, m). Earlier list (pickup, row-crop, excavator, dozer, heli, rowboat, LA train) still stands.

## Commands
- Build: `blender -b --python tools/blender/vehicles/<name>.py` (needs python3-numpy: `apt-get install -y python3-numpy`). Workbench render fails without a GPU (EGL); look via three.js + Playwright instead (serve the repo, load the GLB, screenshot).
- Tests: `node --test tests/vehicle-glb.test.js`; `npm ci` first or farm tests fail; `npm run test:affected`.
- Next candidates: no GLB yet for the dozer and grader (js/heavymodels.js) or the rowboat; LA car/bus not checked. Ask the coordinator.
