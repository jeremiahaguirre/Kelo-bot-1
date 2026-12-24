Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/line-delivery (Board line new game #1), from trial/eightyfifth e0b98be.

## Done
- BUG-498: the DED robot cell, made its real size (-2.03, -2.36), stood across every fixed way on floor 1. The pallet truck, skates and tug have new places and ways through the lane z -5.2 (HVY_HOME, HVY_WAYS, LINE_TRUCK).
- The toe jack skipped 0.8 u in two frames with its lever upright: now at a steady pace (hvyGo).
- Pushing the oven he ran into the microscope bench and the oven skipped 0.42 u: he stands 0.6 u over (HVY_TRIP.reflow.by).
- Door 4 came down on the tug: it stays up while the tug is in it (hvyDoor).
- The forklift parked back to front at its charger and could not get out for the next machine (1,850 game s once): home by the hangar (lineForkHome).
- A pair of skates turned on the platform took him into the rail (hvyPairHome).

## Checked (on the last code unless said)
- newgame.js: all six bought, brought in and placed one after the other in one new game (727, 785, 823, 488, 436, 509 game s), each 0.000 off its place, 0 page errors, nothing jumps (over 0.3 to 0.35 u in a frame). Set by the script: $200,000, his supplies and know-how, the 4 hours' post cut out, free will off. Then pcbline started and went to step 2 of 12, the mill running; the rest of the board was not played.
- do:lineBringIn true, 413.2 game s. Touch probe l18, l19, l20, l24, l29, l33 all true; left: 3.4 cm for 0.07 s as he leaves the forklift at its charger (l18, l19).
- Reloads, 8 cuts (before the door and forklift changes): 6 seen to the end; the placer cut at 150 and 330 went on, my watch stopped after 300 s.
- tests/line-*.test.js 51 of 51; test:affected 17 files passed.

## Open
- When he makes his first board: the deliveries and the start of the board take about 1.1 game days (24 h of post, 2.4 h of work) IF he has the money. A new game has $0 and the six cost $100,500. Workshop orders pay $12 to $38, at most about 16 a day: over 165 game days from those alone. Farm, quarry and LA income not counted, his real income not measured. The laser cutter comes last, the mill fifth ($92,000 by then): their own jobs wait as long.
- Not checked: frame time, old saves, reloads on the last code, a whole board to its end.

## Next (coordinator, 2026-12-24 06:20 UTC; none of it started, only the reading under 6). Change NOTHING about the money: Jeremiah is being asked
1. What he really earns: a new game left alone, free will on, no money given, 2 to 3 game days (a day is 12 h): income by source from state.wallet.ledger (keeps only 80 entries: collect as they come) and what he does with it. play.cjs does not fit as it is: scripts/all-jobs.cjs open() gives $200,000 and switches free will off (decideNextAction, runAutonomousLifeTick). My chain ran 1.5 to 4 game s per real s: 2 days are hours, plan for it.
2. pcbline once to a finished board: probe l37 (scripts/solid-parts-lifts.cjs: job, then collect), in ../fix-factory-line12/probe.cjs.
3. Three reloads on the last code with play.cjs, one.js, goon.js: the forklift (laser cut at about 250), the skates (pnp at 60), the tug (paste at 300).
4. An old save of live: node ../fix-factory-line12/oldsave.cjs <live _site> <_site> 2 (read it first): line as it was, 0 errors, nothing delivered.
5. Frame time on floors 1 and 2 beside live main 8c6d6d21 (scripts/perf-probe.cjs).
6. The mill and the laser standing from the start, only the four big ones bought: lineNewGame would start the record with pcbmill and laser { at: 'placed' }, which shows them and lets their own jobs run (lineMissingFor); $27,000 less, $73,500 for the four. But the ways were laid for the old order. standing.cjs (boxes): oven and placer clear by 1.42 u and more; the DEK's way overlaps both, the AOI's overlaps the mill. So: new floor 2 ways for the DEK (LINE_WAYS.paste, HVY_TRIP.paste.by) and the AOI (LINE_ROLL.aoi, LINE_HOME.aoi), whether there is room is not worked out; the tests of the order; live runs of all four and a reload each.

## Commands (npm run build:site first; in .claude/handoffs/fix-line-delivery)
- node ways1.cjs (floor 1's ways; map.js makes its map), node pushers.cjs
- node play.cjs <_site> "$(cat newgame.js)" 9000 (all six; skip = n starts later)
- node play.cjs <_site> "$(cat one.js)('pnp')" 1200 330 "$(cat goon.js)" (a reload at 330 s)
