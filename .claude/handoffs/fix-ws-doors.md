Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/ws-doors (2026-12-21, workshop #14; head 7fba9aa + this note; origin/main merged at 173299c in a02c04e)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines; report to the coordinator (@parent).
Probes (Playwright, fixed 100 ms clock): .claude/handoffs/fix-ws-doors-probes/ (KELO_ROOT=$PWD/_site node <probe>).
## Done (round 14)
- 0af6aae door-4 deck posts (in its turning box, no obstacle) -> beam under the deck edge; pillar test also checks 2 m each
  side of every door (fails on old code). Full npm test on it: 1343 pass, 0 fail, 8 skipped (1351).
- a02c04e merged origin/main (GEMINI.md status conflict: both sides kept). Syntax + dup names clean, build:site OK.
- Live doors (doorwalk.cjs, 0 page errors): Kelo out->in->out through all 18 doors: 0 hits, every door shut 6.5 s after.
  Forklift through the 16 roll-up doors: 0 hits at 15; Workshop door 2 (2.31 m) is 0.565 u lower than the truck (2.67 m):
  no route sends it there. Lit shots 13:00 of door 1, staff door, hangar big door, garage hall door, Hangar 2 door,
  closed/half/open (doorstates.cjs): looked at, all move right. Both hangars are roll-ups (not slide/lift).
- 76be289 two skids never share a spot: bay holds one, second waits on the crate pad, more 'held' by the supplier;
  tests/workshop-skid-bay.test.js 8/8 (2 new fail on old code).
- Blank station labels: materials.js dressBuilding -> worldScaleUVs rewrote MM_GEO.box (shared by every mmLabel) to
  -0.25..0.25 UVs. worldScaleUVs now skips MM_GEO geometry (commit after 76be289); tests/workshop-labels.test.js (fails on
  old code); live shot through door 4: WORK BENCH, BAR STOCK, TURNING BOX labels readable.
- (127,-70) traced (visit127.cjs, reproduced twice): from the north yard driveVehicle (js/vehicles.js:963, Driving #9)
  walks to the scooter via a fixed waypoint (126.8,-68) through snow (0.28x speed), waitForArrival(60000) times out, then
  state.botPos is set onto the scooter (a teleport) and the visit returns false. NOT fixed (Driving #9's code).
- 7fba9aa snow stuck no longer overrides targetPos while tripGoTo/job/indoor walk moves him (tests/snow-trip.test.js);
  verified it does NOT change the (127,-70) case.
- test:affected after all: 65 files pass.
## Next (in order)
1. Report the driveVehicle teleport + snow route to the coordinator for Driving #9 (js/vehicles.js:968-982).
2. Door colliders: spec asked colliders that block when closed and free only when fully open; the doors have none
   (movers open them; Kelo waits until the curtain is over his head: js/workshopbuilding.js wsDoorWalkWait ~3278).
   Ask the coordinator whether to add them.
3. Full gates: npm ci; syntax loop; dup names; npm test; build:site; build:web; npm run smoke.
4. Old save: build main in a worktree, save, load on this branch (kelo-live-check skill; qa r13 oldsave.cjs pattern).
5. Update GEMINI.md section 5 + report "ready" to the coordinator.
## Open findings
- keloAnim.speed 3.55 indoors vs 1.8 u/s walk; 3.16 u frame move on the way to the north building: unverified.
- Vehicle door 1 east edge / hangar rear door east edge run into the corner/end wall (existing layout).
## Commands
node --test tests/workshop-door-pillars.test.js tests/workshop-skid-bay.test.js tests/workshop-labels.test.js tests/snow-trip.test.js tests/workshop-doors-open.test.js
