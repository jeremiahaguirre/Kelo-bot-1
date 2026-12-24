# Driving #54 (2026-12-24), branch fix/solid-vehicles24 (from 3428b181). NOT live, no PR
Done: step 0, and of step 1 the PICKUP only. NOT done: the other 12 doors, step 2's jobs, step 3.
## 0. The sums, all 24, one play, seed 7, no row disturbed (seconds with any touch that deep, in / out)
| | live 823f9992 | update 3 d9970a0 | start 3428b181 | now |
|---|---|---|---|---|
| over 3.5 cm | 36.1 / 32.0 | 24.7 / 24.3 | 12.5 / 12.9 | 12.8 / 12.0 |
| over 9 cm | 8.2 / 6.6 | 2.2 / 2.9 | 0.2 / 0.4 | 0.2 / 0.1 |
| doors with no hand on them | 14.0 | 17.6 | 27.3 | 25.8 (0.03 of it the pickup's) |
"No hand" was over 10 cm from a handle in the first three columns, over 5 cm in "now" (scripts/solid-page.js changed). The checker also gives past (these sums) and free (when, how far his palm was).
## 1. The pickup's door by his hand: js/cabdoors.js (new, after js/boarding.js), tests/cab-doors.test.js
Start / now: free 1.53 s of 1.53 / 0.03 s of 4.83; over 3.5 cm in 0.30 / 0.40, out 1.07 / 0; over 9 cm out 0.27 / 0; time in 3.1 / 5.6 s, out 2.3 / 5.1 s (2.4 and 2.8 longer, the limit is 3).
WORSE than the start: getting in, 0.10 s more: his forearm brushes the door's trim (4.3 cm, 0.40 s) at its free edge as he lets go of the handle and goes round.
How it works: the climb's clip stands still (cur.t, sp = 0) while he is on his feet at the door. In: way (round with the door, palm on the handle), via (round its edge, hand by his chest), at (doorway), then the climb with the pull in his hand; keloDoorFollow draws the door as far as his arm goes, never nearer than keloDoorClear. Out is the same backwards. keloDoorTurn is the only thing that turns it, only with his palm within 3 cm. If his hand is not there for 2.5 s it goes by itself (so he never stands there for good) and boardLog says "door by itself". A vehicle not in KELO_DOORS, or whose spot by the door is blocked, keeps the old way (boardFrame).
Also: js/kelo-ik.js "sure" (a hand on the door is not eased after it), js/kelo-cab.js the foot by the seat goes first.
## 2. The other doors: what stands in the way (measured: door-geometry.txt, metres, model frame)
His shoulder is 1.04 m up, his arm 0.46 m: from the ground he works a handle up to about 1.4 m.
- Grain truck, dump truck, mixer (front hinge, like the pickup): door bottom 1.18 to 1.25 m, handle 1.86. Idea: the handle at the door's lower edge (about 1.3 m), as on real cab-over lorries; tools/blender/vehicles/truckkit.py door_side. Then a row in KELO_DOORS. NOT tried. The row's `at` leads onto their steps, not straight to the seat: keloDoorSideways and the forward facing in the climb were only tried with no steps.
- Low-loader, wrecker: door bottom 1.43 and 1.38 (wrecker's drawn in code, js/towtruck.js): over his head, the handle has to be worked from low on the door or from the first step.
- KX308 (hinge at the BACK): the handle bar is 1.58 m up. A lower upright pull at the free edge is needed (excavator.py line 161). Its door closes behind his right side while he faces the cab: the right hand draws it, then the left once he is turned; the code has one hand only. The house must stand straight (marks are in the door's parent's frame, so they turn with it).
- Soil roller 1.5 m, bulldozer, grader, row-crop, big tractor, combine (all back hinge): handles 1.5 to 3 m up, from their steps, standing outside the sweep. The code has no stand on a step yet: hold the clip at that step's u the same way.
- Helicopter: no door in the model.
## 3. Checked
test:affected from 3428b181: 84 files passed. smoke: 0 page errors, 168 models. All 24 again: table-now.txt against table-start.txt. Besides the pickup: wrecker out 0.30 to 0.37 s; low-loader 0.03 / 0.03 to 0.27 / 0.10 (alone: start 0.13 / 0.03, now 0.20 / 0.10). Neither has a row in KELO_DOORS; the start's own number moves from play to play too, but I did not prove that this is all it is.
doors.jpg: the pickup by day (at the handle, half open, shutting), looked at: right.
NOT checked: any real job (no pickup errand, KX308 dig, grain haul), other skins, sloping ground, the pickup with its door side blocked, LA's pickups, full npm test, old save, frame time, build:web.
## Tools (folder; paths are this session's, set S; t/ also needs scripts/*, trial-eightysixth/last-round/solid-high.cjs, fix-solid-vehicles8/pc-jobs.cjs AND pc-list.cjs)
trace.sh tag name (one vehicle: door angle, palm, place, touches; 40 s), sums.cjs dir tag (EACH=1), look.cjs site out name (pictures), dump.cjs + dsum.cjs (geometry). A play's answer is cut at 1600 letters: keep it short.
