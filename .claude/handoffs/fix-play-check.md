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
