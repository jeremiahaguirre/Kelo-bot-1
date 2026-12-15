# A platform trolley for walking goods from the loading bays to the shops (js/loadingbays.js).
# Original work, CC0. Run: blender -b --python tools/blender/buildings/trolley.py
#
# Model units are metres; the game scales by 1.6. x: the way it is pushed (the handle at -x), origin on
# the ground under the deck's middle. Sizes are a common steel platform trolley's (est., the usual
# 1200 x 600 mm, 300 kg class): a 1200 x 600 mm deck with a rubber mat, its top 0.27 m up on 200 mm
# wheels (two fixed at the front, two swivel casters at the handle end), a folding tube handle 0.9 m
# above the ground. Parts: 'body' (deck, frame, handle), 'wheels' (they turn), 'load' (three cartons,
# shown while it carries goods).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(1.0)
DL, DW, DT = 1.2, 0.6, 0.03
WR, WW = 0.1, 0.045
TOP = 0.27

blue = kb.mat('trolley_paint', 0x1d4ed8, 0.45, 0.3)
mat_ = kb.mat('trolley_mat', 0x1f2937, 0.95)
tube = kb.mat('trolley_tube', 0xd1d5db, 0.3, 0.85)
rubber = kb.mat('trolley_tyre', 0x111827, 0.9)
hub = kb.mat('trolley_hub', 0x9ca3af, 0.4, 0.7)
card = kb.mat('trolley_carton', 0xc49a6c, 0.9)
tape = kb.mat('trolley_tape', 0xe5d3a8, 0.6)

# Deck: steel pan with a rubber mat and two channel rails under it
kb.box('body', DL, DT, DW, 0, TOP - DT / 2, 0, blue)
kb.box('body', DL - 0.04, 0.006, DW - 0.04, 0, TOP + 0.003, 0, mat_)
for z in (-0.22, 0.22):
    kb.box('body', DL - 0.08, 0.05, 0.04, 0, TOP - DT - 0.025, z, blue)
# Wheel brackets: fixed forks at the front, swivel plates at the handle end
for x, swivel in ((0.45, False), (-0.45, True)):
    for z in (-0.22, 0.22):
        if swivel:
            kb.box('body', 0.1, 0.012, 0.1, x, TOP - DT - 0.056, z, hub)
        kb.box('body', 0.012, 0.08, 0.06, x, WR + 0.04, z - WW / 2 - 0.01, hub)
        kb.box('body', 0.012, 0.08, 0.06, x, WR + 0.04, z + WW / 2 + 0.01, hub)
        kb.cyl('wheels', WR, WW, x, WR, z, rubber, verts=16, axis='z')
        kb.cyl('wheels', WR * 0.5, WW + 0.006, x, WR, z, hub, verts=12, axis='z')
# Handle: two uprights from the deck's back edge to 0.9 m and a grip bar across
HX = -DL / 2 + 0.02
for z in (-0.27, 0.27):
    kb.cyl('body', 0.0125, 0.9 - TOP, HX, (0.9 + TOP) / 2, z, tube, verts=10)
kb.cyl('body', 0.0125, 0.58, HX, 0.9, 0, tube, verts=10, axis='z')
kb.cyl('body', 0.016, 0.3, HX, 0.9, 0, rubber, verts=10, axis='z')   # foam grip
kb.box('body', 0.03, 0.04, 0.6, HX, TOP + 0.02, 0, blue)              # hinge block

# Load: three cartons (a 600 x 400 x 400 mm one, two 400 x 300 x 300 on it)
kb.box('load', 0.6, 0.4, 0.4, 0.2, TOP + 0.2, 0, card)
kb.box('load', 0.605, 0.05, 0.1, 0.2, TOP + 0.376, 0, tape)
kb.box('load', 0.4, 0.3, 0.3, -0.3, TOP + 0.15, -0.1, card)
kb.box('load', 0.4, 0.3, 0.3, 0.2, TOP + 0.55, 0.02, card)
kb.box('load', 0.405, 0.04, 0.08, 0.2, TOP + 0.69, 0.02, tape)

# He does not step onto a trolley: its 0.27 m deck counts in the footprint (the kit's step height is 0.35)
kb.FOOT_STEP = 0.2
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'trolley.glb')
kb.finish(os.path.abspath(out), meta={'prop': 'trolley', 'units_per_model': 1.0}, render=os.environ.get('KELO_RENDER'))
