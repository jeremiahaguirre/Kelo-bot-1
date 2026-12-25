# Driving #58 (2026-12-25), branch fix/solid-vehicles28 (from fix/solid-vehicles27 eb741b93). NOT live, no PR
Done: step 1, step 2, step 3 for the KX308 only, step 4 but for a dozer job. NOT tried: the doors of tractor, tractor 4WD, combine, grader, roller, dozer.
## 1. The join for update 4
fix/vehicle-finish 03c4945f, then 35788958, merged. Conflicts only in GEMINI.md and tests/vehicle-holds.test.js, both sides kept. RECOVERY is now on the list of words allowed on a vehicle (tests/vehicle-lamps-plates.test.js).
## 2. BUG-559, the wheel (js/cabcontrols.js, new; index.html after kelo-cab.js)
Live 8c6d6d21 has it (read in the code). There the 180 hp tractor has NO wheel at all: js/cabs.js hid the wheel the file's hangs on, his crossed hands turned air (seen live; the 55 hp the same at this branch's start). By the axis maths both also turned the wrong way.
Now: the wheel turns 3.2 x the front wheels, at most 2.4 rad/s, round its own column, left for left, back to the middle. A hand that has come far round lets go, passes back just over the rim and takes hold again, never both at once. His places are 9 and 3 (the files' marks, 10 and 2, put his forearms in the rim), and he never goes near the top (he leaned 12 degrees into the wheel for it).
All 15 with a wheel, hard left and right (wheels.jpg, wheel.cjs): palms at most 2.1 cm off the grip. Snowmobile bars turn too, palms 3.3 cm off. Dragon and Ice King in the dump truck and the 180 hp tractor: the same (skins.jpg).
Levers: excavator joysticks and travel levers by a unit test, not watched digging. Dozer, helicopter, balloon valve: coded only, NOT looked at. Levers beside a wheel (forklift, grader) do not move.
Cost: 0.02 to 0.07 ms a frame for the vehicle he drives. Whole frame before/after NOT measured.
Whole jobs, seated seconds past 3.5 cm: low-loader's three drives 11.00 / 0.30 / 17.60 -> 0.73 / 0.07 / 0.37; mixer's two 1.80 / 1.70 -> 0.13 / 0.10.
The two older tractors' way in now goes round behind the wheel (KELO_CAB_IN).
## 3. The KX308's door by his hand (js/cabdoors.js, excavator.py)
| | start | now | limit |
|---|---|---|---|
| in / out, s | 5.03 / 3.70 | 6.83 / 5.90 | +3 each |
| without a palm, in and out | 3.23 | 0.17 | 0.3 |
| past 3.5 cm, in / out | 1.87 / 1.13 | 1.23 / 1.23 | not more: out is 0.10 s over |
What made it work: he turns to the door from the hips (keloDoorTwist; before, the pull was behind his back, out of his hand's reach); he waits only while it is wider than 0.45 rad and shuts the rest from the seat; getting out he pushes it as far as his arm goes and it swings on (KELO_DOOR.shove, 0.17 s).
Up on a trailer (over 0.25 m above the ground) it turns by itself as before: worked by hand there he went 12.5 cm through it.
Low-loader job with the KX308: 549 -> 556 s, same end.
## 4. The other six
Their doors' lower edges (dg.cjs): roller 0.97 m, grader 1.52, tractor 1.51, dozer 1.57, tractor 4WD 2.15, combine 2.32. His hand reaches 1.47 m from the ground.
- Roller next: it can use the KX308's way as it is (a row, a low pull outside, a rail inside).
- The others must be opened from their steps. js/cabdoors.js works a door only from the ground ('walk') or in the climb: a stop on a step is new code. He may stand in the door's sweep there (handoff 27, 3).
- Dozer, wanted: latched open on the cab's side by hand, shut as he leaves, shut in rain. Not begun.
## 5. The table (table-start-now.txt, start = 8af5ec8b, seed 7)
Any touch, s, more than 0.1 worse: 180 hp in 2.13 -> 2.27, 55 hp out 0 -> 0.33 (both have a wheel now), grain truck out 0.23 -> 0.37, soil compactor seated 1.80 -> 1.97.
Old, not cured: his belly in the wheel of the 4WD tractor (5.7 cm) and the grader (4.3 cm), now also the 180 hp (5.5 cm).
## 6. The coordinator's two questions
Doors standing open "parked, day": the picture tool. In play all 8 tried were shut within 5 s. Farm machines out of the picture: the tool's own camera; the game's follow camera shows all four (fcam.cjs). Not tried inside a closed shed.
## Gates
test:affected from 8af5ec8b on the last code: red only in tests/dock-way.test.js (2 of 14). Not from this branch: 8af5ec8b fails the same two now, and both pass 14 of 14 with the clock set back 8 h. The test hangs on the time of day (seen red at 01:00 UTC on 2026-12-25), cause not looked for. node --check of js and tests clean. build:site and build:web made. Smoke: 168 models, 0 page errors, 0 local 4xx.
Old save from live 8c6d6d21 loads: 0 page errors, planted edit kept. NOT checked: full npm test, a dozer job, LA, other skins at the KX308's door, whole-frame time.
## Tools (folder; paths are this session's scratchpad)
table.sh site (all 24, about 1.5 min), dtry.sh key "vehicle" (lines "tag|js": door rows without a build), pdtry.sh (one, with its phases), whole.sh job site, st.js (steer left and right). pre.cjs no longer hangs a folding console twice (its older KX308 figures had that).
