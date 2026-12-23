Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/machine-looks8 (Machine looks #12, 2026-12-23). How it works: fix-machine-looks.md; tools: fix-machine-looks4.md, 6, 7.

## READY: the commit that adds this file (sheets 1 to 8), trial/eightythird 0c64b632 joined. Goes live with all finished looks after part 1 (Looks update #1, trial/eightyfifth), Jeremiah's yes noted by the coordinator.
- npm test 3871/3871 on 9fd3ba0b plus the one test mended while it ran (the later commits: tests, pictures, solid-film only); syntax, names, build:site, smoke 0 page errors; save of main 50591cda loads, 0 page errors (young save, no machine running in it). NOT run: build:web, LA live, an old save with jobs under way.
- Frame time against trial 0c64b632, High, 3 + 3: Workshop floor 3 -7.0 % (+/- 0.8), garage hall -2.1 % (+/- 2.8). Before the join, against a2adc25e: fast floor 3 -3.5 %, fast hall +0.2 %. The hall scatters: single runs -3.6 to +5.2 %, so take several, both orders.

## Done
- BUG-414: held on floor 3 for 6 min neither the trial nor main climbs (soak.cjs). fix/machine-looks7 itself was not played.
- BUG-428: Object.create(a thing in the scene) in js/shaderwarm.js and js/latrip.js gave each thing a hidden class of its own; every walk through the scene was slower (+12.1 % > -0.9 %). On the trial. Never make a scene thing a prototype (tests/shader-stand-ins.test.js). js/skinsui.js:109 still does it.
- scripts/perf-same.cjs: areas ws2, ws3, weld, hall, house, northyard, farm; SETTLE=frames; SEE='js' says what each build holds. It beats perf-ws.cjs: both builds frame by frame.
- Sheet 8 on (ML_KEYS). Safety board: his own heat gloves (glass.py hung()), three fingers and a thumb like his hand, a left and a right. "Gloves look right".
- Parts washer: js/garage.js garageDoorHung + js/additive.js amDoor; at x 13.0 (was 14.0: the lift's post left him no room). 0 touches, hand 1 cm median. Check: node scripts/solid-check.cjs m8. Picture: fix-machine-looks8/washer-before-now.jpg.
- hall.py fewer(): materials hardly told apart joined, eight draws less.

## Next
1. Sheet 9: brake lathe: script written in hall.py brakelathe(), NEVER BUILT or looked at, not in any list. Its bits should feed toward the hub (js/garage.js moves them up and down now). Then tire changer, compressor, balancer (sizes and moving points: tools/blender/workshop/garage.py).
2. Still plain, by the lists only (not looked at one by one): hall: engine hoist, press, both lifts, air tools; wood: jointer, band saw, router table, spray booth, sanders, drill press, table saw, wood lathe, clamp and drying racks, workbench; concrete batch plant. Electronics (paste, pnp, reflow, AOI, wave, PCB mill, benches) wait for floor 2's real sizes (Electronics floor).
3. Proposal: LOOK-4 (a real mirror in his house): a Performance machine, for it draws the room twice. LOOK-5 (sign lamps, ground flood lamps): a machine of its own on js/signs.js; the lamp models in Blender by Machine looks if wished.
4. BUG-445 (grader, combine not onto the column lifts) is the trial's own: Driving #37.
