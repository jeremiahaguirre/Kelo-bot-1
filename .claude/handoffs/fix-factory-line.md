Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/factory-line (from trial/thirtyeighth a87675a; origin/main 041c761 NOT merged). Electronics floor #5. No PR, no AI attribution. NOT ready for trial: steps 3, 5 and 7 of the order are not done.
Jeremiah's choice, layout A: fix-electronics-floor2-plan.md. Sizes and their sources (DEK, oven depth/height, AOI: only a RESELLER): head of tools/blender/workshop/smt_line.py.

## Done
- Seven Blender models (smt-printer, -placer, -oven, -conveyor, -mill, -laser, -aoi) within 5% of the plan's sizes, moving parts as nodes, materials named after js/machinemodels.js MM_MAT_DEFS (so js/surfaces.js); est.: insides, hinges, belts at 0.95 m, stands. Blender needs numpy: `python3.12 -m pip install --break-system-packages "numpy<2"`.
- js/electronicsline.js (new, before electronics.js): sizes, places, stands, loader (smtMachine), openings (SMT_SET, smtOpen). The old code-drawn models are gone from js/machinemodels.js. All in place; gloves2 (js/nitrilegloves.js is Gloves #5's) is moved from js/electronics.js, one line: tell them.
- Colliders: the game's usual circles from the SMT_SIZE table; tests/smt-line.test.js holds that table to the models, not the model's bounds read at run time.
- Job: same 12 stops and numbers. He lays the board on the first belt, spreads paste under the shutter, hangs a reel, starts the line, leaves; 19 game min (print 1, place 10, bake 8) as one cycle; takes the board off the oven's far end; AOI, laser and mill are opened and shut by hand.
- Live, in sections, shortened waits, nothing drawn (scripts/live-smt-line.cjs): every stop from the ESD bench to the test bench ran, 0 page errors; in the steps that were measured his hands were within 8 cm (median) and 20 cm (95%) of their target, laptop steps apart (first run, measured from the wrist: up to 31 cm; not measured again). Board at most 0.77 m/s after the fix, collect to AOI. A job left by the old version in the placer went on to the oven.
- tests/smt-line.test.js: sizes, overlaps, aisle, belts, stops.

- `npm run test:affected` (28f7fd6, 3,582 results): one failing test, the pallet one under Next 1 (its suite is counted failed with it). No duplicate top-level names. Full gates, build:web and smoke NOT run.

## Measured, not settled: frame times, floor 2, main 041c761 against this branch, JS ms, 4 seats added up, two rounds
High 68.2 and 54.4 against 66.3 and 62.8; Low 44.4 and 51.7 against 46.9 and 50.8. main itself moves by 14, so "no slower" is NOT proven. By seat: 3 faster, 1 and 2 slower in most rounds. Draws fewer at 7 of 8 seats (Low seat 4 more), triangles up at most seats (about 60 to 75 thousand on High at seats 1, 2, 4). Those runs were separate pages, not turns in one game as asked.

## Next
1. How the line comes in (NOTHING built; my proposal): every save made before this counts as owning the line (no field = all there, nothing asked or paid); only a new game starts without it (a flag set where a new game is made; the "old save" test must not be wallet or jobs). He asks for it with addItemRequest; pcbline, pcbmill and laser wait until their machines stand. Order oven, Juki, DEK, side row; state per machine: asked, at the Post Office, hangar, upstairs, placed.
   Trap: the Juki is 1,700 kg and the truck's own sum (js/forklift.js flRatedKgAt) allows 1,333 kg at 0.75 m; DEK 800 and oven 1,300 fit by that sum (1,428 at 0.7). Ask @parent: Juki in two loads, or skates and a tugger. Upstairs on skates (fix-electronics-moves.cjs has the ways and turns).
   Hooks: FL_SKID_LOADS + flUseLoad (a load of another size), palletModel, js/liftpallets.js liftPalletTrip. BROKEN by this branch: LIFT_PALLET_SPOT is where the oven stands now, so pallets of machine parts no longer go up to floor 2 (tests/lift-pallets.test.js:67 fails; passes on a87675a). Find them another spot, do not loosen the test. A save with a pallet already standing there would have it inside the oven (read in the code, not run): move it too. forklift.js is Forklift #1's.
2. The last section (stop 10 on) ended in "made: A homemade weather station"; one whole job in ONE run was not seen: the long run went off after his snow errands.
3. Forklift trip to floor 2, a reload in the middle, a real save from main, a save with a half-done board job (so far: a cycle put into a fresh game).
4. Frame times again in one game, taking turns; before/after pictures; a noon picture (mine came out at 7 h).
5. GEMINI.md 5 and tasks.md, merge origin/main, full gates once.

## Commands (npm run build:site first)
- FROM='[3,"pnp","The line runs: print, place, bake"]' MAX_S=58 node scripts/live-smt-line.cjs     (sections side by side; stops 1 pcbmill, 3 pnp, 10 encbench)
- node scripts/perf-floors.cjs <siteDir> <out.json> high|fast f2     (alone)
