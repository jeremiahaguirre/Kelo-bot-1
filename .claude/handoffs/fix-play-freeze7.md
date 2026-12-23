Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze7 (Performance #9, 2026-12-23). The coordinator takes single commits from here; js/roads.js "roads in view" is only here, not in part 1. Software drawing, no graphics card measured
## Done (in trial/eightythird unless said)
- Oil corner on High stood empty (92aa82c, bc504fe0).
- dbf8a6e1 + d6472521: a manoeuvre's search keeps to 12 ms a frame. Truck, Low, longest slice 761 > 32 ms; 220 plans the same pose for pose.
- 4f60e874: a machine's boarding spot is asked only next to it. 7 ms a frame at home with 17 vehicles, 13 in LA with 9; main paid it too.
- 88103349 (BUG-387): LA went through all of home for every picture (js/homeaway.js, js/matrixfast.js).
- On 888cd09a against main, LA, 3 + 3 copies, both orders: standing Low -15 / -17 %, High -14 / -14 %; walking Low -33 / -29 %, High -26 / -28 %. By train there and home: 11,011 pictures worked out, nothing late or missing.
- 0047910d (BUG-416): joined 2.5 s after things stand, not when the page is 15 s old (js/chunks.js). First 20 s at home, standing, 2 starts each: High +10 > -3 %, Low +12 > 0 % against main. Joined parts against the real ones, 10 minutes, High and balanced, LA in and out twice: 504,656 parts, 0 wrong; affected tests 445 files pass.
- BUG-424: 0 blinks at his hands in 3 whole meals, High, Follow.
- Past the hall on 53cc1863 against main: driving within 3 % on both levels; standing there +2 % over eight runs.
## Next
1. Floor lettering joined (for trial/eightyfourth, Part 2 #1): `git apply .claude/handoffs/fix-play-freeze7-lettering.patch` on 28ed3e34 or later. Its own test passes (39 of 39), the old code fails it. NOT done: pictures (`OUT=<dir> node scripts/paint-pair.cjs <site> high f1,n1`, slow, in the background), speed before the hall (expected 0.5 ms of 43, never measured), affected tests.
2. Fades in Follow: longest frame at the first fade of a thing, Workshop floor 1, welding table, town, trial against main, High and fast. Not begun. If it hitches: the coordinator and Workshop work.
3. Final speed series on the sha the coordinator names (town, Workshop floors 1 and 2, north, farm, LA, welding, driving; high and fast). Limit 3 %, longest frame at most 20 ms over main's.
4. The task's rest: arriving home from LA, LA's memory clean-up, one unexplained 121 ms step, ten minutes of play without a frame over 100 ms in LA.
## Open findings
- One frame of 8.5 s once (0f9cb6e, High, Workshop floors), 8472 ms outside the game's code; never again in 3 x 5 minutes. Cause unknown.
- Dozer put at (71, -134), heading 0, gives up its turn, in 7f6c2341 and 53cc1863 alike (told to the coordinator). A frame of 95 ms in its farm trip, not looked into.
- No shop door in LA seen moving in the picture check, though he reached 4 shops: not looked into.
- With the view going round him, 11 blinks in 3 minutes away from his hands, most the house's window glass.
- In LA getProgram runs every frame (about 1 ms, main too): some material is made anew each frame. Not looked into.
## Traps
- perf-same is right only when draws and triangles are alike in both builds (it says so now). In LA the camera must stand; numbers from before 18:10Z were thrown away.
- Single starts one after another swing by 10 %: copies in turns, both orders. Ten LA browsers at once run out of memory: 3 + 3.
- Levels are fast, balanced, high. Nothing beside a time measurement.
- A tick in performance.now() read by a test's made-up clock is no real time (tests/man-plan-budget.test.js).
## Commands (build with npm run build:site, copy _site; main must be BUILT too)
- LA: `LATER=1200 node scripts/perf-same.cjs <main> <new> high lastand,la 400 3`, then the two turned; with vehicles: INA / INB = a script that registers them. By function: PROF=1, copies 1.
- Walk with the fleet: `node scripts/perf-walk.cjs <A,B,B,A> high yard,town`. First seconds: `BRIEF=1 PROF=0,600 node scripts/town-count.cjs <main> <new> high`; counts: without PROF.
- Right places and nothing missing: `node scripts/matrix-check-live.cjs <main> <new> high`; joined parts: `node scripts/live-joined-check.cjs <site> 10 high`.
- Blinks: `SITE=<site> WHOLE=1 MAX=480 node scripts/fade-blinks.cjs cook 13 high`.
