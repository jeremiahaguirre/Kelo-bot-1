Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: fix/std-vehicles2 (2026-12-15, round 4), head eb7639c9 (+ this handoff); main a7f2b52e merged (1ba98dd5); qa-tools 3685e0cd; coordinator session_014qc4kKzQXFKHik55Z8pNjP; commit as jeremiahaguirre, no AI lines, never main/tags
## Done (pushed, each test fails before)
- 60624498 lake fill: columns x -24/-18 (and beach nudges -6/11) put the truck's tip spot in the town no-vehicle zone -> planner refused. startLandFill uses LAND_FILL_COLUMNS [-38, 24] (live drvFindPath: only these reach the shore with lake water), old in-town fill -> pit. tests/landfill-town.test.js.
- c66cee74 tipDirtIntoPit / dumpIntoLake no longer spin the truck in one frame; drives carry the tailgate heading. 14.2 u biggestJump = trip log skipping manoeuvre frames (per-frame check of all 478 frames: Kelo max 5.67 u = climbing in, truck max 2.55 u/frame); js/motion.js now logs them. tests/haul-no-jump.test.js.
- 04941e8a lake tip from manOpenPoseNear pose (old spot was on the shore slope: stop-slope, tipped 2.5 u short). Live: stopped 0.2 u off, lined up, 4 tipped.
- fa159f88 overflow parking: water checked at corners and both boarding sides (parkSpotWet). tests/park-dry.test.js.
- 09110f37 driveVehicle: after a walkGiveUp during the drive only 1 u counts as there (was 4). tests/drive-gave-up.test.js.
- 3f5273e0 parkReleaseOnMount (js/machinepark.js): ridden machine's parked box leaves worldObstacles at boarding. tests/mount-self-box.test.js.
- eb7639c9 manPoseHits tries only machines within reach: live same plans 1,684->676 ms, 1,923->612 ms, failing 70k search ~3.8->1.3 s; MAN_MAX_MS 2000. tests/man-plan-budget.test.js.
- Live hauls (trial = branch + no-snap 5b49a2a + blender-vehicles 12cf366f + b1f4261 + 58fb502): lake x24 4 loaded/4 tipped (fill vol 10.8) 839 s; pit 4/4 (dirtDisposed 4) 738 s; 0 page errors every run; truck max heading change 0.24 rad/frame.
## Next
1. Yard B bay 1 FAILS: trial2 = branch 3f5273e0 + no-snap + 12cf366f + buildings e67148ae with bridge b6974127 reverted. `KELO_ROOT=<trial2> node harness.js yardbays`: bay 2 (31.95,-4.6) parked 0.05 u off, heading 0, 145 s, left OK; bay 1 (24.2,-4.6) ok=false, ended (126.5,-67.7) after 649 s (it drove off north). Left OK. 0 town frames, max 3.39 u/frame, 0 page errors. While x 20..36 the pickup went to z -13.8 (outside the 6 u aisle z -2.9..3.1). Trace bay 1: add drvLog per drive to the yardbays scenario (qa/harness.js 'yardbays'), start at the route to (24.2,-4.6).
2. Time-slice manPlan over frames (js/manoeuvre.js:102 manPlan; callers manConsider :266, manTurnNow :348). A 250 ms abort broke the haul live (cut 10-12k-expansion plans; gave up, hauled 0): it needs a resumable job held while the vehicle waits, not an abort.
3. Soak jumps (world-integrity soak on vehicles2 a19e8eb, which predates the board-near fix 59061956): Kelo 16.6 u at mount, e-scooter 58.6 u via practiseSkill (js/skills.js:150). Likely both from boarding from afar (driveVehicle then set v.x = botPos); NOT re-measured. Rerun: `git archive 696b6af scripts/soak`, build trial _site, `ROOT=<site> PORT=8970 SEED=42 REAL_MIN=60 OUT=x.json node scripts/soak/soak-world.cjs`.
4. Boat beams: canoe 0.90 m, kayak (Pungo 120) 0.74 m (blender-vehicles 7fd7151) into DRV_WIDTH_M / boat width (js/driving.js:21, 527e9971 note); paddle stroke in vehicles.js (only rowboat oars swing; paddles have mark_grip_L/R).
5. Old: excavator by low-loader, long tracked moves, quarry plant setup (js/quarry.js:513), deck widths, forklift charger pose; re-check forkliftFetchPoCrate aisle numbers vs yard B (turn circle now (37,0.1)).
## Open findings
- Kelo snaps ~3 u from the boarding spot to the seat at mount and back at dismount (driveVehicle botPos = v.x/z); boarding animation is the Kelo machine's.
- Pile-drive approach takes 300+ s with 2 failed 70k searches before a turn-spot manoeuvre; 'no-room-to-turn' on lining up seen once (round 3), not in 4 later runs.
- Trial resolved driveVehicle/welding conflicts with no-snap by keeping main's posed/articulated hunk: integration needs a real merge.
## Commands
- Tests: npm run test:affected (86 files passed at eb7639c9).
- Harness: git archive origin/qa-tools qa | tar -x -C <s>; cd <s>/qa; HAUL_FILL=24|pit KELO_ROOT=<trial> PORT=8931 timeout 3400 node harness.js haul; KELO_ROOT=<trial2> node harness.js yardbays
