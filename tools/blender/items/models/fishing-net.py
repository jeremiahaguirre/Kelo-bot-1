# Hand landing net: 0.43 x 0.33 m ash hoop, 0.23 m handle, 0.25 m deep knotless net; 0.66 m overall (est. from common trout nets).
# Lies flat, handle along -X, the bag of the net hanging up in the hoop.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('ash', (0.62, 0.4, 0.2), rough=0.5)
dark = mat('walnut', (0.3, 0.17, 0.09), rough=0.5)
cord = mat('cord', (0.16, 0.24, 0.2), rough=0.9)
brass = mat('brass', (0.8, 0.62, 0.25), metal=0.9, rough=0.35)
a, b, z = 0.215, 0.165, 0.012
n = 28
rim = [(a * math.cos(2 * math.pi * k / n), b * math.sin(2 * math.pi * k / n), z) for k in range(n)]
for k in range(n): strut(rim[k], rim[(k + 1) % n], 0.0085, wood, verts=8)
strut((-a, 0, z), (-a - 0.05, 0, z), 0.02, dark, r2=0.013)
strut((-a - 0.05, 0, z), (-a - 0.16, 0, z), 0.013, dark, verts=12)
strut((-a - 0.16, 0, z), (-a - 0.225, 0, z), 0.013, dark, verts=12, r2=0.017)
torus(0.009, 0.002, loc=(-a - 0.232, 0, z), m=brass, rot=(math.pi / 2, 0, 0), maj=12, mn=6)
m, rings = 18, 5
def pt(i, j):
    u = i / rings * math.pi / 2; t = 2 * math.pi * (j + 0.5 * (i % 2)) / m
    r = math.cos(u) ** 0.7 if i < rings else 0.06
    return (a * r * math.cos(t), b * r * math.sin(t), z + 0.25 * math.sin(u))
for i in range(rings):
    for j in range(m):
        o = j if i % 2 == 0 else j + 1
        strut(pt(i, j), pt(i + 1, j), 0.0012, cord, verts=3)
        strut(pt(i, j), pt(i + 1, o if i % 2 else j - 1), 0.0012, cord, verts=3)
export('fishing-net')
