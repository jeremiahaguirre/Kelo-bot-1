# A campfire's bed: a ring of eleven rounded river stones 11 to 18 cm long round a 0.78 m fire, six round logs 6 to 8 cm thick laid in to the middle, burnt black
# and cracked at their inner ends with bark left on the outer, ash, and coals in the middle (est. sizes; js/pastimes.js, 1.6 units a metre).
# Materials the game drives: glow (coals and cracks, js/realfire.js). Origin: the middle on the ground.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
from mathutils import noise, Vector, Matrix
reset(); random.seed(12)
stones = [mat('river stone %s' % n, c, rough=0.75) for n, c in (('grey', (0.30, 0.30, 0.30)), ('brown', (0.40, 0.34, 0.27)))]
bark = mat('bark', (0.24, 0.17, 0.12), rough=0.95); char = mat('char', (0.022, 0.020, 0.019), rough=0.9); end = mat('end', (0.60, 0.45, 0.28), rough=0.9)
ash = mat('ash', (0.36, 0.35, 0.33), rough=1.0); coal = mat('coal', (0.03, 0.026, 0.024), rough=0.95); glow = mat('glow', (0.05, 0.02, 0.012), rough=0.95)
def link(name, bm, mats, idx=None):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    if idx:
        for p in me.polygons: p.material_index = idx(p)
    return o
def pebble(size, at, turn, m, sub=3, rough=0.10, seed=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        d = v.co.normalized(); k = 1 + rough * noise.noise(d * 1.1 + Vector((seed, 0, 0))) * 2 + rough * 0.25 * noise.noise(d * 3 + Vector((0, seed, 0)))
        q = d * k; v.co = Vector((math.copysign(abs(q.x) ** 0.92, q.x) * size[0], math.copysign(abs(q.y) ** 0.92, q.y) * size[1], q.z * size[2]))
    bm.transform(Matrix.Translation(at) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(random.uniform(-0.12, 0.12), 4, 'X')); return link('stone', bm, [m])
N = 11
for i in range(N):
    a = 2 * math.pi * (i + random.uniform(-0.10, 0.10)) / N; L, W, H = random.uniform(0.078, 0.096), random.uniform(0.058, 0.075), random.uniform(0.046, 0.064); r = 0.385 + random.uniform(-0.012, 0.012)
    pebble((L, W, H), (r * math.cos(a), r * math.sin(a), H * 0.72), a + math.pi / 2 + random.uniform(-0.25, 0.25), stones[(i * 7 + i // 3) % 4 % 2], sub=2, seed=i * 3.1)
# ash, a low heap
bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=False, segments=16, radius=0.30); c = bm.verts.new((0, 0, 0.030)); E = [e for e in bm.edges]
R = [[v for v in bm.verts if v is not c]]
R[0].sort(key=lambda v: math.atan2(v.co.y, v.co.x))
bmesh.ops.delete(bm, geom=E, context='EDGES') if False else None
for f, h in ((0.75, 0.014), (0.45, 0.026)): R.append([bm.verts.new((v.co.x * f, v.co.y * f, h + 0.008 * noise.noise(v.co * 14 + Vector((0, 0, f * 5))))) for v in R[0]])
for A, B in zip(R, R[1:]):
    for i in range(16): bm.faces.new((A[i], A[(i + 1) % 16], B[(i + 1) % 16], B[i]))
for i in range(16): bm.faces.new((R[-1][i], R[-1][(i + 1) % 16], c))
for v in R[0]: v.co.z = 0.001
link('ash', bm, [ash])
# the logs: round, the inner ends burnt to a blunt point, cracked across and along like alligator skin, coals glowing in the cracks underneath
def log(p0, p1, r, seed):
    a, b = Vector(p0), Vector(p1); d = b - a; L = d.length; d.normalize(); q = d.to_track_quat('X', 'Z').to_matrix().to_4x4(); n, s = 11, 15; bm = bmesh.new(); rows = []; hot = {}
    for j in range(s + 1):
        t = j / s; burnt = max(0.0, min(1.0, (t - 0.38) / 0.12)); row = []
        for i in range(n):
            g = 2 * math.pi * i / n; k = 1 + 0.05 * noise.noise(Vector((t * 5 + seed, math.cos(g) * 1.5, math.sin(g) * 1.5)))
            k -= (1 - burnt) * 0.10 * max(0, 1 - abs(noise.noise(Vector((t * 3 + seed, math.cos(g) * 4, math.sin(g) * 4)))) * 6)
            crack = burnt * (0.11 if (j % 2 == 0) != (i % 3 == 0 and (j // 2) % 2 == 0) else 0.0); k -= crack + burnt * (0.10 + 0.10 * abs(noise.noise(Vector((t * 9, g, seed)))))
            k *= 1 - 0.75 * max(0, (t - 0.88) / 0.12) ** 1.6
            v = bm.verts.new(a + q @ Vector((t * L, math.cos(g) * r * k, math.sin(g) * r * k))); row.append(v); hot[v] = burnt * (1 if crack > 0.05 else 0)
        rows.append(row)
    for A, B in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    M = {}
    for f in bm.faces:
        t = (f.calc_center_median() - a).dot(d) / L; f.material_index = 2 if len(f.verts) > 4 and t < 0.1 else 1 if t > 0.42 + 0.05 * noise.noise(f.calc_center_median() * 40) else 0
        if f.material_index == 1 and f.normal.z < 0.35 and t < 0.93 and sum(hot.get(v, 0) for v in f.verts) >= 2 and random.random() < 0.6: f.material_index = 3
    return link('log', bm, [bark, char, end, glow])
for i in range(6):
    a = 2 * math.pi * i / 6 + random.uniform(-0.16, 0.16); up = 0.075 if i % 2 == 0 else 0.135; r = random.uniform(0.031, 0.040); o = 0.30 + random.uniform(-0.01, 0.02)
    log((o * math.cos(a), o * math.sin(a), r + 0.006 + (0 if i % 2 == 0 else 0.030)), (0.035 * math.cos(a + 0.9), 0.035 * math.sin(a + 0.9), up), r, i * 4.7)
# coals
for i in range(34):
    a, r = random.uniform(0, 6.283), 0.205 * math.sqrt(random.random()); s = random.uniform(0.010, 0.023)
    pebble((s * 1.2, s, s * 0.8), (r * math.cos(a), r * math.sin(a), 0.026 * (1 - r / 0.3) + s * 0.6), a * 3, glow if i % 5 < 3 else coal, sub=1, rough=0.2, seed=i)
export('campfire')
