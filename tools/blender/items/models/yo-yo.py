# Wooden yo-yo with its string wound: 58 mm across, 35 mm wide, lying on its side.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
red = mat('halves', (0.85, 0.15, 0.15), rough=0.35)
string = mat('string', (0.97, 0.97, 0.95), rough=0.9)
rot = (math.pi / 2, 0, 0)
for s in (-1, 1):
    o = lathe([(0.0, 0.0), (0.029, 0.0), (0.029, 0.008), (0.024, 0.0155), (0.0, 0.0155)], red, steps=24)
    if s < 0:
        for v in o.data.vertices: v.co.z = -v.co.z
        o.data.flip_normals()
    o.location = (0, 0, 0.029); o.rotation_euler = rot; o.location.y = s * 0.002; apply(o)
cyl(0.012, 0.004, loc=(0, 0, 0.029), m=string, rot=rot, verts=16)
strut((0.0, 0, 0.017), (0.08, 0.0, 0.002), 0.0008, string, verts=4)
torus(0.008, 0.0012, loc=(0.085, 0, 0.0015), m=string, maj=10, mn=3)
export('yo-yo')
