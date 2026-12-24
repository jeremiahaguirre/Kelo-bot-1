Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #40 (2026-12-24), branch fix/solid-vehicles10 (fix/solid-vehicles9 + main c7fcce53 + trial/eightysixth da5d8f7c)
Played on High. "Joined" = on the build with trial/eightysixth in it. Own cases: day 200, no landmarks, no LA, unless it says so.
## Done
1. BUG-471. The lane north of the Workshop is a dead end for the rig: a plant stands across its far mouth. js/lowloader.js articWayJob searches the whole way forward, tractor and trailer, coarse first, then fine; articWholeWay uses it where the old ways would not take all of the rig there; no way ahead: straight back first, 40 u at most. llCarryRun lets the load down where the rig can get in and out. The nose check in js/driving.js put a rig's nose 5.7 u too far ahead. Joined: bay to the pump 83 s; home from (72,-88.3) 85 s; the haul from (112,-43) to (72,-60) and home 281 s. From (68.5,-109.3) itself, already folded in the corner, there is still no way out: it does not get there any more.
2. BUG-472. Truck and fuel trailer planned together (js/fueldepot.js fuelTowWay, fuelTowSpots); hitching is tried a second time from open ground. Joined: paver fuelled by the pickup once, by the dump truck from two starts. A drive is there only within 12 u of the place asked for (js/vehicles.js DRIVE_BESIDE) or half its length and 4 u. 12 is a choice: at (60,-20), in a building, live stands 9 to 10 u off and says yes.
3. BUG-457. The bike gives up at the passage, he walks on: 1.4 u from (-10,5), 24 s from (34,12), 60 s from its bay (every landmark; before the join).
4. BUG-337. The excavator goes on the low-loader (js/trips.js planLowloaderTrip); none in the fleet: he asks for one (v12); no room to turn, the meadow: he says so. To (60,-60) and home: 976 s before the join; joined, cut by the probe at 999 s with the rig home and the excavator on its last metres.
5. BUG-267, the boom. The arm jumped from pose to pose; now it swings, looks before each step, lifts over the tray, and goes round the other way where a wall is. The truck stands side on. Joined, staged quarry load: three buckets, 0 touches of arm and truck, on to the crusher.
## Not cured
- BUG-470 did not come back: 156 walks here, 48 on main, every landmark, seed 7. Nothing changed for it. js/scene.js not touched, so nothing for Speed #1.
## Table: 28 parts, every landmark, seed 7, one run each, live main c7fcce53 against 00417dcc (joined)
| | steps finished | vehicles in things | he in things | page errors |
|---|---|---|---|---|
| no LA | 54 / 54 | 7.0 / 6.9 s | 2.1 / 3.5 s | 0 / 0 |
| LA | 51 / 50 | 6.6 / 6.1 s | 2.0 / 3.4 s | 0 / 0 |
- Then said no, standing where live stands: pickup, dump truck, tractor at (60,-20). With the 12 u limit played again (drive1, v1b, v4c): yes. Still no: LA, drive1, pickup to (72,-100), 12 s; how far off was not read.
- v12 counts as lost: live hitches the lowboy, turns back after 186 s; here he asks for a low-loader.
- Won: pickup, dump truck, wrecker and bike home (no LA); with LA the grader to (20,-140) instead of the wrecker home, which live does too.
- He, 1.4 s more: in the mixer 0.97 s, 17.8 cm (drive2): the same on trial/eightysixth da5d8f7c, not from here.
- No on both: v4b, v7 with LA (haul refused after 2 to 3 s), v6 with LA (tow-failed), mixer and wrecker to (30,-8), v18. The wrecker is in things 5.6 s of the 6.9 (v2b, up to 111 cm, about (31..41,-13..-3)); live 5.9.
## Open
1. That wrecker, and v6 and v7 with LA: not looked into.
2. haulDirt (js/vehicles.js) uses the new arm: not played. The quarry face within 9 u of the dig is not asked about.
3. After an unload the ramps stay down when the machine stands between him and the levers; they go up before the rig drives home (llRampsUp).
4. The rig stands still while it plans: 1 to 7 s of game seen. Frame time not measured.
## Tests
d51e7942, against da5d8f7c: 189 of 189 affected test files pass. v7 (hauled, 468 s) and v9 (fuel trailer, 296 s; live 197 s) finish on it too, no LA. NOT run: npm test whole, build:web, an old save in the browser.
## Tools (folder fix-solid-vehicles10)
Setup as in fix-solid-vehicles9.md. pump1 (rig-pump alone after home.js keeps its HOME), home, unload, trip3: the rig; bow, bowp: the fuel trailer; boom2: the quarry load with notes; bike, w2 to w4: BUG-457, 470. Hold state.isPracticing in a probe, or his own parking takes over. solid-high.cjs = scripts/solid-check.cjs with fix-solid-vehicles9/solid-check-high.diff; it has --compare.
