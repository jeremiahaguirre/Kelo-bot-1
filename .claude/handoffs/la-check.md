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
