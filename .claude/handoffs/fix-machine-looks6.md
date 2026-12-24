Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/machine-looks6 (Machine looks #10, 2026-12-23). Base: 2e9980f + trial/eightythird c51195b. How it works: fix-machine-looks.md; tools: fix-machine-looks4.md.
Sheet 7 (glass studio), through the coordinator: Jeremiah "Glass studio looks right" (the look, NOT yet going live).

## NOT READY: 0e495e1 (sheets 1 to 7) is over the frame time limit of 3 %
Against trial c51195b, ours second / ours first, mean; plus = ours slower (JS ms, nothing drawn, no graphics card):
- floor 1: Low +7.8 / +2.5, mean +5.1. High +4.6 / -1.7, mean +1.5.
- floor 3: Low +5.7 / +9.6, mean +7.7. High +13.4 / +1.8, mean +7.6.
- One run each way, 14 turns: they scatter a lot. Draws on floor 3 ours / trial: Low 649 / 662 and 753 / 582, High 841 / 695 and 811 / 802. Measure again: `SETTLE=25000 node .claude/handoffs/fix-machine-looks6/perf-ws.cjs <siteA> <siteB> fast|high ws1|ws3 14`, nothing else running.
- Lead, not proven: the six glass machines are 120 draws on the plate, the plain ones 57 (one mesh per material). Fewer materials per machine in glass.py (satinSteel to castIron, aluAnod to duct, cable to rubber, chrome and groundSteel only where seen) before anything else; the look must stay as approved. The four later ones add 72 (not measured in the game). Floor 1 on Low: #9 measured +0.9 / -3.9 % at 2e9980f, so look first at what came since.
Its other checks:
- 2e9980f full gates: npm test 3753/3754, the one (indoor-route, second search 1 in 17.6 instead of 1 in 20) cured in the test by the coordinator's word: 1 in 15 and at most 11,000 lines. build:site, build:web, smoke pass.
- 0e495e1: old save of the trial loads, 0 page errors (a young save, little progress in it). Affected tests against c51195b: all pass (379 files picked); the tree changed while they ran (the four later looks came in), so run them once more on the READY sha.
- Floor 1 jobs whole, with collecting (fix-machine-looks6/floor1-jobs.cjs in the solid check; plasma and MIG/TIG without a collecting): 0 page errors. Touches: fdm, sla, msla, ded, plasma, migtig, polyjet 0 (before the last changes); lom 0 after the cure; dlp 0 with seeds 7 and 12 at the last stand. The trial had 7 in the first halves alone.
- Card (fix-machine-looks6/card.js as PRE of look-live): matches what he does in fdm, sla (first half), ded, msla. Not looked at: lom, dlp, plasma, migtig, polyjet. "Taking the print off" stays on the card while he carries the FDM part to the bench.
- Glass job whole, twice (again with the changed annealer): palms 2 cm median, 19 worst, 0 page errors, 0 touches (the first time).

## Done
- tools/blender/workshop/machines/glass.py: ten models. Annealer: a clamshell, its lid deep enough for a vase (js/glassstudio.js). Furnace: he gathers in the pot (T_FURNACE). Pale insulating brick: material fireclay.
- js/signs.js: a panel's reading on a floor not shown when the machine was built hung on rods from the ceiling. Cured for all machines.
- js/additive.js: paper block (a metre wide while he broke it up) and powder cake keep their size (the cake not played); DESK_STAND 0.34.
- scripts/look-views.cjs DOOR=1 opens the furnace and the annealer.

## After 0e495e1, NOT on a sheet yet: tool rack, bins, safety board, fume hood (glass.py; tests/machine-looks.test.js 81 pass). First four of sheet 8.

## Pallet truck on floor 1: not driven
The push tools walk on the outdoor grid (js/pushroute.js, choreGo): told to take the truck standing in the turning box he walked out of the front door instead. No routine of the game takes it into the Workshop. Only the planned ways of #9 stand. Whether it shall go in is the coordinator's to decide.

## Next
1. The frame time, then affected tests, smoke and the full gates on one sha, then report it. The coordinator wants sheets 1 to 7 in it: the four later looks are one commit of their own (js/machinelooks.js ML_KEYS leaves them out).
2. Sheet 8: two more, worst first of what I saw (hall): parts washer, MIG welder (hallmig), brake lathe, tire changer; then compressor, balancer, wood shop's jointer, band saw, router table, spray booth. Sheet: fix-machine-looks6/sheet.py (pictures of look-views CAMS=front:28:14:.92 SIZE=720x620). PCB mill and enclosure printers wait for floor 2's real sizes (Electronics #14).
3. The fume hood seen from below in the running game (only its top side was looked at).
4. Triangles: the ten glass looks have about 53,000, the plain ones about 5,000 (from far off the plain ones stand in). Thin the bins (8,000) if floor 3 costs.
