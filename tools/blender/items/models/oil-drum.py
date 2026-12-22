# 55 gal (205 L) tight-head steel drum: 23 in across the hoops, 34.5 in high (0.584 x 0.876 m; the standard US drum), green, waste-oil label.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
green = mat('paint', (0.07, 0.29, 0.16), metal=0.3, rough=0.4)
steel = mat('bung', (0.66, 0.67, 0.69), metal=1.0, rough=0.35)
white = mat('label', (0.92, 0.91, 0.84), rough=0.6); yellow = mat('hazard', (0.95, 0.74, 0.08), rough=0.55); dark = mat('ink', (0.1, 0.1, 0.1), rough=0.6)
H, R = 0.876, 0.286
def hoop(z): return [(R, z - 0.02), (0.292, z - 0.007), (0.292, z + 0.007), (R, z + 0.02)]
lathe([(0, 0.018), (R - 0.008, 0.018), (R - 0.006, 0), (R + 0.004, 0), (R + 0.004, 0.012), (R, 0.018)] + hoop(H / 3) + hoop(2 * H / 3) + [(R, H - 0.018), (R + 0.004, H - 0.012), (R + 0.004, H), (R - 0.006, H), (R - 0.008, H - 0.018), (0, H - 0.018)], m=green, steps=40)
cyl(0.034, 0.014, loc=(0.19, 0, H - 0.012), m=steel, verts=20); cyl(0.017, 0.012, loc=(-0.2, 0, H - 0.012), m=steel, verts=14)
def patch(a0, a1, z0, z1, m, r):
    n = 8; vs = [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n), z) for z in (z0, z1) for i in range(n + 1)]
    me = bpy.data.meshes.new('p'); me.from_pydata(vs, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
f = -math.pi / 2
patch(f - 0.42, f + 0.42, 0.35, 0.53, white, R + 0.0008); patch(f - 0.42, f + 0.42, 0.49, 0.53, yellow, R + 0.0014)
for z in (0.46, 0.43, 0.4): patch(f - 0.33, f + (0.33 if z > 0.42 else 0.1), z, z + 0.012, dark, R + 0.0014)
export('oil-drum')
