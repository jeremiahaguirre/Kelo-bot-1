Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153); main f6f1552 merged in (6ee76c9)
## Done this round (pushed)
- cc593b0 Pit/dig rims as drawn: the island mesh's 0.6 u cells run straight under the hole's curve at a rim
  (Disposal Pit (0,-35): up to 67 cm). js/scene.js islandCellDug + getIslandGroundHeight(x,z,asDrawn); groundDrawnAt
  reads the mesh where a hole lowers the point or a corner of its cell. Live: within 1 cm round the pit.
  The other 185 spots where the mesh is >=3 cm under the curve are the lake bed under water (left as is).
- 39c3ece Building models' low concrete steps are walk surfaces (coordinator's yes): on 'kelo-building-model',
  every concrete mesh in a placed model's parts that is one box < 0.35 m tall -> addWalkSurface from its geometry
  bounds (js/scene.js addModelStepSurfaces; no buildings-machine files touched). NetNode step (-1.8,5.61): 0.178
  (was road -0.014); live 876 pts exact, 0 page errors. Café's 18 cm step too.
- b454acb tests/station-platform-walk.test.js: cause = buildings branch b5c9826 (stairs replaced the 12-unit ramp),
  merged here in b7aea76; the test still expected the ramp. Collider matches the stairs; test now checks them. 3/3.
- scripts/soak/float-scan.cjs: floating scan by whole objects (meshes within 3 cm = one object, instanced meshes per
  instance, two scans 5 s apart drop moving things). Result: 3118 meshes, 4 static candidates, NOT yet verified:
  aggregatePlant bin bodies at (172,-57.4) y 7.65 and (240,-57.4) y 6.45 (supports may be >3 cm off), the
  weighbridge display plane (212.4,-26.2) y 2.75, a 4 u sign plane in town (9.6,-11.8) y 4.43.
- Tests: tests/ground-drawn.test.js 6/6 (3 new fail without); affected (vs HEAD, 38 files) all pass but the
  platform test, since fixed.
## Next (in order)
1. Verify the 4 float-scan candidates (what holds each; fix only in own files, else report the owner).
2. Disposal Pit rim stones are placed at getAnalyticalGroundHeight+0.08 (js/disposal.js:33); the drawn rim is up
  to 0.3 lower: probably floating, unmeasured.
3. Crane rail by geometry (from the earlier list): not started.
## Open / unverified
- Vehicles step 13 cm onto curbs in one frame; far levels near island edges from 120+ u; north-shed corner boxes.
- Lake bed: the mesh is up to 3.7 u under the curve at the shelf (under water).
## Commands
- `node --test tests/ground-drawn.test.js tests/station-platform-walk.test.js`
- Affected for own changes: `node scripts/affected-tests.mjs HEAD~3` (vs origin/main it picks all 93: branch holds other work)
- `npm run build:site && ROOT=_site node scripts/soak/float-scan.cjs`; soak: scripts/soak/soak-world.cjs header.
