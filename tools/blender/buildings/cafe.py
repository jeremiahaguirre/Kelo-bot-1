# Bean & Byte Cafe (js/scene.js buildCafe3D, js/interiors.js INTERIOR_SPECS.cafe). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/cafe.py
#
# Sizes: drawn in model units, scaled by TOWN_BLDG_SCALE = 2.4 at 1.6 units a metre, so 1 unit = 1.5 m.
# Walls 3.8 x 2.8 x 2.4 units = 5.7 m x 4.2 m, 3.6 m to the eaves (a one-storey shop, 3-4.6 m storey).
# Door opening 0.8 x 1.4 units = 1.2 m x 2.1 m (a shop door, at the 2.1 m height of a standard door).
# Shop window 1.6 x 0.9 units = 2.4 m x 1.35 m. Walls 0.12 units = 0.18 m. Every opening and wall line is
# the interior spec's, so the walk-in path and the furniture inside are unchanged.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(2.4 / 1.6)
W, D, H, T = 3.8, 2.8, 2.4, 0.12
DOOR = {'x': 0.9, 'w': 0.8, 'y0': 0.0, 'y1': 1.64}   # 2.1 m clear over the 0.24 floor inside

plaster = kb.mat('fin:plaster', 0xeadcc2, 0.8)
roofm = kb.mat('fin:metalroof', 0x5c3a2a, 0.6)
doorm = kb.mat('fin:paintedwood', 0x7c2d12, 0.6)
trim = kb.mat('bld:trim', 0xf3f1ea, 0.6)
dtrim = kb.mat('bld:darkTrim', 0x2b2f36, 0.5)
conc = kb.mat('bld:concrete', 0xa7a39b, 0.95)
dark = kb.mat('bld:darkMetal', 0x30353b, 0.42, 0.7)
brass = kb.mat('bld:brass', 0xc9a64a, 0.3, 0.9)
glass = kb.mat('bld:litGlass', 0x8fa3ad, 0.08, 0.25)
bulb = kb.mat('bld:bulb', 0xfff4dc, 0.3)
gut = kb.mat('bld:gutter', 0xdfe3e6, 0.38, 0.55)
wood = kb.mat('bld:wood', 0x7a5232, 0.75)
soil = kb.mat('bld:soil', 0x3f2a1a, 1.0)
leaf = kb.mat('bld:leaf', 0x3f7d37, 0.8)
orange = kb.mat('cafe_canvas_orange', 0xea580c, 0.92)
white = kb.mat('cafe_canvas_white', 0xf8fafc, 0.92)

F = kb.face('front', W, D)
# --- Walls (the interior spec's lines; the front wall comes off while he is inside) --------------
kb.wall('front', W, H, T, [DOOR, {'x': -0.7, 'w': 1.6, 'y0': 0.6, 'y1': 1.5}], plaster, F, zc=-T / 2)
kb.wall('body', W, H, T, [{'x': 0.8, 'w': 0.7, 'y0': 1.05, 'y1': 1.65}], plaster, kb.face('back', W, D), zc=-T / 2)
for side in ('left', 'right'):
    kb.wall('body', D - 2 * T, H, T, [{'x': 0.0, 'w': 0.9, 'y0': 0.925, 'y1': 1.675}], plaster, kb.face(side, W, D), zc=-T / 2)

# Foundation (its top at 0.14, the floor he walks in on) and corner boards
kb.box('body', W + 0.1, 0.2, D + 0.1, 0, 0.04, 0, conc)
for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    kb.box('body', 0.12, H, 0.12, sx * (W / 2 + 0.01 - 0.06 + 0.03), H / 2, sz * (D / 2 + 0.01 - 0.06 + 0.03), trim)

# --- Front: shop window, the door, lamp, planters, awning on brackets ----------------------------
kb.window('front', F, -0.7, 1.05, 1.6, 0.9, dtrim, glass, T)
# The door, shut in its frame like the drawn one: a timber door with a glazed upper panel (it opens, so he walks through it: not in the footprint)
kb.walk_through(kb.box('front', 0.8, 0.62, 0.05, 0.9, 0.31, -0.03, doorm, F))
kb.walk_through(kb.box('front', 0.8, 0.18, 0.05, 0.9, 1.55, -0.03, doorm, F))
kb.walk_through(kb.box('front', 0.14, 0.84, 0.05, 0.9 - 0.33, 1.04, -0.03, doorm, F))
kb.walk_through(kb.box('front', 0.14, 0.84, 0.05, 0.9 + 0.33, 1.04, -0.03, doorm, F))
kb.walk_through(kb.box('front', 0.52, 0.84, 0.02, 0.9, 1.04, -0.03, glass, F))
kb.walk_through(kb.box('front', 0.6, 0.04, 0.02, 0.9, 0.36, 0.0, dtrim, F))
# casing, head, brass handle and the step (bldDoor)
kb.box('front', 0.1, 1.74, 0.08, 0.9 - 0.45, 0.87, 0.06, dtrim, F)
kb.box('front', 0.1, 1.74, 0.08, 0.9 + 0.45, 0.87, 0.06, dtrim, F)
kb.box('front', 1.16, 0.12, 0.12, 0.9, 1.74, 0.07, dtrim, F)
kb.walk_through(kb.box('front', 0.05, 0.05, 0.08, 0.9 + 0.28, 0.77, 0.06, brass, F))
kb.walk_through(kb.box('front', 0.16, 0.035, 0.035, 0.9 + 0.22, 0.77, 0.11, brass, F))
kb.box('front', 1.3, 0.12, 0.34, 0.9, 0.06, 0.17, conc, F)
kb.lamp('front', F, 1.55, 1.75, dark, bulb, name='cafe_door_lamp')
kb.planter('front', F, -0.7, 1.5, wood, soil, leaf)
kb.planter('front', F, 1.52, 0.55, wood, soil, leaf)
for x in (-1.75, 1.75):
    kb.box('front', 0.05, 0.36, 0.42, x, 1.85, 0.22, dark, F)
# The striped awning: seven canvas panels on a steel frame pitched at 0.35 rad, with a scalloped valance
import math
a = 0.35
for i in range(7):
    m = white if i % 2 else orange
    kb.box('front', 0.54, 0.03, 0.9, -1.62 + i * 0.54, 1.95, 1.75 - D / 2, m, F, rx=a)
    kb.box('front', 0.54, 0.14, 0.02, -1.62 + i * 0.54, 1.95 - math.sin(a) * 0.45 - 0.07, 1.75 - D / 2 + math.cos(a) * 0.45, m, F)
kb.box('front', 3.8, 0.04, 0.04, 0, 1.95 + math.sin(a) * 0.45, 1.75 - D / 2 - math.cos(a) * 0.45, dark, F)
kb.box('front', 3.8, 0.03, 0.03, 0, 1.95 - math.sin(a) * 0.45, 1.75 - D / 2 + math.cos(a) * 0.45, dark, F)

# --- Sides and back -------------------------------------------------------------------------------
for side in ('left', 'right'):
    f = kb.face(side, W, D)
    kb.window('body', f, 0, 1.3, 0.9, 0.75, trim, glass, T)
    kb.lamp('body', f, 0.95, 1.9, dark, bulb, name='cafe_%s_wall_lamp' % side)
    kb.planter('body', f, -0.75, 0.8, wood, soil, leaf)
kb.window('body', kb.face('back', W, D), 0.8, 1.35, 0.7, 0.6, trim, glass, T)
kb.eaves('body', W, D, 2.52, dtrim, gut, overhang=0.15, fh=0.28)

# --- Roof: the steel roof slab with standing seams --------------------------------------------------
kb.box('roof', 4.1, 0.25, 3.1, 0, 2.52, 0, roofm)
for i in range(13):
    kb.box('roof', 0.025, 0.03, 3.1, -1.92 + i * 0.32, 2.66, 0, roofm)
kb.box('roof', 0.5, 0.18, 0.4, 1.2, 2.73, -0.9, dark)        # kitchen extract fan
kb.cyl('roof', 0.08, 0.5, 1.6, 2.9, -0.9, gut, verts=10)       # flue
# The big coffee cup sign on the roof (drawn as such in js/scene.js: a sign, its size as drawn): cup,
# coffee and a handle ring of eight short pieces
cupm = kb.mat('cafe_cup', 0xffffff, 0.28)
coffee = kb.mat('cafe_coffee', 0x4a2c17, 0.5)
kb.cyl('roof', 0.32, 0.6, -1.1, 2.95, 0, cupm, verts=16, r2=0.42)
kb.cyl('roof', 0.38, 0.02, -1.1, 3.24, 0, coffee, verts=16)
for i in range(8):
    a = i * math.pi / 4 + math.pi / 8
    kb.box('roof', 0.05, 0.14, 0.1, -0.6 + 0.17 * math.cos(a), 2.95 + 0.17 * math.sin(a), 0, cupm, rz=-a)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'cafe.glb')
kb.finish(os.path.abspath(out), meta={'building': 'cafe', 'units_per_model': 1.5}, render=os.environ.get('KELO_RENDER'))
