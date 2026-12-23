Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line4, Electronics floor #10 (after #9), on fix/factory-line3 01b43b59 (holds trial/eightythird dbf6873a). No PR, no AI attribution.

## A. The six machines of the board line, to the level of sheet 1 of the machines
- tools/blender/workshop/smt_line.py: helpers for what every machine has (panel, hinge, lock, louvre, mains, airline, hose, console, pic), then one function a machine. Build one: `blender -b --python tools/blender/workshop/smt_line.py -- assets/models/workshop --only mill` (python3-numpy needed). Outside sizes published, everything on them est.: no maker's picture or data sheet could be opened.
- Labels and screens: one picture, js/electronicsline.js SMT_PICS / smtDrawPics, material label_smt; the script reads the table, so build the models again after a change of a place in it. The laser's, mill's and AOI's supply and the plates' lines are est.
- Laser: hose in one piece from the filter up through a notch in the stand into the machine's socket. Mill: hood on a seal, its sides past the case; the arm runs along two rails (x), the head on it (z). Printer: squeegees on rails, the stencil in clamps. Oven: lid on a seal, the back hood fixed, two exhausts into one duct at 2.56 m out through the north wall over the windows.
- Held together: tests/machine-attach.js (the copy of fix/machine-looks; fix/vehicle-looks' wins at the join), used in tests/smt-line.test.js: no loose part in all seven files.
- Look at them: `NODE_PATH=$(npm root -g) node scripts/smt-views.cjs _site <outDir> [keys]` (CAMS, SIZE, NIGHT=1, OPEN=1).
- Sheet: .claude/handoffs/fix-factory-line4/sheet-1-before-after.jpg, sent to the coordinator for Jeremiah.
- Live, the whole board job: finished, 0 jumps, 0 page errors. That run was before the last changes (BUG-309, the floor boxes); after them the laser job alone was run live: no step over 8 cm, 0 page errors.
- BUG-309: the laser's lid was opened with lidTo(-1.05, 900), an angle and a time, where lidTo takes from and to: it spun, his hands after its grip (109 cm). Now lidTo(0, 1).
- Leads and air lines end in boxes on the floor; those behind the machines are SMT_LEADS (js/electronicsline.js), circles he walks round (def.leads, machineCircles in js/workshopbuilding.js).

## B. The forklift
- 0.71 m in one frame at "The pallet is empty: down with it": js/solid.js kept him out of the truck as he climbed on (js/liftpallets.js liftSeatMove did not say he sits). Cured: indoorTrip.seated. Gone in scripts/live-lift-pallet.cjs LEFT=2.
- BUG-300: a drive that ends in the seat (stayIn) never asks for the way home, nor did forkliftGetOff. js/forklift.js forkliftAway, forkliftBringHome, forkliftHomeSoon (after megaHaul, js/projects.js); after a reload he goes for it himself (forkliftChance). scripts/solid-check.cjs l13,l14: 0 steps not done, the truck on its charger.

## C and D. Floor 2, processor only (scripts/perf-same.cjs, three browsers of each build), against dbf6873a (trial/eightythird as merged here; its later commits not)
- High, seats 1 to 4: +0.5, -0.6, +1.7, +0.1 %; Low: +0.3, -0.7, -1.6, -1.6 % (plus = ours slower, limit 3). Fewer or as many draws, 12 to 22 % more triangles; a graphics card is not measured.
- Longest frames: now 32 / 27 / 32 / 25 ms on High (old build 53 / 27 / 28 / 23), 43 / 41 / 35 / 34 on Low (33 / 27 / 31 / 40). The sequence is the same in every copy, the long frames are not: they fall on other frames in each, in both builds. Once, Low seat 1, all three copies had them at frames 110 to 114; profiled there twice it did not come back, and what was over was the browser's own time, no game function. No cause in the game found, nothing changed.

## E. Next, only when the coordinator says so: the delivery of the line for new games
See .claude/handoffs/fix-factory-line3.md, part B.
