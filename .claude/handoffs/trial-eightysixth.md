# trial/eightysixth, the third update (Update 3 #1, 2026-12-24)
Base trial/eightyfourth 45d19cf8. NOT live. No AI lines in commits; push only here.
## Joined, in this order
1. trial/eightythird 9cdbb785 (it takes ce952a98 drvWayRound out again; it came back, cured, with step 9).
2. fix/farm-work7 0d682f8d.
3. fix/world-looks2 1492b531 (brings fix/world-looks, fix/small-bugs5, 7e938e95, 356f0a8c). siteTileEdgeNormals is out, TOWN_SNOW_HEM is in.
4. Cherry-picked: 440ca336, 164eee5e. Already in: a15a782d (as 7ddadeb3). 1bd559a3 came with fix/solid-vehicles8.
5. fix/solid-vehicles8 458949e6. Clash js/solarwork.js: SOLAR_HOME_WAY kept, it holds the other side's two points and two before them.
6. fix/hands-items5 c1582a56. Clash js/vehicles.js: both cured BUG-363 (boats). Kept: fix/small-bugs5's BOAT_PUSH, boatDrawIn (tests/boat-push.test.js). Left out: e0f64e28's boatClose, the oars trailed along the hull. scripts/pop-check.cjs: small bugs' version.
7. fix/solid-world10 3a09d1fc.
Never in: b335b064, 710093b3 whole, vsMapFrame 0.25 / solidYardFrame.
8. fix/hands-items6 878a50f5. Clashes: js/skills.js (both named the vehicle he practises on: one skillNounFor, the scooter shares the bike's skill, old levels stay), js/farmmodels.js (the same rule twice for the grain truck, one kept).
9. fix/solid-vehicles9 26d8a416. js/driving.js is its whole file: git had silently dropped the one call of drvWayRound (part 1 had reverted it). Not for bike and scooter.
Join clash cured here: scripts/solid-check.cjs LEVEL asks levelOf (tests/graphics-level-names.test.js).
## Still to come
fix/solid-world11, fix/farm-work8, LA, speed; trial/eightyfifth last. The shas come from the coordinator.
10. origin/main c7fcce53 (part 1 live): notes and brain/growth.json only.
## Checked, all on game code 2b02ad41, High, one run each
- Affected tests against trial/eightyfourth: 3819 of 3819 (465 files). Smoke 164 models, 0 page errors. Old save of live main: loads, 0 page errors, LA, vehicle and planted edit kept (its wallet was 0, so money is not proven).
- Field job ted: true, 526 s, no tool jump. Boat trip: 3 of 3 steps, 0 touches, 283 s. Welding a steel stool (makerWeldRun): true, 701 s.
- A day by himself, calendar speeded up (1080 s): 0 page errors, 0 jumps; sheets looked at except 5 and 10 (at the desk by the log). His needs do not follow that calendar, he never went to bed in it. Bed played apart (meals-sleep.js): ate true 90 s, slept true 170 s, woke rested.
- BOWSER TRIP (v9): FAILS here, works live. fix/solid-vehicles8 with fix/hands-items5 (each alone is fine): trial-eightysixth/v9-why.md. Not cured, owners Hands and items #6 and Driving.
## Not run
npm test whole, build:web, LA, frame time, the other field jobs, the jobs of the garage hall.
## Tools
trial-eightysixth/trace-job-high.cjs: fix-farm-work7's trace-job on High (LEVEL). The welding job's key is do:makerWeldRun.
## BUG-473 cured (Update 3 #2, 2026-12-24)
- js/fueldepot.js fuelTowLineBeside: a stop counts only if he can walk from where he gets out to the nozzle and on to a filler the hose reaches (fuelFootWay, truck and trailer counted where they will stand) and the rig can be driven there (articRoute). Looked at again where it really stands (fuelFootWayNow), up to three places.
- Found on the way, all in the live game too: driveVehicle sends any stop on the runway's field to z -147 (runwayKeepOff), so the chosen line was never reached; the truck, just hitched, was held by its own trailer (vsNearNow kept from before; fuelTows clears it); no line was ever looked for east of x 86 (crusher). js/vehicles.js: with towArtic the planned line itself is driven (rigFollow).
- Played on High, one run each, 0 touches, 0 page errors: scripts/solid-check.cjs v9, v19, v20 (excavator in three places), v21 bulldozer, v22 jaw crusher, v23 grain truck on open ground.
- Not cured: the grain truck where it first parks, in the lane between the Workshops (24.8, -29.8): it fills the lane, no stop there. Live "does" it with the trailer drawn into the truck's body. In the game it drives to the pump by itself.
- Changed above line 340 of js/fueldepot.js too: fuelTows (hitched/unhitched).
## Next
- Join, shas from the coordinator: solid-world11, farm-work8, hands-items7, solid-vehicles10, fix/la-boards, fix/speed-last, last trial/eightyfifth. After each: node --check, nearest tests, push. Then test:affected once, smoke, an old save of live main with money, one play each of bowser trip, field job, boat trip, welding job. No full npm test.
