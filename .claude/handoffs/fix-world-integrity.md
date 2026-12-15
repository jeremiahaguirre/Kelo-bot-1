Follow GEMINI.md section 3 Blender rules and 4.5 owners. Merges LAST (after buildings and kelo branches).
# Handoff: fix/world-integrity (draft PR #153), #9. Head: see `git log -1`; main 2064f941 (clean trial merge).
## Done by #9 (2026-12-15)
- 409ddf0 js/plantsite.js on main's file: weighbridge readout gets a galvanised post from 30 cm in the ground to the display top (it was 2.7 m in the air). 3f6be15c stand-ins NOT brought back (main loads asphalt-far.glb / batch-far.glb). tests/plant-standins-grounded.test.js reworked: far GLBs (parsed with GLTFLoader, put in plantGlbCache, placed as the game places them) rest on their drawn slab: lowest 0.090 = slab top 0.090, ground under 0.05, both plants; readout fails before (2.7) and passes after. 3/3.
- 3523442 js/vehicles.js buildVehicleYard3D: bay-line paint pieces over a step in the drawn ground are cut into 5 cm pieces, each from its lowest to highest point. tests/yard-ground.test.js new case (7.7 cm step injected): underside 0.095 over ground before, <=0.021 after. Live clip scan [17,36,-7,4,0.05]: the south line at (23.1-23.7,-6.15) 0.11 -> 0.047 (same as all paint pieces).
- f85b9be scripts/soak/world-page.js: no kelo-stuck while interiorVisitNow or indoorTrip.active (seated on a visit). Syntax only; no soak run yet.
- Workshop #7 sent exact clip-scan numbers (crane rail 0x8f8f8a x 23.5-42.8 z 0-0.3 at 0.098-0.103; floor slab 0xb9bab5 0.12 at x 22-45.8 z -29.8..-4 and x 45-60.5 z -25.8..-15.3; +3 cm slab x 20.8-62.3 z -33.5..-0.8). Workshop files untouched.
## Gates (trial merge ebc8f023 = main 2064f941 + f85b9be)
- Syntax all files OK, no duplicate top-level names, npm test 1133/1133, build:site and build:web OK, smoke 103 real models / 0 page errors / 0 local 4xx, old save made on main's build loads on the trial build (wallet 1234.5 kept, diary marker kept, 0 errors, same port 8996).
## Next
1. Soak rechecks (SEED 42, 0 page errors): 30 min (86638 frames) and 25 min (84448 frames): kelo-stuck 0 both (was 3); (53.5,1.6) and the NetNode object not seen. Run 1 only: an item model (realSize,itemName, 0.2x0.1x0.2, scene child) appeared in the cafe at (-21.5,1.6) while Kelo was at (1.5,6.8); not repeated in run 2. ba0b0e3b makes the soak report item name, scene.add stack and Kelo's position: on a repeat, fix at the source. Jumps/vehicle-stuck (driveVehicle mount/dismount, rowboat) were sent to the coordinator for driving.
2. Rerun full gates if main moves before merge.
## Commands
- Clip scan: `npm run build:site && node scripts/soak/clip-scan.cjs _site '[x0,x1,z0,z1,step]'`.
- Tests: `node --test tests/plant-standins-grounded.test.js tests/yard-ground.test.js`.
- Soak: `ROOT=_site REAL_MIN=60 SEED=42 OUT=soak.json node scripts/soak/soak-world.cjs`.
- Old save: qa-results-building-access building-access/oldsave.cjs (copy into scripts/soak/; args <main site dir> <branch site dir>).
