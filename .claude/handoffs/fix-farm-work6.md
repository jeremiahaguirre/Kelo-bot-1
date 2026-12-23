# Handoff: Solid LA and farm #12 (2026-12-23), branch fix/farm-work6 (trial/eightythird 1e5df5e6 merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work6; no AI lines in commits. Full gates: never run on this branch.
## Done (sha, what was measured)
- b4a6bd11, ba9dc21d: sick cow and calf: he stands at her side, she stands for him; out of the barn into the pen. 0 touches in three treatments. Sent to Part 2 #1.
- e6c2c849 BUG-430: a trip by vehicle waits at the farm's gate (js/vehicles.js, Driving #37 knows). 400 of 400 tests. Sent to Part 2 #1.
- 5ceebea9 BUG-405: the wire is one mesh wider than js/solid.js takes (160 u); marked solidWide. fertilize 392 / 467 s, harvest 1098 s, nothing touches the wire. Field jobs with it (all-jobs, one run): true: disc 496, plough 687, fertilize 472, seed 386, spray 451, till 875, dig 727, orchardspray 595, mow 506, bale 571, balesq 453, harvest 1075, feed cattle 782. Not true: plant 747 and cultivate 666 (returning the implement), ted 497 and rake 484 (parking the field machine), SprayOrchard apple 266 (a clear approach to the field). Plant gives up on main and trial too; cultivate was true on both (610 / 973, Farm tools #1): is it the wire? Not split. The gates' three plays not done.
- 28c11d4b, c09e452b BUG-438: he asks when seed, fertilizer, propane or sacks run short (main too).
- ebb9ad49 BUG-442 parcels (on main as fix/farm-mail 6eeb2829). Play check #7 adds two lines against counting twice after a reload: its files, not mine.
- BUG-442 haul: js/farmhaul.js, here and as patches in fix-farm-work6/: BUG-442-haul-main.patch (git am, on 20039905 + 6eeb2829), BUG-442-haul-trial83.patch (git apply, on trial/eightythird 0f3d4e39). A truck that does not get there: home, next trip on foot, 30 game minutes between tries.
- Played on fix/farm-work6 before that patch: seed asked for, parcel, truck, books 329 s, sown true.
## Clearing a new farm's land (0fa86257 and after): HOLD
js/farmland.js farmClearStrip. Two strips: 1167 and 1035 s, nothing left lying, 3 jumps left of 170: two logs a little over 1 u in one frame while pushed, one tree (t84) loses its limbs at once at the deck. Before, a strip was 6 min of standing plus one drive: it takes longer now, ask the coordinator if that is too long. The dozer in "cured" concrete is the play's (foundations of the old farm). Pictures looked at: the deck (clear-shots.cjs).
## Next
1. BUG-442 haul: see the end of this file for the last plays.
2. The five field jobs that did not end, first cultivate, each with and without band.userData.solidWide.
3. The first season again with TOP=60 for a full touch count (dbg.cjs prints SUM lines by who and what); goods only by the Post Office.
4. He brushes the combine's header by 7 cm as he gets out: his first way leads through it (header.play.js); the still reel and telling the map early changed nothing.
5. Clearing: t84 and the two logs. Then frame time High, Medium, Low against the trial (perf-same-farm.cjs, nothing else running), full gates once.
Open, seen: combine shuffles at the open gate up to 160 s; tractor clips cart 1.25 m and spreader 29 cm as it leaves (Farm tools #1).
## Pitfalls
- farmFastFactor > 1 makes vehicles three times as fast on main and trial/eightythird (not here). The checker's clock can let a frame in between two promises.
- drvRiding measures the grain truck wrong at first in a page without its model: do not trust a map made with findPath, drive it.
## Commands (D = .claude/handoffs/fix-solid-la, H = .claude/handoffs/fix-farm-work6; his farm: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > farm.json)
- SAVE=farm.json GAME=3500 MAX=1500 node $D/dbg.cjs <_site> $H/<play>: mail-haul, haul-from-road, seed-short, clear, wire-fertilize, hall, harvest1. sick, winter: add DAY=190 or 20 and the word east at the end, no SAVE.
- node scripts/all-jobs.cjs --site <_site> --out <dir> --jobs 2 --group 1 --cap 1800 --only '^farm:field '
## BUG-442 haul, last plays (normal speed, one run each)
- Main 20039905 + 6eeb2829 + patch, mail-haul: parcel 22 s, tractor at (348.8,-86.0); haul 1 truck gives up (544 s), haul 2 on foot true 263 s, 1000 kg on the books. BUT the truck ended at (348.6,-85.8): in the tractor, by the numbers.
- The same, haul-from-road: truck held at (67,-5) "no-path", then left at (81,-83) after about 300 s on its way home; on foot true 233 s.
- Not known: what holds the truck at (67,-5). Play check #7's hauls (478, 745 s) were on foot: on main no truck has got to the Post Office yet, 3 of 3 tries of mine failed (the first at three times the speed).
- The parcel cure is complete as 5f458767407566e91ea5a684fc76d9ca5e5ea347 (fix/play-check7); BUG-442-haul-main.patch goes on top of it with git am, farm and mail tests pass.
- fix/farm-work6 with the patch, mail-haul: haul 1  => {"type":"time","label":"getting to the farm truck"} stock 0 to haul {"seed_wheat":1000} truck 374.4,-88.2 its bay [374.4,-88.24000000000001,0] he 222,-11, MARK 1 x WRONG (54 s)
