# fix/la-studio (LA studio #2; go on as LA studio #3), from fix/la-days 4548f5ad. No pull request, no AI lines
| point | state |
|---|---|
| 0 train | done (6277442, the look approved, passed on as Jeremiah's "Yes the train looks good to me"; leave it) |
| 1 hall | done: hall-stage.glb, LA_HALL in js/lastudio.js |
| 2 kitchen | done: pour, spoon, poster still, Museum clip |
| 3 measured | done, below |
| 4 sheet | la-studio/sheet-stage.jpg, sent to the coordinator; Jeremiah's answer is not in yet |
| 5 seven sets, 6 casting, costume, make-up, then the lot outside | NOT begun, not looked at |
READY 2 = the branch as pushed with this handoff: train, kitchen and hall together. Merging and going live are his own yes.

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

## Next: the seven sets (diner, noir pier, Roxy, starship, vault, forest, lakeside). What he does at marks 0, 1, 2 over all scripts
| set | must be there |
|---|---|
| diner | 1 and 0 'water': coffee pot and mug; 0 inspect: rain on the window with neon, pie case; stools, booths, coffee machine |
| forest | 0 inspect redwoods, tracks by the signpost at 1; 1 'water': spring water; 0 'paint': field journal; the river and a ridge behind |
| noir | 1 inspect brass key; 0 inspect footprints by the crate; 2 'paint' the ledger; 1 'typeStand' notebook; fog, lamp, ferry |
| roxy | microphone, folded curtains, footlights, balcony; 1 and 0 'paint' are gestures: nothing to hold |
| starship | consoles at 0 and 1 ('typeStand', 'machine'), 1 'twist': plasma wrench on a coil; window with stars |
| vault | dial at 0 and wheel at 1 ('twist'), keypad at 1 ('typeStand', 'machine'), laser grid, the golden blueprint |
| indie_star | painted lake and pine ridges, dock, workbench, 1 'paint' |
Then a sheet of all eight; casting office, costume room, make-up table (look, list what is bare); the lot outside against the lower half of la-station-studio-concept.jpg and la-studio-lot-site-C103.jpg (docs/design/la on origin/design/map-plan): first the list with pictures to the coordinator.
