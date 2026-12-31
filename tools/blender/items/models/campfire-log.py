# A log to sit on at the fire: a pine trunk 0.42 m through and 0.78 m long (js/pastimes.js PASTIME_LOG, 1.6 units a metre), thick ridged bark, two knots,
# sawn ends with growth rings and drying cracks, the top hewn flat and worn smooth, 0.21 m wide. Lies along x, origin its middle on the ground; sat on at 0.39 m.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
from mathutils import noise, Vector
reset(); random.seed(5)
R, L, TOP, N, S = 0.21, 0.78, 0.39, 48, 10
bark = mat('bark', (0.30, 0.21, 0.15), rough=0.95); worn = mat('worn', (0.62, 0.47, 0.31), rough=0.7); end = mat('end', (0.72, 0.55, 0.36), rough=0.9); ring = mat('ring', (0.50, 0.34, 0.20), rough=0.9)
flat = TOP - R; KN = [(-0.2, 2.45, 0.05), (0.17, 0.35, 0.045)]
def rad(x, a):
    n = noise.noise(Vector((x * 3.0, math.cos(a) * 9, math.sin(a) * 9)))            # plates of bark, long along the trunk
    g = abs(noise.noise(Vector((x * 4.0 + 7, math.cos(a) * 14, math.sin(a) * 14))))  # furrows between them
    r = R * (1 + 0.012 * math.sin(3 * a + 1)) - 0.004 + 0.007 * n - 0.016 * max(0, 1 - g * 6)
    for kx, ka, kr in KN:
        d = math.hypot(x - kx, R * math.atan2(math.sin(a - ka), math.cos(a - ka))); r += 0.016 * math.exp(-(d / kr) ** 2 * 2)
    return r
vs, fs, ms = [], [], []
for s in range(S + 1):
    x = -L / 2 + L * s / S
    for i in range(N):
        a = 2 * math.pi * i / N; r = rad(x, a); y, z = r * math.cos(a), r * math.sin(a)
        if z > flat: z = flat - 0.003 * math.exp(-(y / 0.06) ** 2) * math.exp(-(x / 0.2) ** 2)   # (a little hollow where he sits)
        if z < -R + 0.003: z = -R + 0.003                                              # (it has settled into the ground)
        vs.append((x, y, z + R))
top = lambda i, s: all(vs[q][2] > TOP - 0.006 for q in (s * N + i, s * N + (i + 1) % N))
for s in range(S):
    for i in range(N):
        j = (i + 1) % N; fs.append((s * N + i, s * N + j, (s + 1) * N + j, (s + 1) * N + i)); ms.append(1 if top(i, s) and top(i, s + 1) else 0)
fs += [tuple(range(N))[::-1], tuple(S * N + i for i in range(N))]; ms += [2, 2]
me = bpy.data.meshes.new('log'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('log', me); bpy.context.collection.objects.link(o)
for m in (bark, worn, end): me.materials.append(m)
for p, m in zip(me.polygons, ms): p.material_index = m
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
shade_smooth(o)
hy, hz = 0.012, R - 0.008                                                              # the heart, a little off the middle
rv, rf = [], []
def flat_ring(X, e, p, q):   # (a line of a ring, drawn flat on the end, 2.5 mm wide)
    d = Vector((q[0] - p[0], q[1] - p[1])).normalized() * 0.00125; n = (-d.y, d.x); k = len(rv)
    rv.extend([(X, p[0] - n[0], p[1] - n[1]), (X, q[0] - n[0], q[1] - n[1]), (X, q[0] + n[0], q[1] + n[1]), (X, p[0] + n[0], p[1] + n[1])]); rf.append((k, k + 1, k + 2, k + 3) if e > 0 else (k + 3, k + 2, k + 1, k))
for e in (-1, 1):
    X = e * (L / 2 + 0.0006)
    for f in (0.13, 0.27, 0.4, 0.53, 0.66, 0.79, 0.91):
        q = [(hy + ((R - 0.012) * math.cos(a) - hy) * f, hz + ((R - 0.012) * math.sin(a) + R - hz) * f) for a in [2 * math.pi * i / 20 for i in range(20)]]
        for (a, b), (c, d) in zip(q, q[1:] + q[:1]):
            if max(b, d) < TOP - 0.004 and min(b, d) > 0.014: flat_ring(X, e, (a, b), (c, d))
    for a, l in ((0.7, 0.13), (2.6, 0.10), (4.1, 0.15), (5.4, 0.08)):
        strut((X, hy, hz), (X, hy + l * math.cos(a), hz + l * math.sin(a)), 0.0022, ring, verts=3, r2=0.0004)
rm = bpy.data.meshes.new('rings'); rm.from_pydata(rv, [], rf); rm.materials.append(ring); bpy.context.collection.objects.link(bpy.data.objects.new('rings', rm))
export('campfire-log')
