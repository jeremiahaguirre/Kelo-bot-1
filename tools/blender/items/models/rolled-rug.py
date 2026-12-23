# A 1.6 x 2.3 m wool rug rolled up: 1.60 m long, 0.17 m across, its spiral showing at both ends, pile side out, tied twice with twine (est.). Lies along X.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
wool = mat('rug wool', (0.52, 0.13, 0.15), rough=1.0)
back = mat('rug back cloth', (0.80, 0.70, 0.52), rough=1.0)
border = mat('rug border wool', (0.85, 0.74, 0.50), rough=1.0)
twine = mat('twine', (0.72, 0.60, 0.40), rough=0.95)
L, R, turns, th = 1.6, 0.083, 6.0, 0.0125
def rolled(x0, x1, r, m, t0=0.0, t1=1.0, thick=th * 0.94):
    n = 132; bm = bmesh.new(); me = bpy.data.meshes.new('roll'); rows = []
    for i in range(n + 1):
        t = t0 + (t1 - t0) * i / n; a = 2 * math.pi * turns * t; q = 0.008 + (r - 0.008) * t; q2 = q - thick * 0.5; q1 = q + thick * 0.5
        y, z = math.cos(a), math.sin(a)
        rows.append([bm.verts.new((x, y * k, z * k + R + 0.0062)) for x, k in ((x0, q1), (x1, q1), (x1, q2), (x0, q2))])
    for a, b in zip(rows, rows[1:]):
        for j in range(4): bm.faces.new((a[j], b[j], b[(j + 1) % 4], a[(j + 1) % 4]))
    for e in (rows[0], rows[-1]): bm.faces.new(e)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('roll', me); bpy.context.collection.objects.link(o)
    from kelo_lib import _finish
    return _finish(o, m, None)
rolled(-L / 2 + 0.09, L / 2 - 0.09, R, wool)
for s in (-1, 1): rolled(*sorted((s * (L / 2 - 0.09), s * L / 2)), R, border)
rolled(-L / 2 - 0.0005, L / 2 + 0.0005, R - 0.0045, back, thick=th * 0.3)
for x in (-0.45, 0.45):
    for d in (-0.004, 0.004): torus(R + 0.0062, 0.0032, loc=(x + d, 0, R + 0.0062), m=twine, rot=(0, math.pi / 2, 0), maj=36, mn=6)
    sphere(0.009, loc=(x, 0, 2 * R + 0.018), m=twine, seg=8, rings=6)
export('rolled-rug')
