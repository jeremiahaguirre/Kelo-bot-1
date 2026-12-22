# House flag pole with its flag rolled round it: 1.83 m (6 ft), 25 mm aluminium, ball on top, two snap rings (est. from common catalogue sizes). Butt down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
alu = mat('aluminium', (0.80, 0.81, 0.83), metal=0.85, rough=0.35)
gold = mat('gold ball', (0.83, 0.65, 0.22), metal=0.85, rough=0.28)
cap = mat('cap', (0.10, 0.10, 0.11), rough=0.6)
red = mat('flag cloth', (0.70, 0.10, 0.13), rough=0.95)
white = mat('flag white cloth', (0.93, 0.93, 0.91), rough=0.95)
cyl(0.0135, 0.03, loc=(0, 0, 0.015), m=cap, verts=18)
cyl(0.0125, 1.75, loc=(0, 0, 0.895), m=alu, verts=20)
cyl(0.0140, 0.02, loc=(0, 0, 0.93), m=alu, verts=20)                              # the joint of its two halves
sphere(0.03, loc=(0, 0, 1.80), m=gold, seg=22, rings=14)
cyl(0.015, 0.02, loc=(0, 0, 1.768), m=gold, verts=18)
# the flag, 0.9 m high at the pole, wound round it: a spiral of cloth, looser at its outer edge
def wound(z0, z1, a0, a1, r0, r1, m):
    n, k = 34, 7; me = bpy.data.meshes.new('flag'); bm = bmesh.new(); g = []
    for j in range(k + 1):
        z = z0 + (z1 - z0) * j / k; row = []
        for i in range(n + 1):
            t = i / n; a = a0 + (a1 - a0) * t; r = r0 + (r1 - r0) * t + 0.0012 * math.sin(3 * a + 9 * z)
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        g.append(row)
    for j in range(k):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('flag', me); bpy.context.collection.objects.link(o)
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.0012; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s')
    from kelo_lib import _finish
    return _finish(o, m, None)
wound(0.78, 1.38, 0, 4.4 * math.pi, 0.0135, 0.027, red)
wound(1.38, 1.68, 0, 4.4 * math.pi, 0.0135, 0.027, white)
for z in (0.80, 1.66): torus(0.0155, 0.0022, loc=(0, 0, z), m=gold, maj=20, mn=6)
torus(0.0285, 0.003, loc=(0, 0, 1.06), m=cap, maj=22, mn=6)                       # the band that keeps it rolled
export('flag-pole')
