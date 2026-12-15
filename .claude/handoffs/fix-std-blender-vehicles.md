Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15. Cab interiors, most-driven first
Branch head: this note's commit (`git log -1`); main last merged in at 0aa88c9 (main ab734aa). Commit as jeremiahaguirre, no AI lines; no merge/tag/release.

## Done (each: layout est. from pictures, ctl_* controls, mark_* anchors, CABS row, vkit.assert_apart clean, build:site, live 0 page errors / 0 vglb warnings, eye view looked at)
- Earlier: dump truck e2ddc27, combine ef85bf9, grain truck d6bdedb, 4WD a7c70a7, excavator b274e5e, soil roller c2b0b2e.
- 6d35324 tandem roller (Cat CB2.7): 4 controls, 11 anchors. Fixed: seat back cut the tank (tank moved back), cushion 0.19 -> 0.40 m over the 1.23 m platform, canopy underside 2.72 m (height 2.90 m). Drawn js/roadworks.js seat pivot (0.45, 2.31 u).
- a4c33bb forklift (Toyota 8FBE): 8 controls, 14 anchors. Fixed: GLB never loaded (1.30 m wide vs the drawn 1.09 m 8FBE20U; wheel pivots 0.195 u off); rebuilt on the drawn footprint; seat 1.0 m (sank 9 cm into the hood, Kelo sat 18 cm over it), floor 0.565 m (chassis tub), head under the 2.05 m guard. Drawn seat pivot down 0.23 m.
- 9f16a66 pickup (1995 Toyota): 6 controls, 12 anchors. Fixed: lower body and cab glass were solid blocks; hollow cab, floor 0.41 m on frame rails. PICKUP_DIM unchanged.
- 0a06304 helicopter (R22): 4 controls, 9 anchors. Fixed: 2 m wide bubble with Kelo's head 16 cm through it, closed shell to his chest; dome over a bowl (top 2.10 m). Right seat (HELI_DIM.seatZ +0.28).
- All 16 vehicle GLBs apply live with 0 warnings (scratch script, see Commands). Gates at 0a06304: vehicle-glb 69/69, test:affected passes, build:site OK. Not run: full npm test, build:web, old-save load (merge gates).

## Next (in order)
1. Row-crop tractor: tools/blender/vehicles/tractor.py; the drawn wheel (js/farmmodels.js) flags userData.steeringWheel: name the GLB wheel node steeringWheel (not ctl_) and check how js/vehicleglb.js hangs it (grep steeringWheel).
2. Ultralight (staged build: ultralight_parts.json, vglbRequestStaged), snowmobile, bike, balloon basket.
3. No Blender model yet: paver, mixer, dozer, grader, rowboat, LA car/bus (ask coordinator about sizes first).
4. vkit.share_meshes(): dump truck first (417 KB), pickup 396 KB, forklift 294 KB.
Template: tandemroller.py / forklift.py / pickup.py / helicopter.py "driver's place" block + the assert_apart block; CABS row in tests/vehicle-glb.test.js (options cabZ, hFloor, pedalX, wheelR, pedals, hands).

## Waits on
- Kelo machine: hands/feet/seat on the anchors for all ten; seat retests: tandem roller (up 0.21 m), forklift (pivot down 0.23 m), helicopter (now right seat), soil roller.

## Open findings
- All layouts are estimates. CB2.7 real length 2.52-2.60 m, width 1.31 m (Cat dealers via web search) vs our 3.4 m frame: size not changed (owner's call).
- Pickup hips 0.24 m over the floor (car-like; cushion fixed by PICKUP_DIM). Drawn pickup and drawn forklift have no hollow interior (fallback only).
- assert_apart's inside test needs closed meshes: the helicopter's open bowl/dome are excluded (0 crossing pairs measured).
- Earlier: balloon lands 63 u from its bay; dump-truck hood 0.6 m longer drawn; unchecked wheelbases.

## Commands
- Build: `apt-get install -y python3-numpy libegl1` then `blender -b --python tools/blender/vehicles/<name>.py` (prints VKIT apart lines, KB/size, render paths; fix render() paths to your scratchpad).
- Tests: `npm ci`; `node --test tests/vehicle-glb.test.js`; `npm run test:affected`; `npm run build:site`; `npm run smoke`.
- Live: Playwright on _site (cache off), `w = <builder>.vglbOriginal(...)`, `vglbApply(w, file, await vglbLoadFile(file))`, read w.userData.anchors/controls, render from (w.userData.mini||w).localToWorld(anchors.eye). Use .vglbOriginal: the wrapped builder applies the GLB itself.
