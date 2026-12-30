# THE WHOLE LA DAY, ours beside live's (LA days #3, 2026-12-30): list only, nothing cured

Both played with scripts/play-check.cjs, scene dayown, 7:00, seed 7, $2400 and the penthouse, balanced, 31000 s of the game's clock, a picture every 20 s. Ours = the code of 931f2b35a, live = origin/main 1a6cc938. Both: 0 page errors, nobody let through a wall. All of our LA pictures looked at (small, 12 enlarged), live's from 0 to 1260 s and from 3840 to 5100 s (the rest of its day in LA was not looked at); the pictures after he came home were not looked at in either. One day each, one seed: the two days part at the first choice, so this is what was seen, not a rate.

| | ours | live |
|---|---|---|
| in LA | 7:09 to 20:30 | 7:09 to 9:41, then home |
| office shift | 212 s | 2726 s (over half of its LA time) |
| money | 2400 to 1257.50 (4 film jobs + 1 office shift earned 1518, a 1450 e-bike) | 2400 to 2480 |
| stands over 40 s in LA | 53, all but 4 at something his card names (sitting, eating, looking, playing, asleep) | 8 |
| getting out at Oceanfront Park | not met (he got out at the park's side once, 21460 s, fine) | stuck 92 s, twice, "something solid in the way", then an empty card |
| lemonade | walks to a place and drinks 73 s with the cup | cup gone after 3 s, "Cold." "Refreshing." empty-handed for 80 s |
| surfing | wax, leash, white water, back | one wave of 5 s, "Picking up the board" for 157 s |

## What looks wrong in ours (seconds of the run, so it can be found again)
1. LIFT of Tower B near the top (y 54.8, going up: 12840 s and 13520 s): only his head is seen, a bright shiny floor covers his body. At 56.4 and 57.5 m he is whole. Cause not looked up.
2. FOOTBRIDGE AND ITS STREET by night (24380 to 24440 s, 20:32 to 20:34): almost black, he is hardly seen on the stairs. The hall after it is bright. For fix/la-station.
3. CROWDS he walks through the middle of: bike path (20020 s, 18:07) and by the carousel (24180 s, 20:26), 8 to 10 people standing close round him, in a tight knot. Not measured whether he touches them.
4. PIER LEMONADE: the lamp post stands right before the lens every time he drinks there (1400, 13140, 20080 s); at 13140 s it hides nearly all of him.
5. BOARDWALK ICE CREAM at 9:07 (3820 to 3880 s): the seat under the umbrella is dark blue, while the street beside it is in full sun.
6. PENTHOUSE COFFEE at 19600 s: the cup hangs in front of his hands, not in one, and the lens looks through a wall. The other coffees in the pictures look right.
7. HE GOES HOME TOO OFTEN: 16 times up to the penthouse in one day, each time a coffee and the couch (46 s, 14 times). For the day's owner (js/lalife.js, Daily life #5).
8. EMPTY SHOPS: no seller seen at Bright Byte, Casa Luz, Star Lane, Sunset Threads or Pacific Motors, he pays at an empty counter. The stalls and the cafe have one.
9. CITY'S EDGE at 18980 s (12110, 310): the pavement ends in bare brown ground to the horizon. For fix/la-surfaces3.
10. CASTING NOTICE stays in his hand through the wait and the audition (59 to 65 s, five times). May be meant.

## At home that evening (from the log, not looked at)
- What he bought and paid for in LA arrives as "JEREMIAH gave Kelo-1 ... Paid for in the shop, sent on." The line is js/latrip.js:1658 and is on main too.
- "Sand bucket and spade" is in his hand while his card says "Digging", twice, 151 and 152 s; "Brass pier lure souvenir" while riding to the Disposal Pit, 35 s.

NOT KNOWN: LA after 20:40 (he went home), other seeds, rain, High and Low over a whole day.

# fix/la-days3 (LA days #3), from fix/la-days2 b57c6b23 with trial/update4c ba08cdd27. No pull request, no AI lines
Sheet: la-days3/sheet-3.jpg. Scenes in la-days3 (run.sh finds the older ones too): round.js (every place looked round at given hours), office.js, sunspot.js and spot.js (what draws a spot of light: one thing off at a time), makeup.js (SHOOT: the cereal advert), motors.js, motorsin.js.
| point | cause and cure |
|---|---|
| 1 strings of lamps (cafe, stalls, beach shops, pier) | bulbs 9 cm across at 3.2, and LA's glow spread wide: 4 cm, 2.4, on a cable they had not; LA_GLOW closer for every lamp (js/lalook.js). Arcade's neon, Star Lane's bulbs, the wheel's rims down |
| 1 light without a lamp | the night photo that everything mirrors has street lamps of its own: green-yellow balls in the cafe's and arcade's glass. envNightTop (js/realism.js), in LA only. No fireflies in LA |
| 1 lift's floor | the lamp mirrored in bare polished steel: a carpet (js/ladowntown.js) |
| 1 office tower | not a lamp and not the sun: the sun in the sky's picture, mirrored in the marble under a closed ceiling. Every room's floor (air < 1) mirrors no more than its even light (js/floors.js), at home too |
| 2 shelf board in Costume & Make-up | a furnished room is one mesh a surface and was not there for the camera: told apart into its pieces while it loads (js/fadelots.js fcamLotsPieces); a long shelf board is a thing of its own (fcamLotBar) |
| 2 dark wall at "Sunny Crunch" | the stage's front wall as he went out by its door: he turned on the sill. In line with the door 3 u before it now; the jump of 7.8 u there is gone too (js/lastudio.js) |
| 3 bank's front | LA studio #7's laBounceLit (fix/la-studio2) is the cure: 48 -> 103 of 255 in a scratch build. NOT in this branch. To add when fix/la-studio2 is in, js/ladowntown.js laBuildBank after stone = ...: `stone.userData.laNoShare = true; laBounceLit(stone);` |
| 4 Pacific Motors | the sun lay on its floor under the closed roof: the shadow box now covers the showroom (sunAt, js/lamotors.js, laShadowRoom) |
| 4 bandana, notice | the bandana is right; the notice is printed on his side, right way up. After the chair it hung in one fist beside his other hand, and between his hands on it: stays between his palms now (js/animations.js inFist, js/kelo-handoff.js keep on the seat) |
GATES: affected tests from ba08cdd27 179 of 179 files; both builds; smoke 174 models, 0 page errors, 0 local 4xx. Live's save (1a6cc938, made in Pacific Surf) loads as on the build without these changes: $297 (the $24 he paid there is in the book), by train, on to the office tower, 0 page errors.
FRAMES 22:00 High against the build without these changes, both orders, 4 runs: beach +0.40 % (standard error 0.90), street +0.85 % (0.56): no difference shown. Medium and Low, rooms and day not timed.
For the join with fix/la-studio2: js/lastudiolot.js laStudioRoomIn: keep keloStandIn only where !o.geometry.userData.lotAt, and fcamLotsPieced(body) after laOnLayers(g); LA_FLOORS_USED: 'soil' and 'carpettile'.

# fix/la-days2 (LA days #2, stopped at READY 1; go on as LA days #3), from trial/update4c e2d81eb + fix/la-studio d027969f. No pull request, no AI lines
Pictures: la-days2/bug740.jpg, sheet-2.jpg. Scenes in la-days2 (run.sh finds la-days too, and ../la-check/<scene>): dayown.js (whole day, no ban), jobclose.js, shade.js, wall.js, nightspots.js, carry.js, ball.js (what lies under a spot of the picture), rooms.js.
| point | state |
|---|---|
| 1 days | ours, seeds 7 and 23, 7:00 to midnight and the second day, log only; the LA part once more with a picture each 8 s, one of every card looked at (79). Home 9:58 / 10:11 after 14 to 19 things, film parts 3 / 2, coffees 0 / 3 (penthouse), no meal seen on a full stomach, train whole. Live (46cc385) 8:49 / 9:07, 6 and 7 things. How long he should stay is asked of Jeremiah by the coordinator |
| 1b BUG-740 | cured, seen |
| 2 forty ways | 37 there, live 38, LET THROUGH 0. BUG-750 (studioGate to casting by Kuber, shut on e2d81eb too) and two slow Kuber rides are with Find a way #4 |
| 3 list of 15 December | all played, all work |
| 4 night | lamps, cafe, white ball cured. Open sand by moonlight only, left so |
| 4 frames 22:00, 4 runs each (standard error 0.4 to 1.2) | against live dd79b23: High beach +6.4 %, street +3.3; Balanced +5.1, +4.2; Low +3.2, +1.3. Of that the lamps nothing (-0.5, +0.7 against d027969f on High), the joined studio work +4.0 and +3.2 on High (cause not split; the three street sets are the likely one) |
GATES (code of fd8b875): affected tests from e2d81eb pass but one, tests/graphics-level-names.test.js over scripts/cam-cabs.cjs (level set without levelOf): both files are as on e2d81eb, not mine. Both builds; smoke 174 models, 0 page errors, 0 local 4xx; live dd79b23's save made in LA at the beach (la-days2/save.js, load.js): $321 kept, back to LA by train, on to the beach, 0 page errors. Not merged with main dd79b23.
FOUND in the pictures, not cured: a shelf board right before the lens in Costume & Make-up while he brushes on blush or sticks on a star (seed 7, 9:06 and 8:29), a dark wall before the lens in "Sunny Crunch" (seed 7, 8:37): camera. A white spot on the floor of Tower B's lift and on a desk in the office tower (seed 7, 7:37). The bank's front nearly black at 9:34 in the shade. The penthouse wall's holes too big close up.
Shared: Hands #13 has the lines of keloHandoffKeep, LA surfaces #5 those of laShadowRoom.
Trap: Blender here has no numpy for its Python 3.12: pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2.3", PYTHONPATH=<dir>, blender --python-use-system-env.

# fix/la-days (LA days #1, stopped at READY 2; go on as LA days #2), from trial/update4c 4a44fc9, with trial cd44b5b and fix/daily-life ce3144f merged. No pull request, no AI lines
Finds: la-days/finds.md. Scenes: la-days/run.sh with day.js, spots.js, shoot.js, pairs.js (same spots on any build), ride.js (coaster, way to the pier), nightway.js and trainlight.js (way home at night), kuber.js, wish.js; sheets.cjs; ways-list.cjs is the list for the frozen checker (branch fix/live-count, XJ=); frame-pairs.sh (frame times in both orders).
| point | state |
|---|---|
| 1 days | 7:00 to midnight of both looked at (203 sheets): first halves on the trial, evenings on READY 1's build |
| live's days, log only | not begun |
| day A again with fix/daily-life (coffees, same shops, eating when full) | not begun |
| 2 his list | earlier by LA-CHECK; new here: skateboard, food truck, cafe, coaster, train at night, Kuber of his own wish |
| 3 ways, touches | list written, not played |
| 4 frames, beach at night | not begun |
| 5 cures, READY 1 | pavements, corners, T-junctions; seat on the ground; skateboard; cafe bar; film lamps; Kuber from 200 m on and the short way; posts, bench legs, horses at the pier's end |
| 5 cures, READY 2 | people's shoulders; set wall keeps its colour in a take; the black thing under the microphone was a film lamp's flap through the back wall (lamp moved); eye whites, brows and a mouth for all twelve people, the hatch lit from the front; coaster cars he sits in (coaster-car.glb); footbridge's end no longer burnt white; train lit on the way home; plazas and Walk of Fame end at the kerb (toKerb: the Kuber stood on paving); from the pavement he starts along the street (laNavFrom), straight to the pick-up place; saddle card |
All of READY 2's cures were seen in play except: the way to the pick-up place (it was right in the one Kuber ride seen; the long detour of the evening was not played again).
Checks of READY 2 (code of 5d43e18, on cd44b5b + fix/daily-life ce3144f): affected 527 of 527 files (base cd44b5b), both builds, bundle-load and guard-names, smoke 0 page errors 0 local 4xx, live's save made in LA 0 page errors, coaster and a coffee after the merge fine.
Frames, High noon, both orders, 2 copies (frame-pairs.sh). Before the merge against 4a44fc9, ten runs: street +0.55 % (standard error 0.56), beach -0.27 % (0.60). Final build against cd44b5b, six runs: high beach 12h: mean -1.09 %, standard error 0.60, 6 runs: 0.4 0.0 -0.8 -3.1 -0.3 -2.7 ; high street 12h: mean 0.04 %, standard error 0.58, 6 runs: -0.9 1.0 1.4 -0.1 1.1 -2.2. One run of perf-same.cjs says nothing under about 5 %: a build against itself gave -2.0 and -4.7 %, so READY 1's "+0.2 %" proved nothing.
The page error in twinBatchHolds (footbridge, 22:00, 90 s into nightway.js) is in cd44b5b too: Camera #16 has it.
NEXT, in the coordinator's order: 1) the way home without the scene's ban (day.js sets laLifeNow.autoHome = false until 22:00: leave that out), seeds 7 and 23: does he go home in time, how many coffees, same shops, does he eat when full, does he drink (fix/daily-life ce3144f is merged, never played in LA for a day); tell Daily life. 2) live's two days, log only, same seeds: mark finds.md new / live too. 3) the forty ways with the frozen checker (branch fix/live-count, scripts/all-jobs.cjs, XJ= list of ways-list.cjs), ours beside live; what he touches at sunset threads (12059.5,-159.6) and the studio gate (12060.8,28). 4) the beach at NIGHT against live, Balanced and Low, with frame-pairs.sh (HOUR 22): live's site must be built from origin/main; find the part by halves, cure without visible loss. 5) sheet-1.jpg: at most nine large pictures of a good LA day.
Traps found: Kelo's scenes share one scope with la-check/lib.js (names put, rode, at are taken). A picture camera moved in renderWorld sees what the game's camera has already hidden (pier pavilion): use his own camera there. play-check with pictures: number = (second - from) / every + 1.
Open, for LA-LOOKS: the darkest face is faint at night; sleeves like balls. Open: Sunset walk and cafe tables nearly black at night; gondola faded but its bar left hanging (camera); he swims in jacket and backpack.
Traps: `npm run smoke` takes _site; affected-tests needs the base named (cd44b5b); Blender here needs PYTHONPATH=/usr/lib/python3/dist-packages; three copies in perf-same.cjs run out of memory.
