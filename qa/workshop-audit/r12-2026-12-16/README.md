# Workshop round 12 (fix/std-workshop, workshop #12), 2026-12-16
Built _site of the branch, SwiftShader (about 2 fps, so 100 ms sampling is not reachable; samples are wall-clock).
- audit.cjs / audit.json: welding table top 0.92 u (0.575 m), bench top 0.8 u (0.50 m); model boxes; routes from the
  staff door to the weld stand and the bench clear of every box (+0.3 u).
- visit.cjs / visit-summary.json: one Workshop visit (weld stand, welder front/side spots, bench): both stops true,
  closest 0.23 u to a footprint (welder front spot), 0 page errors. (Run before the studio/bench were drawn again.)
- skidplan.cjs / skid.out: plans only: bay->A1 ok (7 legs), A1->bay 1 ok (7 legs), pad->bay fails (skid bigger than the
  crate pad, on its bollards); skid and bay models loaded, skid on the bay top, slab top 0.048-0.112 u over the terrain.
- probe2/probe3: Kelo's height while walking indoors; the scooter's hidden headlight cone in its box.
- northtrip.cjs / north.out: frame moves on the way to the north building (free will leaked: not conclusive).
- oldsave.cjs: a save made on main loads on the branch, 0 page errors.
- shots (deviceScaleFactor 2, UI hidden, camera held with tripCam.userAt): weld-studio, work-bench (after the fix that
  stops the Workshop clearing them as scenery), skid-bay.
