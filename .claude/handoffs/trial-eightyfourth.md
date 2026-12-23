Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# trial/eightyfourth, part 2 of the big update (Part 2 #1, 2026-12-23)
Head game code 36e4dd8749a63ad3817c0275e26699c6781e66e9 = trial/eightythird 41ae8214a71a5d6e137072b99fd2a4d0f57e4b1a plus the list below. main was never merged into it. Not live; Jeremiah's own yes is needed.
## Joined (cherry-picks, sha of the owner)
- Boat trailer cf277860; driven home by the real way d6b813eb + 29a41590.
- Solid world: 3961b5be, a15a782d, 0109200f, f5b5b615, 5d8b367f, e37d6c7f, 724b0e6f, 8368ada8, 0d75e308, 888574fd.
- Farm: 87e0e673, 8fcc724a, d55a6125, 81f449fc, 722d17d4, 30144777, 373a50d5, 24892965, 87f70bfc, the farmDrive line of 1f0e1ec7; sick cow and calf b4a6bd11, ba9dc21d; trip goes on after the farm gate e6c2c849.
- Freight elevator's gates 800afa18 (BUG-396); roll-up doors open only for his way 2ad4d484 (BUG-422).
## Measured (each against part 1 of that moment)
- Solid count: 49 parts after A+B, 27 on ec52e6be, 13 on 28ed3e34. Gone on part 2: touches in la1, la2, lawalk4, town2, yard4, shop1, shop1mix, dug1. Pickup, dump truck and bike come home (v1a, v1b, v4d). No step lost, but see boattrip below.
- Frame time settled, quiet machine, 7b0c0fbf against a2adc25e: High town +0.8 %, Workshop -2.5, north +0.8; Low +0.7, +1.1, -0.5 (noise about 2). Town High against main 50591cda: part 1 -1.5 %, part 2 -1.8 %.
- LA frame time (4587a8b5 against 8bf99ada): High walking +2.2 % (+/- 1.4), standing +1.2 (2.3); Low walking -1.5 (2.1), standing -0.7 (1.8); 0 page errors. One run.
- Every-job check, High, 28ed3e34 against 888cd09a: 96 of 109 compared, STOPPED before its end; nothing proven lost. Its farm:field results do not count (machines in the wrong bays).
- For part 1 against main 50591cda, 14 jobs alone: only farm:field mow was lost (cured in 5bfc215e by its owner).
## Open
1. boattrip was lost with B alone ("I can't get back up the beach to the boat"), finishes since 27fc3ba8 came in; which commit cured it is not proven. Play it again at the end.
2. town1: he brushes a garden bed at (-12,4.2), 3.7 cm, one frame, twice the same; not on part 1, not on ec52e6be. Owner Solid world.
3. garage:hydraulics excavator: 878.5 s on part 1, not done at the 900 s cap on part 2. Play it alone with --cap2 1800 (BUG-422's cure touches this hall).
4. Slower on part 2, first round only, not repeated alone: trip:kayak 143 / 100 s, disposeItem 44 / 21 s, forkliftNorthSetUp 56 / 25 s.
5. la2: 131 s instead of 98 s to the food stalls, same metres; where he waits is not known. No stop is lost.
6. BUG-422 not played: a drive given up in the doorway, a hall job gone on with after a reload.
7. The same on both: mixer 117 cm in a flat strip at (36.8,-1.1) (BUG-413, Driving); excavator, paver, bulldozer, low-loader never reach (100,-22), on main neither.
8. On 36e4dd87: 851 of 851 in the 84 test files naming its last merge, smoke 164 models, 0 errors. NOT run: npm test whole, build:web, an old save of main.
## Next
1. Merge trial/eightythird's head, join the owners' last shas: welding (fix/weld-look2, Workshop work #28), floor lettering (Performance #9), plant and till (Play check #4), farm in parts (Farm #13, session_014qc4kH5uLLCWbFjjHS3FoL; 0fa86257 not before it says so), BUG-413 (Driving #37).
2. Points 1 to 4 above, then the rest of the job check with fix/play-check8's scripts (--level high --late 1).
3. ONCE, on the finished part 2: the day and night with every landmark. trial-eightyfourth/solid-parts-late.cjs has late0 to late23, one world hour each, not run yet: copy scripts/ beside it, append `Object.assign(module.exports, require('./solid-parts-late.cjs'));` to solid-parts.cjs, set 'kelo-graphics' to 'high' in solid-check.cjs, `MAX=1700 JOBS=3 SITE=... node scripts/solid-check.cjs late7,late8,... out.json`.
4. Full gates, then the coordinator.
## Commands and traps
- `SITE=<_site> JOBS=1 node scripts/solid-check.cjs <part> out.json`, the same checker for both sites; exit 1 is a touch OR a step not done: read the log.
- LA frame time needs perf-same.cjs of 27a6ddaa (fix/play-freeze7). Measure only with nothing else running.
- SEED=1,2,3 gave identical runs in boattrip and drive2: three seeds are not three proofs.
