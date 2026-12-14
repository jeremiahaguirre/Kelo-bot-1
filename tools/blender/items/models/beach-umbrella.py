# Striped beach umbrella standing open: canopy 1.8 m across, 2.0 m tall on its pole.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
pole = mat('pole', (0.85, 0.85, 0.86), metal=0.8, rough=0.35)
c1 = mat('stripe1', (0.9, 0.2, 0.2), rough=0.8)
c2 = mat('stripe2', (0.97, 0.95, 0.9), rough=0.8)
strut((0, 0, 0), (0, 0, 1.95), 0.016, pole, verts=10)
# canopy: 8 triangular gores from the top to the rim, slightly drooping
N = 8; R = 0.9; top = (0, 0, 2.0); rimz = 1.72
for k in range(N):
    a0 = 2 * math.pi * k / N; a1 = 2 * math.pi * (k + 1) / N
    pts = [top]
    for j in range(5):
        a = a0 + (a1 - a0) * j / 4
        sag = 0.025 * math.sin(math.pi * j / 4)
        pts.append((R * math.cos(a), R * math.sin(a), rimz + sag))
    me = bpy.data.meshes.new('gore%d' % k)
    verts = [pts[0]] + pts[1:]
    faces = [(0, i, i + 1) for i in range(1, 5)]
    # give it thickness so it is not a paper sheet: second skin 1 cm below
    off = len(verts)
    verts += [(x, y, z - 0.01) for x, y, z in verts]
    faces += [(off + 0, off + i + 1, off + i) for i in range(1, 5)]
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('gore%d' % k, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(c1 if k % 2 else c2)
    strut((0, 0, 1.97), (R * math.cos(a0), R * math.sin(a0), rimz - 0.005), 0.004, pole, verts=4)
sphere(0.025, loc=(0, 0, 2.0), m=pole, seg=10, rings=5)
export('beach-umbrella')
