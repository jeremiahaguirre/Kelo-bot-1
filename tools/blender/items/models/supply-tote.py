# Tote of workshop supplies: an Akro-Mils 35180 Nest & Stack tote, 18 x 11 x 6 in (0.457 x 0.280 x 0.152 m,
# farnell.com/datasheets/165446.pdf), with a tape roll, a spray can, a glue bottle, a box and a rag in it (inside its height).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
grey = mat('tote', (0.45, 0.49, 0.54), rough=0.55)
dark = mat('dark', (0.1, 0.1, 0.12), rough=0.6)
red = mat('red', (0.75, 0.12, 0.1), rough=0.4)
card = mat('card', (0.72, 0.56, 0.36), rough=0.85)
white = mat('white', (0.92, 0.92, 0.9), rough=0.4)
rag = mat('rag', (0.2, 0.38, 0.6), rough=0.95)
def ring(hx, hy, z): return [(-hx, -hy, z), (hx, -hy, z), (hx, hy, z), (-hx, hy, z)]
def loft(rings, m, name):
    me = bpy.data.meshes.new(name); vs = [v for r in rings for v in r]; fs = []
    for k in range(len(rings) - 1):
        for i in range(4): fs.append((k * 4 + i, k * 4 + (i + 1) % 4, (k + 1) * 4 + (i + 1) % 4, (k + 1) * 4 + i))
    fs.append((3, 2, 1, 0)); n = 4 * (len(rings) - 1); fs.append((n, n + 1, n + 2, n + 3))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
# tapered walls, a rolled rim, the inside and its floor
loft([ring(0.203, 0.119, 0), ring(0.2185, 0.13, 0.14), ring(0.2285, 0.14, 0.14), ring(0.2285, 0.14, 0.152), ring(0.2145, 0.126, 0.152), ring(0.199, 0.115, 0.005)], grey, 'tote')
for x in (-0.14, -0.07, 0, 0.07, 0.14):  # ribs
    for s in (-1, 1): box((0.008, 0.006, 0.125), loc=(x, s * 0.1275, 0.072), m=grey, rot=(-s * 0.079, 0, 0))
for s in (-1, 1): box((0.004, 0.1, 0.024), loc=(s * 0.2185, 0, 0.118), m=dark)  # hand holds in the ends
torus(0.036, 0.014, loc=(-0.14, 0.05, 0.022), m=dark, maj=20, mn=6)
cyl(0.033, 0.12, loc=(-0.14, -0.055, 0.066), m=red, verts=18); cyl(0.022, 0.018, loc=(-0.14, -0.055, 0.135), m=white, verts=14)
box((0.11, 0.09, 0.1), loc=(-0.02, 0.05, 0.056), m=card, bevel=0.002); box((0.111, 0.025, 0.002), loc=(-0.02, 0.05, 0.107), m=white)
cyl(0.028, 0.095, loc=(0.075, 0.055, 0.053), m=white, verts=16); cyl(0.012, 0.035, loc=(0.075, 0.055, 0.118), m=red, verts=12, r2=0.004)
sphere(0.055, loc=(0.13, -0.045, 0.05), m=rag, seg=10, rings=6, scale=(1.0, 0.85, 0.8))
sphere(0.045, loc=(0.03, -0.05, 0.045), m=rag, seg=9, rings=5, scale=(1.3, 0.9, 0.8))
export('supply-tote')
