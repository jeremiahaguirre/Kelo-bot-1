Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153), #7 -> #8. Head: see `git log -1`; main 7af6cdc6 merged only in a local trial (4a5fef51).
## Done by #7 (2026-12-15)
- Gates on trial (main adc7f12): npm test 1114/1114; build:site 56.6 MB; smoke 103 models, 0 page errors; save from main's build loads (wallet/ledger kept, 0 errors).
- 41735fb far ground levels follow the island/north-patch edges: poke 2.48/1.71 u -> <=0.23 (tests/ground-seams.test.js 2nd case).
- 23873379 js/plants.js lake banks slope to the bed (4.7 u wall gone; mesh vs curve 4.1/4.5 -> 0.08/0.20; tests/lake-bank.test.js).
  js/plants.js addedLandHeightAt now belongs to the plant machine: do not touch it again.
- d82ea473 scripts/soak/clip-scan.cjs (low things Kelo's feet pass into); 180f1cfa soak counts drawn-root jumps (driving machine's patch).
- Sent: curb step 15-21 cm in one frame -> driving machine; north building lift cab (0.25) + dock aisle line (0.183) and
  Workshop/hangar floors not walk surfaces (12 cm, free walking there unverified) -> workshop machine.
## Soak (30 min, seed 42, trial 4a5fef51 build, drawn-jump patch): 1 game day, 78,923 frames, 0 page errors
- kelo-stuck 3, all walking to the NetNode door target (1.3,6.4): from (0.8,3.5), (53.5,1.6), (-19.6,0.9) -> Next 7.
- object-appeared-in-building 1: NetNode ('cyber'), a 0.6 x 0.2 x 0.6 Group at (-5.4,-0.7) -> Next 8.
- kelo-jump 5.4-5.5 u twice at (171.7,-57.5)->(176.4,-60.1), not riding (unexamined); kelo-drawn-jump 52.4 u while riding
  (24.9,-34.5)->(2.1,12.7), and vehicle-stuck parking the dump truck (36.3,-1.5): the driving machine's. kelo-set-jump 33, vehicle-set-jump 2.
## Next (owned by world-integrity; fix through groundDrawnAt / addWalkSurface so Kelo AND vehicles rest on the drawn top; one test each, failing without)
1. PO yard bay slabs (8 x 0.14 x 2.1, x 26.5 and 34.3, z -5.5..-3.8): 15 cm over groundDrawnAt, parked wheels sink 15 cm.
   Find the slab builder: `grep -n "d6d3d1" js/*.js`; register its top (addWalkSurface or roadSurfaceTopAt). If vehicles.js must change, send the exact change to the driving machine.
2. Yard slab 15.9 x 0.3 x 10.6 (edge at x 16.8-19.3, z -5.8..-3): edge 15 cm over the drawn ground (`grep -n "8d877c" js/*.js`).
3. Dark building model 10.5 x 6.2 x 9.4 (x 9-13.3, z 5.8-6.3, colour 1e293b): front edge 9-11 cm over the road; its base step as walk surface (like 39c3ece) or seat it.
4. Lakeside pebbles/rocks (~1 x 0.3 x 1, colour 78716c, shore z 6.8-8.3, x -34..24; js/scene.js ~1713): 18-26 cm, reachable, no collider/walk surface.
5. Garage hall item 14 cm at (97.3,-136), reachable, unidentified (`node scripts/soak/clip-scan.cjs _site '[90,110,-140,-115,0.1]'`).
7. Kelo stuck reaching the NetNode door (1.3,6.4) from 3 places: check the door line / walk grid at the NetNode model (door-grid test, 616cc3e).
8. Object appearing inside the NetNode at (-5.4,-0.7): identify it (soak.json first['object-appeared-in-building'] uuid) and whether it belongs inside.
6. Full gates again on the final trial merge (npm ci && npm test; build:site && smoke; old save).
## Waits on
- Workshop machine: walk surfaces for the north building lift cab, Workshop/hangar floors. Driving machine: curb step.
- Live walk proofs on snow (kelo machine's feet).
## Commands
- Clip scan: `npm run build:site && node scripts/soak/clip-scan.cjs _site` (default island, 0.25 u; output clusters with size/colour).
- Float: `ROOT=_site node scripts/soak/float-scan.cjs` (only the town sign on the Storehouse wall is expected).
- Soak: `ROOT=_site REAL_MIN=30 HIDE_EVERY_MIN=12 HIDE_MIN=3 SEED=42 OUT=soak.json node scripts/soak/soak-world.cjs`
- Tests: `node --test tests/ground-seams.test.js tests/lake-bank.test.js tests/ground-drawn.test.js`; affected: `node scripts/affected-tests.mjs HEAD~1`.
