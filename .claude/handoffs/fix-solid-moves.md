Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Solid moves #2 (2026-12-23), branch fix/solid-moves
Holds trial/sixtyeighth 0d5b6863, the newest fix/solid-vehicles and main (2026-12-23 02:00 UTC). Commit as jeremiahaguirre, no AI lines, no force-push, only this branch.
Owners: js/scriptmoves.js, js/roads.js, js/farmhaul.js ours. Others as in GEMINI.md; Workshop #24 agreed to the garage hall's changes below; Driving #29 was told of the one line in js/vehiclesolid.js (vsMoversNear: a curtain counts from where it hangs, wsDrop).
## Done
- Trees (js/blasting.js, smAhead): another trunk close by: the blade takes the tree up to 14 degrees off its middle or shoves it less far; the tree goes over about its foot and on before the blade, never through the dozer.
- Garage hall: on this branch NOTHING got in before (its own curtain was a wall) and the job ran with the truck outside. Now: a roll-up curtain counts as it hangs (js/vehiclesolid.js vsLowEdge, Driving #29); door 7.0 x 7.4 u (4.4 x 4.6 m, was 3.6 x 3.9: wrecker, grader, mixer went through the frame); the column lifts stand clear and are rolled to the wheels (hallColumnsRoll); bay 1's lane beside what stands there (smLane); wheels stand on the four-post's runways (hallRunwayRise); a drive in that is stopped ends with no work done and the vehicle taken home.
- E-scooter: ridden to behind its dock, wheeled in by hand (scooterWheelIn), onto its stand (scooterRollOn). Its front wheel stood in the post: dock z 5.15, post 4.15.
- Livestock hauler (js/farmhaul.js): waits 3 u short of vehicles and people (farmHaulFree), is solid to the others (end of scriptmoves.js), is slowed down for, lies along the slope; what he left in its way he drives aside first (smMakeWay); held 5 minutes: it is left standing and goes when nobody looks.
- Park Lane 0.7 u further from the hangar (it had 2.25 u to a doorway pillar). An old save's vehicle on the LA rails is re-parked on load. The train itself never comes to the level crossing (it stops 20 u short), nothing to do there.
- Checker: parts m11 to m15 trees, m3 boats, m4a to m4j hall, m5 hitch, m6 dock, m7 hauler; each answers "false:" when the thing is not done. solid-page.js measures the hauler too; sheets up to 6.1 cm are ground.
## Numbers
One run a part, the same checker (merged one of fix/solid-vehicles bd39287d) on both, 2026-12-23: 25 parts (m11 to m15, m3, m4a to m4j, m5a, m5b, m6a, m6b, m7a, m7c, v6, v9, v10), 32 steps.
- main eb2928ac: 30 of 32 done (its two rides home end beside the dock), vehicles 89.5 s in things in 54 events, he 31.2 s.
- branch 57e0ebb8: 32 of 32 done, vehicles 0.5 s in 5 events (0.4 s of it the pickup in its own trailer's tongue in the hall, m4f, on main too), he 0.4 s.
- Gates on a clean checkout of e99eb663: 3443 of 3443 tests, 0 skipped; site and mobile bundles build; smoke 161 models, 0 page errors, 0 local 4xx; an old save of main loads, progress kept, 0 page errors. Seven parts run again on it (m11, m4c, m4g, m5a, m6a, m7a, m7c): all done, vehicles 0 s.
- Frame, JS only, software machine, medians: balanced standing 14.6 ms (main 12.1), driving 14.1 (12.6); level with fix/solid-vehicles (14.3 standing against 13.6 here), so the cost is there before this branch. Low: level with fix/solid-vehicles, not compared with main. High not measured.
- Pictures: rear door and sign, bay 3's door, the dock seen; the hall's whole front not seen (the picture script does not draw it, on main neither).
## Open
- The 4WD tractor (7.15 u wide) fits no bay of the hall.
- Farm, js/farmland.js (its machine's session is closed, told to the coordinator): on foot from town he can get caught in the fence line at the east gate, (320, -19), going for the latch at (318, -18); the west lane falls 10 u in the last 30 before its gate and bends 53 degrees at it, so the 22 u rig goes into slope and fence there (m7b, not in the numbers).
- Not begun: js/lowloader.js telescope pull-out, js/earthworks.js excavatorCycle (boom swings through what stands there). A list of narrow places with reservations: not needed for what moves today (his one vehicle, the hauler; m7c head on: both arrive).
- Plant loop's legs: 8.25 u wide between what stands there, the widest truck 5.2: left as it is.
## Commands
npm run build:site; copy _site to a NEW folder; SITE=<it> LOG=1 JOBS=4 node scripts/solid-check.cjs m4a,m4b out.json
