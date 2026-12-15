# Handoff: fix/std-blender-kelo (Kelo himself in Blender, adult proportions)

State (2026-12-15): pushed, draft PR #141. Both switches OFF by default. Nothing merged to main.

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
- New from Jeremiah (coordinator 2026-12-15): (A) Kelo walks through the train platform: find crossing paths, give the platform a real collider in the walk grid from the model's bounds, prove 0 poses inside. (B) Feet sink into ground/snow: measure sole vs rendered ground/snow at many points, fix, tests that fail without the fix, numbers before/after. Not started.
- Adult on by default and the merge: Jeremiah decides.

Live-check scripts used (scratchpad, not in repo): Playwright serving the checkout via page.route (no server), ensureLaLoaded + laSetUnlocked(true,'test') for LA, haulDirt for vehicles; wait for the fresh-start bike practice to end before other tasks.

Ownership note (coordinator, 2026-12-15, GEMINI.md 4.5): fix feet-on-ground and the platform collider now, with code and tests. fix/world-integrity owns snow cover on hills and the collider pipeline that reads model bounds, so use theirs. The buildings machine owns building footprints. Do feet-on-snow and the single final live walk proof only after the snow fix lands.
- The bar is GEMINI.md section 3 "Blender rules" (main ab734aa): every object a real-size Blender model, colliders from model bounds, feet and wheels on the rendered surface with a gap of about 0, and a measuring test for each change.
