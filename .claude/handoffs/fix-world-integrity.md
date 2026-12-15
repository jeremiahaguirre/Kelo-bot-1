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
## PLANT (handed to the plant-model machine; js/plantsite.js is no longer this branch's)
- Close-ups are built in code: buildBatchPlantModel / buildAsphaltPlantModel (js/plantsite.js; plantKit in
  js/plantmodels.js: InstancedMesh per unit geometry x material, labels per copy in userData.labels). No GLB exists.
- Far version: plantStandIns(kind) -> plantLodFromModel(root, skip): drops parts < PLANT_LOD_MIN (0.8 u) except
  '(safety cage)' labels; plantLodGeo halves cylinder/sphere/torus sides when bounds match; one mesh per material
  (userData.perfStandIn, parent userData.plantStandIns for hover); ladder rungs -> plantLodRung/plantLodLadders quad
  with plantLodRungMat (DataTexture alphaTest). Far tris batch 45,266 -> 14,868, asphalt 57,362 -> 14,780; 23/19 draws.
  For a GLB plant: feed the loaded model's root to plantLodFromModel (or ship a decimated LOD GLB) and keep
  PLANT_SOLIDS filled (obstacles, map footprints and aggregatePlantObstacles read it; each model build resets it).
- Swap: plantmodels.js perfWatchBuilding radius 30 around (o.x, 10, o.z-12); forced near while plantBusyWith()===kind.
- Tests: tests/plant-standins-grounded.test.js 5/5: stand-ins reach the ground (objects joined at 3 cm), weighbridge
  post, far uses close-up looks (type|colour|map|roughness|metalness), bounds within 1 u, rungs, tris < 45%, <= 30 draws.
- Sizes (plantsite.js header): batch silos 3 m x 19 m on 4 m legs, tower deck 5 m clear; asphalt drum 2.4 x 10 m,
  baghouse 4 x 10 m, stack 15 m, hot silo 3.6 m over 4.5 m clear. Sites: batch (172,-57.4), asphalt (240,-57.4).
- Shots: scripts/soak/plant-far-shot.cjs (camera (85.2,17,-92.5) -> (157.2,14.8,-92.5), LA on, ~13:15);
  qa-results-world-integrity f4894405 plant-far/ (before/after, dsf 2). Not done: same-plant near/far pair.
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
