# fix/la-check (LA check #1)
Follow GEMINI.md sections 3 to 5. From trial/update4c 42d5e53. No pull request. Scenes and pictures: la-check/ (run.sh <out> <scene> <game s> <every s> [size] [level] [hour] [seed]; lib.js is put before each scene).

## LA check #4 (branch fix/la-check2, from fix/la-check 47f4a258d)
| point | state |
|---|---|
| 1 tables | DONE. tools/blender/buildings/la_tables.py: picnic table (top 0.762 m, bench 0.457 m) and round cafe table (0.75 m); the old ones were 0.53 m high. js/lacoast.js laTables (one drawing a place, LA_TABLE has the sizes), js/latrip.js laTableSeat: down on the bench's open end or beside the chair, round on it, legs in under the top, hands over it (LA_BITE); laChairAt; laEatIt takes `table`. The table never fades while he sits at it (fcamKeep). Scenes tables.js (WHICH), own-view.js (the game's lens), seat-size.js (where his knees and hands are) |
| 2 hatches | DONE. laHatchLight (js/lacoast.js): the lamps over a hatch worked out in the material (up to three tubes, warm, how near, how it faces), no lamp of the renderer's; on the stands, the trucks, who serves. LA_HATCH.on, .truck. The trucks have a lamp drawn over the hatch, their awnings are cloth (TruckCloth) |
| 3 plaza | DONE. laFloor('paving', 0.9 m); the park's paths poured concrete |
| 4 ten places | DONE, 10 of 10 right, one entry each (ten.js, HALF 1 or 2) |
| 5 BUG-671 | DONE. js/lawallet.js tradeCounterSpare, tradeCounterChance, tradeCounterOnMyOwn, tradeCounterPay (one entry for all lots, the button too), key 'trade' in js/agent.js and js/findaway.js; he stands at a ledge under the window (js/railway.js). counter-own.js; tests/trade-counter.test.js. The building itself is a bare box, nobody at its window. The quarry sells what is over 200 t itself, so mostly farm goods will go there |
| 6 whole days | DONE, seed 7 by the menu button, a new game and a farm save (day-button.js, FARM); all 23 sheets looked at. $300 -> $280 (3 entries) and $250 -> $247 (5), right entry by entry; the starting money was put in by the scene. Home both times, what he bought stored, nothing shut him in, 0 page errors; longest stand in LA 94 s (Motors' lounge) and 150 s (office desk). Played before the terraces, the frame work and the merge |
| terraces | The park's grass terraces are solid steps of 0.45 (LA_TERRACE), he walks up and sits on the top one (park-sit.js); before he sat inside one |
| frames | Stands: two drawings a place, the small things only within 40 u and with no shadow; tables, truck awnings and lit truck walls instanced (rows.js); who serves is out of the scene beyond 55 u (js/lamap.js puts them back before the world is thrown away) |
| 7 closing checks | DONE on the code of 82d98a8 (later commits are only notes and pictures), trial/update4c 8dfbd6ac4 merged in. Affected tests against it 491 of 491 files, bundle-load and guard-names among them; both builds; smoke 0 page errors; main's save made in LA loads, 0 page errors; solid check of the four tables, trucks and park 0 touches, seated ones too (it counts from 3 cm; a forearm or hand 4.7 cm in something 0.2 s in all as he walks at the food stalls). Frames beside 17e82647d, both orders (plus = this is slower): High street 21:00 -0.2 % (4 runs), High beach noon +0.9 % (4), Low beach noon +2.3 % (4), over the 2 %; beside the trial itself Low beach 0.0, High beach -1.3, High street 0.0 % (one pair each). Street on Low was measured before the last cuts only (+1.1 noon, +0.3 at 21:00); High street noon and High beach 21:00 too (+0.5, +0.9). The whole days were not played again on this code |
| sheets | sheet-trucks-tables.jpg, sheet-stands.jpg, sheet-eating.jpg (day beside 21:00), sheet-trade-counter.jpg (taken before the merge) |
| seen, left | The ice cream cup's box reaches 2 cm under the table top's height (tables.js; not looked at where). The chair's seat faded for a moment as he sat down at the ice cream at 21:00 (172 s of tables.js; the lens, js/followcam.js). His knees are only just under the picnic table's edge: he sits at the bench's open end |
Traps: blender's export needs `apt-get install -y python3-numpy`; carkit's __pycache__ is in git, put it back after a build; run.sh wants <every> below <game s>. scripts/perf-same.cjs on High: 2 copies, with 3 (six browsers) this machine runs out of memory ("Target crashed"). An instanced mesh in laHatchLight's shader needs instanceMatrix (it is in there).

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
| 5 whole days | DONE, seeds 7 and 23 on f5538de, all 32 sheets looked at (day-seed7.txt, day-seed23.txt). $300 -> $328 and $474, right entry by entry; what he bought put away in the store; nothing shut him in; longest stand 150 s, at the office. Cured after, those parts played again (cards.js, spoon.js, not the whole days): cards that stayed on too long (audition, costume, shops, beach, Sky Lounge), his last words said on all the way to the next place, the ice cream spoon hidden in his fist (spoon.jpg) |
| 6 closing checks | DONE: affected tests against trial/update4c 2680 of 2681, the one a missing stand-in in tests/pacific-motors.test.js, cured, 8 of 8; bundle-load and guard-names in it; both builds; smoke 0 page errors; main's save made in LA loads, 0 page errors. Frames beside 42d5e534 (scripts/perf-same.cjs, B against A): High street -3.6 %, beach -1.5 %; Low street +3.9, +1.1, +1.8 %, Low beach +2.1, +2.4, +3.4, +0.2, +0.3 % (one more with the profiler on: +2.4); the trial against itself -0.9 and +0.9 %. Scenes the same but for 3 objects of 10,368 and 3 shader programs |
Lens finds for Camera and cards #6: the train home (home.js, seed 23, hour 10): 96 to 99 s only ground, 147 s it flies from outside the car to inside, one white picture in the whole day at 3012 s; lifts of both towers: only the shaft in the picture; from inside the surf shop's window as he walks off (day 7, 804 s); a palm before him (day 23, 2460 s).
People stand in the surf shop's and Sunset Threads' doorways as he goes in (seen again, he gets by).
Read, not played, not ours: wakeBed (js/kelo-clips.js keloBedPose) puts him by HOUSE.bedLie, his bed in town; the farmhouse bed uses the same act 'sleep' (js/farmhouselife.js farmLifeLie), so getting up there may show him in town for 5.6 s.
TRAP: run.sh from the repository's root only (--site is relative).

### Part 7, done after READY 9339b5d64
| what | state |
|---|---|
| food trucks | DONE: place 'parkTrucks', laParkFood (js/ladowntown.js): tacos 9, salad 10, crepe 8 dollars, a cook in each hatch, eaten on a picnic bench (food.js, park-trucks.jpg). The tables hung in the air, they have legs now |
| hatches | DONE: three pier stands, three food stalls (tools/blender/buildings/food_stall.py, assets/models/la-stands/, laStands in js/lacoast.js), somebody serving at each (hatches.js, hatches.jpg). After dark the people and counters inside are dim before the lit wall |
| food | corn dog, funnel cake, salad, crepe in Blender (tools/blender/items/models/) |
| checks | affected against 42d5e534 3094 of 3094, both builds, smoke 0 page errors. Frames beside 9339b5d64, both orders (plus = this is slower): High street -1.1 and +1.8 %, beach +0.2 and -1.0 %; Low street -0.9 and +4.2 %, beach -0.8 and +1.7 %. The live save was not loaded again |
| part G | la-check/part-g.md, drawings-game.jpg, rooms-worst-best.jpg |

### After the coordinator's answers (2026-12-29, 05:34 on)
| what | state |
|---|---|
| surfing | two waves a rental, 11.6 minutes from the shop's door till the board is back |
| BUG-665 | REAL: he stood in town for 4.5 s as he got up on the farm (375 u). CURED: keloBedAt / keloBedFoot (js/kelo-clips.js), one rule for the beds in town, farmhouse and penthouse; tests/bed-up.test.js on all; beds.jpg. On the farm his eyes are shut as he sleeps now |
| merges | trial/update4c 17e82647 (find-a-way and the train button are in it). His errands, strolls and the way round what stands in his way are all kept; what was shut in a stroll is kept too |
| played on it | find-a-way lastreet and lashop: done, 13.8 s held at the shut door; whole day seed 23: $300 -> $857, right, put away; Sky Lounge and ice cream cards |
| Trade Counter | selling works ($40 -> $472, one entry). FOUND: nothing in the game calls tradeCounterVisit (js/lawallet.js), so he never goes there by himself; only the button sells |
| tests | affected against the trial 5171 of 5179: 7 are "the board line's ways on floor 1" and fail the same on the trial alone, 1 was mine and is cured (its files 51 of 51) |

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
