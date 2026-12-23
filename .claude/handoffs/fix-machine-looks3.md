# fix/machine-looks3 (Machine looks #7, 2026-12-23)
Read with fix-machine-looks2.md and fix-machine-looks.md. Base: trial/eightythird 38eaac9 is merged (f9cfc0d).

## Done
- BUG-336: ff64c96 on fix/north-lamp, alone on the trial, sent to the coordinator. The lamp follows him (wnLampWith, wnLampFrame, js/workshopnorth.js). lamp-walk.cjs measures it. Not walked live on floor 4; no old run at night or on Low; frame time not measured.
- A, routers: sheet-4-front.jpg, sheet-4-back.jpg (studio light, look-views.cjs) and sheet-4-hall.jpg sent twice; the second time after the coordinator's four points. No answer yet.
  - Sheet 4 is with Jeremiah (coordinator, 12:39); no answer yet.
  - Whole jobs on the build of 1cfa9c3 (before the merge of 38eaac9), to the end, 0 page errors: AltMill High, SmartShop Low. Palms 2 to 6 cm median, 10 worst (vacuuming); lifting the parts off is not in the numbers (no held reach is recorded there). scripts/look-live.cjs prints them for the routers. PRO4896, PRO60120 and IS 510 not played on this branch.
  - gantry_dress (routerlib.py): plates, bolts, cover edges, tray lips on IS 510 and SmartShop; est., no maker's picture can be reached from here.
  - js/routerhose.js: the ribbed hose is drawn straight in routerkit.glb and bent in routerHead only when the head moves; the port over the table; floor 4's pipes (routerDucts); the cordless vacuum. tests/router-hose.test.js.
  - tools/blender/workshop/machines: routerkit.py, dust.py (new collector, ML_KEYS 'dust'), routerlib.py tool_shelf (clamps, sanding block, the vacuum's hooks).
  - js/machinelooks.js mlApply removed whatever was put on a machine while its file was loading (vacuum, sanding block, a restored sheet): only the shapes that were drawn then go now.
  - Material aluAnod: satin, no white star under the lamp on beds and rails (seen by eye at 14 h, High).
  - Ragged sun edge on white things in the north hall at 14 h: old, the trial has it on a white plate at the same spot; bias and normal bias change nothing. The soft filter's grain, by reading. It is BUG-339, not ours now.

- js/followcam.js (Workshop #28's file): the trial's new fade of what stands close to the lens began single meshes, so a machine would have faded in part; fcamFadeKeep takes the whole part on both ways. tests/follow-camera-fade.test.js. Not looked at live.
- The affected-test picker does not pick tests/plain-clock-moves.test.js for a change in js/: run it by hand after any new motion.

- Affected tests of the merge (72 files, base 4de343b) pass at f9cfc0d, plain-clock-moves and router-hose too. Full gates, smoke and an old save not run.

## Next
1. B: the list of all machines (light, floating parts): lift2's post, hangars, yard plants, factory line, the LA lift's lamp; dust collector and floor 4's pipes with scripts/light-check.cjs (never run on them; in one picture the lamp shone white on the beam over the collector, that is the bulb's place, cause not proven).
2. C: the machines still in the old look (flaws list in fix-machine-looks.md, 5, 11 to 14).
3. D: frame time against the trial, floors of both buildings, High and Low, limit +1 %. Not measured at all on this branch.
4. An old save, smoke. Then READY.

## Tools (fix-machine-looks3/)
- hot.cjs <site> <port> <level> keeps the game open; post at.js once, then AT(key, views, {out, tools, hour}): seconds a machine instead of a minute. `NODE_PATH=$(npm root -g)`. Kill it before starting it again (its port), and rebuild into a copy of _site.
- The user's note: short commands; long runs in the background.
