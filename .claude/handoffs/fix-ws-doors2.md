# Handoff: fix/ws-doors2 (2026-12-21, workshop doors #16; branched at 25662847, origin/main 25aca26c merged in)
Rules: this branch only, no merge to main, author jeremiahaguirre, no AI lines; report to the coordinator (@parent).
## Done
- Doors still open after forklift runs (Next 3 of fix-ws-doors.md): traced live. Causes: the probe parks the forklift
  6 u out of one door with its forks across the facing door's line (Hangar rear door / north building front door:
  footprint gap 0, in that doorway: correct to stay open); Kelo's own snow walk through a door; seenAt in the future
  after page.clock.install (probe artifact). No vehicle merely parked in view held a door (the moving check already
  needed motion). Rule tightened anyway: still for WS_DOOR.moved -> in the doorway only within beamStill 0.15 of the
  line (0.5 while moving), wsDoorSee + wsDoorBeamSees; seenAt > now pulled back in wsDoorTick.
  tests/workshop-doors-open.test.js +3 (vehicle / Kelo parked 0.3 in front closes; clock set back), fail on old code.
- 3.16 u frame move (Next 2): not a jump. ridejump.cjs (pickup ride to the north building, frames ~104 ms): largest
  per-frame move 2.1 u, max speed over a frame 19.21 u/s = the ride speed; 3.16 u = 19.2 u/s x ~165 ms frame
  (keloSimAdvance caps a frame at 10 sim steps). No code change.
- Gates after merging main: npm test 1727/1735, 0 fail, 8 skipped; build:site, build:web ok; smoke 104 models 0 errors;
  old save (main 25aca26c) loads with wallet 321.5 and belongings kept, 0 page errors.
## Probes (.claude/handoffs/fix-ws-doors2-probes/, KELO_ROOT=$PWD/_site node <probe>)
fkhold.cjs (forklift through every roll-up, who holds each open door 6.5 s later), gap.cjs (forklift footprint gap to
the facing door), ridejump.cjs (SPIN=100: low-fps ride, per-frame moves), oldsave.cjs (with wallet; OLD_ROOT=main build).
## Next
1. Coordinator review / trial merge (Jeremiah's yes needed for main).
