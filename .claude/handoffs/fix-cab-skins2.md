# Cab skins #5 (BUG-666, BUG-667), branch fix/cab-skins2 from fix/cab-skins 3d6bde83e. Not live, no PR.
## BUG-666: on and off on the side his steps are on
- Measured, Classic forced to the other side: 19 of the 20 cabs 14 to 27 cm (trunk or legs), not the helicopter. In play on the old code: 41 jobs, 172 in, 168 out, 1 wrong (excavator on the low-loader's deck, every time that round is played).
- js/boarding.js chose the place without looking where the steps are (it is loaded after js/kelo-cab.js, whose own turning to the steps' side it undoes). js/ownside.js, last in line: a place on his own side (the door's own stand, beside the door, up to 1.2 u along); only then the other side.
- Shut in as he is about to get out: `ownSideRoll`, straight on or back, 6 u at most, over ground the machine has room on (the ground, the town and what is drawn by the planner's squares, what is in the lists by its own outline), only on with something behind it. Called at the end of driveVehicleRun (not when he stays in his seat), by farmUnboard, wnPark, gradeGetOff.
- A door he works by hand has one place to stand (KELO_DOORS way[0]); from further along it opens and shuts by itself, 20 cm through his legs: so then it rolls as well.
- js/lowloader.js: into a machine on the deck on ITS steps' side (loaded backwards they are on the rig's other side).
- Not done: choosing the stop beforehand. Left: getting IN where the machine is shut in and no place along it is free.
- Test: tests/own-side.test.js.
## BUG-667
- THE NUMBERS WAVERED BECAUSE HE LOOKED ABOUT AT RANDOM while he climbed in (js/animations.js: the idle looks also run while riding, half a radian aside): the same bow gave 0 or 15 cm. At rest while he climbs (vehClimb): the same bow gives the same number to about 1 cm. Every bow kept before was found on that noise.
- Measured on that code, all 18 cabs, 30 skins (all.sh, 13 min): 21 ways over 10 cm, 27 before.
- SOFT=4 of cs.cjs: every frame, and with 4 cm more head as well, so that a tip that just misses an edge counts. Search on that.
- when.cjs says WHEN: dump truck, grain truck and wrecker were not on the climb at all but at the door (u 0 in, u 1 out), where the search never changed the bow: the first `in` key and the last `out` key hold there too.
- Aurora's antlers went into the tank's box as he turned to go: KELO_DOOR_FAR, 0.35 u further from the door.
## Tools (.claude/handoffs/fix-cab-skins2/; the paths in them name a scratchpad)
wall.js/.sh: a wall beside his door as he gets out. probe-full.js + site.sh: a copy of the site that logs which side, for all-jobs.cjs --skin; sum.cjs reads it. spot.cjs: he gets out at a given place. cs.cjs: cab-skins.cjs with SOFT and several pages in one browser. own2.cjs: the search, in and out judged apart (own.cjs put <dir> writes the winners). list.cjs: what is over 10 or worse than live. all.sh: everything. when.cjs: at what moment.
