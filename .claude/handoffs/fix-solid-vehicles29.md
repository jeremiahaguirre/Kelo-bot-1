# Driving #59 (2026-12-25), branch fix/solid-vehicles29 (from fix/solid-vehicles28 ae4cbe43). NOT live, no PR
Done: step 1 (roller) and the 180 hp tractor of step 2. NOT begun: tractor 450 hp, combine, grader, dozer (3), step 5, step 6.
Commits: 21a8e18 dock test (598a10da), c727956 roller, 2fec046 tractor 180, 8c5407f push from inside (belongs to both).
## Numbers (scripts/solid-cabs.cjs, seed 7)
| | in, s | out, s | without a palm, s | past 3.5 cm in/seat/out, s |
|---|---|---|---|---|
| roller | 3.13 -> 6.00 | 2.40 -> 4.90 | 2.30 -> 0.00 | 0.37/0.13/0.03 -> 0.37/0/0.30 |
| tractor 180 | 4.37 -> 5.93 | 3.40 -> 5.03 | 2.53 -> 0.20 | 1.77/0/1.90 -> 1.00/0/1.17 |
Roller out is 0.27 s over today's (0.14 s over in the sum): his belly at the wheel as he gets up.
On an errand out and home (errt2, roll2; 2 times in and out each): both finish, at most 0.23 s (tractor) and 0.00 s (roller) without a palm. The other 22 of the table: the same but for the KX308 (deepest 6.2 -> 6.9 cm in, 1.40 -> 1.43 s; cause not looked for).
## How it works (js/cabdoors.js, js/kelo-cab.js KELO_CAB_IN)
- From the seat he cannot reach these doors. He stands in the cab beside the seat by the hinge (KELO_CAB_IN hip), draws it shut by a rail at his shoulder's height near its hinge, sits down then; the same place to open it. K.slow, stop, last, low, room, twist, rate: explained above the roller's row. Any row with slow uses it.
- keloDoorPerch: at u = perch[0] (in) / perch[1] (out) he stands still on a step, hips along K.way, handle in one hand, grab bar in the other. K.step: that step's height.
- KELO_CAB_IN: back (turn on the way out), quick, inner. A quick of 0.3 turned him 6.3 degrees a frame (limit 6, tests/kelo-cab.test.js): 0.4.
- In the models: roller low pull and inside rail; tractor steps 16 cm forward (his body was in the door's sweep), inside rail at 2.42 m.
## Next
1. Tractor 450 (hinge -0.90,-0.84, door 0.57 m, step 3 at 1.24 m, z -1.40) and combine (hinge 2.22,-0.86, 0.80 m, same ladder): on step 3 his hips are about 0.77 and 0.92 m from the hinge, so nearly outside the sweep (worked out, not tried); the handle is then about 0.6 m from his shoulder, his arm has 0.44: he leans in to take it, or a longer handle.
2. Grader: door 1.52 m, ladder at x -1.0 only 0.5 m from the hinge: from there the door opens onto him. The ladder must go under the free edge (x about -0.1), look first what is there; else leave it.
3. Dozer (door 1.57 m up, hinge -1.58): not looked at.
4. Step 5: 180 hp seat trunk/wheel 5.4 cm (3.6 and 6.1 s on the errand's drives); 55 hp out +0.33 s. Step 6 whole.
## Gates
test:affected from 0f63e813c: 304 of 571 files, all passed; from ae4cbe43 on 8c5407f: 37 files, all passed. build:site made. Smoke: 168 models, 0 page errors, 0 local 4xx. Old save with him riding, made on this branch's START build (not on live), loads: 0 page errors, vehicles kept.
NOT checked: frame time beside 0f63e813c (High, Low), field work with the 180 hp tractor (tilling, hitching), a road job with the roller, other skins at the two doors, an old save from live, build:web, full npm test.
## Tools (folder)
setup.sh <scratchpad> first (1 min). Then in <scratchpad>/t: `echo 'tag|K.in[1]=2.4;I[0].hip[2]=-.5' | ./sh2.sh tractor "A 180 hp row-crop tractor with 3-point hitch and PTO"` tries marks without a build, four at once, 25 s (K the door row, I its KELO_CAB_IN, w.userData.anchors.step_1 the marks, in units: metres x 1.6); pv.sh tag shows its phases; gl.sh model, bld.sh rebuild; JPRE="$(tr '\n' ' ' < jp.js)" ./whole.sh errt2 w tells when a door moved without a palm.
