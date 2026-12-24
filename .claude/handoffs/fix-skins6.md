# fix/skins6 (Skins #14, 2026-12-24), from fix/skins5 33800b17 + trial/eightyfifth 5890f255 + fix/solid-world11 c52f645d. NOT live

Measured on High with the picture's own work left out (nothing is looked at), every 0.2 s, his head as it is drawn; cm; "moment" = one or two looks. One run each; runs differ by some cm.

## Found: the PLAIN robot was the worst
The skins were only kept as clear as Classic's head, and that was 33 cm in the mitre saw's arm (over 5 cm for 9 s), 20 cm in the drill press (8 s), 9 cm in the planer (4.8 s).

## Changed
- Mitre saw (js/woodshop.js woodMitreArm, woodMitreHands; mark_stand in wood_milling.py and in the .glb, only that number changed in the file): the arm went UP 20 cm where it should cut (wrong sign). Now it is lifted, comes down through the board and rests again. He stands left of the blade, one hand on the board, one on the handle.
- Planer (WOOD_MILL.planer.through): its rollers draw the board through, he walks round the head and takes it at the other end.
- woodBoardHands: he holds a board by its near edge, leans less (all wood machines).
- js/skins.js skinStandAway: for every head, Classic's too (never made smaller), and for the whole head, not only what stands out from Classic's; looks down less when his forehead or antenna would touch; bends less over a stack; keeps clear of keloHeldTool; horns, hats and the Black Hole's crown fold BEFORE they touch. Looked at every 70 ms while near something, else 120.
- BUG-476: the soil roller had no door of its own, he climbed through the glass. roller.py has a leaf (node door; the script gave the old file byte for byte before), js/roadworks.js door, js/boarding.js doorOpen / doorHold (only the roller has them). Look: same door, same place.
- Helicopter: the Dragon's horns stood up in it, 12 cm in the cab (before this branch too). They lie down in every cab now.
- scripts/skin-body.cjs and scripts/solid-check.cjs ask levelOf (tests/graphics-level-names.test.js failed on both).

## Measured, before -> after
- Mitre saw: Classic 33 -> under 1; Dragon 8.4 -> under 1 (last run); Lightning Bot 10.5 -> 3.8 for 0.8 s (before the last changes to skins.js, not again after); Knight, Phoenix, Black Hole under 1. Palms: Classic 1.9 to 14.8, Dragon 18.2 -> 2.7 to 15.9, Lightning Bot 16.3 -> 17.2.
- Planer: Classic 9.3 -> under 1, palms 26.8 -> under 20; Knight, Phoenix, Black Hole under 1. Drill press: Classic 20 -> 3.4 a moment; Dragon 1.8; Lightning Bot 1.6; Black Hole's crown 21.6 for 5.6 s -> 2.1; palms at most 5.
- Band saw: Classic 0, Dragon under 1, Lightning Bot 2.8 a moment. Lathe (whole job): Dragon 4.5 a moment, palms 13. Plasma and welding job: Dragon plate stack 12.7 for 0.5 s (before "bends less"), else 2.9.
- Soil roller, in, 28 m, out: Classic 23 -> 2.1, Dragon 39 -> 3.3, Lightning Bot 34 -> 8.9 (the wheel, as he gets up, 0.2 s); 0 while he drives.
- Helicopter, seated: Classic, Black Hole, Dragon, Lightning Bot 0. Train, Lightning Bot at the headrest: 1.5 at one look; one look of 18.6 (his coil in `railway`, outside), not looked into.
- All 30: tests/skin-*.test.js (every joint closed, nothing floating) pass; not looked at by eye again.
- Cost of the look: 0.4 to 0.9 ms a time (1.4 to 1.7 on Workshop floor 2), oftener than before, and now for Classic too. Whole frame and start NOT compared with the base.
- Tests: 335 of 335 (skins, bundle, levels), smoke 168 models, 0 page errors. test:affected FAILED once, on the levels test only as far as seen; 80 near files after it 1140 of 1141, the same test, cured since. The affected run was NOT repeated.

## Open
- Microscope and reflow oven NOT measured: the board job stops at the PCB mill (it runs by itself; "running"). Next: PCB mill as already done, then pcbline (scripts/skin-bench.cjs).
- Lightning Bot at the plasma table: his own right cut glove up to 19 cm in his chin (8 s over 1 cm). Before "bends less"; not looked at.
- Table saw: the push stick in the Lightning Bot's face up to 11.8 (4 s over 1 cm), Dragon 3.3. Lying on the wing it is not seen by the look; perhaps lay it further out.
- Lumber rack, as he bends for a board: 7 to 20 for 0.4 to 0.8 s. Sander: Dragon 5.8 a moment. Jointer: palms 21 to 22 for 0.2 to 0.4 s.
- Carrying the new 3D printer at home: Classic 10.5, Dragon 11 in the printer. No picture was looked at of the new saw, planer and door poses.

## Tools
scripts/skin-bench.cjs <site> <out> mitresaw classic with WORN=<skin> MILL=mitresaw,drillpress; <machine> or drive (VEH=<name>); SAY=1 how far it is; LEVEL (high); FULL=1 with the drawing's own work. About 70 s for one machine.
