# Quarry shift #2 and #3 (2026-12-28), branch fix/quarry-shift2 (holds fix/whole-roads 4cebda3f and trial/update4c f871ad72). No PR. NOT live
## The shift as it is
- Drill (#2): js/quarrydrill.js, tools/blender/vehicles/rockdrill.py. Parked by the foot of the bench road, QD_PARK (-178,-252), 35 m and more from the shot; the explosives magazine on the way, QUARRY_MAGAZINE (-160,-266). Its place goes into the save as it goes.
- The lowest bench is drilled, shot and dug (BUG-601): quarryShotReach / quarryShotFace (js/quarry.js), at most 40 u from the pit's mouth; the bench road stays standing as the pit grows past it. The rock comes down with the shot (js/shotrock.js). The face does NOT wander back: every shift shoots the same place. The notch closes only between shifts with him, the camera and its view away (quarryFaceSeen, Q.notch); still open, the drill keeps 2 u clear of it (quarryNotchBy).
- Crusher (BUG-597): js/quarryramp.js, tools/blender/vehicles/quarryramp.py (concrete blocks, 2.75 m up, 15 %). The truck drives to the ramp's foot, backs up between the walls (tripReverse with a planned way and its own look-out), tips into the hopper, drives down. Never nose first: not at the foot, the shift waits and tries again. Rock level: shotRockLevel. Old saves: a truck where the ramp is stands at its foot (quarryRampClear).
- BUG-598: the quarry's ground tiles stay fine to 300 u (js/scene.js siteTileSheer), soil on steep ground is laid from three sides (js/realism.js), the shot's notch is drawn in the valley too (js/blasting.js blastValleyRedraw; it was only in the reckoned ground). BUG-599: the arch is the old adit of js/nextgen-world.js, set into the rock with a lining. BUG-592: FOLIAGE_DEEP_LIGHT, floor and low boughs deep in a wood. BUG-596: kneelOver.
## Played (High, face 4; own clock)
- Two shifts in a row, each true, 0 page errors: seed 7 no LA 2107 and 1502 s; seed 11 with LA 2132 and 1508 s (train to LA held back, he took it while the crusher ran). Update 4 without the drill: 1986 to 2081 and 1272 to 1290.
- Rig fetched, row drilled, rig back, magazine, holes charged: 392 s = 13.1 game min (was 15.1); drilling 5.0 of them. The coordinator's aim of 10 to 11 is NOT reached.
- Reload in the middle of drilling, charging, loading, tipping: shift ends true each time. Live saves: from the middle of the drilling, and from after the blast (live gives up there, "machine out of reach"): shift ends true. A live save loaded or hauling could not be made: live does not get that far without LA either in this play.
- Touches beside live (shift alone): he 0.6 s (live 7.8 s), vehicles 0. All affected tests (444 files, base trial/update4c), smoke, build:site, build:web pass.
- A road blast's one charge: he kneels, played once.
- Frame time with the quarry open (perf-quarry.cjs, against trial/update4c), High: 11.7 % slower before the parked drill was joined (51 more draws, 30 of them the drill, now 8). After it: being measured, NOT known yet; the limit is 2 %. The plain "quarry" area, unopened: 1.0, -1.5 and 0.1 %.
## Machines moving with nobody in them (quarry, farm fields and orchard, plants, forklift, a road job up to the paving, a bulldozer haul)
- low-loader jobs: excavator's boom, stick and bucket about 3.3 s as it is made ready to go on and off (js/lowloader.js llHaulPose).
- combine: auger 2.9 s as the grain cart is loaded, 2.9 s as he drives off, 1.1 s putting it away.
- mixer: the drum turns whenever it holds concrete, him away or not (45 s being loaded, 450 s pouring headwalls, on through other jobs).
- grader and dozer: the blade 0.3 to 2.4 s with him beside it, getting in or out. The low-loader's ramps: he is at the levers.
- Forklift: he is in it all along. None in the quarry or the plants but the mixer's drum.
- Not looked at: paving and paint of a road (the bitumen heats by itself, my play did not wait), farmland and farm building jobs to their end.
## Open
- BUG-600 (road base in the truck, js/roadworks.js 1033, 1564): Driving #66. BUG-594 not looked at.
- Found, no number: the gloves by the crusher can't be reached from some places ("gloves: no way to quarry", once); the shot's dust is a few brown balls and small for a blast; the follow camera fades the dump truck while the excavator loads it; the ground a shift lays bare grows at the pit's far end when it ends (as in live).
- Snow, Balanced and Low were not played as whole shifts.
## Tools (fix-quarry-shift3/)
Put them in <scratch>/t after trial-update4/setup.sh, SCRATCH is your scratchpad. boot.cjs <site> <out> <script>: shift.js (OPT shifts, every, stay), hz.js (loading to crusher), sheet.js (shift.jpg), kn.js (road blast), rd.js (road job), dr.js, bl2.js, d3c.js. reload.cjs <site> <site> <phase> <out>. all-jobs-aud.cjs: scripts/all-jobs.cjs with who moves with nobody in it. perf-quarry.cjs: perf-same with the quarry open (the plain "quarry" area is an unopened one). Pictures from another place than the game's own camera need KELO_CHUNKS_OFF, or things vanish.
