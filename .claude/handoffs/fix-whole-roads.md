# Driving #70 (2026-12-28), branch fix/whole-roads (Driving #69's handoff: git show a62395f:.claude/handoffs/fix-whole-roads.md). No PR.
Code tip 94dfb5d76. On it: 4279 of 4279 affected tests (462 files, --base 74984ff89), smoke 168 real models and 0 page errors, build:site and build:web good. The hauls were played on f8fa6b92e and the two commits before it (after that only js/mining.js changed). In no haul or trip does a vehicle touch anything. He himself does by the bulldozer: 5.2 s in 1290 s, 6.9 cm at the worst (its haul, no LA; not compared with live, whose haul never sets off).
## BUG-630, cured. Paver to (100,-22) and home, low-loader home: true with seeds 7 and 11, with and without LA (before: false in all four)
1. With LA: llWayOut took the way home for granted from 260 u on, so the paver was let down 31 u off where the rig can't turn. Now looked at from everywhere (it finds ways from 420 u, under 0.7 s).
2. Without LA: the rig stood with its trailer turned 0.11 rad, but its shape on the map was one straight box; his way to the cab led through the trailer. Now two boxes (llTwoBoxes; js/machinepark.js, js/driving.js drvOtherVehicles).
3. A haul left state.isPracticing on, so returnVehicleHome refused. lowloaderTransport puts it back.
4. Let down more than 8 u off its place and facing another way, the machine waits until the rig has gone home (llTurnsBeside). Unit test only: no play since has let one down away from its place.
5. Excavator to (72,-60) never left its bay (sent sideways out of it): llLoadPlace getsOut, only for a machine in its own bay.
6. Dozer to (100,-22): he could not get round the rig standing along the walking grid's edge (x 88): js/scene.js pathGridEdge looks 36 u along it, was 9.
Live fails: excavator to (72,-60) and to (-150,-100), dozer to (100,-22).
## The two slow ones: right as they are
Pickup in the garage hall: the same drives to the metre; four times in and out of the cab, 2 to 3.5 s longer each (doors by hand). Dump truck home without LA: the trip before it ends 11 s sooner facing the other way, so the turn falls in the way home; the two together 72 s on both.
## BUG-618: the spoil goes to a side clear of every road (js/mining.js digOnRoad), where there is one (else any side, or a treasure close by a road could never be dug up), old piles on a road are moved. Unit tests only, not played.
## Next
Home 11 and farm 8 as whole roads (not begun), roads.jpg, BUG-600 (js/roadworks.js base: 1 + t/3 minutes at the stockpile, then the load is just shown: it needs something that loads it), 605, 606.
New, no numbers: the dump truck comes to stand 40 degrees crooked in its bay beside the excavator (73.0,-160.6; "near-enough", js/vehiclesolid.js vsStopped).
## Tools (paths by sed; set-up: trial-update4/setup.sh, the job list and jt.cjs from trial/update4c, tr.cjs from here)
h.sh <build> <la> <seed> <kind> <x> <z> a whole haul out and home, 3 to 12 min; no.sh its notes; pr.sh a short play with vehicles put down (out.js, far.js: ways home from places; lp.js: the loading place); ct.py trips beside the table. The play tool holds isPracticing: a way home goes through own(...).
