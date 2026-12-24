Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/factory-line6, Electronics floor #12 (after #11, .claude/handoffs/fix-factory-line5.md), from fix/factory-line5 ceadf5f; trial/eightythird is NOT merged in, only its branch point ca486b2. Nothing here is live; going live is Jeremiah's own yes.

## Done
- BUG-357, commit c92e726e, made on ca486b2, cherry-picks onto trial/eightythird 7f6c234 (reported to the coordinator). wsCycleNames (js/machines.js) names the machine that runs; the whole line running keeps the line's name; encbench has `called` and `collectWords`. tests/cycle-card-names.test.js: 36 unattended stops of all plans. Not watched in the browser.
- Hands at the weather station: pop-check back-pcbline, SEED=31 NOCULL=1, on 53d7ae2: job to its end, 25198 frames, no hand over 20 cm off (the script lists only over 20 cm), 0 page errors. Three "into his hands from nowhere" at 0 m: acrylic offcut, front panel, finished station. Not judged.
- The moving kit, 7f7ea3f6: assets/models/workshop/machine-mover.glb (nodes skate, toejack, tug; moving parts and marks in the script's head), looked at in Blender, NOT in the game: nothing loads it yet. tests/machine-mover.test.js.
- Room upstairs, ddf2363f: LINE_PUSH, lineAt, linePushSpot (js/electronicsmove.js): who moves each machine from which side, up to where. By hand only the placer's turn on the platform and the AOI's first part. The test drives every way with the tug and him at 2 cm to spare; that they get from one side to the next was checked by line-push.cjs only.
- A machine not in yet is not built on floor 2 and its jobs wait (workshopMachinesOn, machineReady). OFF: lineNewGame() is not called. After ddf2363f the affected tests pass (16 files).

## Next
1. Trips (js/electronicsmove.js), nothing written. My plan, not agreed with anybody:
   a. The kit first, by request, as a step before the oven (LINE_ORDER has only the six). Then the machines one by one (lineNext, addItemRequest), by wallet and Post Office.
   b. Oven, DEK, AOI, mill, laser: crate pad, then forkliftFetchPoCrate with their size (FL_SKID_LOADS, flUseLoad). The pad is 1.6 x 1.56 m: the oven (2.0 m) and DEK (2.06 m) reach over its edge, not checked against its bollards and aisle. Placer: its skid inside the hangar door (coordinator's decision).
   c. Hangar to lift on skates, the drive-through's line (local): x -11.6, z -10.9, x 5.85, z 2.65. floor1-way.cjs: 0.13 u or more to spare on the first three legs, all machines. On the last leg it shows -0.12 to -0.17 u at the door 4 corner (7.7, -7.5; x 5.6 instead of 5.85 should clear it, not run) and at (4.7 to 5.1, -2), I think the lift's own rail (liftPalletHome leaves out `c.lift`), not checked.
   d. Toe jacks front and back (toe 27 mm, stroke 117 mm, skate 110 mm): up, skates under, down; upstairs the other way round. Behind the placer there is 0.50 m: whether he gets there is not checked. Keep it level: tilted, its top would lean into its neighbour.
   e. Lift: wsRideLift(2, riders); then lineAt along LINE_PUSH; lineAdvance at each step so a reload goes on there; on 'placed' floor 2 has to build that one machine.
   f. Switch on last: lineNewGame() in loadPersistentBrainState's `if (!raw)`; after a real save without workshop.line delete it (fix-factory-line2.md, Next 1).
   Proof: scripts/solid-check.cjs 0 touches, a reload at each step, an old save.
2. When the coordinator says fix/weld-look2 is on the trial: BUG-358, BUG-352's cure, then the clip anew (command in fix-factory-line5.md).
3. Floor 2 at real size, over 5 % off gets fixed: not begun.

## Commands
- node .claude/handoffs/fix-factory-line6/line-push.cjs     (makes LINE_PUSH anew, 10 s)     node .claude/handoffs/fix-factory-line6/floor1-way.cjs
- PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python tools/blender/workshop/machine_mover.py     (pip download --python-version 3.12 --only-binary=:all: "numpy<2", unzip)
- npm run test:affected -- <commit>     (without a commit it finds no merge base here and runs nothing, as origin/main is not fetched)
- pop-check, from fix/item-models14: SITE=<_site> NOCULL=1 SEED=31 JOBS=1 LOG=1 node scripts/pop-check.cjs back-pcbline out.json     (3 min)
