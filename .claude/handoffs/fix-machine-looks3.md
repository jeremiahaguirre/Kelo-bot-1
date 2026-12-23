# fix/machine-looks3 (Machine looks #7, 2026-12-23)
Read with fix-machine-looks2.md and fix-machine-looks.md. Base: trial/eightythird d99b9e6 is merged (through fix/north-lamp).

## Done
- BUG-336: ff64c96 on fix/north-lamp, alone on the trial, sent to the coordinator. The lamp follows him (wnLampWith, wnLampFrame, js/workshopnorth.js). lamp-walk.cjs measures it. Not walked live on floor 4; no old run at night or on Low; frame time not measured.
- A, routers: sheet-4-front.jpg, sheet-4-back.jpg (studio light, look-views.cjs) and sheet-4-hall.jpg sent twice; the second time after the coordinator's four points. No answer yet.
  - Whole jobs (build before the last colours): SmartShop on Low done; AltMill on High to the baffle set down, then the run's time limit; 0 page errors. Palms not measured live.
  - gantry_dress (routerlib.py): plates, bolts, cover edges, tray lips on IS 510 and SmartShop; est., no maker's picture can be reached from here.
  - js/routerhose.js: the ribbed hose is drawn straight in routerkit.glb and bent in routerHead only when the head moves; the port over the table; floor 4's pipes (routerDucts); the cordless vacuum. tests/router-hose.test.js.
  - tools/blender/workshop/machines: routerkit.py, dust.py (new collector, ML_KEYS 'dust'), routerlib.py tool_shelf (clamps, sanding block, the vacuum's hooks).
  - js/machinelooks.js mlApply removed whatever was put on a machine while its file was loading (vacuum, sanding block, a restored sheet): only the shapes that were drawn then go now.
  - Material aluAnod: satin, no white star under the lamp on beds and rails (seen by eye at 14 h, High).
  - Ragged sun edge on white things in the north hall at 14 h: old, the trial has it on a white plate at the same spot; bias and normal bias change nothing. The soft filter's grain, by reading. Not cured; the coordinator was asked for a BUG number.

## Next
1. B: the list of all machines (light, floating parts): lift2's post, hangars, yard plants, factory line, the LA lift's lamp; dust collector and floor 4's pipes with scripts/light-check.cjs (never run on them; in one picture the lamp shone white on the beam over the collector, that is the bulb's place, cause not proven).
2. C: the machines still in the old look (flaws list in fix-machine-looks.md, 5, 11 to 14).
3. D: frame time against the trial, floors of both buildings, High and Low, limit +1 %. Not measured at all on this branch.
4. An old save, smoke. Then READY.

## Tools (fix-machine-looks3/)
- hot.cjs <site> <port> <level> keeps the game open; post at.js once, then AT(key, views, {out, tools, hour}): seconds a machine instead of a minute. `NODE_PATH=$(npm root -g)`. Kill it before starting it again (its port), and rebuild into a copy of _site.
- The user's note: short commands; long runs in the background.
