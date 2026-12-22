# Leather MIG/stick welding gloves, sewn to fit Kelo: three fingers and a thumb over his own (js/kelo-body.js
# buildKeloHand), with a loose gauntlet cuff. Pattern after the Lincoln Electric K2979 (split leather hand, dark
# 5 in. cuff, light welt; lincolnelectric.com K2979-ALL), whose 14 in. are a person's hand. Lying slack as a pair,
# palms down, cuffs toward the front. js/weldgloves.js takes these same two gloves to put on: every point is told by
# where it lies here (WELD_GLOVE there has the same numbers), so change both together.
# All sizes below in the hand's own units (1.6 to the metre): y from his wrist, + to the elbow, fingers at -y;
# z across the hand, the thumb at +z; h up from the table through the back of the hand.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
U = 1 / 1.6
hide = mat('hide', (0.5, 0.17, 0.1), rough=0.9)
cuff = mat('cuff', (0.13, 0.11, 0.1), rough=0.9)
seam = mat('welt', (0.85, 0.68, 0.32), rough=0.8)
H = 0.022                       # the glove's middle over the table
APART = 0.121                   # each glove's middle from the pair's middle
KNUCKLE = -0.083
FINGERS = [(0.034, 0.24), (0.0, 0.0), (-0.034, -0.24)]   # where each one starts across the hand, how far it fans out
THUMB = (-0.032, 0.046, 0.75)  # y, z, how far it stands out
# (y, half width, half height) of the slack hand and cuff
HAND = [(0.06, 0.080, 0.0165), (0.03, 0.078, 0.0165), (0.0, 0.069, 0.0170), (-0.03, 0.062, 0.0185), (-0.06, 0.060, 0.0185), (-0.083, 0.057, 0.0165), (-0.094, 0.046, 0.0120)]
CUFF = [(0.026, 0.082, 0.0185), (0.05, 0.086, 0.0190), (0.08, 0.090, 0.0200), (0.11, 0.095, 0.0205), (0.14, 0.100, 0.0210), (0.17, 0.106, 0.0212), (0.20, 0.111, 0.0216), (0.235, 0.115, 0.0218)]

def tube(rings, m, n=28, caps=False, wrinkle=0.0):
    vs = []; fs = []
    for k, (y, w, h) in enumerate(rings):
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a)
            e = 0.8                                            # (a little squarer than an ellipse: two sheets sewn at the edge)
            f = 1 + wrinkle * math.sin(y * 95 + 3 * math.cos(a) + (1.7 if s > 0 else 0))
            vs.append((w * math.copysign(abs(c) ** e, c), y, H + h * f * math.copysign(abs(s) ** e, s)))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if caps: fs.append(tuple(range(n))); fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o.data.materials.append(m)
    return o

def finger(y, z, out, length, w, h, m):
    # a flat-lying finger: rounded rings from inside the hand to its rounded tip, `length` from its knuckle
    r = [(0.02 - (length - w + 0.02) * i / 8, w * (1 - 0.06 * i / 8), h * (1 - 0.06 * i / 8)) for i in range(9)]
    for q in (0.4, 0.7, 0.9, 0.985): a = math.asin(q); r.append((w - length - w * q, w * 0.94 * math.cos(a), h * 0.94 * math.cos(a)))
    o = tube(r, m, 16, True)
    c, s = math.cos(out), math.sin(out)
    for v in o.data.vertices: px, py = v.co.x, v.co.y; v.co.x = z + px * c - py * s; v.co.y = y + px * s + py * c
    return o

def mods(o, *what):
    bpy.context.view_layer.objects.active = o
    for kind, kw in what:
        md = o.modifiers.new(kind, kind)
        for a, v in kw.items(): setattr(md, a, v)
        bpy.ops.object.modifier_apply(modifier=md.name)

def glove(side):
    before = set(bpy.context.scene.objects)
    parts = [tube(HAND, hide, 28, True)]
    parts += [finger(KNUCKLE, z, out, 0.080, 0.0205, 0.0145, hide) for z, out in FINGERS]
    parts += [finger(THUMB[0], THUMB[1], THUMB[2], 0.068, 0.0215, 0.0150, hide)]
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); hand = bpy.context.object
    # one skin over all of it, evenly cut so that it can bend anywhere
    mods(hand, ('REMESH', dict(mode='VOXEL', voxel_size=0.0078, use_smooth_shade=True)), ('SMOOTH', dict(factor=0.5, iterations=2)))
    hand.data.materials.clear(); hand.data.materials.append(hide)
    bm = bmesh.new(); bm.from_mesh(hand.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > 0.047], context='FACES')
    for v in bm.verts:                                         # worn: shallow dents and folds, deeper at the knuckles
        x, y, z = v.co; k = math.sin(x * 61 + 1) * math.cos(y * 73) + 0.6 * math.sin(x * 117 - y * 91)
        v.co.z = H + (z - H) * (1 + 0.055 * k + 0.05 * math.sin(y * 240) * math.exp(-((y - KNUCKLE) / 0.02) ** 2))
    bm.to_mesh(hand.data); bm.free()
    fine = []                                                  # the cuff, a ring every 7 mm or so
    for i in range(19):
        y = CUFF[0][0] + (CUFF[-1][0] - CUFF[0][0]) * i / 18; j = max(k for k in range(len(CUFF) - 1) if CUFF[k][0] <= y + 1e-9); a, b = CUFF[j], CUFF[j + 1]; t = (y - a[0]) / (b[0] - a[0])
        fine.append((y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
    tube(fine, cuff, 32, wrinkle=0.07)
    lip = CUFF[-1]; tube([(lip[0] - 0.006, lip[1] - 0.004, lip[2] - 0.004), (lip[0] + 0.001, lip[1] - 0.004, lip[2] - 0.004), (lip[0] + 0.0035, lip[1], lip[2]), (lip[0] + 0.001, lip[1] + 0.0025, lip[2] + 0.0022), (lip[0] - 0.012, lip[1] + 0.0018, lip[2] + 0.0018)], cuff, 32)   # hemmed over
    w = CUFF[0]; tube([(w[0] - 0.004, w[1] - 0.004, w[2] - 0.002), (w[0] - 0.003, w[1] + 0.002, w[2] + 0.0025), (w[0] + 0.003, w[1] + 0.002, w[2] + 0.0025), (w[0] + 0.004, w[1] - 0.002, w[2])], seam, 32)
    for o in [o for o in bpy.context.scene.objects if o not in before]:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:   # blender: x across, y toward the fingers (glTF -z), z up. side +1: the thumb at +x
            v.co = Vector(((v.co.x * side + side * APART) * U, -v.co.y * U, v.co.z * U))
        if side > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(o.data); bm.free()
glove(1); glove(-1)
export('welding-gloves')
