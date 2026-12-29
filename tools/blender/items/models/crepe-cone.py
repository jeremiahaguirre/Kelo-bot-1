# A crepe folded into a cone in a paper sleeve: 0.2 m high, 0.1 m across its top (est., a 0.33 m crepe folded in eight), strawberries and cream. It stands on its point.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset(); random.seed(6)
paper = mat('paper', (0.93, 0.45, 0.58), rough=0.8); paper2 = mat('paper_white', (0.96, 0.94, 0.92), rough=0.8); crepe = mat('crepe', (0.86, 0.62, 0.29), rough=0.6); brown = mat('crepe_spots', (0.55, 0.29, 0.09), rough=0.65)
cream = mat('cream', (0.97, 0.94, 0.88), rough=0.4); berry = mat('strawberry', (0.74, 0.035, 0.04), rough=0.3); seed = mat('seed', (0.9, 0.7, 0.3), rough=0.5); sauce = mat('chocolate', (0.09, 0.035, 0.015), rough=0.25)
SQ = 0.62   # flattened front to back
def cone(z0, r0, z1, r1, m, wave=0.0, seam=0.0, n=44, t=0.0014, k=5):
    vs, fs = [], []
    for j in range(k):
        v = j / (k - 1); z = z0 + (z1 - z0) * v; r = r0 + (r1 - r0) * v
        for i in range(n + 1):
            u = i / n; a = u * 6.283 * (1 + seam); q = r * (1 + 0.05 * u) ; top = wave * (math.sin(a * 5 + 1) * 0.5 + math.sin(a * 3)) if j == k - 1 else 0
            vs.append((q * math.cos(a), q * math.sin(a) * SQ, z + top))
    for j in range(k - 1):
        for i in range(n): p = j * (n + 1) + i; fs.append((p, p + 1, p + n + 2, p + n + 1))
    me = bpy.data.meshes.new('c'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = t; s.offset = 0; bpy.ops.object.modifier_apply(modifier='s'); return o
cone(0.0, 0.004, 0.118, 0.037, paper, seam=0.12); cone(0.1185, 0.0372, 0.126, 0.0395, paper2, seam=0.12, k=2)
cone(0.03, 0.0105, 0.172, 0.0465, crepe, wave=0.004, seam=0.35, t=0.0024); cone(0.06, 0.017, 0.158, 0.040, crepe, wave=0.004, seam=0.2, t=0.002)
for i in range(26):
    a = random.random() * 6.28; z = random.uniform(0.132, 0.165); r = 0.0105 + (0.0465 - 0.0105) * (z - 0.03) / 0.142 + 0.0016
    sphere(random.uniform(0.0025, 0.005), loc=(r * 1.02 * math.cos(a), r * 1.02 * math.sin(a) * SQ, z), m=brown, seg=8, rings=5, scale=(0.7, 0.45, 1))
for x, y, z, s in ((0, 0, 0.158, 0.034), (-0.02, 0.003, 0.170, 0.019), (0.019, -0.002, 0.171, 0.0185), (0.0, 0.002, 0.179, 0.0165), (0.003, 0, 0.190, 0.009)): sphere(s, loc=(x, y, z), m=cream, seg=16, rings=10, scale=(1, 0.72, 0.8))
for i, (x, y, z, a) in enumerate(((-0.027, -0.014, 0.176, 0.5), (0.004, -0.0205, 0.181, -0.2), (0.029, -0.012, 0.177, -0.7), (-0.012, 0.0185, 0.184, 0.4), (0.018, 0.016, 0.182, -0.5))):
    o = lathe([(0.0, -0.013), (0.0045, -0.0105), (0.009, -0.002), (0.0098, 0.004), (0.007, 0.0088), (0.0, 0.0095)], berry, steps=14); o.rotation_euler = (0.5 if y < 0 else -0.5, a, 0); o.location = (x, y, z); apply(o)
for k in range(4): strut((-0.013 + k * 0.008, -0.0095, 0.1865 - 0.0012 * k), (-0.007 + k * 0.008, 0.0095, 0.1872 - 0.0012 * k), 0.0011, m=sauce, verts=6)
export('crepe-cone')
