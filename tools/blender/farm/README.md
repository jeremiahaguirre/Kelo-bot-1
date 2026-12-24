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
