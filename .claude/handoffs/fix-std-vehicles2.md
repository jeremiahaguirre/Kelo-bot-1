# Handoff: fix/std-vehicles2 (2026-12-15, third pass)
Follow GEMINI.md section 3 (Blender rules, no vehicles in the home town) and 4.3/4.5. Commit as jeremiahaguirre, no AI lines, small commits, never main/tags.
Coordinator session: session_014qc4kKzQXFKHik55Z8pNjP (reports of 10 lines or fewer).

## Done this pass (pushed)
- fix/std-no-snap 5b49a2a: build fix. The no-snap arrivedAt (postoffice.js plus 3 callers in vehicles.js) is renamed keloArrivedAt; main's arrivedAt in landscape.js stays. Dup-name grep empty, build:site ok, test:affected 35 files passed.
- 115dfd0 town keep-out: drvTownKeepOut (driving.js) blocks the town for drvFindPath (incl. clearAround and bay unblock); manHardGrid(to, from, me) adds it for manPlan/manLoop/legs/manOpenPoseNear. Root cause of item 0: the bay-exit manPlan found a 92-pose loop west along Main Street, round the town and back (124 town frames).
- a19e8eb boarding: driveVehicle sets state.botRotY = v.rotY + PI/2 for every vehicle (it was only articulated). Before, the mesh snapped to Kelo's walk heading (0 -> -3.90 rad in one frame, into the next bay's trailer).
- 2f61b32 body clearance: drvSolidWiden(me) = round((half + 0.25 - 0.73)/0.75) cells (it was k-1). The route up the haul road had run 0.07 u from the Workshop wall, the turn target pose was in collision, and manPlan failed at 45k. MAN_VEH_HIT = 1000 in manPoseHits, so the "touch no more than at the start" allowance never trades town-box hits for touching a trailer.
- 62bf0c3 router: tripOnRoad no longer counts the town as road (only townFootpathAt); tripCanStep refuses a step into the town (tripInTown; leaving from inside is ok; air exempt); drvInTown/drvTownKeepOut use inTownNoVehicles(x,z,0,small) when loaded, else SITE.town with bikes/scooter exempt.
- Tests: tests/town-keepout.test.js (8; each new one fails before its fix). test:affected 60 files passed at each step.

## Live results (scratchpad probe qa/turnout3.js; NO=n fills n other bays)
- 2 bays filled (2f61b32 + a19e8eb): reached (8.3,-150), 0 town frames, 0 body contacts at 0 and 0.25 u margin, 0 page errors.
- All 6 filled: gives up in bay 'no-room-to-turn', 0 contacts. Yard numbers (sent): bays 7.0 u x 3.4 u apart, pickup 7.47x2.70 u, turnR 4.63, side gap to the boat trailer 0.93 u, end gap to the next column 1.6 u (0.16 u trailer to trailer), clear radius at the bay 2.28 u against 5.98 (loop) / 5.09 (3-point). The buildings machine owns the yard layout.

## Item 2: no-snap reruns on a local trial (scratchpad/trial, not pushed)
Trial = vehicles2 + no-snap 5b49a2a + blender-vehicles + cherry-picks b1f4261, 58fb502 (TOWN_ZONE, pit at (0,-35)).
Conflicts: vehicles.js driveVehicle (kept vehicles2's posed drive; its 600 s / 40 s no-progress wait covers no-snap's keloWalkTo), welding.js comment (ours), GEMINI.md (ours).
- Run 1 (before cherry-picks, harness dig (12,-14) in town): haul 0, vehicle disposed false, page errors none.
- Run 2: harness dig moved to (-20,-42) (18.7 u from any obstacle, grade 0.036, 21 u from the pit); machines start at ex (-14,-40), truck (-10,-45); Kelo at (-16,-38). Harness change pushed: qa-tools 2688958.
- Run 2 result: vehicle disposed TRUE (was false), page errors none. haul STILL 0: dirtDisposed 0, speech "I can't find a way through there, so I'll stop here." (a walkGiveUp while walking), page errors none. TRACED (scratchpad qa/haultrace.js, same setup, trial build): the walk to the excavator, the drive to the dig, the walk to the truck and the drive to the pile all worked; 'Loading dirt into the dump truck' at 597 s. At 665 s, while he was still riding the truck (state.riding set), moodTitle became 'NetNode Internet Cafe' and the route goal became (1.3, 6.4), in town. drvFindPath refused it (found false, 'blocked'), then walkBlocked why 'no-path', and haulDirt returned 0. Some other routine set state.targetPos during the haul. Next: find who calls the NetNode visit (customPlaceName / TOWN_LOCATIONS netnode) while haulDirt holds the truck. The harness sets isPracticing=true, and haulDirt may not hold isBusy across the load-to-pit gap. Check against main too (it may be no-snap or the trial only).

## Next
1. Fix the haul hijack (see run 2: a NetNode visit took over the target in mid-haul), then rerun haul on the trial.
2. Pit/haul (old item 2): 4 loads tipped, disposed true, excavator by low-loader.
3. Old items: long tracked moves by low-loader, quarry plant setup, deck widths, forklift charger pose.
