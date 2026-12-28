# Driving #64 (2026-12-25 and 28), branch fix/whole-roads (from fix/driving-end cf1ec84a, trial/update4c 4dc1b2ed merged in). NOT live, no PR
Steps of the task: 1 done, 2 nearly (see WHOLE ROADS), 3 looked at in each run, 4 NOT begun, 5 (BUG-577, tractors 2.5 to 3.1 % slower) NOT begun.
## Cured (each found in a run)
- roadworks.js rwClearLine/rwRoomFor: room for the whole machine, other vehicles, drawn things, ground, well inside the planner's grid; none beside the road: home to its bay (the mixer stood mid-road). rwTurnOf: only the machine whose turn it is stays on the line.
- roadworks.js rwLineSteep (+ js/blasting.js): no line over ground steeper than DRV_MAX_GRADE. The farm's stop itself was the dozer's 84 cm heap past the road's end: js/earthworks.js feathers the load into the side windrows (EARTH_FEATHER, EARTH_BERM).
- Paving: paver stays at the joint between two loads, roller behind it; hopper filled further back where the truck has no room past the end; within RW_ARRIVE and moved counts as there (rwDrive).
- Culvert: headwalls level with the shoulder, pipe wholly under the ground: machines drive over it. (Standing 34 cm out they went through it, 338 cm; at 45 cm the paver stuck on it.)
- BUG-584 js/driving.js drvInSea: past the grid's edge the sea was ground, the low-loader turned round in it. BUG-585 js/plants.js plantToPanel: from the west he never reached the asphalt plant's panel.
- js/lowloader.js: let-down places reached with room to spare first (LL_EASY), what held the rig once is kept further off (drvState.articMet), a machine 1 to 2 u short goes on once the rig is home, way home looked at up to 260 u.
- js/vehicles.js waitForDriveArrival: getting on along the planned way counts as progress (a slow machine on a long way round was given up after 40 s).
- js/jobtools.js: the survey kit is laid clear of the machines. js/scatter.js, js/realism.js: grass keeps off his roads and concrete by their real width (rw; `hw` without `hd` blocked nothing).
## The checker (scripts/solid-page.js)
Vehicles: 'windrow', 'survey stake', 'survey flag' are no touch, by those exact names only. The road's bed, ditches and lines are named 'road ...' = ground, for the game (js/solid.js) and the checker.
## WHOLE ROADS: see the end
## NOT done / open
- 80 trips beside live: tools ready by trial-update4/setup.sh; live = main 5045ba95 (worktree build). test:affected --base NOT run as a whole. smoke, build:web NOT run.
- Pictures: roadpic.cjs (about 1.5 min a picture; paths from t/: ../w16). Only the subgrade of home 11 was looked at, before the grass cure. Grass-free road, concrete, finished road: NOT seen.
- With LA the rig was held at (69,-100) with the paver on; it let it down and it went on by itself. LA rig did not get home from (105,2) (before the 260 u rule; not played again).
- A new dump truck is worn out (oil) within one road, about 6000 game s: the check now services all vehicles at each step, the game does not. New, not numbered.
- Heating the bitumen from 15 C takes about 15 min of game time: is that within "short job times"? Not changed.
- The farm: soil roller "no path" from (-46,-39) to (-66,-60) once (that was the grid edge, cured after).
- He, not vehicles: gloves in his hand 10 cm, 6 s on a walk with the farm run; parts of cabs 7 to 12 cm as he climbs (BUG-573, another machine's).
## Tools (fix-whole-roads/)
Run fix-solid-vehicles30/setup.sh <scratchpad>, copy fix-solid-vehicles32/* and fix-driving-end/* and then these into <scratchpad>/t, put your scratchpad path into them (sed). bld.sh <new name>; node mkroad.js; node mkstep.js; fr.sh tag "home:7 home:11 farm:8 la:9" <name> (four side by side, about 45 min); wx.sh <s> <files> waits for news. The runs print PROG lines and o/snap-*.json after each step. Never rebuild into a folder a run reads from.
Check settings: as fix-driving-end.md, and oil and wear reset at each step.
