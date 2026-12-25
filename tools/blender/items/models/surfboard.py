# 9 ft longboard, lying on its fins as on the ground: 2.74 m long, 0.557 m wide, 72 mm thick; nose toward +x, a set of three fins under the tail.
# One skin from nose to tail (a loft of cross-sections): round full nose, wide point a little ahead of the middle, square tail with soft
# corners, round rails, rocker. (Before 2026-12-24 its outline came to no width 20 cm before the nose, and a 2 cm strip stood out of it there.)
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
import bpy, bmesh
reset()
foam = mat('board', (0.97, 0.95, 0.88), rough=0.3)
stripe = mat('stripe', (0.1, 0.45, 0.7), rough=0.3)
fin = mat('fin', (0.15, 0.15, 0.17), rough=0.4)
L, W, T = 2.74, 0.557, 0.072
def width(t):                                   # half of it; t: 0 tail, 1 nose
    w = W / 2 * (1 - abs((t - 0.54) / (0.54 if t < 0.54 else 0.46)) ** (2.6 if t < 0.54 else 2.35) * (0.42 if t < 0.54 else 1.0)) if t < 0.54 else W / 2 * max(0.0, 1 - ((t - 0.54) / 0.46) ** 2.35) ** 0.56
    if t < 0.03: w *= 0.80 + 0.20 * math.sqrt(max(0.0, 1 - (1 - t / 0.03) ** 2))    # (the tail's soft corners)
    return max(w, 0.002)
def rocker(t): return 0.0765 + 0.129 * max(0.0, (t - 0.42) / 0.58) ** 2.4 + 0.042 * max(0.0, (0.42 - t) / 0.42) ** 2.2
def thick(t): return T * (0.30 + 0.70 * max(0.0, 1 - abs(2 * t - 1) ** 3.2) ** 0.7)
def mesh(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if len(faces) > 1 and name != 'stripe':     # (outside out: the game draws one side only)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return o
ts = [0, .006, .015, .03, .06, .11, .18, .26, .35, .45, .54, .63, .72, .79, .85, .895, .93, .955, .973, .986, .995, 1]
N = 16                                          # round each cross-section: a flat bottom, a crowned deck, full rails
def section(t):
    w, h, z = width(t), thick(t), rocker(t)
    out = []
    for k in range(N):
        a = 2 * math.pi * k / N; c, s = math.cos(a), math.sin(a)
        y = w * math.copysign(abs(c) ** 0.62, c) if abs(c) > 1e-9 else 0.0
        out.append((-L / 2 + L * t, y, z + h * (0.45 + (0.55 if s > 0 else 0.45) * math.copysign(abs(s) ** 0.8, s))))
    return out
def deck(t, y):                                 # the height of the deck there
    w = width(t); c = min(1.0, abs(y) / w) ** (1 / 0.62); return rocker(t) + thick(t) * (0.45 + 0.55 * math.sqrt(max(0.0, 1 - c * c)) ** 0.8)
verts = [v for t in ts for v in section(t)]; faces = []
for i in range(len(ts) - 1):
    for k in range(N):
        a, b = i * N + k, i * N + (k + 1) % N
        faces.append((a, a + N, b + N, b))
faces.append(tuple(range(N))); faces.append(tuple(reversed(range((len(ts) - 1) * N, len(ts) * N))))
mesh('board', verts, faces, foam)
# the stringer's line down the deck, and the leash's plug before the tail
line = [0.02, .06, .11, .18, .26, .35, .45, .54, .63, .72, .79, .85, .895, .93, .955, .973]
sv = [(-L / 2 + L * t, y, deck(t, y) + 0.0012) for t in line for y in (0.011, -0.011)]
mesh('stripe', sv, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(line) - 1)], stripe)
tp = 0.055; px = -L / 2 + L * tp
mesh('plug', [(px + 0.017 * math.cos(math.pi * k / 5), 0.045 + 0.017 * math.sin(math.pi * k / 5), deck(tp, 0.05) + 0.003) for k in range(10)], [tuple(range(10))], fin, False)
# the fins: raked back, thin, one in the middle and a smaller one on either side of it, toed in a little
def blade(x, y, long, deep, toe):
    t = (x + L / 2) / L; z = rocker(t) + 0.006
    prof = [(0.5, 0), (0.30, -0.36), (0.05, -0.68), (-0.28, -0.93), (-0.56, -1.0), (-0.62, -0.86), (-0.52, -0.55), (-0.46, -0.25), (-0.5, 0)]
    vs = []
    for side in (1, -1):
        for u, d in prof:
            th = 0.0045 * (1 + 0.6 * d); vs.append((x + u * long * math.cos(toe) - side * th * math.sin(toe), y + u * long * math.sin(toe) + side * th, z + d * deep))
    n = len(prof); f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    mesh('fin', vs, f, fin, False)
blade(-L / 2 + 0.26, 0.0, 0.15, 0.1055, 0.0)
blade(-L / 2 + 0.45, 0.165, 0.11, 0.083, -0.05); blade(-L / 2 + 0.45, -0.165, 0.11, 0.083, 0.05)
export('surfboard')
