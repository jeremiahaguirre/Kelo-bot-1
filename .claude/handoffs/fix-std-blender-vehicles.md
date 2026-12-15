Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15. Cab interiors, most-driven first
Branch head: see `git log -1` (this note's commit); main last merged in at 0aa88c9 (main ab734aa). Commit as jeremiahaguirre, no AI lines; no merge/tag/release.

## Done (each: real layout est. from manufacturer pictures, ctl_* controls, mark_* anchors, CABS test row, build checks, live 0 page errors / 0 vehicleglb warnings, eye view looked at)
- e2ddc27 dump truck (Mack Granite, SAE J1100 est.): 5 controls, 11 anchors. 417 KB.
- ef85bf9 combine (JD S700): 6 controls, 17 anchors. Fixed: separator + band ran 1.2 m into the cab up to 2.9 m (GLB and drawn js/farmmodels.js). 362 KB.
- d6bdedb grain truck (Freightliner M2 106): 5 controls, 12 anchors. 330 KB.
- a7c70a7 4WD (JD 9R): 10 controls, 17 anchors. Fixed: rear fenders 13 cm inside the cab. vkit.share_meshes() (instancing): 403 -> 266 KB.
- b274e5e excavator (Kubota KX080-4): 8 controls on the house, 15 anchors (14 on house/door). js/vehicleglb.js: a ctl_* inside a moving part hangs on that drawn part (live: joystick moves with the house, 0.147 mini units for 90 deg = the expected chord); userData.anchorOn[name] = { part, pos in part frame, units }. 386 KB.
- c2b0b2e soil roller (Cat CS34): 4 controls, 10 anchors, no pedals (hydrostatic). Fixed: cushion 0.2 m over the floor -> 0.42 m (top 2.19 u = 1.369 m; head 2.40 m under the 2.42 m roof) in GLB and drawn (js/roadworks.js rwCab seatUp, seat pivot); fenders flush with the floor. 242 KB.
- tools/blender/vehicles/vkit.py: assert_apart(label, a, b) (BVH overlap + ray-parity inside test, names offenders, fails the build; sanity-checked: catches the old separator and a column inside its pedestal), meshes_of(), share_meshes().
- Gates at c2b0b2e: tests/vehicle-glb.test.js 65/65; npm run test:affected 10 files passed; build:site OK. Not run: full npm test, build:web, old-save load (merge gates).

## Next (in order)
1. Tandem roller: tools/blender/vehicles/tandemroller.py:65-68. Seat back (x -0.11..-0.01, y 1.37..1.87) cuts the water tank (x -0.61..0.01, y 1.53..1.85); cushion 1.42 is 0.19 m over the 1.23 m platform. Raising the seat needs the canopy (2.49 m underside) higher; CB2.7 ROPS height unverified. Drawn: js/roadworks.js rwRollerModel(true) rwCab(..., seatUp) + seat pivot; test pivot seat at tests/vehicle-glb.test.js:236.
2. Then forklift, pickup, helicopter, row-crop tractor (its drawn wheel flags userData.steeringWheel: name the GLB wheel steeringWheel, not ctl_), ultralight, snowmobile, bike, balloon. No Blender model yet (ask coordinator): paver (8 driveVehicle calls), mixer, dozer, grader, rowboat, LA car/bus.
3. Template: copy the "driver's place" block + the assert_apart block of combine.py (pedestal wheel) or graintruck.py (dash wheel); add a CABS row (options cabZ, hFloor, pedalX, wheelR optional, pedals, hands).

## Waits on
- Kelo machine: hands/feet/seat on the anchors for all six; soil-roller seat retest (moved up 0.24 m).

## Open findings
- All layouts are estimates (no dimensioned cab sheets found); positions follow SAE J1100-style reach and the machines' pictures.
- Earlier open items (balloon landing 63 u from its bay, dump-truck hood 0.6 m longer drawn, unchecked wheelbases, 4WD 4.40 m from the 9R 540) unchanged.

## Commands
- Build: `blender -b --python tools/blender/vehicles/<name>.py` (needs `apt-get install -y python3-numpy`); prints `VKIT apart ...` per check and the KB/size line.
- Tests: `npm ci`; `node --test tests/vehicle-glb.test.js`; `npm run test:affected`; `npm run build:site`.
- Live + eye view: a Playwright script that loads _site, builds the drawn model (e.g. `farmCombineModel()`), `vglbApply(w, file, await vglbLoadFile(file))`, reads w.userData.anchors/controls, renders from mini.localToWorld(anchors.eye) (the scratchpad copy cablive.cjs is not in the repo).
