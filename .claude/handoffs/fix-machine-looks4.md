# fix/machine-looks4 (Machine looks #8, 2026-12-23). NOT READY
Base: trial/eightythird b7b4a47 merged (1ebd611). Read with fix-machine-looks3.md, -looks.md (how it works, flaws list).

## Done
- B: fix-machine-looks4/all-machines.txt, for Jeremiah. light-check hung the north lamp over him since BUG-336: it calls wnLampWith now.
- Floating parts cured in the Blender scripts (plants, plasma table, glove stands, wood tools, depot, bowser, hand machines): tests/parts-held.test.js.
- C: desktop.py (6 desktop printers, bench) and shopfloor.py (waterjet, ded, lom, bandsaw, laser); sheets 5 and 6 sent 2026-12-23, no answer yet. ML_FIT (js/machinelooks.js): these are in metres but shown a unit to the metre (62 % of real size), as the drawn ones were; no room for a longer bench. machineLook is called in wsBuildModel too.
- Jobs: AM_NOZZLE, amOnSheet, cure's hood (amCover), wash basket, saw arm (js/additive.js). FDM and SLA jobs whole on High: to the end, 0 page errors.
- DESK 2.75 wide, machines 0.46 apart (the lift's folded gate stood in the bench).

## Tests
- Affected tests at the bench commit: 2 causes failed (lom's test, footprints), both cured, 184 related pass at 334e280. Not run again as a whole since; glory hole, lift lamp 8 and satinSteel 0.54 came after.

## Not verified
- Jobs on waterjet, ded, lom, band saw, laser; glory hole and router table after their last change; the whole-part fading in js/followcam.js live (still owed).
- Garage hall: no lamp in the code, nearly black at 22 h. Coordinator's decision (a lamp costs frame time).

## Next
1. Affected tests; play the five jobs of sheet 6 (look-live.cjs whole <key>); followcam fade once.
2. C: glass studio (flaws 13; js/glassstudio.js), then paste, pnp, reflow, aoi, wave, encbench, pcbmill (ask Electronics floor), wood and hall files (14).
3. D: frame time against the trial, both buildings, High and Low, both orders, +1 % at most. Nothing measured on this branch. DED cell is 20k triangles.
4. Old save from main, smoke, READY.

## Tools (fix-machine-looks4/)
float.cjs (loose parts of every standing machine), gaps.cjs <glb> (gap sizes), hot.cjs + shop.js, see.js, built.js (outdoor views; the page needs the sky drawn and controls.target set).
