Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-blender-vehicles (PR #145, draft), 2026-12-15, round 8 (canoe + kayak done). Next: see below.
Branch head: this note's commit (code head 589e15e). Commit as jeremiahaguirre, no AI lines; no merge/tag/release.
Coordinator: session_014qc4kKzQXFKHik55Z8pNjP (report there, <=10 lines).

## Done this round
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
