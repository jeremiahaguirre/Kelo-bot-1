# fix/la-studio2 (LA studio #8; go on as LA studio #9). No pull request, no AI lines
| point of the order | state |
|---|---|
| 1 gate | DONE: set_lot.py pier(), letters(), gate(): 3 x 2.2 m piers, windows 2.1 m high, letters free on the beam. Each side's letters have only the faces that look to that side, so both sides read right |
| 2 stages, orange wall | DONE: Stage 2's big door half open, behind it lot-stage2.glb (sound lock, insides only); laLockAdd, laLockCrew, laHousesFrame: with the lens outside, the hall's inner group, crew and gear are not drawn; with it inside, `plug` closes the door. Orange wall = backs of POST OFFICE and BAKERY: lot-backs.glb, also BANK and the picture palace |
| 3 casting offices | DONE: both ends with tower, corner windows, hedges; frieze; corner rooms with the street window's blind down |
| 4 sheet | sheet-lot-5.jpg (sheet5.py), the coordinator's four points in it; Jeremiah has not answered |
| coordinator's points | stages read 1, 2, 3 from the gate: LA_STAGE_SAYS (js/lastudio.js), set_fronts.py STAGE {4 - n}; ids, files and halls keep the numbers of plan C-103 (1 in the west). Four palms moved: LA_STUDIO_PALMS, js/lacity.js |
| 5 frame time | casting offices: High and Medium level, Low +3.6 %; see below |
| 6 BUG-738, insides behind five fronts, boom man's forearms, curtain's edge | NOT begun |
| 7 checks | see below; audition, shoot, live's save, taxis past the moved palms and the solid checker (its mark is 917c48a7ba here too) NOT run on this code |

## Measured by LA studio #8
Frame time, casting offices, against d027969f (perf-build.cjs, one launch each, 12 rounds, nothing beside it, on dbac586d, so before the coordinator's four points):
High 22.46 ms, -1.7 % (draws 390 -> 423); Medium 19.46, +0.1 % (405 -> 424); Low 18.50, +3.6 % (322 -> 353). Before the joins at High: casting +9.2, lotNoon +8.9, stage +3.9 %; those two places were not timed again.
Joins: laLotJoin (yards, trucks, gear, backs: one drawing a paint), laFrontsJoin (the three stages' fronts: 4 drawings, not 12).
draws-by.cjs gave no result here (it timed out while other browsers ran; its wait is 240 s now): run it alone for Low.
On 8757784b: affected tests against b884dec2 57 of 57 files (tests/studio-lot.test.js 18 of 18); build:site, build:web ready; smoke 174 models, 0 page errors, 0 local 4xx; his ways (walklot.js, Low): casting, costume, backlot 0.00 off, five houses in and out, 0 faults, 0 page errors. The walk used walklot.js, not the solid checker.

## How to go on
- Pictures: about 3 min for two browsers. The picture of a view is p-(second of its "SUM view" line + 1), not simply p-0004 on: a change of hour waits 5 s.
- Median palms are not in W.palmSpots; one stands before the gate if one looks from about [-11, 3.5, 44].
- affected-tests.mjs finds no merge base with origin/main in this checkout and then picks 0 tests: give it b884dec2.
- Do not wait with pgrep -f on a script's name: it finds the waiting command itself.

# fix/la-studio2 (LA studio #7; go on as LA studio #8). No pull request, no AI lines
| point of the order | state |
|---|---|
| 1 a noon | DONE. Cause: a wall in the shade had only the sky's picture (hemisphere 0.14 beside a sun of 4.6), the light the paving throws back was missing. js/lastudiolot.js laBounceLit, laBounceTick, laLotLight. Only the lot; every other shaded wall and palm trunk in LA still has the fault |
| 1 b windows | DONE: 14 simpler rooms upstairs, each lit differently, some dark; ground floor lit as the shops are (LA_FR_ROOMS casting) |
| 1 c seam, d yard, e gate | DONE: one plaster on all sides; lot-gear.glb (crane, lamps, cases, chairs) and a truck, LA_YARD_IN; iron leaves with the curve, warm globes, the name on a dark board |
| 1 f white specks | DONE: they were home's air motes and fireflies; none in LA now (js/ambience.js ambAirLook) |
| 2 floors, brick flat | DONE: laHallFloor (class 'floor' carries only the lamps' light), brick flat braced on its foot |
| 3 frame time | NOT level at the casting offices, see below |
| 4 checks | done but for the checker with the mark 917c48a7ba: I did not find what it names, so his ways were walked with walklot.js |
| 5 BUG-738, 6 insides behind five shop fronts, 7 boom man's forearms, curtain edge | NOT begun; plan for 5 in the part of #5 below |

## Measured by LA studio #7
| what | result |
|---|---|
| affected tests against 0c2da8d, last code | 68 of 68 files |
| build:site, build:web, smoke | ready, ready, 174 models, 0 page errors |
| his ways (walklot.js, Low, on a9d2a97a) | casting, costume, backlot and five houses in and out: 0.00 off, 0 faults |
| audition through the new front (a9d2a97a) | whole, 0 page errors; he got a callback, not the part ("false" in the SUM line) |
| shoot, saloon (a9d2a97a) | 3 takes, paid 450 of 450, film in the Museum, nothing left of the set |
| live's save (main b7788b18) on a9d2a97a | loads, 1234.5 kept, a shoot pays 260 |
| the swap on the way from the station (swap.js) | gate, both yards, SALOON, THEATRE: 222 u or more away; the four fronts and DINER had changed before the watch began, he was at the station |
| triangles | casting 59 000 -> 31 758; gate 8 meshes -> 3, railing 3 -> 2, halls 4 -> 2 |
After a9d2a97a only the places of trucks and gear are worked out later (same places, seen in a picture).

Frame time against d027969f (perf-build.cjs: both builds open, one runs at a time; JS, GL counted, not drawn):
- Casting, High, four launches, builds swapped: +18, +11, +5, +4 %. Draws then +27 to +49; now 389 -> 420, about 18 of the 31 from LA surfaces (paving, joins, palms), counted by name, not measured apart. A profile of one launch showed no difference (30.67 -> 30.45 ms).
- One launch each, before the last cuts: High +11 to +18 %, Medium +6 to +16 %, Low +4 to +13 %. One launch swings by several percent; the same build against itself 0.0 %.
- Street: draws 528 -> 553; its times in the swapped launches are too noisy to use (-32 to +167 %). No timing was taken after the last cuts.
Traps found: a material with its own shader is left out by js/twins.js unless userData.batchOwn is its onBeforeCompile, then every mesh is a draw (+90 here); lighting the costume house as a room does that to its 88 costume pieces. Join #17: the three street sets are full models at any distance (54 000 to 80 000 triangles each); a far shape would be ours if the coordinator wants it.
BUG-752's lines (Join #17, trial/update4c, sha to come): js/lacrowd.js laCrowdView, laCrowdOff, laCrowdTick; js/lastudio.js laPersonLooks; tests/la-crowd-rest.test.js. Not taken over here.

## How to go on
- Blender here lacks numpy: pip download --no-deps --python-version 3.12 "numpy<2", unzip it into a folder of the scratchpad, PYTHONPATH to that.
- Pictures: look.js takes the hour as an eighth number of a view (sorted), so one run gives day, evening and night. The first picture after a change of hour once still had the old light: look at it. sheet4.py makes the sheet; sheet-lot-4.jpg.
- draws-by.cjs <site A> <site B> <level> <place>: whose the draws are, after the joiner is done; prof-build.cjs: function by function.
- Halls: 'lit' and 'glow' go into the painted mesh (set_lib.Own). LA_YARD places are [x, z, turn].

# fix/la-studio2 (LA studio #6), has fix/la-surfaces3 80745d4b2 in it. No pull request, no AI lines
| point of the order | state |
|---|---|
| 1 join with fix/la-surfaces3 | DONE, no conflict |
| 2 casting offices | DONE: tools/blender/studio/set_fronts.py casting -> lot-casting.glb (Front: ground floor's wall, wide windows, piers, canopy, planting; Roof: upper storey with 14 lit rooms, balcony, parapet, tower). The furnished ground floor is now drawn whenever its front is in the picture (R.wide) |
| 3 stages, lot | DONE: lot-front1..3.glb (gable, name, lamp and its light, pipes, stairs), lot-yard.glb (tower, lamps, cases), lot-truck.glb x 3; sheet la-studio/sheet-lot-3.jpg |
| 4 the coordinator's points on sheet 1 | halls no brighter by night or on Low (laHousesFrame divides by the exposure). NOT done: floors, brick flat; plan below |
| 5 frame time | NOT measured since the new fronts; nothing saved yet (gate still 8 meshes). perf-houses.cjs |
| 6 BUG-738, 7 insides behind the five shop fronts, 8 small points | NOT begun |

## Measured by LA studio #6
| what | result |
|---|---|
| affected tests against fcdaad9 (before the second join and the last change to the letters) | 465 files, 1 test fails: graphics-level-names, scripts/cam-cabs.cjs does not call levelOf; neither that script nor the test was changed here since fcdaad9 or between d027969f and fcdaad9: not from this work |
| after them | the 58 LA, studio, surface, shader and solid test files again: only that same one fails; tests/studio-lot.test.js 10 of 10 |
| his ways (walklot.js, Low) | stage2, casting, costume, backlot: there, 0.00 off, 0 faults, 0 page errors (last code); all five houses in and out, 0 faults (on a98aaa6) |
| build:site, smoke | 174 models, 0 page errors |
NOT done: frame time (casting is 59 000 triangles, 33 000 of them its upper rooms; a stage's front 8 900), a real graphics card, a whole audition through the new front, live's save on this code, build:web, the swap seen on the way from the station, Low by day.
Seen, not cured: the white specks before the walls in the evening and at night (point 8); a horizontal seam where the casting offices' plain ground floor meets the upper storey's warmer plaster on the east side.

## How the outsides work (js/lastudiolot.js laFaceMats, laFaceAdd, laFaceTick, laFaceIn, laYardAdd)
- W.studio.faces: { file, shop, plain }; the model takes the plain groups' place beyond 150 u or out of the picture, as the gate does. Part Front goes to the shop's group, part Roof into the building's roof group (away while one looks in).
- Surfaces with a material of the game: wall (plaster over painted colour; laFaceUv gives it picture places, laFaceMean keeps the picture from darkening it; KELO_LINEAR_COLORS must be set BEFORE finishMaterial or every colour is read twice), window, night, wash (additive, opacity by night). The upper rooms' level goes by W.nightMats { prop: 'level' }.
- laShopShell opts.top: how high the flat roof lies over an upper storey, set in behind the parapet.
- The yard keeps within 4.6 m of the wall (the painted walk begins there), on the side away from the small door (LA_YARD.beside).
- In the game the stages are across the boulevard: the drawing's picture is had from inside the lot, over the gate, [-9, 6.5, -11] to [-40, 7.5, 60].
- Pictures: S=<dir> two.sh '<views>' <name> <hour> <level> <name> <hour> <level> (two at once, 40 s); from p-0005 on they are in the order of the views.

## Point 4, floors: the plan
Class 'floor' in set_lib.CLASSES and lot_lib.OWN; S.floor puts it white; export paints S.shone on it as on 'baked'. In laSetDress own.floor = floorMaterial(kind, { own: true, ... }) with vertexColors, KELO_LINEAR_COLORS and its colour made linear, onBeforeCompile = floorShader, then after '#include <emissivemap_fragment>': totalEmissiveRadiance = diffuseColor.rgb * level; diffuseColor.rgb = vec3(0.0); a customProgramCacheKey of its own. The level must follow laHousesFrame's.
Kinds: Stage 1 ply sheets (deckboards, size [2.44, 1.22], bond 0.5, worn) with tape marks and paint; scenic, props, grip shopfloor (joints at 4.5 m) with scuffs, sawdust by the saws; Stage 3 shopfloor painted black. tests/studio-lot.test.js allows 4 meshes a hall: 5 then.
Brick flat (set_lot.py line 137): stand it up on its foot with S.brace behind instead of flat on the table, lighter mortar, the right third still bare ply.

# fix/la-studio2 (LA studio #5; go on as LA studio #6), from fix/la-studio d027969f. No pull request, no AI lines
| point of the order | state |
|---|---|
| 1 Stage 1 (a stair hall being built), Stage 3 (green cyclorama, cabin on its rocker, camera crane), scenic shop, prop store (now a house of its own before the shop's east end, as on C-103), camera and grip store | DONE: tools/blender/studio/set_lot.py -> lot-*.glb; sheets la-studio/sheet-lot-1.jpg, -2.jpg (sheet 1 sent to the coordinator, no answer yet) |
| 1 gatehouses, 4 gate | the south gate DONE after his drawing: stepped, fluted piers, the guard's room in the east one, arch with letters, folded iron leaves, railing instead of the wall to the boulevard. C-103 also draws gates on other sides: the game has only this one |
| 2 BUG-738 office tower inside | NOT begun, plan below |
| 3 insides behind HOTEL, GENERAL STORE, BANK, POST OFFICE, BAKERY | NOT begun; the fronts: ask LA surfaces #5 for its sha (fix/la-surfaces3 was 9deb0449; its js/lastudio.js differs a lot, it does not have fix/la-studio's work: the join will need care) |
| 4 the outside against his drawing | list below |
| 5 small points (boom man's forearms, torn curtain edge, white specks in the air) | NOT begun. The specks are seen in the new halls too, by day |

## Measured by LA studio #5
| what | result |
|---|---|
| affected tests against d027969f | 32 of 32 files on the last code; tests/studio-lot.test.js 7 of 7 (new). tests/acting-career.test.js now loads js/lastudiolot.js too and gives its W a ticks list, as the game does; no assertion changed |
| his ways (walklot.js) | street to casting, costume, backlot by laGoTo: there, 0.00 off; into and out of all five houses by the big door: 0 faults |
| live's save (origin/main 851305f3, made in LA) | loads, money right, a whole shoot on Stage 2 pays 260, 0 page errors |
| build:site, smoke | 174 models, 0 errors |
| frame, JS, halls + gate + railing against none of them and the plain gate (perf-houses.cjs, one page in turns; draws counted, not drawn) | High: stage +3.5 % (noise 2.5), props +1.5 % (0.4), street, short run, -0.3 %. Low: props +3.4 % = 0.34 ms (0.2), street -0.3 % (2.3). Draws +7 to +18. So "no dearer than now" is NOT quite met before the shops: next, fewer meshes (the gate has 8) |
NOT done: a real graphics card (triangles: stage1 59 000, stage3 50 000, scenic 35 000, grip 34 000, props 33 000, gate 10 000, a rail bay 960 x 31), build:web, Kelo sent in there by his own will (he has no job in these houses), the swap of the plain gate seen on the way from the station.

## How the houses work (js/lastudiolot.js)
- laStudioHouse: a laShopShell with its big door open (door: [from, to, height] in units) and an entry in W.studio.rooms; LA_HOUSES[id] = file. The shell's walls inside are dark, the lining is the model's. laHousesFrame draws a hall only when the lens is in it or its door is in the picture; hidden it stays solid (solidKept). LA_ROOM.level: how bright the painted light is.
- laGateTick / laGateIn: gate and railing take the plain group's place beyond 150 u or out of the picture; railing = one bay, instanced.
- tools/blender/studio/lot_lib.py class Hall: every surface becomes 'baked'; lamps = S.lamps, shadows by rays from every corner, long faces are cut (GRID); walls(), deck(), bay() (lamp), shutter(), cstand, fresnel, case, scaffold, ladder ... and all of set_rooms.py's furniture. Keep the deck 0.25 m under the shell's ceiling, or its light panels show through.
- Build: PYTHONPATH=/usr/lib/python3/dist-packages blender -b -P tools/blender/studio/set_lot.py -- stage1 grip ... (seconds each, several at once). Look: lot_shot.py (as the game draws it, back faces left out), in the game look.js (VIEWS; the game's own lens stands there, so what distance hides is hidden).

## Office tower (BUG-738), to come
Shell: laBuildOfficeTower, js/ladowntown.js about line 1482; Wd = L.w (about 77 u = 48 m), D about 36 u, H 6.4 u; add it to W.studio.rooms-like rooms or make it a laStudioHouse-like entry with glass front. His seats must stay where they are: desks at x = -Wd/2 + 4.8, z -4.8, -8.8, -12.8 (chair at z + 0.95, screens z - 0.38, keyboard z + 0.12 at 0.74 m), the meeting table at x = Wd/2 - 5.4, z -10.5, his chair 1.4 u west of it. His way now runs along x of the desks, so to desk 2 and 3 it passes desk 1: give desks an approachX in the aisle (about x + 2.4). The rest of the 48 m hall is empty: rows of desks with partitions, meeting room of glass, plants, print corner, kitchenette, ceiling lamps; keep the lift doors and the reception.

## The lot against his drawing (la-station-studio-concept.jpg, lower half): what still differs
- Casting offices: his are two storeys in Art Deco with wide lit windows, piers and a stepped tower at the entrance; ours one storey, blank wall, one window. Now seen through the railing: the worst. (js/lastudio.js, ours)
- Stages: his have gabled roofs, warm walls, 'STAGE 1' over the door with a lamp over it, thick pipes round the door, outside stairs; ours flat roof, only the number, thin pipes; the north side is in the shade at noon. (ours)
- Lot: trucks, lamps on stands, scaffold towers and cases before the doors; ours is nearly empty there. (ours)
- Concrete trim, ramps and door jambs look like rusty wood (materials concreteDark, concrete: js/lamap.js, LA surfaces changes that file). The other three sides of the lot still have the plain wall.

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
