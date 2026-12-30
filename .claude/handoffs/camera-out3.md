# Camera #16 (2026-12-30), on fix/camera-out3 (from fix/camera-out2, trial 7d6bc55 is in)
For Camera #17. READ FIRST. READY 2 (branch head when this was written; game code: the commit "Kuber" below it): READY 1 (840296bd3) and the Kuber's leap.

## The four days beside LIVE (home 2700 s, Low, farm save; LA 3000 s, High; build n2 = game code 67b69fdef, WITHOUT the Kuber cure)
| seconds, live / now | home 23 | home 7 | LA A | LA B |
|---|---|---|---|---|
| head hidden | 6.2 / **11.5** | 4.0 / **11.3** | 11.7 / **19.6** | 288.8 / 14.5 |
| half the picture filled | 47.0 / 13.7 | 3.9 / **19.1** | 0.1 / 0 | 0.1 / 0 |
| lens under 1.6 u | 35.3 / 0.6 | 21.7 / 0.6 | 0 / 0 | 0 / 0 |
| jumps counted | 69 / 12 | 67 / 15 | 94 / 8 | 190 / 13 |
| of them over 1 u or 0.2 rad | 12 / 0 | 13 / 0 | 87 / 8 | 172 / 7 |
| hands hidden, at work or on his feet | 487.8 / 22.9 | 594.8 / 17.5 | 1155.3 / 38.0 | 356.4 / 25.6 |
| the same as a passenger or with empty hands | 0 / 0 | 0 / 0 | 25.8 / **261.1** | 30.2 / **156.2** |
| what he works at faded | 12.4 / 0 | 12.3 / 0 | 2429.6 / 0 | 1013.2 / 0 |
| in and out (pumps) | 70 / **116** | 53 / **98** | 28 / **63** | 59 / **87** |
Bold: live is better. He does other things in the two builds (live's LA day A is nearly all one office desk), so compare by cause. 0 page errors, 0 let through in ours. NOT cured yet, in this order:
1. in and out: more than live on all four days, not looked into. Jeremiah: no zoom pumping.
2. half filled, home: the printer bench (53.8, 2.3) 4.9 s and then "Going to NetNode" 2.6 and 10.1 s.
3. head hidden, home: many short spells; over 0.7 s: walking to the grain truck 1.0, practice in the grader 0.9, bulldozer home 0.8.
4. sitting by the lake: hands behind his back 10.5 and 11.3 s.
The 7 or 8 real jumps left in LA: nearly all the Kuber setting off (cured since: played once, 3 to 4.6 u -> no jump), one as the train arrives (1.17 u), some while shooting on the backlot (about 1 u).

## The 25 vehicles really driven, seconds bad, in / out (build n2)
live 16.1 / 7.0, #14 2.7 / 7.0, now 1.5 / 8.6. The forklift's 3.3 s out are the tester's: it counts the hall's nameless floor; looked at every half second, he is in plain view all the time. Without it about 5.3. Real: the combine out 1.5 (the lens goes round behind its auger), grain truck, dump truck, wrecker, bulldozer 0.5 each.

## Asked by Hands #7, not settled
The lens outside Workshop North at the MJF station and the blaster: north.js. The MJF loaded: the lens was in there with him all the time. He did not come back to unload within 1,800 s, so the part with his arms in the cabinet was NOT seen. The blaster's job was refused (false): not played.

## Also left
- The sheet for Jeremiah (six pairs): pair.sh and netnode.js, kuber.js and the la tour are written, NOT run. Good moments: tower door (skyLounge, second 205), stall at 21:00 (foodStalls, second 45).
- Kuber: a palm's trunk right before the lens for a moment (kuber.js, second 86).
- The roller coaster's train (1.3 s in the day), the new car of LA days: not looked at.
- The farm's yard 0.13 ms over live, LA Low 0.02.

## Causes and cures
| what | cause | cure |
|---|---|---|
| page error "reading 'r'" on the way home from LA at night | js/twins.js put a thing down with the material it wore when its turn came: by then it had faded (a list of materials, or a see-through one) | it is put down with the material that was looked at. tests/twins.test.js fails without it for both kinds. Play nightway (hour 22, a picture every 6 s): 7d6bc55 1 page error, now 0 |
| worst camera frame in LA | the lots of a group were made in one frame: station 144 ms, streets 42 | fcamLotsMaker is a generator, fcamLotsWork gives it 2 ms a frame, begun 20 u before he is there |
| | the materials of what fades: three's clone() writes userData out as text, up to 8 ms | fcamFadeCopy clones without it; shaders in a line, 2 ms a frame, asking for the lamps only (shaderWarmScene) |
| share a frame, LA | all ten thousand things worked out anew twice a second | js/explore.js: each one's place is written down as the walk goes by; further than 80 u off is not looked at. A thing set down from the far end of the city is now found within three looks (1.5 s), not at once |
| share a frame, farm and town | 1,000 short feelers a frame asked all 170 meshes; "which is a vehicle" written out for every parent; "solid?" asked of all | fcamFeel, fcamCarTops, FcamThing.solid (asked late), blocks in big meshes, at rest a look every third frame (fcamAtRest) |
| tower doors: sky and roofs, he is not there | an establishing shot from across the street, 3.8 s each way, only in Follow | taken out; the caption is still said |
| forklift in the lift: lens left on floor 3, then on the roof | the getting-in view stayed in force on a trip and was never asked again | js/explore.js ends it; backing out it stays behind his seat (fcamBacksOut) |
| the lens leapt 3 to 4.6 u as each Kuber set off | the trip's camera counted the time since it last had the view as its first step (0.2 s) | js/latrip.js: one frame, and it starts from standing. tests/la-trip-first-step.test.js |
| apples | up the ladder the lens stood beyond the row, a tree over half the picture | beside him, in the aisle (FCAM_MEAL.pick) |

## Point 2, hands hidden in LA
No fault at work: of the seconds with both hands hidden (spells over 0.7 s) 262 of 278 on day A and 190 of 224 on day B are him as a passenger (Kuber, Ferris wheel) or sitting with empty hands in his lap. The tester counts these as "at work". What is left: getting out of a Kuber, 3 to 4 s in all each time. LIVE day A: 1,155 s at his desk, day B 356 s.

## Frame times (perf-same, one run each, 300 to 600 frames, against LIVE unless said)
| | camera mean, live / now | worst |
|---|---|---|
| LA High, this build | 0.229 / 0.218 | 3.6 / 2.0 |
| LA Low, this build | 0.179 / 0.200 | 2.6 / 4.1 |
| LA High, against 989e97b | 0.460 / 0.394 | 10.1 / 7.1 |
| LA Low, against 989e97b | 0.449 / 0.334 | 5.9 / 2.7 |
| town High | 0.376 / 0.361 | 8.7 / 4.6 |
| farm High | 0.290 / 0.425 (0.29 / 0.52 to 0.61 before) | 3.2 / 3.3 |
The farm's yard is still 0.13 ms over live; the whole frame there: median 0.3 % and 5.5 % under live in two runs. A real train arrival: worst camera frame 6.7 ms (base 13.0), two or three frames a little over 5.

## Checks (game code 67b69fdef, after it tests, scripts and notes only)
66 of 66 affected files (base 7d6bc55), both builds, smoke 174 models 0 page errors, live's six saves nothing lost, 0 page errors. trial-update4c/lots.cjs: two tables fade and come back pixel for pixel, shaderkeys on and off the same (a third was not in the picture, proves nothing). Full npm test NOT run.
Seen in pictures: tower up and down, Ferris wheel, food stall at 21:00, home from 21:00 for 400 s, rowing (0 s hidden), apples, forklift to floor 3 (head hidden 42 of 212 s, now 2.3 of 106).
For LA's looks: a hard straight light edge on the pavement behind the food stalls at night.

READY 2 (with the Kuber): 107 of 107 affected files (base 7d6bc55), both builds, smoke 0, live's save made in LA 0 page errors. The other five saves: on READY 1. Not merged: trial 4c919a6.

## Tools (.claude/handoffs/camera-out3/, S=<folder with the built sites>)
cost.js + cost.sh, spots.sh: the camera's cost by step and its worst frames. days.sh <site> <prefix> [A B 23 7]; spells.cjs <dir> [kinds]: seconds by card, passenger apart from work. pair.sh: one scene on live and new, big pictures. off.js: --watch, when he is off the picture.
