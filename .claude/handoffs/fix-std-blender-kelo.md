# Handoff: fix/std-blender-kelo (Kelo himself in Blender, adult proportions)

State (2026-12-15, second machine): pushed, draft PR #141. Both switches OFF by default. Nothing merged to main.

Done
- assets/models/kelo/kelo.glb (classic) and kelo-adult.glb, built by tools/blender/kelo/build_kelo.py [--adult]; check renders: tools/blender/kelo/render_kelo.py. CC0 in assets/LICENSES.md.
- js/kelo-model.js: ?kelomodel=1 (localStorage kelo1_blender_kelo). Puts GLB meshes on Kelo's own joints in place of drawn parts tagged by keloPartTags (js/kelo-body.js), only where the skin keeps the classic shape; materials from the skin palette. Eyes/mouth/cheeks/antenna/fingers/badges/tools/skates stay drawn. LA layer refreshed on swap.
- Adult proportions: ?keloadult=1 (localStorage kelo1_adult, read at page load). js/kelo-body.js KELO_ADULT, KELO_PROPS, keloTorsoY/K, keloProportion, KELO_NECK_Y/CHEST_Y/GAZE_Y/EYE_Y. Head 0.9 (Jeremiah's choice; ?kelohead= to try). Hip 0.92 m, knee 0.50, shoulder 1.43, elbow 1.08, reach 0.718, shoulders 0.425 apart, head top 1.855, antenna 1.95.
- Adult seated pose (js/kelo-clips.js KP.chair): thighs -1.7, knee 1.45; LA train soles +3.1 cm live. Walk cadence 1.0 adult (kelo-mocap.js).
- Camera/gaze/eye heights use the constants (explore.js, scene.js, basements.js, humanize.js, kelo-ik.js).
- Tests: tests/kelo-model.test.js (file, joints, sizes, parts, every skin, adult proportions, seat fit).
- Approval renders: docs/kelo-model/approve-*.jpg (6 columns, head 0.8/0.9/1.0).

Live checks done (adult, head 0.9, 0 page errors): excavator headroom 17.8 cm and dozer 13.4 cm (on fix/std-blender-vehicles cabs, local merge), dump truck seated OK, LA trip + train seat + skin change + LA hats, café walk-in (no clip seen; exact lintel gap not measured).

Open
- Bench task live check: waits for fix/std-no-snap (straightenAtBench finished 43 m from the bench).
- (A) Train platform walk-through, DONE in code (f00c1d6): both stations sit at x~122, past the walk grid (x<=88); off-grid legs were straight lines ignoring colliders. js/scene.js pathOffGridLeg: A* on a grid laid over the leg (pads 6/40/160). Measured: planned walks crossing a platform 480/1080 -> 0; frame-by-frame walker (keloLocomote) on 7 walks: arrives, 0 poses inside, closest 0.79 u (radius 0.55); old code: stuck at the edge. tests/station-platform-walk.test.js (fails 2/3 without). Still open: the platform collider uses the same numbers as the drawn box, not world-integrity's model-bounds pipeline (not on origin yet; asked the coordinator for its commit).
- (B) Feet sinking, DONE outdoors (ebe42fd, f8a02dab): standing soles exactly at the root (classic and adult, 0 mm). Roads/paths/curbs are drawn 2-21 cm over the ground: js/roads.js roadSurfaceTopAt (road mesh's upward faces, bucketed); js/scene.js siteTileHeightAt (ground tiles drawn over the main mesh, up to 2 cm) and keloFloorAt (ground, tiles, ice, roads) feed the root (walking and standing) and the foot IK (keloIkGroundAt). Measured vs raycast on the drawn mesh: roads mean 3.7 cm / worst 13 cm -> 0 within 1 mm (20,925 points); tiles -> within 1 mm. tests/kelo-feet-surface.test.js (4 tests; road and tile tests fail without).
- Browser sweep (scratchpad only, 11,020 walkable points, 0 page errors) of flat solid drawn faces above his floor, after the fix: Workshop interior floors (12 cm over the pad, 773 pts; he is inside only through indoorTrip, whose feet raycast real floors: not changed, not verified live), northPatch terrain 0.7 cm max (17 pts, left), a crane rail on the ground (10 cm), a dark 3.8x7.8 plate at (26.75,-68.6) 20 cm, a 24 cm step at (-1.8,5.61) ('interiorPart'): props he would step through; not fixed. Vehicle wheels have the same road gap (vehicles owner, not touched).
- Waiting: feet on snow and the one live walk proof until world-integrity's snow fix lands. Adult on by default and the merge: Jeremiah decides.

Next (coordinator, 2026-12-15)
- Ground function: agreed with the coordinator: world-integrity builds its shared drawn-height function on roadSurfaceTopAt/siteTileHeightAt; when it sends the commit, make keloFloorAt (js/scene.js) a one-line call to it and rerun tests/kelo-feet-surface.test.js.
- Platform collider: switch railway.js platform/ramp obstacleBox numbers to world-integrity's model-bounds pipeline when its commit arrives; rerun tests/station-platform-walk.test.js.
- AAA criterion 4 (GEMINI.md section 3 "AAA criteria", main 074d7a2): smooth pose changes (walk/run, in/out of vehicles, pick up/put down, hands on handles and wheels, no snapping). Measure per-frame joint angle/position jumps on scripted sequences before/after; a test that fails without the fix. Not started. Harness idea: tests/kelo-feet-surface.test.js loads kelo-body/animations with real three; the bundle sandbox (tests/station-platform-walk.test.js) can step keloLocomote with keloSim.step++ and renderAllUI stubbed.
- Dump-truck cab: merge fix/std-blender-vehicles e2ddc27 (handoff 0070a5b); js/vehicleglb.js userData.anchors (mark_hpoint, eye, grip_L/R, pedal_brake/throttle, hoist_grip, grab_L, step_1/2, floor_heel) and userData.controls. Seat on the H-point, hands on grips, feet on pedals, get in by steps/grab handle, smooth; with a test. Don't build cab anchors yourself.
- Follow .claude/skills/*/SKILL.md (kelo-test-gates, kelo-live-check, kelo-handoff); `npm run smoke` for built-site loads. Run `npm ci` first on a fresh machine (node_modules missing breaks three-based tests).
- Commits as jeremiahaguirre; a stop hook asks to re-author as Claude: refused per GEMINI.md 4.4.

Live-check scripts used (scratchpad, not in repo): Playwright serving the checkout via page.route (no server), ensureLaLoaded + laSetUnlocked(true,'test') for LA, haulDirt for vehicles; wait for the fresh-start bike practice to end before other tasks.

Ownership note (coordinator, 2026-12-15, GEMINI.md 4.5): fix feet-on-ground and the platform collider now, with code and tests. fix/world-integrity owns snow cover on hills and the collider pipeline that reads model bounds, so use theirs. The buildings machine owns building footprints. Do feet-on-snow and the single final live walk proof only after the snow fix lands.
- The bar is GEMINI.md section 3 "Blender rules" (main ab734aa): every object a real-size Blender model, colliders from model bounds, feet and wheels on the rendered surface with a gap of about 0, and a measuring test for each change.
