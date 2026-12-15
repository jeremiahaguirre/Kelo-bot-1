# Round 9: the GM-2-5AX casting by forklift, live (fix/std-workshop 766e2ce build, _site)
Test aids (castrun.cjs): free will paused once he was free (first-day tour, 258 s); the 7 job supplies given as
belongings (the game shelved them: casting in slot 6); the machine marked known; a forklift registered (new game).
- Live: he fetched each supply from the AS/RS (casting from BAY A-07), rode to the Workshop, "Loading the big casting
  onto the pallet" in hangar parking bay 1, the forklift took it out of the rear door, across the road and into the
  north building to P/D A1, set it down and drove back to its charger (ends at 50.83,-17.85 = charger park).
  Pallet ended at world (38.1, 0.17, -39.1); P/D A1 is (38.15, -38.99). Job: Clamping, Milling, "Left the GM-2-5AX
  gantry mill running" (returned "running", ~6 h cycle). Page errors 0.
- Forklift hits: 0 of 56 drawn poses (36 inside the Workshop, 20 outside), rechecked on a fresh load with the
  same planner obstacles (recheck.cjs; the run's own check wrongly counted the truck against itself: 13).
  Headless frame rate is low: max 2.71 u between drawn poses, so this samples the drive coarsely.
- Found live, fixed in 593db29 (unit test, NOT yet re-run live): no pallet was drawn in bay 1 when he "loaded" the
  casting (01 shot); "setting ... down by the build" said at a P/D.
- Open, confirmed live: Clamping moves the casting from the P/D onto the table with no handling leg. probe.cjs:
  machine front face x 36.63, casting spot centred x 33.87 (2.76 u inside), table top 0.78 u above floor 1; the
  forks cannot reach. Drawn casting 1.49 x 1.62 x 0.23 m (bigger than the 1.2 x 1.0 m pallet); no weight in game.
- Shots 02 and 03 missed (camera inside walls / at deck 2 height); 01 shows bay 1 with no pallet.
- Jib pillar spot (pillarspot.cjs, live planner, 0 page errors): with a 0.72 u pillar obstacle at local (0.3,10.4),
  (0.3,9.9), (-0.2,10.4), (0.8,10.4), (0.3,10.9) the forklift's runs to P/D A1 and A2 all plan ok (A2 1.9-12.8 s).
