Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15, round 6 (rowboat done, LA cab not needed; mixer/dozer/grader blocked on specs). Next machine: start at item 1 once the coordinator sends specs or allowed hosts. Kelo machine retest: rowboat grips (same place) and oarlocks moved out to z +-0.72 m.
Branch head: this note's commit; main 97f718d merged in at 326d3b1 (its message wrongly says a17fd94). Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator: session_014qc4kKzQXFKHik55Z8pNjP (report there, <=10 lines).

## Done this round (each: vehicle-glb tests, test:affected, build:site, live check 0 page errors)
- 12cf366 row-crop tractor live fix: js/cabs.js retired the drawn steeringWheel before tractor.glb arrived -> "[vehicleglb] steeringWheel: no drawn part to hang on". vglbRequest now remembers the drawn wheels (userData.vglbSteeringWheels); the GLB wheel hangs on (and hides with) the retired one. Live cab-first: 17 anchors, 0 warnings.
- 12cf366 helicopter anchors: under ?keloadult=1 it parks 240-270 u from camera and Kelo, past VGLB_NEAR 160: file never loaded, no warning. vglbDistance is now 0 for Kelo's own vehicles (vehicleMeshes) and measures to Kelo too. Live: 9 anchors at 272 u.
- tests/vehicle-glb-apply.test.js (11): 8 cab GLBs applied on their drawn models via GLTFLoader in node (fails on 0 anchors / no hpoint), cab-first tractor (fails without the fix), load rule, body_seat checks.
- 7af6b02 driver's seat alone in body_seat (dump, grain, heli, paver, combine, 4WD); others + console elbow pads -> body_seat_passenger. Test fails on the old heli (0.98 m). Pickup bench kept one piece.
- Kelo branch check: worktree of origin/fix/std-blender-kelo with these GLBs copied in: tests/kelo-cab.test.js 13/13, same slides (dump 7.8, row-crop 13.4, combine/4WD 1.5 cm).
- Old saves (main 97f718d -> branch): parked bike, balloon, paver each 0.000 u moved, same rotY, wallet same, 0 page errors.
- 9a34930 snowmobile mount note: tools/blender/vehicles/README.md.
- 6243267 vkit.share_meshes in dump truck, pickup, forklift: 428->342, 405->329, 301->252 KB.
- Live: all 15 vehicle GLBs apply on the built site with anchors, 0 loader warnings.

## Next (in order)
1. Mixer: js/plantmodels.js:862 mixerTruckModel (drawn 9.6 x 3.8 m, axles x 3.0 / -1.75 / -2.95, MIXER_U). BLOCKED on a named spec: cemstone.com and constructionequipmentguide.com don't resolve here; search only gave Terex RDB4000 height 12 ft 8 in (3.9 m). Ask the coordinator/Jeremiah for a spec or allowed host, then copy paver.py (drum = part node 'drum', chute).
2. Dozer: js/roadworks.js rwDozerModel / js/heavymodels.js hvDozerModel (which the game uses?), Cat D6: same spec blocker.
3. Grader: rwGraderModel / hvGraderModel, Cat 140: same.
4. DONE 9ae0f30 + 58df827: rowboat.glb, beam 1.52 m, oars shipped when parked (see GEMINI.md round 6). Open: seat 2 cm over the floorboards (drawn, Kelo-owned); drvSize/parkBody AABB of the turned oars inflates a parked boat to 4.89 u across (real 2.59), not traced.
5. LA car/bus: checked (code read): Kelo never drives them; in LA he rides as passenger in the Kuber (js/lalife.js laKuberCar, own coupe, hired driver). No cab needed.

## Waits on
- Kelo's leg-over-saddle on the snowmobile and boarding motion: fix/std-blender-kelo.

## Open findings
- Blender check renders abort here (no GPU): renders of the 9 rebuilt GLBs not looked at (changes: material split + instancing only).
- vglbDistance now loads every owned vehicle's GLB at once: load cost not measured.
- Not run: full npm test, build:web.
- Balloon flight home ended 63 u from its bay (one run, cause not traced). vehicleRideFrame skips frames > 0.5 s apart.

## Commands
- `apt-get install -y python3-numpy libegl1` (Blender export needs numpy); `blender -b --python tools/blender/vehicles/<name>.py`.
- `node --test tests/vehicle-glb.test.js tests/vehicle-glb-apply.test.js`; `npm run test:affected`; `npm run build:site`.
- Kelo check: `git worktree add <s>/kelo origin/fix/std-blender-kelo`, symlink node_modules, copy assets/models/vehicles/*.glb, `node --test tests/kelo-cab.test.js`.
- Old save: build origin/main in a worktree, registerVehicle(name) after pushing name to state.toolInventory, savePersistentBrainStateNow(), copy localStorage into a fresh context on this build, compare state.vehicles x/z/rotY.
