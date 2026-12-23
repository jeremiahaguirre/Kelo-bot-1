Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Solid moves #2 (2026-12-23), branch fix/solid-moves
Holds trial/sixtyfifth 4770c749 and fix/solid-vehicles b847b4f. Commit as jeremiahaguirre, no AI lines, no force-push, only this branch.
Owners: js/scriptmoves.js, js/roads.js, js/farmhaul.js ours. Others as in GEMINI.md; Workshop #24 agreed to the garage hall's changes below; Driving #29 was told of the one line in js/vehiclesolid.js (vsMoversNear: a curtain counts from where it hangs, wsDrop).
## Done
- Trees (js/blasting.js, smAhead): another trunk close by: the blade takes the tree up to 14 degrees off its middle or shoves it less far; the tree goes over about its foot and on before the blade, never through the dozer.
- Garage hall: on this branch NOTHING got in before (its own curtain was a wall) and the job ran with the truck outside. Now: smDoors opens the doors of its route to the last check only (to planners and others a shut door stays a wall); door 7.0 x 7.4 u (4.4 x 4.6 m, was 3.6 x 3.9: wrecker, grader, mixer went through the frame); the column lifts stand clear and are rolled to the wheels (hallColumnsRoll); bay 1's lane beside what stands there (smLane); wheels stand on the four-post's runways (hallRunwayRise); a drive in that is stopped ends with no work done and the vehicle taken home.
- E-scooter: ridden to behind its dock, wheeled in by hand (scooterWheelIn), onto its stand (scooterRollOn). Its front wheel stood in the post: dock z 5.15, post 4.15.
- Livestock hauler (js/farmhaul.js): waits 3 u short of vehicles and people (farmHaulFree), is solid to the others (end of scriptmoves.js), is slowed down for, lies along the slope; what he left in its way he drives aside first (smMakeWay); held 5 minutes: it is left standing and goes when nobody looks.
- Park Lane 0.7 u further from the hangar (it had 2.25 u to a doorway pillar). An old save's vehicle on the LA rails is re-parked on load. The train itself never comes to the level crossing (it stops 20 u short), nothing to do there.
- Checker: parts m11 to m15 trees, m3 boats, m4a to m4j hall, m5 hitch, m6 dock, m7 hauler; each answers "false:" when the thing is not done. solid-page.js measures the hauler too; sheets up to 6.1 cm are ground.
## Numbers
One run a part, the same checker: 22 parts (m11 to m15, m3, m4a to m4i, m5a, m5b, m6a, m6b, m7a, m7c, v9), steps done and vehicles' seconds in things.
- main 74fadfe1: 24 of 27 done, vehicles 57.4 s in 61 events, he 76.2 s. (Its v9 did not start: he was not free. Its two rides to the dock end 1 to 3 u beside it.)
- branch: 27 of 27 done, vehicles 0.4 s in 1 event (the pickup's own trailer in the hall, m4f), he 16.7 s (most of it 7 cm at the pickup's side while he stands by it). m4d and m7c were run again after the last repairs.
- Old save of main loads, 0 page errors, progress kept. Smoke: 161 models, 0 page errors, 0 local 4xx.
## Open
- Combine harvester: he cannot reach its cab on foot (also m4j), nor the grain truck's from the +z side: Driving #29 told. The 4WD tractor (7.15 u wide) fits no bay of the hall.
- Farm, js/farmland.js (its machine's session is closed, told to the coordinator): on foot from town he can get caught in the fence line at the east gate, (320, -19), going for the latch at (318, -18); the west lane falls 10 u in the last 30 before its gate and bends 53 degrees at it, so the 22 u rig goes into slope and fence there (m7b, not in the numbers).
- Not begun: js/lowloader.js telescope pull-out, js/earthworks.js excavatorCycle (boom swings through what stands there). A list of narrow places with reservations: not needed for what moves today (his one vehicle, the hauler; m7c head on: both arrive).
- Plant loop's legs: 8.25 u wide between what stands there, the widest truck 5.2: left as it is.
## Commands
npm run build:site; copy _site to a NEW folder; SITE=<it> LOG=1 JOBS=4 node scripts/solid-check.cjs m4a,m4b out.json
