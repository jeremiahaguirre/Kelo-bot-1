# Funnel cake on a paper plate: plate 9 in (0.229 m) across, the cake 0.19 m across and 0.04 m high (est.): one string of batter laid over itself, sugar on top.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset(); random.seed(8)
plate = mat('plate', (0.94, 0.93, 0.9), rough=0.8); dough = mat('dough', (0.72, 0.41, 0.13), rough=0.6); sugar = mat('sugar', (0.98, 0.97, 0.95), rough=0.95)
lathe([(0.0, 0.0), (0.078, 0.0), (0.086, 0.003), (0.112, 0.0115), (0.1145, 0.0125), (0.1145, 0.0137), (0.111, 0.0128), (0.085, 0.0045), (0.077, 0.0016), (0.0, 0.0016)], plate, steps=48)
def string(seed, z0, R, r, n, m):
    random.seed(seed); ph = [random.random() * 6.28 for _ in range(4)]
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(n - 1)
    for i in range(n):
        u = i / (n - 1); a = u * 6.283 * 9.0 + ph[0]; q = R * (0.56 + 0.40 * math.sin(a * 0.37 + ph[1]) + 0.05 * math.sin(a * 2.3 + ph[2]))
        sp.points[i].co = (q * math.cos(a), q * math.sin(a), z0 + 0.0042 * math.sin(a * 1.71 + ph[3]) + 0.006 * (1 - (q / R) ** 2), 1)
    o = bpy.data.objects.new('s', cu); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(m); return o
for k in range(3): string(21 + k, 0.012 + 0.0085 * k, 0.095 - 0.006 * k, 0.0058, 170, dough)
top = [v for o in bpy.data.objects if o.name.startswith('s') and o.type == 'MESH' for v in o.data.vertices if v.co.z > 0.029]
random.seed(2)
for v in random.sample(top, min(90, len(top))):
    s = random.uniform(0.003, 0.0062); sphere(s, loc=(v.co.x, v.co.y, v.co.z - s * 0.2), m=sugar, seg=6, rings=4, scale=(1, 1, 0.35))
export('funnel-cake')
