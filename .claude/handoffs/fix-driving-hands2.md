Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #26 (2026-12-22), branch fix/driving-hands2: pours on the last driving code running, full gates NOT run
Holds fix/driving-hands, fix/smooth-moves b71552d2, trial/thirtyeighth, origin/main 25c5644d and what came after it (merge 491245e1). Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done (live = real time in the browser)
- BUG-143: whole low-loader haul, hands in the excavator's cab: p99 0.9 and 0.7 cm in 2 runs (main, same drive: 51.7).
- BUG-144: longest frame as the haul sets off: main 1206 ms, branch 109. (A freeze of 1.4 to 2 s about 13 s after start is on both: the game stepping its graphics level down on this slow machine.)
- BUG-138: excavator to the garage hall, 0 jumps in 2 runs. BUG-142: nine machines, the bar held up and down, at most 15 cm.
- BUG-20: the light lay under the drawn road; now a beam laid on the road point by point, seen in a picture (the beam by itself).
- BUG-184: keloCabPace (js/kelo-cab.js): test at most 2.5 u/s for 20 cabs (before up to 7.9). Live bulldozer down: at most 4 u/s in a frame (before 12).
- BUG-128: (a) the corner searches were chance: finer moves and cells (RIG_AIM_TRIES), 99 of 101 planned turns found (before 27 of 32); (b) "no way back" switched the guard off: manBackRoom, and it never switches off now; (c) a planned move could go up to 0.55 u into the town in its first 3 u: manDeeper; (d) held or backing up there counted as stuck: drvState.pullOn = { town }.
- BUG-183 and the give-up at (146.8, -21.8): he waited to be ON each point of the plants' loop and circled it; drivePassing (js/vehicles.js). From (118, -16) to the chute 69 s (before 169).
- Pours: 12 of 12 on b1158514, 0 give-ups, 0 jumps, 0.00 u of the body in the town. On earlier builds 2 of 6 failed with the e-scooter left at (24, 4) in the yard's road, which shuts the corner (fast probe 0 of 3 with it there, 60 of 60 with it at its dock): now it is driven right to its dock (waitForDriveArrival, docking). 2 pours jumped 2.3 u where a loop was found at once while it rolled: fixed (manStart, ready), test.
- Wheels with no grips (low-loader, wrecker): the rim slides through his hands past 0.9 rad (js/kelo-clips.js). He no longer leaves for a new place while walking to a vehicle (js/plants.js noticeNewPlaces).
- BUG-212: manApproach (a long truck slows down before a sharp corner), manRollOut (it brakes to a stand, the turn is planned from there).
- BUG-213: driveSpin, driveSpinFirst (js/vehicles.js), manSpinPlace: a crawler turns on its spot, or a few units out and goes in straight. Live at the garage hall: heading as asked, 0 jumps.
- BUG-195: not reproduced (rig at 30 fps, 20 cabs, both bodies: a palm moves at most 13 cm a frame climbing out; live 12 machines: 12 cm). Asked for the recipe. The 31 cm in the low-loader's cab was his hand going from the wheel to a lever in one frame: now 0.45 s (js/cabs.js cabHandWay). Test for 20 cabs is in the suite.
## Open
- Old saves (oldsave-half.cjs, made on main): half a pour: 0 errors, mixer in its bay, the pour dropped with its forms (by design). Half a tow: not proven yet, on main the tow did not start in the probe.
- Anything small left standing at about (24, 4) still shuts the corner for the mixer.
## Commands (.claude/handoffs/fix-driving-hands-probes/, run by par.sh or fix-driving-next2-live.cjs; at most 3 browsers)
- pour-from.page; live-out.page (one drive, every note); climb-pace.page; wheel-hands.page; oldsave-half.cjs <old> <new> <pour|tow>.
- Fast, tuning only: "const SHOWN=6,NN=16,LIM=62000,SD=1,UMIN=5;" + fast.js.inc + near-corner.inc; one-start.inc for one start with its trace.
