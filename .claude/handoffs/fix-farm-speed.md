# Handoff: Farm speed #1 (2026-12-25), branch fix/farm-speed (from fix/farm-join3 c1cc867), for update 4, NOT live
No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-speed
## Result
No measured place on the farm is more than 2 % slower than live, at any level, day or night (worst +0.9 %). % of a frame beside main (5045ba9), in brackets the +/- between copies; 100 frames, 2 copies each, page errors 0:
| summer (DOY=180) | High 12 h | Balanced 12 h | Low 12 h | High 22 h | Balanced 22 h | Low 22 h |
|---|---|---|---|---|---|---|
| pump house | -9.4 (4.4) | -7.2 (2.1) | -16.8 (2.2) | -11.8 (0.9) | -10.2 (1.4) | -12.1 (1.9) |
| machine shed | -8.1 (2.7) | -1.6 (1.1) | -4.2 (1.7) | -7.4 (0.8) | -5.7 (2.7) | -6.3 (1.1) |
| hay shed | -6.7 (3.1) | -2.0 (1.3) | -4.5 (2.6) | -3.1 (1.9) | -4.8 (1.5) | -3.9 (0.6) |
| hen house | +0.8 (1.5) | +0.9 (0.6) | -0.2 (1.2) | -0.4 (0.7) | +0.9 (1.4) | -2.6 (0.9) |
| packing shed | -6.2 (2.2) | -4.7 (0.6) | -7.4 (1.2) | -6.2 (0.5) | -5.3 (0.9) | -8.6 (1.0) |
| yard | -11.3 (2.4) | -11.6 (1.5) | -13.6 (0.6) | -13.3 (0.8) | -11.6 (2.5) | -12.6 (2.8) |
| winter (DOY=20), pump house | -5.9 (3.3) | -12.6 (2.8) | -8.0 (1.6) | -6.2 (2.9) | -1.8 (1.3) | -12.6 (2.5) |
This is script time (perf-same draws nothing). The graphics card's own time was not measured: the farm has 7 to 34 % more triangles than live, draws from 27 % fewer to 2 % more.
## The measure was wrong (scripts/perf-same.cjs, cured). Older farm grids, Farm join #3's too, are not to be compared with this one
1. Pump house and hen house were measured with the lens INSIDE a grain bin (picture black), the packing shed from in the machine shed's wall. New places; it now stops when another farm building stands close before the lens.
2. He walked freely, stuck at the pump house in both builds 3.6 u apart. Now a rail, at most 0.10 u apart (NORAIL=1: as before).
3. The lens was 45 degrees in one build and 56 in the other (the follow camera's indoor lens, taken over halfway back). Now 45 in both.
4. The yard made every place after it 11 o'clock: where it was first in the list, "22 h" was day. HOUR holds for all now. DOY=n: day of the year; without it 22 December, snow.
5. New: REPL=<folder> keeps both builds open to ask them things (N/ask.sh, N/hooks.js, N/dt.js: ms of each drawn thing).
## What cost it, and the cures (nothing drawn otherwise)
1. Working out where everything stands: parked vehicles' joined shapes put some 20 objects on each of 8 vehicles, beside all their parts. js/matrixfast.js keloStandsStill; js/vehicleparked.js: a parked vehicle's parts, asked every frame anyway whether they moved, are passed by. Joined shapes (js/perf.js), chunk stand-ins, picture and shadow batches and the land's tiles are marked userData.still (still looked at every tenth frame).
2. Every-frame functions: a shut vehicle door nobody comes to is passed by (js/boarding.js); a farm building is looked after every sixth picture from 9 u off (4 past its place's edge), was 19 to 21 (FARM_FAR, js/farminside.js).
3. An old fault, live too: with the moon in the view, even 218 u under the ground, all clouds were drawn one by one (150 draws). js/cloudpuffs.js cloudPuffsParted: drawn in one go when the moon is under the lens' height and every puff over it. Leaving those draws out was worth 6.8 % of a frame in one view.
## Pictures (N/before-after.jpg: before, after)
Same frame from c1cc867 and from this branch. Winter: machine shed and hay shed at all three levels, 12 h and 22 h; pump house and hen house High 12 h and Balanced 22 h. Summer: those four High 12 h and Balanced 22 h; packing shed and yard High and Low 12 h. 0 to 0.7 % of the pixels differ; in the ones I looked at closely: snowflakes, his step, his footprints. The harness' shadows are very black in both.
## Gates
350 test files affected beside c1cc867: 3496 of 3496 pass. Syntax, both builds, smoke (168 models, 0 page errors) good. New tests: tests/cloud-puffs-moon.test.js, one more in tests/vehicle-parked.test.js. Full npm test not run.
## Open
1. Not played: a farm day, a touch check, his way in at each door with the later look (up to 0.1 s).
2. tests/farm-go-snowshoes.test.js: 2 tests fail (farmWayCard is not defined), on c1cc867 too; not cured here.
3. Graphics card time, see above.
## Commands
N/grid.sh, N/pics.sh and N/cmp.py have this machine's scratch path in them: set S first. farm.json: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz
