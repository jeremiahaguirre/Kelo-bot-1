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

## Still to do
1. Streets, pavements, squares, studio lot, planter soil (js/lacity.js laPavingDetail has joints, tyre wear and patches; the median hedges are too green). js/lastudio*.js are not ours.
2. BUG-735. 3. Wood, brick, stucco, metal, tower glass, sand, sea edge, pier, park; by day, dusk, night, wet.

Sheet, before beside now at 13:00 and 17:18: `.claude/handoffs/la-surfaces-sheet-2.jpg` (replaces sheet 1; not yet shown to Jeremiah). Views and hours: 1 roofs [120,60,40 to 60,0,-30, 50], 2 street [300,22,190 to 225,5,155, 45], 3 land [300,25,220 to 330,0,520, 60], 4 cutting [345,9,190 to 362,-4,284, 55].
