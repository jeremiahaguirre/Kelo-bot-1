# fix/farm-west-lanes handoff

Farm travel off the crop fields; the west gate at the lane end (SW) with a south headland track; the dryer beside
the bins on both sites; gates shut and opened and shut by hand; Blender models of the bins, dryer and gate.

## Done (commits on the branch)
- 9a90cee lanes off the fields; 3011272 west gate + headland track; 09fa5ad dryer to the yard.
- fdcac31 bins 4 m west, off the field road at 74 m; west yard track starts at the hauler's turn (no dead end);
  test "nothing stands on a farm road" (fails with the bins at [60, 87]).
- 5f3274c / f6b5579 / 927f0b4 gates shut; Kelo opens and shuts them (on foot, driving, and for the hauler).
- 544d4b8 fence and gate sizes as named constants (FARM_FENCE_*, FARM_GATE_*), PR #143's real sizes; latch spot
  from FARM_GATE_HALF_W; test in tests/farm-gate.test.js.
- 9e03a77 Blender models: tools/blender/farm/{fkit,bins,dryer,gate}.py -> assets/models/farm/*.glb (CC0 in
  assets/LICENSES.md). Pieces "<stage>__<piece>"; "_solid"/"_round" pieces are colliders from real bounds
  (farmPieceColliders, js/farmmodels.js; used by farmBuildingObstacles, js/farm.js). Gate: named hinge + leaf;
  the open leaf is a collider (farmGateLeafObstacle). Dryer rebuilt inside a 7 x 9 m lot (its wet tank stood in
  bin 3). Drawn stand-ins have the same pieces. tests/farm-models.test.js.
- Lane and tracks sit on the drawn farm ground (farmShownGroundY raycast), not the worked-out height.

- 3955609 no grass tufts or flowers on the lane and tracks (farmGravelSegs/farmGravelAt, js/farmland.js; used by
  grassBlockedAt, js/realism.js); tests/farm-gravel-grass.test.js fails 0/3 without it.

## Measured (live, both sites, swiftshader)
- Gate: shut 0 deg, open 81.4 deg; Kelo within 2.5-2.7 m of it at each swing; holders "hauler|kelo"; shut at end.
- Ground: posts 12.3-12.7 cm in the ground (designed 12.5); bins base -4..+4 cm, dryer -1..+1 cm; track +2.5 cm
  at every vertex (was -37..+41 cm on the west site).
- Script: scratchpad qa/gatelive.js (SITE=0|1, TRACKONLY=1 for the ground only).

## Open
- Merging PR #143 after this: farmland.js conflicts are the same numbers (take this branch's); its
  tests/building-models.test.js reads the old literal arrays and needs the 2-line change to read
  FARM_FENCE_WIRE_H / FARM_GATE_TOP (checked in a scratch merge: 849/850 before, that file 21/21 after).
- Blender sizes for the dryer are chosen, not from a maker's sheet.
- Bpy used: 4.2.0 from PyPI in a python3.11 venv (download.blender.org is blocked here).
