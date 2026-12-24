Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution.
Branch fix/line-delivery (Board line new game #1), from trial/eightyfifth e0b98be.

## Done
- BUG-498: the DED robot cell, made its real size (-2.03, -2.36), stood across every fixed way on floor 1. The pallet truck, skates and tug have new places and ways through the lane z -5.2 (HVY_HOME, HVY_WAYS, LINE_TRUCK).
- The toe jack skipped 0.8 u in two frames with its lever upright: now at a steady pace (hvyGo).
- Pushing the oven he ran into the microscope bench and the oven skipped 0.42 u: he stands 0.6 u over (HVY_TRIP.reflow.by).
- Door 4 came down on the tug: it stays up while the tug is in it (hvyDoor).
- The forklift parked back to front at its charger and could not get out for the next machine (1,850 game s once): home by the hangar (lineForkHome).
- A pair of skates turned on the platform took him into the rail (hvyPairHome).

## Checked
- do:lineBringIn true, 403.5 game s (before the later changes; the laser alone again true on the last code).
- l24, l29, l33 (oven, placer, DEK) true, no touches; l33 with the door change, l24 and l29 before it. l18, l19 true before the forklift change, 3 to 5 cm for 0.03 s at the charger.
- Reloads 8 cuts: 6 seen to the end; placer cut at 150 and 330 went on, the watch stopped after 300 s.
- tests/line-*.test.js 51 of 51; test:affected 17 files passed.

## Open
- The six in one new game on the last code, then pcbline: see GEMINI.md section 5.
- Money: a new game starts with $0, the six cost $100,500 (mill, the fifth: $92,000 with those before it). Workshop orders pay $12 to $38. His real income per day was not measured.
- Not checked: frame time, old saves, l18 to l20 with the touch probe on the last code.

## Commands (npm run build:site first; in .claude/handoffs/fix-line-delivery)
- node ways1.cjs (floor 1's ways; map.js makes its map), node pushers.cjs
- node play.cjs <_site> "$(cat newgame.js)" 9000 (all six; skip = n starts later)
- node play.cjs <_site> "$(cat one.js)('pnp')" 1200 330 "$(cat goon.js)" (a reload at 330 s)
