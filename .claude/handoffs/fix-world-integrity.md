Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after driving fix/std-vehicles3 and workshop are on main).
# Handoff: fix/world-integrity (draft PR #153), #9 -> merge machine. Head: see `git log -1`. Code unchanged since f3214231.
## State (2026-12-21)
- Branch work is done and pushed. Last gates (2026-12-15, trial ebc8f023 on main 2064f941): npm test 1133/1133, build:site/web OK, smoke 103 models 0 page errors, old save loads. Soak SEED 42 x2: kelo-stuck 0. Now STALE: main is 2328 commits ahead (25aca26c, ~1724 tests).
- Coordinator: do not merge main until driving (js/vehicles.js) and workshop are on main.
## Dry-run merge onto main 25aca26c (merge base e3b2a02b): 5 conflicts. Keep both sides; the branch's side is:
1. GEMINI.md: status lines only. Take main's file, then add one world-integrity status line.
2. js/vehicles.js (driving's file: send the resolution diff to the coordinator before committing). Branch: 4fa9d3de parked machines/wheels use groundDrawnAt; 68d6ea2a buildVehicleYard3D wheel stops at bay+2.88..3.12, seated on groundDrawnAt, tops addWalkSurface on `lines`, aprons draped +2 cm, paint/bollards/sign on groundDrawnAt; 3523442d paintPiece(): a 0.6 bay-line piece over a >1 cm ground step is cut into 5 cm pieces, each from its lowest to highest point. Tests: tests/yard-ground.test.js (3).
3. js/scene.js (+430 lines): groundDrawnAt/keloFloorAt (4fa9d3de), hole-rim mesh cells (cc593b00), building-model low steps as walk surfaces (39c3ece5), far-level edge fixes (e6ccdd8b, 41735fb4), PO front step (0f09cf04; walkSurfaceTopAt skips hidden objects), addWalkMesh/walkMeshTopAt lakeside stones (25f453be). Tests: ground-drawn, ground-seams, po-step, shore-stones, kelo-feet-surface.
4. js/basements.js: ac86e775 the indoor-trip door walk waits while Kelo keeps closing in, not a straight-line timeout (tests/indoor-door-walk.test.js). Check main's door/building-access changes (PR #157 storehouse roof fix may be on main) and keep both.
5. tests/station-platform-walk.test.js: the branch added the file (f00c1d6f, b454acb4: stairs collider, not the old ramp). If main also has it, keep main's version unless the branch's stairs checks are missing there; it must pass on the merge.
## Also on the branch (no conflict): js/plantsite.js readout post (409ddf0), plant-standins-grounded test (far GLBs on slab), soak tooling scripts/soak/* (world-page.js: no stuck while seated; items appearing in buildings report name/adder/Kelo pos).
## Gates after the merge (GEMINI.md 4.3)
- `npm ci`; `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
- Duplicate names: `grep -ohE '^(function|const|let|var|class) [A-Za-z_$][A-Za-z0-9_$]*' js/*.js | awk '{print $2}' | sort | uniq -d` (empty)
- `npm test` (full), `npm run build:site`, `npm run build:web`, `npm run smoke`
- Old save: build main with `KELO_SITE_DIR=<dir> node scripts/build-site.mjs` in a worktree; run qa-results-building-access building-access/oldsave.cjs copied into scripts/soak/ with args `<main site dir> _site` (same port 8996).
- Live clip scan of the yard: `node scripts/soak/clip-scan.cjs _site '[17,36,-7,4,0.05]'` (paint pieces <= ~0.05).
