Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #50 (2026-12-24), branch fix/solid-vehicles20 (from fix/solid-vehicles19 6593b98). NOT live, for update 4
Only part of the order is done: point 1 but for the crusher and the screening plant. Points 2 to 5 are NOT started.
## Done (BUG-541)
1. js/kelo-cab.js KELO_CAB_IN: steps he takes inside, between the top step and the seat (hip, foot, turn per step, metres, model frame), in and the same way out. A vehicle without a line there climbs as before.
2. Row-crop tractor (tractor.py): cab 0.50 m further forward, hood that much shorter, doorway 0.50 m wide at the floor, driver's door on a back hinge in front of the mudguard, upper step further in. The drawn stand-in's cab and seat moved with it. It LOOKS different.
3. Compact tractor: new model compact.py -> compact.glb (open platform, step each side, roll bar, loader, seat, wheel, pedals, levers). All sizes are est., no sheet was read.
4. Paver: its steps and handle now in front of the left seat and outside the deck, rail opening moved there. 5. Excavator: in by the door from the track's edge, door swings right back (doorOpen 2.7), pedal console 7 cm further forward. 6. Bulldozer: second step mark by the doorway, mirrors on shorter arms.
## Measured (climbs.cjs, High, seed 7, one play each, Classic): deepest, longest single part, in / out
| | live (Driving #49's table) | now |
|---|---|---|
| row-crop tractor | 12.5 cm 1.43 s / 12.5 cm 1.23 s, trunk | 5.0 cm 0.07 s / 5.0 cm 0.03 s, shin |
| compact tractor | did not get on / 12.5 cm 2.77 s, trunk | 0 / 0 |
| paver | 12.5 cm 1.70 s / 12.5 cm 1.37 s, trunk | 6.9 cm 0.07 s thigh at the upper step / 5.0 cm 0.07 s |
| excavator | 10.8 cm 0.23 s / 12.5 cm 0.50 s, trunk | 0 / 0 |
| bulldozer | 10.4 cm 0.37 s trunk / 6.9 cm 0.37 s | 0 / 0 |
All 24 vehicles were played once after the change; the other 19 are as in fix-solid-vehicles19.md, but for the grader: out 6.9 cm 0.83 s, then 5.2 cm 0.40 s in a second play (0.37 s before; live 12.5 cm 1.20 s). So plays differ; the cause was not looked for.
The paver's goal (no thigh in anything) is just missed. Three steps in place of two made it worse (0.77 s), taken back.
## Seen on the way
- As he walks up, the excavator's door, which opens by itself, brushed his trunk in 2 plays (6.3 and 7.8 cm, 0.07 s). The door by his hand (point 2) should end that.
- With seed 7 the SECOND vehicle of a list can fail to be boarded: his walk ends at (14.3,16.7), by the lake. The excavator did in 4 plays as second; the start build did it to the compact. With seed 11 the excavator got on 3 of 3. I take it for an errand of his own that cuts into the probe; NOT proven.
## Open, in order
1. Crusher and screening plant: neither model has any mark (no stand, step or grab), so he stands in them: crusher out 12.5 cm 0.23 s trunk, screening plant 10.5 cm 0.20 s / 11.2 cm 0.17 s trunk. Their platforms: crusher.py line 117 (1.40 m high, its ladder folded against the rail), screenplant.py line 80 (1.62 m). They need a way up, mark_stand, mark_step_*, mark_grab_*.
2. Doors by his hand, all of it: they still open by themselves as he comes up (js/boarding.js boardFrame).
3. Helicopter out 0.07 s, snowmobile in 0.10 s, low-loader 0.10 / 0.17 s, wrecker 0.27 / 0.23 s: unchanged.
4. LA's rides, 5. three skins on each climb and the wrecker picture: not started. The excavator's house turned to a side while he gets out: KELO_CAB_IN is in the model's frame, not the house's; not tried.
## Tests
test:affected --base 6593b98: 45 of 45 files. New: tests/climb-inside.test.js. Changed with the new measures, limits kept: tests/vehicle-glb.test.js (seat, wheel, door, cab reach of the row-crop), tests/skin-cab.js (its H-point), tests/kelo-cab.test.js ("on the steps" now ends at the last step's own time where he takes steps inside). Smoke: 168 real models, 0 page errors.
NOT run: full npm test, build:web, an old save, frame time, any drive, tow or field job with the moved cabs, live measured again here.
## Pictures (folder)
sheet.jpg: row-crop, compact, paver, excavator, bulldozer; three moments in, seated, three out. Jeremiah has not seen them.
## Tools (folder; paths are this session's, set S)
bld.sh models (Blender side by side, then the site into b/w), one.sh, four.sh (the five), q.sh all.q (all 24, about 4 min), tab.py, cs.py, sheet.py. Setup: scripts/solid-*.{cjs,js}, perf-lib.cjs, live-clock.cjs, fix-solid-vehicles8/pc-*.cjs and fix-solid-vehicles16/extra.cjs in t/; solid-high.cjs = solid-check.cjs + trial-eightysixth/last-round/solid-high.diff; numpy for python 3.12 in np/pkg.
Seen in it: on the compact, stepping down from the platform, his forward arm is straight out over the hood by the exhaust, not on the handhold (6th picture).
