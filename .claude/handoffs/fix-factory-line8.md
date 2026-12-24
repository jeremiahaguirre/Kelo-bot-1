Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line8, Electronics floor #14 (after #13, fix-factory-line7.md), with trial/eightythird merged in. NOT switched on, nothing live: lineNewGame() has no caller.

## Done: mill, AOI and laser from the order to their place (32699f5, 981ea86, 32a086e and the commit with this note)
- js/electronicscrate.js: lineTick, lineOrder (wallet, LINE_BUY), papers by post (mail kind 'linecrate'), crate on the pad (state.poCrate.line, .open), lineUncrate (lid, front, side; he leans them on the crate's back), lineForkTrip (in at door 1, down over the pallet truck's forks), lineBringIn (goes on from wherever the save is). Crate: tools/blender/workshop/machine_crate.py, one per machine.
- js/electronicsroll.js: the pallet truck has its corner on floor 2 (LINE_TRUCK, LINE_HOME; state.workshop.line.truck = { at, key, leg }); lineTruckDown, lineTakeUp, lineTruckHome. While something stands on the platform nobody else takes the elevator.
- js/cratepad.js: only hooks (poCrateShow, poCrateModel, poCratePadPut, forkliftFetchPoCrate); other parcels go as before.
- Mains lead, floor box and air line are the node `hookup` in smt_line.py; off while the machine travels (smtBareModel), there once it stands. Look unchanged.
- The forks' way: by the frame's side rails (162 mm), out again 13 mm or more over the pallet truck's forks. The forklift drives on with its front wheels only, as js/liftpallets.js does with the whole truck.

## Checked
- Affected tests against the trial: 186 files, 1761 pass, 0 fail.
- Whole trip on the checker's clock (solid-check l18, l19, l20): done, 0 page errors, hands at most 20 cm off, about 380 game s each. AOI 0 touches. Mill and laser: one place, 0.07 s, 3.8 and 3.9 cm: he, walking on floor 1 at world (51.33, -5.56) by the LOM (box at 51.7, -4.9). Not looked into; floor 1 is Machine looks'.
- Live in the browser with pictures: mill from the pad to its place (in parts, from saves), AOI from the platform; reloads on the forks, on the platform, half way up (staged) and half way home (staged), all went on. After a reload on the forks the truck stands at its charger with the machine on them, as with any crate (js/forklift.js forkliftTidyOnLoad).
- Half see-through mill: js/followcam.js fades what is between the lens and him (its copies are the see-through ones, read in the code; not proven on that very picture).
- "Found a ...": noticeNewPlaces runs only when he is not isPracticing; #13's live script did not set that, lineBringIn does.

## Not checked, open
- Laser's uncrating and forklift leg were not looked at in pictures; an old save in the browser (only the test: no record, nothing of this); frame time; full gates; the order and the post at their real pace (waits cut short in the live script).
- Prices from search summaries only; the AOI's 12,000 is est., no price found.
- When he turns with the pallet truck the steer wheels stay straight. A save in the middle of uncrating a panel puts that panel back or on the pile.

## Next
1. The tow kit's way for oven, placer, DEK: skids set down inside the hangar door (decided), toe jack, skates, tug; door 4 at x 5.6 and the rail at (4.7 to 5.1, -2) first (floor1-way.cjs in fix-factory-line6). LINE_PUSH has the ways upstairs. lineOrder stops at a machine without LINE_BUY: the oven is first in LINE_ORDER, so nothing starts before these are written.
2. lineNewGame() in loadPersistentBrainState's `if (!raw)`; last. Then the weather station's three "from nowhere", BUG-358 and the clip when told, floor 2 at real size.

## Commands (npm run build:site first)
- JOBS=1 node scripts/solid-check.cjs l18 out.json     (l19 AOI, l20 laser; 90 s, the three side by side are fine)
- node scripts/live-line-in.cjs <pictures>     env KEY, START=lift|up|home, SAVES=<dir>, FROM=<save>, UNTIL=<step>, SECS
- node .claude/handoffs/fix-factory-line8/truck-way.cjs 2.97 6.954 0     (its head says the rest)
- PYTHONPATH=<numpy<2 for Python 3.12> blender -b --python tools/blender/workshop/machine_crate.py -- assets/models/workshop
