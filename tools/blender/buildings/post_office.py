# The Okanagan Post Office (js/scene.js buildPostOffice3D, js/interiors.js INTERIOR_SPECS.post_office).
# Original work, CC0. Run: blender -b --python tools/blender/buildings/post_office.py
#
# Sizes: the game draws it in model units and scales the group by TOWN_BLDG_SCALE = 2.4 (js/agent.js),
# at 1.6 units a metre, so 1 model unit = 1.5 m. Walls 4.2 x 3.2 x 2.6 units = 6.3 m x 4.8 m, 3.9 m to
# the eaves (a one-storey civic building: 3-4.6 m storey); the door opening 0.9 x 1.5 = 1.35 m x 2.25 m
# (a double sliding door, inside the 0.9 x 2.1 m minimum); walls 0.12 = 0.18 m thick (block wall).
# Every opening, wall line and floor height is the interior spec's, so his walk-in path and the
# furniture inside stay where they were.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb

kb.reset(2.4 / 1.6)
W, D, H, T = 4.2, 3.2, 2.6, 0.12
DOOR = {'x': 0.0, 'w': 0.9, 'y0': 0.0, 'y1': 1.65}   # 2.1 m clear over the 0.25 floor inside

plaster = kb.mat('fin:plaster', 0xe2e8f0, 0.72)
steel = kb.mat('fin:painted', 0x1e293b, 0.32, 0.6)
cedar = kb.mat('fin:wood', 0xb47b48, 0.65)
brushed = kb.mat('po_brushed', 0xcbd5e1, 0.28, 0.7)
dark = kb.mat('bld:darkMetal', 0x30353b, 0.42, 0.7)
glass = kb.mat('bld:litGlass', 0x8fa3ad, 0.08, 0.25)
membrane = kb.mat('po_membrane', 0x3a3f45, 0.9)
skyl = kb.mat('po_skylight', 0xbae6fd, 0.1, 0.0, emit=0x38bdf8, emit_k=0.2, alpha=0.7)
gutter = kb.mat('bld:gutter', 0xdfe3e6, 0.38, 0.55)

# --- Walls: the same lines as interiorSetup (back and sides in the body, the front comes off) -------
front_win = [{'x': x, 'w': 0.75, 'y0': 1.15 - 0.825, 'y1': 1.15 + 0.825} for x in (-1.45, 1.45)]
side_win = [{'x': x, 'w': 0.75, 'y0': 1.35 - 0.625, 'y1': 1.35 + 0.625} for x in (-0.75, 0.75)]
back_win = [{'x': 0.0, 'w': 1.6, 'y0': 0.9, 'y1': 1.9}]

kb.wall('front', W, H, T, [DOOR] + front_win, plaster, kb.face('front', W, D), zc=-T / 2)
kb.wall('body', W, H, T, back_win, plaster, kb.face('back', W, D), zc=-T / 2)
kb.wall('body', D - 2 * T, H, T, side_win, plaster, kb.face('left', W, D), zc=-T / 2)
kb.wall('body', D - 2 * T, H, T, side_win, plaster, kb.face('right', W, D), zc=-T / 2)

# Foundation plinth (its top at 0.14 is the floor he steps onto, walkIn y 0.14) and steel corners
kb.box('body', W + 0.1, 0.2, D + 0.1, 0, 0.04, 0, dark)
for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    kb.box('body', 0.12, H, 0.12, sx * (W / 2 + 0.01 - 0.06 + 0.03), H / 2, sz * (D / 2 + 0.01 - 0.06 + 0.03), steel)
# Entry step (1.9 x 0.1 x 0.65, where the old one stood) with a brushed nosing
kb.box('body', 1.9, 0.125, 0.65, 0, 0.0625, 1.88, steel)   # two equal 0.1875 m rises up to the floor
kb.box('body', 1.9, 0.02, 0.04, 0, 0.125, 2.19, brushed)

# --- Front: windows, door frame, parcel lockers, cedar louvre and the canopy ------------------------
F = kb.face('front', W, D)
for x in (-1.45, 1.45):
    kb.window('front', F, x, 1.15, 0.75, 1.65, steel, glass, T, sill_m=dark)
# Door frame round the opening (the sliding leaves stay the game's own, they move)
kb.box('front', 0.08, 1.73, 0.1, -0.49, 0.865, 0.03, steel, F)
kb.box('front', 0.08, 1.73, 0.1, 0.49, 0.865, 0.03, steel, F)
kb.box('front', 1.06, 0.08, 0.1, 0, 1.69, 0.03, steel, F)
kb.box('front', 1.4, 0.06, 0.08, 0, 1.79, 0.05, steel, F)      # sliding-door track head
# 24/7 parcel locker wall: a steel cabinet with four doors, handles and a keypad
kb.box('front', 0.46, 1.35, 0.12, -0.76, 0.92, 0.06, brushed, F)
for lr in range(4):
    kb.box('front', 0.38, 0.24, 0.02, -0.76, 0.42 + lr * 0.3, 0.13, steel, F)
    kb.box('front', 0.02, 0.1, 0.03, -0.62, 0.42 + lr * 0.3, 0.15, brushed, F)
kb.box('front', 0.1, 0.12, 0.03, -0.76, 1.52, 0.13, dark, F)
kb.box('front', W - 0.1, 0.14, 0.06, 0, 2.14, 0.03, cedar, F)
for y in (2.09, 2.19):
    kb.box('front', W - 0.1, 0.02, 0.02, 0, y, 0.07, steel, F)
# Cantilevered entry canopy (a steel slab with a cedar soffit)
kb.box('front', 2.1, 0.1, 0.82, 0, 2.02, 1.98 - D / 2, steel, F)
kb.box('front', 2.06, 0.02, 0.78, 0, 1.96, 1.98 - D / 2, cedar, F)
# The flagpole (the flag waves: it stays the game's): a 20 ft class aluminium pole (est.), 4 in butt
# tapering to 3 in, 6.3 m to its ball, where the drawn one stood (2.5, 1.6)
kb.cyl('body', 0.05 / 1.5, 4.2, 2.5, 2.1, 1.6, brushed, verts=10, r2=0.038 / 1.5)
kb.cyl('body', 0.07 / 1.5, 0.06, 2.5, 4.23, 1.6, brushed, verts=10)
kb.cyl('body', 0.05 / 1.5, 0.1 / 1.5, 2.5, 4.3, 1.6, kb.mat('po_ball', 0xd4af37, 0.3, 0.9), verts=10)
# The red and the blue mail drop boxes (est. the size of a street collection box: 0.51 m wide, 0.48 m
# deep, 1.25 m tall), where the drawn pair stood (-1.9, 2.1)
red = kb.mat('po_drop_red', 0xdc2626, 0.35, 0.35)
blue = kb.mat('po_drop_blue', 0x2563eb, 0.35, 0.35)
for dx, m in ((-0.3, red), (0.3, blue)):
    x = -1.9 + dx / 1.5
    kb.box('body', 0.51 / 1.5, 1.1 / 1.5, 0.48 / 1.5, x, 0.55 / 1.5, 2.1, m)
    kb.box('body', 0.53 / 1.5, 0.15 / 1.5, 0.5 / 1.5, x, 1.175 / 1.5, 2.1, steel)
    kb.box('body', 0.36 / 1.5, 0.06 / 1.5, 0.06 / 1.5, x, 0.95 / 1.5, 2.1 + 0.27 / 1.5, brushed)
# the lit mail strip under the canopy stays the game's own (js/scene.js buildPostOffice3D: its glow follows
# the dusk); its place:
kb.light('front', 'po_mail_beacon', 0, 2.0, 2.38)

# --- Sides and back: windows and cedar bands ---------------------------------------------------
for side in ('left', 'right'):
    f = kb.face(side, W, D)
    for x in (-0.75, 0.75):
        kb.window('body', f, x, 1.35, 0.75, 1.25, steel, glass, T, sill_m=dark)
    kb.box('body', 3.1, 0.1, 0.04, 0, 2.2, 0.03, cedar, f)
B = kb.face('back', W, D)
kb.window('body', B, 0, 1.4, 1.6, 1.0, steel, glass, T, sill_m=dark)
# A service door at the back (real, 0.6 x 1.4 units = 0.9 x 2.1 m), shut
kb.box('body', 0.6, 1.4, 0.04, -1.4, 0.84, 0.02, steel, B)
kb.box('body', 0.07, 1.47, 0.06, -1.73, 0.87, 0.03, dark, B)
kb.box('body', 0.07, 1.47, 0.06, -1.07, 0.87, 0.03, dark, B)
kb.box('body', 0.74, 0.07, 0.06, -1.4, 1.575, 0.03, dark, B)
kb.box('body', 0.1, 0.03, 0.05, -1.18, 0.78, 0.06, brushed, B)
# Downpipes at the back corners off the flat roof
for sx in (-1, 1):
    kb.cyl('body', 0.035, 2.55, sx * (W / 2 - 0.2), 1.3, -D / 2 - 0.06, gutter, verts=8)

# --- Roof: cantilevered slab, cedar soffit, membrane, skylight, a hatch and a rooftop unit ---------
kb.box('roof', 4.75, 0.2, 3.85, 0, 2.7, 0.12, steel)
kb.box('roof', 4.6, 0.04, 3.7, 0, 2.59, 0.12, cedar)
kb.box('roof', 4.55, 0.02, 3.65, 0, 2.81, 0.12, membrane)
kb.box('roof', 4.75, 0.06, 0.06, 0, 2.83, 0.12 + 1.925 - 0.03, steel)
kb.box('roof', 4.75, 0.06, 0.06, 0, 2.83, 0.12 - 1.925 + 0.03, steel)
kb.box('roof', 0.06, 0.06, 3.85, 2.345, 2.83, 0.12, steel)
kb.box('roof', 0.06, 0.06, 3.85, -2.345, 2.83, 0.12, steel)
kb.box('roof', 2.3, 0.06, 1.3, 0, 2.84, -0.1, steel)
kb.box('roof', 2.2, 0.14, 1.2, 0, 2.9, -0.1, skyl)
kb.box('roof', 0.7, 0.4, 0.5, 1.5, 3.02, -1.2, brushed)       # condensing unit
kb.cyl('roof', 0.17, 0.03, 1.5, 3.23, -1.2, dark, verts=16)
kb.box('roof', 0.45, 0.12, 0.45, -1.6, 2.88, -1.25, steel)    # roof hatch

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'post-office.glb')
kb.finish(os.path.abspath(out), meta={'building': 'post_office', 'units_per_model': 1.5},
          render=os.environ.get('KELO_RENDER'))
