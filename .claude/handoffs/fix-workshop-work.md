Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). origin/main 25aca26 merged at 1a9f62a (workshop work #4). Head: see git log.
Jeremiah: "his hands are empty ... you should be able to see his progress", for every workshop machine (electronics, woodworking, glass blowing too).
Done before (#1-#3): wood lathe + gouge GLBs, woodTurnBowl, lathe blank off the rack, milling machines at real size (see GEMINI.md status).

IMPORTANT: the game shows the SMALL Kelo by default (js/kelo-body.js KELO_ADULT off: shoulders 1.04 m up, 0.21 m each side, arm 0.44 m). Check reach for him, not the adult.

Done (#4)
- bcd916d, 79494ba and the push-stick-timing commit: js/woodshop.js table saw: he stands left of the board's line (WOOD_RIP_SIDE -0.23 m in the saw's frame) beside the board's back end and walks on with it to the front rail (WOOD_RIP_NEAR 0.52); the push stick lies on the left wing from the start (woodMillModel adds u.push, woodPushHome) and is taken up once the back end is 0.22 m in front of the blade (WOOD_RIP_STICK; earlier its handle was ~0.3 m behind his shoulders); laid back after; he walks round the left wing and picks the board up behind the saw. woodRipHands: the far hand only where it reaches.
- wood-board.glb push stick now 15 in, shoe-style, handle back and up from the heel (grip_push -0.20, 0.17). tests/woodshop-board.test.js checks it.
- js/kelo-ik.js: forward lean from the hips (max 0.3 rad) also for a held world reach just past his arms (was ride-only).
- woodBoardHands: hands where the board is nearest each shoulder, >=0.3 m apart, regrip() after squaring, after each step and for the pick-up.
- Lathe woodGougeTake: steps in toward the gouge (up to twice) when his hands don't reach its grips.
- woodMillState: missing/bad woodshop stage -> 0, kept 0-4. Old-save test in tests/woodshop-milling.test.js; live old save OK (below).
- scripts/live-workshop-work.cjs: prints hands to machine and hands to their reach targets per machine; a one-hand tool's grip (push stick) to the nearer hand.

Verified
- tests/woodshop-milling.test.js 7/7: small Kelo hand-to-shoulder jointer 0.42, planer 0.47, table saw 0.50, mitre saw 0.50 m (adult 0.71-0.73), no hand >0.08 m behind his shoulders.
- Full npm test 1751/1759 pass, 0 fail, 8 skipped. build:site 0, build:web 0, smoke: 104 models, 0 page errors, 0 local 4xx.
- Old save: main 25aca26 build saved wallet 1234 (same origin, port 8981), this branch loaded it: balance 1234, woodshop stage 0, 0 page errors (script: scratchpad oldsave.cjs, not committed; it serves main's _site then this _site on the same port).
- Live woodshop job (CYCLE_MS=30000, MAX_MS=260000): push-stick grip gap median 5.1 cm, max 20.9 (before: 20.8/37.1); 0 page errors. Shots looked at: rack (board in his hands), table saw (stick in hand, board on saw), mitre saw.
- Live lathe (woodturning): grip gap median 3.6 cm, max 55.3 (unchanged) at "Picking up the bowl gouge": shGap 39 cm (reachable) but the eased IK target was 65 cm off (tgtGap): reach target easing lags while walking with the carried gouge. Not fixed.

Open findings
- Live hands to their reach targets (new metric): jointer/planer/mitre median 18-25 cm, table saw 25. Printed lines were at step starts (reach weight 0.97); not traced whether it is lag or real.
- Lathe 55 cm gap above (js/kelo-ik.js held copy only when weight > 0.98).
- Rack boards/blanks taken stay hidden until the Workshop is rebuilt. "Wading through snow again" status shows inside the Workshop between machines (not traced).

Survey of the rest (subagent, file:line, verify before acting). machineStep (js/machines.js:878) gives empty hands (wsWorkPose presses on the box). No GLB models outside the woodshop.
1. Furniture js/projects.js buildProject 487-534: finished model pops on the bench, scale-up 0.4/0.7/1.0 as "progress", setTimeout steps, new copy snaps into hands, picnic table carried by hand (should be forklift). js/shopmaker.js:131 sends furniture orders to the woodshop jobs.
2. Garage js/garage.js plan 143-366: wheels/rotor/engine .visible pops (187,195,217,230,271), title-only tool steps (177,239,256,316-328), plasma plate pops (386/399).
3. Electronics js/electronics.js: carry() 131 = model.add (board teleports 148-214), laser sheet pops 85/92, ESD bench title-only, gadgets text only 265-305.
4. Additive js/additive.js postStop 94-110 copy pops per station; powder-bed machines show no part.
5. CNC js/cnc.js Haas stock pops after doors close 284-286, hidden 314; router sheet/clamps pop 162/167.
6. Glass js/glassstudio.js: pipe made new at 256, held at a chest offset (258) not in hands, tools speech-only, sphere only, annealer swap 319-320.
7. Welding js/welding.js 851 (fresh item into hands), 894-896/939-942 snap hand-offs, 1068 plates pop; js/workshop.js 184/225-228 sculpture copy snaps into hands.

Next
1. Garage (coordinator's order), then 3D printing, laser/plasma/electronics, glass/furniture/gadgets, welding + Haas/CNC, Explore camera never inside geometry (js/explore.js).
Doors/pillars: fix/ws-doors'. keloHandoffBusy / keloHoldInHands (now on main) may be used.

Commands
- `npm ci`, `npm run build:site`; Blender: `pip install --target <scratch>/py312 --python-version 3.12 --only-binary=:all: numpy`, `PYTHONPATH=<that> blender -b -P tools/blender/workshop/wood_board.py`
- `node --test tests/woodshop-milling.test.js tests/woodshop-lathe.test.js tests/woodshop-board.test.js tests/kelo-held-reach.test.js`; `npm run test:affected`
- Live: `PORT=8956 CYCLE_MS=30000 MAX_MS=260000 timeout 900 node scripts/live-workshop-work.cjs woodshop <shots>` (woodturning for the lathe), one at a time; each run ~10 min wall.
