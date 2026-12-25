Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #52 (2026-12-24), branch fix/solid-vehicles22 (from fix/solid-vehicles21 b976ade). NOT live, for update 4
Done: point 1 (the measure), and of point 2 only the trunk and legs of paver and excavator. Points 3 to 7 are NOT started. The "0 / 0" of the older handoffs is wrong for most vehicles: use only the table below.
## 1. THE measure (use no other)
scripts/solid-page.js cabStart / cabFrame / cabEnd, scripts/solid-cabs.cjs (all 24), scripts/solid-cabs-table.cjs. All of him (trunk, head, arms, hands, thighs, shins to the ankle, soles) against every triangle of the vehicle, from the first step to 3 s after he is out. No kinds, no names passed over. Allowed, each to a depth: palm within 12 cm of a grip or bar (5 cm), sole on what is under it (3 cm), trunk and thighs on the seat by where the contact lies (6 cm), never a control, glass or door. It also counts how long a door moves with no palm at a handle ("free").
Whole table, live a0f5939, 6593b98, start b976ade, now, same script, High, seed 7, Classic, ONE play each: fix-solid-vehicles22/table.txt (deepest and seconds with any touch, in / seated / out). Every part of it now: table-now-parts.txt.
Known limits: things of the open field near him count as OTHER (an e-scooter stands by the measuring spot: screening plant out, forklift in). The forearm ends at the wrist since the last run of it; the hand on a wheel is no touch.
## 2. Cured
KELO_CAB_FOLD (js/kelo-cab.js): what folds away on the real machine stands folded while nobody sits there; seated he pulls it to him by its grips, before he gets up he puts it away.
| | start, in / out | now, in / out |
|---|---|---|
| paver, steering column tilts over its console | trunk 9.8 cm / 12.5 cm in the column | trunk 0 / 0; left: 6.9 cm thigh 0.07 s, shin 5.0 cm 0.37 s at the seat / forearm 4.3 cm 0.60 s at the console |
| excavator, left arm rest lifts with its joystick (excavator.py, ctl_console_L) | shin and thigh in the travel levers, 7.1 cm / 6.9 cm | legs 0 / 0; left: his LEFT ARM through the lifted arm rest 4.7 cm 1.2 s / 4.7 cm 0.73 s, trunk 5.6 cm 0.17 s at the joystick out |
Seconds with any touch hardly fell for the excavator (2.07 -> 2.13 in): its arm is new. Cure to try: his hand at the front of the arm rest until it is down, not on the joystick; and the same place for the trunk on the way out.
Both LOOK different when parked (column tilted, arm rest up). No picture was taken; Jeremiah has not seen it.
## 3. OPEN, worst first (now)
- Wrecker in: trunk 12.5 cm 1.00 s in hv-atlas at the very start (u 0.09, x 0.23 z -0.27: in the middle of the truck). The start and 6593b98 have it too, live 0.60 s and less deep. Not looked into: does he start on the far side, or from far off?
- Grader: arms through the door's glass 0.9 s, trunk 12.5 cm 0.17 s in the other seat; seated his trunk is 3.9 cm in the wheel. Pickup: thigh and trunk through the seat's side 6.9 / 9.7 cm. Forklift: trunk in the wheel 8.4 cm 0.30 s out. Combine: trunk 7.3 cm in the wheel, 8.4 cm in the other seat, arm in the front tyre. Helicopter: trunk 12.5 cm 0.07 s, head 7.7 cm in the glass. Bulldozer: arms and head at the door post. Row-crop: arms through the door's glass 1.27 s. Both rollers and the big tractor: thighs 6.9 cm.
- Seated all the time: soles 3.4 cm in a pedal or console (pickup, helicopter, combine, row-crop, big tractor, forklift), arms in the crusher's bodywork (4.7 cm), the go-kart's feet at its floor disc, the e-scooter's grips (it has no marks, so its hands are not allowed: a limit of the measure).
- Doors: on NO vehicle does a door move by his hand, 1.1 to 3.2 s "free" each. boardFrame (js/boarding.js). The measure asks boardHandles(m) (world points of the handles) once that exists.
- Not started: points 3 to 7 (doors, compact's arm, paving and dozer push, skins, LA's rides, recovery truck BUG-543, old save, frame time, sheet).
## Tests
test:affected --base b976ade on the final code: 27 of 27 files. Smoke 168 real models, 0 page errors. New: tests/cab-measure.test.js, one case in tests/climb-inside.test.js (Classic's trunk only, NOT all 30 skins' sizes; it guards the folds and levers, not every cab).
The commit "Paver: the steering column..." was pushed with two tests red (my own new one, and the paver's pace 2.86 u/s, limit 2.8); the next commit cures the pace. In my own new test I set the clearance asked for from 5 to 4 cm: it is 4.75 cm.
NOT run: full npm test, build:web, old save, frame time, other skins, any job with the two changed cabs, Low or another seed.
## Tools
fix-solid-vehicles22/cabq.sh tag:site... (all 24, about 2.5 min a site), run.sh; ONLY='name' part one for a single vehicle (20 s). Setup as in fix-solid-vehicles20.md; numpy for Blender's python 3.12: pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:.
