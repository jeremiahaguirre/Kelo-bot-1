Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/item-models5 (Item models #5; code head 0e26d570, on top of fix/item-models4 ddec5b86, main merged at 1b758118)
Details of fix/item-models4 (pushed tools, job tools, belt): .claude/handoffs/fix-item-models4.md. Coordinator: ddec5b86 passed the trial on newer main (2830 pass).
## Done here
- BUG-104, 4dd46d82: the shop trolley uses js/pushroute.js. Live, both bays: biggest step 3 cm (was 26), palms at most 5 cm off, nothing touched. Nothing calls loadingBayRun: no routine found that carries stock to a shop. Suggestion: use it when shop goods are more than an armful; the coordinator decides.
- Held-item sweep, 0e26d570: 103 items live (scripts/item-probes/sweep.cjs). Fixed: things in his chest (up to 47% of a barn lamp), traffic cone 28 cm off his palms, rakes flipped as he picked them up (palms 34 cm off, now 1), a wave lifting what he holds, boogie board shrunk to 0.88 m (now 1.23). Tests in tests/kelo-hold-grip.test.js fail without the fix.
- Gates on 0e26d570: npm test 2732 pass, 0 fail, 0 skipped; syntax, both builds, smoke 150 models / 0 errors, old save ok.
## Next, in order
1. NOT STARTED, asked by the coordinator, on fix/item-models4: run live, start to finish, one farm, one concrete, one planting and one mining job with the new tool fetching, and big-build hauling with the barrow. Add them as jobs to `run` in scripts/item-probes/jobpush.cjs. Start at farmPourFoundation (js/farm.js), the pour's stages loop (js/plants.js), the planting job (js/landscape.js, holdJobTool /trowel|shovel|spade/), the dig job (js/mining.js), megaHaul (js/projects.js). Look for a job that hangs or returns false while he fetches. Fix there, send the new sha, or say ddec5b86 stands.
2. Merge origin/main into both branches. js/kelo-mocap.js clashes: use `const back = Boolean(a.back) || typeof keloMotion !== 'undefined' && Boolean(keloMotion.back)` in both places in keloMcPose (garage-yard sets keloAnim.back, this branch keloMotion.back).
3. BUG-123, on fix/item-models5: leaving the Storehouse, a 1.7 m rake's head goes through the steel roof beam (4 frames) and the door's edge (1). Cause read from the numbers: he turns over the belt, so keloLong.ground lifts the rake up to 0.9 u. Start at the pick-up in asrsTakeJob (js/basements.js); idea, untried: step back from the belt before he turns. Proof: longtrip.cjs.
4. Full gates again after the merge.
## Open findings
- Carried in his arms though the real ones weigh far more than 25 kg (weights not looked up): fire hydrant, full barrel, net wrap roll, wheelie bin (that one should roll). Net wrap (1.24 m) and wheelie bin (1.05 m) are also shrunk to 0.87 m.
- Fire hydrant: one step of 46 to 53 cm on pick-up, cause not checked.
- House plant: palms 21 cm off standing; hen 12 to 14, stained glass lamp 15 to 18 (his nearer palm to the surface).
- The sweep covers only items up to 1.3 m and long tools, on flat ground; names come from the model files, and machine-made or furniture names are left out. No pictures taken of the fixed holds.
- A probe that starts a job without setting state.currentLocKey leaves him in the NetNode typing pose: call rwSay or set 'custom'.
## Commands
`export NODE_PATH=$(npm root -g)`; `npm run build:site`, copy _site away; then, usage on the top lines of each in scripts/item-probes: sweep.cjs (3 shards, about 4 min), push.cjs ... trolley, jobpush.cjs, laydown.cjs, longtrip.cjs. `node --test tests/kelo-hold-grip.test.js tests/long-tools-ground.test.js tests/push-route.test.js tests/job-tools.test.js`.
