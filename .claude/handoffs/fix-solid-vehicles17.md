Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #47 (2026-12-24), branch fix/solid-vehicles17 (from fix/solid-vehicles16 e726a249; main not merged in). Code head d9b358b
Played on High, day 200, seed 7. Live = main e86800a8 built here (8c6d6d21 can no longer be fetched).
## Done
1. BUG-521 (bcbfc13). In the garage hall he touches nothing in the battery job, with and without LA (before: up to 12.5 cm, about 6 s; live the same). Three causes: js/garage.js garageCarSide looked in under the sill to the frame and he walked up to that; he stood 0.4 u from the side and leaned into the fender (now 0.7, GARAGE_SIDE_STEP); js/machines.js wsSetDownLow put his tote between him and the truck. Hands 8 to 14 cm from the point. The job is 17 to 18 s shorter.
   The climb out of a cab (js/kelo-cab.js KELO_STEP_OUT, keloCabPath): seconds of leg or body in steps, sill, door, before / now: wrecker 2.3 / 0.7, dump truck and mixer model 1.8 / 0.7, low-loader 3.1 / 0.8, grain truck 4.7 / 2.2, paver 4.7 / 2.2, grader 2.9 / 1.7, bulldozer 1.3 / 1.0. Unchanged: combine 5.6, excavator 2.4, pickup 1.6, helicopter 0.1. NOT 0. The checker calls this "boarding" and leaves it out of its totals; the climb IN it does not measure. Further out than 0.3 u he misses the first tread (kelo-cab.test.js, 2.5 cm); 0.5 gave the wrecker 0.2. No picture taken of the new climb.
2. BUG-522 (d9b358b). It was worse than written: no long truck was ever towed in from (63.5,-44), live too: its box kept him from the front tyre ("tow-failed, wheels"). Now js/maintenance.js maintLiftTruckBoxes. Down the lane beside the railway truck and load do not get round with LA; a long machine now goes behind the hall from the west (maintTowSpot).
   Whole job (towed, in by the back door, repaired, out, wrecker and truck home): grain truck and dump truck with LA at that spot, dump truck without LA: done, 880 to 923 s and 825 s, no vehicle touches anything. Mixer with LA: done at (90,-168), a spot 20 u further east than the one now in the game; at the one in the game only its hook-up and way were not played. With the spot in the game's own code only the dump truck's tow was played again: a train run past came nowhere within 4 u.
## Not done
1. BUG-522's second half: a breakdown elsewhere that ends in the hall. With LA: pickup at (66,-90) heading 1.57: lifted, then no way ("tow-whole n 0"), stays there. Pickup at (20,-30) and mixer at (40,-28), heading 0: the wrecker does not get up to them. Live, and without LA, not played there. The places are mine, some on grass.
2. Grader and combine are still not hooked up: the grader's second front wheel, the combine's header (whl.cjs).
3. BUG-507, BUG-511, LEFT-1 "the bike stops 20 u short of (-10,6)", BUG-515: not started. #44 (fix-solid-vehicles14.md, 5) has what was tried on the bikes.
4. The oil and hydraulics jobs still have short touches in the hall (drain pan, tool tray, up to 8.5 cm, 0.2 to 0.4 s each), there before this branch too.
5. His own supply trolley, 5 cm, under 1 s, on the walk to the yard, live too.
## Tests
npm run test:affected --base e726a249 on d9b358b: 106 files, all pass. New: tests/garage-car-side.test.js, tests/tow-long-truck.test.js.
NOT run: full npm test, build:web, npm run smoke, an old save, frame times (garageCarSide casts up to 11 rays once at a new spot, then one a frame), all-jobs.cjs, the 20-part table.
## Set for the plays
Free will paused; learning, snow, places switched off; parts and supplies given. hall.cjs "fast" starts at the hall and shortens the job.
## Tools (paths are this session's; scripts/solid-high.cjs = solid-check.cjs + solid-high.diff of 11, pc-*.cjs of 8 in scripts/; also extra.cjs, real.cjs of 16, twl.cjs, trn.cjs of 14)
hall.cjs one garage job by machine and service, hands per step; sweep.cjs how near he may stand; climb.cjs + climb3x.cjs climbing out, every cab; tote.cjs his tote; whl.cjs why he cannot get to a wheel; realv.cjs the whole job, trnv.cjs the tow and a train, both with V=machine AT=x,z,rotY TO=spot; hits.py the results.
