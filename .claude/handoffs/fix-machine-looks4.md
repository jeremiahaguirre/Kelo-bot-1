# fix/machine-looks4 (Machine looks #8, 2026-12-23). NOT READY
Base: trial/eightythird b7b4a47 merged (1ebd611). Read with fix-machine-looks3.md, -looks.md (how it works, flaws list).

## Done
- B: fix-machine-looks4/all-machines.txt, for Jeremiah. light-check hung the north lamp over him since BUG-336: it calls wnLampWith now.
- Floating parts cured in the Blender scripts (plants, plasma table, glove stands, wood tools, depot, bowser, hand machines): tests/parts-held.test.js.
- C: desktop.py (6 desktop printers, bench) and shopfloor.py (waterjet, ded, lom, bandsaw, laser); sheets 5 and 6 sent 2026-12-23, no answer yet. ML_FIT (js/machinelooks.js): these are in metres but shown a unit to the metre (62 % of real size), as the drawn ones were; no room for a longer bench. machineLook is called in wsBuildModel too.
- Jobs: AM_NOZZLE, amOnSheet, cure's hood (amCover), wash basket, saw arm (js/additive.js). FDM and SLA jobs whole on High: to the end, 0 page errors.
- DESK 2.75 wide, machines 0.46 apart (the lift's folded gate stood in the bench).

## Tests
- Affected: 184 at 334e280, then the 28 files picked for 008ed4e, all pass. Full gates, smoke, old save, frame time: not run.
- Light on Low: all of the Workshop, through; router table and glory hole looked at again: clean.

## Coordinator's decisions (2026-12-23), in this order
1. The sheet 6 machines at work once each: hands within 20 cm; lid, door and pedal really used. Laser and DED were played (both whole on High, to the end, 0 page errors); waterjet, lom, band saw not. His hand distances were not printed for any of them (look-live holds is empty): add them. The laser's exhaust ends open in the air at 1.6 m: take it to the roof or the wall.
2. Frame time High and Low against the trial (within 3 %; the DED cell has 20k triangles), old save from main, smoke, READY with one sha.
3. BUG-344, its own commit after that: the desktop machines at real size (62 % now, ML_FIT s 1 -> 1.6). No longer bench: a steel printer rack of two or three decks, 0.6 m deep, or a shelf over the bench, within the free footprint of floor 1; screens and plates 0.8 to 1.5 m up; wash and cure side by side; old saves and running prints carry over; colliders, measuring test. If floor 1 cannot take it: one line, what would have to go. The five of sheet 6 are at 62 % too.
4. Then C: glass studio (js/glassstudio.js), the older ones of floor 2, wood and hall files.
Still owed: the whole-part fading in js/followcam.js looked at live once. Garage hall has no lamp (nearly black at 22 h): coordinator decides.

## Tools (fix-machine-looks4/)
float.cjs (loose parts of every standing machine), gaps.cjs <glb> (gap sizes), hot.cjs + shop.js, see.js, built.js (outdoor views; the page needs the sky drawn and controls.target set).
