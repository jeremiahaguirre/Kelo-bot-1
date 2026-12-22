# Full-size (4/4) cello: body 0.755 m long, bouts 0.34 and 0.44 m, waist 0.23 m, ribs 0.12 m, 1.24 m from the end pin plug to the scroll
# (the usual measures of a full-size cello, est.). Upright, its front to -Y (the game's +Z), the end pin pushed in.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
top = mat('spruce varnish', (0.72, 0.38, 0.14), rough=0.28)
rib = mat('maple varnish', (0.50, 0.22, 0.09), rough=0.28)
ebony = mat('ebony', (0.05, 0.04, 0.04), rough=0.4)
maple = mat('bridge maple', (0.85, 0.70, 0.46), rough=0.6)
steel = mat('strings', (0.78, 0.78, 0.80), metal=0.9, rough=0.3)
Z0 = 0.05
K = [(0.0, 0.02), (0.012, 0.10), (0.05, 0.172), (0.12, 0.212), (0.19, 0.220), (0.255, 0.205), (0.295, 0.186), (0.302, 0.180), (0.325, 0.140), (0.36, 0.120), (0.40, 0.115), (0.445, 0.122), (0.478, 0.142), (0.492, 0.150), (0.505, 0.155), (0.56, 0.170), (0.62, 0.168), (0.68, 0.148), (0.72, 0.112), (0.745, 0.06), (0.755, 0.028)]
def half(z):                                                                       # a smooth line through them, never past them
    d = [(q - p) / (b - a) for (a, p), (b, q) in zip(K, K[1:])]
    s = [d[0]] + [0 if u * v <= 0 else 2 * u * v / (u + v) for u, v in zip(d, d[1:])] + [d[-1]]
    for i, ((a, p), (b, q)) in enumerate(zip(K, K[1:])):
        if a <= z <= b + 1e-9:
            h = b - a; t = min(1, (z - a) / h)
            return p * (1 + 2 * t) * (1 - t) ** 2 + s[i] * h * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + s[i + 1] * h * t * t * (t - 1)
    return 0.02
zs = [0.755 * (1 - math.cos(math.pi * k / 72)) / 2 for k in range(73)]
edge = lambda s: [(-half(z) * s, z + Z0) for z in zs] + [(half(z) * s, z + Z0) for z in reversed(zs)]
extrude_poly(edge(0.975), 0.118, rib, rot=(math.pi / 2, 0, 0))
def plate(y, out, m):                                                              # an arched plate, overhanging the ribs
    n = 12; me = bpy.data.meshes.new('plate'); bm = bmesh.new(); rows = []
    for z in zs:
        w = half(z); row = []
        for i in range(n + 1):
            u = -1 + 2 * i / n; e = min(1, (1 - abs(u)) * 3.2) * min(1, min(z, 0.755 - z) / 0.09)
            row.append(bm.verts.new((u * w, y + out * 0.024 * (e * (2 - e)), z + Z0)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('plate', me); bpy.context.collection.objects.link(o)
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.005; md.offset = 0; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s')
    from kelo_lib import _finish
    return _finish(o, m, None)
plate(-0.061, -1, top); plate(0.061, 1, rib)
for s in (-1, 1):                                                                  # f-holes
    pts = [(s * 0.050, 0.445), (s * 0.058, 0.43), (s * 0.066, 0.40), (s * 0.072, 0.37), (s * 0.080, 0.34), (s * 0.090, 0.325)]
    for (a, b), (c, d) in zip(pts, pts[1:]): strut((a, -0.0855, b + Z0), (c, -0.0855, d + Z0), 0.0032, ebony, verts=6)
    for a, b in (pts[0], pts[-1]): sphere(0.007, loc=(a, -0.083, b + Z0), m=ebony, seg=10, rings=6, scale=(1, 0.5, 1))
strut((0, -0.075, 0.785 + 0.02), (0, -0.045, 1.09), 0.0175, rib, verts=16, r2=0.0145)   # neck
box((0.05, 0.10, 0.05), loc=(0, -0.022, 0.805), m=rib, bevel=0.008)
o = extrude_poly([(-0.031, 0), (0.031, 0), (0.0155, 0.585), (-0.0155, 0.585)], 0.012, ebony)  # fingerboard
o.rotation_euler = (math.pi / 2 - 0.105, 0, 0); o.location = (0, -0.128, 0.51); apply(o)
box((0.032, 0.036, 0.13), loc=(0, -0.04, 1.145), m=rib, bevel=0.005)              # peg box
scroll = [(0.030 * (1 - 0.72 * t) * math.cos(-0.6 + 4.6 * math.pi * t), 0.030 * (1 - 0.72 * t) * math.sin(-0.6 + 4.6 * math.pi * t)) for t in [k / 26 for k in range(27)]]
cyl(0.029, 0.03, loc=(0, -0.047, 1.211), m=rib, verts=26, rot=(0, math.pi / 2, 0)); cyl(0.013, 0.052, loc=(0, -0.047, 1.211), m=rib, verts=18, rot=(0, math.pi / 2, 0))
for s in (-1, 1):
    for (a, b), (c, d) in zip(scroll, scroll[1:]): strut((s * 0.0155, a - 0.047, b + 1.211), (s * 0.0155, c - 0.047, d + 1.211), 0.0035, rib, verts=6)
for z, s in ((1.10, 1), (1.125, -1), (1.15, 1), (1.175, -1)):
    strut((-s * 0.02, -0.045, z), (s * 0.052, -0.045, z), 0.0048, ebony, verts=8); sphere(0.0135, loc=(s * 0.064, -0.045, z), m=ebony, seg=12, rings=8, scale=(1.1, 0.45, 1))
extrude_poly([(-0.045, 0), (0.045, 0), (0.036, 0.05), (0.030, 0.088), (-0.030, 0.088), (-0.036, 0.05)], 0.008, maple, loc=(0, -0.088, 0.385 + Z0 - 0.02), rot=(math.pi / 2, 0, 0)).location = (0, 0, 0)
o = box((0.076, 0.082, 0.006), loc=(0, -0.121, 0.41), m=maple, bevel=0.002)        # the bridge stands off the top
o = extrude_poly([(-0.018, 0), (0.018, 0), (0.030, 0.235), (-0.030, 0.235)], 0.014, ebony)    # tailpiece
o.rotation_euler = (math.pi / 2 + 0.20, 0, 0); o.location = (0, -0.092, 0.085); apply(o)
for i in range(4):
    x = (i - 1.5)
    strut((x * 0.012, -0.143, 0.315), (x * 0.015, -0.163, 0.41), 0.0008, steel, verts=5)
    strut((x * 0.015, -0.163, 0.41), (x * 0.0058, -0.064, 1.095), 0.0008, steel, verts=5)
cyl(0.014, 0.05, loc=(0, 0, 0.032), m=ebony, verts=16, r2=0.018); cyl(0.005, 0.012, loc=(0, 0, 0.006), m=steel, verts=10)
export('cello')
