# A hand ice auger after a Mora/Rapala 150 mm: 1.20 m tall in use, a 150 mm spiral bit with two blades at its foot, a
# steel shaft bent out into a crank below a round top knob, an offset grip (length and width as sold; crank throw est. 0.14 m).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.62, 0.64, 0.66), metal=0.85, rough=0.35)
paint = mat('paint_red', (0.72, 0.10, 0.08), metal=0.1, rough=0.45)
blade = mat('blade', (0.85, 0.86, 0.88), metal=0.95, rough=0.2)
grip = mat('grip', (0.07, 0.07, 0.08), rough=0.8)
# the bit's core and its spiral: one and three quarter turns in 0.42 m
strut((0, 0, 0.0), (0, 0, 0.62), 0.013, paint, verts=14)
R, H0, H1, T = 0.075, 0.03, 0.45, 2.75
n = 84; vs = []; fs = []
for i in range(n + 1):
    u = i / n; a = 2 * math.pi * T * u; z = H0 + (H1 - H0) * u
    r1 = R * min(1, 0.25 + 6 * min(u, 1 - u) + (0.75 if u < 0.5 else 0))
    for dz in (0.0, 0.004):
        vs += [(0.011 * math.cos(a), 0.011 * math.sin(a), z + dz), (r1 * math.cos(a), r1 * math.sin(a), z + dz)]
for i in range(n):
    a, b = i * 4, (i + 1) * 4
    fs += [(a, a + 1, b + 1, b), (a + 2, b + 2, b + 3, a + 3), (a + 1, a + 3, b + 3, b + 1), (a, b, b + 2, a + 2)]
fs += [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)]
me = bpy.data.meshes.new('spiral'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('spiral', me); bpy.context.collection.objects.link(o); o.data.materials.append(paint)
# two blades, either side of the point
for s in (0, math.pi):
    b = box((0.062, 0.034, 0.004), loc=(0.042 * math.cos(s), 0.042 * math.sin(s), 0.026), m=blade, rot=(0.45, 0, s))
cyl(0.001, 0.03, loc=(0, 0, -0.0 + 0.015), m=blade, r2=0.013, verts=12)
# shaft up, out into the crank, up, back in to the top knob
C = 0.14
pts = [(0, 0, 0.60), (0, 0, 0.80), (C, 0, 0.86), (C, 0, 1.03), (0, 0, 1.09), (0, 0, 1.15)]
for p, q in zip(pts, pts[1:]): strut(p, q, 0.0095, steel, verts=12)
for p in pts[1:-1]: sphere(0.0095, loc=p, m=steel, seg=12, rings=8)
cyl(0.0165, 0.125, loc=(C, 0, 0.945), m=grip, verts=18)
cyl(0.017, 0.05, loc=(0, 0, 0.615), m=steel, verts=16)            # the joint where it folds, its wing screw
box((0.036, 0.004, 0.016), loc=(0.028, 0, 0.615), m=steel, bevel=0.0015)
lathe([(0, 1.145), (0.02, 1.148), (0.036, 1.162), (0.038, 1.176), (0.030, 1.192), (0.012, 1.200), (0, 1.200)], m=grip, steps=22)
export('ice-auger')
