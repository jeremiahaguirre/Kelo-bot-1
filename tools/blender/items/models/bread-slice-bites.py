# A slice of whole-wheat sandwich bread, 110 mm wide, 105 mm high, 14 mm thick (a common pan loaf's slice, est.), standing on its lower crust; bite1 to bite5 from the top corner down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
crust = mat('bread crust', (0.52, 0.30, 0.14), rough=0.8); crumb = mat('bread crumb', (0.86, 0.72, 0.50), rough=0.95)
pts = [(-0.046, 0.0), (0.046, 0.0), (0.049, 0.012), (0.048, 0.060)] + [(0.048 * math.copysign(abs(math.cos(a)) ** 0.75, math.cos(a)) * 1.14, 0.074 + 0.031 * math.sin(a)) for a in [math.radians(d) for d in range(-10, 191, 14)]] + [(-0.048, 0.060), (-0.049, 0.012)]
def prism(k, t, m):
    c = (0, 0.052); q = [((x - c[0]) * k + c[0], (z - c[1]) * k + c[1]) for x, z in pts]; n = len(q)
    v = [(x, -t / 2, z) for x, z in q] + [(x, t / 2, z) for x, z in q]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
s = prism(1.0, 0.0132, crust); s.data.materials.append(crumb)
for f in s.data.polygons: f.material_index = 1 if abs(f.normal.y) > 0.9 else 0
rim = prism(1.0, 0.0132, crust); only(s)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for f in s.data.polygons: f.select = abs(f.normal.y) > 0.9
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.inset(thickness=0.003, depth=0.0004); bpy.ops.object.mode_set(mode='OBJECT')
for f in s.data.polygons:
    if not f.select: f.material_index = 0
bpy.data.objects.remove(rim, do_unlink=True)
B = [(0.050, 0, 0.100, 0.021), (0.022, 0, 0.106, 0.021), (-0.008, 0, 0.104, 0.022), (0.046, 0, 0.074, 0.021), (-0.040, 0, 0.098, 0.022), (0.016, 0, 0.080, 0.022), (-0.018, 0, 0.076, 0.022), (-0.046, 0, 0.066, 0.021), (0.044, 0, 0.048, 0.020)]
out = [s]
for n in (1, 3, 5, 7, 9): out.append(bitten(s, B[:n], crumb, 4))
for i, o in enumerate(out): join([o], 'bite%d' % i)
export_states('bread-slice-bites')
