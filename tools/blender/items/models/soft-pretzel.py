# Soft pretzel, king size (5 oz): 0.155 m across (est.), twisted, with coarse salt.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
dough = mat('dough', (0.6, 0.31, 0.11), rough=0.45)
salt = mat('salt', (0.97, 0.96, 0.93), rough=0.6)
# one end to the middle of the bottom curve: over the other strand at the first crossing, under it at the second
path = [(-0.04, -0.046, 0.015), (-0.026, -0.024, 0.014), (0, -0.006, 0.013), (0.013, 0.007, 0.007), (0, 0.022, 0.0), (-0.02, 0.041, 0), (-0.044, 0.044, 0), (-0.063, 0.026, 0), (-0.067, 0, 0), (-0.054, -0.032, 0), (-0.029, -0.05, 0), (0, -0.056, 0)]
other = [0.015, 0.008, 0.0, 0.007, 0.013, 0.003] + [0] * 6   # the other strand's heights
full = path + [(-x, y, other[i]) for i, (x, y, z) in reversed(list(enumerate(path[:-1])))]
cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0115; cu.bevel_resolution = 3; cu.resolution_u = 4; cu.use_fill_caps = True
sp = cu.splines.new('NURBS'); sp.points.add(len(full) - 1); sp.order_u = 4; sp.use_endpoint_u = True
for i, p in enumerate(full):
    sp.points[i].co = (*p, 1); e = min(i, len(full) - 1 - i); sp.points[i].radius = (0.6, 0.68, 0.76, 0.85, 0.92)[e] if e < 5 else 1.1
o = bpy.data.objects.new('p', cu); bpy.context.collection.objects.link(o)
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(dough)
import random; random.seed(5)
vs = [v for v in o.data.vertices if v.normal.z > 0.75]
for v in random.sample(vs, 34):
    s = random.uniform(0.0016, 0.0028); box((s, s, s), loc=(v.co.x, v.co.y, v.co.z + s * 0.25), m=salt, rot=(random.random() * 3, random.random() * 3, random.random() * 3))
export('soft-pretzel')
