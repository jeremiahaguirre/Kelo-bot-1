Follow GEMINI.md section 3 Blender rules and 4.5 owners.

Branch fix/woodshop-north2 (Workshop work #16), from fix/woodshop-north 7333f7ce. origin/main NOT merged since (it was 2 commits ahead). No attribution lines.

Done
- 1 Frame time, north floor 3: Blender wood models joined per material (js/woodshop.js woodGlbClone, js/machinemodels.js mmJoin wholeParts), machines
  wholly under a solid deck not drawn (js/workshopnorth.js wnDeckCull), the shop built one machine a frame on the visitor's glide (wnWoodshopStep).
  scripts/perf-floor-ab.cjs, 4 seats, against "as before the woodshop" in the same page: Low -13.6/0/-6.9/+1.6 % (SETTLE=30000). High before the hand tools
  -10.2/-8.3/-5.6/+1.6 %, High on the final build d608992 -4.3/+13.1/-9.1/-7.9 % (3 rounds, SETTLE=20000): SEAT 2 IS OPEN, see Next 0.
  JS ms only, GPU time not measured. Page against page (scripts/perf-floors.cjs) is noisy by up to 40 %: do not judge 3 % with it.
  js/shadowbatch.js already joins these machines' shadows: do not add a shadow shape (tried, it was drawn white on the bench, taken out).
- 3 (woodshop part) js/woodtools.js + wood-hand-tools.glb: plane by tote and knob, saw, chisel, sanding block, rule lie on the bench, two clamps stand at
  the low table's end; he takes, works, lays back. Live, worst hand: rule 3.8, plane 6.6, saw 10.1, chisel 6.7, block 6.7, clamps 7.0 cm; 0 jumps, 0 page errors.
- 5 BUG-137: play can reach it (job stopped or reloaded after the sheet is on the bed, before the cut). The bed's sheet is in the save
  (workshopState().bedSheets, js/cnc.js routerBedNote/routerBedRestore); a sheet counted upstairs that is nowhere comes up again (js/machines.js
  wsSheetReallyUp). Unit tests; NOT run live.
- 2 (mitre saw part) as the board swung to the fence one end was out of his reach: that hand waits (woodHandsNear). Live: 33.9 -> 5.8 cm, 0 frames over 20 (KINDS=mitre).

Next, in order
0. High, seat 2 (from the back, looking south down the whole floor): 27.1 vs 25.1 ms, draws 1528 vs 1224 on d608992; an earlier run had it 8.3 % faster.
   Run it again with more rounds (ROUNDS=6 SETTLE=30000, high); if it stays over 3 %, find the 300 draws (which machines are not in js/picturebatch.js's joined pictures).
1. AltMill parts onto the pallet, 22 cm for 1 frame each: js/cnc.js liftOff -> js/garage.js garageSetDown (no ctx passed, so garageStepTo does not step him in).
2. js/assembly.js wood steps: holdAssemblyTool / assemblyPose (about line 499) still hold any tool by the general carry. Use js/woodtools.js: woodToolAt,
   woodToolStroke and woodToolHands work in world units from a point O and a facing f, so they fit his other benches (assemblyBench gives stand, top, y).
   There is no board drawn on those benches yet: he should carry one there, not saw air.
3. Item 4: heavy furniture down by forklift, live: node scripts/live-wood-job.cjs woodshop '{"make":"dining table"}' (UP=1: lumber already up). The clamps
   leave out a piece wider than 0.66 m (woodClampSeat): seen in the code, not run.
4. Item 6, BUG-82: js/maintenance.js maintProp / maintOilSequence draw box-and-cylinder tools, and on the lift each tool shows up at the plug (hold(), line about 638).
   Models are in js/realmodels.js 139-147 (assets/models/items/oil-*, combination-wrench, filter-wrench, hd-oil-filter, engine-dipstick, wheel-chock). The pan is
   0.876 x 0.527 x 0.14 m on casters, its oil is the part named "oil"; garageOilOut and garageOldOil (js/garage.js) carry it: roll it. fix/tow edits only the tow part (from line 870).
5. Item 7: contact sheets, all floors of both workshops, day and night; short list to the coordinator, build nothing.
6. Item 8: merge origin/main, full gates, old save, sha to the coordinator.

Open
- Workshop floor 3 against main: 7 of 12 seat readings lower, sums 1-4 % lower, inside the noise. Its first visit on Low 36.5 vs 30.2 ms, one run each.
- npm run test:affected: 182 files picked; 3 tests failed (stale expectations after the new planing step and BUG-137), put right and run again by file. The whole affected run was not repeated.
- A side table job from start to finish has not been run live with the new tools; nor an old save on this branch.
- The bench work steps take about 4 s more each (walking to the tool and back), counted in the job's time.

Commands (one page at a time for ms, two at most for live)
- KINDS=plane,saw node scripts/live-wood-tools.cjs _site [shots dir]     (kinds: measure,plane,saw,pare,sand,clamp or mitre; 2-3 min)
- SETTLE=30000 ROUNDS=3 node scripts/perf-floor-ab.cjs _site fast        (about 4 min)
- PYTHONPATH=<numpy 1.26.4 for 3.12, unzipped> blender -b --python-use-system-env -P tools/blender/workshop/wood_hand_tools.py
