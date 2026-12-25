Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #51 (2026-12-24), branch fix/solid-vehicles21 (from fix/solid-vehicles20 b3d0c418). NOT live, for update 4
Points 1 and 2 of the order are done but for what stands under "Open first". Points 3 to 7 are NOT started.
## OPEN FIRST: touches the climb table does not show
climbs.cjs leaves out every touch whose kind is "boarding" (his seat and the controls), so Driving #50's "0 / 0" does not count them. Seen in the drives (sum over all climbs of the play):
| | base 6593b98 | now |
|---|---|---|
| paver, three drives | shin 5.0 cm 0.09 s | TRUNK 12.5 cm 2.40 s in the steering column: WORSE, new with KELO_CAB_IN.paver |
| excavator, dig | trunk 12.5 cm 0.20 s, travel lever; trunk 3.9 cm 0.16 s, dump truck's or excavator's ctl_steering (not looked up whose) | thigh 6.9 cm 0.60 + 0.30 s, travel levers |
| excavator, hauled | trunk 12.5 cm 0.80 s, travel lever | thigh 6.9 cm 1.76 + 1.26 s, trunk 8.1 cm 0.70 s: longer |
| bulldozer | thigh 6.9 cm 0.26 s | none |
| row-crop, compact at field work | trunk 12.5 cm 0.17 s (row-crop) / none | none / none |
Cure: the points in KELO_CAB_IN (js/kelo-cab.js). Take the "boarding" filter out of climbs.cjs (rep) and measure all 24 again.
## Done
1. Crusher and screening plant (BUG-541): a ladder on the left up to the service platform, handrails, a control stand with two levers at its end; he climbs it, both hands on the rails, and works standing there (look.py access(), console(); KELO_CAB_IN, KELO_GRAB_BARS; no basket rim for them). Sizes of ladder and stand are est., after ISO 2867 from memory, no sheet read. The crusher's left platform is 8 cm wider, the ladder stands 0.24 m out past it. They LOOK different: Jeremiah has not seen them.
   Climb, in / out: crusher 5.1 cm 0.10 s thigh / 0; screening plant 6.9 cm 0.07 s thigh / 3.6 cm 0.03 s. Driving #50 had 12.5 cm 0.23 s trunk (crusher out) and 10.5 / 11.2 cm 0.20 / 0.17 s trunk (screening plant). One play each, Classic, seed 7.
2. Compact tractor: the fuel trailer no longer reached it ("I can't get the hose to ... filler": false after 187 s, base true). Cause: with the narrower hood its filler lay so far in that he had no place to stand. Now a saddle tank each side with the filler on it (compact.py, js/fuelhose.js): true, and getting on and off still 0 / 0.
## The moved cabs at work (High, seed 7, one play each; base = 6593b98, both played here)
Hands: frames seated with a palm over 4 cm from its control.
| | base | now |
|---|---|---|
| row-crop, spray the field | true 429 s, hands 3 of 12320 | true 431 s, 5 of 12345 (5.0 cm at most) |
| compact, till | true 727 s, 83 of 21160 (11.4 cm) | true 733 s, 0 |
| excavator, dirt dug and hauled | 195 s, 4 loads | 208 s, 4 loads (6.7 % longer), hands 0 |
| paver, two drives and home | true 12, 28, 24 s | true 14, 30, 26 s (the first 17 %, the others 7 and 8 % longer) |
| bulldozer, a drive and home | true 16, 37 s | true 17, 39 s |
| to (-150,-100): row-crop, compact | true 83, 82 s | true 84, 81 s (they drive there themselves) |
| excavator, bulldozer on the low-loader | true 469, 473 s | true 473, 478 s |
| paver on the low-loader | FALSE 142 s | FALSE 144 s: the same on both, 103 cm in something; for Driving trips |
| fuelled: row-crop, compact, paver, bulldozer, excavator | true 275, 261, 335, 281, 312 s | true 279, see above, 335, 281, 287 s |
Same on both builds: 33.9 cm 0.37 s bulldozer, 38.3 cm 0.83 s row-crop, each into an unnamed thing on those hauls. Not looked for.
NOT proven: PAVING and a DOZER PUSH. rwPass called by script ends "unreachable" in 0 s on both builds (driveVehicle gives false at once); the cause was not looked for. Try rwRunTask, as "road:new" in scripts/all-jobs-list.cjs, and .claude/handoffs/fix-farm-work9/clear.play.js for the push.
## Not started, in order
3. Doors by his hand: boardFrame (js/boarding.js) opens them by itself when he is within 2.2 u; doorHold shuts them. 4. The compact's forward arm. 5. Helicopter, snowmobile, low-loader and wrecker shins. 6. LA's rides; the recovery truck without wrecker.glb (BUG-543). 7. Skins on every climb, the whole table beside live, an old save, frame time, the sheet.
## Tests
test:affected --base b3d0c418: 27 of 27 files pass, on the final code. Smoke: 168 real models, 0 page errors.
CHANGED TEST: tests/vehicle-glb.test.js measures the crusher's width (2.7 to 2.9 m, kept) without its ladder, and the ladder by itself (at most 0.26 m out): 2.8 m is the published width in transport.
NOT run: full npm test, build:web, an old save, frame time, other skins, live. A Low or other-seed play: none.
## Tools (folder; paths are this session's, set S)
work51.cjs the jobs (f_ field, h_ haul, b_ fuel, d_ drives, dig, r_ road: broken), work.q the queue for q.sh, ws.py base beside now, room.py how much room there is beside a model, one.sh one climb. The rest and the setup: fix-solid-vehicles20.md. crusher.jpg: up, at the stand, working, down (before the slimmer treads).
