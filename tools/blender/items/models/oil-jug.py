# 1 US gal jug of 15W-40 engine oil: 8.2 x 3.81 x 12.88 in (0.208 x 0.097 x 0.327 m, walmart.com for Shell Rotella T4), plain label.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
teal = mat('hdpe', (0.06, 0.33, 0.36), rough=0.4)
cap = mat('cap', (0.93, 0.75, 0.1), rough=0.45)
white = mat('label', (0.92, 0.93, 0.92), rough=0.55)
dark = mat('ink', (0.12, 0.14, 0.18), rough=0.6)
def loft(rows, m, n=28):
    vs = []; fs = []
    for z, hx, hy, cx, p in rows:
        for i in range(n):
            t = 2 * math.pi * i / n; c, s = math.cos(t), math.sin(t)
            vs.append((cx + hx * math.copysign(abs(c) ** p, c), hy * math.copysign(abs(s) ** p, s), z))
    for k in range(len(rows) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    fs += [tuple(range(n))[::-1], tuple((len(rows) - 1) * n + i for i in range(n))]
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
loft([(0, 0.096, 0.041, 0, 0.35), (0.008, 0.103, 0.0475, 0, 0.35), (0.175, 0.104, 0.0485, 0, 0.35), (0.215, 0.094, 0.044, 0.008, 0.45), (0.25, 0.056, 0.034, 0.036, 0.7), (0.285, 0.024, 0.024, 0.052, 1), (0.297, 0.02, 0.02, 0.052, 1)], teal)
cyl(0.0225, 0.03, loc=(0.052, 0, 0.312), m=cap, verts=20)
# the handle: a loop from the neck down to the shoulder
P = [(0.036, 0.27), (0.0, 0.288), (-0.04, 0.283), (-0.072, 0.258), (-0.084, 0.215), (-0.082, 0.18)]
for (x, z), (x2, z2) in zip(P, P[1:]): strut((x, 0, z), (x2, 0, z2), 0.0125, teal, verts=12); sphere(0.0125, loc=(x2, 0, z2), m=teal, seg=12, rings=6)
for s in (-1, 1): box((0.15, 0.0008, 0.12), loc=(0, s * 0.0487, 0.095), m=white); box((0.15, 0.0008, 0.03), loc=(0, s * 0.0491, 0.125), m=dark); box((0.09, 0.0008, 0.008), loc=(0, s * 0.0491, 0.075), m=dark)
export('oil-jug')
