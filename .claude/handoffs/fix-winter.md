Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/winter (Winter #2). SENT FOR THE TRIAL: 72c1ff55 (full gates 3074/3074, winter old save ok). Everything after it is BUG-210, NOT READY: do not take the head. Main now holds 73baec50 (trial/fiftieth, 25c5644d): merge origin/main before the next full gates. Ways on foot #1 does BUG-211 and will write one line about deep snow and snowshoes.

Done
- 72c1ff55: hallFloorAt guard. 66f24b3c failed 2 tests (kelo-feet-surface) without it.
- BUG-210, first part: js/snowgear.js (state.snowGear: where each pair is), model items/snow-gear.glb (left, right, poles as nodes). What is on his feet counts, not what he owns (js/seasons.js snowWorn). Others wait while he sees to them (snowGearBusy: waitForArrival, choreGo). Off the Storehouse shelves (storeShelfOwned).
- Seen live, snowshoes, 0 page errors: takes them from the wall by his door, lays them down, steps on, kneels, walks on the snow (0 s wading), takes them off at the Post Office, stands them by the wall. Old winter save loads on it (0 page errors).
- Tests: the last test:affected had 1 failure (guard-names: a name I had made up), fixed; then snowgear, guard-names, bundle-load 7/7. test:affected NOT rerun since, full npm test not run on the head.

BUG-210, faults measured (gear.cjs), in order
1. Hands: at most 57 cm from the shoe, wanted 20 (gearHandsOn, pose 'strap_low' = clip 'strap'). Kneeling, his palms were still about 0.4 u over the ground.
2. A root step of 92.6 cm in one frame in the last run (67 and 31 before): cause not found. The script itself moves him to the door at the start: rule that out first.
3. Skis: never put on. With skis alone he waded 17 s to the Post Office (gearWatch, the rule A.deep < A.len * 0.7). Their stride (feet sliding: js/kelo-ik.js with both feet planted and lockXZ off) and the poles are not seen live.
4. Written, never run: on a vehicle (gearVehSpot), out of it again, across his back on a bike or a long bare stretch, a new pair carried home (gearBringHome), fetching a pair left at another door.
5. Not written: hands full at a door (jobToolDown / keloHandoffSwap can set the thing down and take it again); snowGearOffFirst has no callers (wanted: tripWalk, vehClimbIn, driveVehicleRun, skating in js/weather.js, the LA train), so a ride or an indoor trip may start with them on; prints shaped like the shoe.
6. Spots by the wall come from colliders (gearWallSpot): (13.8, 5.5) at the Post Office not looked at. No picture of any of it yet: drawing was too slow beside other runs; run gear.cjs with a shots folder ALONE.
7. Time: on about 9 s, off about 12 s real. Frame time of gearFrame and gearAhead not measured (all graphics levels).

Then, not started: points 3 to 5 of the task
- Live in winter: shopping, deliveries, drives, bare hands and winter clothes (ask Skins #3 first).
- Every roofed place dry (hangar, north floors, VS-3 bay live, greenhouse, Post Office, cafe, NetNode, boathouse, museum, farm); Ways on foot #1 (session_014qc4kKFsfHyHMaYzXA8jRP): planner and ice agree. Not contacted yet.
- One whole winter day on the final build, merge the trial named by the coordinator, full gates, old saves (summer; deep snow with snowshoes), READY.
Open: standing still in deep snow he is on top of it (js/scene.js standing branches), walking he sinks 28 cm.

Commands (npm ci, npm run build:site first; each about 1 to 2 min)
- Gear: [DBG=1] node .claude/handoffs/fix-winter/gear.cjs $PWD/_site snowshoes|skis [shots folder]
- Feet: ONLY=house,cafe node .claude/handoffs/fix-winter/feet.cjs $PWD/_site   Legs: node .claude/handoffs/fix-winter/day.cjs $PWD/_site eat|work|north|snow|sleep|free [ms]
- Saves: [SUMMER=1] node .claude/handoffs/fix-winter/oldsave.cjs <main's _site> $PWD/_site
- Model: Blender's Python needs numpy<2 (cp312) on PYTHONPATH: blender -b --python-use-system-env -P tools/blender/items/models/snow-gear.py
