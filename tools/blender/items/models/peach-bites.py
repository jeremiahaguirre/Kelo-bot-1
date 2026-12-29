# A ripe peach, 75 mm across (USDA size 60 to 64: 2 1/2 to 2 3/4 in and up; a large Okanagan one is about 3 in), with its seam, red cheek and stem dimple; bite1 to bite5 down to the stone.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
skin = mat('peach skin', (0.93, 0.55, 0.27), rough=0.85); cheek = mat('peach cheek', (0.78, 0.24, 0.17), rough=0.85); flesh = mat('peach flesh', (0.98, 0.76, 0.36), rough=0.35); stone = mat('peach stone', (0.42, 0.22, 0.12), rough=0.9)
R = 0.0375
bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=R, location=(0, 0, R)); p = bpy.context.object
for v in p.data.vertices:
    x, y, z = v.co; a = math.atan2(y, x); h = max(0.0, 1 - abs(a) / 0.28)                      # the seam, down one side
    k = 1 - 0.075 * h * math.sqrt(max(0, 1 - (z / R) ** 2)); top = max(0.0, z / R - 0.82) / 0.18
    v.co = (x * k, y * k, (z * 0.95) - 0.009 * top * top)
p.data.materials.append(skin); p.data.materials.append(cheek)
for f in p.data.polygons:
    c = f.center; f.material_index = 1 if c.y < -0.35 * R + 0.25 * R * math.sin(c.z * 190 + c.x * 90) and c.z > -0.7 * R else 0
apply(p)
B = [(0.030, 0.008, 0.060, 0.019), (0.004, 0.028, 0.064, 0.019), (0.034, -0.016, 0.040, 0.019), (-0.022, 0.012, 0.068, 0.019), (0.012, -0.030, 0.060, 0.019), (0.030, 0.022, 0.036, 0.018), (-0.026, -0.018, 0.058, 0.018)]
out = [p]
for n in (1, 2, 4, 5, 7): out.append(bitten(p, B[:n], flesh, 3))
for i, o in enumerate(out):
    parts = [o]
    if i:
        s = sphere(0.0125, loc=(0, 0, R), m=stone, seg=12, rings=8, scale=(0.8, 1.0, 1.25)); parts.append(s)
    join(parts, 'bite%d' % i)
export_states('peach-bites')
