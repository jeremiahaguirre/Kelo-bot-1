Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/audit-life2 (one branch for the whole life set; fix/audit-life bee7b3b is inside it and needs no more work). Code head 67e48e5. Merged in: fix/job-times 7bf8c9e, fix/audit-world, main 6f865fe, fix/north-ceiling 29720bc7.

Done (tests/audit-life.test.js, tests/walk-results.test.js):
- BUG-48, 52, 53, 55 (five finds moved; glint digs the nearest), 56, 57, 58, 83; BUG-49 test; BUG-89, BUG-90.
- walkThere(spot, what) in js/agent.js: the walk for anything done at a place; false = it does not happen.
- Joined by hand: js/quarry.js (resumable shift + unattended crusher), js/machines.js (plan.collect, rec.fail, job times), js/projects.js buildProject (main's bench build + walkThere), js/landscape.js (splitStroke + arrivedAt), js/lalife.js and js/latrip.js as on fix/la-realism.
- Job times read from the merged code (game min): Haas 10, routers and GM 30, PCB mill 45, pick-and-place 10, reflow 8 (all by themselves); glass bench 10, laser 4, lathe 5, sanding 5; annealer 12 h by itself. CNC set-up and unload fills each count from their own start.

Gates: build:site, build:web, smoke (145 models, 0 errors) ok at 67e48e5. Full npm test and old save at 67e48e5 were started when this was written: the result is in the message to the coordinator, or run them again.

Live proofs (older heads, before the last merges): drink, beacon, hole filling, farmhouse sleep, NetNode visit, bench build and blocked bench, treasure dug up, farm spreader job, LA trip with a reload on the ride back.

Next:
1. If the full npm test is not clean at the head: fix, then re-run. tests/forklift-sheet-bed.test.js takes over 5 min here on its own; do not use a per-file time limit.
2. Tick the BUG items in .claude/tasks.md when the branch is on main.

Open, not proven:
- No behaviour test of their own, not seen live: 3D printer, balloon repair, wildlife watching, code-now upgrades (BUG-90).
- Tests only: BUG-57, BUG-58, pointing while he drives or sleeps, Museum, pit, tool, planned upgrade.
- walk-results.test.js KNOWN list: assembly.js, projectSetForks (Workshop), maintenance.js, earthworks.js, wading (Driving), shopmaker.js (ws-welding). It does not check callers of travelTo.
- BUG-99 (spreader, 'stuck' leaving the hitch) is with Driving #21.

Commands (probes in .claude/handoffs/fix-audit-life2-probes; copy them to a scratch folder with the built _site):
- node live.cjs <siteDir> <p2|p3|p4|p5|fj|la>.cjs <port>   (p3 treasure about 11 min, fj farm about 6 min; run them alone, the test suite starves the page)
- node oldsave.cjs <newSiteDirName> <port>   (needs ./site-old = a build of main beside it)
