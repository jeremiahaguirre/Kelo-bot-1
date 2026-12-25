Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #41 (2026-12-24), branch fix/solid-vehicles11 (fix/solid-vehicles10 0c8ed574 + trial/eightysixth 4204d273, joined in eea3601)
Played on High, day 200, seed 7, one run each, live main c7fcce53 beside it.
## Done
1. BUG-483. Live says yes at (83.4,-47.9), 53 u from (72,-100): a false yes. The place lies in the LA bridge's wall, 5 u from the yard's street, and the streets were no "open ground" to the search. Now the nearest road with room, 12 u at most (js/vehicles.js driveRoadBeside): he stands at (71.7,-106.6), yes, and the next drive works.
2. BUG-482. Brought by f69a5f1 (BUG-465, a climb in from its first frame, js/kelo-cab.js); live makes the same jump, shorter (1.7 u). The bike's seat is looked for once a second; found in mid climb, the climb began again with the clip's slide still on it: 3 u back in a frame, into the mixer. Now the slide ends there. 0.0 s in the mixer.
3. BUG-481. The things were the hangar's FLOOR: wheels stood on the ground, 12 cm under the drawn floor. wheelFloorAt now knows the hangar's floor, its apron, the road behind it and the north halls (wheelSlabAt). v2b 5.6 s to 0.0.
4. BUG-480, the tow (v6, LA). It was sent to a spot inside the bridge's ramp, 518 u round. Now to the street's end by the hall's east side, tow truck and load planned together (js/maintenance.js maintTowWhole). Towed, into the hall and out, wrecker and pickup home: played.
5. BUG-480, the haul (v7, LA). The railway cut the low-loader's place off from the yard. With LA its place is (-45,-140) (LL_PARK_LA; moved on load and when LA opens or shuts). Where nothing near will do, it loads in the open field, all of the way searched (llLoadPlace far). A promise not awaited had kept the later searches from ever counting. Hauled, 503 s for the part, rig home.
6. BUG-267, the dirt haul: true, 4 loads to the pit, arm and truck never in each other (live: 266 looks, up to 3.39 u). Staged: dig at (-34,-60), excavator put at (-20,-56).
## Table: 28 parts, every landmark, joined build
| live / here | steps finished | vehicles in things | he in things | page errors |
|---|---|---|---|---|
| no LA | 58 / 59 | 2.4 / 1.0 s | 2.1 / 1.9 s | 0 / 0 |
| LA | 53 / 58 | 2.1 / 1.1 s | 2.0 / 1.9 s | 0 / 0 |
- Won: pickup, dump truck, bike home; LA: also the grader to (20,-140), v6, v7.
- Not finished here, finished live: v12 (he asks for a low-loader, as meant), v17 testing the ice (trial 724de76 wants an ice auger; with one it finishes).
- Not to be set beside Driving #40's table: the checker's page and parts changed with the trial.
## Open
1. The excavator drives onto the stones of the dirt pile, 3.3 s, 142 cm by the checker, live 3.6 s. Standing 5.6 u off instead of 3.5 did not cure it, and in that run the truck did not reach the pit: taken back.
2. The dig spots he picks himself lie on the slope behind the town: no way there for the low-loader. No LA: 6 minutes, then the excavator stays chained on it; live the same. LA: the same end, and the dump truck does not reach the west field either (live neither).
3. v7 with LA: the excavator brushes the bridge's abutment at (103.7,-106.6), 0.4 s, 5 cm. He is 5 cm in the pier's deck by bike, 1.9 s, as live.
4. garageHallVisit gives false in the tow probe with and without LA, live too; the pickup gets home after it here.
5. fix/farm-work9 (Farm #15) changes vsPoseHits in js/vehiclesolid.js, which the tow's plan asks: play v6 with LA once after that join.
6. The rig stands still while it plans: up to 5 s a search. Frame time not measured. An old save with the rig at (-5,-84) and LA: moved by a unit test only, not played.
## Tests
526 of 526 files ran on eea3601 (the join touches the harness). One fails, not from here: tests/graphics-level-names.test.js, for scripts/skin-body.cjs from the trial (no levelOf); it fails in a clean checkout too. NOT run: build:web, npm run smoke, an old save in the browser.
## Tools (folder fix-solid-vehicles11)
run.sh out site la part; table.sh, cmp.py: the table; extra.cjs: towjob, dirt, dirtnear, v17a. solid-high.diff on scripts/solid-check.cjs makes solid-high.cjs (needs live.cjs, pc-jobs.cjs, pc-list.cjs of fix-solid-vehicles8 in scripts/). Paths in them are this session's.
