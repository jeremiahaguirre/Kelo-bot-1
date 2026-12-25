# Driving #55 (2026-12-24), branch fix/solid-vehicles25 (from b74cb18). NOT live, no PR
Done: steps 1, 2 and 3 (six doors by his hand: pickup, grain truck, dump truck, mixer, low-loader, wrecker). NOT done: step 4, the seven back-hinged (KX308 tried, left out).
## 1. Numbers (all 24, one play, seed 7; table-now.txt; start = fix-solid-vehicles24/table-now.txt)
Over 3.5 cm in / out: start 12.80 / 11.97, now 12.37 / 12.77. Over 9 cm: 0.20 / 0.10 both. No play disturbed.
| s | no hand on it (turning) | over 3.5 cm in / out, start | now | in / out, start | now |
|---|---|---|---|---|---|
| pickup | 0.03 (4.60) | 0.40 / 0 | 0.10 / 0 | 5.57 / 5.10 | 5.57 / 5.00 |
| grain truck | 1.53 -> 0.03 | 0.40 / 0.20 | 0.27 / 0.17 | 3.33 / 2.53 | 4.97 / 4.23 |
| dump truck | 1.53 -> 0.03 | 0.03 / 0.13 | 0.03 / 0.23 | 3.23 / 2.60 | 5.27 / 4.33 |
| mixer | 1.53 -> 0.07 | 0.03 / 0.13 | 0.03 / 0.23 | 3.23 / 2.60 | 5.27 / 4.70 |
| low-loader | 1.57 -> 0.03 | 0.27 / 0.10 | 0.23 / 0.87 | 3.37 / 2.70 | 5.73 / 5.80 |
| wrecker | 1.57 -> 0.13 | 0.23 / 0.37 | 0.47 / 0.30 | 3.23 / 2.67 | 5.33 / 4.00 |
Misses against the brief: low-loader out 0.87 s (alone, two plays: 0.30; the 0.6 s is his left forearm on the gear lever while he still sits, 4.3 cm) and 0.1 s over the 3 s; wrecker 0.13 s without a hand (limit 0.1) and in 0.2 s more; dump truck and mixer out 0.1 s more (chest at the wheel, 5 cm).
## 2. What was wrong, and is cured (js/cabdoors.js)
- His hand JUMPED up to 46 cm in a frame each time he changed his hold (its way began from where the climb had put him, not from where he stood). That was the pickup's forearm at the door's edge, not a late let-go; so no extra wait was added.
- On a field he stood in the doorway FOR GOOD, pushing a door his arm no longer reached, and then got in through it (the pickup's errand showed it). Now he goes on after 0.4 s.
- While getting in he stood up to 45 cm UNDER the ground beside the farm lane, and did not reach the handle. Now he keeps to the ground, and stands nearer to a handle that is higher for him (keloDoorWayFit).
- The mixer's door hangs in a frame in metres, not in 1.6 (keloDoorU).
- js/kelo-ik.js "upright": he no longer leans for the wheel from the steps with the door in his hand (his chest was in the wheel).
## 3. How the trucks go
Handle low on the door (truckkit.py door_side, 1.23 and 1.30 m); low-loader and wrecker (js/towtruck.js): the door comes down 23 cm over the top step (SKIRT), handle at 1.33 and 1.34 m, so from the ground, not from a step. Inside a pull along the sill; his hand slides along it (row: rail). Up the steps with the grab bar in one hand and nothing in the other; from 0.6 of the climb he takes the pull and draws the door after him; seated he shuts it. Blender 4.0 here needs apt python3-numpy.
## 4. KX308 (kx308-try.patch.txt: the model's two pulls and the row; the code for back: true is in js/cabdoors.js, used by no row)
He opens it from the ground standing past its free edge, 1.0 rad, 4 cm, right. Not right: in 9.37 s (limit 8.03), out 6.70 (6.70); no hand 1.90 s; over 3.5 cm 1.90 / 3.03 (start 1.43 / 1.07). On the step the door is behind his left side: his arm does not get there (palm 8 to 24 cm off). Ideas, NOT tried: he draws the door from the step standing further back, before he turns; two hands on it as he changes; or latched right back while he works (then opened and shut only from the ground, about 3 m of walking each time).
The roller has its handle at 1.5 m; the other five are opened from their steps: a stand on a step is still not built.
## 5. Checked
Pickup errand (out to 118,-62 and home) whole: 4 doors opened and 4 shut by hand. Grain haul (12 t, farm) beside the start: 464 s against 463, 6 doors turned by hand, 0.06 s of 7.07 without; both end with "false" (farmPark says it did not get into its bay, the start's own).
tests/cab-doors.test.js 5; test:affected from b74cb18: 59 files passed. smoke: 168 models, 0 page errors.
doors.jpg (by day, looked at): where he stands, the doors open the right way, on the steps the door in one hand and the bar in the other. In the pictures at the handle his own head covers it: that his palm is on it is measured (0 cm), not seen. No picture of the seat for grain truck, dump truck and wrecker.
FOUND in them, NOT cured: until the low-loader's file is loaded the game shows its model drawn in code (js/lowloader.js), whose door has no low part: he then holds nothing there (its first two pictures). The other trucks' drawn stand-ins were not looked at. Cure: the skirt, handle and pull as in js/towtruck.js, or no row till the file is on.
NOT checked: a haul with the dump truck, mixer, low-loader or wrecker; LA's trucks; other skins; steep slopes; a blocked door side; full npm test; old save; frame time; build:web.
## Tools (folder; paths are this session's scratchpad)
sum1.sh tag "vehicle" [every] (sums, coarse trace), parts.sh (seconds in each part), k.sh (a row's marks without a build), jobs.sh / haul.sh (a whole job, TR=1 traces the door), all.sh site tag (all 24, 2 to 3 min), look.cjs (pictures; its renderWorld must keep updating matrices or his palm stands still).
