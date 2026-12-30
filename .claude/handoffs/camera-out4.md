# Camera #17 (2026-12-30), on fix/camera-out4 (from fix/camera-out3 135733e2). READ FIRST. READY 2: the branch head
Base before = 135733e2. NOT merged with trial. Full npm test NOT run.

## In and out: the counter and what the eye sees
play-check's rule (0.8 u from his feet and back within 4 s) counts what nobody sees: 5 % of a 14 to 17 u driving boom, and the lens catching up as he stops at a gate (boom fixed at 6.2 u). By that rule the home days are still above live. `pumps.cjs` also counts his SIZE in the picture (distance and field of view) changing by a share and back within 4 s. One run a day each; he does other things in each build.
| | home 23 | home 7 | LA A | LA B |
|---|---|---|---|---|
| 25 %: live / before / now | 60 / 52 / 28 | 54 / 50 / 34 | 10 / - / 7 | 12 / - / 14 |
| 40 %: live / before / now | 38 / 23 / 9 | 46 / 22 / 8 | 6 / - / 4 | 6 / - / 6 |
| u on foot, live / now | 4875 / 4091 | 4854 / 4750 | 2020 / 9226 | 4038 / 8277 |
| raw rule in my trace (10 a second), live / before / now | 93 / 92 / 104 | 67 / 111 / 132 | 20 / - / 56 | 48 / - / 52 |
| half the picture filled, before / now (s) | 12.6 / 4.4 | 34.9 / 7.6 | 0 | 0 |
Home and LA B: the build one line before the last camera line (LA's rooms count as rooms); LA A: the last build.

## Causes and cures (js/followcam.js unless said)
| cause | cure |
|---|---|
| NetNode's shop-window glass went right across its doorway: he walked through the pane, the lens stood before it 3 s, then a cut | js/scene.js: the pane ends at the door |
| round a corner or up to a door: to his very back, 1.4 u, and out again | fcamStepSeen, fcamOnHisSteps: his own steps 4.2 u back, else 2.8 |
| let out into every gap between houses | fcamLately: only as far as there was room for 1.6 s |
| sheds and halls he only walks through were rooms (3.7 u) | fcamPassing: open sky ahead and no wall, or a roof over 6 u up; FCAM_GATE_S for a gate's beam |
| he stood before the Workshop's door, the lens in there behind him (printer bench, up to 35 s) | the Workshop's ground floor is in FCAM_HOUSES; the view asks for its place behind him before it turns there (shutBack) |
| coming out of a house: in to 2.2 u while he stood outside, out again | fcamLeaveStep waits in the doorway (FCAM_LEAVE_WAIT) |
| at the wheel round a shed: in to half its length | no nearer than 0.7, then 0.55 |
| Kuber: straight across behind the car as it set off; the car's roof counted as a room; a palm of the middle strip filled the picture | js/latrip.js round it; fcamCarRoof; js/lacity.js trunks thin out within 4.5 u of the lens |
| lift: handed over right at its door | js/latrip.js LA_CAB_CAM.gone 4.3 |
Tried and taken back: his steps inside the Workshop too (in and out at every bench, worse).

## Left
- Carrying the 3D printer between the Workshop's benches: 6 or 7 small ones each time; NetNode's entry; the penthouse's entry (5.5 to 2.4 u); off the bulldozer; the e-scooter setting off beside the Workshop (6.4, 16, 6.6 u).
- He walks up to the lens in the Workshop: once his face filled the picture (part shop1mix, second 73).
- Head hidden 0.7 to 1.0 s: the grain truck's tail gate, dump truck, grader. By the lake: hands behind his back 1 to 2.5 s at a time, seen in between; left as it is, he looks at the lake.
- The combine, getting out, 1.5 s: the lens swings from the back to the front left (2 s) while he is still leaving the seat. No cheap cure found.
- The 25 vehicles, in / out: before 5.2 / 7.5, now 5.6 / 7.5 on the same machine (#16's 1.5 / 8.6 not repeated, not with the old build either). The tractor in 0.2 -> 0.7: not looked into.
- Camera's share, farm yard High walking, live / before / now 0.336 / 0.381 / 0.387 ms.

## Workshop North (Hands #7's find): not seen again
MJF and SLS jobs played with north-end.js (the hours the machine runs alone are skipped): loading, unloading, 30 min with his arms in the station's cabinet and the first half of the blasting. The lens was in the building with him all the time, 0 through anything. The last 8 min of blasting and what follows: not played.

## Checks
430 of 430 affected files (base 135733e2) on 26af35afa; after it js/lacity.js only: 45 of 45. Both builds, smoke 174 models 0 page errors, live's six saves 0 page errors on 26af35afa, the save made in LA again on the last. New: tests/follow-pumping.test.js.

## Tools (.claude/handoffs/camera-out4/, S=<folder with the built sites, farm.json from fix-farm-work5/built.json.gz, dayA.x.js, dayB.x.js>)
trace.sh <site> <prefix> [23 7 A B]: the days with a line on the lens ten times a second; pumps.cjs <dir> [share] [a|b]: counts and lists them; scene.sh with doors.js, sheds.js; la.sh <site> <out> "['downtown:skyLounge']" <game>; why.js: what stops the lens in a doorway; pair.sh: live and new side by side; kview.js; north-end.js. The farm save starts with a visit to NetNode of about 150 s: scenes wait for it.
Sheet for Jeremiah: camera-sheet.jpg.
