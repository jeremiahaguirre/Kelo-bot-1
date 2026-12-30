# LA surfaces #1 (2026-12-30), branch fix/la-surfaces (from fix/la-sun 92f3a6297: update 4 plus the cured sun). NOT live. No PR, no AI lines
BUG-732 (roofs, land, concrete), BUG-735 (hard far shadows). Plan: `.claude/plans/la-surfaces.md` on main.

## Done (roofs, land, palms; not READY, see "Measured")
- **Roofs**: `js/laroofs.js`. `laFlatRoof(parent, {x0,x1,z0,z1,y,up,wall,deck})` lays roofing, parapet, metal coping, drains, vents; `laRoofUnits` puts packaged units with their gas and power lines; `laPolRooftopUnits` hands over to it. Used by every shop shell, towers C, D and the office tower, bank, cafe (timber eaves, mineral roofing), the plain massings.
- **Kit**: `assets/models/la-kit/roof.glb` from `tools/blender/buildings/la_roof_kit.py`.
- **Materials by name** (`laMaterials()`): `concrete`, `concreteDark` (cast concrete), `castWall` (form joints 2.4 x 1.2 m: retaining walls, portals), `roofDeck` (membrane), `roofCap` (mineral cap sheet), `roofGravel`, `roofSkin`, `coping`, `roofGalv`, `roofCase`, `roofDark`, `roofDome`. The floor kinds `cast`, `castforms`, `membrane`, `capsheet` are in js/floors.js, `castconcrete` in js/surfaces.js. The stained wall's photo (concrete_wall_003) is used nowhere in LA.
- **Land**: `js/laland.js`. `laLandRise` lifts the ground only beyond x 440, z 330, z -560 (LA-local); one far mesh `la-ground-land` out to 1750; tracks where the streets end; plants in groups, instanced in squares of 260 (`assets/models/la-kit/scrub.glb`, `tools/blender/nature/la_scrub.py`). Straw patches are in js/lalook.js laLookTerrainMaterial.
- Both kits are waited for (at most 12 s) before the town is built: `laKitsReady`, js/latrip.js.
- **Palm trunks**: fibrous grey-brown (js/lacity.js laPalmTrunkTexture).
- Pictures: `scripts/la-still.cjs` (from fix/la-station, now waits for the kits). Tests: `tests/la-surfaces.test.js`.
- Blender's exporter needs numpy for Python 3.12: `pip install --target <dir> --python-version 3.12 --only-binary=:all: 'numpy<2.3'`, then PYTHONPATH=<dir>.
- Colours: ColorManagement is off here. A glTF's vertex colours are linear, the game's shaders want screen colours: `laVertexColoursAsHere`.

## For the join with fix/la-station
That branch takes the rail cutting away and builds a tunnel hill, so here the cutting only got the right concrete (`castWall`), no new shape. Conflicts to expect: js/lamap.js (laBuildStation gone there), js/latrip.js (both wait for models before the build), js/laloader.js and scripts/build-lib.mjs (file lists). `LA_TRACKS` in js/laland.js and the plants' keep-out over the tunnel (x 330 to 404, z under 392) must be looked at beside the new hill (x 289 to 445, z 284 to 519).

## Measured (High, this machine draws in software; base = 92f3a6297)
- Frames, perf-same street,beach 120 2: street -0.4 % (+/- 1.6), beach +0.1 % (+/- 0.7); draws 453 / 474 and 544 / 561. Low and Medium not measured.
- Building the town (all steps of laBuildWorldSteps, 8 builds each, old and new in turns): base about 1290 ms (1032 to 1526), new about 1580 ms (1311 to 1837): **about 0.25 s SLOWER, NOT yet "no worse than now"**. The longest step was usually 28 to 65 ms, now 59 to 112. After the pictures were painted once and kept (5 builds, alone): 1351 to 1808 ms, so that was not it. Known parts a build: laGroundLocal 70 ms (how much of it the base has: not measured), laPolRooftopUnits 22, laFlatRoof 19, plants 30, laLandColour 12; the rest is not found (guess: joining the roofs' many small boxes, laMergeStatic).
- scripts/la-entry-probe.cjs --there-only ended "not in LA" on both builds: the real trip's time is NOT measured.
- build:web made, smoke 0 page errors, 174 models (on ff8a2249). Not checked: an old save, rain on the new surfaces, Medium, 9 o'clock, the full suite.

## Still to do
0. The build time above, before this is READY.
0b. The cutting's floor still shines at noon (a pale sheen on the bare earth); fix/la-station takes the cutting away.
1. The palms' dead skirts still look rust-coloured: foliageSwayShader's light warms them.
2. Studio lot, squares, streets, pavements: joints, repairs, wear, drains, lines (materials only, js/lastudio*.js belong to LA studio #3).
3. Planter soil; wood, brick, stucco, metal, tower glass, sand, pier.
4. BUG-735.

Sheet, before beside now at 13:00 and 17:18: `.claude/handoffs/la-surfaces-sheet-1.jpg` (not yet shown to Jeremiah). Views and hours: 1 roofs [120,60,40 to 60,0,-30, 50], 2 street [300,22,190 to 225,5,155, 45], 3 land [300,25,220 to 330,0,520, 60], 4 cutting [345,9,190 to 362,-4,284, 55].
