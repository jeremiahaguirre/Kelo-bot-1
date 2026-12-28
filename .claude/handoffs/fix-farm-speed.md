# Handoff: Farm speed #1 (2026-12-25, finished 2026-12-28), branch fix/farm-speed (from fix/farm-join3 c1cc867), for update 4, NOT live
No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-speed
## Result
No measured place on the farm is more than 2 % slower than live, at any level, day or night (worst +1.5 %). % of a frame beside main (5045ba9), in brackets the +/- between copies; 100 frames, 2 copies each, page errors 0:
| summer (DOY=180) | High 12 h | Balanced 12 h | Low 12 h | High 22 h | Balanced 22 h | Low 22 h |
|---|---|---|---|---|---|---|
| pump house | -10.9 (5.1) | -10.2 (1.0) | -15.6 (1.2) | -13.9 (0.8) | -10.1 (1.3) | -8.9 (2.1) |
| machine shed | -7.3 (1.1) | -3.5 (1.6) | -6.3 (1.1) | -9.6 (1.3) | -7.5 (2.3) | -2.5 (1.2) |
| hay shed | -0.2 (1.0) | -0.3 (0.5) | -1.2 (0.9) | -2.8 (3.5) | -2.6 (1.6) | +1.5 (1.1) |
| hen house | +1.3 (2.2) | +0.1 (4.0) | -3.1 (1.7) | +1.2 (1.2) | +0.7 (0.5) | +1.3 (2.3) |
| packing shed | -6.1 (0.8) | -4.4 (2.3) | -9.1 (2.5) | -7.5 (1.3) | -6.7 (1.4) | -5.3 (2.3) |
| yard | -15.7 (1.5) | -9.1 (0.6) | -16.8 (3.2) | -19.1 (0.7) | -9.7 (0.8) | -14.1 (0.6) |
| winter (DOY=20), pump house | -8.5 (2.8) | -9.2 (1.1) | -14.0 (3.3) | -11.2 (1.9) | -14.8 (1.1) | -14.4 (2.1) |
This is script time (perf-same draws nothing). The graphics card's own time was not measured: the farm has 7 to 34 % more triangles than live, draws from 24 % fewer to 2 % more. The triangles are the new buildings' own approved detail, in view (packing shed 16k, hay shed 14k, pump house 13k, hen house 11k, round bales 10k); of the joined ones only about 2k lie outside the picture: nothing to take out unseen.
## The measure was wrong (scripts/perf-same.cjs, cured). Older farm grids, Farm join #3's too, are not to be compared with this one
1. Pump house and hen house were measured with the lens INSIDE a grain bin (picture black), the packing shed from in the machine shed's wall. New places; it now stops when another farm building stands close before the lens.
2. He walked freely, stuck at the pump house in both builds 3.6 u apart. Now a rail, at most 0.10 u apart (NORAIL=1: as before).
3. The lens was 45 degrees in one build and 56 in the other (the follow camera's indoor lens, taken over halfway back). Now 45 in both.
4. The yard made every place after it 11 o'clock: where it was first in the list, "22 h" was day. HOUR holds for all now. DOY=n: day of the year; without it 22 December, snow.
5. New: REPL=<folder> keeps both builds open to ask them things (N/ask.sh, N/hooks.js, N/dt.js: ms of each drawn thing).
## What cost it, and the cures (nothing drawn otherwise)
1. Working out where everything stands: parked vehicles' joined shapes put some 20 objects on each of 8 vehicles, beside all their parts. js/matrixfast.js keloStandsStill; js/vehicleparked.js: of a parked vehicle, what its one shape stands for and what is hidden is passed by; its turning parts and the hidden flags are asked every frame just before the picture (keloParkedWatch). What is drawn by itself (glass, tyres, the body's own meshes) is looked at as ever. Joined shapes (js/perf.js), chunk stand-ins, picture and shadow batches and the land's tiles are marked userData.still (still looked at every tenth frame).
2. Every-frame functions: a shut vehicle door nobody comes to is passed by (js/boarding.js); a farm building is looked after every sixth picture from 9 u off (4 past its place's edge), was 19 to 21 (FARM_FAR, js/farminside.js).
3. An old fault, live too: with the moon in the view, even 218 u under the ground, all clouds were drawn one by one (150 draws). js/cloudpuffs.js cloudPuffsParted: drawn in one go when the moon is under the lens' height and every puff over it. Leaving those draws out was worth 6.8 % of a frame in one view.
## Pictures (N/before-after.jpg: before, after)
Same frame from c1cc867 and from this branch. Winter: machine shed and hay shed at all three levels, 12 h and 22 h; pump house and hen house High 12 h and Balanced 22 h. Summer: those four High 12 h and Balanced 22 h; packing shed and yard High and Low 12 h. 0 to 0.7 % of the pixels differ; in the ones I looked at closely: snowflakes, his step, his footprints. The harness' shadows are very black in both.
## Nothing is drawn late
scripts/matrix-check.cjs (every shown thing's place worked out from scratch in every frame) on the final code, 0 wrong and 0 page errors in all: hitching and ploughing a field (fieldplough, 20287 frames), hauling square bales (jobhaulsquare, 27150), the low-loader's haul (v7, 15370), a rowboat loaded on its trailer and drawn (v13, 8710), a pickup towed in (v6, 5743), a mixer in the garage hall for its brakes (m4g, 7683).
It found one fault of the first version, cured: his seat's cushion came 0.135 u late for 3 pictures as he sat down. v12 (excavator on the lowboy) proves nothing: it stops at once, waiting-for-gear, its fleet has no low-loader.
Tests: tests/vehicle-parked.test.js (a door turned, by a script late in the frame too, moved, hidden; towed, loaded, lifted; paint; what is drawn by itself; what is hidden).
Pictures were taken again on the final code: all six places High 12 h summer and Balanced 22 h winter, 0.01 to 0.8 % of the pixels differ, the same kinds.
## Gates (final code)
350 test files affected beside c1cc867: 3500 of 3500 pass. Syntax, both builds, smoke (168 models, 0 page errors) good. Full npm test not run.
## Open
1. Not played: a whole farm day, a touch check, his way in at each door with the later look (up to 0.1 s).
2. tests/farm-go-snowshoes.test.js: 2 tests fail (farmWayCard is not defined), on c1cc867 too; the coordinator says cured in e3a8a022 on trial/update4c.
3. Graphics card time, see above.
4. Farm join #4 cured the same clouds: js/cloudpuffs.js will meet twice.
## Commands
N/grid.sh, N/pics.sh and N/cmp.py have this machine's scratch path in them: set S first. farm.json: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz
