# Kelo-1 Museum of Art & Ideas (js/museum.js buildMuseum3D). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/museum.py
#
# The Museum is drawn straight in world units (MUSEUM in js/museum.js, not scaled), 1.6 units a metre,
# so this model is its lines divided by 1.6: the gallery 12 x 8 units = 7.5 m x 5 m on a 0.5 unit
# (0.31 m) stone base, walls 3.8 units = 2.38 m high and 0.2 units = 0.125 m thick, six columns across
# the open front. Every wall line is the drawn one, so the painting frames on the walls, the plinths,
# the stairwell, the floor and the steps (all still the game's own) stay where they are.
# Materials named 'mu:*' are the Museum's own instances (marble and stone finishes, the cutaway roof).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
from kb import Frame

kb.reset(1 / 1.6)
w, d, wallH = 12.0, 8.0, 3.8
B = 0.5  # the floor level on the base

marble = kb.mat('mu:marble', 0xf5f1e8, 0.55)
stone = kb.mat('mu:stone', 0xd6d0c4, 0.8)
wallm = kb.mat('mu:wall', 0xf5f1e8, 0.55)   # the same marble in the game; its own name so its lines can be checked
roofm = kb.mat('mu:roof', 0x9a9184, 0.7)
brass = kb.mat('bld:brass', 0xc9a64a, 0.3, 0.9)
dark = kb.mat('bld:darkMetal', 0x30353b, 0.42, 0.7)
bulb = kb.mat('bld:bulb', 0xfff4dc, 0.3)
lead = kb.mat('mu_lead', 0x6b6a66, 0.6, 0.3)

# --- Walls: back and sides on the drawn lines, open front --------------------------------------
kb.box('body', w, wallH, 0.2, 0, B + wallH / 2, -d / 2, wallm)
for sx in (-1, 1):
    kb.box('body', 0.2, wallH, d, sx * w / 2, B + wallH / 2, 0, wallm)
# rusticated courses on the outside of the back and side walls (shallow joints every 0.45)
for k in range(1, 8):
    y = B + k * 0.45
    kb.box('body', w + 0.02, 0.025, 0.02, 0, y, -d / 2 - 0.105, stone)
    for sx in (-1, 1):
        kb.box('body', 0.02, 0.025, d, sx * (w / 2 + 0.105), y, 0, stone)

# --- Six columns: base, tapered fluted shaft, neck, echinus and abacus, capital block -------------
for i in range(6):
    x = -w / 2 + 0.6 + i * ((w - 1.2) / 5)
    z = d / 2 + 0.4
    kb.box('body', 0.62, 0.14, 0.62, x, 0.57, z, stone)
    kb.box('body', 0.52, 0.08, 0.52, x, 0.68, z, marble)
    kb.cyl('body', 0.26, wallH, x, B + wallH / 2, z, marble, verts=20, r2=0.22)
    kb.cyl('body', 0.25, 0.08, x, B + wallH - 0.14, z, stone, verts=20, r2=0.23)
    kb.cyl('body', 0.24, 0.12, x, B + wallH - 0.08, z, marble, verts=20, r2=0.3)
    kb.box('body', 0.52, 0.1, 0.52, x, B + wallH - 0.03, z, marble)
    kb.box('body', 0.62, 0.16, 0.62, x, B + wallH + 0.08, z, stone)

# --- Entablature, dentils, pediment with its raking cornice, acroteria and the medallion -----------
kb.box('body', w + 0.6, 0.5, 0.9, 0, B + wallH + 0.41, d / 2 + 0.4, stone)
x = -w / 2 - 0.2
while x <= w / 2 + 0.2 + 1e-9:
    kb.box('body', 0.14, 0.12, 0.1, x, B + wallH + 0.12, d / 2 + 0.88, marble)
    x += 0.32
kb.prism('body', [(-w / 2 - 0.3, 0), (w / 2 + 0.3, 0), (0, 1.5)], 0.5, marble, Frame(0, d / 2 + 0.15, 0, y=B + wallH + 0.66))
rake_len = math.hypot(w / 2 + 0.38, 1.5)
rake_ang = math.atan2(1.5, w / 2 + 0.3)
for sx in (-1, 1):
    kb.box('body', rake_len, 0.14, 0.62, sx * (w / 4 + 0.15), B + wallH + 0.66 + 0.78, d / 2 + 0.41, stone, rz=-sx * rake_ang)
    kb.box('body', 0.28, 0.24, 0.32, sx * (w / 2 + 0.22), B + wallH + 0.78, d / 2 + 0.41, stone)
kb.box('body', 0.36, 0.26, 0.36, 0, B + wallH + 0.66 + 1.58, d / 2 + 0.41, stone)
kb.cyl('body', 0.42, 0.08, 0, B + wallH + 1.18, d / 2 + 0.67, brass, verts=24, axis='z')
# the entrance plaque's stone pedestal and brass backing frame (the plaque itself is the game's)
kb.box('body', 0.45, 0.72, 0.32, -2.95, 0.86, d / 2 + 0.75, stone)
kb.box('body', 1.56, 0.38, 0.08, -2.95, 1.24, d / 2 + 0.84, brass)
# base cornice round the stone base (under the floor line), pilasters, friezes
kb.box('body', w + 1.1, 0.12, d + 1.1, 0, 0.44, 0, stone)
for px, pz in ((-w / 2 - 0.08, -d / 2), (w / 2 + 0.08, -d / 2), (-w / 2 - 0.08, 0), (w / 2 + 0.08, 0)):
    kb.box('body', 0.24, wallH, 0.24, px, B + wallH / 2, pz, stone)
kb.box('body', w + 0.24, 0.18, 0.12, 0, B + wallH - 0.12, -d / 2 - 0.06, stone)
for side in ('left', 'right'):
    f = kb.face(side, w, d)
    for lz in (-1.6, 1.4, d / 2 - 0.6):
        kb.lamp('body', f, lz, B + 2.6, dark, bulb)
    kb.box('body', d + 0.12, 0.18, 0.1, 0, B + wallH - 0.12, 0.04, stone, f)

# --- Roof (cutaway): the drawn slab, with a lead-capped ridge and coping ---------------------------
kb.box('roof', w + 0.6, 0.25, d + 1.4, 0, B + wallH + 0.3, 0.3, roofm)
kb.box('roof', w + 0.4, 0.05, 0.3, 0, B + wallH + 0.45, 0.3, lead)
kb.box('roof', w + 0.6, 0.06, 0.06, 0, B + wallH + 0.45, 0.3 - (d + 1.4) / 2 + 0.03, lead)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings', 'museum.glb')
kb.finish(os.path.abspath(out), meta={'building': 'museum', 'units_per_model': 1 / 1.6}, render=os.environ.get('KELO_RENDER'))
