# A loading bay at the edge of town (js/loadingbays.js, SITE.loadingBays): no vehicle drives down Main
# Street, so goods for the shops are unloaded here and walked in on a trolley. Original work, CC0.
# Run: blender -b --python tools/blender/buildings/loading_bay.py
#
# Model units are metres; the game scales by 1.6. x along the bay (the road side at -z), origin on the
# ground at the bay's middle. Sizes: a lay-by for a 6 m box van (a long-wheelbase panel van is about
# 6.0 x 2.1 m without mirrors): 7.0 x 3.5 m inside 100 mm yellow lines (est., the usual loading-bay
# marking), a sign post 2.6 m tall with a 0.45 x 0.6 m "loading only" panel (its bottom 2.0 m up, so
# he walks under the panel's height clear of the post), and a painted trolley park 1.5 x 0.9 m at
# the bay's town end. Parts: 'bay' (lines, trolley park), 'sign' (post and panel).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
BL, BW, LW = 7.0, 3.5, 0.1
paint = kb.mat('bay_paint', 0xfacc15, 0.6)
white = kb.mat('bay_white', 0xf1f5f9, 0.6)
post = kb.mat('bay_post', 0x6b7280, 0.4, 0.7)
panel = kb.mat('bay_panel', 0x1e40af, 0.5, 0.2)
face = kb.mat('bay_face', 0xf8fafc, 0.5)

Y = 0.008
for sz in (-1, 1):
    kb.box('bay', BL + LW, 0.006, LW, 0, Y, sz * BW / 2, paint)
for sx in (-1, 1):
    kb.box('bay', LW, 0.006, BW - LW, sx * BL / 2, Y, 0, paint)
# Diagonal hatch at both ends (no parking into the corners) and "LOADING" bars along the middle
for sx in (-1, 1):
    for k in range(3):
        kb.box('bay', 0.9, 0.006, LW, sx * (BL / 2 - 0.55 - k * 0.45), Y, 0, paint, ry=0.7 * sx)
for k in range(7):
    kb.box('bay', 0.35, 0.006, 0.12, -1.2 + k * 0.4, Y, 0, white)
# Trolley park at the bay's +x end, beyond its line (white box)
TX = BL / 2 + 1.0
for sz in (-1, 1):
    kb.box('bay', 1.5, 0.006, 0.06, TX, Y, sz * 0.45, white)
for sx in (-1, 1):
    kb.box('bay', 0.06, 0.006, 0.9, TX + sx * 0.75, Y, 0, white)
# Sign at the bay's +x end on the +z side, away from the road
SX, SZ = BL / 2 - 0.2, BW / 2 + 0.35
kb.cyl('sign', 0.038, 2.6, SX, 1.3, SZ, post, verts=12)
kb.box('sign', 0.6, 0.45, 0.02, SX, 2.3, SZ, panel)
kb.box('sign', 0.5, 0.08, 0.022, SX, 2.42, SZ, face)
kb.box('sign', 0.36, 0.06, 0.022, SX, 2.26, SZ, face)
kb.box('sign', 0.08, 0.16, 0.022, SX - 0.18, 2.14, SZ, face)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'loading-bay.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'loading_bay', 'units_per_model': 1.0, 'trolley_x': TX},
          render=os.environ.get('KELO_RENDER'))
