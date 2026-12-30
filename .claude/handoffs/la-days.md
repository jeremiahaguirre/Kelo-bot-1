# fix/la-people (LA days #5), from fix/la-days4 04ea7ebb. Part A = the LA day of seed 23 and its cures, for update 4 (READY sha: see the coordinator's message). Part B (BUG-755, the people from near) comes after it on the same branch, NOT for update 4. No pull request, no AI lines
The day (ours, build of 04ea7ebb, `PRE='const RICH = 1;' run.sh <out> dayown ours 31000 30 <site> balanced 7 23`, 66 minutes): in LA 7:09 to 19:41, home 19:49; every sheet looked at (one picture each 30 s of the game's clock, 47 sheets) and every change of card; two film parts and a commercial, office, 19 things bought, 13 visits to the penthouse. 2400 + 1000 earned - 1330 spent = 2070, to the cent. Live, same seed (origin/main 333b18624): in LA 7:11 to 9:32, home 9:43, log and four sheets looked at.
Scenes: la-days5 (run.sh finds the older ones too): tilt.js (the carousel's time, how near the Tilt's cars come), cross.js (the way to a Kuber on either kerb, metres on the road off a crossing).
| found, cured | on live too |
|---|---|
| 7:03 the sign over the rear windscreen of the LA train read back to front (the nose is mirrored): js/latrain.js | same code |
| 10:45 a car of the Tilt swung past before him: its cars came down to 0.92 u over the open deck, his way back from the pier's end runs under them. Tower 12.3 for 9.6: 3.62 u clear, measured while he walks there: js/lacoast.js | same code |
| arcade, dealer's lounge, observation deck, pier's end, park: the same three sentences round and round for as long as he is there; each once now: laSayOnce, js/latrip.js | same code |
| 11:31, 18:43 a ride on the carousel lasted 9 s on the horse's round (the table gave it 4 minutes and nothing read it): 98 s on the horse now, the table says 3 minutes with getting on and off | same code |
| 13:00, 16:42 to a Kuber on the far kerb he went straight over the avenue (from a forecourt or the pier's deck, off the walk map): over the crossing now, laKuberWalkTo in js/lalife.js; 22 and 33 u on the road before, 0 now | same code |
Not mine, handed on: lamp post before the lens for a minute (11:33, 17:24) and a wall over the whole picture (16:35 at 235,26) -> camera; office tower bare, its screens flat blue (live too); concrete walls streaked like wood, dark shade -> LA surfaces; "Having a coffee in his kitchen" stays on the card for the 15 s he walks to the sofa, cap on in bed and in the sea -> penthouse, daily life; the penthouse every half hour (cured by fix/daily-life3 on trial/update4c).
Nothing found: people standing in each other, hands full after eating, a seller missing.

# fix/la-days4 (LA days #4), READY 2 = c63275b0a (named to Join #19), READY 1 = b5fab0d (joined). No pull request, no AI lines. Go on as LA days #5
Scenes: la-days4/run.sh (finds la-days3, 2 and la-days too). Picture: la-days4/sellers.jpg.
| point | cause and cure |
|---|---|
| 1 lift of Tower B | js/roomsight.js took the lens in the car for "in the penthouse" and left out what was still below its floor: laGlassRoom(..., wells), laLiftWell (js/ladowntown.js). Whoever rebuilds the tower keeps it |
| 2 knots of people | two who met head on each waited for the other for good; all who came after stood there too (live: 16 of 40 in knots after 4000 s of their tick). js/lacrowd.js laCrowdTick: pass anybody who does not walk, queue only behind one who waits for light or car (p.held), turn back where there is no room (laTurnBackWalker) |
| 3 pier lemonade | by the rail, off the line people walk on; a post before the lens counts when the side is picked (js/followcam.js fcamPostBefore). My same change at the pretzel stand put him where a bench stands: cured by Join (laPierRail) |
| 4 ice cream seat | not cured: all shade tried in LA is alike (grey card 17 27 36 of 255 at 9:03, sun 101 104 105), live looks the same. With LA surfaces #6 (BUG-732) |
| 5 footbridge at night | as on live (means within 2 of 255). Station's branch |
| 6 sellers | none by plan; now LA_SELLERS, laSellerAt (straight across the counter; laUnderTop: a counter is hollow, four stood in it at first), laSellerSeen (in the scene only where the lens can see them) |
| 7 penthouse coffee | not reproduced in one play, nothing changed: look at every coffee of the day |
| 8 his own purchases | mail `bought: true`: "My X is here: I bought it at ..." (js/latrip.js, postoffice.js, agent.js) |
| chat requests while he walks | laErrand's act (the helicopter branch's lines); laAskedAct: to surf, to ride a bike, to buy. Three played, right |
| stopped inside a place | once more, then let go (laKeepAct) |
GATES of READY 2: affected 533 of 533 files, both builds, smoke 174 models 0 page errors 0 local 4xx, live's six saves 0 page errors. Three shops from inside not slower than live (four runs each, drawing left out). Street and beach not timed since READY 1 (six seeds against the base: no difference shown; never against live or on Balanced).

## NEXT 1: the LA day of seed 23, NOT DONE
The first try (before the pretzel was cured) is worthless after 7:53; the second was stopped at its first minute for want of room in the context. Of the first, only the pictures up to 7:42 were looked at (train, casting, coffee house film, surfing): nothing new found. Live's day, same seed: in LA 7:11 to about 8:45, then home; its pictures were not looked at.
`npm run build:site; PRE='const RICH = 1;' .claude/handoffs/la-days4/run.sh <out> dayown ours 31000 20 _site balanced 7 23` (about 100 minutes beside a second browser; the same call plays the same day again; run it on a copy of _site). For live the same with a build of origin/main. All pictures looked at (about 95 sheets: that is most of a context, take it first), a new list at the top of this file, small ones cured. Wanted in it: evening after 20:40, rain if the seed has it, every coffee, every purchase, people round him.

## NEXT 2: BUG-755, LA's people seen close (coordinator, 2026-12-30), after the day, NOT for update 4
New branch fix/la-people from fix/la-days4. Today they are dolls: pointed shoulders, flat hair caps, no fingers, painted faces. Jeremiah on 30 Dec: "better texture and realism please". First ONE woman and ONE man in Blender by script (today's: tools/blender/people, table LA_PEOPLE_MODELS in js/lacrowd.js, tests/la-people.test.js): real proportions, clothes with folds, hair with shape, hands with fingers, a calm face; same skeleton and walk; far away the light shape of today, no frame time. Both close beside today's shown to the coordinator before the rest (ages, skins, hair, clothes, shop dress).

## Traps
A scene that ends in the first picture loses its notes (wait before window.__over). perf-same.cjs always plays seed 7: one seed says where people happen to stand, not what a change costs; EYE=x,y,z,tx,ty,tz with area spot puts the lens anywhere in LA. A stand's new place: play it to the end of the food (stands.js) before saying it is right.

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
