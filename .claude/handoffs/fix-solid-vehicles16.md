Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #46 (2026-12-24), branch fix/solid-vehicles16 (from fix/solid-vehicles15 ceb94a24; main not merged in)
Played on High, day 200, seed 7, beside live 8c6d6d21. Game code: js/maintenance.js, js/weldgloves.js.
## Done
1. BUG-519 (7955694). "I can't find a way through there" is his walking, not the driving: the tools (twl.cjs, towjob) called garageHallVisit, the visit for trailers and driving through, for a battery job; a repair goes by js/garagehall.js runGarageHallVisit. Why that visit's walk fails with the pickup in bay g4: not looked at.
   The real job (real.cjs runMachineJob, self.cjs garageServiceDue + workshopOnMyOwn): towed, into the hall, repaired (battery wear 100 to 0, broken gone), out, the wrecker and the pickup home. Told: no LA, LA, live without LA. By himself: no LA, LA. Live with LA: the tow itself fails (BUG-480).
   With LA the tow goes on round the hall's back corner: pickup at (106.7,-159.0), wrecker (93.2,-160.5). A real train run past: nearest 1.78 u, 1.11 m, to the pickup (before 0.34 u to the wrecker, 0.63 to the pickup). MAINT_CRAWL_LANE 45 -> 62. Told and by himself played again from there. Without LA nothing changed.
   A machine over 10 u long (HALL_LONG) stops in the lane as before: it goes in by the back doors. Its room beside a train is still thin; not played.
   Vehicles touched nothing in any run. He himself: up to 12.5 cm, about 10 s a run, on the wrecker and in the hall at (100.4,-129.7); live the same (38 touches, here 34 to 39). Not changed.
2. BUG-520. js/weldgloves.js kept a list of the hand's meshes from the first skin; a new skin (also his own, once its file is loaded) brings others to the same hand, and those stayed drawn. wgOwnPalm asks the hand each frame, only what the body builder made (keloBuiltParts): what he holds stays.
   Welding gloves, all 30 skins: 0 parts of his hand drawn (2 a hand before). Nitrile, heat, cut, leather with classic, explorer, obsidian_star, lake_emerald: 0; bare hands whole. gloves.jpg: MIG, 14 h, from his eyes, before and after.
## Tests
npm run test:affected --base ceb94a24: 26 files (of 531), all pass. New: one in tests/trip-seconds.test.js, one in tests/weld-gloves.test.js.
NOT run: full npm test, build:web, npm run smoke, an old save, frame times, other machines towed (only the pickup), breakdowns elsewhere than (63.5,-44), stick or night pictures.
## Set for the plays
Free will paused; learning, snow, places switched off; the parts and supplies given; for self.cjs also the forklift's own wishes off.
## Tools (paths are this session's; scripts/solid-high.cjs = solid-check.cjs + solid-high.diff of 11, pc-*.cjs of 8)
real.cjs, self.cjs the repair; spots.cjs the tow, where it fits behind the hall, a train past it (needs twl.cjs of 14); hand.cjs what of his hand is drawn, every skin (ONE=); kinds.cjs every kind of glove; sum.py the results.
