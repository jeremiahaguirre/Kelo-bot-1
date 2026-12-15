Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153); origin/main 64ac841e (buildings 56f63ad) merged in at 1e0ab23c
## Done (parts 1-5: GEMINI.md section 5 "world-integrity" lines; snow, soak, doors, groundDrawnAt, pit rims, indoor walk)
- 17b20fd js/chunks.js: merged chunk meshes skip meshes under a hidden group (chunkAncestorsVisible) and a chunk
  merges afresh when such a group is hidden/shown (e.shown). tests/chunk-hidden-standin.test.js 2/2 (fail without).
  Live (trial with buildings 6d682bf, bridge workaround off): hidden meshes in merges 4 -> 0 (bridge piers, Workshop
  parts), 0 page errors; merge build 0.9-2.6 ms p50, 7.1 max (SwiftShader), <= 1 per 3 frames.
- 3f6be15c js/plantsite.js: plants from afar are the close-up model simplified (see PLANT below).
- 1e0ab23c merge main: getIslandGroundHeight(x, z, asDrawn = false, fromY) keeps both; cafe umbrellas use
  buildingPropObstacles only (tests/model-footprint.test.js checks it). test:affected 82/82 files.
## PLANT: handed over
- js/plantsite.js belongs to the plant machine (fix/std-blender-plant, a Blender model of a real plant); its model
  replaces the code-built far stand-ins of 3f6be15c. Kept for it: tests/plant-standins-grounded.test.js,
  scripts/soak/plant-far-shot.cjs (viewpoint of qa-results-blender-buildings 14c785e), qa-results-world-integrity plant-far/.
## #7 (2026-12-15)
- Gates on trial merge with main adc7f12: npm test 1114/1114, build:site, smoke 0 page errors, old save OK.
- 41735fb far ground levels follow island/north-patch edges (2.48 u poke -> 0.23). 23873379 lake banks slope to the bed.
- Curb step (15-21 cm in one frame) sent to the driving machine. North-shed corner boxes found, sent to the workshop machine.
## Next
1. Full gates again on the final trial merge (branch merges last).
## Waits on
- Live walk proofs on snow (kelo machine's feet) and the no-snap soak rerun (driving machine's branch).
## Open / unverified
- North-shed corner boxes = north building lift cab (0.25, 8 cm over floor) and dock-door aisle line (0.183): sent to the workshop machine (addWalkSurface on the cab, clamp the line). Hall: a 14 cm item at (97.3,-136) reachable, not identified. Hangar apron 3 cm over ground (workshop's).
## Commands
- `node --test tests/chunk-hidden-standin.test.js tests/plant-standins-grounded.test.js tests/ground-drawn.test.js`
- Live: `node scripts/soak/chunk-hidden-check.cjs _site 8971` (hidden must be 0); `ROOT=_site node scripts/soak/float-scan.cjs`
- Affected for own changes: `node scripts/affected-tests.mjs HEAD~1`; soak: scripts/soak/soak-world.cjs header.
