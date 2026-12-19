Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Kelo-1 new chat handoff • 2026-12-19
Address the user as Jeremiah in every message and give regular progress updates. Follow Claude’s approval process. Never merge, trial merge, tag or release without Jeremiah’s explicit approval.
Continue fix/std-job-timing at code 7cc0af47. Base 602bec74. Last checked main 32ff653f. Its two commits since b6c7b982 changed only brain/growth.json. No integration performed.
Start with git status -sb and git ls-remote --heads origin. Read .claude/handoffs/fix-std-menu.md on fix/std-menu and relevant Markdown on current main. Check for overlapping work before edits.
Driving owner fix/std-vehicles2 06a89dfa, probe fix/std-movement-probe 1ffe5236, fix/std-workshop adf591d2 and fix/workshop-work 6b67c871. Recheck their heads. Preserve owner changes.
Jeremiah wants realistic durations across jobs in game minutes, with travel and setup extra. Default 30 real seconds per game minute. Lathe 5 and plowing 30 are examples. Other durations include design estimates.
## Latest fixes
- 7cc0af47 removed the 2% allowance for field inputs, hay and vegetable seed. Vegetable plots request missing seed, compost and drip tape. Field completion rechecks supplies after parking.
- 7cc0af47 keeps completed passes and original machine ID in f.op through failed parking. The field stays unfinished until parking and input checks succeed. No repeated hitch or passes in the retry test.
- 7cc0af47 stores grain once and records F.cartReturn for outstanding unhitching and parking. Failed returns block success. The retry test stored 3 t once through two failures.
- Tests in tests/job-recovery.test.js simulate failed routes. They serialize the field operation in isolation. Full save and restart during returns still needs verification.
## Earlier work
- 3dbaa23f timed turning, assembly, farming, mining, plants and quarry work. Earlier controlled wood turning measured 150.05 real seconds, 155.10 at station, with travel bypassed.
- ce610271 and 891fbe20 timed garage and oil handling. de399854 added arrival checks and resumable work. f01a020d and 3b1c6480 covered plant service, concrete, roads and groundwork.
- 7a6fcc82 separated dryer batches and bagged flour. aa79402f guarded sales and reserves. b19c728d addressed shed relocation, field turns, hitch points and grain carriers. Truck limit estimated from the 14 t display scale.
## Verification at 7cc0af47
- Syntax and diff checks passed. 165 focused tests passed. All 120 affected files selected from 143 passed. Site build 08f949e946b1179c, 356 files. Smoke loaded 103 models with 0 page errors and 0 local 4xx responses.
- Five movement replays passed. Blocked, timed-out and redirected trips retained four loads, zero mounts and zero fill. Normal door boarding measured 1.90 units. The exact historic 78.490922-unit jump remains unexplained.
- South field at each site completed 25 passes, returned the plough and parked. East/west game minutes for work 29.81/29.81, setup 2 each, travel and turns 18.86/19.18. Both dried 13 t in 60 and milled 400 kg in 600.
- Controlled Chromium with 60 Hz steps, tractor, plough and shed meshes, forced workable weather, manual season dispatch and accelerated pauses. The step metric only covers walking updates and cannot rule out jumps between them.
## Next in order
1. Review js/farm.js:105 and js/vehicles.js:969 with the driving owner. Capture all position writes around mount, dismount and recovery. Check for the original recording before assigning a cause. Live full haul depends on current vehicle geometry.
2. Exercise real scheduling at js/farm.js:1235 and weather at js/farmdata.js:257. Test wider vehicles and the swept area of lifted tools at js/farm.js:739. The turn planner checks the vehicle footprint only.
3. Interrupt actual field parking and combine delivery, then save and reload at js/farm.js:790, :928 and :960. Verify stock, hitch and parked positions. Check mixed crops at js/farm2year.js:503 and :559 and live flour orders at js/farm.js:1366.
4. Independent review remains open. Follow the full merge gates and old-save checks only after approval. No trial, full suite, web build or merge run here.
## Reproduce from the repository root
- node --test tests/job*.test.js tests/firewood.test.js tests/orders.test.js tests/shopkeeping.test.js
- npm run test:affected
- git show fix/std-movement-probe:.claude/handoffs/fix-std-movement-probe.cjs | node
- npm run build:site then npm run smoke. This host used temporary Chromium 143 through Playwright with a 240 s navigation timeout.
- python3 -m http.server 8966 --bind 127.0.0.1 --directory _site
- In another terminal run node .claude/handoffs/fix-std-job-timing.cjs
