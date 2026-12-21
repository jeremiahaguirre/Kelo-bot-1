Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/ws-doors (2026-12-21, workshop #15; origin/main 7a0d8cd9 merged in 0f7c1d87)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines; report to the coordinator (@parent).
Probes (Playwright, fixed 100 ms clock): .claude/handoffs/fix-ws-doors-probes/ (KELO_ROOT=$PWD/_site node <probe>).
## Done (round 15) - READY for review/trial merge
- 5f18fb1 door colliders: wsDoorCollider (leaf's drawn bounds, active while d.open < 1; man-doors add a swing keep-out on
  their outside), wsDoorHit / wsDoorHitVehicle, wsDoorWalkBlocked (basements.js updateIndoorTrip hold),
  wsDoorKeloStepBlocked (scene.js keloWalkStep takes the step back), wsDoorDriveGate + wsDoorGatedAnimate (wsAnimate's
  3rd arg: forkliftDrivePoses, wsDriveAlong; wnDriveAlong legs), wsDoorBeamSees in wsDoorMove (no closing onto a body).
  wsDoorAhead's wait now needs fully open. Something already touching a leaf may always move (never stuck).
- a2f1c81d staff door's outside stand point 1.2 -> 1.85 (out of its 1.46 leaf's swing; live had 43 hit frames).
- tests/workshop-door-colliders.test.js 59/59 (53 fail on the old code).
- Full gates on 0f7c1d87+a2f1c81d: npm test 1678/1686 pass, 0 fail, 8 skipped; build:site, build:web OK; smoke 103 models,
  0 errors; old save (oldsave.cjs, main worktree build) loads, belongings kept, 0 errors (wallet not checked).
- Live final build: collidewalk.cjs: Kelo 18/18 doors 0 hits, forklift 16/16 roll-ups 0 hits, outdoor walk into north
  building 0 hits, pickup garageHallVisit drive-through 0 hits; jobrun.cjs (GM-2-5AX job) end to end 0 hits; 0 page errors.
## Next
1. Coordinator review / trial merge (Jeremiah's yes needed for main).
2. Trace "3.16 u frame move on the way to the north building" (not done).
3. After forklift runs, Garage hall back door / Hangar rear door still open 6.5 s later (probe parks the forklift 6 u
   out, likely in another door's view): not checked.
## Notes
- Pre-merge build once failed the GM job's forklift run (casting "waits in the hangar"); not seen after merging main
  (3 runs OK) and main itself ran it OK. Cause not traced.
- Live probes: the game's own activities (snow) can move Kelo; wait for keloIsFree() && !indoorTrip.active first.
## Commands
node --test tests/workshop-door-colliders.test.js tests/workshop-doors-open.test.js tests/door4.test.js
OLD_ROOT=<main worktree>/_site KELO_ROOT=$PWD/_site node .claude/handoffs/fix-ws-doors-probes/oldsave.cjs
