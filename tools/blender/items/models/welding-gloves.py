# Leather MIG/stick welding gloves: Lincoln Electric K2979, 14 in long (0.356 m) with a 5 in gauntlet cuff
# (lincolnelectric.com K2979-ALL, airgas.com), lying as a pair.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
hide = mat('hide', (0.5, 0.17, 0.1), rough=0.9)
cuff = mat('cuff', (0.13, 0.11, 0.1), rough=0.9)
seam = mat('welt', (0.85, 0.68, 0.32), rough=0.8)
def glove(cx, cz, s, tilt):
    before = set(bpy.context.scene.objects)
    N = 20
    def tube(rings, m):
        vs = []; fs = []
        for y, rx, rz, x in rings:
            for i in range(N): a = 2 * math.pi * i / N; vs.append((x + rx * math.cos(a), y, 0.03 + rz * math.sin(a)))
        for k in range(len(rings) - 1):
            for i in range(N): j = (i + 1) % N; fs.append((k * N + i, k * N + j, (k + 1) * N + j, (k + 1) * N + i))
        fs.append(tuple(range((len(rings) - 1) * N, len(rings) * N)))
        me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o.data.materials.append(m)
    tube([(-0.178, 0.074, 0.03, 0), (-0.11, 0.062, 0.028, 0), (-0.051, 0.05, 0.026, 0)], cuff)
    tube([(-0.17, 0.069, 0.025, 0), (-0.178, 0.071, 0.027, 0)], cuff)
    tube([(-0.055, 0.052, 0.027, 0), (0.0, 0.057, 0.027, 0), (0.045, 0.058, 0.024, 0), (0.07, 0.05, 0.018, 0)], hide)
    torus(0.052, 0.003, loc=(0, -0.052, 0.03), m=seam, rot=(math.pi / 2, 0, 0), maj=20, mn=4); bpy.context.object.scale.z = 1; bpy.context.object.scale.y = 0.53
    for x, y1, r in ((-0.043, 0.128, 0.0135), (-0.0145, 0.158, 0.015), (0.0145, 0.1625, 0.0155), (0.043, 0.148, 0.0145)):
        strut((x * 0.95, 0.05, 0.03), (x * 1.04, y1, 0.026), r, hide, verts=10); sphere(r, loc=(x * 1.04, y1, 0.026), m=hide, seg=10, rings=6)
    strut((-s * 0.045, -0.01, 0.03), (-s * 0.082, 0.06, 0.032), 0.0185, hide, verts=10, r2=0.0165); sphere(0.0165, loc=(-s * 0.082, 0.06, 0.032), m=hide, seg=10, rings=6)
    for o in [o for o in bpy.context.scene.objects if o not in before]:
        apply(o); o.location = (cx, 0, cz); o.rotation_euler = (0, 0, tilt); apply(o)
glove(-0.085, 0, 1, 0); glove(0.085, 0, -1, 0)
export('welding-gloves')
