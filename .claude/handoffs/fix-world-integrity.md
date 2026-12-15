Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153), #8 -> #9. Head: see `git log -1`; main 7c39e240 merged (roads.js conflict resolved).
## Done by #8 (2026-12-15)
- 68d6ea2a Vehicle yard (js/vehicles.js buildVehicleYard3D only; driving machine told, no clash): wheel stops moved bay+2.4 -> bay+2.88..3.12 (pickup front tyre reaches 2.86), seated on groundDrawnAt, tops = addWalkSurface on `lines`; aprons draped on the drawn ground (+2 cm); paint/bollards/sign on groundDrawnAt. Clip scan yard: stops 0.155 and apron edge 0.15 gone. tests/yard-ground.test.js (2, fail before).
- Merge of main: js/roads.js valley street lights = my steady slot/fade pool over L.spots + valleyTownLamps (sp.h, sp.cfg). Light tests 11/11.
- 0f09cf04 Post Office drawn front step (scene.js buildPostOffice3D): top a walk surface on the drawn shell, box reaches 0.05 into ground; walkSurfaceTopAt skips hidden objects (shell hidden once model shows). tests/po-step.test.js. Clip scan PO front 0.372 -> 0 points.
- 25f453be Lakeside stones: addWalkMesh/walkMeshTopAt in scene.js (ray down on the mesh inside its world box; follows natureRock shape swap), used by groundDrawnAt. tests/shore-stones.test.js. Clip scan shore [-35,25,6.5,8.6] 18-26 cm -> 0 points. building-models test reads the step top (0.125).
- Side job fix/building-access (PR #157, waits for Jeremiah): Storehouse trip crash (roof Group, basements.js indoorRoofOpacity). Results: branch qa-results-building-access.
## Next
1. BLOCKER for gates, answered by the coordinator (19:39): plantsite.js is ours again. Re-apply only 48c4fa66's weighbridge readout post onto main's file (js/plantsite.js:305-307: readout at y+3.2 with nothing under it; give it a real post/footing into the ground). 3f6be15c is superseded (main loads asphalt-far.glb / batch-far.glb via plantGlbLoad(D.far)): don't bring the old stand-ins back. Rework tests/plant-standins-grounded.test.js: check the readout post, and that the far GLB versions rest on the drawn ground (lowest point within a few cm); drop the old stand-in checks. Full npm test green before pushing. Stay off railway station parts, railbridge.js, sitedata railBridge/roads entries, Bridge Lane loop bushes (station-roads #1).
2. Yard paint: a 0.6 seg over a drawn-ground step at (23.1..23.6,-6.15) (0.053 -> 0.13) shows 0.11; also b9bab5 workshop yard slab +3 cm and 8f8f8a crane rail +10 cm at z 0..0.2 (workshop machine's).
3. Item 7/8: NetNode stuck reports were seats inside visits (soak detector false positives: target = own pin while seated); (53.5,1.6) unverified. Consider making scripts/soak/world-page.js skip kelo-stuck while interiorVisitNow/indoorTrip.active. NetNode object (-5.4,-0.7) unidentified (rerun soak, first['object-appeared-in-building'] uuid).
4. Item 5 garage hall (97.3,-136) and Workshop/hangar floors: now workshop #7's (coordinator 19:16). Dropped.
5. Item 6: full gates on the final trial merge with current origin/main (npm ci && npm test; build:site && npm run smoke; old save via oldsave probe below, same port).
## Open findings
- Full npm test on the merge: 1126/1131 before the commits above, all 5 failures in plant-standins-grounded (item 1). Not rerun in full after 0f09cf04/25f453be; affected tests pass except those.
- Yard stop tops are walk surfaces, not obstacles; a pickup parked at bay centre clears them (tyre 2.86 < 2.88), other models measured: dump truck/mixer front tyres start >= bay+3.86.
## Commands
- Clip scan: `npm run build:site && node scripts/soak/clip-scan.cjs _site '[x0,x1,z0,z1,step]'`.
- Tests: `node --test tests/yard-ground.test.js tests/po-step.test.js tests/shore-stones.test.js tests/street-light-jitter.test.js`.
- Old save probe: qa-results-building-access building-access/oldsave.cjs (build main with KELO_SITE_DIR=<dir> node scripts/build-site.mjs in a worktree; uses savePersistentBrainStateNow).
