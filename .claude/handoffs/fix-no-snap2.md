Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Handoff: Driving #20 -> #21 (2026-12-22). All branches below have main 3690c24f merged
Commit as jeremiahaguirre, no AI lines, no force-push, never main/tags/PR changes. Coordinator: "@parent".
## Done (in or ready for the coordinator's trial; leave them alone)
- std-vehicles3, snow-turnback: on main.
- fix/pad-crate 8f08c7c1 (BUG-73): lines up 5.4 u short of the pick pose (that pose is inside the crate's collider), then steers straight in; 0.2 rad limit unchanged. npm test 2094/2102, 0 fail; builds, smoke, old save ok. Live 1 run before the main merge (a186b34c): 0.000 rad off, crate set down in the hangar.
- fix/fuel-real-2 ecbe2df8: npm test 2112/2120, 0 fail; builds, smoke, old save ok. Live: bowser tow 280 L, back 1.99 u from park; low-loader haul of the excavator to the quarry, 0.5 u off; 0 page errors.
## Not finished
- fix/grader-turn 93e3ae07 (BUG-74): after pass 1 backs up along the road, pass 2 forward. Live before the main merge (2315235c) 3 of 3 reachable sites. Gates on 154dea1a: 2092/2101, 1 fail (tests/audit-world.test.js BUG-19 told pass 2 by its backwards direction), 8 skip; builds, smoke 142 models 0 errors, old save ok. 93e3ae07 changes only that test; its file and tests/grader-passes.test.js pass, the full npm test was NOT rerun.
- fix/no-snap2 (code 007f124f; SQUASH at merge: holds old std-vehicles3 history, 76c6c976). Climb in/out for trips, garage hall, road dozer, airplane, north forklift, boat rowed ashore; balloon crash: falls and lands where he is, sits, gets up; feet on the dock boards; whole-word welding match. Only unit tests and live runs before the main merge; full gates NOT run.
- fix/std-blender-vehicles2 cf29e66c: rowboat beam, Cat D6 (gauge 2.08 m kept). Live before the merge: road clearing ok, 29.9 u3 moved, tracks median 0.004 u off the ground (range -0.28..0.50 on bumps), blade edge median 0.117 u down. Full gates NOT run.
## Next
1. Full gates on the branches above that lack them (commands below), report each sha.
2. BUG-91: his thigh goes through the forklift seat. Check on a local merge with fix/materials2 32370085 (seats give under him there). Start at js/kelo-cab.js (keloCabSeatRoot) and the seat in js/forklift.js forkliftModel. Not started, not reproduced.
3. std-no-snap leftovers: rowboat berth (its stern lies 1.3 u inside the dock: hull z 8.62, deck to 9.92; js/vehicles.js DOCK_SLOTS, old saves need a move); the sit on a made seat (js/shopmaker.js sitOnMadeSeat sets botPos up to 0.6 u).
4. std-blender-vehicles leftovers: compare origin/fix/std-blender-vehicles with main; not looked at by #20 beyond the rowboat and D6.
## Open findings (unverified said so)
- no-snap2 not tried live: airplane, garage hall, tree-felling dozer, north forklift climbs; an indoor visit cut short (no test either). Live and clean: snowmobile, mixer, cafe, NetNode, boat out and ashore, balloon.
- After one balloon crash he played the welding pose; the trigger was not found (the crash text does not match the old words). Gone in the next run.
- Vehicles are not tilted to bumps, so D6 track corners stand up to 0.5 u off uneven ground.
- Grader: one road start had no route ('blocked'); gradeEndPass counts a pass done even when it was cut short (js/grading.js), not changed.
- Probe runs placed the grader, dozer and mixer near the work; the grader's drive from its park emptied its tank on the old fuel rate.
## Commands (worktrees need node_modules linked; one browser at a time, two at most, never build a _site a probe is serving)
- Gates: OUT=<dir> bash .claude/handoffs/full-gates.sh <worktree>
- Old save: cd .claude/handoffs; ROOT1=<main _site> ROOT2=<branch _site> node fix-std-vehicles3-oldsave.cjs
- No-snap: MODE=boat,inside,balloon,mixer,sled ROOT=<_site> node .claude/handoffs/fix-no-snap2-probe.cjs
- Dozer: ROOT=<_site> node .claude/handoffs/fix-std-blender-vehicles2-dozer-probe.cjs. Crate: fix-pad-crate-probe.cjs on fix/pad-crate
- Grader (on fix/grader-turn): NEAR=1 RUNS=2 ROOT=<_site> node .claude/handoffs/fix-grader-turn-probe.cjs
