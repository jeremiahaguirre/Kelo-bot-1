Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #24 (2026-12-22), branch fix/driving-hands: NOT READY, full gates not run
Code head 9703a003. Holds fix/tow 4bea3b54, fix/smooth-moves b71552d2, main 76d9a65a. Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent".
## Done (live = real time in the browser)
- BUG-127: whole pours live 12 of 12 at c87768f4, 6 of 6 at 777f8e98 (the last live build): 0 stuck, 0 give-ups, 0 jumps. Off the route grid the footpath planner made the way: now drvEdgeRoute (js/driving.js), by East Road, or straight over the edge within 25 u of it. Corners: manCorner (js/manoeuvre.js), rigCornerJob and RIG_FINE (js/rigplan.js). Mixer and wrecker go home behind the Workshop (DRV_TAIL_MOUTHS).
- BUG-138: found: a vehicle inside something solid was put outside in one step (2.35 u): now a little a step (js/motion.js keloEaseOut, test only, after the last live build). Not proven to be Workshop #15's case: at 9.9 u/s one slow frame (10 steps) also moves it about 1.8 u. Excavator to the hall live 2 of 2, 0 jumps.
- BUG-142 (on main too: js/kelo-cab.js was the same): bars and nearest hand (KELO_GRAB_BARS, keloCabGrabWay). Test rig (adult body): 45 to 70 cm before, under 20 while he holds. Live (classic body, shorter arms): 7 vehicles at 777f8e98, while held at most 15 cm, wheel at most 4; 6 more only on the build before (d42d9c7a), at most 8 and 2. 4WD tractor and tow truck: no live result.
- Tow job from the pass live: true, 0 jumps, hands at the wheel-lift at most 15.5 cm (was 20.8).
## Next
1. BUG-128, coordinator: no body corner in the town. Middle: 0 frames in all 18 pours. Body, 777f8e98: 0.96 u at (17.7, -8.1) from start [36,4.8,3.14,0,5] (9 rig-plan-none, 3 stop-building), 0.18 and 0.21 at (14.3, -29.8), 0.03, 0, 0; c87768f4 up to 1.33. Only with an empty yard. When every plan fails, plain steering drives on through the corner. Look at: hold and plan again from further back instead; why it fails live but not in the fast probe (52 of 52, at most 0.1).
2. BUG-143, excavator on the ramps: NOT fixed, live p99 still 78.6 cm (median 0.4). lowloaderRest took away the 20 degree tip in one frame, so that was not the cause. Log which frames: run.sh ll below, hook H in fix-tow-probes/ll.tpl.
3. BUG-144: sliced (articRouteJob, drvArticLead), same route by test. Live effect NOT measured: ll.tpl cuts its SLOW list at 900 characters, all before 7 s. Raise that and rerun.
4. BUG-142 rest: excavator never holds its bar live; mixer 0 frames held going up in one run, pickup and combine 0 going down. Tow truck's climb not measured.
5. Merge origin/trial/thirtysixth (d73e1783, coordinator's order). Conflicts: GEMINI.md, js/assembly, explore, garagehall, projects, weldgloves .js, tests/walk-results.test.js (from smooth-moves). fix/woodshop-north3 845af2f0 changes vehicleRideFrame. Then full gates once, one sha.
## Open findings (not numbered)
- Excavator to the garage hall stands 90 degrees or more off the heading asked for, on fix/tow too (off the grid no turn is planned for tracked machines).
- Pickup, (20,-140) to the hall: 1 fast drive gave up at (72.7, -111.8), the same drive passed again.
- Mixer facing south beside the Workshop's wall (65.7, -20.7), trucks parked: gives up in the fast probe.
## Commands (probes in .claude/handoffs/fix-driving-hands-probes/)
- Pours: ROOT=<_site> SECS=570 OUT=<dir> par.sh pour-from.page '[x,z,rotY,parked,seed]' ... (3 at once); climbs: climb.page "['A dump truck']"; excavator-hall.page.
- Fast, tuning only: "const SHOW=0;" + fast.js.inc + your lines (mixer-random.inc needs PARK, LIM, TR, SD; other-vehicles.inc LIM, NAMES) in one page, run by fix-driving-next2-live.cjs. Compare with an older build before trusting a change: it showed the garage hall broken by mine.
- ROOT=<_site> .claude/handoffs/fix-tow-probes/run.sh ll quarry '{"x":-150,"z":-100,"from":[104.7,-110.2,-1.53]}' 560
- Tests: long-truck-corners, lowloader-ramps-smooth, kelo-cab, rig-plan (all pass; other tests not run since the merge of main).
