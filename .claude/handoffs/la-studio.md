# fix/la-studio (LA studio #4; go on as LA studio #5), from fix/la-days 4548f5ad. No pull request, no AI lines
| point | state |
|---|---|
| train, hall, kitchen, crew, seven Stage 2 sets | done by LA studio #2, #3 |
| three backlot sets (coffee house, western street, picture palace) | done by #4: set_coffee, set_saloon, set_palace.py; sheet la-studio/sheet-backlot.jpg |
| Museum | a click on a poster plays its film (js/viewer.js museumFilmAt, museumPlayFilm); closed from the viewer, the viewer is there again |
| casting offices, costume and make-up | furnished: set_rooms.py -> room-casting, room-costume.glb |
| vault's wheel, gold lines, hard hats, vests | done |
| next: BUG-730 in js/lastudiolot.js | not begun: Stage 1 and 3, scenic shop, prop storage, camera and grip, gatehouses, the five other fronts (HOTEL, GENERAL STORE, BANK, POST OFFICE, BAKERY), the lot |
Small points still open: boom man's forearms, torn curtain edge, lighter squares on the lining, white specks in the air (they also fly outside at night); the slate's board in the crew's hands on the backlot is as on Stage 2, not looked at close.

## Measured by LA studio #4
| what | result |
|---|---|
| palms to what he holds, backlot | cup, glass, watch, keys, can, pencil 1.5 to 1.6 cm; coffee pot 2.2, milk jug 2.5; wrench at the coach's wheel 6.8; vault wheel 1.5 and 6.4 (was 8 and 13) |
| whole shoots | all three to the wrap: 3 takes, still, film in the Museum, full pay (220, 450, 620), nothing left |
| Museum, real mouse and finger (museum.cjs) | the 8 posters on the walls and the 3 films of the floor below, all eleven to their end, by mouse and by finger; three of them without replay data (older save); 0 page errors (exceptions: vault and palace by finger only) |
| frame, fronts and rooms against the plain ones, one page in turns (perf-lot.cjs, JS) | High 0.0 % (noise 0.4), Low +2.1 % = 0.18 ms (noise 0.3); draws 520 -> 520, 216 -> 208. Triangles on a graphics card not measured |
| his day in the rooms (jobday.js) | audition walked from the notice to the audition room, the run was cut before the reading; costume and blush on, wiped off begun; 0 page errors |
| live's save (origin/main) | loads, money right, a shoot on Stage 2 pays 260, 0 page errors |
| night and Low in pictures | night on High: all three fronts, costume; Low by day: all three; casting on Low by night: the far end of the lobby is dim (one room light for 48 m, as before) |
| both builds, smoke | 174 models, 0 errors |
Affected tests against 86f4ac189: 639 of 639 files (on 637e9703; after it only the small things' rule, the wrench and its numbers changed: 113 tests of 7 files again).
NOT done: a real graphics card, the walk from the station with the fronts changing (rule: fetched within 420 u, put in beyond 150 u or outside the picture).

## The street and the rooms (js/lastudiolot.js)
- LA_SETS entries with out: true stand in laStreetStage's frame, 17.5 u before the wall, with the same three marks as Stage 2: hand, via, block, the Museum clip and the test need nothing else. fill: the film lamp beside the sun. New: pour.crank (a wrench on a wheel), moves.blink (the marquee).
- laShootBacklot: crew are people of the crowd while they are there (P.out), operator, boom man and slate with their hands on it.
- Rooms: W.studio.rooms; plain pieces stay till the model comes. Their meshes are keloStandIn: the follow view would fade a whole room for one chair.
- What he raises must be before his chest (y about 1.0 to 1.1, 0.45 in front of him): higher it goes behind his head.
- Scripts: actsout.js (each line, close), shootout.js (whole shoot), sheetout.js (sheet, OLD = true on an older site), lot.js (views, ALL = 1), rooms.js, jobday.js, museum.cjs. A new LA file goes into js/laloader.js AND scripts/build-lib.mjs.

## What was measured by #2
| what | result |
|---|---|
| JS of a frame in the take, everything on against nothing on, one page in turns (perf-in.cjs) | High 10.04 against 11.84 ms (-15.8 %), Low 9.01 against 11.00 (-15.6 %); draws 286 against 334, 223 against 266 |
| two builds against each other, each alone (perf.cjs) | useless here: the SAME build twice gave 14.4 and 12.1 ms. So "not slower than 4548f5ad" rests on the turns above, not on a build against build number. That old build was run once, before the streets were hidden: 9.8 ms, the branch then 12.7 |
| longest frames from asking for the shoot to the lights (perf-entry.cjs, High) | now 62, 57, 55, 50; old build 70, 58, 55, 41. NOT under 30 ms in either: shaders being linked (shaderWarmLink) and the ordinary picture. Set 3 ms, hall 1 ms, monitors at most 6, the lens' choice (laShotPast) at most 1.5 |
| palm to grip | jug 1.5 cm while it pours, spoon at most 6.9; crew: wrist 9 cm from the grip (the palm is that far on) |
| tests | affected against 4548f5ad: 57 of 57 files; both builds; smoke 174 models, 0 errors; live's save made in LA loads, the money is right, a whole shoot plays on it, 0 page errors |
NOT done: a real graphics card; Low looked at in pictures; the hall by night (the sun is off in there, but the exposure of the night stays); the other sets' boxes in the new hall; hearing the takes.

## How it works
- LA_SETS[kind] = file, floor, via, block (boxes the lens' choice asks instead of triangles: name everything tall), hand (act -> part, at, pour), label. A string in hand = the same thing as another act.
- pour (laSetPour): spout in the part's own frame, to, over, tip, r, color, fill [y0, y1, r0, r1], rest (his other hand); stir instead of over/r/fill; arm 'r' = his LEFT hand. Good for the diner's coffee (act 'water') as it is. It puts the thing by userData.armHold and leads the hand with setKeloReach: Hands #7's files are not touched, nothing was needed from them.
- Hall: parts Set, Roof (goes into the building's roof group), Front, Door (origin at its hinge). Class 'baked' = light of its lamps painted on, drawn without lamps (level: LA_HALL.take / work); 'lit' lamps, 'soft' softboxes (on with the film light), 'red' = st.redLamp.
- laStageCrewTick: roof on while the lens is inside, sun off under it, door, camera and boom glide with their people. laHallShut: with the door shut every named la-* child of W.group without a lamp is not drawn, solidKept keeps it solid; all back in laHallGone. laCrewJobs: hands (laPersonHolds with userData.grips) and looks (laPersonLooks), every third frame.
- js/lacrowd.js: only two more swap() and ownSeat (no wooden chair under those whose seat comes with the hall).
- Make a set: PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_<kind>.py (apt python3-numpy). A colour may be a function of (x, y, z): smooth painted skies. tests/film-sets.test.js measures every entry of LA_SETS and the hall by itself.
- Look: from the repository's root: PRE="const ROLE='diner'; const SCRIPT=1; const ONLY=[null,'side','behind','hall','table','crew','lap','door'];" SIZE=950x594 .claude/handoffs/la-studio/run.sh <out> take <name> 68 4 _site high 12 7 --big --from 44. still.js = whole shoot with the poster's still, clip.js = the Museum clip, savela.js/loadla.js = live's save. Notes are only written with a picture: let --every fall after the end.

## A set and what he does in it (LA_SETS)
- hand: key = act + mark ('water0'), without a number the middle mark; a string = the same as another. part + at + pour: he takes it and it goes its way (laSetWay: over / stir / write / twist / beat / show; ry = turned). hands { l, r, move: type | turn | stroke }: on what stands there (laSetHands). turn: from the camera; pose: another way to stand.
- moves: parts that move (with = the lines that start it, hide, spin, fall, of = hangs on another). laSetTick in the shoot and in the film. via[2]: the way from the right mark back to the left.
- js/laclip.js laClipWork does the same with the stand-in figure.
- Two faces on the same corners spoil a whole mesh's normals: S.both. tests/film-sets.test.js measures reach, foot, ways, size of every set, and that no line with a thing has empty hands.
- Looking: acts.js (each line's work, close), sheet.js (before, now, close), shoot.js (whole shoot, what is left, the wage), clips.js (all films); all by run.sh.
