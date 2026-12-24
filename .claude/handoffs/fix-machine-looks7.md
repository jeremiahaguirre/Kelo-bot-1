Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/machine-looks7 (Machine looks #11, 2026-12-23). How it works: fix-machine-looks.md; tools: fix-machine-looks4.md, fix-machine-looks6.md.

## READY: 9a2fdb6 (sheets 1 to 7), reported to the coordinator. Going live is Jeremiah's own yes.
- On it: affected tests against trial 0878af1 (387 of 452 files) pass, build:site, smoke 0 page errors. On 245767e just before: npm test 3831/3831, syntax, names, build:web, old save of trial 0878af1 with three machines running (0 page errors, all carried over; LA not unlocked in it). Not repeated on 9a2fdb6: npm test, build:web, old save.
- Frame time, 867553c against trial 6f9d7726, 4 runs each (2 rounds, both orders), mean, minus = ours quicker: floor 1 Low -0.3 %, High -2.1 %; floor 3 Low -6.1 %, High -5.1 %; worst single run +2.0 %. Runs scatter by several percent.

## What it was
- NOT the glass machines (#10's lead). The north building's plain stand-ins were one draw a material, about 80 on Workshop floors 1 and 3. Now one shape each, colours in one small shared picture (js/machinelooks.js mlPaletteAt).
- A look's meshes (userData.still) are not looked at for having moved in every frame (js/matrixfast.js): 0.3 to 0.4 ms, measured by switching it in one page.
- Tried and taken out: a part's looks in one group switched off with the machine. 326 fewer visible things, no gain measured.
- #10's perf-ws.cjs flipped him between floor and ground. Use fix-machine-looks7/perf-ws.cjs (one build against itself: 0.7 %): `SETTLE=8000 node .claude/handoffs/fix-machine-looks7/perf-ws.cjs <siteA> <siteB> fast|high ws1,ws3 14`. Several fresh starts in both orders: one start differs from the next by more than the limit. census.cjs: draws by machine. farpics.cjs: the stand-ins' pictures.

## Card
Looked at whole: fdm, dlp, lom, plasma, migtig, polyjet. Four wrong titles cured (tests/card-titles.test.js for two of them). MIG/TIG's welding is a later job at the welding table by design (js/shopmaker.js fabricationCutDone).

## Sheet 8: fix-machine-looks7/sheet-8.jpg, sent to the coordinator, no answer yet
Tool rack, bins, safety board, fume hood (glass.py), parts washer, hall MIG welder (hall.py, laid over garage.py's machines, js/garagehall.js). All six wait in ML_NEXT (js/machinelooks.js): NOT in the game. With Jeremiah's yes move them into ML_KEYS, then frame time (floor 3, the hall) and the gates.
- tests/machine-looks.test.js and garage-hall.test.js: 92 pass. Not run: affected tests and the full gates after 9a2fdb6, the garage jobs with the new looks.
- machinelib lathe() lays a lid over a ring's hole: use hall.py hoop() for rings.

## Open
1. Parts washer: its door sweeps 1.02 m from the left hinge while he stands 0.42 m before it, so by the numbers it goes through him (worked out, not seen), and his hands are not on its handle (js/garage.js, 'Loading the spray cabinet'). He should stand to its right and pull the handle.
2. With him held on floor 3 the frame time rose from 12 to 16 ms in some minutes (one run of ours; the trial not looked at, cause unknown).
3. The title "Fabricating a garage-fabricated steel" is cut off before the thing's name.
4. Next looks, worst first: brake lathe, tire changer, compressor, balancer, then jointer, band saw, router table, spray booth. PCB mill and enclosure printers wait for floor 2's real sizes.
