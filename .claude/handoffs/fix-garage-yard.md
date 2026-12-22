Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branches: fix/workshop-work (done, see its status line in GEMINI.md 5), then fix/garage-yard (made from it, NO garage code yet), then fix/woodshop-north. Workshop work #11 -> #12.

Done (#11, fix/workshop-work)
- ab03bed BUG-85/86: js/kelo-ik.js keloReachSides (points to the arm on their side), keloIkWeight, keloIkFollow; js/animations.js armSwL/R ease. tests/kelo-reach-sides.
- ba18261 BUG-87 forklift sheet push held while walking; bay build end-or-front grip chosen by the way he faces. Live numbers in GEMINI.md 5.
- 61d9d59 merge of main c980099; 7407eb7 new reach easing only for plain reaches (it lifted the rake 17 cm with js/longtools.js). npm test 2161/2169, 0 fail.

Next: fix/garage-yard
0. Merge origin/fix/workshop-work into it first (it was cut at 03aa798).
1. Car lift DECIDED (coordinator, 2026-12-22): WS_LIFT stays as the freight elevator to floors 2 and 3, and is called a freight elevator wherever he or a menu or sign names it. Out: only the garage and the vehicle rides (wsDriveIn, wsDriveOut, wsVehicleTour, and wsFitsOne's carElevator/garageLift; its driveThrough field stays, the drive-through uses it). Old saves with a vehicle parked in there: it comes out on the yard, never vanishes (needs a test). Users that stay: wsChangeFloor (his ride when the stair is further), js/shopvisit.js (WASD visit), the drive-through lane (WS_LIFT.x), forklift and north plans (its gate as obstacle: forklift.js ~1257, 1415, 1659, 2042; workshopnorth.js ~2530), tests indoor-route, workshop-access, door4, workshop-door-pillars. Garage users: wsDriveIn, wsDriveOut, wsVehicleTour, wsFitsOne.carElevator/garageLift (js/workshopbuilding.js), garageHallWanted (js/workshopnorth.js).
2. The floor-2 garage machines are NOT real size: twoPostLiftModel's columns are 3.4 u = 2.1 m (js/machinemodels.js ~1741); fourPostLiftModel's 2.8 u = 1.75 m. Take each machine's size from its maker's sheet and rebuild it with kelo-blender-model: lift2, lift4, tirechanger, balancer, brakelathe, hoist, press, partswasher, compressor, airtools (and check the hall's column lifts). Keep the moving parts named as in each mmFinish(...) userData: the jobs move them.
3. The hall (GARAGE_HALL, js/workshopnorth.js:18) is 32 x 26 u = 20 x 16.25 m, 9.6 u high at the wall (6 m), doors 5.8 x 6.2 u. Bays g1 drive-through (keep clear), g2 pit, g3 column lift, g4 wash, each 7.4 u wide. Buildings and obstacles in buildGarageHall3D. Back wall is already taken by a bench, cabinets and shelves; west wall has a drawn compressor (replace it with the real one).
4. Jobs: js/garage.js plan() runs stops on floor 2 with ctx.model (workshopModel(key), wsGroup, WS_F2 in liftTo). In the hall js/workshopnorth.js garageHallVisit has only text steps (wnStep) and no machines. Needed: the js/garage.js stops run in the hall for every vehicle, with hall coordinates in place of wsGroup and floor 2; then garageHallWanted returns true for all.
5. Keep: job key 'garage' and the machine keys (skills, learned, wear and queued jobs in old saves), shopmaker's migtig job (floor 2 stop, js/shopmaker.js:381-394), maintenance.js wrappers of garageHallPlan and garageHallVisit. migtig and plasma are not garage items: they go to welding (floor 1 wing).
6. Texts that name floor 2: js/shopvisit.js:33, js/machines.js:1658, garage.js diary and the AI context. Then the floor-2 space is free for electronics.

Then fix/woodshop-north: spots from fix/north-ceiling (.claude/handoffs/fix-north-ceiling.md there): AltMill on north floor 3 at north-local (-2.26, -9.385), P/D W1 (0.9, -9.385); the rest of floor 3 is free. Routers on 4: R1 laguna, R2 shopsaber, R3 avid60120, R4 avid4896. The whole woodshop from Workshop floor 3 goes there at real size; running wood jobs carry over.

Open findings
- Bay builds of the doghouse, kayak rack and treehouse not run live. forkliftSheetToBed not run live at a real router by us. BUG-86 not re-measured on the glass job.
- tests/forklift-sheet-bed.test.js alone takes about 6 minutes, longer than the rest of the suite.

Commands
- Quick picnic (about 4 min, 2 with PARTS=2): `npm run build:site && QUICK=1 PARTS=2 FAR_CM=20 node scripts/live-bench-build.cjs picnic`; full: without QUICK and PARTS, MAX_S=2000.
- `node scripts/live-sheet-push.cjs` (1 min); old save: `node scripts/live-old-save.cjs <main _site> _site`.
