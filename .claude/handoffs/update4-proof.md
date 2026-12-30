# Update 4 proof #1 (from 2026-12-30), branch fix/update4-proof from trial/update4c f4a9931c8. No PR, no AI lines
## Now (2026-12-30, about 05:10 UTC), newest first
- LA cure 223f6bcf READY, reported (ft-cure.md: play_la Low -6.1, High -7.2 % beside live, 4 readings each, both orders; farm High -0.9, 4 readings). Merged with 4c919a6 at e8d477cf, affected 22 of 22. Balanced in LA not measured; High pictures not compared.
- perf-same only counts draws: pictures need window.__nodraw=false in SEE, and an image read from a render target is linear (gamma 1/2.2 to look at it). Black pictures are always equal.
- Point 2: final.sh jobs with five entries (home, farm, LA, drive, trip) on 4c919a6: 5 of 5 true, let through 0. Trips v1a (1 trip kept) and the count table: work. The part lists of final.sh, list step, let.py too. NOT tried: saves and frames steps.
- Point 3: 85 road entries with final.sh itself, in the worktree SCRATCH/new (its part1-4.txt hold only them), results SCRATCH/p3/final1-4, counts SCRATCH/p3/counts; table with count.cjs.
- Coordinator 05:00: the 85 are mine, not #15's; look closely at fuel:KX308 (false once on hands-mind6); a failure once more alone, then to @parent and Driving #77 (session_014qc4kKN1kmrgNQ1FY1H65z); BUG-716 known. After them Balanced in LA with the cure, Workshop on Low once more. west: entries are not in the lists.
- Point 4: half.js, after that, with scripts/all-jobs.cjs (XJ, STORE, --trace 1).

Builds: SCRATCH/b/live = origin/main c68f2f12f (game code the same as 3d6f65ad1), SCRATCH/b/new = a7a4090.
1. Frame times. a7a4090, three rounds, by day: ft-a7a4090.md, no mean over +2 % (Low Workshop +1.9 %, one reading of three +6.3: unclear). Then stopped for the newer TESTED SHA 5d8a4a8 = SCRATCH/b/n5 (ft.sh SCRATCH n5 <rounds> <areas> <levels>; play_ scenes one area a call, two browsers at High, four run out of memory).
   5d8a4a8: series.sh RUNNING (S=SCRATCH), table: ft.py SCRATCH/ft/n5. TRAP: play_ scenes with 200 frames say nothing (+50 %, +7 % in town): a walk there and back is about 720 frames and the lens looks elsewhere in each build; FR=1440. First whole walks, High town, one reading: +2.3 %, mean 24.1 / 25.5 ms.
   samelens.js (as SEE=): both lenses held at six same spots, High: draws about the same, 26 to 37 ms on BOTH facing the yard; one spot (-14.3,2.6,7.7) 1205 / 1361 draws, 30 / 37 ms, one reading, not followed up.
   5d8a4a8 to the end: ft-5d8a4a8.md. Over: LA street Low +4.2 % (2 readings), farm High +3.0 (3). The farm is Smooth play #4's (fix/smooth-play3); only measured here. To measure again on the TESTED SHA that has fix/smooth-play2 36db7ff: farm High, LA Low.
   CURE for LA, a commit of its own (js/homeaway.js, js/vehicleparked.js, tests/home-away.test.js): vehicles at home no longer gone through for LA's pictures (away.js counts them: 17 before, 0 after). NOT READY: running series2.sh c1 n14 (c1 = the cure on c97b97c, n14 = cd44b5b), LA part first; then homeaway-look.js (picture in LA by both rules, home again; only its syntax checked), IN_LA=1 live-old-save.cjs, affected tests, both builds, smoke.
   Order from the coordinator: this cure READY by itself, then points 2 to 4 before anything else (stop series2.sh after "LA DONE").
2. to 5. (final check with five entries, 85 road entries, live's half-done save, later joins): not begun.
