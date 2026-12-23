# Handoff: Solid LA and farm #11 (2026-12-23), branch fix/farm-work5
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work5; no AI lines in commits.
## Done
- BUG-371: the checker's fault (scripts/all-jobs-list.cjs put the combine in the grain truck's bay). Harvest true in 1136 s on c9af7a6a from its own bay.
- 8fcc724a hens and eggs (BUG-294); 3014477746 and 373a50d5 the egg in his palm, he stands closer: hands at the hopper 17.0 cm at most, at the eggs 19.1 (was 36.8).
- d55a6125 the hills behind the meadow (BUG-286).
- 81f449fc the combine's header became a second combine after every reload (main too); old saves lose it.
- cdcf88f1f04a929c0d0f5b2136b442c3a8b36805, on trial 0878af13 (BUG-400, lost job, part 1): farmApproachStrip only uses a spot before a strip with room to turn. Plough, middle field, real speed: main true 456 s, trial c9af7a6a gives up at 306 s, cured true 626 s.
- BUG-398 closed: he cannot choose the west site, old farms there move to the meadow (7 saves of main checked).
- Sent to Part 2 #1 (session_014qc4kK4Q77U9bSZFQacRvs): 722d17d4 (before the eggs' cure and BUG-400). It needs the newer head.
- The branch has trial 0878af13 merged in.
## Played on d55a6125 (hens and hills): seed 386 s, dig 949, orchard spray 594, feed cattle 774, gate with tractor and grain truck: true. 179 affected test files passed on 81f449fc; NOT run since (farm-meadow, job-recovery, job-timing were). Full gates: never.
## Next (start here)
1. BUG-405, no cure needed: the tractor through the west wire and the parking that gave up came only in the play's fast mode (farmFastFactor 10, vehicles three times as fast; no player has it). Normal speed: three rounds to the spreader and home (wire.play.js) and fertilizer on all three fields true, 0 contacts with the fence. PLAY VEHICLES WITH FAST = 1. Open, Play check #4's: the tractor goes through the spreader as it sets it down or leaves it, up to 2.4 m, about 3 s, normal speed.
2. The first season as one run: ploughing and discing of all three fields done, fertilizing with fast-mode give-ups, seeding to the harvest not played. Set FAST = 1 in season.play.js (strips can be thinned with op.done as in field-ends.play.js) and count give-ups per field.
3. cultivate and plant give up at the implement (main too), plough set down with the tractor at -0.92 instead of 3.14 so it jumps (BUG-308): Play check #4 (session_014qc4kGLeKWjtMbjKtV3Kp2) has the tools' places and farmAtCoupling; no sha from it yet.
4. Not begun: combine at the hall, felled trees that go at once, Medium, frame time against the trial (perf-same-farm.cjs, nothing else running). Sawhorse in the hangar (the "crane hook" touch): Solid world #10 has it.
5. Seen once, not reproduced: 10.9 cm in the farm fence on foot at (320,-16.2); 12 walks in and out all went through the open gate.
6. The cured plough takes 170 s longer than main: main leaves the plough where it arrives, the trial backs it into its place (82 s); hitching 37, parking 28, the approaches the rest.
7. First strips with the cure on his own farm: disc 300, 314, 292 s, spray 308, 382, 355, fertilizer 394, 422, 340: true. On 3014477746 (made-up farm): dig 949, orchard spray 594, feed cattle 774, disc 527, fertilizer 476, spray 452: true.
## Commands (D = .claude/handoffs/fix-solid-la, H = .claude/handoffs/fix-farm-work5)
- His own farm's save: gunzip -c $H/built.json.gz > <file>; use as SAVE. Made by $H/new-farm-save.play.js (SAVE=none.json of farm-saves.cjs; prints SAVE~<json>; 25 min).
- COST=1 GAME=2500 MAX=900 SAVE=<file> node $D/dbg.cjs <_site> $D/field-ends.play.js   (first two and last two strips, traced; OP, FIELD at the top; FAST must be 1: at 10 strips are skipped and he comes from the wrong side)
- the same with $D/field-firsts.play.js: first strip of OP on fields 1, 2, 0. $D/season.play.js: the whole season (GAME=60000 MAX=3400). $D/fence-foot.play.js: on foot through the gate.
- $H/ops.sh: several farm jobs, two at a time (paths at its top). Write output to a file, not to a pipe: a pipe shows nothing when the run is cut off.
