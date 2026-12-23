Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line4, Electronics floor #10 (after #9), on fix/factory-line3 01b43b59 (holds trial/eightythird dbf6873a). No PR, no AI attribution.

## A. The six machines of the board line, to the level of sheet 1 of the machines
- tools/blender/workshop/smt_line.py: helpers for what every machine has (panel, hinge, lock, louvre, mains, airline, hose, console, pic), then one function a machine. Build one: `blender -b --python tools/blender/workshop/smt_line.py -- assets/models/workshop --only mill` (python3-numpy needed). Outside sizes published, everything on them est.: no maker's picture or data sheet could be opened.
- Labels and screens: one picture, js/electronicsline.js SMT_PICS / smtDrawPics, material label_smt; the script reads the table, so build the models again after a change of a place in it. The laser's, mill's and AOI's supply and the plates' lines are est.
- Laser: hose in one piece from the filter up through a notch in the stand into the machine's socket. Mill: hood on a seal, its sides past the case; the arm runs along two rails (x), the head on it (z). Printer: squeegees on rails, the stencil in clamps. Oven: lid on a seal, the back hood fixed, two exhausts into one duct at 2.56 m out through the north wall over the windows.
- Held together: tests/machine-attach.js (the copy of fix/machine-looks; fix/vehicle-looks' wins at the join), used in tests/smt-line.test.js: no loose part in all seven files.
- Look at them: `NODE_PATH=$(npm root -g) node scripts/smt-views.cjs _site <outDir> [keys]` (CAMS, SIZE, NIGHT=1, OPEN=1).
- Sheet: .claude/handoffs/fix-factory-line4/sheet-1-before-after.jpg, shown to Jeremiah; his answer through the coordinator, 2026-12-23: "Yes", they look right. The look only: do NOT change it any more; going live is a separate yes after the big update.
- Live, the whole board job: finished, 0 jumps, 0 page errors. That run was before the last changes (BUG-309, the floor boxes); after them the laser job alone was run live: no step over 8 cm, 0 page errors.
- BUG-309: the laser's lid was opened with lidTo(-1.05, 900), an angle and a time, where lidTo takes from and to: it spun, his hands after its grip (109 cm). Now lidTo(0, 1).
- Leads and air lines end in boxes on the floor; those behind the machines are SMT_LEADS (js/electronicsline.js), circles he walks round (def.leads, machineCircles in js/workshopbuilding.js).

## B. The forklift
- 0.71 m in one frame at "The pallet is empty: down with it": js/solid.js kept him out of the truck as he climbed on (js/liftpallets.js liftSeatMove did not say he sits). Cured: indoorTrip.seated. Gone in scripts/live-lift-pallet.cjs LEFT=2.
- BUG-300: a drive that ends in the seat (stayIn) never asks for the way home, nor did forkliftGetOff. js/forklift.js forkliftAway, forkliftBringHome, forkliftHomeSoon (after megaHaul, js/projects.js); after a reload he goes for it himself (forkliftChance). scripts/solid-check.cjs l13,l14: 0 steps not done, the truck on its charger.

## C and D. Floor 2, processor only (scripts/perf-same.cjs, three browsers of each build), against dbf6873a (trial/eightythird as merged here; its later commits not)
- High, seats 1 to 4: +0.5, -0.6, +1.7, +0.1 %; Low: +0.3, -0.7, -1.6, -1.6 % (plus = ours slower, limit 3). Fewer or as many draws, 12 to 22 % more triangles; a graphics card is not measured.
- Longest frames: now 32 / 27 / 32 / 25 ms on High (old build 53 / 27 / 28 / 23), 43 / 41 / 35 / 34 on Low (33 / 27 / 31 / 40). The sequence is the same in every copy, the long frames are not: they fall on other frames in each, in both builds. Once, Low seat 1, all three copies had them at frames 110 to 114; profiled there twice it did not come back, and what was over was the browser's own time, no game function. No cause in the game found, nothing changed.

## BUG-320, the board's jump
- Proven live: at the real pace (watched, left, about 4 minutes of it) the board at most 0.29 m/s; whole job with the line squeezed into 6 s: largest step listed 0.63 m in a frame (it was 2.49), no jump of his, 0 page errors. 62 affected test files, 650 pass. Coming back to floor 2 half way is proven by the unit test only. Cause 1: watching the line start he saw a fixed 2.5 s animation (k 0 to 0.02), then the clock's place: now a step's anim with byClock (js/machines.js machineStep, wsCycleStep) gets the cycle's own part. Cause 2: with floor 2 out of sight the board stood still and went on up to 1 s after it showed: now elLineFrame (js/electronics.js) is a frame hook and places it in the first frame the floor shows.

## Next for #11, from the coordinator (2026-12-23)
1. BUG-270, 271 (Jet Fusion): fix/machine-looks' handoff says 270 is cured there (amUnitToStation, amStationSpot, amSlideUnit) and 271 was not seen in six second jobs on two builds. Not checked by #10. Machine looks #5 (session_014qc4kGYuGKf8ZBvdivRV5R) owns the model, you the job; two whole jobs in a row, on a branch of the trial, its name to the coordinator.
2. BUG-289, 290 (scooter at (20.9, -7.1); bikes and skateboard not brought home, returnVehicleHome): the commit dbf6873a on trial 83 says 289 is cured, look there first. For 290 see BUG-300 above, which was the same kind of gap. Tell Driving #32 (session_014qc4kL9bRertdXhZYfFP9K).

## E. Waits until the big update is live: the delivery of the line for new games
See .claude/handoffs/fix-factory-line3.md, part B.
