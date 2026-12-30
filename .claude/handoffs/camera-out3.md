# Camera #16 (2026-12-30), on fix/camera-out3 (from fix/camera-out2, trial 7d6bc55 is in)
READY 1: points 1 and 2 of the order, and the page error on the way home from LA. Not done yet: the table of the four days beside live (live's four are played, ours are playing), the sheet, the 25 vehicles in and out (forklift first).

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

## Tools (.claude/handoffs/camera-out3/, S=<folder with the built sites>)
cost.js + cost.sh, spots.sh: the camera's cost by step and its worst frames. days.sh <site> <prefix> [A B 23 7]; spells.cjs <dir> [kinds]: seconds by card, passenger apart from work. pair.sh: one scene on live and new, big pictures. off.js: --watch, when he is off the picture.
