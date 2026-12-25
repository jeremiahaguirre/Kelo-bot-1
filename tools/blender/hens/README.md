# The older hen (hen.glb) stays the stand-in until laying-hen.glb is in.
`blender -b --python tools/blender/hens/hens.py` (plain python3 with numpy does it too) writes assets/models/animals/laying-hen.glb: three bodies of one skin (every face outward: tests/hens.test.js), 17 bones, the rooster as the second place of every corner. js/hens.js paints and moves them; tests/hens.test.js.
