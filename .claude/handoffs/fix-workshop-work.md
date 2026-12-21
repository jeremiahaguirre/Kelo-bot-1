Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). main d6a3f03 merged at 6846ded. Head: see git log (8f92074 + this handoff).
Jeremiah: "his hands are empty ... you should be able to see his progress", every workshop machine. Small Kelo (arm 0.44 m). Heavy items by forklift, never by hand.

Done (#6)
- 6846ded main merged (GEMINI.md conflict: both sides kept); affected 62 files pass.
- a3bf688 garage: a job stopped part way sets the wheel/rotor down (js/garage.js garageLetGo = plan.cleanup, run in runMachineJob's finally, js/machines.js): on the car if its side is within 0.9 u, else on the floor in front of him. tests/garage-let-go.test.js 4/4. Not run live interrupted.
- 3e263a7 no snow indoors (js/seasons.js): inSnow false under the Workshop roof (workshopAreaAt), checkSnowStuck skips on indoorTrip.active. tests/snow-trip.test.js +2 (fail on old code).
- 9a07dd9/8f92074 heavy furniture (coordinator chose option (a): the bench in the wing has machines 1.7 u in front of it, the forklift can't reach it). plan.heavyKg picnic 80, doghouse 45, kayakrack 40, treehouse 120; 'forklift' added to their tools. buildProject: not started unless the forklift can go; sawn at the bench (projectBenchWork opts.sawOnly), stack carried to hangar parking bay 1, assembled there (opts.saw false), then projectForkliftOut: driveVehicle near it, forks set to width by hand (projectSetForks; js/forklift.js tines now each in a group, carriage.userData.tines), projectSeat, forks in at projectForkFit height, lift, back out, driveVehicle to the spot, lower, back off. projectWaitingOut keeps a built piece for the next try. tests/project-heavy-forklift.test.js 2/2 (fits: picnic y 1.02 u, doghouse 0.01 u spread 0.2, kayak 0.25, treehouse 0.86). affected 75 files pass (before 8f92074).
- Live picnic (scripts/live-bench-build.cjs picnic, forklift given): sawn at bench, assembled in bay (+213 s), walked out, drove forklift in, forks under, lifted (load 1 child), backed out; then "Carrying the picnic table on the forklift" returned interrupted at 366 s (driveVehicle false or stopped(): NOT traced). 0 page errors. Hands to reach: placing median 11.6 cm but max 2359 cm (not traced); finishing median 7.8, max 15.1. The script's armful never reached his hands (carried 0: free-will snow look-up raced the stub), so no stack this run.

Next
1. Trace the failed out-drive: js/projects.js projectForkliftOut step 3 (driveVehicle(v, drop, ..., { rotY })); log driveVehicle's return and keloCantReach; the spot from buildSpot may be unreachable for the loaded truck. Then the 2359 cm reach max in "Putting it together" (log per frame in the script; bay floor y from workshopHangarBays().y vs wsGroup WS_F1?).
2. Script: wait for the snow look-up to end before stubbing fetchFromStorehouse (scripts/live-bench-build.cjs ~line 30), so the stack is carried.
3. Rerun all four heavy plans live; check doghouse fork spread step ("Sliding the forks closer"), treehouse set beside its tree (then it still appears in the tree: same jump as the old hand path).
4. Garage live to the end: the tire-changer cycle is 41 game-min (CYCLE_MS=20000 did not shorten it: WS_CYCLES key is not 'garage'); shorten that cycle's key, then run JOB_OPTS='{"service":"tires","vehicle":"A dirt bike"}'. Last run reached the tire changer only.
5. Survey: electronics js/electronics.js carry() 131, laser 85/92; additive js/additive.js 94-110; CNC js/cnc.js 284-286/314, 162/167; glass js/glassstudio.js 256/258/319; welding js/welding.js 851/894/939/1068, js/workshop.js 184/225; Explore camera js/explore.js.
6. Full gates before ready: npm test, build:site, build:web, smoke, old-save load (main's _site save, same port). NOT run in #6.

Open findings
- Assembly in the bay is on the floor: low parts may be out of his reach (not measured separately).
- The forklift drives with forks raised to the gap height only after arrival; tilt 0.08 rotates the carried piece slightly.
- Snow look-up status ("Learned how to travel on snow") overrode step titles during the run (a free-will job started before the build, not the indoor wading).
- Lathe ~20 cm at the rest; indoor root ~0.42 u lower walking (accepted as low-fps artifact).

Commands
- `node --test tests/project-heavy-forklift.test.js tests/project-bench-work.test.js tests/garage-let-go.test.js tests/snow-trip.test.js`; `npm run test:affected`
- `npm run build:site` then `PORT=8957 MAX_S=500 node scripts/live-bench-build.cjs picnic <shots>` (lines show fork [x, z, loads])
