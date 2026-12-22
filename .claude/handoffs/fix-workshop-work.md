Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/workshop-work (draft PR #159). origin/main 472826c merged at 636039a. Head: this handoff (#10 -> #11), code head bacd819.
Status: sent "ready for trial EXCEPT picnic placing <20 cm" to the coordinator. Gates on bacd819: npm test 1878/1886 pass 0 fail 8 skipped; build:site, build:web; smoke 104 models 0 page errors 0 local 4xx; old save from main 472826c loads (wallet 1234, 0 errors).
Jeremiah: hands within 20 cm of what he works on, heavy by forklift, real sizes 1.6 u/m, nothing pops in, old saves load.

Done (#10)
- 90f615d live-bench-build waits for a running drive (vehDriveRunning/state.riding): run 1's forklift 0 s refusal was a bike-practice drive left running by the harness, not the game. Runs 2-8: both forklift drives true, result true, 0 page errors.
- Bay build reach (js/projects.js): 224bfb4 squat to place low parts; 4e22694 hands off on the step to finishing; 5811fba projectPartsFarFirst (a part goes in once what it stands over is in, farthest from the open side first) + stepTo 'in' (stands just short of a far part's near face when clear of placed parts, userData.projPlaced); 9641be3/4be2165 finishing surface search (rays that hit nothing skipped), squat 0.8 leg (keloSquat limit), LEAN 0.7; cdc1456 squat for a low finishing surface, floor stack 0.4 in front of frontZ.
- Live picnic placing max cm: run1 80.7, run3 83.1, run4 32, run5 24.4, run6 25.6, run7 49.8, run8 50.7 (median 3.4-5.6). Finishing 10-16; measuring/sanding/joints max 27-31.
- 018f363 BUG-25 megaWhyNotNow reads state.health (<40) (tests/mega-builds, fails on old code).
- 4f21a28 BUG-66 forklift road east of the hangar stops at the wing's back wall less FL_MARGIN (tests/forklift-floor-walls, fails on old code); 69 forklift tests pass.
- BUG-69 done then reverted (ff4e391): coordinator says it is fixed on fix/audit-saves.
- R1-R5 vs #5's c4af7ae in a scratch merge (incl. BUG-66): north-router-delivery 0 fails, forklift-sheet-bed 6/6 (tests only, not live). Do not merge fix/ws-glass-cnc here.
- bacd819 tests/guard-names KNOWN: amFloorExtras/amSiteExtras (defined on fix/ws-electronics); remove both when it merges.

Next
1. Picnic placing <20 cm: `npm run build:site && FAR_CM=20 PORT=8958 MAX_S=2000 node scripts/live-bench-build.cjs picnic` (prints 6 worst frames per step; its cm compares both targets to the LEFT hand only, so it reads high; the "hands to reach" step lines are right). Run 8 worst: end approach (Kelo at endX, part 0.6-0.9 u in, js/projects.js bay stepTo endX ~line 1095), far legs/seat from the front, a part held at chest as he steps. Results vary run to run by ~25 cm: check two runs.
2. Measuring pass: Kelo y 0.10 (not squatting) over the seat in run 8 although cdc1456 squats; check squatFor(surf(mid, zc)) returns >0 there (indoorTrip.active?).
3. Then fix/garage-yard (new branch from this head): see the coordinator's item 5 list in GEMINI.md section 5 (#9/#10 entries); plasma table and MIG/TIG are NOT garage items (welding #5, floor 1). Report WS_LIFT users before removing anything.
4. Then fix/woodshop-north (coordinator 2026-12-21): the whole woodshop from Workshop floor 3 to north floor 3 at real size; lumber/finished pieces by forklift and freight lift; running wood jobs in old saves carry over.

Waits on: nothing for item 1. fix/audit-saves2 (f4ae8345) touches machines.js: keep plan.collect AND its rec.fail line after it when merging.

Open findings
- Placing <20 cm not met (above). Live picnic only; doghouse/kayak rack/treehouse bay builds not run live with the new order.
- flRestoreSheetPallets wraps northRestoreSkids at bundle load (unbundled dev index.html would not wrap). forkliftSheetToBed never run live.
- Snow status "Wading through snow again" still replaces forklift/walk titles.

Commands
- `npm run test:affected`; `node --test tests/project-bench-work.test.js tests/project-heavy-forklift.test.js tests/forklift-floor-walls.test.js tests/workshop-fixes.test.js`
- Old save: /tmp scripts are gone; method: build origin/main in a worktree, save with walletEarn(1234), copy localStorage into this build (addInitScript), check wallet and pageerror.
- Live runs: start with run_in_background; each picnic run ~12 min.
