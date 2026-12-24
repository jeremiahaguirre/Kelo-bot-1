# Farm models (Blender)

Each `<name>.py` here builds `assets/models/farm/<name>.glb` in headless Blender 4.x (made with Blender 4.2,
the `bpy` 4.2 module):

    blender -b --python tools/blender/farm/<name>.py

`fkit.py` builds on `../vehicles/vkit.py` (metres; x along the building's width, y up, z along its depth; 1.6
game units a metre). Top-level nodes are pieces named `<stage>__<piece>` (frame, walls, roof, fit); a piece
ending `_solid` (box) or `_round` (circle) is a collider, taken by the game from that piece's real bounds.
The gate has the posts and the moving `hinge` node with the `leaf` on it. js/farmmodels.js (bins, dryer) and
js/farmland.js (gate) load them; the drawn models with the same pieces stay as the stand-in until a file is
in. tests/farm-models.test.js measures the files against the drawn pieces, the colliders and the gate's
sizes. Everything here is original work, CC0 (see `assets/LICENSES.md`).

`farmhouse.py` writes the farmhouse's outside and, through `farmhouse_in.py`, its rooms (`farmhouse_in.glb`); js/farmhouse.js draws them.
`seen(faces, ...)` makes a box with only the faces somebody can see: boards, floors, beads. tests/farm-house-inside.test.js measures both files.

## A building with an inside, cheap from outside (the big barn is the pattern)

1. Model it whole, inside and out, every part a real one (`inkit.py`).
2. Add a node `fit__shade` of material `own.shade`: plain closed boxes *within* the walls and the roof's sheet, windows and door openings left open. It is never seen
   and throws the building's shadow alone. Keep it inside the boards: the soft corner shades (ambient occlusion) do see it.
3. Call `outside()` before `save()`. It shoots lines from every face: what gets away over the ground is outside. Materials then end in `~i` (inside only), `~h` (small
   things outside: bolts, brackets, handles) or nothing (outside). Glass counts as shut.
4. In the game `farmInSplit` (js/farminside.js) takes the three apart. All colours of a plain painted surface become one mesh (colours in the corners). `~h` is drawn
   within 45 m. `~i`, the fitted things, the animals in there and their shadows are drawn only for a camera inside, or before a door that stands open.
   The windows are dark glass until then and clear within a third of a second.
5. Measure: `.claude/handoffs/fix-farm-inside6/who-draws.cjs` (whose draws and triangles), `look.cjs` (the same pictures before and after), `door-open.cjs` (nothing pops
   in or is made as a door opens), `SAVE=farm.json scripts/perf-same.cjs <before> <after> high barnyard,barnside,barnin`.
6. Make it a room of `js/roomsight.js` (`farmInSight`, js/farminside.js, is the pattern: the panes' and door leaves' own bounds are the openings): with the lens inside, what stands
   outside is drawn only through them. Prove it with `.claude/handoffs/fix-farm-inside7/sight-same.cjs` (the picture with it on and off, 0 pixels unlike).
