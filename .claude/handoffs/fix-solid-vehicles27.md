# Driving #57 (2026-12-24), branch fix/solid-vehicles27 (from d004f3a). NOT live, no PR
Done: steps 1 and 2; step 3 tried and measured, NO back-hinged door added; step 4 (table; low-loader and mixer jobs); the wrecker's door within its limit.
## 1. BUG-555: cured in the models (8ecae0a, 082d583)
tests/vehicle-holds is not about his hands: it finds parts of a MODEL that touch nothing. It had 9 red, not 7: 4044339 had set the low-loader's winch cable loose (10 mm). Now: compact (axle pivot, lever brackets, column into the console, brake shaft, the sign's plate; now on the DONE list), crusher (lamp mast on a foot plate, stop button on its rail), excavator (travel levers in brackets), tractor (hinge leaves on the post, the pull into the glass), low-loader (cable on its drum). Looked at by day (holds.jpg); the compact's axle pivot under the frame and the crusher's right side are not seen in it. All tests/vehicle-*: 353 passed, the affected picker's new test with them.
test:affected: a .glb, its Blender script, or a shared one (vkit.py, look.py) now picks every test that reads that folder (tests/affected-tests.test.js).
Blender 4.0 needs numpy for /usr/bin/python3.12; without it the export fails and the old file stays. Unedited scripts then give the same files, byte for byte.
## 2. Low-loader (8985e80, a1a99e0, 082d583)
vglbCabTakes (the 11 lines of 61a3083) and cabFile: true. Before, he held a small second wheel in front of the real one (low-cab.jpg, left before, right now). Errand: past 3.5 cm in/seat/out 0.23/3.30/0.67 s -> 0.13/0.83/0.10. Table: out 0.27 (start 0.10). In the long job his forearms are 11 to 18 s a drive 4.3 cm in the wheel's rim (start 0.3 to 1.3), his trunk once 7.6 cm for 0.33 s; the dump truck and the mixer have the same 4.3 cm, 0.3 to 2 s a drive. NOT cured, cause not proven; see 5.
Headlamps: no lamp was on: the pods' polished backs threw the sun back. Now black.
## 3. The back-hinged doors: none meets the limits
KX308, two tries (kx308-try2.patch.txt has rows, pulls and the arm cure). Limits: in 6.29 s, no hand 0.1 s, past 3.5 cm 1.43 / 1.07.
| try | in | no hand | past 3.5 cm in / out |
|---|---|---|---|
| 1: the numbers of handoff 26 | 9.07 | 1.60 | 1.87 / 2.10 |
| 2: one place to stand, quicker, his arm allowed further back; best of 3 | 8.27 | 1.07 | 2.20 / 1.97 |
Found: js/kelo-ik.js keeps a hand within 16 cm behind his body unless he holds a bar (keloCabBarHeld); with that he was still 13 to 22 cm short.
The other six were NOT tried in the game. Measured instead: his shoulders and the least angle that clears him, frame by frame in the climbs as they are, against every place on the door (probe.pre, feas.py; seen from above only, heights left out, so it is kind to the door). Opening by hand from the ground took at least 1.4 s at the KX308.
| | may add (25 %) | can his arm shut it / open it from inside |
|---|---|---|
| tractor | 1.09 s | yes / yes, but its door begins at 1.51 m, his hand reaches 1.47 m from the ground, and on its steps he stands in its sweep |
| combine | 1.06 s | yes / yes, but on its steps he stands in its sweep, and the handle is out of reach from outside it |
| tractor 4WD | 1.08 s | no / yes |
| dozer | 1.52 s | no / no (the last foot still on the track holds the door at 0.5 rad while his shoulder is inside) |
| grader | 0.96 s | no / no |
| roller | 0.79 s | no / no |
What could change that: steps about 35 cm further forward with the handle there (tractor, combine), a climb that leans out, or a door that stays latched open while he works. A decision for the coordinator.
## 4. Found and cured: he snapped round in ONE frame as a door shut (c7d2ae7)
All trucks: getting out, 80 degrees and his hands 18 to 45 cm. Pickup getting in: 35 degrees, hand 32 cm. Grain truck: free hand 52 cm as he opened the door. Now he lets go over 0.3 s and steps round (letgo.jpg, dump truck); 0.3 to 0.4 s more getting out. The checker knew only 5 points of the pull inside, up to 15 cm apart, and called a palm on it "7 cm off"; now 9.
Wrecker, on a local join with fix/wrecker-model 020178b (4 seeds): 0 to 0.07 s without his hand (limit 0.1). Seed 7: getting out 6.0 s instead of 4.3, right arm 0.3 s in the door. Not cured. That join conflicts in GEMINI.md and tests/vehicle-holds.test.js only.
## 5. Found, NOT cured, no number yet: the steering wheel stands still
In a vehicle file the wheel is `ctl_steering`; js/vehicles.js:748 turns only what is marked userData.steeringWheel. Read in the code; the dump truck's grips moved at most 1 cm on a drive to x 118 (lock.cjs; its low-loader run did not drive). 12 files have such a wheel: combine, dumptruck, forklift, grader, graintruck, lowloader, mixer, paver, pickup, roller, tandemroller, tractor4wd. Not checked one by one in the game. It turns round its own x, from restQuaternion; his hands' slip: js/kelo-clips.js:1189. Changes his hands in all of them: a step of its own.
## 6. Jobs and table, start = b74cb18, seed 7
Low-loader with the KX308 to 118,-62: 535 -> 549 s, mixer: 972 -> 981 s; same ends, no door by itself, 0 page errors. Dump truck 207 s (198 at the start, handoff 26).
All 24 (table-start.txt, table-now.txt): past 3.5 cm in / out 12.80 / 11.97 -> 12.27 / 12.17; past 9 cm 0.20 / 0.10 -> 0.20 / 0.17 (forklift out 0.07, code not touched, not looked into). Doors by hand, s without a palm: pickup, wrecker, low-loader, grain and dump truck 0.00, mixer 0.03.
The six trucks take longer than 1.25 x their start (e.g. dump truck in 3.23 -> 5.27): so since handoff 25.
## Gates
test:affected from d004f3a: 49 files passed. build:web and build:site made. smoke: 168 models, 0 page errors, 0 local 4xx.
NOT checked: full npm test, old save, other skins for the let-go, frame time, LA.
## Tools (folder; paths are this session's scratchpad)
kx.sh (rows of marks, 4 at once), snap.sh + snap.pre (frames in which he jumps), probe.sh + feas.py, film.sh (the let-go), seat.cjs (seated, two views), parts.cjs (close pictures of a model's parts), jobs.sh.
