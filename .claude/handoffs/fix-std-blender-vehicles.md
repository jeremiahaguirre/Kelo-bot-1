Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15, round 7 (mixer, dozer, grader done). Next: canoe + kayak.
Branch head: this note's commit (code head 682cd29); origin/main merged in at the start of round 7. Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator: session_014qc4kKzQXFKHik55Z8pNjP (report there, <=10 lines).

## Done this round (each: vehicle-glb tests, tests/heavy-real-size.test.js, test:affected 42 files, build:site)
- dde14ae dozer = Cat D6 (js/heavymodels.js D6_DIM; the game uses hvDozerModel as rwDozerModel). Drawn model built as before then scaled by k 1.15 (hvScaleModel), gauge 2.08 / shoes 0.61 / SU blade 3.312 set to spec, drawbar instead of ripper. Measured: 5.439 x 3.312 m, cab top 3.174 m (Cat 3.19), gauge 2.08. Seat cushion 1.88 m (was 1.53). userData.bladeEdge; js/earthworks.js cuts/spills along it (EARTH_BLADE_EDGE fallback). dozer.glb: blade, wheel_SL/SR, door, ctl_steer/blade joysticks, ctl_decel/brake.
- 0b08e52 grader = Cat 140 lever steer (CAT140_DIM): front axle 3.523 (6.123 to mid tandem), tandem 1.523, 2.511 over front tyres, 14.0-24 tyres r 0.66, cab top 3.31, 10.115 m push plate to ripper (ripper + plate est.), 12 ft moldboard. Front frame shortened by fsc. grader.glb: front, wheel_FL/FR (on front), wheel_R1/R2, blade (on front, ry 0.45), door, wheel + 8 levers + inch/brake/throttle.
- ca65f7a mixer = Mack Granite GU813 + McNeilus 10 yd (js/plantmodels.js MIXER_DIM): the dump truck's Mack cab (BBC 113.5 in), WB 236 in = 5.994 m, duals, 9.48 m drawn / 9.56 GLB. Drum open end now UP (tilt -0.19; it was lower before), drum clear of the cab, water tank on the right side, drawn steering wheel removed (GLB ctl_steering, like the dump truck), drawn door added. mixer.glb: wheel_FL/FR, wheel_R1L/R1R/R2L/R2R, drum, chute, door, ctl_drum lever.
- 682cd29 grader GLB failed live (grading.js lifts the board 0.2 u before the file loads): board userData.restPos/restQuat, vglbPlan uses restQuat. Test fails without it.
- Live (built site, save made on main 2-machine worktree): dozer/grader/mixer GLBs apply, anchors 11/21/11, 0 vehicleglb warnings, 0 page errors; parked machines 0.000 u moved, same rotY.

## Sources (cited in the .py headers, LICENSES, test comments)
- Cat D6/D6 XE tech spec AEXQ2470 (via search text of Cat dealer copies): gauge, over tracks, track on ground 2.96, height, SU length/blade. Blade height, cab, seat: est.
- Cat 140/140 AWD tech spec (search text quoting Cat/dealer pages): all numbers above. Push plate, ripper, cab interior: est.
- Mack Granite spec sheet (113.5 in BBC); GU813 mixer WB 236 in from a dealer listing (not Mack). McNeilus drum size, tandem spread 52 in, hopper 3.9 m, overall 9.5 m: ESTIMATES (no McNeilus sheet; cat.com, scene7, cloudfront, mdt.mt.gov are proxy-denied).

## Next (in order)
1. Canoe + kayak: every boat kind draws the V1260 rowboat (js/items3d.js; rowboatModel in js/gearmodels.js). Give canoe and kayak their own models (e.g. Old Town Discovery 158 canoe; a named recreational kayak), copy tools/blender/vehicles/rowboat.py, paddle + seat marks, VGLB_MODELS + wrap, LICENSES, tests/vehicle-glb.test.js MODELS/CABS. fix/std-vehicles2 527e9971 is NOT in main (checked 682cd29): do not set DRV_WIDTH_M; report the beams to the driving machine instead.
2. Tell the Kelo machine: dozer seat cushion 1.53 -> 1.88 m (HV_SEAT(-0.92, 1.88, 0)), grader seat unchanged (2.0), mixer seat (0.98, 1.83, -0.5) now the dump truck's.

## Open findings
- Not looked at in game: screenshots of the three in the world; dozer/grader work passes (earthworks/grading) not run live with the new sizes; parking slots for bigger dozer (5.44 m) / grader (10.1 m) not measured against neighbours.
- Drawn drum bbox (rotated lathe) reads 3.99 m high vs GLB 3.88 m.
- Not run: full npm test, build:web. Older open items unchanged (balloon 63 u from bay; vehicleRideFrame skips >0.5 s frames).

## Commands
- `apt-get install -y python3-numpy libegl1`; `RENDER_DIR=<dir> blender -b --python tools/blender/vehicles/<name>.py` (Workbench renders work here now).
- `node --test tests/vehicle-glb.test.js tests/vehicle-glb-apply.test.js tests/heavy-real-size.test.js`; `npm run test:affected`; `npm run build:site`.
- Live/old save: worktree origin/main, build:site there; Playwright: registerVehicle('Bulldozer'|'Motor grader'|'Concrete mixer truck') after pushing to state.toolInventory, savePersistentBrainStateNow(), copy localStorage to the branch build; glbModel sits on a descendant of vehicleMeshes[id] (traverse).
