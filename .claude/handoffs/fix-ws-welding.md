Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Owner: WS welding #4 next. js/welding.js, welding/sculpture parts of js/workshop.js, makerWeldRun (+makerWeldStore) in js/shopmaker.js, tests/welding-*.test.js, scripts/live-weld.cjs. Not yours: js/machines.js, js/forklift.js (workshop work #8; change requests to the coordinator).
Branch fix/ws-welding, head: this note on b986840. No main merge this round. origin/fix/workshop-work NOT merged since a1f650f: daa9bdf (forkliftPalletPickPlan) is NOT in this branch yet; merge origin/fix/workshop-work first for task 2.

Done (#3)
- 1d6b281 WELD_BEAD_GAME_HOURS = 2/60 (one joint ~2 game min = 1 real min; comment names JOB_TIMES['welding.joint'], fix/job-times js/jobtimes.js:35); weldPieceParts gets beadMs * parts (a joint a part). tests/workshop-fixes.test.js H3 updated (32/32).
- b986840 set-down causes, each with a test that fails on the old code (tests/welding-jobs.test.js 14/14):
  weldWalkTo trip branch clears weldRig.face before tripWalk (he stopped and snapped to the old spot's facing; the holding hand stayed in the world);
  reach pose starts from weldRig.drawnPalm (recorded in weldArmsAsDrawn, used if <500 ms old);
  weldSolveArm searches again from [-1.1, +-0.1, -0.5] when >3 cm off (was stuck at [-3,-0.5] / [0.7,-0.5], arm over his head or swung back);
  walking carry: point (0.2, 1.3, 0.45) local (right front), eased in his own frame (weldRig.carryLocal); reach leans in (weldRig.lean, eased) like the gun.
- Live (STOP_CARRY=1 BEAD_MS=2000, 6-part tower, AS DRAWN): reach holding median 4.7 max 25.5, frames >20: 4; reach max 17; weld tip max 9.8; grabs >10 cm 0; jumps 0; page errors 0. Before: max 33.7-47, 13-24 frames.
- scripts/live-weld.cjs: clears buildQueue/pendingBuilds, waits up to FREE_S=180 for him to be free, prints STALLED and stops if stuck before the table >150 s (the snow-wading flake, about 1 run in 3); far frames list [hand target, right shoulder] studio-local, lean, ik; TRACE=<file> dumps his hand in his own frame during part 2. BEAD_MS is now one joint.

Next
1. Set-down under 20: the 4 frames left start with the drawn palm just behind his body plane at belly height (studio-local ~(-0.1, 1.45, 1.1), he stands at (-0.03, 1.06) facing -z), ik [0.7, -0.5, -2.5] = arm swung back, elbow folded. Likely the walk clip/finishKeloPose moves the arm while walking (weldArmsAsDrawn runs only when !state.isWalking, welding.js ~1831) and the turn keeps that. Try calling weldArmsAsDrawn while walking with a held part, then rerun with TRACE.
2. Task 5 option A (coordinator): sculpture >25 kg built on a pallet on the floor at the weld table front (station foot: table x -1.2..1.2, z -0.7..0.7, studio-local; he works at z 1.0-1.25); then forkliftPalletPickPlan(site, v, spot, {pallet, ry, out}) + forkliftRunPlan (plan.keepLoaded) + projectForkliftCarryTo (js/projects.js on fix/workshop-work) with Kelo driving; must not block buildQueue (runWorkshop retries 'waiting' every 30 s today). Today: tooHeavy() in js/workshop.js ~225 keeps it on the table and returns 'waiting'.
3. Task 4: `SETUP=0 STOP_CARRY=1 BEAD_MS=2000 node scripts/live-weld.cjs <dir>` and a shop-job makerWeldRun live run: neither run yet.
4. Full gates: npm ci; npm test; build:site; build:web; smoke; old save from main. Not run this round.

Open / unverified
- makerWeldRun live not run; heavy shop product stays on the table (piece = null).
- Live frame rate in headless is about 3 fps (dt clamped 0.1), so hand easing lags; numbers are from that.
- Failed carry to the Museum (walk timeout) still drops it (old code).

Commands
- node --test tests/welding-jobs.test.js tests/welding-work.test.js tests/workshop-fixes.test.js (51/51); npm run test:affected (82 files passed on b986840)
- npm run build:site && STOP_CARRY=1 BEAD_MS=2000 node scripts/live-weld.cjs <shots dir>  (rerun on STALLED; read AS DRAWN lines, "frames over 20")
