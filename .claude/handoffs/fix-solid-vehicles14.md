Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# Driving #44 (2026-12-24), branch fix/solid-vehicles14 (from fix/solid-vehicles13 7abd39c6; main not merged in). Code head 2d3bab3
Played on High, day 200, seed 7, beside live 8c6d6d21.
## Done
1. Frame peaks (0708bd2). A long truck's plan is set up a slice a frame (js/rigplan.js rigGroundSteps, rigBeginSteps; the corner's ground is made while it is still ahead, js/manoeuvre.js manCorner). Same plans as 7abd39c6, 16 of 16 starts, also however it is sliced (tests/plan-in-slices.test.js). The walking grid (js/scene.js pathCellRange) 14.8 -> 1.6 ms for every way he looks for; the same grid in 540 of 540 cases in the game.
   Dump truck, frame times alone on the machine, longest single frame, LA: here 42 and 43 ms (last code; 59 and 52 at 0708bd2), live 102 and 90. No LA: 41 (last code, one run; 77 and 70 at 0708bd2), live 81 and 93. p95 on the last code: LA 8.2 to 9.7, no LA 7.2 to 8.4; live 6.6 to 15.8 and 6.3 to 16.3.
2. BUG-230's test: the chance was in the game. At night, at the top of the MIG and stick flicker, the lit plate burnt out white (up to 43 % of the picture's height from close by). Its light is capped (js/weldlook.js WELD_ARC.most); the test looks at the highest, middle and lowest dice. Old code fails it every time; new code 100 of 100. The new look was not looked at in a picture.
3. The dump truck's seconds: live is not faster to the north yard (81/82 s here at first, live 86/85). Cured: long legs of a turn at a loop's pace (MAN_LEG_LONG; not into a bay), and near enough at a quarter of its length (js/vehicles.js driveNearUnposed: it planned and shuffled 12 s for the last 2.5 u). Now, last code: north yard 48 to 50 s (live 59 to 86), from there to the field with LA 26 and 27 s (live 47 to 56). Without LA the quarry leg is longer (68 and 85 s, live 41): it stands facing the way it came and turns round when it sets off; both legs together 117 to 134 s, live 126 and 127.
   Found on that straight way out: the rail bridge's abutments were in neither the plans nor the last check, live too (27 cm in for 0.6 s). Cured: js/vehiclesolid.js vsFaces, vsFaceCells.
4. The tow with LA (2d3bab3): it goes round the corner as before (out over the track: a train runs only with him in it), then on along the hall's east side (js/maintenance.js maintTowClear). A real train run past them: 0.34 u to the tow truck, 0.63 u to the pickup. The pickup gets into the hall and out again from there, the wrecker and the pickup get home, nothing touched.
5. Bikes: no change. The mountain bike must turn into a passage 1.5 u wide beside the Post Office; neither its circle nor a swing on the spot fits (tried, taken out). Past it the nearest it can get to (-10,6) is 11 u off (the bank). He gets off and walks on (BUG-457). The e-bike at (83,28): its place is moved to the top of the bank, too steep for it (stop-slope), 8 u short; it tries three times. Not cured.
## Trips on High with LA, before the tow change: nothing touched
Dump truck 8 of 8, mixer 5 of 6 (home: broken down, low oil, as in #43), grain truck 6 of 6 (quarry 175 s, 155 at 7abd39c6: other turn spots); live's grain truck stops on the first.
## Open
1. A truck that leans on sloping ground: its top grazed the hall's side wall corner at (74,-140), 3 to 13 cm, up to 0.4 s. Plans and last check know no lean (live the same code). Not seen in the last 6 runs, as it takes another way now; not cured.
2. The tow's 0.34 u beside a train is thin (21 cm).
3. BUG-507's e-bike as above.
## Tests
npm run test:affected --base 7abd39c6: 340 files, all pass (on 2d3bab3). New: tests/plan-in-slices.test.js, tests/trip-seconds.test.js.
NOT run: full npm test, build:web, npm run smoke, an old save, the 20-part table again, the dig hauls of #43, any tow without LA.
## Tools (folder fix-solid-vehicles14; also need extra.cjs and solid-high.diff of 11, ft/wt/wt4.cjs of 13, pc-jobs.cjs and pc-list.cjs of 8 copied into scripts/; paths are this session's)
pf.cjs + lf.py which function took a long frame (COST=1), dn.cjs + ln.py what the driving decided, ftsum.py frame times, twl.cjs the tow and how far east it stands, trn.cjs a train past it, eq.cjs old grid against new, bk.cjs bikes.
