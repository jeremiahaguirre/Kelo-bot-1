# fix/la-studio (LA studio #2; go on as LA studio #3), from fix/la-days 4548f5ad. No pull request, no AI lines
| point | state |
|---|---|
| train, hall, kitchen, crew | done before; look approved |
| seven Stage 2 sets | done by LA studio #3: set_diner, set_forest, set_noir, set_roxy, set_starship, set_vault, set_indie_star; sheets la-studio/sheet-sets-1.jpg and -2.jpg |
| Museum films | all eleven open and play to the end (clips.js); the eight of Stage 2 show the new set and what he does with it. No voices, only subtitles |
| next: backlot jobs (coffee house, saloon, picture palace) | not begun; their films still stand in bare rooms (laStageSet cafe_extra, saloon, boulevard_heist) |
| then costume and make-up, casting; then BUG-730 in js/lastudiolot.js | not begun |
Small points still open: hard hats and orange vests on the crew, boom man's forearms, torn curtain edge, lighter squares on the lining, white specks in the air; thin gold lines (joints of the flats) on the vault's green wall. OPEN: at the vault's wheel (twist1) his palms stop 8 and 13 cm short.
Measured by LA studio #3: palms to their places 1.5 to 5 cm at helm, ship's pad and vault pad, things he takes 1.5 to 3.3 cm while he works; all seven shoots to the wrap (3 takes, wage right, film in the Museum, nothing left, 0 errors); a frame in the take on High, everything on against nothing: forest or vault 7.4 against 8.7 and 7.2 against 8.2 ms; affected tests 31 of 31 files, both builds, smoke 174 models 0 errors. NOT measured: Low in pictures, night, a real graphics card, an old save on this build, a click on the poster itself (the films were opened by laClipOpen). The unit tests do not catch a wrong clock in laSetHands (NaN): acts.js does.

## What was measured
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
