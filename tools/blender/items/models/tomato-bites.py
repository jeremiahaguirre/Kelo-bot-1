# A ribbed heritage (beefsteak) tomato, 85 mm across and 60 mm high (est.; beefsteaks run 3 to 5 in), with its green star; bite1 to bite5.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
skin = mat('tomato skin', (0.80, 0.13, 0.08), rough=0.22); flesh = mat('tomato flesh', (0.92, 0.36, 0.24), rough=0.25); green = mat('tomato star', (0.24, 0.43, 0.14), rough=0.8); seed = mat('tomato seeds', (0.93, 0.78, 0.42), rough=0.4)
R = 0.0425
bpy.ops.mesh.primitive_uv_sphere_add(segments=42, ring_count=18, radius=R, location=(0, 0, 0.03)); p = bpy.context.object
for v in p.data.vertices:
    x, y, z = v.co; a = math.atan2(y, x); u = z / R; top = max(0.0, u - 0.55) / 0.45
    k = (1 + 0.045 * math.cos(a * 7 + 0.6 * math.sin(a * 2)) * (0.35 + 0.65 * max(0, u + 0.2))) / 1.045
    v.co = (x * k, y * k, z * 0.70 - 0.010 * top * top)
p.data.materials.append(skin); apply(p)
def star():
    s = []
    for i in range(6):
        a = i / 6 * math.tau + 0.2; o = box((0.022, 0.006, 0.0012), loc=(0.012 * math.cos(a), 0.012 * math.sin(a), 0.0535), m=green, rot=(0, 0.12, a)); s.append(o)
    s.append(cyl(0.0022, 0.012, loc=(0, 0, 0.056), m=green, rot=(0.25, 0, 0), verts=8, r2=0.0016)); return s
B = [(0.036, 0.004, 0.050, 0.020), (0.020, 0.032, 0.046, 0.020), (0.026, -0.030, 0.044, 0.020), (0.030, 0.014, 0.024, 0.020), (-0.012, 0.036, 0.040, 0.019), (0.002, -0.036, 0.034, 0.019), (0.004, 0.010, 0.050, 0.020)]
out = [p]
for n in (1, 2, 3, 5, 7): out.append(bitten(p, B[:n], flesh, 5))
for i, o in enumerate(out):
    parts = [o]
    if i < 5: parts += star()
    join(parts, 'bite%d' % i)
export_states('tomato-bites')
