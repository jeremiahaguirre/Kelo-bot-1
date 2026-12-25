Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #53 (2026-12-24), branch fix/solid-vehicles23 (fix/solid-vehicles22 + trial/eightysixth a0f59395). NOT live, no PR
Done: A (the wrecker), of B2 a part, of B3 a part. NOT started: B1 (doors by his hand). B4: see section 4.
## 1. The measure was wrong for some rows: use only the tables here
scripts/solid-cabs.cjs: as soon as the script gave him a vehicle he set off to practise driving it (practiseSkill); the script cut that off and measured him half way out of THAT climb. The wrecker's "trunk 12.5 cm in the middle of the truck" was this, not the wrecker. Now nothing of his own begins, and a row that was disturbed says DISTURBED. #52's table.txt was made before this: do not use it.
fix-solid-vehicles23/table-start.txt: all 24 before my changes to the cabs (but with the wrecker's), one play, seed 7, High, Classic. table-changed-six.txt: the six changed.
## 2. The wrecker, ef58a3c8: ONE commit directly on trial/eightysixth, for update 3
Deepest, seconds with any touch, three seeds: in live 12.5 cm 0.63 s, update 3 before 6.9 cm 1.30 s, now 6.9 cm 0.53 s; out 12.5 cm 0.77 s, 6.9 cm 1.50 s, now 6.9 cm 0.63 s. A whole recovery, one play each: 2.7 s, 4.3 s, now 0.7 s in things. Cause: two steps straight over each other, feet in their middle, shins through the upper one. Now on the balls of his feet. Left: thighs at the seat's edge about 0.25 s. Still built in code (BUG-543 open).
## 3. The same for six cabs (js/kelo-cab.js KELO_STEP_BALL), and the grader's door opens right back (2.4 rad)
| in / out | before | now (seeds 7 and 8 the same) |
|---|---|---|
| grader | 2.13 s / 1.63 s | 0.57 s / 0.63 s, arms no longer in the door's glass; left: trunk 12.5 cm in the seat beside his |
| grain truck | 0.70 / 0.83 | 0.43 / 0.27 |
| tandem roller | 0.93 / 0.83 | 0.53 / 0.43 |
| soil roller | 0.97 / 0.37 | 0.30 / 0.03 |
| low-loader | 0.50 / 0.30 | 0.23 / 0.03 |
| paver | 0.93 / 1.10 | 0.67 / 1.03 |
Dump truck and mixer are not in it: that far out his hand no longer reaches their bar (tests/kelo-cab.test.js, BUG-142); the soil roller stands 2 cm outside the edge, not 5, for the same reason.
## 4. OPEN, in this order
1. DOORS BY HIS HAND, not started. What I found: boardFrame (js/boarding.js) turns the door by itself; the measure asks boardHandles(m) (world points of the handles), which does not exist yet. The pickup is the one to begin with: its handle is 0.92 m up, in his reach from the ground, hinge at the front (x 0.99, z -0.80). He must stand behind the door's free edge, outside its swing, and go round with it. The high cabs' handles (the wrecker's is 2.12 m up) are out of his reach from the ground (by the lengths of his arm and shoulder about 1.4 m, reckoned, not measured): from the steps, with his trunk clear of the swing. Seated, the pull of a wide open door is out of his reach too: he has to take the door with him as he sits down.
2. Excavator's arm through the lifted arm rest: not touched. Still 1.97 s in, 1.23 s out.
3. Combine, grader's trunk, forklift, tandem, pickup out: I tried places inside the cab (KELO_CAB_IN, tried-waypoints.js): NOT better, he then goes through the wheel (up to 12.5 cm). There is too little room between the seats beside his and the wheel. To try: a wheel that tilts away (KELO_CAB_FOLD, as the paver's) or the models.
4. Helicopter 12.5 cm in; pickup out 9.5 cm, 1.30 s; bulldozer, big tractor, row-crop (arms 2.13 s in): not touched.
5. B3: tests/step-ball.test.js guards the steps of the six, tests/wrecker-steps.test.js the wrecker. A guard of every cab with all 30 skins is NOT made. The 4 cm clearance of #52: not looked into.
6. B4, compact: it now measures 0 touches in, seated and out; whether his forward arm lies on the handhold I did not look at.
7. From #52 still: paving and dozer push, the moved cabs at work, Dragon and Lightning Bot, LA's rides, the sheet for Jeremiah, frame time, old save, build:web.
## Tests
node scripts/affected-tests.mjs cd28efb8, on the final code: 409 files passed. Pictures looked at: the wrecker on its step (before and now alike), the grader on its steps with the door back over the tyre, no clash seen in four views.
NOT run: full npm test, build:web, old save, frame time, other skins, Low, a job with the six changed cabs.
## Tools (folder; paths are this session's, set S)
all.sh tag site (all 24, about 4 min), six2.sh, six.sh tag pre.js "name|name;name" (tries marks live without a build: PRE is put into the play, the page allows no eval), det.cjs (touches of one vehicle), edges.py (how far each tread reaches past its mark), pix2.cjs (pictures).
