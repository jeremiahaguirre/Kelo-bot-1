# One carrot pulled from the bed, tip up: the root 180 mm long and 34 mm at the crown (USDA: 5 1/2 in and longer, 3/4 to 1 1/2 in thick), its greens cut to 110 mm hang below.
# bite1 to bite6: shorter from the tip, the lighter core showing.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from food_lib import *
reset()
skin = mat('carrot skin', (0.93, 0.44, 0.10), rough=0.6); flesh = mat('carrot flesh', (0.98, 0.60, 0.22), rough=0.4); green = mat('carrot greens', (0.24, 0.50, 0.16), rough=0.85)
G, L = 0.11, 0.18
pts = [(0.0, G), (0.010, G + 0.0005), (0.0155, G + 0.004), (0.017, G + 0.012), (0.0165, G + 0.035), (0.0148, G + 0.07), (0.0122, G + 0.105), (0.009, G + 0.135), (0.0055, G + 0.158), (0.0022, G + 0.174), (0.0, G + L)]
fine = []
for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
    n = max(1, int((z1 - z0) / 0.006))
    for i in range(n): u = i / n; z = z0 + (z1 - z0) * u; r = r0 + (r1 - r0) * u; fine.append((r * (1 - 0.035 * (1 if (len(fine) % 3 == 0) else 0)), z))
fine.append(pts[-1])
root = lathe(fine, skin, steps=18); apply(root)
for v in root.data.vertices: v.co.x += 0.004 * math.sin((v.co.z - G) * 17)
def greens():
    rnd = random.Random(4); s = []
    for i in range(9):
        a = i / 9 * math.tau; lean = 0.10 + 0.25 * rnd.random(); ln = G * (0.72 + 0.28 * rnd.random()); top = (0.005 * math.cos(a), 0.005 * math.sin(a), G + 0.003)
        end = (top[0] + math.cos(a) * ln * lean, top[1] + math.sin(a) * ln * lean, max(0.003, G - ln)); s.append(strut(top, end, 0.0014, m=green, verts=5))
        for k in range(5):
            t = 0.35 + 0.14 * k; c = [top[j] + (end[j] - top[j]) * t for j in range(3)]
            for side in (-1, 1): s.append(sphere(0.010 * (1.15 - 0.1 * k), loc=(c[0] - math.sin(a) * 0.007 * side, c[1] + math.cos(a) * 0.007 * side, c[2]), m=green, seg=5, rings=3, scale=(0.75, 0.75, 0.35)))
    return s
for i, top in enumerate((L, 0.150, 0.122, 0.096, 0.072, 0.050, 0.030)):
    if i:
        z = G + top; r = 0.022; o = bitten(root, [(0.0, 0.0, G + L, L - top + 0.001)] if L - top < 0.02 else [], flesh, 7)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z + 0.1), rotation=(0.10, 0.16, 0.0)); t = bpy.context.object; t.scale = (0.1, 0.1, 0.2); t.data.materials.append(flesh); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = t; m.solver = 'EXACT'; only(o); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(t, do_unlink=True)
        o = bitten(o, [(0.008, 0.002, z + 0.004, 0.010)], flesh, i); 
    else: o = root.copy(); o.data = root.data.copy(); bpy.context.collection.objects.link(o)
    join([o], 'bite%d' % i)
for o in list(bpy.data.objects):
    if o.name.startswith('bite') is False: bpy.data.objects.remove(o, do_unlink=True)
join(greens(), 'greens')
export_states('carrot-bites')
