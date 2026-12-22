# 15/16 in combination wrench: Klein 68421, 12.5 in long (0.318 m, kleintools.com), standing on its open end so a hand takes the shank.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('chrome', (0.78, 0.79, 0.81), metal=1.0, rough=0.22)
L, T = 0.318, 0.009
o = extrude_poly([(-0.0085, 0.04), (0.0085, 0.04), (0.0075, L - 0.034), (-0.0075, L - 0.034)], 0.007, m=steel); bevel_obj(o, 0.002)
# the open end: a head 50 mm wide, its 24 mm jaw turned 15 degrees
a = math.radians(15); head = []
for i in range(25):
    t = math.radians(-58 + i * 296 / 24); head.append((0.0255 * math.cos(t), 0.0245 * math.sin(t)))
head += [(-0.0119, -0.004), (-0.0095, 0.008), (0.0095, 0.008), (0.0119, -0.004)]
head = [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a) + 0.0255) for x, y in head]
o = extrude_poly(head, T, m=steel); lo = min(v.co.y for v in o.data.vertices)
for v in o.data.vertices: v.co.y -= lo
# the box end: a ring with a 12-sided hole
n = 36; me = bpy.data.meshes.new('box'); vs = []; fs = []
for z in (-T / 2, T / 2):
    for i in range(n):
        t = 2 * math.pi * i / n; vs.append((0.0185 * math.cos(t), L - 0.0185 + 0.0185 * math.sin(t), z))
    for i in range(n):
        t = 2 * math.pi * i / n; r = 0.0125 if i % 3 else 0.0137; vs.append((r * math.cos(t), L - 0.0185 + r * math.sin(t), z))
for i in range(n):
    j = (i + 1) % n; fs += [(i, n + i, n + j, j), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i), (i, j, 2 * n + j, 2 * n + i), (n + i, 3 * n + i, 3 * n + j, n + j)]
me.from_pydata(vs, [], fs); o = bpy.data.objects.new('box', me); bpy.context.collection.objects.link(o); o.data.materials.append(steel)
for o in bpy.context.scene.objects: o.rotation_euler = (math.pi / 2, 0, 0)
export('combination-wrench')
