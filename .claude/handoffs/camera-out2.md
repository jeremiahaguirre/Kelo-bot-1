# Camera #15 (2026-12-30), on fix/camera-out2 (from fix/camera-out 2c253817f). READ FIRST. For Camera #16
READY 1: items 1, 2, 3 and the meals of item 4. NOT begun: apples, forklift in the lift, rowing (4), the night (5), both days beside LIVE in one table and the sheet for Jeremiah (6).
trial/update4c is NOT merged in: when I stopped, join #13 had pushed joins up to e2ec3dae3 but no new TESTED SHA. It holds 0aa15683a and 875ef4650. Merge it first when it is tested.

## Seconds of 2700 (home, Low, farm save) and 3000 (LA, High), head hidden / half the picture filled / lens under 1.6 u from his head / cuts and leaps counted
| | before (2c253817f) | now |
|---|---|---|
| home, seed 23 | 9.8 / 5.8 / 3.5 / 6 (one of 17 u) | 11.1 / 13.1 / 0.5 / 15 |
| home, seed 7 | 14.1 / 12.7 / 22.2 / 3 | 14.2 / 8.8 / 0 / 14 |
| LA day A (seed 7) | 216.3 (Kuber 212.7) | 5.3 |
| LA day B (seed 23, penthouse) | 264.9 (Kuber 261.4) | 10.8 |
The day is not the same in two builds: he does other things, so compare by cause, not by the second. "Leaps" of 0.76 to 0.85 u a frame are the ride's even swing (1.4 rad a second) on a 14 u boom as he drives off, no jump; the tester's limit is 0.75. LIVE was not played.
What he sits on or works at see-through in his penthouse: 22.3 s -> 0.

## Cause and cure
| | cause | cure |
|---|---|---|
| 1 lens behind his head after a door | the wait against pumping (V.hold, up to 5.6 s) held the lens at 1.2 to 1.6 u though there was room for 4 to 6; only indoors was it cut short. The held length then counted as "tight": another side was asked for and dropped again, and the turn went on the long way, a full circle | js/followcam.js fcamLensStep, fcamFrame (near: also out of doors while he walks or the view turns), fcamOpenSide (room, not only reach), fcamWayRound (another goal: the way chosen anew). Test: 6.0 s -> under 1.2 |
| 2 the cut of 17 u | the excavator let down in the north hall, the lens outside at 8.8 u above its door: straight, round and over are shut | fcamCabHunt: a way from point to point, by his own trail through the door, a few looks a frame while the lens waits. No way: it stays, no cut (none left in the code). Seen in tests; in play the hall came once in 90 minutes, not since |
| 3 goods hanging, walls away | LA joins a room by material (js/latrain.js laMergeStatic): "the table" was all the wood of the room | js/fadelots.js (new): the joining notes each part, parts that touch are one LOT and fade as groups of the mesh; walls, floors, ceilings never. 10,024 lots in the city, 47 ms in all, one group at a time as he comes near. A loaded model fades whole (fcamThingOf). At home what stands on a thing goes with it (fcamFadeOnIt) |
| a post before the lens | the street's joined meshes are over 60 u wide and not in the camera's list | the same lots |
| a passer-by's back | people are bent meshes, no ray asks for them | fcamFolkLook; play-check counts them too now |
| the Kuber | from straight behind the roof's edge hides his head at any height | js/latrip.js LA_KUBER_VIEW: from the left behind, through the rear window; there softly from the kerb |
| meals | from behind only his back | fcamMealSide: his front quarter while he eats, drinks or picks |
Sunk in Tower B's lift: not seen again. 1,500 frames up and down: he is 0.6 to 14.6 cm over the floor. The make-up counter is there: white on a white wall (LA-LOOKS). The pink picture under the parasol: gone at the ice cream; not looked for at every parasol. The film camera and the desk with its screens: looked at, whole.

## Left, seen
- Roller coaster: his own train's cars hide him, 1.7 to 3.6 s a ride. The printer bench (53.8, 2.3): half the picture filled about 2 s, before too. Getting into the excavator 1.0 s, bulldozer home 0.9 s, grain truck's tail gate 0.9 s. Leaving Pacific Motors: one spell over 0.7 s.
- LA: "behind his back" rose (39 -> 74 s, 19 -> 89 s): hands hidden by his own body at work; not looked into.
- The gap between NetNode and its neighbour (4.6, 1.6): walls fill both edges, he is in plain view; no better place in there.

## Frame times (perf-same, before against now, farm save, 300 frames, 2 browsers each)
High: town -2.7 % (+/- 0.5), cab -1.0 (0.5), farm -7.5 (12.6), LA -2.9 (11.0). Low: -0.7 (2.3), -2.6 (1.7), +4.8 (11.0), -14.0 (11.9). Farm and LA scatter too much to say more. The camera's own share in LA rose: High 0.50 -> 0.76 ms, Low 0.48 -> 0.95 ms, worst frame of it 13.7 -> 33.6 ms (the lots being made?); not looked into.

## Checks on this build
affected tests 115 of 115 files (base trial/update4c), bundle-load, guard-names, follow-cab among them; every js and script file parses, no name twice; both builds; smoke 174 models, 0 page errors; live's saves (whole farm; saved in LA) 0 page errors, the farm: nothing differs. All 25 vehicles really driven, on the build before the LA work: 4.8 s in, 7.4 s out (2.7 and 7.0 in #14's table; the same four vehicles played alone on both builds: 1.9 before, 2.0 now). Full npm test NOT run.

## Tools (.claude/handoffs/camera-out2/, S=<a folder of your own>)
- play-check: `--watch "<js>" --watch-at 70-82 --watch-every 1`: a line whenever the expression is not null; it may set window.__caught for a picture. --every must not be longer than --game.
- w.js the lens's state; ring.js the 14 frames before a leap; catch.js a picture of every thing that fades in a room; way.js why there was no way; foot.js the floor under him.
- pc.sh home; day.sh a day in LA (dayA.x.js = la-check/lib.js + la-days/day.js of fix/la-days; dayB.x.js the same with `const RICH = 1;` before it); sc.sh places in LA one after another by their key: `sc.sh site out "['downtown:penthouse','coast:wheel']" 400`.
