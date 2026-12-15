# North building round 5 (fix/std-workshop d80c6cc..c5a7266), 2026-12-15
Run: KELO_ROOT=<checkout>/_site node <script> (lib.js one dir up), SwiftShader Chromium.
- flplan5.js KEYS noframes: planning time per forklift leg, frames not drawn while it plans (flplan5-noframes.txt).
  All 9 floor-4 P/D plan; every leg <= 1.83 s (floor-4 legs 3-64 ms; hangar->lift 0.22-0.33 s; lift->charger 1.24-1.83 s).
  Before (round 4, flplan4): R5 264 s; all 9 timed out at 15 min. With frames drawn (as played) R5: 26 s wall (flplan5-frames.txt),
  most of it the game's own SwiftShader frames (~1 s each) the planner yields to.
- groundcheck.js: flGroundHeight == getIslandGroundHeight at 12,000 points (1,402 inside the house floor box): 0 differences.
- routerlift.js: runMachineJob('avid4896') in the built game. Try 1: forklift unknown -> job 'waiting', plywood kept in the hangar.
  He learned it (game's own routine); try 2: plywood on the pallet in bay 1, forklift to P/D R5 on floor 4 (12 legs), then the job
  to the end: "An Avid-routed plywood sign", ok. 1250 floor-4 samples, 0 hits, 0 in the stair hole, 0 page errors.
  Setup only: router marked known, its supplies added to belongings, a forklift added (this new game had none).
