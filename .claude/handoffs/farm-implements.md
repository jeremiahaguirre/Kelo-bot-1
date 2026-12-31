# Farm implements (BUG-770), fix/farm-implements, trial/update4c 220840307 merged in. NOT READY: the plough works whole, his hands at the top link and hoses, the gates below and the sheet are open

PAUSED 2026-12-31 by the coordinator (six machines). A fresh machine goes on at "Next" below.

Pictures: fix-farm-implements/plough-so-far.jpg (at work, boards with soil, rolling over, both pins, hoses). Play scripts beside it, run with
`OUT=<pics> S=<folder with farm.json> LEVEL=high STEP=66 W=800 HH=500 node .claude/handoffs/fix-farm-sheds3/play.cjs _site <script> '<json>'`; farm.json: .claude/handoffs/fresh-eyes3b/farm.json (its big tractor is the 4WD).
- hitch.play.js {"shots":1,"off2":1}: hitching and unhitching, how far the hand was off (cm) per step. hitch-measure.play.js: shoulder, hand and target in the tool's frame.
- work.play.js {"from":0|1,"ms":152000}: first strip, roll-over, soil. time.play.js {"op":"plough|disc|seed"}: a whole field, times of every strip (cut off at 1500 s).
- view.cjs <glb> <jpg> "<js with N, T>" "x,y,z,tx,ty,tz;...": a model alone in 2 s; `DRAFT=1 blender -b --python tools/blender/farm/plough.py` builds in 1 s (the committed one without DRAFT, 50 s). apt-get install python3-numpy first.

## In, seen or measured (4WD tractor, High or fast level)
- Plough: reversible, two sets of six, hollow twisted boards, polished, dark shin and share, skimmers, one disc coulter a set (last bottom, turns only when in the ground), worn legs. 20775 triangles, 492 KB (was 14067, 334 KB). FARM_ROLLS and farmRollAt / farmRollOn in js/farmhitch.js: lifted to 0.42 m, swung in, rolled, swung out, about 7 s after the strip's end. farmImplState.side: 1 throws right (heading east), -1 left; the soil always goes to +z.
- Lowest point while rolling: 6 cm UNDER the ground once (every fifth corner, first strip's end), 15 cm over it in the other run. Which part it is, was not looked for.
- Hitching (farmByHand): arms down, out, right pin, left pin, top link and pin, two hoses, stand, in; 57 s from the arms down to the last step in the last run; unhitching 58 s to the last step. No step missed, he walked round the front. The tool goes over the hitch as it is lifted (farmParkEase), nothing jumps in the code; that was not watched frame by frame.
- Hand off what he holds, furthest in each step: pins 1 cm, stand 9, top link 32 and its pin 10, hoses 21 and 24. Too far: see 1 below.
- Ground (js/farmsoil.js, new): slices, clods, prints, dust; dust was counted (12 puffs), not looked at. Strip's end: worked on as the plough passes (op.tail); at the next strip's start 2.9 u by the first bottom were left over and then turned at once, before the change that counts the last bottoms too (not run again).
- Grass: none a step (0.9 u) round a field (js/realism.js), the border tufts stand further out where it is worked (js/crops.js). Two or three blades still stood in the first slice in the picture.
- Time: 18 strips took 1305 s, on 50a6c5b76 1262 s: 3 % SLOWER, one turn alone 20 s (strip 2 to 3). Not cured.
- Tests: tests/farm-hitch-model.test.js 4 of 4. Affected list against 220840307, file by file, stopped at the pause: 103 of 157 files run, 841 tests pass, 1 fails (graphics-level-names.test.js, over scripts/la-rest-pairs.cjs, which came with trial/update4c and was not touched here). The 54 files not run: fix-farm-implements/tests-not-run.txt; an earlier run of the whole list came to no end in 25 minutes, cause not found, so give each file a time limit. faded-still-solid and farm-gate failed first (farm.js without farmhitch.js), cured, 27 of 27. build:site and build:web done; smoke: 175 real models, 0 page errors.

## Next, in this order
1. Top link: its end lies 1.43 m up in the middle, his shoulder is at 0.98 m and his arm 0.74 m long. Give the link a turnbuckle handle that reaches 0.12 m to the left (linkage() in tools/blender/vehicles/farmkit.py, all three tractors) and let him take that; hoses: carry them nearer to him, find where in the move the 24 cm come (hitch-measure). More lean lowers his shoulder and makes it worse (tried 0.42 to 0.85).
2. Look at: strip 2 with the other set down (never photographed), dust, the turning end, the hitching seen close (fingers, nothing in his body), the row-crop tractor with the reversible plough (only the 4WD was played), the compact one.
3. The 3 % in the turns; the tail that comes 0.7 m further back while swung in is NOT in the room he plans with (farmRollHeld measures it as at work).
4. One side blocked: he takes another way round through choreStand; not tried with something in the way. PTO step: written (R.pto, node `pto`), no tool has one yet, not run.
5. Not run: old saves with a tool hitched, solid checker, frame times (High, Low against 50a6c5b76), disc and seed jobs timed, the 54 test files.
6. Sheet at 2x for Jeremiah as the order says; the old plough: farm-implements-today.jpg in .claude/plans on main.
Then disc, drill with cart, mower, round baler: headstock(), FARM_TOOL_GLB, FARM_RAISE with `stands` (the boxes he walks round) for each; trailed ones need a drawbar and jack helper.
