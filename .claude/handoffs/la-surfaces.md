## START HERE: LA surfaces #7 (2026-12-30), branch fix/la-surfaces5 (from fix/la-surfaces4 e5b6b31f4)
**Done** (sheet 5's list)
- **Walls** (js/look.js lookWeatherMaterial): render, stone, brick and concrete weather by a soft noise, no square patches and no straight streaks; boards keep theirs by the board. Home compared at 13 h (town, farm, house, north 1): brightness 91.6/92.5, 207.8/207.6, the other two the same. Stucco picture laid 1 x 6.
- **Street kit**: `tools/blender/buildings/la_street_kit.py` -> la-kit/street.glb (294 KB), put out by `laPatioSet` in js/lapatio.js (`piece`, `pieces`, `shapes`, `done`): cash machine (keys where laAtm puts his hand), string lights' posts and bulbs, boulevard lamps, benches, bins, bicycle stands, bank columns, cornice, windows, towels, the arcade's crane machines, air hockey, rolling lanes. kb.finish has `smooth` and `uvs` now.
- **Bank**: portico, dentils, tall bronze windows, panels of cast stone, steps he can stand on whole.
- **Surf shop and beach**: real boards (laBoardUp) and tees on hangers from laGarmentStock, front in weathered cedar; parasols of the kit on the sand; sand less yellow-green.
- **Planters**: `la_garden.py`, `la_garden_leaves.py` -> garden.glb (42 KB), la_garden_leaves.webp (154 KB): agave, lavender, dusty miller, pittosporum, one drawing (laGardenPlants, js/laland.js).
- **Arcade** (`laArcadeRest`, js/lacoast.js): 90 cabinets with game pictures, carpet, light tubes, prizes. His aisles are kept clear (test).
- **Rain**: palms throw only a dim shadow in it (shadowSoftness, js/realism.js); at home too.
- `laSeenNear` (js/lacoast.js): small goods are drawn only from near.
- **Trap found**: `matrix.toArray()` without a list, once, makes three.js's own toArray (every bone, every frame) some 0.4 ms a frame slower. Use `matrix.elements.slice()`.
- `scripts/la-sheet.py` makes the sheet from two open la-live.cjs.
- **Frames** against trial/update4c 50a6c5b76 (perf-same, 200 frames, one browser of each, both orders, mean; one run is good to some 3 %; drawing on the card left out): High street +0.3 %, beach 0; Medium street +1.6 %, beach -2.2 %; Low street +0.3 %, beach -0.4 %. Triangles High level, Low 1051k -> 938k (street). After these runs only two colours of the kit were changed.
- **Loading**: three new files, 492 KB. Saves from main 5a82af394, at home and in LA: 0 page errors, the compared state the same. Smoke 174 models, 0 page errors, both builds made.
- **Used live** (`scripts/la-use.cjs`, he is set down a few metres off): his palm comes within 10 cm of the cash machine's keys (6 cm to the old screen on live); in the arcade he walks to a cabinet and plays. The arcade visit's end was not waited for.
- **Seen**: High all; Medium and Low by day; both in falling rain. Rain on Low and Medium was seen before the dim shadows went in; the panes in the rain only in passing.
- **Not looked at**: painted metal very close, the arcade by night, the new things at night.
**Still wrong**: on High the bank's step fronts are dark and veined in the shade; the people's plain bodies stand out more now (LA days'); planters on the boulevard are small from afar.
**Not mine**: the grey clouds with a dark core are the home's sky (js/realism.js buildRealisticClouds, updateCloudLight: undersides at 0.78 and shade colour over a bright sky): not touched.

## LA surfaces #6 (2026-12-30), branch fix/la-surfaces4 (fix/la-surfaces3 aca1c9bf6 + trial/update4c 238318227)
**Done**
- **Join** 178b36848. The night photo's lamps: `nightSky` (js/realism.js) stays, the trial's envNightTop is gone. A palm that fades before the lens leaves the row drawn by distance too (`laSpread` watches the row's version). Not seen in play: that fading palm.
- **Shade** (`LA_SHADE`, js/realism.js): added to the one hemisphere light by day in LA, so it costs nothing; none by night, none while he or the lens is in a room (fades over 1.7 s). Grey card, level, part of the full sun (`scripts/la-shade.cjs`, needs la-live): 13:00 winter 9/16/23 % -> 20/25/30 %; summer 9:03 7/14/21 -> 19/23/28 %, 13:00 0/9/13 -> 16/20/23 %. At 9:00 and 17:00 in winter the shade already had 60 to 90 % of the low sun. fix/la-studio2's `laBounceLit` adds the ground's light a second time on the lot's walls: at that join take it out or set its LA_BOUNCE_GROUND to 0, then look.
- **Lime band**: the whole foot of the hills up to 8 u was lawn green (js/lamap.js laGroundGeometrySteps); now dry land.
- **Patio kit**: `js/lapatio.js`, `tools/blender/buildings/la_patio_kit.py` -> la-kit/patio.glb (78 KB): parasols, bistro chairs, awnings at ice cream, stalls, surf shop, cafe. Two drawings a place, colours on the corners, sun shines through the cloth.
- **Painted walls**: `laPaintWall`, `laWallUVs` (js/lamap.js): fine stucco beige_wall_002 (a 4:1 strip, repeat 1 x 4) at real size; they had the home's rough plaster at twice its size. Small things are plain paint, gloss or matt only: another roughness is another draw (js/twins.js), that cost 4 % on High until it was cured.
- The bank's doors; shop floors 2 cm inside their walls (they shone through at the foot).
- Loading: +78 KB kit, +69 KB stucco, -79 KB (beige_wall_001 is gone).
**Still wrong, seen on sheet 5** (`.claude/handoffs/la-surfaces-sheet-5.jpg`)
1. Near by, the stucco's grain is drawn out upwards, like rain on the wall (its relief is about 1.6 times longer in height: try repeat 1 x 6), and faint square streaks stand on shaded walls (the weathering in js/look.js lookWeatherMaterial).
2. The ATM is a black block with a green square; the string lights' posts are thick black poles; the bulbs have corners when near.
3. The three foam boards before the surf shop are capsules, its rail of tees a row of flat boards.
4. Sand under the pier is greenish. Sand umbrellas on the beach (js/lacoast.js) are still cones: the kit's parasol fits.
5. White columns and trims of the bank are quite plain.
**Not looked at**: Medium at all; wet on Low and Medium and in falling rain; arcade inside; painted metal close. Low: looked at by day only, timed before the last change (the roughness classes).

## Older list (coordinator, before LA surfaces #6)
1. The studio lot's outsides (stage walls, pipes, lamps, casting offices, gate) are LA studio #6's (fix/la-studio2, merges 7bb357b5a). The stages' painted names (`laWallPaint`, js/lastudio.js) were done here after 7bb357b5a: theirs to take or replace.
2. Go on with point 7 outside the lot (list under "After READY 3", NOT looked at close), then the wet on Low and Medium and in falling rain.
3. Then the join with fix/la-station 75174352 (conflicts js/lacity.js, .gitignore; and `LA_TRACKS` and the plants' keep-out beside its hill), looking at fix/la-days2 fd8b875's shadow lines (Sunset Threads, Bright Byte at 10:00). `laTownJoin` joins `castWall` too: look at the new tunnel with it.
4. Frame times again at the end (last ones: READY 3).

# LA surfaces #1 (2026-12-30), branch fix/la-surfaces (from fix/la-sun 92f3a6297: update 4 plus the cured sun). NOT live. No PR, no AI lines
BUG-732 (roofs, land, concrete), BUG-735 (hard far shadows). Plan: `.claude/plans/la-surfaces.md` on main.

## Done (roofs, land, palms)
- **Roofs**: `js/laroofs.js`. `laFlatRoof(parent, {x0,x1,z0,z1,y,up,wall,deck})` lays roofing, parapet, metal coping, drains, vents; `laRoofUnits` puts packaged units with their gas and power lines; `laPolRooftopUnits` hands over to it. Used by every shop shell, towers C, D and the office tower, bank, cafe (timber eaves, mineral roofing), the plain massings.
- **Kit**: `assets/models/la-kit/roof.glb` from `tools/blender/buildings/la_roof_kit.py`.
- **Materials by name** (`laMaterials()`): `concrete` = `concreteDark` (cast concrete, one material: fewer draws), `castWall` (form joints 2.4 x 1.2 m: retaining walls, portals), `roofDeck` (membrane), `roofCap` (mineral cap sheet), `roofGravel`, `roofSkin`, `coping`, `roofGalv`, `roofCase`, `roofDark`, `roofDome`. The floor kinds `cast`, `castforms`, `membrane`, `capsheet` are in js/floors.js, `castconcrete` in js/surfaces.js. The stained wall's photo (concrete_wall_003) is used nowhere in LA.
- **Land**: `js/laland.js`. `laLandRise` lifts the ground only beyond x 440, z 330, z -560 (LA-local); one far mesh `la-ground-land` out to 1750; tracks where the streets end; plants in groups, instanced in squares of 260 (`assets/models/la-kit/scrub.glb`, `tools/blender/nature/la_scrub.py`). Straw patches are in js/lalook.js laLookTerrainMaterial.
- Both kits are waited for (at most 12 s) before the town is built: `laKitsReady`, js/latrip.js.
- **Palm trunks**: fibrous grey-brown (js/lacity.js laPalmTrunkTexture).
- Pictures: `scripts/la-still.cjs` (from fix/la-station, now waits for the kits). Tests: `tests/la-surfaces.test.js`.
- Blender's exporter needs numpy for Python 3.12: `pip install --target <dir> --python-version 3.12 --only-binary=:all: 'numpy<2.3'`, then PYTHONPATH=<dir>.
- Colours: ColorManagement is off here. A glTF's vertex colours are linear, the game's shaders want screen colours: `laVertexColoursAsHere`.

## For the join with fix/la-station
That branch takes the rail cutting away and builds a tunnel hill, so here the cutting only got the right concrete (`castWall`), no new shape. Conflicts to expect: js/lamap.js (laBuildStation gone there), js/latrip.js (both wait for models before the build), js/laloader.js and scripts/build-lib.mjs (file lists). `LA_TRACKS` in js/laland.js and the plants' keep-out over the tunnel (x 330 to 404, z under 392) must be looked at beside the new hill (x 289 to 445, z 284 to 519).

## READY 1 (LA surfaces #2, 2026-12-30), measured against 92f3a6297
- **Time to build** (before the last small changes to the roofs' grey and the plants' squares) (`node scripts/la-build-time.cjs <before> <now> 6 high`, in turns, alone): 1085 -> 978 ms; longest step 25 -> 27 ms (the noise is that big). Cause: every small box was copied three times by the joining; now written straight into the joined mesh (js/latrain.js laWriteShape), a box is a copy of one box (laBoxShape). The children's list must stay the SAME array (js/matrixfast.js holds on to it; a new one cost 12 % of every frame).
- **The real trip** (`la-entry-probe.cjs --there-only --nodraw --graphics high --size 160x90`, two each, in turns): LA ready after 11.8 -> 10.8 s. Without --nodraw it ends "not in LA": the software drawing here takes longer than its 90 s.
- **Frames** (perf-same, 2 copies; 3 do not fit in memory here): High street -1.4 % (+/- 2.3), High beach +1.1 % (+/- 1.5), Low street -2.4 % (+/- 2.2), Low beach -1.3 % (+/- 3.3): level. One run and the next differ by some 3 %. scripts/perf-same.cjs built LA without waiting for its models: the frame times of LA surfaces #1 had no plants and no roof units in them; corrected. Medium: pictures only. Draws High 477 -> 486 (street), 546 -> 578 (beach); triangles sent 1116k -> 1503k, 1140k -> 1752k: the drawing itself is left out here, a real graphics card is NOT measured.
- **Seen**: 13:00, 17:18, 9:00 (the land), wet (forced wetness, no falling rain), Medium, Low. Old saves from 92f3a6297, at home and in LA (also before those last changes): 0 page errors, progress intact (a save from main: not tried). Affected tests: 69 files passed. build:web made, smoke 174 models, 0 page errors. The full suite: at the join.
- **Done**: the cutting's floor was taken for wet beach (kLake in js/lalook.js, now only the beach); no teeth through its wall (laCuttingAt as wide where the line bends); earth, plants and tracks soak the rain up, no mirror; Low's ground shows no rows. Plants on leaf cards (`tools/blender/nature/la_scrub_leaves.py` paints the sprigs, `la_scrub.py` the kit) in groups with dry grass. Palms: `tools/blender/nature/palms.py`, split fans, grey-brown skirt.
- **The orange roof edge in the evening**: with the sun off it is nearly as orange: the light of the evening sky, no lamp and no glow.
- The plants keep off the tunnel hill (x 285 to 449, z 280 to 523) once LA_RAIL_Y > 0, as on fix/la-station; not run together with that branch.

## LA surfaces #3 (2026-12-30), branch fix/la-surfaces2 (from 29c0e9b62)
- **BUG-741, cured** here and alone for live on fix/la-late-pictures 33f04691 (from main). `js/picturestandins.js`: until a file is there its picture is one point of its own average colour (table made by `scripts/picture-means.py`; run it after adding a picture, `tests/picture-standins.test.js` checks), no shader made anew when it comes; a failed download is asked for again after 1.5, 6, 20 and 60 s; `laPicturesAhead` (js/lamap.js) fetches LA's files as he sets off; laFirstDraw waits for those on their way, 12 s after building began at most. Probe with the real trip: `scripts/la-late.cjs` (--delay, --kbps, --fail, --fails). NOT on the live branch, because that brush is not live: the brush's leaf picture was left out for good when it came after 12 s (white cards all over the land); it is now in the material from the start.
- **Triangles** (`node scripts/la-tris.cjs <site> high`; counted, no real card): street base 92f3a6297 1113k, before this 1550k, now 981k; beach 1145k, 1844k, 978k. `laSpread` (js/laland.js): palms, sage, buckwheat, oaks near whole, far in `*_far` shapes (tools/blender/nature), only those whose shadow reaches the shadow picture cast one. Oaks and palms keep their full mesh in the scene for js/solid.js, drawn with a count of 0.
- **Streets, squares, lot**: `js/lapaving.js` (new LA module). Marks are squares of one painted picture (`LA_MARKS`), all one drawing. Worn road paint is `M.paint` and `M.lineYellow` (M.yellow stays for bollards). Medians: crushed stone and dry plants. Planters: cast concrete, soil, dusty green (js/naturemodels.js). js/floors.js: sealed cracks are 6 cm wide everywhere, at home too.
- **BUG-735**: `shadowSoftness` (js/realism.js): paler and wider-edged at a low sun, faint by the moon, full in rooms (skinIndoors). It works at home too: looked at in LA only. With the lens in a room and Kelo elsewhere the pale shadow still lets light through the walls: not looked at.
- scripts/affected-tests.mjs finds no merge base in this shallow clone and then picks 0 tests: give it the sha, `node scripts/affected-tests.mjs 29c0e9b629`.

## READY 2, measured against 92f3a6297
- Frames (perf-same, 200 frames, 2 copies, drawing left out): High street +1.2 % (+/- 1.3), beach +0.4 % (+/- 0.9); Medium street -0.5 % (+/- 1.1), beach -1.1 % (+/- 0.7). Draws up 16 to 26. Longest frame on High 37 -> 54 ms in the street, 44 -> 54 at the beach (one run each, cause not looked for). Low: not timed.
- Building LA (5 each, in turns): 1608 -> 1445 ms, longest step 48 -> 42.
- Saves made on main b055e1b's line (origin/main bf6a6da9), at home and in LA, load: 0 page errors, the compared state the same. Smoke 174 models, 0 page errors; both builds made.
- Affected tests against 29c0e9b62: 4301 of 4302. The one, "every script that sets the level itself asks too", names scripts/cam-cabs.cjs and fails at 29c0e9b62 too. Full suite: at the join.
- Sheet: `.claude/handoffs/la-surfaces-sheet-3.jpg`, before (92f3a6297) beside now; not yet shown to Jeremiah. Seen flaw: on the backlot the yellow line runs through the first crossing.

## LA surfaces #4 (2026-12-30), branch fix/la-surfaces3 (from f0d6c672). NOT READY: Low is slower than 92f3a6297, see below
- **Home** (`scripts/home-hours.cjs`; High, 13, 17, 19, 22 h; town, road, farm, house, Workshop 1 and 2, north 1): found one flaw: with the lens in a room and Kelo elsewhere the pale moon shadow let the moon in through the walls (north 1 at 22 h: mean brightness 28 -> 35). Cured: a shadow is pale only where it is thrown from 24 to 60 units off (LOOK_SHADOW_FAR, js/look.js), and in full whenever the lens or he is in a known room (shadowIndoors, js/realism.js). Now 28.6 against 28.1 at 92f3a6297. Home nights are brighter than on main because of update 4's own LOOK.dark (92f3a6297 has it), not of this lane. Home roads by day and 19 h: no difference seen; no stretch with a sealed crack was in the picture.
- **Longest frame**: no fault of the game: the browser compiles the drawing code in the first 20 or so drawn frames, in both builds (42 to 49 ms). After 600 frames: 26 (92f3a6297) and 24 ms; perf-same now waits that long in LA, WORST=1 names the longest frames, `scripts/la-long-frames.cjs` says what runs in them.
- **Backlot's yellow line** stops at its crossings; the lot's road lies 1.4 cm over the lot (from afar its edge was torn). **Smudge on the gate's beam**: a palm crown's shadow at 13 h, gone at 17:24: stays.
- **Plants**: hills, land, medians and all palms are planted once at the end (laPlantAll, js/laland.js).
- **Towers**: js/lafacade.js: rooms behind every pane worked out in the shader, blinds, lights by night; the ground floors of C and D too; truss bridges (laSkyBridge). **Backlot**: eight Blender fronts, js/lasetfronts.js, `tools/blender/buildings/la_set_fronts.py`, 38.9k triangles, 1.2 MB, waited for with the other kits. **Promenade planters**: the kit's sage and grasses.
- `scripts/la-live.cjs` keeps LA open: 2 to 3 s a picture.

### Measured against 92f3a6297 (one browser of each, so within some 3 %)
| | time | draws | triangles |
|---|---|---|---|
| High street | +1.9 % | 469 -> 475 | 1111k -> 1049k |
| High beach | +0.3 % | 543 -> 566 | 1132k -> 1075k |
| Low street | **+3.3 %** | 364 -> 383 | 1073k -> 910k |
| Low beach | **+5.3 %** | 410 -> 450 | 1067k -> 898k |

The drawing on the card is left out; the towers' shader costs the card more and was not measured. Medium: neither timed nor looked at. After these timings only the road's height, the marks on it and the panes' light were changed.
- Affected tests against f0d6c672: all pass but "every script that sets the level itself asks too" (cam-cabs.cjs, failed before too); then tests/la-set-fronts.test.js was added (4 of 4). Not run again after the last changes, but for the tests named in the last commit. Site and web build made, smoke 174 models, 0 page errors (before the last changes; the site build again after them).
- NOT done: saves from main; the entry's time as a whole (la-build-time ran, its totals were not read); LA by night with the changed shadows by the station's palms (BUG-735's own place); the fronts' plain boxes walked into by him.

## Still to do
0. **Low's draws** (needed for READY): 19 more in the street, 40 at the beach. By `cast` (8 and 13), `membrane` (6 and 8), the painted coping (2 and 7): each is one mesh a building; joined over the town they would be a few. Mind roofs that hide when he is inside, and js/solid.js (wide things).
1. A bright spot in the panes at night (sheet, base-21 on the right, towers-21 in the middle; not in the old towers at the first place). It is no direct light: with directSpecular at 0 it is still there. Not looked into: the picture of the sky they mirror (scene.environment), or a lamp's own halo.
2. Not yet looked at close by day, evening and night: stucco, brick, wood, metal, awnings, sand and sea edge, pier, boardwalk, park. Seen by day from the street only: nothing broken; the studio's stage walls and offices are large plain yellow and grey faces; the plaza's round shrubs are faceted.
3. Wet, BUG-732's rest: js/matterstate.js (not begun); the new marks, lines, fronts and panes in the wet.

Sheet 4, before (92f3a6297) beside now, not yet shown to Jeremiah: `.claude/handoffs/la-surfaces-sheet-4.jpg`.

Sheet, before beside now at 13:00 and 17:18: `.claude/handoffs/la-surfaces-sheet-2.jpg` (replaces sheet 1; not yet shown to Jeremiah). Views and hours: 1 roofs [120,60,40 to 60,0,-30, 50], 2 street [300,22,190 to 225,5,155, 45], 3 land [300,25,220 to 330,0,520, 60], 4 cutting [345,9,190 to 362,-4,284, 55].

## READY 3 (LA surfaces #5, 2026-12-30), branch fix/la-surfaces3, with fix/la-studio d027969f merged in
- **Bright spots in panes at night**: street lamps in the night photo itself (`moonless_golf`, up to 10880 over a sky of 0.02 to 0.4), mirrored by everything smooth, at home too. Taken out where the photos are mixed (`nightSky`, js/realism.js), their light given back to the whole sky: home at 22 h is as bright as before (47.8/47.4, 61.9/62, 28.6/27.7).
- **Low's draws**: `laTownJoin` (js/latrain.js): cast concrete, cast walls and membrane are drawn once for the west and once for the east of the town. The houses' own pieces stay in the scene for js/solid.js, the follow camera and rays; one that is hidden, faded, moved, dressed anew or gone draws itself again in the same frame (`laTownJoinFrame`, called by renderWorld). Compared by pixels: 0 to 477 differ, at edges. Not joined: roof units and steel (100k triangles for 7 draws). `KELO_TOWN_JOIN_OFF` turns it off.
- **Fronts**: saloon, coffee house, palace are the studio's film sets (js/lastudiolot.js); the Blender fronts are five now (0.8 MB). What stands out from them under 1.9 m is in his way, from the model's own triangles (`laSetStandsOut`). Kelo walked: no front crossed, both rows passed end to end, plaza to backlot reached. Walked before the merge; the film sets' own solidity is LA studio's.
- **Small things**: repairs paler and worn; trunks of loose fibres; old sealed cracks dull (one was a white line toward the sun); the searchlight on Stage 2 is a soft beam (js/map-realism-30.js); the theatre stood in its own shade because it looks north, that was right.
- **BUG-748**: surfaceFitFrame measured before three.js had placed the thing. Now placed first; test in tests/surfaces.test.js fails without it. NOT put on a live branch.
- **Saves from main** (origin/main of today), at home and in LA: 0 page errors, the compared state the same (before the merge of la-studio). The station's palms at 17:24 and 21 h: no hard patches.

### Against 92f3a6297 (perf-same, drawing on the card left out; mean of both orders, Medium 2 copies)
| | street | beach | draws street, beach | triangles street, beach |
|---|---|---|---|---|
| Low | -1.2 % | +0.4 % | 364 -> 380, 410 -> 456 | 1073k -> 903k, 1067k -> 1077k |
| Medium | +0.2 % (+/- 1.2) | +0.1 % (+/- 1.7) | 438 -> 447, 541 -> 564 | 1110k -> 1092k, 1125k -> 1271k |
| High | -0.6 % | +1.8 % | 468 -> 476, 547 -> 582 | 1111k -> 1099k, 1136k -> 1292k |

Low and High are one copy per order, so good to some 3 %. Low still has 16 and 46 more draws; the time is level. The film sets are in these numbers (before them: Low beach 437 draws, 912k). An earlier Medium pair with one copy said +7 % and -0.2 %: noise. Building LA: 924 -> 860 ms (4 each), longest step 23 -> 29.
- Affected tests against f0d6c672 (452 files): all pass but the old one about scripts/cam-cabs.cjs. Both builds made, smoke 174 models, 0 page errors.
- **Trial join with fix/smooth-play4 09cd03ae9** (made before the merge of la-studio, not pushed): two conflicts. js/shaderwarm.js: keep `pictureArrived(texture)` as first line of shaderWarmHandOver and `pictureStandIn(...)` before `came`, everything else theirs. scripts/perf-same.cjs: theirs. 26 tests pass; the real trip with every cc0 picture failing twice: none missing when the black lifts; 16 s late: only the surf's foam still missing.
- fix/la-days2 fd8b875 also touches the shadow's box in LA rooms (laShadowRoom): at the join check Sunset Threads and Bright Byte at 10:00.

## After READY 3 (LA surfaces #5): points 7 and 8, part done
- **Wet** (point 8): `MATTER.soaked` (js/matterstate.js): what soaks water up keeps 78 % of its roughness and only darkens; paint, metal and smooth floors mirror as before. `matterWets()`: where the shaders wet things, LA's own table (js/lalook.js LA_LOOK_WET), the home roads (js/realism.js) and the ground (js/look.js, js/weather.js) no longer make them smoother on top; Low keeps the table, now 0.7 and up. Puddles, all three kinds: `puddleOutline` (js/weather.js), an uneven soft edge of their own; Main Street's stay after the rain and dry with the ground. Seen wet with the sun out on High: LA street, lot, lane, park at 16:48, home town, path, field, house in rain at 17 h. NOT seen: Low and Medium in the wet, the towers' panes in falling rain. tests/wet-ground.test.js.
- **Materials** (point 7), High, 13 h and mostly 21 h: looked at Casa Luz, stage walls on three sides, boardwalk, beach, sea edge, pier deck, park, Pacific Surf, studio gate, back walls of cafe and bank. Cured: the park's lawn (neon by day, glowing by night), Casa Luz's tiles and arches (flat orange-red), the stages' names and numbers (glowing white plates, one across a pilaster: `laWallPaint`, js/lastudio.js). Nothing else broken was seen there.
- NOT looked at close: awnings, painted metal, the offices' front, ice cream, arcade, beach gear and bike shops, evening of all these. Known: plaza's round shrubs are faceted; the backlot's three plain stand-in fronts (blue, red, brown boxes) show from near when the lens gets there before the film set has loaded (js/lastudiolot.js, LA studio's).
- Fireflies fly over LA at night (js/ambience.js: LA counts as summer): not touched.
- No frame times were taken after READY 3; the changes are a few numbers in shaders and the puddles' outline.
- Tools: `scripts/la-live.cjs` for pictures; wet: eval `setInterval(()=>{wetShown=1},20)`; `await laStreetRooms(laWorld)` puts the film sets in.
- **Palm trunk's seam** (seen by the coordinator on sheet 4): on the last of the model's nine sides the picture ran back from 0.94 to 0.06: `natureRoundUV` (js/naturemodels.js), with a test; the scars are spread round the trunk. Looked at from two sides. The sheet still shows the old trunk.
