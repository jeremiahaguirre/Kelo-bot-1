# Corn dog on its stick: 0.216 m long over all, the batter 0.135 m long and 0.044 m thick (est., a fair's 8.5 in stick), a line of mustard. It lies along x.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
batter = mat('batter', (0.62, 0.3, 0.075), rough=0.6); wood = mat('stick', (0.8, 0.62, 0.38), rough=0.8); mustard = mat('mustard', (0.93, 0.62, 0.05), rough=0.3)
R = 0.022
pts = [(0.0, 0.0), (0.009, 0.0008), (0.016, 0.005), (0.0205, 0.013), (R, 0.03), (0.0215, 0.055), (R, 0.08), (0.0215, 0.103), (0.019, 0.121), (0.0125, 0.131), (0.0055, 0.135), (0.0, 0.1352)]
o = lathe(pts, batter, steps=28); o.rotation_euler = (0, math.radians(90), 0); o.location = (-0.0272, 0, R); apply(o)
import random; random.seed(3)
for v in o.data.vertices:
    a = v.co; k = 1 + 0.03 * math.sin(a.x * 210 + a.y * 160) * math.cos(a.z * 190 + a.x * 60)
    v.co.y *= k; v.co.z = R + (a.z - R) * k
cyl(0.0028, 0.095, loc=(-0.0605, 0, R), m=wood, rot=(0, math.radians(90), 0), verts=10)
cu = bpy.data.curves.new('m', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0026; cu.bevel_resolution = 2; cu.use_fill_caps = True
n = 60; sp = cu.splines.new('POLY'); sp.points.add(n - 1)
for i in range(n):
    u = i / (n - 1); x = -0.008 + 0.098 * u; w = 0.0095 * math.sin(u * math.pi * 11); sp.points[i].co = (x, w, R + math.sqrt(max(0, (R + 0.0008) ** 2 - w * w)), 1)
q = bpy.data.objects.new('m', cu); bpy.context.collection.objects.link(q); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = q; q.select_set(True); bpy.ops.object.convert(target='MESH'); q = bpy.context.object; q.data.materials.clear(); q.data.materials.append(mustard)
export('corn-dog')
