# fix/la-check (LA check #1)
Follow GEMINI.md sections 3 to 5. From trial/update4c 42d5e53. No pull request. Scenes and pictures: la-check/ (run.sh <out> <scene> <game s> <every s> [size] [level] [hour] [seed]; lib.js is put before each scene).

## Part 1, his list of 15 December: played through the Talk tab and the Places button
| point | was | now |
|---|---|---|
| a "call an Uber" on the way to the bank | the car stopped with a palm between him and its door, he stood 91 s, "the way is shut", bank given up | it stops where nothing stands before its door; at the bank after 138 s (uber-walk) |
| a on the pier | he said he would call one and sat 146 s, then walked: no car could serve the pier or the beach (14 places, dead ends) | he gets up, it fetches him from the last street it can drive on from (uber-pier-to-bank.jpg) |
| a "Uber to the pier" in a shop | "I don't know what uber means" | understood; he finishes up and goes (uber-shop-to-pier.jpg) |
| a on the train in | right already | "as soon as I'm out of the station", and he did |
| b Places | all 33 there, but bank, beach, plaza, Motors, backlot, office tower showed bare ground or a roof, Sound Stage 2 black (places-before.jpg) | each from its front (places-after.jpg) |
| c run, jump | "run to the bank" could call a Kuber by chance | on foot; jump 0.40 to 0.59 u high standing and running |
| d Sunset Threads | right already | Classic (jacket), Dragon, Sunflower (tee) bought and worn out; Taxi: hung back |
| e ten walks | the same line each time (0 to 1.5 u apart) | his own side of the pavement, 1.4 to 4.9 u apart; on the road 2 frames of 4489, both at a kerb's edge |
| f 21:00 | right already | the car ahead is lit, no beam (night-lamps.jpg) |
Tests: tests/la-check.test.js.
Not cured, seen: his lowest drawn point is 4.7 cm (0.047 u) under the pavement's height standing and walking (which part, and whether it is drawn over: not looked at); a passer-by stands in the shop's doorway when he comes out; on a long way he already runs, so "run" changes the pace only on short ones.

## Part 2, a whole day (running)
Scenes day.js (seed 7, from 9:30) and day-surf.js (seed 23, a day of big waves, from 10:00): `PLAY="--sight" run.sh <out> day 5000 9 400x260 balanced 9.5 7`.
- Found by reading: he never ate or drank in LA. At the food stalls, the pretzel and lemonade stands, the ice cream shop and the cafe the thing went into his bag and he said "Mmm". Cure: laEatIt (js/latrip.js), bite after bite at his mouth, the card says it. NOT PLAYED YET: scene eat.js. The two days above run on the build before it.

## The coordinator's six points on part 1 (29 December, 01:34 UTC)
1. Places views still wrong: lemonade stand (cured since? look), office tower and Sky Lounge (the tower itself is not to be seen), park and bank (a palm across), Motors (sign cut). Make sheets of all 33, look at each. EXPLORE_LA_VIEWS in js/explore.js, scene places.js, 4 s each.
2. The card says the word he was asked for ("the pier"): written (laSay, laPlaceSaid), test written, NOT RUN.
3. In a car to where he was going, he still does there what he went for; else something of the place's own: written (laDoHere, laLifeNow.meant), test written, NOT RUN, not played.
4. Passer-by between lens and him at Sunset Threads' door (scene try-on-ember, seed 7, 130.5 and 139.5 s, (11911.6,-198.1)): do people fade? Look in js/followcam.js (not ours), tell the coordinator.
5. 4.7 cm under his feet: measure at home too, Classic. The same there and not to be seen: note and leave.
6. Ten walks again on the final code.
## Finds of the first day so far (old build)
- Pacific Motors: 152 s standing at (12173.0,222.2) on "At Pacific Motors", then motors:lounge once more (seed 7, 316 to 503 s).
- Coordinator 01:38: nothing is joined before a tested sha is named. Passers-by before the lens are Camera and cards #5's now. After the eating cure: scene eat.js, all five places that sell food (stalls, pretzel, lemonade, ice cream, cafe; no theatre snacks): in his hand, to his mouth, gone, not in the bag, paid once, hunger up. Then both days again on the final code.
- For part 3: the park's food trucks (js/ladowntown.js:1211) are scenery, he cannot buy there.
