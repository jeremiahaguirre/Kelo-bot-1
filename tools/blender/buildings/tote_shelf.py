# The supply tote's shelf by the shop trolley's park behind the Post Office (js/loadingbays.js, BUG-240): a small
# steel rack with a roof, open to the front. Original work, CC0. Run: blender -b --python tools/blender/buildings/tote_shelf.py
#
# Model units are metres; the game scales by 1.6. x: along the shelf, z: its open front, origin on the ground under its
# middle. Sizes est. (a common 800 x 400 mm light-duty rack, the shelf at working height): 0.8 m wide, 0.4 m deep, the
# shelf's top 0.68 m up, a sloped sheet roof 1.55 m high at the front. One part: 'body'.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
W, D, SHELF, HB, HF = 0.8, 0.4, 0.68, 1.46, 1.55
P = 0.035

steel = kb.mat('shelf_frame', 0x4b5563, 0.5, 0.6)
board = kb.mat('shelf_board', 0xb08d57, 0.8)
roof = kb.mat('shelf_roof', 0x1d4ed8, 0.45, 0.3)

for x in (-W / 2 + P / 2, W / 2 - P / 2):
    for z, h in ((-D / 2 + P / 2, HB), (D / 2 - P / 2, HF)):
        kb.box('body', P, h, P, x, h / 2, z, steel)
        kb.box('body', 0.07, 0.008, 0.07, x, 0.004, z, steel)
    # side rails: a low one, and one under the shelf
    for y in (0.16, SHELF - 0.045):
        kb.box('body', 0.025, 0.04, D - 2 * P, x, y, 0, steel)
for z in (-D / 2 + P / 2, D / 2 - P / 2):
    kb.box('body', W - 2 * P, 0.04, 0.025, 0, SHELF - 0.045, z, steel)
kb.box('body', W - 2 * P, 0.04, 0.025, 0, 0.16, -D / 2 + P / 2, steel)
# The shelf, a lip at its back, and the roof with its drip edge
kb.box('body', W, 0.025, D, 0, SHELF - 0.0125, 0, board)
kb.box('body', W - 2 * P, 0.05, 0.012, 0, SHELF + 0.025, -D / 2 + 0.006, steel)
import math
kb.box('body', W + 0.06, 0.012, D + 0.06, 0, (HB + HF) / 2 + 0.012, 0, roof, rx=-math.atan2(HF - HB, D - P))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'tote-shelf.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'tote-shelf', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
