# LA surfaces #1 (2026-12-30), branch fix/la-surfaces (from fix/la-sun 92f3a6297: update 4 plus the cured sun). NOT live. No PR, no AI lines
BUG-732 (roofs, land, concrete), BUG-735 (hard far shadows). Plan: `.claude/plans/la-surfaces.md` on main.

## Done (READY 1: roofs, land, palms)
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

## Still to do
1. The palms' dead skirts still look rust-coloured: foliageSwayShader's light warms them.
2. Studio lot, squares, streets, pavements: joints, repairs, wear, drains, lines (materials only, js/lastudio*.js belong to LA studio #3).
3. Planter soil; wood, brick, stucco, metal, tower glass, sand, pier.
4. BUG-735.
