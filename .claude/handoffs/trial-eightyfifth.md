Follow GEMINI.md sections 3, 4 and 4.5.
# trial/eightyfifth (Looks update #1, 2026-12-24): all finished sets in ONE update. NOT live. The coordinator merges to main, after part 1, with the full gates.

## In it (one merge or patch each; trial/seventyninth b335b064 is NOT in it: check `git merge-base --is-ancestor b335b064 HEAD` stays false)
vehicle-looks3 0d92856b (own files only), item-models15 88c6068e, airplane-trailer3 a8b6e555, skins4 c0514d37, factory-line12 89b0555a, machine-looks8 37682305, small-bugs5 2bd9919b (BUG-238 too), weld-look2 abeccfc8, trial/eightythird 9cdbb785.
**Missing: fix/skins5 (Skins #13), when its READY sha comes.** Not READY when all else is done: close with skins4 and tell the coordinator.

## Decided in the joins
- Laser cutter: the board line's (973 x 765 mm, the maker's size) stays, dressed in sheet 6's look (tools/blender/workshop/smt_line.py laser()); machines/laser.glb and its pipe to the wall are out.
- MJF build unit: rolls into its gap the machine looks' way (BUG-270). The whole job was played, it ends with the part stored; his left hand is 22 cm off for 9 frames as he begins to turn the unit. NOT seen: whether it goes right into the gap.
- Paddles of canoe and kayak: in his reach (small bugs) and resting on the new boats (vehicle-rest test); worked out on the shapes, not looked at.
- BUG-455: the airplane trailer's sign on a plate. Its .glb is built with look.py of a8b6e555 (the newer one makes it too big). planetrailer, wingstand, stepstool are among the exceptions of tests/vehicle-budget.test.js.
- Blender here: python 3.12 needs numpy: `pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2"`, then PYTHONPATH=<dir>.

## Measured
- Affected tests, all passed: 2890, 3758, 3785, 1474, 4127, 4030 (sets 1 to 5, machine looks), 4487 (small bugs and welding together, 92a5c576). The last join (9cdbb785 and the machine files' later loading): see the end of this file.
- On 92a5c576: smoke 168 models, 0 page errors; a save made on 234874d3 loads, 0 page errors (a young one, one vehicle).
- Touches (solid-check.cjs set to High; m8 m3 v14 v15 v8 jobs1 jobs3 shop1 shop23 north12 north34 hall farm planebay m2 la1, farm by season), against 234874d3: no more than there but one, 5 cm for 0.1 s on Workshop floor 3 from the PCB mill. In both alike: farmhouse south (6.9 cm, stops 1.1 u short) and m2, the airplane pushed with a truck beside it (3.3 s). Field work was not played (he learns the tractor first).
- Frame time, High, perf-same.cjs against 234874d3: town +1.9, Workshop 1 -0.4, 2 -7.4, north 1 +1.4, hall -1.9 % (1 + 1 each); north 3 +2.0 (+/- 2.2), farm -0.1 % (+/- 0.8) (3 + 3).

## OPEN 1: the start is slower (do this first)
First picture, High, software drawing, a fresh browser each, 7 rounds: 234874d3 9.5 s (Ember), 9.2 (Classic); 92a5c576 11.1 and 11.9 s. So not the heavy skin: the plain one is as slow.
- One part cured (f32616f5): the 44 machine looks (15 MB) were all fetched before the first picture; now after it, two at a time. 5 rounds: 8.7 and 9.4 s against 10.6 and 10.9 s. Not looked at: the first seconds after the picture, when they now come in.
- What is left: the picture is let go by the 6 s limit (js/shaderwarm.js shaderWarmHold) and then waits for 8 or so shaders, 300 to 500 ms each. On part 1 the driver has finished them 1.3 s after the last model is in, here not after 1.8 to 2.6 s.
- Ruled out: the number of shaders (132 and 135), their own compile time (about 30 ms each on both), pictures, shapes and draws sent before it (the same).
- Next: which join brings it: build e.g. 73ee9a85, e4f67e27, 1aacdda6, 4f15e590, e4b7b47e, b05ca38f, 92a5c576 and run `node .claude/handoffs/trial-eightyfifth/start-one.cjs <_site> classic 1` in turns, 4 rounds or more (single runs scatter by 3 s). Tools beside it: start-tl (stages), start-prog (who waits), start-cost, start-gpu.

## OPEN 2
- One picture of each place (town, Workshop 1 and 2, north 1 and 3, hall, farm), looked at.
- The sheet for Jeremiah, promised before it goes live: before (part 1) and after side by side, High, 2x, into .claude/handoffs/trial-eightyfifth/, path to the coordinator: parts washer (fix-machine-looks8/washer-before-now.jpg), the vehicles' new mounts and letters round tubes (forklift, combine, mixer, helicopter: scripts/vehicle-sides.cjs), PACIFIC AUTO on LA's car carrier (la/car-carrier), small bugs (fix-small-bugs5/snow-x90-before-after.jpg: its left side is small-bugs4, not the live game; fix-small-bugs4/rowboat-in, canoe-in, kayak-in.jpg), and both laser cutters with one line why (fix-machine-looks4/sheet-6.jpg, factory-line-views/laser.jpg is the line's before).
- Then the full gates, one run, when the coordinator says so.
- npm scripts here: tests run in a worktree of their own, never two chains in one.
