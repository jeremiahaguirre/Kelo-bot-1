Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Smooth moves #1 (2026-12-22), branch fix/smooth-moves
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR. Coordinator: "@parent". On driving-next2 fd9a9ea5, holds main a4ac9ba5.
Gates on 45a09359 (after it only this note): npm test 2798 of 2798, 0 skipped; syntax, names, both builds, smoke 148 models / 0 errors, old save from main a4ac9ba5 ok.
## Done
- BUG-118: seen movements run on keloClock/keloTween/keloPoseTime (js/scene.js): additive, basements (carried things, AS/RS, indoor walk at most 0.1 s a frame, was 0.5), chores, cnc, explore, eyecam and visit cameras, farmhaul truck, forklift mast, glass studio, interiors, lacoast, lashops, lastudio, loading bay trolley, machines, paintstudio, pastimes, printer, projects, quarry dust, reading, snowwork, solarwork, welding, wind, workshopbuilding (wsAnimate, door gate). woodshop.js and workshopnorth.js: clock lines only, own commits. weldstudio.js had none. After the merge also garagehall, weldgloves and welding.js (not run live). Live: a 0.9 s hitch moves nine shared helpers on by at most 7% of a 2 s movement in one frame, 0 page errors.
- tests/plain-clock-moves.test.js finds new ones by search; job lengths, world time and measurements are named there with why. It does not search steady swings (sin of the clock): the larger ones use keloPoseTime.
- BUG-117 (plants.js CONCRETE_PATH_SEEDS, CONCRETE_PAD_SEEDS): Main Street's west end to the Promenade; trolley park to it; loading bay to the lake; along the shore; a pad by the campfire. Clear of obstacles, roads, bay slab. The mixer stands at the road's side (plantRoadsideStop). He picks all four paths and one pad (live).
- Second mixer: in the load lane the first drove through it (centre lines 0.03 u). Now it waits in the yard (PLANT_MIXER_WAIT, plantsite.js plantLoopWaypoints); the first comes back 8.96 u clear. Old saves' one is moved out.
- KNOWN list (tests/walk-results.test.js): all 8 'for their owners' entries fixed (assembly, projects, shopmaker).
## Open findings (not fixed)
- The mixer's drive to the west meadow is not reliable. Whole pour live 3 times: 1 complete (batched, poured, washed out, back in the bay, hands <= 4.8 cm); 1 poured, then he gave up driving home (18.7, -7.7); 1 gave up on the way there (18.4, -5.7), 'stuck-at-edge', nothing poured, he tries again another time. The corner from the vehicle yard onto the Town bypass, between the Disposal Pit (20, -9) and the town.
- On the bypass the mixer swings out of its lane into the no-vehicle town: middle at z -22.4 (zone from -24), 286 and 43 frames in two runs, 0 in the third. The town grid is not widened by the truck's half width (js/driving.js drvFindPath, `town`).
- The second mixer, driven by hand from its place and back: centre lines 3.79 u at the closest, and it ends 0.41 rad off square. The game itself never drives it (findVehicle takes the first).
- A walk that gives up while cooking waits 10 min (o.restUntil); not run live. None of the 8 KNOWN fixes was run live.
## Commands
- ROOT=<_site> SECS=560 node .claude/handoffs/fix-driving-next2-live.cjs .claude/handoffs/fix-smooth-moves-pages/<pour|two-mixers|second-mixer|bypass|hitch>.page
