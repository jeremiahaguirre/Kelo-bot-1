# LA penthouse handoff (fix/la-penthouse, from fix/la-surfaces3 aca1c9bf)

Brief: `git show origin/main:.claude/plans/la-penthouse.md` (its last part: the height). Sizes: `.claude/plans/la-penthouse-sizes.md`. Drawing: `docs/design/la/la-penthouse-A401.jpg` on design/map-plan.

## State after LA penthouse #9 (2026-12-31, fix/la-penthouse3): step 1 of the brief is done; step 2 is NOT begun; NOT live
**Done, commit c0e874dea112f630fc7af367de75bf4c8cb5385e:** tool and game take a room's name.
- `tools/blender/penthouse/bakedrooms.py`: one list of rooms, plain data (boxes, floors, what shades it, lamps' reach, fires, eye, views). `out()` in plib.py hands each model's pieces on as `RAW/<model>.<room>.blend`, any model's lamps as `RAW/glows-<model>.json`. `ROOM=<name>` for bake.py.
- `js/lapenthousebaked.js`: `LA_PH_ROOMS` (inside, up, roof, light), `laPhBakedRooms` for all, `laPhBakedOne` for one; `W.phRooms.<name>` (was `W.phGreat`). js/labaked.js is unchanged. A new model's name goes into `LA_PH_KIT.files` too.
- **Proof:** old and new bake.py on the same pieces (2560 points, 1 sample): all five files the same byte for byte. The committed great room files were not touched. In the game (High, 13:00 and 20:00, four views, old site beside new): the great room looks the same; what differs is trees in the windows, flicker at edges and a tone under 8 % in the hall behind the stair (old light; cause not looked for).
- **A trap it caught:** a part not named in `part` must keep its own name. The first try folded door leaves and stair into the room: the doors would have stood still after the next bake.
- **Run:** affected tests against d601278a: 23 files passed; build:site; smoke 174 models, 0 page errors, 0 local 4xx. NOT run: build:web, old saves, frame times, Medium and Low, the full npm test.
- NOT tried: `near` in bakedrooms.py (a neighbour's pieces as plain bodies round a room). It is written, no room uses it yet.

### NEXT (for LA penthouse #10): the brief of #9 from step 2 on
0. `S=<folder> bash .claude/handoffs/la-penthouse/setup.sh` (43 s here; its downloads were already there, that part was run by hand only), then the lines at its top.
1. **First group.** One entry each in ROOMS and LA_PH_ROOMS. Boxes proposed from the scripts' walls, NOT tried (x, y, z from and to):
   - `master` (upper.py): 10.02 16.66, 3.42 7.215, 16.47 22.0; `near`: great; floor library 10.0 16.6, 16.52 21.6; all parts hide with the upper floor. What is wrong there now, seen from the great room: the sofa shows a flat boxy back, the wall lamp and shelves are plain, no baked light.
   - `gallery` (upper.py): 14.96 24.1, 3.42 7.215, 6.5 15.45 without the core (18.4 to 20.5, 11.3 to 13.4). The upper library itself (x to 14.96) is already the great room's.
   - `hall` (main.py, lift lobby and bar's side): from x 18.36, z 7 to 16.5, and the strip x 14.96 to 20.4, z 6.5 to 8.35, y to 3.42.
   - `kitchen` behind the run: x 15.82 to 17.46, z 16.47 to 22; the island and its run are the great room's.
   Furniture there is still furn.py's plain kind: use real.py's (`cushion`, `padded`, `rbox`, `drapes`, `ringlamp`, `halo`), the bed and its linen are to be made new. `LOOK` first, then a draft bake.
2. Then steps 3 (late loading, plan below), 4, READY 1, 5 of the brief as in "NEXT (for #9)" below.
3. GEMINI.md, CLAUDE.md, tasks.md were NOT changed on this branch (the coordinator's).

## NEXT as #8 wrote it for #9 (its bake.py point is done)
**Jeremiah on the great room, new sheet, 2026-12-31 (told by the coordinator): "Yes"** (the look, not going live). The other rooms begin, same way and level. HOW: top of `.claude/plans/la-realism.md`.
1. **First group, seen from the great room:** bedroom behind the upper glass, gallery and upper library, hall behind the stair, kitchen (the island and its run are already in the great room's light; what lies behind them is not). Sheet to the coordinator after it. 2. The rest upstairs, scullery, bath, the rooms under the pad. 3. Terraces with pool, fire, plants, the way up to the pad.
2. **With the first group: the models' late loading** (plan below): built when he owns it or comes near, over several frames, never seen to pop in; LA's build time and memory before and after. The game may not get slower.
3. **Small, if cheap** (coordinator, enlarged): the oak still a little wavy across the far half in "towards library" (try `bump` lower, then the boards' own leaning in scans.py `boards`); the ceiling's light line a touch cold at 20:00 against the warm room (`led` in LA_PH_LOOKS: night colour).
4. **In force:** accurate to A-401; futuristic lights throughout, one family; every space filled and used by Kelo; tiles and steps in the pool; real fire; $1,500, tower height, pool west as they are; nothing live without his own yes.
Checked on this code: 235 affected files (base 6f322c36), smoke, both builds, live's six saves and his own, ride down, frame times. The full npm test was not run.

## State after LA penthouse #8 (2026-12-31, fix/la-penthouse2): the great room is done in the new way; NOT live; its look has Jeremiah's yes
Sheet: `la-penthouse/sheet-3.jpg` (`sheet3.py`). Method and everything learned: `.claude/plans/la-realism.md`, last part. #7's part below is history; its speed numbers do not count (see cost.cjs).
- **Done, seen on High by day and at 20:00:** the coordinator's nine points; cushions, vases and bowls made anew; baked twice with 64 samples (about 25 min). Low and Medium were timed, their final look was NOT looked at. Kelo in the room: by day only.
- **Joined:** fix/la-surfaces5 6f322c36 as ad7f075d.
- **After the join:** affected tests against 6f322c36: 235 files passed; build:site, build:web; smoke 174 models, 0 page errors, 0 local 4xx (smoke and build:web before the lift's one-line change); the room by day from inside and from the terrace looks as before it. The full npm test was NOT run.
- **Old saves:** live's six (main 127d542e2; `scripts/live-old-save*.cjs`): nothing lost, 0 page errors. A seventh, his own penthouse with him up in it (`la-penthouse/own-save.cjs <live> <new>`): still his, the new rooms stand, 0 errors; he starts at home, as on live itself.
- **The ride down** at 13:00 and 20:00: head hidden 0.6 s, no jump of the lens.
- **The lift:** the joined camera line keeps the lens in a cab until he is 4.3 u out; here he turns off at 4.2 u, so this lift has its own `camGone` 3.2 (js/latrip.js, js/ladowntown.js). Head hidden 0.5 s, no jump.
- **Washing up:** a plate in his hands (tests/hands-cards.test.js wants every such card on scripts/hands-cards.json).
- **Speed** against 6b7e3f17 after the join and the six points (software GL, compare only), in the room by day and at 20:00, each with the two sites swapped as well: Low 8 to 16 % less, Medium 17 to 24 %, High 8 to 26 %. The street (measured before the join): no difference to be proven. Two browsers differ by up to 7 % with the same build in both: always swap the two sites, or VARS inside one page.
- **Loading:** pictures when owned or within 190 u of the tower (`laPicturesOn`), models packed in the site; all under 20 MB (test). The models still load with LA for everybody. To change that the shell must be built later with him in town: near group, hinges, doors, solid index, shaders; not begun.

- **After the coordinator's look (six points, all seen on High by day and at 20:00):** whites whiter by day (`day` 1.5, tone), the chimney one large slab with nothing mirrored, flatter boards, an even line of light, cognac as drawn, calm seat fronts. Low and Medium looked at too. Kelo played at 20:00 (piano, hearth, table): head never hidden, no jump. The hour before evening (16:48) looked at: warm, nothing burnt out. The dark smudge of cloud in the window is BUG-767, not ours.

### Plan: the models only when he owns it or comes near (goes in with the first group)
1. With LA only far.glb (0.5 MB): the tower's top as seen from the ground; the logic (`W.penthouse`, lift, spots, doors' places) needs no model and is built as today.
2. `laPicturesOn` is the signal (owned, or within 190 u): fetch the other eight, then build `laPhShell`'s groups in steps over frames (`laInFrames`), off the scene; merge; warm the shaders (`compileAsync`); then into the scene in one frame, far.glb out when the lens is up there.
3. To be proven: no frame over the worst of today while he walks the plaza, what is solid (js/solid.js) known before he can be there, the lift waits if it is not ready, a save that loads up in the penthouse, leaving and coming back to LA.

### Open, in this order
1. See NEXT above.
2. Still not perfect: the shaded oak a little cooler than the sunlit by day; each kind of furniture is one shape, so if one sofa is before the lens all fade.
3. #6's list below (doors' lens, whole visit, room list BUG-728).

### To run it again on a new machine
Tools as in la-realism.md; `RAW=<dir> SCANS=<models>` for shell, salon, upper, main, roof (about 1 min, side by side), then `SIZE=2560 FINE=1.0 SPP=64 bl.sh bake.py`, far.mjs, build:site. RAW and the arrays day.npy, night.npy are gone with this machine. `LOOK=<dir> VIEWS=close,sofa,lib@n SPP=20` first: 30 to 90 s a picture. One picture server at a time at 1920x1080; the first picture after a change of hour is thrown away.

## State after LA penthouse #7 (2026-12-31): the great room is rebuilt in scanned materials and baked light; NOT live, NOT shown to Jeremiah, still too SLOW
Method and traps: `.claude/plans/la-realism.md` (read it first). Draft picture, before (left, High) and now (right, Low), day and 20:00: `la-penthouse/great-draft.jpg`.
**Jeremiah, to #7 directly, 2026-12-30: "Use futuristic chandeliers and lighting for the penthouse".** Great room done so: two ring chandeliers, a ribbon of light over the dining table, rods down the stair, light under the treads, halos in the kitchen, two loops in the ceiling, ring lamps (`real.py`, end). Coordinator: one family of shapes on BOTH floors, bodies, suspension and canopies, no glare, no light without a lamp; where A-401 shows a lamp keep its place and size; pictures of three spots by day AND evening with them lit, beside the drawing; path to the coordinator before he sees them.

### Seen in the game (High and Low; Medium NOT looked at)
Right by day and at 20:00: sofas, leather, marble, books, metals, floor, plants. Low looks as High. 0 page errors.

### Open, in this order
1. **Speed** (rule: no slower than 6b7e3f17). `cost.cjs <old site> _site <level>`, SPOTS=salon-13,glass-13,salon-20, software GL, compare only:
   - Low: +21 % at first; +8.1 % at ca9196a7; +10.4 % with the last commit (which changed nothing outside the noise). Worst: salon-20, +16 to 18 %.
   - Medium +5.6 %, High +2.7 % at bab14734; Medium +10.2 % at 8d53ec46 (noise up to 16 %). NOT measured since the two savings of ca9196a7 (my time limit cut the runs off: give each level 280 s).
   - What costs on Low at salon-20 (`VARS=.../vars-great.json`): whole room 25 %, cloth 12 %, shadow pass 12 %, sheers and glass 11 %, flames 7 %. Tried without gain: anisotropy 1, no emission. Ideas not tried: one plain shadow caster in place of nine; sofas' and chairs' triangles (linen 30k, cognac 27k of 234k); positions in 16 bits; the plaster without a normal picture far off; other rooms' things seen through the great room.
2. **Look:** dining side dark by day (`LA_PH_LIGHT.lamps`, `day` in js/lapenthousebaked.js); far oak a little grey by day; light seams at the walls' corners and spots along the stair's stringer (2 px margins: a finer bake, SPP 64, about 35 minutes, last of all); Kelo himself, his shadow and the follow camera in the room NOT seen; the hour between day and evening NOT seen; terrace looking in NOT seen; seat heights and hands only by the tests.
3. **Pictures** for Jeremiah: great room from the drawing's side, to library and stair, by day and 20:00, DPR 2, before beside now, the drawing beside. `great-views.py <port> <out> <hours> <names>`. The "before" is 6b7e3f17.
4. **Merge** fix/la-surfaces4 e5b6b31f4 (conflicts expected in js/lamap.js, js/realism.js only); then the room again at the same spots from inside by day and from the terrace through the glass: its lighter shade (LA_SHADE) must not reach the room. Tell LA helicopter #4 (session_014qc4kLDBxnmvKnQ9o9Qms1) the sha.
5. After Jeremiah's yes: the other rooms the same way, with the new lamps; then #6's list below.

### Tools and how to run them again (nothing of the scratch folder is kept)
- `bl.sh <script>`: paths at its top; needs numpy, OIDN's lib (la-realism.md), RAW and SCANS set. Scans: `phget.py t 2k <names>`, `phget.py m 1k <models>` (Poly Haven), `acg.py` (ambientCG). Names: assets/LICENSES.md, last table.
- Order: shell, salon, upper, main, roof .py with RAW set (RAW is empty on a new machine: ALL of them) -> bake.py (FINE=1.35 SIZE=2560 SPP=20: 11 min, in the background) -> far.mjs -> build:site. SKIP=1 only on the machine that baked: it needs RAW/note.json and the same pieces.
- `great-light.py`: each mesh's light, faces and places as numbers (found the black books). bake.py stops by itself if a face would paint over others.
- **Tests:** affected against 03c8e622: 28 files passed. Changed by #7: la-penthouse-model and -way read the door leaves, furniture and boards from great.glb; no limit loosened. build:web, smoke, old saves NOT run.
- **Size:** great.glb 9.0 MB, light pictures 1.4 MB, scans about 6 MB; all loaded with LA, not only near.

## State after LA penthouse #6 (2026-12-30): sheet 2 shown; NOT live. NEXT: REAL TEXTURES AND REALISM
**Jeremiah on sheet 2 (told by the coordinator): "No better texture and realism please".** This goes before everything else. ONE ROOM FIRST: the great room (salon, chimney, piano, dining table, library wall, spiral stair), until it looks like a photograph; he sees it before the next room is done.
1. **Real materials:** photo-scanned CC0 sets (Poly Haven: api.polyhaven.com, dl.polyhaven.org; ambientCG: ambientcg.com): colour, normal AND roughness, real scale, grain the right way, no visible repeat: oak herringbone, walnut, creased leather, linen or boucle, wool rug with pile, honed and polished marble, plaster, brass, blackened steel, books. Source and licence into assets/LICENSES.md.
2. **Light baked in Blender** (Cycles, bounces): one soft-shadow and bounce map per room on a second UV set; the game's sun and lamps stay live on top; right by day and in the evening.
3. **Shapes in Blender:** no knife edges, cushions that sag, seams, folds, a real armchair, chair, piano, lamp; books of different height and lean; traces of use.
4. **Reflections:** a baked surroundings picture of the room for marble, lacquer, glass, metal, a slight sheen on the oak.
Speed: nowhere slower; pictures compressed, loaded only near or when owned; report the megabytes. Then two large pictures of the great room by day and one at 20:00, each before and after, beside the drawing; sha to the coordinator. Write the METHOD down here in a short section: station, studio, dealership and the other LA rooms will follow it. None of this is begun.

### What to know for it (read in the code)
- `slim.mjs` (run by `out()` in plib.py) THROWS AWAY all texture coordinates but the pictures'; the game lays surfaces out itself by `laTileUVs` along the biggest axis of the normal (js/lapenthouserooms.js laPhNode), and laPhNode merges the painted parts. A second UV set for baked light has to be let through both, and through the static merge of LA (roof concrete and plaster ended up in unnamed merged groups).
- `laTileUVs` draws streaks on slopes near 45 degrees when corners are shared: give each face its own corners (`crisp` in main.py).
- The light indoors is added in the shader, `laPhWarm` (js/lapenthouselook.js): daylight from the glass, what floor and walls give back (new, constant 0.36, 0.30 more on ceilings), ceiling light after dark, fires. The baked map should take the place of these even terms, not come on top.
- Mirrors and glass show the game's sky picture only.

### Done by #6
- **Sheet 2:** `la-penthouse/sheet-2.jpg` (`sheet2.py`, pictures by rooms.py and views.py in $TMPDIR/s3, the drawing as $TMPDIR/A401.jpg).
- **Seen in the pictures and cured:** light through the seams of ceilings and core walls (`solid` in plib.py: boxes that touch become one body on a common grid; use it instead of slabs side by side); a leftover light of the old loft without a lamp (white spot at the library's edge); his own lamp down from 30 to 8; throws torn into the duvets; folded clothes, popcorn machine, globe, stair landing (oak); guest baths' marble; helipad broom-finished with worn paint (`laPhBroom`); window bars blue-grey (dark still on the side in the shade).
- **From the street** (`far.glb`, made by `node tools/blender/penthouse/far.mjs`, 20 s, AFTER EVERY REBUILD of another model, a test holds it): only the faces that show from the ground, 43,020 -> 15,743, small things throw no shadow, used when the lens is 12 m or more under the floor (4 u before). Plaza, street, beach, day and night looked the same before and after (the pictures before zinc and pad changed). FRAME TIME NOT MEASURED.
- **Chat:** `chatPenthouseAsk` (js/conversation.js), `laPhWish`, also for the pad. Tested (tests/chat-intent.test.js), NOT played.
- **Lift:** his body vanished as the lens passed the floor; cured by cfd56f2f of fix/la-days4, cherry-picked. NOT seen in a picture since.
- **Played:** buying (`buy.js`): wallet 1600 -> 100, diary, no button, 0 jumps but the check's own setting down. Up to the pad at 11:00 (`way.js`): hand 1.7 to 3.5 cm from the rails at its nearest, no jump on the way up.
- **Points moved:** guest bed, telescope and switchboard nodes nearer (js/lapenthouseuse.js); hands there NOT measured again.
- **Run:** affected tests against 7ef0a4d5: 42 files passed on 6b7e3f17 (before the lift's cherry-pick; after it la-rooms 10 of 10). build:site yes; build:web, smoke NOT run by #6.

### Open after the realism, in this order
1. **Lens walled in** about a second at the drum's door (P 21.3, 13.9) and the core's door upstairs (P 21.6, 14.7), both on the way down, the second also once going up (seen by LA helicopter #3): Follow must show him through both, no jump. Played by #6 (`play-check --sight --from 60 --game 330 --do` way.js, before any cure): head hidden 5.7 of 268 s in all; the two long spells: 0.9 s going up (105.6 s, core door), 1.1 s going down (277.8 s); by the penthouse's own merged walls (la-ph-near); no jump of the lens. Not cured.
2. Whole visit (`whole.js`: put the first 13 lines of outside.js before it, then `window.__round=2; window.__ask='Play the piano in your penthouse!';`; round 2 = pad by day, otherwise sunset by the hour), night in the new bed (`visit.js`), films, pool's light at night, ladder, he swims upright.
3. Frame times: `cost.cjs` against a build of 7ef0a4d5 and of aca1c9bf (that page never got into the city: not looked into), street, plaza, rooms, pad, Low, Medium, High.
4. Old saves, ways to the lobby, loading size (about 10.5 MB of models, loaded for everybody).
5. Room list BUG-728: waits for the sha from the coordinator (LA surfaces #6 joins the visit code).
- The lime patch on the hill behind the shops is `la-ground` (LA-local x 240 to 277, z -262 to -267), not ours; handed to LA surfaces.

## State after LA penthouse #5 (2026-12-30): way up, both floors, under the pad and the uses are BUILT; NOT live; no sheet 2 yet
- **Way up** (js/lapenthouseway.js, way.py): `laPhWayUp`, `laPhWayRails`, doors on hinges, floors shown by where he is, hands on rails and levers by where he is. Played up and down at 15:00: 0 jumps, hand 1 to 4 cm from the rails at its nearest. `ph.padWay()` for the helicopter (LA helicopter #2, session_014qc4kGzHzAvP5Npmv3bcYy, waits for word if points change: none did since 30ab711d, only the half landing's two points moved 8 cm north).
- **Rooms:** upper.py (gallery, library corner, media room, 2 guest suites with baths, master, dressing, bath, lounge), main.py (lobby, bar, family lounge, spa room, study, scullery, wine hall, washroom; shades and bronzes in the great room), roof.py (plant bay, ribs, shaded deck). Shared furniture: furn.py (`floor(part, y)`, `@stands`). `laPhPaint2` colours are as written; the older ones come out darker (left so: sheet 1).
- **His bed** is upstairs (`laPhSpots` toBed, byBed, inBed, bedYaw); the old bedroom and bath are only built without the kit. The sleep in the new bed was NOT played.
- **Uses** (js/lapenthouseuse.js): 18 of them over one net of ways; a visit takes two others each time (`laPhPick`, `state.la.phRound`). All 18 reached and begun in the play, no jump; the last ones of each run (wine, shaded deck) were cut off by the run's end. Hands, median distance: rails, piano, table, bar, wardrobe 3.4 cm; study, scullery, book, basin 6 to 7; guest bed 12, telescope 15, switchboard 18: those three want nearer points.
- **From the street** one plain shape stands for it (`laPhFar`, five drawings): compared at plaza and street, day and night; the pool's light at night was missing and is put back, NOT looked at again.
- **Files:** models 9.8 MB (17.5 before `slim.mjs`, 7.2 before this machine). LA waits 12 s at most for its kits, then builds the old room.
- **Run:** affected tests against f5ea2a56: 51 files passed; build:site, build:web; smoke 174 models, 0 page errors, 0 local 4xx. New tests: la-penthouse-way, la-penthouse-use (every way 25 cm clear, hands on things, seats).

### Open, in this order
1. **Room list (BUG-728) does NOT work yet.** Written: `.claude/handoffs/la-penthouse/lapenthousevisit.js` (to go to js/ and into laloader.js and build-lib.mjs once the visit code is on this branch; tests/guard-names refuses it before). Tried on a scratch join with trial/update4c (its side taken in 8 conflicts): the list opened on the Workshop because `laWorld.penthouse` was missing there though the kit was loaded. Cause not found: look for "LA build" in the console. `visitlist.js` is the play for it.
2. **Not played:** his own choice for the pad (sunset, day visit; asked for by the coordinator), a whole visit with two rooms, sleep upstairs, the films on both screens after their cure, the softer lamp in the small rooms (`laPhLevels`), the ladder.
3. **By chat:** each use has `ask`, and `state.la.phWish` is read by the visit; nothing sets it yet.
4. No watering of the roof's plants, no carrying of a bottle to the table, no cooking; he swims upright still.
5. **Sheet 2** (`rooms.py` takes every room; names in its V), the drawing's angle beside the drawing, then old saves, ways to the lobby, buying.
6. Frame time: see below; Medium and the rooms themselves are not measured.

### Tools, new
- `rooms.py <port> <out> <hours> [names]` every room; `way.js`, `uses.js` (`__USES__` = the list), `visitlist.js`: put behind the first 13 lines of outside.js (`sed '/^\/\/ his terrace/,$d' outside.js`) for `play-check --do`. Blender: about 5 s a file, `PYTHONPATH=<numpy>`; out() slims by itself.
- play-check deletes its single pictures at the end unless `--big`.

### Frame time from the ground, 13:00 (software GL, compare only; one build, `VARS=vars-far.json`, 5 rounds, alone on the machine)
| | now (plain shape) | all of it drawn | no penthouse at all |
|---|---|---|---|
| High, street | 1003.5 ms, 298 drawings | +6.3 %, 500 | -10.1 %, 292 |
| Low, street | 436.7 ms, 244 | +16.4 %, 434 | -7.4 %, 238 |
| Low, plaza | 408.9 ms, 236 | +26.2 %, 426 | -3.1 %, 230 |

High at the plaza: cut off by my time limit, NOT measured. Against the build before (aca1c9bf, with the old glass room): NOT measured, that page drew 23 things, it never got into the city; so "no place slower than live" is NOT proven. The six drawings left still cost 3 to 10 %: its solid shape has 32,000 triangles (drop what is hidden inside, no shadow from small parts).

## State after LA penthouse #4 (2026-12-30): points 1 to 3 and 5 of the brief done, point 4 all but the ladder; NOT live
Sheet 1 for Jeremiah: `la-penthouse/sheet-1.jpg` (not shown to him by me; `sheet1.py`). The way up and the rooms are only PLANNED: `.claude/plans/la-penthouse-upstairs.md`, sizes and places worked out. **Build from there next.**
- **Seen in pictures:** tiles clear from the deck; travertine cloudy with pores; Calacatta Viola book-matched (own pictures: tools/blender/penthouse/textures.py viola, arabescato, venetian, travertine); Venetian plaster; book spines; tie holes; the pit's sides lit; the pale slab was the spa's bare concrete behind the pool's clear end wall (tiled now); the sun spot in Tower A's glass gone (js/lafacade.js: the sky picture's own sun counts little); the ceiling lamp no longer lights the drum and windbreak through the roof.
- **Daylight and ceiling light indoors** are worked out in `laPhWarm` (js/lapenthouselook.js) for all in `LA_PH_INDOORS`; the great room was near black by day.
- **Shadows up there:** the sun's shadow box was centred on the street, so the penthouse lay outside it. `laShadowHeight` (js/lapenthouserooms.js; same line in js/realism.js as fix/la-helicopter, whose own copy in js/laheli.js must go when the two are joined, they were told). By night the box is kept away: those lookups cost a sixth of a frame.
- **Hand on the rail:** `laPhRail`; played at 11:00, Low: 0.8 to 1.2 cm from the pool's rail down and up, the spa's 2.4 cm (its upper end is 10 cm out of his reach for a moment). After his swim he sits in the spa. The one jump counted is the check's own setting down at the lobby door. 0 page errors.
- **Frame time** (`la-penthouse/cost.cjs`, software GL, compare only; alone on the machine), against 211eb69c: High -20.0 % over seven places, Medium -6.4 %, Low -0.4 % (worst single: Low flames +4.9 %, noise 7.1). Against aca1c9bf, without the penthouse, from the street by day: High street -3.6 %, plaza +18.5 %; Low +13.2 % and +16.8 % after the deck's things are no longer drawn from below. That is the building itself (about 85 more drawings), NOT cured further.
- **Run:** affected tests against 211eb69c: one fails, `graphics-level-names` on scripts/cam-cabs.cjs, and it fails the same on 211eb69c; both builds; smoke 174 models, 0 page errors, 0 local 4xx.

### Open, in this order
1. The ladder: he does not climb it yet (rails at z 14.3 and 14.8, x -4.42 to -5.06; model: `farmClimbPose`, `farmClimbHands` in js/farmbarnwork.js).
2. Points 6 and 7 after the plan; 8 (uses, room list BUG-728, sheet 2); 9 (old saves, ways to the lobby, buying, loading size: salon.glb 4.0 MB, shell.glb 1.7 MB, plus about 0.2 MB of new pictures).
3. Street cost by day, above. 4. He swims rather upright (seen in the play; the game's own swim, not looked into). Travertine at Low is the drawn stone, without clouds. Leather, bronze and zinc were only looked at in the room, not from close by.
### Tools, new
- `views.py`: names books, wall, tie; rooms are shown with the light he has in them. After a change of hour take one picture to throw away. DPR=2 for `up.sh`. `cost.cjs <siteA> <siteB> <level> [rounds]`, VARS=<json> switches one thing of the second build on and off. Two servers at once halve the pictures' time.

## State after LA penthouse #3 (2026-12-30), points 1 to 3 of Jeremiah's words built, his sheet NOT made yet
Pictures so far: `la-penthouse/pool-fire.jpg` (steps, tiles, ladder by day; pit, steps, hearth at 21:00).
- **New file js/lapenthouselook.js** (in LA_FILES and scripts/build-lib.mjs): everything worked out in P-frame metres on the graphics card. `laPhMosaic` (2.5 cm glass mosaic, grout, dark band at the waterline and step edges, bent by the waves, sun's ripples, lamps' light after dark), `laPhWater`, `laPhFlames` (LA_PH_FIRES: pit, bowl, hearth; looked through in 20 steps), `laPhWarm` (the fires' light on travertine, cushions, oak, rug, linen, viola, lava). No real lamp added. `laPhUniforms(W, floorY)` must know the floor's height: without it pool and fires counted from the street and showed nothing.
- **Pool (shell.py):** steps over the whole north end (0.9 m landing, four treads of 0.32, risers 0.25/0.27), one bent steel rail from the deck down along them, steel ladder at z 14.55, steps and rail in the spa. His way: `LA_PH_OUT.steps`.
- **Fire (shell.py, salon.py):** solid flames and logs are gone; trays with lava stones (`lava` in plib.py) and a gas pipe.
- **Textures:** own pictures travertine and sedum (tools/blender/penthouse/textures.py, python3 only); new FLOORS `herringbone` (shader KELO_FLOOR_HERRING), `travertine`, `sedum`; concrete is `castforms`; cushions have a piped seam (`pad` in plib.py).
- **Run:** affected tests against 211eb69c: 74 files picked, one test failed (step sounds of the new floors), cured, that file and three others then 38 of 38; the whole affected set was not run again after that. Played at 11:00: in by the steps, lengths, out by the steps, lounger, fire; 0 page errors, 1 jump counted (not looked into; the scene sets him at the lobby door by itself).

### NEXT, in this order
1. **Look at first:** the hearth's warm light on marble, oak and rug (added after the last picture, NOT seen); sofas and rug in the salon by day; flames at 17:00; the whole at Low.
2. **Hand on the rail** down and up the steps: NOT built, his hands do not touch it. Rail: x -5.6, z 4.42 to 5.9, 0.9 over the steps' edges; he walks at x -5.95. The ladder is not used by him, nor the spa.
3. **Not touched yet from point 3:** plaster, bronze, zinc, book spines, leather, the marble's veins (thin black lines at night, look made up from 1 m), concrete's tie holes. The pit's table shows black sides at night (no light reaches them).
4. **Point 4, not begun:** the sun spot in Tower A's glass (seen again at 13:00, view `towerA`), its panes and rooms; the ceiling lamp on the roof's windbreak at night.
5. **Point 5, the sheet;** then 6 (upper floor, stair, uses, room list BUG-728) and 7 (frame times, saves, ways, buying, both builds, smoke). NO frame time has been measured: the flames' and the mosaic's shaders are new cost, measure them close up first.
6. salon.glb grew from 3.1 to 4.0 MB and shell.glb from 0.9 to 1.7 MB (seams, stones): fewer stones or flat undersides if loading suffers.

### Tools, changed
- `bash .claude/handoffs/la-penthouse/up.sh _site <port>` (about 50 s; two at once is fine), `views.py` has new names: steps, ladder, spa, tiles, fire1, fire2, oak, stone, sedum, towerA, hearth1. `grid.py out.jpg 640 a.jpg b.jpg ...` puts them on one picture.
- Affected tests: `npm run test:affected -- 211eb69c` (this clone finds no merge base with main); 50 s.

## State after LA penthouse #2 (2026-12-30)
- **Height, done:** the old roof edge was measured at 64.988 u. One whole storey (6.0625 u) went from Tower B's body (`LA_TOWER_B` in js/ladowntown.js); the new roof edge lies at 64.988 u. Test: tests/la-penthouse-model.test.js.
- **Which way:** decided by Jeremiah on which-way.jpg: "West" (told by the coordinator): exactly as drawn, pool west, fire pit south. `LA_PH_AT`, `laPhXZ` in js/lapenthouserooms.js; the turned way's code is out. The lift stands where it always stood; the lobby door too.
- **In the game:** js/lapenthouserooms.js loads three models (shell, terrace, salon: tools/blender/penthouse/*.py) with the other kits; if one of them fails the old glass room stands on the tower as before (seen working).
- **Outside:** terraces, pool with underwater lamps, spa, fire pit, loungers, tub chairs, armchairs, pots, LA's dry plants, three trees, sliding doors that open for him (W.phDoors).
- **Great room:** chimney with book-matched marble, piano, both seating groups, dining for 14, bookcases on both levels, spiral stair, kitchen with island, wine room. The old bedroom and bathroom still stand behind it on level 1 and are used; the old study is gone.
- **What he does there** (`laPhOutside`, `LA_PH_OUT`): swims in the pool if he can swim, a lounger by day, the fire from five on, nothing in the rain. New clip `lounge` (js/kelo-clips.js); `indoorTrip.pool` = the water's height (js/pastimes.js, js/animations.js).

## (done or moved up, see above) Jeremiah on which-way.jpg: "the pool needs to have tiles and ladders or stairs, the fire should look real. Improve textures"
1. **Pool:** glass mosaic of about 2.5 cm with grout, a darker band at the waterline, uneven tones; moving water that bends them, light ripples on the floor by day. Today: 0.3 m ceramic tiles, steps at the north end with one handrail, four round lamps in the deck's wall. Missing: broad tiled steps well seen from the deck, a steel ladder at the deep end, steps in the spa; he goes in and out by them with a hand on the rail.
2. **Fire:** the flames are solid shapes that do not move (shell.py `flame`, salon.py hearth). Take the game's real fire (beach fire, forge): low gas flames in a row over dark lava stones, moving, blue at the foot, flickering warm light on the seats; the bowl and the salon's hearth too. Same at every level, no slower frame.
3. **Textures,** from 1 m and from 20 m, day, evening, night, High and Low: travertine and plaster are now one smooth cast surface (`evenplaster`, js/surfaces.js) in different colours, without pores or joints; concrete without board and tie marks; the oak is plank, the sheet says fumed oak in HERRINGBONE and it looks flat orange from afar; sedum is a flat green under the plants; cushions have no seams; glass has no edge.
4. **Tower A's wall** before the pool (8.4 m): no blown-out sun spot in its glass, real panes and rooms. The spot is there today (seen at 13:00 from the deck).
5. Then his sheet: pool close (steps, ladder, tiles) by day and evening, fire by evening and night, materials close up, before and now.

## NOT done
1. **Upper floor:** master wing, bath, dressing, lounge, guest suites: only the bare floor, the library's edge and its books are there. He does not walk the spiral stair yet (treads: shell of `stair` in salon.py, 22 risers of 0.1727, 300 degrees round (11.8, 12.4)).
2. **BUG-728:** no list of rooms to pick for viewing yet. No use yet for the piano, library, dining table, wine room, stools, tub chairs, spa.
3. The old bedroom and bath are game-code furniture, not Blender; level 1's family lounge, second bar, spa room and lift lobby are missing.
4. **Not measured:** frame times against the base at any level. **Not run:** old saves, `npm run smoke`, Low and High with him in it, his way to the lobby door from plaza, kerb and station, on foot and by Kuber, a save with him in or before the tower, buying it (viewing) in the new rooms, the Workshop-like floors view.
5. Seen, still different from the drawing: paintings and marble are drawn by the game; solar shades missing; the balcony niche in the tower's face missing; by day the ceiling looks dark when the lens is in the room without him; at night the ceiling lamp still catches the glass windbreak on the roof through the slab.

## Run on this layout (west)
- tests/la-penthouse-model.test.js 17 of 17 (sizes, height, lift, his ways at least 0.3 m clear of all furniture). Affected tests: 187 file(s) passed (base aca1c9bf).
- His visit played at 11:00: lift up, bed, coffee, sofa, lounger, lift down; the clock ended as he walked out through the lobby, 0 page errors. On the turned layout, same code: lengths of the pool, lounger, fire, 0 page errors; the swim and the fire were not played again after the switch.
- Sheet: `la-penthouse/shell-sheet.jpg` (drawing beside the game, cut open, day, evening, night).

## Tools
- Blender: `pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:`, unzip, `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=<dir> LOOK=<dir> blender -b --python tools/blender/penthouse/<shell|terrace|salon>.py` (3 s, 5 s, 30 s with pictures).
- Pictures: `TMPDIR=<dir> la-penthouse/up.sh _site <port>` (about 55 s; the plain repo cannot be served, its page asks a CDN), then `views.py <port> W <outdir> <hours> <names> [cut]`; `cut` takes roof and glass away. After a night picture ask for the day's in a call of its own: the sky needs some seconds.
- His visit: `node scripts/play-check.cjs --out <dir> --game 480 --every 20 --do la-penthouse/visit.js`; pool, lounger, fire: `outside.js` with `--game 620 --hour 11`. Both need `await laKitsReady()` before `enter`, or he gets the old room.
