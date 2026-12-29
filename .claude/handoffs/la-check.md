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

## LA check #2 (from 98b2f937)
| point | state |
|---|---|
| A Places | DONE. The look point sank to the ground as the flight landed (js/explore.js exploreHighAt cures it); EXPLORE_LA_VIEWS has a view for every place that needed one. All 33 looked at (places-after.jpg, places-stands.jpg). A palm trunk stays before part of Pacific Motors' and the bank's fronts, not over sign or door. The three pier stands' name boards moved up on the roof's edge |
| B surf | DONE. Big-wave day (laSurfBig, 0.6 of the range up): weight 4, he walks to find a surf shop and it counts as found there; after that 0.2 for the day. 10 of 10 big-wave seeds (before: 0 of 2). Seed 6 with real surfing, whole; 1 real but stopped in an office shift; the other eight with one wave only, seed 5 stopped after its third thing. The 0.2 is tested, not replayed |
| B others | Only found places are chosen: on ten first visits never the penthouse (weight 0 until bought), Sky Lounge, Motors, home, electronics and souvenir shops, arcade, coaster, ice cream, cafe, food stalls. Not changed, the coordinator decides. No cinema exists in LA |
| C 5 feet | No fault: against the pavement as DRAWN 0.000 u in the middle, 0.033 at most in a step, the same at home (feet.js) |
| C 6 walks | 2 of 7507 frames on the road, both at a kerb |
| D | Motors' lounge played; "Leaving ..." on the card after rides, cafe, park, office, Motors (seen for Motors, office); clear lemonade cup with straw; mint cup on the table with a wooden spoon (spoon at his mouth not seen from near). Food trucks in the park: about 30 lines (laSnack is the pattern, W.parkTrucks has the windows) and models for salad and crepe |
Told to the coordinator: the lounge chair is faded under him (js/followcam.js, not ours); office shifts of 45 to 120 game minutes, up to an hour of play.
Seen for part G: the pier stands and food stalls are closed white boxes, no serving hatch, nobody inside.
Scenes new: days.js (what he chooses; put `const BIG = 1;` before it), views.js (VIEWS side by side), geo.js, feet.js, motors.js, eat-cups.js. TRAP: run.sh plays _site; for another build PLAY="--site <dir>". A day takes 4 to 10 minutes real, surfing runs near real time.

## LA check #3 (from 9d334fe92)
| point | state |
|---|---|
| 1 times | DONE, played (times.js; numbers in docs/JOB_TIMES.md). Office 7.7 with its walks, one a day (state.la.officeDay), old half shift ended first. Surf 21 -> 12.6 from the shop's door in to the door out, 10 of it from the door with the board till it is back; usually ONE wave a rental for a beginner now (a second did not fit in 10), he jogs to the water (LA_JOG). Swim 11.2 -> 5.9, bike 8.8 -> 7.8, studio day 16.5 |
| 2 strolls | DONE: laDoHere after the find, a look round where there is nothing to do (gate, stage 2, costume, plaza, bridge ...); never two things running at one place |
| 3 penthouse | DONE by his own choice (penthouse.js): goal 2 s after the money, train, tower, bought, sign off, plate on, visited again the same day. New: he sleeps in its bed (bed.js, penthouse-bed.jpg; first visit, tired or night). After a reload still his (buy.js, after.js). His shops: Casa Luz found and chosen by himself; what he buys goes home (whole days). No shop of his own exists in LA |
| 4 signs | DONE (signs-before.jpg, signs-after.jpg). Cause of the dark posters: a sign with day glow 0 had no glow at all, so it never lit at night |
Read, not played, not ours: wakeBed (js/kelo-clips.js keloBedPose) puts him by HOUSE.bedLie, his bed in town; the farmhouse bed uses the same act 'sleep' (js/farmhouselife.js farmLifeLie), so getting up there may show him in town for 5.6 s.
TRAP: run.sh from the repository's root only (--site is relative).

### NEXT for LA check #3, in this order (the coordinator's decisions of 2026-12-29 02:53 UTC; nothing of 1 to 5 is begun)
NOT READY: no sha for the join. Tip: 63 of 63 in tests/la-check and la-life; the other LA, camera, bundle-load and guard-names tests passed in the run before (462 of 464, the two cured since). Smoke, whole affected list, both builds as a gate, old save and frame times: not run.
1. OFFICE SHIFT: 5 to 7 game minutes in all (now 45 to 120), same steps and pay, at most ONE a day; a shift saved half done in an old save (state.la.shift: job, step, ms done) ends properly. js/ladowntown.js LA_OFFICE_JOBS, laOfficeShift, laAddActivity 'officeTower' (surf's day mark laState().surfDay is a pattern for once a day). js/jobtimes.js la.office.shift. Then a list of the other LA things over about 6 game minutes. From the table in js/jobtimes.js (minutes, read, not timed): studio day 4 hours, surf 30, penthouse visit 30 and rest 30, Sky Lounge 30, swim 20, cafe meal 20, park 15, audition 15, costume 15, penthouse viewing 15, test drive 15, shop 10, coffee 10, stall meal 10, wheel 10, arcade 10, Walk of Fame 10, pier stroll 10. (Played: coffee stood 281 to 287 s, lounge 153 s.)
2. STROLLS: one that finds a place ends with doing something there; not the same place twice running. js/lalife.js: activity 'stroll' and laDoHere (does what a place offers; used after an asked Kuber).
3. PENTHOUSE. Jeremiah: "Kelo should be able to choose in the proper pipeline the la loft himself no button". Play it once with enough money, from the wish to living there (sign, saving, buying, lift, sleeping there). Read only: js/lapenthouse.js has a goal in js/goals.js with a boost once the money is saved, and its LA activity has weight 0, so it is bought only through that goal. Whether it works in play is NOT checked. The same question for his home shop in LA.
4. SIGNS dark on dark: PACIFIC SAVINGS BANK (js/ladowntown.js:1046), CAFE SOLANA (js/ladowntown.js:1072; coloured light on brown there, yet dark in the picture), KELO AND THE STARS (js/lastudio.js:863). Readable by day and by night, in the style of the good ones; look at both.
5. E: both whole days, seeds 7 and 23, on that code, EVERY sheet looked at (started once on 1e0d024 and stopped by me while loading: nothing seen). Cards "Leaving ..." and the wooden spoon at his mouth from near are still to be seen. PLAY="--site <dir> --sight" run.sh <out> day 5000 20 480x300 balanced 9 7, and day-surf ... 23.
6. F: closing checks, frame times beside trial/update4c 42d5e53; then READY with the sha. After READY: food trucks he can buy at, with Blender models; then G.

## LA check #1: State at the handoff (LA check #1 stops here at about 200k context)
NOT READY: name no sha for the join yet. Tests at the tip: tests/la-check.test.js 6 of 6. All LA and chat tests 436 of 436 ran before the last two small edits (laPlaceSaid in the "already on its way" answer; the root beer float drunk, not eaten); neither edit has been played.

### Part 2: both days played once, on the build BEFORE the cures below (day-seed7.txt, day-seed23.txt)
0 page errors both; train in, LA, train home, $300 -> $300 (seed 7) and $278.50 (seed 23, five entries, right); bag empty, nothing unstored after 5 minutes at home. Of the 27 sheets only two were LOOKED AT (day-motors.jpg, day-surf-pier.jpg). Finds, worst first:
1. He never ate or drank: the food went into his bag. CURED (laEatIt, js/latrip.js), scene eat.js: all five places paid once, bag 0 more, hands empty after, food or water up where it was not already full, 0.10 to 0.16 u from his mouth. Bites seen in pictures: tacos and ice cream (eating.jpg). Pretzel, lemonade, coffee: numbers only.
2. An asked Kuber left him at the door and he did nothing there. CURED (laDoHere): at the bank he goes on to its machine, on the pier on to the deck. Played.
3. Pacific Motors' lounge 152 s and at once again 150 s, card "At Pacific Motors", "Nice dash" from a chair. Cure written (card, words, never the same twice running), NOT PLAYED.
4. Seed 23 was a big-wave day and he never surfed: places he has not found yet are left out of his choice (laPickActivity, hasLa), and he had not found the surf shop. Not cured. The surf weather day still has to be shown.
5. Carousel at 792 to 810 s (seed 23): his horse is faded and its harness and bits hang in the air; Ferris wheel 846 to 855 s: the gondola faded, bench left. Follow camera fading, js/followcam.js, not ours: told to the coordinator.
6. Small: 78 s on "At the Pier Lemonade Stand" (old build); the lemonade comes in a dark blue mug; the coffee card stays on while he walks off.
--sight: his head hidden 128 s (seed 7) and 226 s (seed 23), 80 and 178 s of it inside the Kuber; "energy NaN" is my script's fault.

### The coordinator's six points
2 and 3: cured and played (uber-walk, uber-shop). 4: people are never faded (isSkinnedMesh left out, js/followcam.js:1031, 1098); with Camera and cards #5. My try-on pictures after the purchase are NOT the follow camera's.
OPEN: 1 (Places: office tower and Sky Lounge must show the tower, park and bank a palm across, Motors' sign cut, lemonade stand cut at the top; then sheets of all 33, scene places.js, --every 4, looked at one by one), 5 (4.7 cm under his feet: home beside LA, Classic), 6 (scene walks.js on the final code).

### Next, in this order
Points 1, 5, 6; surf (4 above); both days again on the final code (scenes day, day-surf; run.sh with PLAY="--sight"; about 8 minutes together), EVERY sheet looked at; then affected tests, bundle-load, guard-names, smoke, both builds, live's save made in LA, frame times street and beach High and Low beside the trial; the sha to the coordinator.
Part 3: not begun but for the master sheet; known already: the park's food trucks are scenery, he cannot buy there. Parts 4 and 5: not begun.
Traps: never tests while a browser plays; build with KELO_SITE_DIR=<dir> while a run uses _site; W.traffic cars stand in LA's own coordinates (add LA_ORIGIN); run.sh prints the asked length, not the played one.
