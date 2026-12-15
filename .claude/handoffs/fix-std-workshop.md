Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-workshop (2026-12-15, round 10; head 8fb1b44 + this file; main not merged since 63decd9)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines/tags; report to the coordinator.
Proofs: qa-results-workshop 02b6421 qa/workshop-audit/jib-r10-2026-12-15 (README, castrun2/recheck2/oldsave
scripts, 11 shots, log); round 9: casting-r9.

## Done (round 10)
- b098050 jib drawn (js/workshopnorth.js buildNorthJib, GLB northJibApplyGlb, procedural fallback): parked south;
  pillar collider (worldObstacles northJib, flWorldObstacles, northFloorObstacles(1)) 0.72 u half from
  base__pillar_solid. Rig northJibMove: only with the remote in his hands (wsCraneTakeRemote/ReturnRemote, holder on
  the pillar at 1.25 m); end stops trolley 0.75-4.75 m, hook d 0.25-2.77, slew -192..157 deg (the arm meets the
  column at (-7.2, 8) between 159-166 deg). Speeds est. (0.7 rpm, 20 / 8 m/min). tests/north-jib 5/5 (0/5 before).
  Live: A1/A2 forklift runs plan ok with the model's collider, 0 page errors.
- e65909f bigCasting 650 kg est. (working in the comment); skid sized to the casting 1.49 x 1.62 m
  (js/machinemodels.js castingSkidModel, GM_CASTING); js/forklift.js FL_SKID_LOADS/flUseLoad: plans with the skid's
  size while carrying it, derated capacity est. 2000 x 0.5 / load centre (0.68 m -> 1,470 kg).
  tests/north-casting-skid 4/4 (0 before). Live: A1/A2 plan ok with the skid.
- 0746251 Clamping (js/cnc.js -> northJibClampCasting): gantry parked, remote taken, hook over the skid at A1, he
  slings it (reach), lift to 1.25 m clear, slew over the table squared (tag line), set down = the table's work block,
  unhook at the machine stand, jib parked, remote back. Table casting drawn only when workshopState().gmTable is set;
  skids in state.workshop.pallets (casting, .empty, .ry) redrawn after reload (northRestoreSkids).
  tests/north-jib-clamp 2/2 (0 before); tests/workshop-cranes updated (stubs the jib step) 4/4.
- 8fb1b44 his words/diary say "skid" for the casting.
- ONE live run (castrun2.cjs, 0746251 build): job ran to "running", 0 page errors; 593db29 re-proved (same skid uuid
  loaded and lifted); forklift 54 poses 0 hits (fresh-load recheck with skid size); jib 46 frames, remote 46/46, hook
  and load never in a machine/pillar, max y 5.08 < deck 2 6.95. Old save: main c3331cb save loads on branch, 0 errors.
## Next (coordinator, 2026-12-15 22:30; each in your files, failing-first test, one live proof)
1. The 650 kg casting is never hand-carried: Storehouse (AS/RS fetch included) to the Workshop on its skid by
   forklift. Any js/storehouse.js change: send the coordinator the diff first.
2. Finished part off the GM table: jib lifts it onto the skid at the P/D (gmTable cleared), forklift takes it to
   where finished parts go. Measure as round 10 (jib frames, poses, no machine hits).
3. Retake the shots lit (day, or the building's lights on: wnLampAt), camera inside y<6, roof cut; Follow mode
   retook the camera in round 10 (keep cameraMode 'none' through the screenshot).
Then an old-save check and report "ready" for a merge request.
## Open
- He carries the 650 kg casting by hand from the AS/RS to the Workshop (round 9 flow, not fixed): needs a heavy path.
- A finished part stays on the GM table (gmTable); a second job's casting lands on the same drawn block (no removal step).
- Round-10 shots are dark (Follow camera retakes the view); numbers are the proof.
- Next 5 (walk surfaces) parked until fix/world-integrity is on main. 10 t Workshop crane lift still unseen live.
## Commands
npm ci; node --test tests/north-jib.test.js tests/north-casting-skid.test.js tests/north-jib-clamp.test.js; npm run test:affected
live: npm run build:site; KELO_ROOT=$PWD/_site node <r10>/castrun2.cjs <outdir> (lib.cjs beside it); recheck2.cjs <outdir>/forklift-poses.json
