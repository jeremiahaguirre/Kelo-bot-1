Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15, round 9 (boat/dozer marks, rowboat thwart). Next: see below.
Branch head: this note's commit (code head 2cef1e8). Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator: session_014qc4kKzQXFKHik55Z8pNjP (report there, <=10 lines).

## Done round 9 (cabs machine #9; Kelo machine's findings, fix/std-blender-kelo 0f4db31)
- 7f5cc68 canoe/kayak: mark_foot_L/R, mark_grip_L/R on the driver's sides (left -z as every cab; were mirrored). Canoe
  paddle blade is on his LEFT: mark_grip_R (top hand) on the T-grip, mark_grip_L 0.5 m down the shaft; in reach now.
- 8d1ef47 dozer: mark_grip_L on ctl_steer knob, mark_grip_R on ctl_blade knob (kelo-cab.js holds grip_L/R).
- 2cef1e8 rowboat: thwart tops 0.142 m over the floorboards (were 0.02), span the hull; ROWBOAT_THWART_TOP (gearmodels.js)
  drives drawn thwarts, userData.seat and ROWBOAT_STOW.y; rowboat.py renders only with RENDER_DIR (had a stale path).
- Tests (vehicle-glb): sides + each grip within 0.6845 m of its own shoulder (shoulders 0.485 m over H-point, 0.01-0.18
  ahead, 0.21 out: measured with the kelo-cab pose code); dozer grips on the knobs; rowboat thwart/oarlock heights.
  Each fails without its fix (old canoe 0.790 m; old thwart 0.020 m). vehicle-glb + apply + rowboat-oars 144/144.
- Kelo-branch probe (worktree of 81c482c, its kelo-cab test with CABS canoe,kayak,dozer + new GLBs): hands past reach 0,
  sides OK; its 'grips hang on the wheel or levers' check fails for all three (sweeps only a wheel: Kelo side).
- Old save: made on main d140de0 build (rowboat, canoe, kayak, dozer registered), loaded on this build: 0 page errors,
  0 local 4xx, same spots, rowboat/canoe/kayak/dozer.glb applied. Not run: full npm test, build:web.
- Note (not changed): rowboat oarL/mark_grip_L/mark_foot_L are at +z (Kelo-code 'left'), unlike the cab convention.

## Done round 8
- dbfeb91 canoe = Old Town Discovery 158 (js/gearmodels.js CANOE_DIM: 4.775 x 0.90 m, depth 0.34, bow 0.55), kayak =
  Wilderness Systems Pungo 120 (KAYAK_DIM: 3.71 x 0.74 m, deck 0.33, cockpit 1.47 x 0.56). canoeBoatModel/kayakBoatModel
  (items3d.js rule: /kayak/, /canoe/, other boats rowboat). Paddle = named part with restPos/restQuat/stowPos/stowQuat,
  posed by rowboatOarPose (in hands riding, laid in the boat parked). canoe.glb/kayak.glb from tools/blender/vehicles/
  canoe.py, kayak.py, boatkit.py (dims read from gearmodels.js). Canoe paddle node has a rest rotation so its mesh is
  axis-aligned (a diagonal mesh made the parked canoe measure 1.44 m wide).
- 589e15e floor at floorY 0.07 m (lake showed inside the hull live), draft now 5 cm (keel -0.02), kayak seat on it,
  parked canoe paddle on the floor (was under it).
- Tests: tests/vehicle-glb.test.js (MODELS + BOATS measuring test), tests/vehicle-glb-apply.test.js (paddle hangs,
  parked bounds, paddle over floor, which item gets which boat). 139/139 those two files; 9 fail without the code,
  1 more without the stow fix. test:affected 49 files passed; build:site OK.
- Live (built site, save made on main 37a38b1 worktree): canoe and kayak load in the same dock slots (2.2/5.4, 11.6),
  canoe.glb/kayak.glb apply, 0 vehicleglb warnings, 0 page errors.
- Leftover measured: dozer/grader/mixer parked with GLBs: no overlap; nearest gaps dozer-grader 1.06 u, grader-excavator 1.75 u.

## Sources / estimates
- Discovery 158: Old Town (Johnson Outdoors) listing, MEC, Paddling Magazine buyer's guide. Pungo 120: Wilderness Systems,
  Paddling Magazine, REI. Est.: seats/yoke positions, rocker, sheer/end heights, cockpit position, paddles, draft, floor.

## Next / open
1. Tell the Kelo machine (via coordinator): dozer seat cushion 1.53 -> 1.88 m, grader 2.0 unchanged, mixer seat = dump
   truck's; kayak: Kelo sits on the floor with legs out (current sit pose bends knees down; his feet go below the floor).
2. Driving machine: canoe beam 0.90 m, kayak 0.74 m; no paddle stroke animation yet (js/vehicles.js only swings oars;
   GLB has mark_grip_L/R on the paddle for IK).
3. Not checked: canoe colour in daylight (looked pale grey-green at night), Kelo riding either boat live, full npm test,
   build:web. Older items unchanged (drawn drum bbox 3.99 vs GLB 3.88 m; balloon 63 u from bay; vehicleRideFrame >0.5 s).

## Commands
- `apt-get install -y python3-numpy libegl1`; `RENDER_DIR=<dir> blender -b --python tools/blender/vehicles/<name>.py`.
- `node --test tests/vehicle-glb.test.js tests/vehicle-glb-apply.test.js`; `npm run test:affected`; `npm run build:site`.
- Old save: `git worktree add <dir> origin/main`, symlink node_modules, build:site there; Playwright: push names to
  state.toolInventory, registerVehicle(name), savePersistentBrainStateNow(), copy localStorage to the branch build.
