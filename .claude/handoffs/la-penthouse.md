# LA penthouse handoff (fix/la-penthouse, from fix/la-surfaces3 aca1c9bf)

Brief: `git show origin/main:.claude/plans/la-penthouse.md`. Sizes: `.claude/plans/la-penthouse-sizes.md`. Drawing: `docs/design/la/la-penthouse-A401.jpg` on design/map-plan.

## Done
1. Sizes plan (dac16fb8).
2. Heights: `LA_TOWER_B.h` in js/ladowntown.js (56 u = 35 m, unchanged). Sheet `la-penthouse/heights.jpg` (35, 90, 200, 415 m), sent to the coordinator; Jeremiah has NOT chosen yet. I recommended 90 m: at 35 m the pool looks into Tower A's wall. Frame ms are software rendering, one run, High only; Low and Medium not measured.
3. The shell as a Blender model: `tools/blender/penthouse/shell.py` + `plib.py` -> `assets/models/la-penthouse/shell.glb` (816 KB, 11,800 triangles), `tests/la-penthouse-model.test.js` 5 of 5. Picture from the drawing's angle: `la-penthouse/shell-blender.jpg` (closed; roof and pad off).

## NOT done: the shell is not in the game yet
Nothing loads shell.glb; the game still shows the old penthouse. No sheet of the shell for Jeremiah yet.
Tests run: the 32 files the change can reach (base aca1c9bf), 264 of 264 after the pool and spa water went into tests/unlisted-things.test.js as wet. The pool needs its own rule in the game: he swims in it, he does not walk through it. Not run: site build with the model in it, smoke, old saves.

## Next, in this order
1. **Load it** like js/lasetfronts.js: a kit, waited for in `laKitsReady` (js/laland.js), so nothing pops in. New file js/lapenthouserooms.js (add to LA_FILES in js/laloader.js). Old penthouse stays as the fallback when the file fails.
2. **P-frame to LA-local**: x = 191.6 + 1.6 px, z = -118.98 + 1.6 pz, y = floorY (h + 1.5). Put the model in a group scaled by LA_U.
3. **Materials**: each is named `ph:<what>`; map them to `ltrKit(W)` (plaster, concrete, steel, glass...), laFloor (oak, paving, travertine) and `userData.laTile`, then laMergeStatic does the real-size texture. The model's own UVs are not real size.
4. **Tower**: laTower for towerB from x0 = 184.3 (13.5 m more west) with the lobby door, shaft and stair staying on the OLD lot's cx, cz. laTower and laBuildCoreLift take both from the extents today: give them a core centre. laTower's crown box (h to h + 1.2) sticks out 0.3 u past the tower: leave it out for towerB, the model's floor band covers that height. Sky bridge uses tb.cx: keep the old one. LA_LOTS towerB must follow for the camera boxes (laCamBuildingBoxes), collision, planters (js/lalook.js 442) and people walking.
5. **Nodes**: base, front, upper, roof (hide while he is inside, W.roofs), pad, door_w1-4, door_s1-2, door_k1-2 (middle leaves slide over the outer ones), door_pad, pool_water, spa_water, fire. The lift's shaft is left open in base, upper, roof; the lift and the fire stair come up inside the drum.
6. **Old rooms meanwhile**: they stand round the core, px 9.6..29.4. The old south glass was at pz 24.1, the new one at 22.1: everything in the old frame with z > -2.2 (south armchair, south plants, spot `glass`, the sale banner) must move in. Old partitions are 3.2 m high, the new ceiling 3.4. Coffee, sofa, sleep must work at that commit.
7. **Planting**: beds at x -4.45..-3.1 z 19.4..22.4; x 3.4..10.8 z 25.4..28.9; x -4.45..-2.8 z 0.15..1.6 (soil top 0.38); green roof (sedum) at y 8.06. Use `laMakeOrganicTree` for the trees and `laScrubPlant` (js/laland.js; sage, buck, grass) for the brush: LA's own dry plants, as the sheet asks.
8. Lounge things on the deck (three loungers, round chairs, pouf, two armchairs, pots): tools/blender/penthouse/terrace.py, not begun. Then the sheet: drawing beside the game, closed, glass faded, day, evening, night.
9. Then salon, stair, library, kitchen, dining, wine (second sheet).

## Seen, still different from the drawing
- Roof timber deck over the salon: the drawing has it plain. The pit's bench is open to the bowl's corner; the drawing's back rows are higher.
- Loungers, plants, pots, solar shades, fire monitors on the pad: missing. Glass bars sit denser than drawn.
- Colliders: none yet; take them from the loaded model's nodes.

## Tools
- Blender needs numpy for its Python 3.12: `pip download numpy==1.26.4 --python-version 3.12 --only-binary=:all:`, unzip, `PYTHONPATH=<dir> LOOK=<dir> blender -b --python tools/blender/penthouse/shell.py` (4 s; pictures by Cycles 8 s).
- Pictures of the game: `la-penthouse/up.sh <site> <port>` (about 55 s), `heights.py <port> <name> <h>` as the example, `down.sh <port>`. The game's controls clamp the camera: eval `controls.maxPolarAngle=Math.PI;controls.minDistance=0;controls.maxDistance=1e6` first, or it is moved when it looks up or far.
