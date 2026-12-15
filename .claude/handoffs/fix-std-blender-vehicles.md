Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15. Real sizes + cab interiors
Branch head: this note's commit (`git log -1`); main last merged in at 0aa88c9. Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator rules: real size from a named machine's published spec; any model >5% off gets fixed and said so; new models need no size question.

## Done this round (each: vehicle-glb tests, test:affected 22 files pass, build:site OK, live 0 page errors)
- 8cef8ac tandem roller = real Cat CB2.7: 2.59 x 1.31 m, drums 0.72 m on a 1.80 m wheelbase (Warren Cat 70.9 in); was 3.4 x 1.42 m. Drawn rwRollerModel(true) and DRV_WIDTH_M (2.0 -> 1.31) follow; measuring test. Old save (made on 1332dc4) with it parked loads: GLB applies, gap 0.001 m. Height kept 2.80/2.90 m (real ROPS 2.595 m) so adult Kelo fits.
- ef7c0b6 row-crop tractor (JD 6R 155): 8 ctl_* + steeringWheel node, 17 anchors. Fixed 5.81 -> 4.92 m long (deere.com 4946 mm), hitch -2.65 -> -2.30 m (drawn too), hollow cab with wheel housings, floor 1.50 m. Drawn wheel rotation (-pi/2, -0.6, 0) at (-0.95, cy+0.88) m. CABS option wheelNode. Old save with it parked loads.
- 4ab102f ultralight cockpit (Kitfox): ctl_stick, ctl_pedal_L/R, ctl_throttle (new 10th 'controls' piece in js/buildmodels.js; ultralight_parts.json re-dumped), 8 anchors. vglbApplyStaged hangs ctl_* in its piece's holder, records anchors. Live: half-built plane hides the stick, 221 other pieces show, 0 vglb warnings.
- 9f58c14 snowmobile (Ski-Doo MXZ): ctl_handlebar (thumb throttle, brake lever on it), 9 anchors; seat moved forward 0.175 m (drawn x -0.6 -> -0.32 u) so the grips are in reach. Old save loads.

## Next (in order; coordinator messages 2026-12-15)
1. Ultralight resize to Kitfox Series 7: 5.99 m long, 1.73 m high (tailwheel), 9.75 m span; lower the cabin; now 6.63 x 2.03 m. Keep the SAME pieces in the SAME stage order (js/buildmodels.js ultralightModel, UL_ST, UL_AIRFOIL, tail/wing coordinates), so a half-built plane in an old save loads with its progress. Re-dump ultralight_parts.json (README in tools/blender/vehicles), rebuild, keep cockpit anchors (CABS row 'ultralight.glb'; adult Kelo seated ~1.03 m over the cushion must clear the cabin top). Tests: measuring test + old-save half-built load test. Its own commit.
2. Bike, balloon basket (cab-style controls/anchors as above).
3. Grab-handle reach check (Kelo machine: dump-truck handle 18 cm beyond adult reach from the steps): for every model, each grab handle reachable from the step below it; move handles that aren't. Don't move pedals or seats (Kelo side adds a seat slide); cabs.js duplicate wheel/pedal hiding is the Kelo machine's.
4. New models from named real specs: paver, mixer, dozer, grader, rowboat, LA car/bus.
5. vkit.share_meshes(): dump truck, pickup, forklift.

## Open findings
- All cab layouts are estimates from pictures. Tractor tyre lugs sit 2 cm under y 0 (pre-existing).
- cabs.js replaces a model's wheel when it is > 0.35 from seat+(0.55,0.72) (units unclear); not checked for the tractor's new wheel spot.
- Not run: full npm test, build:web (merge gates).

## Commands
- `apt-get install -y python3-numpy libegl1`; `blender -b --python tools/blender/vehicles/<name>.py`; `node --test tests/vehicle-glb.test.js`; `npm run test:affected`; `npm run build:site`.
- Old-save + live apply script pattern: build old site in a worktree (`git worktree add <scratch>/old <commit>`, symlink node_modules, build:site), registerVehicle(name) + savePersistentBrainStateNow() there, copy localStorage into the new build, then `vglbApply(<builder>.vglbOriginal(...), file, await vglbLoadFile(file))` and measure only meshes with userData.vglb (GLBs load only near the camera: VGLB_NEAR).
