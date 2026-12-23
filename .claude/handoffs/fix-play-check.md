# fix/play-check3 (Play check #4) -> next machine: the farm tools go on and off square (BUG-380, 412, 420; plant lost)

State: no cure in js. js/farm.js and js/farm2.js are the trial's (eightyfourth ae0a7ad merged in). Everything else of this branch is on the trial already. Files: fix-play-check/tools-row/.

**One cause, measured:** farmAtCoupling (js/farm.js) ends with "near enough" (2.2 u, any heading) when farmRoundPath finds no square way. Then the tool jumps to its place, or to the hitch, in one step:
- set down: tiller 5.6 u 162 deg, mower 6.6 u 132 deg, tedder 5.1 u 90 deg (BUG-420), main 9.5 u 83 deg;
- hitched: spreader 7.6 u 127 deg, tractor crosswise at (338.8,-52.1) heading -0.64 (trial 54b44a8, Farm #11's save and wire.play.js).
- "Through the spreader, 2.4 m, 3 s" (BUG-412) NOT reproduced: the solid check of that run lists no contact. Home from cart or spreader he squeezes between the two (8 u apart), 1 to 2 squares touched.
- PLANT is lost at "returning the implement" (889 s on c9af7a6), same cause.

**Why no square way:** the stage 2 row (dm 78) has 6 m to the packing shed (dm 84) and hay shed (86). It is NOT the ditch, as I first reported. Tools 2.4 m apart. The west passage round the machine shed, between ditch and the farm tractor's bay, jams at (325,-85). The lane before the bins is shut at its east end by the dryer (dm 70 to 79) and its auger. The compact's bay [48, 96.2] is entered from the west only by 2.5 m beside the well.

**Tried (ten returns: tiller, planter, cultivator, digger, airblast, two starts each, tools-row/samp.sh):**
| Layout | Returns | Whole jobs |
|---|---|---|
| C: row dm 75.5 | no jump; 3 not brought back, 4 of 10 also parked | not played |
| E: also 3.3 m apart (7.6, 10.9, 14.2, 17.4) | no jump; 1 not back, 7 parked | not played |
| I: E + mower dm 75.5, airblast 76, bay [27, 99] | 10 of 10 back, square, parked | disc, seed true; till, plant, cultivate, dig, spray cannot leave the bay (orchard); feed cattle, mow lost |
| L: I with mower at 78, bay [27, 97], farm tractor's bay [11.5, 51.4] (row-L.patch) | not sampled | till 688, plant 678, cultivate 631 true; dig, spray lost on the return; disc, seed, mow, feed cattle lost at the start |
Feed cattle (766 s) and mow (500 s) are true on 3c44fd4 from the same start (fix/farm-work5's all-jobs-list.cjs).
Also no good: more runs along the lane in farmAtCoupling (tedder then fails), waypoints in farmPark, the coupled tool as an obstacle in farmPathClear (no change).

**Next:** 1. Layout I with the bay at [27, 97] and the mower at 78, farm tractor's bay as on the trial: never played as a whole, my best guess. 2. Then refuse a slant in farmAtCoupling: near enough only within 0.3 u and 10 degrees (coordinator), once every tool has a square way. 3. Cart and spreader: a way in from the north, or a place with room before it. 4. Hay tools: room.js finds no square way for rake, baler, square baler and bale wagon at 0 to 4 m; they need another place. 5. farm-tool-row.test.js is ready for layout I (limits 7.9 m, 3 m, bay 4 m: at [27, 97] the hay shed is 3 m off, adapt).
Always play the whole jobs (whole2.sh): ten good returns proved nothing for them. The planner's result depends on the load of the machine, so four pages at most.

Other open: keloWalkTime's tightest walks from far away not played; the pan blinked 39 times while cooking on the trial, not on main (fcamHands, Workshop's; also stove and gouge handle), not reported before now.

---
# fix/play-check2 (Play check #3), from trial/eightythird 11b092a; main compared: e0fcc1d

scripts/play-check.cjs: how to run it is in its first lines; `--site <main checkout>/_site` plays main. The --do scripts are in fix-play-check/. "One run" unless a number is given. #2's table of finds is in the history of this file.

Done (tests with each):
- BUG-306 and the farm gate (d371dbb; js/holds.js keloSeeingTo, keloDrivesUnderWay): a drive or flight counts from its first step (round before the flight, walk to the door), so nothing else begins; whoever waits for him to arrive waits while he sees to the farm gate or his snowshoes. Cause at the gate: the trip and the gate each set his target. Farm to station: 59 s; main still at the gate after 135 s. Helicopter (heli-trip.js; the winter one SNOW=true, NEW=["An e-scooter"], --day 20 --seed 12): 76 and 145 s before, 57 and 73 s now. How often on main: only drives begun with no busy flag; in 1300 s of free play on main every drive had one (almost all were the known fuel loop), so it hits flights asked for directly, not every trip.
- BUG-313 (js/followcam.js fcamEyesOn, js/look.js): Eyes in a building has its walls and roof, looked at in Workshop North floor 3 only; the same rule serves the Workshop, town rooms and LA shops (not looked at).
- BUG-315 (css/style.css): place name whole, emoji beside the title, small phone sideways has stick and buttons beside the card (the stick lay on Follow). Measured at 8 sizes 320 to 844 wide. The stick over a two-line title: not seen again on trial or main at rest.
- BUG-316 (js/procbrain.js, js/agent.js keloTopicName, js/goaltemplates.js): verbs that fit the subject, plans named as doing something.
- BUG-312 (js/followcam.js hid, FCAM_CORNER_S), main too: the view follows him round the corner of an LA house; finds-3.jpg.
- LA: the card says "Arriving in Los Angeles" once he is off the train.
- Vehicle ids (js/vehicles.js registerVehicle): two in one millisecond could share an id; machine-park.test.js failed 1 of 24 on the plain trial for it.

A, played with LA unlocked: railway both ways (18 s, 30 s), tour.js (14 walks on both sides, all arrived but two whose spot I had put inside something), farm to station, train there and part of the way home (he sat in the train, picture ends there), 1300 s in LA by himself, plant job (plant-job.js, LA locked).
B, played: one day and one night (High) with the calendar speeded up, eating, sleeping, PCB mill, glass bench to 2 min left, mowing, mail to the shelf. 0 page errors in all runs.

New finds, not cured:
| What | Owner |
|---|---|
| The card stays "Shutting the gate" all the way from the farm to the station: farmGateCross (js/farmland.js) should give the title back in its finally | Solid LA and farm |
| At the bank's machine in LA he stands 57 s under "Walking to the bank" (12110.7, 156.9) | LA |
| At the concrete plant he stands 135 s before a plain wall, arms down, while the card says weighing, mixing, loading (177, -84.3); main not compared | open |

Next: 1. The train home to the end (`--part latrain2`, --game 700). 2. North 4 (`north34`), solar panel (chores.js: "not ready", the kit must first hang on the wall), Post Office crate, hunger and sleep coming by themselves (needs do not follow the speeded-up calendar). 3. Eyes in the Workshop, town rooms, LA shops. 4. The plant job on main.
Beware: two browsers at most, no tests beside them; do not edit js while tests run.
