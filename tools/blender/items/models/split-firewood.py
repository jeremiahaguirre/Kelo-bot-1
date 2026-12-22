# An armload of split firewood: 16 in (0.41 m) splits, quarters and halves of 0.09-0.14 m rounds, bark on the round side,
# stacked 0.425 x 0.48 x 0.42 m, about 0.09 m3 (js/landscape.js FIREWOOD_LOAD_M3 is 0.1; 16 in is the common stove length).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
bark = mat('bark', (0.3, 0.22, 0.16), rough=0.95); bark2 = mat('bark2', (0.4, 0.31, 0.23), rough=0.95)
face = mat('split', (0.83, 0.66, 0.43), rough=0.85); face2 = mat('split2', (0.74, 0.54, 0.32), rough=0.85)
end = mat('end', (0.8, 0.63, 0.4), rough=0.9); ring = mat('ring', (0.62, 0.44, 0.25), rough=0.9)
import random; random.seed(11)
def split(y, z, R, turn, arc, L=0.41):
    """A wedge of a round: its point at the heart, the bark round the outside; lies along x, middle at (y, z)."""
    n = max(4, round(arc / 0.3)); pts = [(0.0, 0.0)] + [(R * random.uniform(0.95, 1.04) * math.cos(-arc / 2 + arc * i / n), R * random.uniform(0.95, 1.04) * math.sin(-arc / 2 + arc * i / n)) for i in range(n + 1)]
    cy = sum(p[0] for p in pts) / len(pts); X = random.uniform(-0.008, 0.008); segs = 4; k = len(pts)
    off = [(0, 0)] + [(random.uniform(-.003, .003), random.uniform(-.003, .003)) for _ in range(segs - 1)] + [(0, 0)]
    vs = []; fs = []; ms = []
    for s in range(segs + 1):
        x = X - L / 2 + L * s / segs
        for i, (a, b) in enumerate(pts):
            a2 = a - cy + (off[s][0] if i == 0 else 0); b2 = b + off[s][1]
            vs.append((x, y + a2 * math.cos(turn) - b2 * math.sin(turn), z + a2 * math.sin(turn) + b2 * math.cos(turn)))
    sb = random.random() < 0.5; sf = random.random() < 0.55
    for s in range(segs):
        for i in range(k):
            j = (i + 1) % k; fs.append((s * k + i, s * k + j, (s + 1) * k + j, (s + 1) * k + i)); ms.append((1 if sf else 2) if i == 0 or j == 0 else (0 if sb else 3))
    fs += [tuple(range(k))[::-1], tuple(segs * k + i for i in range(k))]; ms += [4, 4]
    me = bpy.data.meshes.new('w'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('w', me); bpy.context.collection.objects.link(o)
    for m in (bark, face, face2, bark2, end): me.materials.append(m)
    for p, m in zip(me.polygons, ms): p.material_index = m
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for e in (-1, 1):   # growth rings on the cut ends
        for f in (0.45, 0.75):
            q = [(f * a - cy, f * b) for a, b in pts[1:]]
            for (a, b), (c, d) in zip(q, q[1:]):
                P = lambda a, b: (X + e * (L / 2 + 0.0004), y + a * math.cos(turn) - b * math.sin(turn), z + a * math.sin(turn) + b * math.cos(turn))
                strut(P(a, b), P(c, d), 0.0011, ring, verts=3)
Q = math.pi / 2
for y, z, R, t, a in (
    (-0.155, 0.055, 0.12, -Q, 1.5), (-0.05, 0.052, 0.115, Q, 1.6), (0.055, 0.055, 0.12, -Q, 1.55), (0.158, 0.052, 0.115, Q, 1.5),
    (-0.11, 0.142, 0.12, Q, 1.6), (0.0, 0.147, 0.125, -Q, 1.5), (0.11, 0.142, 0.115, Q, 1.6),
    (-0.06, 0.232, 0.115, -Q, 1.6), (0.05, 0.232, 0.12, Q, 1.55), (0.0, 0.315, 0.085, 0.35, 3.0)):
    split(y, z, R, t + random.uniform(-.09, .09), a)
export('split-firewood')
