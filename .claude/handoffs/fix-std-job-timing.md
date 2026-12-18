Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Job timing • 2026-12-18
Branch fix/std-job-timing. Code head 891fbe20 based on main 602bec74. Main advanced to 9c0399bf. No merges or approvals.
Jeremiah specified in-game minutes plus travel and setup. At the default rate each game minute takes 30 real seconds.
## Done
- 3dbaa23f adds game-clock timing to turning, assembly, field passes, farm chores and processing, mining, plants and quarry work. Long stationary jobs keep their active lock. Missed field strips earn no work credit.
- 3dbaa23f controlled browser check with autonomous choices paused, supplies stubbed, rendering suppressed and travel bypassed measured 150.05 real seconds of wood turning and 155.10 at the station, zero page errors.
- Flat 60 Hz locomotion simulation projected one pass over 25 strips at 29.93 game minutes of plowing. Turns, setup and access are extra.
- ce610271 and 891fbe20 time garage work by phase and oil handling by capacity. Battery 5, tires 20, engine 115 and topsoil stripping 20 are calibration choices in game minutes.
## Next
1. Start at tests/job-timing.test.js and js/farm.js:678. Run a whole field live, recording setup, turns, work and travel separately.
2. Check long batches, pause and reload at js/farm.js:691. A 400 kg flour batch at 40 kg/h takes ten game hours. Timed phases do not all checkpoint mid-work.
3. Coordinate with driving before integration. See js/quarry.js:499,565,571,597 for unchecked farmGo fallback results when driveVehicle is absent. Normal drives check failure. See fix/std-vehicles2 for plant arrival guards.
4. Review overlap with fix/workshop-work and fix/std-workshop. Obtain independent review and follow the trial gates and Jeremiah's approval process before merging.
## Waits and limits
- The movement probe on fix/std-movement-probe reproduces 78.490922 units under three triggers. The historical trigger remains unknown. Driving owns the haul proof and vehicle model dependency.
- Workload estimates beyond Jeremiah's examples need playtesting. No complete live job sweep, old-save check, full suite or trial merge on this branch.
## Checks
Run node --test tests/job-timing.test.js, npm run test:affected, npm run build:site and then npm run smoke.
- 891fbe20 passed syntax, diff checks, 12/12 timing tests and 112/140 affected test files selected and passed. Site build 4786e9a41344bcb7 contains 356 files.
- An overlapping rebuild produced 181 HTTP errors. After build completion the final smoke check with temporary Chromium and 240 s navigation timeout loaded 103 models with zero page errors and zero local HTTP errors.
