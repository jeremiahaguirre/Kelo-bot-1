Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #23 (2026-12-22), branch fix/tow
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR changes. Coordinator: "@parent". Holds main 9e1bc4ed, fix/driving-next2, fix/garage-yard, fix/play-freeze2. js/manoeuvre.js is Driving's.
## Results
- Gates on 3b48f6e5 (origin/main 9e1bc4ed merged in): npm test 2806 pass, 0 fail, 0 skipped; syntax, names, both builds, smoke 148 models / 0 errors; old save from main (boat trailer, boat, low-loader) ok, 0 errors.
- Live, all BEFORE that merge of main, 0 page errors: whole tow job (towed in, repaired in the hall, wrecker home) from the Workshop, pass, farm, lake: true, 0 jumps, nothing driven through; wheel-lift hands at most 20.8 / 18.1 / 16.8 / 18.6 cm. The lake run has the door fix, the other three the build before it.
- Bowser, boat trailer, low-loader (excavator to the quarry): true, 0 vehicle jumps. Home from the hall: pickup, dump truck, tractor, mixer, grader, wrecker true.
## Done
- BUG-121, js/rigplan.js: turns past the route grid (x 88), a load on the hook driven forward only on planned curves, others' boxes and the load kept clear. maintTowEnds (maintenance.js) tries both ends, best first. The load comes up and goes down with the arm (no jump). Lever box on the wrecker; he works the levers and straps both tyres (hands 10-15 cm).
- BUG-124: manDistCells compares in 32 bits, 3000 cells (16 -> 0.4 ms; 616 random turns, 0 lost).
- Routes past x 88 go round parked vehicles (drvOffGridPath); before, the wrecker drove home through the pickup.
- manRouteOpen: a turn is not aimed into a wall (pickup gave up at the Workshop's corner, on main too).
- Boat trailer: strapped from outside the cab (he drove round it), no turning on the spot, trailer row moved (TRAILER_SLOTS; the post office's table and the lake were in the way). Old saves' trailers are moved to it on load.
- Low-loader: its place was inside the VS-3 bay, now (-5, -84) (old saves moved on load); lead-in when the pose has no direct route; shortest lead-in; the excavator is drawn on the ramps he rides (it crawled through the trailer), new haul pose.
- keloWalkStep: a planned path waits when its step is taken back (the wrecker jumped 1.4 u when the Workshop's door opened).
## Next
1. BUG-127: mixer 'stuck-at-edge' at (18.4, -5.7) and (18.7, -7.7), vehicle yard to Town bypass; 2 of 3 pours fail. Merge origin/fix/smooth-moves (b71552d2) first, its handoff has the runs. Not looked at yet; BUG-124's fix and manRouteOpen are in, so repeat it first.
2. BUG-128: mixer's body in the no-vehicle town on the bypass. Suspected, not proven: drvFindPath (js/driving.js) does not widen the town grid by the truck's half width.
   Proof for both: 3 of 3 whole pours live, 0 frames in the town.
3. BUG-138: the excavator jumped 1.78 u in one frame driving to the garage hall (1 run of 2, Workshop #15 on fix/woodshop-north 7333f7ce, not on this branch). Not looked at. Here it was drawn 1-2.7 u off its height when he rode it on or off the low-loader; fixed, may be the same: repeat it on this branch first.
## Open findings (not numbered yet)
- Climbing in and out, hands to the grab handle: dump truck up to 65 cm off, pickup 31 cm. Not compared with main.
- Excavator on the low-loader's ramps: hands median 2 cm, but at least 1 % of the frames up to 78 cm (was median 38). Cause not found.
- articRoute (low-loader) still plans in one go: frames of 100-200 ms each, a few in a row.
- A pickup broken down on the beach (59.35, 9.4): lifted, but no forward way off it; tried again later.
- In deep snow without chains the pickup and dump truck stay at the hall (canDriveThere, the winter rule).
- The wrecker's own old turn: manoeuvre.js drops headings within 10 degrees, a 16 u truck turns 6 a move (rigplan.js uses 5); on the grid left as it was.
## Commands
- ROOT=<_site> .claude/handoffs/fix-tow-probes/run.sh job pass '{"x":63.5,"z":-44,"r":1.776}' 410 (others in that file); node --test tests/rig-plan.test.js
