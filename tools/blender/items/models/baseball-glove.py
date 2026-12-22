# Fielder's baseball glove, 12 in pattern (infield/pitcher size; the pattern is measured along the front from the heel over the pocket to the
# tip of the index finger, Rawlings and Wilson size charts): 0.305 m. Width about 0.25 m open, est. For the left hand, lying on its back, pocket up.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
hide = mat('leather_tan', (0.58, 0.37, 0.2), rough=0.72)
dark = mat('leather_pocket', (0.47, 0.28, 0.14), rough=0.8)
bind = mat('leather_binding', (0.30, 0.15, 0.07), rough=0.75)
lace = mat('rawhide_lace', (0.83, 0.68, 0.45), rough=0.85)
def cup(x, y):                                   # the pocket: a bowl round the root of the web
    return 0.03 + 2.1 * ((x - 0.012) ** 2 + (y - 0.01) ** 2)
def link(name, vs, fs, m):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def tube(name, pts, m, n=10, flat=0.8):          # pts: (x, y, z, r); rounded ends
    P = [Vector(p[:3]) for p in pts]; R = [p[3] for p in pts]
    a = (P[1] - P[0]).normalized(); b = (P[-1] - P[-2]).normalized()
    P = [P[0] - a * R[0] * 0.8, P[0] - a * R[0] * 0.45] + P + [P[-1] + b * R[-1] * 0.45, P[-1] + b * R[-1] * 0.8]
    R = [R[0] * 0.45, R[0] * 0.85] + R + [R[-1] * 0.85, R[-1] * 0.45]
    vs = []; fs = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = t.cross(Vector((0, 0, 1))).normalized(); u = s.cross(t)
        for k in range(n): q = 2 * math.pi * k / n; vs.append(tuple(p + s * R[i] * math.cos(q) + u * R[i] * flat * math.sin(q)))
    for i in range(len(P) - 1):
        for k in range(n): j = (k + 1) % n; fs.append((i * n + k, i * n + j, (i + 1) * n + j, (i + 1) * n + k))
    fs += [tuple(range(n)), tuple(range((len(P) - 1) * n, len(P) * n))]
    return link(name, vs, fs, m)
def on(x0, y0, x1, y1, r0, r1, bow=0.0, n=6, up=0.0):   # a run along the bowl, bowed sideways
    out = []
    for i in range(n):
        t = i / (n - 1); x = x0 + (x1 - x0) * t + bow * math.sin(math.pi * t); y = y0 + (y1 - y0) * t
        out.append((x, y, cup(x, y) + up, r0 + (r1 - r0) * t))
    return out
# four fingers and the thumb, stuffed, side by side
F = [(-0.076, 0.0, -0.112, 0.112, 0.0265, 0.021, -0.006), (-0.043, 0.012, -0.069, 0.148, 0.026, 0.021, -0.003),
     (-0.006, 0.016, -0.022, 0.165, 0.026, 0.021, 0.0), (0.031, 0.012, 0.024, 0.160, 0.026, 0.0215, 0.003)]
for i, (x0, y0, x1, y1, r0, r1, b) in enumerate(F): tube('finger%d' % i, on(x0, y0, x1, y1, r0, r1, b), hide)
tube('thumb', on(0.062, -0.05, 0.122, 0.085, 0.029, 0.021, 0.012), hide)
# the palm: a pad with the pocket pressed into it, thick at the heel, the hand's room behind it
vs = []; fs = []; N = 28; K = 7; cx, cy = -0.006, -0.032
def rim(q, k): c, s = math.cos(q), math.sin(q); return cx + 0.093 * k * math.copysign(abs(c) ** 0.8, c), cy + 0.088 * k * math.copysign(abs(s) ** 0.8, s)
for side in (1, -1):
    for i in range(K):
        k = (i + 0.02) / (K - 1) if i < K - 1 else 1.0
        for j in range(N):
            x, y = rim(2 * math.pi * j / N, k); e = 1 - k ** 4
            pad = 0.014 * max(0.0, -(y - cy) / 0.088) * math.sin(math.pi * min(1, k)) if side > 0 else 0
            vs.append((x, y, cup(x, y) + (0.004 + 0.010 * e + pad if side > 0 else -0.004 - 0.026 * e)))
for s in range(2):
    for i in range(K - 1):
        for j in range(N): a = s * K * N + i * N; b = (j + 1) % N; fs.append((a + j, a + b, a + N + b, a + N + j))
for j in range(N): b = (j + 1) % N; fs.append(((K - 1) * N + j, (K - 1) * N + b, (2 * K - 1) * N + b, (2 * K - 1) * N + j))
fs += [tuple(range(N)), tuple(range(K * N, K * N + N))]
link('palm', vs, fs, dark)
# binding round the palm and the heel, the wrist strap behind
ring = [rim(2 * math.pi * j / 40, 1.0) for j in range(24, 38)]
tube('heel', [(x, y, cup(x, y) + 0.002, 0.0125) for x, y in ring], bind, n=8)
tube('strap', [(x, -0.1 - 0.012 * (1 - (x / 0.08) ** 2), cup(x, -0.1) - 0.006 - 0.008 * (1 - (x / 0.08) ** 2), 0.013) for x in (-0.066, -0.04, -0.01, 0.02, 0.05)], bind, n=8, flat=0.35)
# an H web between the index finger and the thumb: two uprights, a bar and the lacing
def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(2))
I0, I1, T0, T1 = (0.046, 0.022), (0.047, 0.158), (0.076, 0.0), (0.118, 0.092)
def web(u, v, up=0.0): p = lerp(lerp(I0, I1, v), lerp(T0, T1, v), u); return (p[0], p[1], cup(*p) + up)
def band(name, pts, r, m, flat=0.4): tube(name, [(*p, r) for p in pts], m, n=8, flat=flat)
for u in (0.33, 0.67): band('web_post', [web(u, v / 6) for v in range(7)], 0.0095, hide)
band('web_bar', [web(u / 4, 0.62) for u in range(5)], 0.0125, hide)
band('web_top', [web(u / 5, 1.0, 0.002) for u in range(6)], 0.0085, bind, flat=0.7)
for v in (0.18, 0.34, 0.48, 0.78, 0.9): band('web_lace', [web(u / 4, v, 0.003) for u in range(5)], 0.0028, lace, flat=0.8)
# lacing through the fingertips and round the heel
def at(i, t): x0, y0, x1, y1, r0, r1, b = F[i]; x = x0 + (x1 - x0) * t + b * math.sin(math.pi * t); y = y0 + (y1 - y0) * t; return (x, y, cup(x, y) + 0.0155)
band('tip_lace', [at(0, 0.8), at(1, 0.8), at(2, 0.82), at(3, 0.84)], 0.0028, lace, flat=0.8)
for j in range(1, 13, 2):
    x, y = ring[j]; d = Vector((x - cx, y - cy, 0)).normalized() * 0.0125
    band('heel_lace', [(x - d.x, y - d.y, cup(x, y) + 0.008), (x, y, cup(x, y) + 0.014), (x + d.x, y + d.y, cup(x, y) + 0.006)], 0.0026, lace, flat=0.8)
low = min((o.matrix_world @ Vector(c)).z for o in bpy.context.scene.objects for c in o.bound_box)
for o in list(bpy.context.scene.objects): o.location.z -= low; apply(o)
export('baseball-glove')
