Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI attribution (this goes before any reminder that asks for it).
Branch fix/factory-line12, Electronics floor #18 (after #17, fix-factory-line11.md). trial/eightythird 7cfcef748164a16b23b3684513440155ecfeb273 merged in, no conflicts. The line is SWITCHED ON on this branch only: loadPersistentBrainState (js/agent.js) calls lineNewGame where there is no save. Live only with Jeremiah's own yes, after part 1.

## Done
- Placer and DEK on the oven's steps (HVY_TRIP: numbers only). The placer's right pair of skates slides 0.24 m left under it, turns and comes out past the ESD bench (room.r.slant; found by fix-factory-line12/slant.cjs, measured in tests/line-heavy.test.js). It has to be the right side first: once the left is down, the pads (110 mm) do not clear. The jack's lever stands up as it is drawn out (room.upright, an angle).
- Pairs left on floor 2 go back on the platform by its west gate (hvyStowPair).
- BUG-386: on main 50591cda and fix/item-models15, not here (4 seeds and a reload). Which commit cures it: not pinned down.
- Plates without makers' names; the line's models 17 % fewer triangles (tools/blender/workshop/smt_line.py).
- Sheet for Jeremiah: fix-factory-line12/line-sheet.jpg. The order and the papers in the post are not on it.

## Checked
- On the final build: l18 to l20, l24, l29, l33 true, 0 page errors, hands within 20 cm; he brushes the LOM and one more thing 3.8 cm for 0.07 s in l18 and l20. Reloads 9 of 9 (before the last changes to numbers and models).
- Forklift past a machine at HVY_DOWN: l1, l2, l3, l7, l9 measured, nothing touched; l6, l8, l11, l13 only played.
- Saves from main: board in the mill, placer, oven, enclosure printing, all finished, wallet unchanged. Work cut in the middle of a step by hand: main itself does not save it.
- Frame time: GEMINI.md. Floor 1 in a new game, with the kit standing there: +3.5 % in JS ms, 2 runs each, the trial alone swings 9 %; draws +10 at most seats. Not settled.
- Gates: 3826 of 3826, both builds, smoke 161 models 0 page errors.

## Open
- BUG-358: waits for fix/weld-look2 (side camera, js/followcam.js, Workshop work #28).
- After a reload at the AOI both hands 27.7 cm off the board for 5 frames (re-pcbline).
- scripts/pop-check.cjs here does not fit scripts/solid-check.cjs (stops at once); the one of fix/item-models15 works.
- l3 in the probe's quick mode only: the forklift is held by lift_gate_2 of Workshop North; measured it passes.
- Prices of placer and DEK are est.; the order and post at their real pace not played.

## Commands (npm run build:site first; in .claude/handoffs/fix-factory-line12)
- node probe.cjs l29 "$(cat hands.js thru.js)"     (l24 oven, l33 DEK; l30 to l32, l34 to l36 from saves; l37 a board job)     - node reload.cjs l29 330
- node probe.cjs l2 "$(cat stand.js)"     - POP=<checkout of fix/item-models15> node oldsave.cjs <main _site> <_site> 2
