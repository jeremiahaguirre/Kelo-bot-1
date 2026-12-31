# A light cotton neck scarf as a costume rail has it (est. from a 50 cm square neckerchief, folded on the bias to a band): neck-scarf.glb folded
# to a band 0.50 x 0.095 x 0.012 m, four layers thick, soft folds along it and thin tapered ends; neck-scarf-worn.glb the same cloth round Kelo's
# neck (his neck 0.25 m across), gathered in folds, knotted in front, two short ends on his chest. The colour is set in the game (js/lashops.js).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
import bpy

def grid(name, rows, m, closed=False):
    """rows: rings of points (each ring closed); the first and last capped unless the tube closes on itself"""
    n, k = len(rows), len(rows[0]); v = [p for r in rows for p in r]; f = []
    for i in range(n if closed else n - 1):
        for j in range(k):
            a, b = i * k + j, i * k + (j + 1) % k; c, d = ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j
            f.append((a, b, c, d))
    if not closed: f += [tuple(reversed(range(k))), tuple(range((n - 1) * k, n * k))]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    o.select_set(False); return o

# --- folded: a flat band, its long sides round folds, three layers seen as grooves along the front fold
reset(); cotton = mat('cotton', (0.8, 0.8, 0.8), rough=0.95)
L, W, H, N = 0.50, 0.095, 0.012, 40
rows = []
for i in range(N + 1):
    t = i / N; x = (t - 0.5) * L; end = min(1, (0.5 - abs(t - 0.5)) / 0.16); w = W * (0.30 + 0.70 * math.sin(end * math.pi / 2)); h = H * (0.45 + 0.55 * end)
    ring = []
    for q in range(20):
        a = 2 * math.pi * q / 20; c, s = math.cos(a), math.sin(a)
        y = w / 2 * math.copysign(abs(c) ** 0.55, c); z = h / 2 * math.copysign(abs(s) ** 0.5, s)
        if s > 0.05: z += 0.0016 * math.sin(y * 210 + 0.8 * math.sin(x * 17)) * end   # (the folds along it)
        ring.append((x, y + 0.003 * math.sin(x * 23), max(-h / 2, z) + h / 2))
    rows.append(ring)
grid('band', rows, cotton); export('neck-scarf')

# --- worn: gathered round the neck, higher at the nape, knotted in front (-Y, his face's side)
import kelo_lib; kelo_lib._mats.clear()
reset(); cotton = mat('cotton', (0.8, 0.8, 0.8), rough=0.95)
R, rows = 0.130, []
for i in range(56):
    a = 2 * math.pi * i / 56; c, s = math.cos(a), math.sin(a); front = max(0, -s) ** 3; ring = []
    th = 0.017 - 0.004 * front; tall = 0.030 - 0.010 * front
    for q in range(18):
        b = 2 * math.pi * q / 18; fold = 1 + 0.13 * math.sin(3 * b + 2.2 * math.sin(a * 2) + a) + 0.05 * math.sin(5 * b - 3 * a)
        r = R + 0.006 * front + th * math.cos(b) * fold; ring.append((r * c, r * s, 0.012 - 0.018 * front + tall * math.sin(b) * fold))
    rows.append(ring)
grid('ring', rows, cotton, closed=True)
sphere(0.019, loc=(0, -0.153, -0.006), m=cotton, seg=16, rings=10, scale=(1.15, 0.85, 1.0))   # the knot
for sd in (-1, 1):
    rows = []
    for i in range(13):
        t = i / 12; w = 0.010 + 0.026 * math.sin(min(1, t * 1.25) * math.pi / 2) - (0.030 * max(0, t - 0.72) / 0.28); x = sd * (0.006 + 0.040 * t ** 0.8); z = -0.010 - 0.072 * t; y = -0.158 - 0.016 * math.sin(t * math.pi * 0.62)
        ring = []
        for q in range(14):
            a = 2 * math.pi * q / 14; u = w * math.cos(a); d = 0.0032 * math.sin(a) + 0.004 * math.sin(u * 190 + t * 2) * min(1, t * 3)
            ring.append((x + u, y + d, z + sd * 0.35 * u))
        rows.append(ring)
    grid('end' + str(sd), rows, cotton)
export('neck-scarf-worn')
