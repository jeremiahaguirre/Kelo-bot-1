Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles3 (2026-12-21, Driving #13 -> #14)
Branch fix/std-vehicles3; origin/main 25aca26 already merged (no new main). Head: see git log. Commit as jeremiahaguirre, no AI lines, never main/tags. Coordinator: "@parent".
## Done (Driving #13)
- 5f6c74a + 427123c lowloader.js llLoadPlace(v, ll, dest): a place whose rig would set off away from the destination pays LL_TURN_COST 240 u x (1-cos)/2; per place the heading most toward the destination that fits. Live: excavator at (66.2,-161) rotY 2.36, rig faces SW toward the quarry. tests/lowloader-transport (fails on old file).
- dd794b4 screen plant: folded, box let down to QP_SCREEN_DECK_ROAD 0.03 rad (work 0.3), exciter shaft moved into the box (it stood 3.83 m): 3.44 m high folded (spec 3.47). Blender + GLB rebuilt; tests/quarry-screen-fold 4/4 (fails on old).
- 427123c telescopic well (drawn): two 5.0 m stages deck_ext1/deck_ext2 behind LL_EXT_SPLIT -7.6 (Faymonville MegaMAX: 6.85 -> 17.45 m on 5.5 + 5.1; ours 9.0 -> 19.0, est.). ll.llExt (m, saved; old saves closed). llExtNeed (0.15 m spare each end: crusher 6.5, screen 10.0, >10 refused 'lowloader-too-long'); llTelescope: pins, cab, tractor driven forward (out) / back (in), rear stays; called after backing to the spot and after unloading. Extended: LL_ARTIC.sized(v) longer, turnR scaled; tracks at LL_AXLE - ext/2 (forced-steer, est.). js/driving.js uses A.sized(v); drvDims cleared after a telescope move.
- bc7f238 Blender tools/blender/vehicles/lowloader.py -> lowloader.glb (trailer only, no body: tractor stays drawn; trailer, deck_ext1, deck_ext2, ramps). tests/vehicle-glb: 9.0/14.0/19.0 m, no gap, 2.6 m wide, deck 0.86 m. Live (probe telescope): 35 GLB meshes on deck_ext2; ramp hinge 11.59/16.59/21.59 m from the tractor at ext 0/5/10; 0 errors.
- bc7f238 js/vehicles.js: a rig's straight run-in from its via to the stop is driven as route points (last within 1.5 u), no posed replan (run 2 stalled there, off grid).
- Gates on bc7f238: npm test 1750/1758 pass, 0 fail, 8 skipped; syntax all; no duplicate names; build:site, build:web ok; smoke 104 models, 0 page errors, 0 4xx; old save (main 25aca26) balance 1234, vehicles 1, 0 errors.
## Next
1. Live haul still not through (3 runs, 0 page errors, each 150-170 s): run 2 reached the via and stalled on the run-in (fixed since, unproven live); run 3 the EMPTY rig's articRoute from the park (40,-86) to via (39.1,-189.7) clipped the workshop block (artic-clip (62,-112..-115), artic-no-room) and stopped at (66.4,-133.4). Look at articRoute's clearance vs the workshop (js/lowloader.js articRoute ~line 225, planWidth) and why runs pick different routes. Rerun: node .claude/handoffs/fix-std-vehicles3-haul-d.cjs (prints notes, drv tail 40).
2. Kelo outside riding measured 12.29 / 18.69 u/s max in runs 1/3 (was 8.32): find the frame (keloStateTop in haul-d output) before calling it a snap.
3. Then the rest of the haul (off-grid leg to the quarry, unload, retract) as before.
4. Quarry setup (js/quarry.js:513 'setup'): not started. Plan: VEHICLE_TYPES kinds crusher/screenplant (DRV_TRACKED), models via ITEM_MODEL_RULES (quarryCrusherModel / quarryScreenModel), park outside town, driveVehicle to S.crusher / S.screens (low-loader + telescope via llExtNeed), quarryScreenFold(1) before loading and 0 after; quarryBuild3D (quarry.js:208-240) draws them from their vehicles, static only for old saves at stage >= 4 with no plant vehicle; colliders from model bounds (quarry.js:215/236 typed boxes today).
## Open findings
- lowloader.glb applied while the rig is extended at load time would mismatch the pivots and be refused (drawn stays): unverified.
- The live probe saw userData.glbModel null on the wrap although GLB meshes hang on deck_ext2: not looked into.
- Telescope ext/turn values marked est. (no spec for our rig's stages or steering).
## Commands
- Probes (serve _site): haul-d, runin (VIA=, FWD=: ground/obstacles along a line), telescope, oldsave (ROOT1=<main build _site>).
- Blender: blender -b --python tools/blender/vehicles/{lowloader,screenplant}.py (apt python3-numpy; Blender may abort after the export: the GLB is written).
- npm ci; npm run test:affected; full: npm test, build:site, build:web, npm run smoke.
