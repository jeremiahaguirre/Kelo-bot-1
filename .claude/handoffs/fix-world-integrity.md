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
## Next (world-integrity, in order)
1. Full gates once on the next trial merge: `npm ci && npm test`, `npm run build:site && npm run smoke`.
2. Open items below (only if the coordinator assigns them).
## Waits on
- Live walk proofs on snow (kelo machine's feet) and the no-snap soak rerun (driving machine's branch).
## Open / unverified
- Vehicles step 13 cm onto curbs in one frame; far levels near island edges from 120+ u; north-shed corner boxes.
- Lake bed mesh up to 3.7 u under the curve at the shelf (under water). Hangar apron 3 cm over ground (workshop's).
## Commands
- `node --test tests/chunk-hidden-standin.test.js tests/plant-standins-grounded.test.js tests/ground-drawn.test.js`
- Live: `node scripts/soak/chunk-hidden-check.cjs _site 8971` (hidden must be 0); `ROOT=_site node scripts/soak/float-scan.cjs`
- Affected for own changes: `node scripts/affected-tests.mjs HEAD~1`; soak: scripts/soak/soak-world.cjs header.
