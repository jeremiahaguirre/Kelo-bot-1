Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #48 (2026-12-24), branch fix/solid-vehicles18 (from trial/eightysixth 2897f324). Game code head 02fab203
Played on High, day 200, seed 7 unless said, live = 8c6d6d21 built here, the same checker for both.
## Done
1. BUG-527 (d5846431): the mixer's lost trip. The bands of height the drawn squares are kept in are coarse (0.45 to 1.5 u); the mirrors, 1.67 u up, fell in the 1 m railing's band at the check of each step and not in the plan, once the mixer stood a centimetre or two lower (axles measured right). js/vehiclesolid.js: a band the plan does not have is checked by the drawn shape (vsReallyThere). js/manoeuvre.js: a plan keeps its from and goal, so one he was held on is skipped. Each alone brings it home; seeds 7, 11, 23.
2. BUG-528 (d5846431): real. The grader nodded 2.3 degrees though it has no springs, its tail came down into the slab's edge. js/vehicles.js VEH_UNSPRUNG.
3. The climbs (0444e913, 98334a9): pictures in the folder, three moments in, three out; grain truck, wrecker, paver with Classic, Dragon, Lightning Bot; the low-loader's picture after its cure with Classic only. Grain truck: a driver's door that opens (it had none; Blender script changed, the old script gave the old file byte for byte). Low-loader: hand 2 cm from the bar (was 8 to 10). He goes round an open door as he leaves and it waits for him (js/boarding.js boardRoundDoor, boardInSwing; js/scene.js nextPathDirection keeps those points).
4. The bike beside the ferry pier (02fab203): real, his shins in the deck's boards; js/vehicles.js boardingSpotInside.
## Numbers
- 20 parts on d5846431, seconds in things, here / live. Vehicles: no LA 0.06 / 0.19, LA 0.06 / 0.06. No trip lost that live finishes. He: 2.54 / 1.82 and 2.60 / 1.79.
- On 02fab203's game code played again: v7 (no LA and LA, seeds 7 and 11; before 02fab203), drive2 without LA, v5b, v1b, v2a, v2b, v8, v9, v10, drive1 with and without LA. He: 0 in all, but 0.03 s, 3.3 cm at the fuel trailer (v9 with LA). The other parts, and drive2 with LA, not again.
- Past the Workshop's corner: dump truck and pickup arrive, with and without LA. The low-loader does not, here or live ("the way is blocked").
- Frame time (perf-drive, mixer, High, one run, on d5846431): the game's own work driving 21.0 ms, before 22.2.
- test:affected: 195 of 195 (d5846431 against 2897f324), 43 of 43 (0444e913), 352 of 352 (02fab203 against 0444e913).
NOT run: full npm test, build:web, smoke, an old save. Frame time not on 02fab203.
## Open
1. For update 4, not started: merge fix/solid-vehicles17 dcfa2a2 (BUG-522) and its open part; BUG-507, 511, 515; the bike 20 u short of (-10,6): both here and live it stops at (5.5,-6.8), one plan failed, then turn-gave-up.
2. The pickup, the combine and the row-crop tractor have no door that opens (no door node in their files): he goes through the shut one, live too. The checker calls it "boarding" (pickup 12.5 cm, 0.4 s each time). The way: door_node(K) as in graintruck.py, a door group in the stand-in with doorHinge.
3. Climbing out still touches (boarding): low-loader 0.6 s, grain truck 0.8 s, shins 5 cm at the steps.
4. v2a with LA: the mixer from (104,-110) to (20,-30) blocked, live too.
## Tools (folder fix-solid-vehicles18; paths are this session's; they need solid-high = scripts/solid-check.cjs + last-round/solid-high.diff, pc-*.cjs and lib.js of fix-solid-vehicles8, extra.cjs of 11)
run.sh, q1.sh, sum.py the table; nb.cjs trips past the corner; v5dbg-heights.cjs what holds it and how high it stands; gr.cjs the grader on the slab; dr.cjs door and he, five times a second; bk.cjs the bike by the pier; pix.cjs the climb's pictures; hand.cjs palm to bar along the climb; v7.py his touches.
Blender's glTF export needs numpy for its python 3.12: unpack the wheel somewhere, PYTHONPATH there, blender -b --python-use-system-env.
