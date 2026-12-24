# fix/item-models13 (Items and hands #2, 2026-12-23), from fix/item-models12 b786d1f, with trial/eightythird 0d8b553 and fix/bed-up c855ddc merged in
## Done, each played live
- BUG-281 getting up out of bed: fix/bed-up c855ddc (js/kelo-clips.js keloBedPose, clip wakeBed).
- BUG-303 the oil change to its end (js/oilchange.js oilWay, oilRoll). BUG-304 the jug and the dipstick. BUG-302 the can at the filler (js/fueldepot.js).
- One parcel at the Post Office (js/postoffice.js mailThing, mailTakeAtTable; js/items3d.js renderPostOfficeParcels3D: what stands on the table is what he takes). The MJF unit beside its station (js/additive.js amStationSpot, js/nitrilegloves.js glovesN3). Fishing rod, rowing rings.
- BUG-305 (js/farm.js). LA: js/latrip.js laStepNear, laTake; js/lahollywood.js laStockTake.
## Open
- The casting notice in the LA studio, 26 cm for 13 frames. The rest: tasks.md ITEMS-6. The pickup's fuel neck is made by code (a small dark ring and cap).
## Frame time against trial/eightythird 0d8b553 (scripts/perf-two.cjs, both builds in turns, JS ms, GL not drawn)
High: town -6.1 %, north floors 1 to 4 -5.7 %. Low: town +1.0 % (20 turns, after the gift boxes became two meshes; +3.6 and +6.9 % before), north floors 0.0 %.
## Next, for a fresh machine
1. pop-check, worst first after this round: hand 65 cm for 2 frames as he sits waiting for the train (latrain1, latrain2); the surfboard set down and gone, then from nowhere, at the water (lado-coast-pacificSurf: js/lacoast.js, he should lie down on the one he carries); casting notice; fish tacos 25.9 cm for 4 frames. Then free will with other dice (day2) and the back-/re- parts, not run in this round.
2. Frame time was measured before the merge of 6da97a4d and before the LA changes: not measured since.
3. Affected tests: 306 files on the merge with 6da97a4d, then 99 files on the LA changes, all passed; full gates not run.
## Commands
SITE=<site> node scripts/live-fuel-can.cjs 'A pickup truck|A snowmobile' <out> [no]; REFUEL=1 DX=34 ... the whole refuel. SITE=<site> MAX_S=150 node scripts/live-oil.cjs. NOCULL=1 SITE=<site> node scripts/pop-check.cjs gift,fishing,boattrip,back-mjf out.json.
Free will has to be off in a play of its own (state.isPracticing), or he walks off in the middle.
