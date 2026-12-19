Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Kelo-1 new chat handoff • 2026-12-19
Address the user as Jeremiah in every message and give regular progress updates. Follow Claude’s approval process. Never merge, trial merge, tag or release without Jeremiah’s explicit approval.
Continue fix/std-job-timing at code c3d852ce. Base 602bec74. Last checked main 32ff653f. Its two commits since b6c7b982 changed only brain/growth.json. No integration performed.
Start with git status -sb and git ls-remote --heads origin. Read .claude/handoffs/fix-std-menu.md on fix/std-menu and relevant Markdown on current main. Check for overlapping work before edits.
Driving owner fix/std-vehicles2 06a89dfa, probe fix/std-movement-probe 1ffe5236, fix/std-workshop adf591d2 and fix/workshop-work 6b67c871. Recheck their heads. Preserve owner changes.
Jeremiah wants realistic durations across jobs in game minutes, with travel and setup extra. Default 30 real seconds per game minute. Lathe 5 and plowing 30 are examples. Other durations include design estimates.
## Current verification
- 2026-12-19, fix/std-job-timing 954f3816. Failed stage and backlot travel previously paid $850 and $620 in controlled tests and recorded roles. Studio activities now check arrival. 16 acting tests and 124 affected files passed. Site 371d080e6471ccce, Chromium smoke 103 registered models, zero page errors or local 4xx. Six blocked destination checks in the LA bundle with simulated travel kept wallet, roles and diary unchanged. Full live trips and acting durations remain open. No trial or merge.
- 2026-12-19, fix/std-job-timing c3d852ce. All 16 LA activities plus the shared shop handler now require arrival. Before the fix, each reached a destination action on a false travel result. 69 focused tests and 127 affected files passed. Site 4f0f392e77300681, Chromium smoke 103 registered models, zero page errors or local 4xx. The built LA bundle passed 34 simulated route checks through the first destination action, without full trips. No integration or merge.
- On 17e812b3 the two-site harness now uses agendaTick and agendaLifeTick with one seeded task, a frozen calendar then spring, accelerated retry and pauses, 60 Hz walking and separate Chromium processes. Both waited then completed 25 passes, 29.81 game minutes work, 2 setup, 18.86/19.20 travel. Both parked and unhitched. Bot position replacements above one unit were boarding 2.87/2.95 and dismount 3.32/3.40. In-place changes between walking samples remain untracked. Review with driving owner.
- Synthetic turn probe at (510,-100) to (510,-104) with turnR 5 and len 8, direction +1. Obstacle (508.5,-109.5) radius 0.6 blocked half-width 4 but not 1.8 with a drill. No proof of an implement collision without its mesh sweep.
- 7d148671 checks weather before new strips and after turns. Previously rain after strip one still seeded all eight. The agenda also reopened wet work after timeout. Both regressions failed first and passed after.
- e4c4c3a browser reload test on 7d148671. Two reloads kept 25 passes and the original tractor, then a pending cart return. Exactly 3 t wheat remained, tanks empty, tractor parked and hitch cleared. Actual saves and startup, simulated travel, fuel and delays. Serve _site on 8967 and run node .claude/handoffs/fix-std-job-reload.cjs.
- 17e812b3 paid LA office work now requires arrival. Estimated minutes for analyst/CAD/QA/coordinator 60/90/120/45 plus travel. Previously all paid after 7.8 real s even on false arrival. Browser with mocked routes, waits and wallet checked all four, two interruptions and failed arrival. No full LA trip or office reload proof.
- Syntax and diff clean, 170 focused passed, 122/144 affected files selected and passed. Site 2321f21f4069a3a0, 356 files. Chromium 143 smoke using 240 s navigation timeout reported 103 registered models, zero page errors or local 4xx. No independent review, merge gates, trial or merge.
- On 32ff653f blocked, timed out and redirected walks each reproduced a 78.490922 mount and false 10.8 fill with the truck placed at the endpoint. Timing branch passed all five replays. No historical recording located in checked refs or saved file search. Original trigger unknown.
- Static timing audit counted 40 positive workshop and 10 station durations, 16 field operations. These counts do not prove every step dispatches correctly. Check acting, assembly, construction and firewood next. GEMINI.md §3 specifies one tenth for big builds. Firewood also has explicit tenth-scale tests.
## Earlier fixes
- 7cc0af47 removed the 2% allowance for field inputs, hay and vegetable seed. Vegetable plots request missing seed, compost and drip tape. Field completion rechecks supplies after parking.
- 7cc0af47 keeps completed passes and original machine ID in f.op through failed parking. The field stays unfinished until parking and input checks succeed. No repeated hitch or passes in the retry test.
- 7cc0af47 stores grain once and records F.cartReturn for outstanding unhitching and parking. Failed returns block success. The retry test stored 3 t once through two failures.
## Next in order
1. Review js/farm.js:105 and js/vehicles.js:969 with the driving owner. Capture all position writes around mount, dismount and recovery. Check for the original recording before assigning a cause. Live full haul depends on current vehicle geometry.
2. Run unforced competing agendas and seasonal changes. Test wider vehicles and the swept area of lifted tools at js/farm.js:739. The turn planner checks the vehicle footprint only.
3. Repeat the reload test with real travel and fuel. Interrupt mid-transfer as well as parking. Verify stock, hitch and parked positions. Check mixed crops at js/farm2year.js:503 and :559 and live flour orders at js/farm.js:1366.
4. Independent review remains open. Follow the full merge gates and old-save checks only after approval. No trial, full suite, web build or merge run here.
## Reproduce from the repository root
- node --test tests/job*.test.js tests/firewood.test.js tests/orders.test.js tests/shopkeeping.test.js
- npm run test:affected
- git show fix/std-movement-probe:.claude/handoffs/fix-std-movement-probe.cjs | node
- npm run build:site then npm run smoke. This host used temporary Chromium 143 through Playwright with a 240 s navigation timeout.
- python3 -m http.server 8966 --bind 127.0.0.1 --directory _site
- In another terminal run node .claude/handoffs/fix-std-job-timing.cjs
