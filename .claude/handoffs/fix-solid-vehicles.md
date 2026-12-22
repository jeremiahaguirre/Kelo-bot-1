Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #28 (2026-12-22), branch fix/solid-vehicles. Part 1 (BUG-233) NOT ready: no full gates, five kinds of trips left
Holds trial/fiftysixth 12c92f65 and fix/solid-world 3fb201ec (merged, one checker). NOT in it: origin/main after e5e634b7. Commit as jeremiahaguirre, no AI lines, no force-push, only this branch.
## Done
- The common cause: the planners knew drawn things only by cells of 0.75 u (thin posts missed, gaps shut), the last check by the centimetre. Now both ask the same squares: js/vehiclesolid.js vsNearGrid (distance to what is drawn, for each route cell), vsPlanBoxes and vsPoseHits (the whole drawn body); used by drvFindPath, manHardGrid/manPoseHits, rigFit/rigClear. Heights in 8 bands (VS_HIGH), so a truck passes under a chute.
- Slowing down in time: vsAheadCap (manApproach, manPose), the last bit at 0.9 u/s. Stopped within 3.9 u of an unposed goal counts as there. A goal that can't be reached: the nearest reachable spot within 9 u.
- Machine Park (js/machinepark.js): excavator, dozer, grader, dump truck, compactor each their own place in the east row, 2.5 u apart (PARK_WALK), the rest west, 8.5 u apart. Before, he could not walk out from between excavator and dump truck. The tandem roller now lives west (x 8): 45 m instead of 14 to the same place.
- Drawn faults cured: plant barrier opens (plantBarrierFrame), a long brace across the mixer's bay (batch.py, rebuilt in Blender), mast, weighbridge deck and display, two yard posts in the roads, the depot's apron laid on the ground (it hung 0.4 u up).
- A truck's outline on foot is its body, not its mirrors (drvSize foot, parkBody). A manoeuvre that ends within 1.05 u of its goal stays there (MAN_ENDS). returnVehicleHome no longer turns it straight on the spot.
## Numbers (steps finished; vehicle seconds in things; metres; one run each)
- main: 24 of 43, 280 s, 3,825 m. This branch (build of 8f, before the last commit): 30 of 43, 13.6 s, 3,357 m, 12.4 s of them in the unfinished haul v7. Vehicle in vehicle main 70 s, here 0.5 s (v10, not looked at). main's v1 to v7 were counted with the checker before the merge of fix/solid-world, so measure both again with one version.
- After the last commit, one run by probe, not by the checker: v9 finished, 196 s and 294 m (main 206 s, 300 m).
- Tests: npm run test:affected on 69bcd53: 35 failed lines in 5 files, all one cause (drvSize measured stand-ins without a model again), cured after it; those 5 files and 3 more then pass 48 of 48. The whole affected set was not run again.
## Next
1. Trips still worse than main:
   - v7 haul: the excavator, off the route grid (x > 88), drives at its place (92.7, -110.2) and its boom, 9 u ahead of it, meets the hall's corner (87.1, -113.9). manPlanJob in js/rigplan.js plans nothing for a crawler off the grid; give it manSpinPlace's way in, or a load place further from the hall (js/lowloader.js, lowloader-load-place).
   - v6 tow: hooked up and lifted, then no plan with the load (rigToJob, load), and it falls back to a turn in 4 legs that would push the pickup. main gets there. Look at rigFit's load part and the towWork boxes (maintLiftGround).
   - v4d bike: stops against the tractor at (29, -1), cannot turn away; main finishes that one trip.
   - v3b grader to (20, -140) is inside the hangar: false on main too, but it takes 139 s here; it should say so sooner.
   - v1b's second trip is 13 percent longer (141 against 124 m), v8 boat trip turned back on both, v10 the dump truck does not get out of the hall (both), paver "false in 0 s": 67 u is more than a crawler drives itself without a low-loader (llTransportWanted), "home false in 0 s": not looked at.
2. Reservations for the truck lane, gates, garage doors: not written. Scripted moves not on the check: js/blasting.js 445, turnPlaneTo, js/farmhaul.js, roll onto the hitch, trains. js/forklift.js forkliftDrivePoses with Forklift (js/liftsolid.js; scripts/solid-page.js on fix/solid-forklift is the version to take).
3. Things in roads, whole list: probe roads.play. Left: Park Lane runs 2.4 u from the hangar wall at z -144 (js/roads.js, Signs and roads #1), plant legs 4.1 u from the loop's middle.
4. Tests to write: vsNearGrid against vsPoseHits, park places clear of each other, barrier, vsAheadCap; frame time in turns with main on Low and High (vsNearGrid, vsAheadCap, vsLookAt and 8 bands not measured; Performance #8, fix/play-freeze5, was asked to profile 69bcd53); old save with machines on the old park places.
5. Then BUG-128, 195, 212, 213, 20, BUG-239; full gates on a clean checkout.
## Unverified
- How it looks: no picture taken of the depot slab, pump feet, barrier, braces, moved posts and mast. Old saves. Frame times.
- /site-b2 in this machine's root: a stray copy of _site from a script of mine, not deleted (needs a person's yes); it goes with the machine.
## Commands
- npm run build:site, copy _site to a NEW folder; SITE=<it> LOG=1 JOBS=1 MAX=600 node scripts/solid-check.cjs v7 out.json. Parts also one vehicle at a time: v1a, v1b, v2a... A failed trip prints what the driving wrote down.
- One question in 15 to 60 s: ARG='{...}' node .claude/handoffs/fix-solid-vehicles-probes/probe.cjs <site> <file>.play 90 : map (route map with the reason of each shut cell), what (what is drawn at a place), fine, trace (a drive second by second), haul, tow, v9b, roads.
