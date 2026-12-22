Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #22 (2026-12-22), branch fix/driving-next2
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR changes. Coordinator: "@parent". Holds main 6451e74d.
Gates on 940b16d8: npm test 2682 of 2683, the one failure a test sandbox without keloClock, fixed after (its file passes, the full run not repeated); syntax, names, both builds, smoke 148 models / 0 errors, old save from main (with a rowboat, canoe and mixer) ok.
## Done (live = whole job in the real game, nothing drawn, 0 page errors)
- Boat probe: the game was right; a practice ride he had queued held the one drive at a time. The probe waits now. Out and ashore true.
- BUG-99: farm.js farmLineUpPath/farmApproachStrip, scene.js walkWatch. Whole spreader job live, no give-ups.
- BUG-100: forklift-sheet-bed 313 -> 21 s; plan identical (md5), ground heights identical at 70,420 points.
- Mixer: bay with the hopper under the chute (plantsite.js PLANT_HOPPER_BACK), driveVehicle opts.lineUp, plantPourStop. Whole pour live, 0.04 u off the mark, hands <= 3.8 cm. Old saves' mixer moves up to the bay.
- Grader: whole job live, hands <= 3.3 cm; pedestal 30 -> 12 cm wide, shin 14.8 -> 1.6 cm. Wheels 3.5 cm forward in mixer, dump truck, grain truck, combine: belly clear.
- keloClock/keloTween (scene.js): one slow frame counts for at most 0.1 s. Used in assembly, trips, lowloader, grading, maintenance, fueldepot.
- Airplane: arcs of 16 u, go-around from where it is (assembly.js planeLinePoints, planeFromLine; flight.js).
- Garage hall drive-through, tree-felling dozer, forklift to floors 2 (E1) and 3 (W1): live, 0 jumps.
- Boats clear of the dock (DOCK_SLOTS z 13.2, canoe 14), boatTieUp; a seat he made is sat down on over 2 s.
- KNOWN in tests/walk-results.test.js: earthworks, maintenance and wading entries fixed and removed.
## Open findings
- All 7 CONCRETE_PATH_SEEDS (plants.js:830) x 4 shifts are blocked by newer buildings: he never finds a spot for a concrete path himself (live, 'no-spot').
- Other `performance.now() - t0` movements outside driving still skip after a slow frame (solarwork, snowwork, woodshop, lacoast, lashops, pastimes, projects): not changed.
- A second mixer waits 17 u behind the first in the load lane: only read, not tried.
## Commands
- ROOT=<_site> SECS=100 node .claude/handoffs/fix-driving-next2-live.cjs .claude/handoffs/fix-driving-next2-pages/<spread|boat|bay3|mixer|grader|plane|hall|tree|lift|seat>.page
- Seats: ROOT=<_site> OUT=<dir> ONLY="Motor grader" node .claude/handoffs/fix-driving-next-seats.cjs
