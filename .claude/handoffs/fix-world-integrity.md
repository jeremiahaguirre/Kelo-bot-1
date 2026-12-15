Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153); main f6f1552 merged in (6ee76c9)
## Done (part 4: cc593b0, 39c3ece, b454acb, b4cf568; see GEMINI.md section 5)
- Pit/dig rims as drawn (groundDrawnAt reads the island mesh at a hole's cells); building models' low concrete
  steps are walk surfaces; station platform test checks the stairs; scripts/soak/float-scan.cjs (whole objects).
## Done (part 5, pushed)
- 1f691de1 Disposal Pit rim stones: js/disposal.js pitStoneY seats each stone with its lowest corner >= 3 cm
  into groundDrawnAt. Live before: 1 of 16 stood 0.8 cm clear (the rest 5-25 cm in; sign post exact).
  Live after: 0 floating, worst -0.030. tests/ground-drawn.test.js 7/7 (the new test uses the island
  mesh's exact cells and reproduces the live numbers; fails without).
- ac86e775 Indoor trips (js/basements.js runIndoorTrip): the walk to the door waits while he keeps getting
  closer (1 u per 15 s, up to 5 min; indoorWaitWhileWalking), not 15 s + 1.5 s/u. tests/indoor-door-walk.test.js
  2/2 (both fail without: never went in on a 3x way round; stuck wait 75 s). Not checked live.
- PLANTSITE (coordinator: js/plantsite.js is world-integrity's now): far stand-ins draw the tower columns, the hot
  silo's legs and ring beam (solid fields leg / frame; frame = no obstacle, no map footprint); weighbridge readout
  post. tests/plant-standins-grounded.test.js 3/3 (all fail without). Live float scan: plant 0 (only the
  Storehouse sign, 4 cm, left); far screenshot looked at; 0 page errors.
- Float-scan candidates as first verified live:
  - Aggregate plant far stand-ins (js/plantsite.js plantStandIns): raised solids drawn without legs, seen from
    > 30 u: batch-tower box at (172,-57.4) 7.52 m clear, asphalt silo cylinder at (240,-57.4) 6.32 m. The
    close-up models have their legs (8.05 m legs under the 7.65 m bin). No open branch edits plantsite.js.
  - Weighbridge readout (js/plantsite.js:700) a sign at y 2.75-3.75 with no post: 2.62 m clear.
  - Town sign (9.6,-11.8): the Storehouse sign, 4 cm in front of the model's wall (scan joins at 3 cm): fine.
- "Crane rail": it is the hangar apron's edge beam (js/workshopbuilding.js ~1225, workshop machine's file),
  top 9.9 cm over groundDrawnAt; the whole apron is drawn 3 cm over it (his feet sink 3 cm). Fix (not done):
  addWalkSurface for the tilted apron (an anchor Object3D with its rotation: wsMergeStatic removes meshes)
  and the beam. Coordinator gave it to the workshop machine (not ours).
## Done (part 6, pushed; GEMINI.md section 5)
- 17b20fd chunks.js: merged chunk meshes skip meshes under a hidden group and are merged again when one is hidden or shown
  (tests/chunk-hidden-standin.test.js 2/2, both fail without). Live, trial merge with buildings 6d682bf: 4 -> 0.
- 3f6be15c plantsite.js plantLodFromModel: the far plants come from the close-up model (materials, rung picture);
  tests/plant-standins-grounded.test.js 5/5. Shots: qa-results-world-integrity f4894405 plant-far/.
- Live-shot pitfall: pin the camera in camera.updateMatrixWorld (chunks.js culls with the game camera before render).
## Next
- None from the handoff list. Open: a same-plant near/far shot (Kelo busy at the plant forces near).
## Open / unverified
- Vehicles step 13 cm onto curbs in one frame; far levels near island edges from 120+ u; north-shed corner boxes.
- Lake bed: the mesh is up to 3.7 u under the curve at the shelf (under water).
## Commands
- `node --test tests/ground-drawn.test.js tests/indoor-door-walk.test.js tests/station-platform-walk.test.js`
- Affected for own changes: `node scripts/affected-tests.mjs HEAD~2` (vs origin/main it picks all: branch holds other work)
- `npm run build:site && ROOT=_site node scripts/soak/float-scan.cjs`; soak: scripts/soak/soak-world.cjs header.
