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
CUFF = [(0.026, 0.0775, 0.0170), (0.05, 0.086, 0.0190), (0.08, 0.090, 0.0200), (0.11, 0.095, 0.0205), (0.14, 0.100, 0.0210), (0.17, 0.106, 0.0212), (0.20, 0.111, 0.0216), (0.235, 0.115, 0.0218)]

def tube(rings, m, n=28, caps=False, wrinkle=0.0):
    vs = []; fs = []
    for k, (y, w, h) in enumerate(rings):
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a)
            e = 0.8                                            # (a little squarer than an ellipse: two sheets sewn at the edge)
            f = 1 + wrinkle * math.sin(y * 95 + 3 * math.cos(a) + (1.7 if s > 0 else 0))
            if wrinkle: f = 1 + (f - 1) * min(1, max(0, (y - rings[0][0] - 0.012) / 0.03))   # (smooth where the hem lies on it)
            vs.append((w * math.copysign(abs(c) ** e, c), y, H + h * f * math.copysign(abs(s) ** e, s)))
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if caps: fs.append(tuple(range(n))); fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o.data.materials.append(m)
    return o

def finger(y, z, out, length, w, h, joint, m):
    # one glove finger, sewn by itself: a round root inside the hand (it turns there as his knuckle does, js/weldgloves.js),
    # full over the joint, a little slimmer between, a round tip; rings close together where it bends. l from its knuckle
    r = []
    for q in (0.92, 0.65, 0.3): c = math.sqrt(1 - q * q); r.append((w * q, w * c, h * 1.28 * c))   # (its round root)
    at = [0.0, 0.006, 0.012, 0.018] + [joint + d for d in (-0.012, -0.008, -0.004, 0.0, 0.004, 0.008, 0.012)] + [length - w - 0.006, length - w]
    for l in sorted(set(round(v, 5) for v in at)):
        f = 1 - 0.07 * math.sin(math.pi * min(1, l / joint)) - 0.05 * max(0, l - joint) / (length - w - joint); r.append((-l, w * f, h * f * (1 + 0.28 * max(0, 1 - l / 0.02) ** 1.5)))   # (higher over the knuckle)
    for q in (0.35, 0.62, 0.84, 0.965): c = 0.95 * math.sqrt(1 - q * q); r.append((w - length - w * q, w * c, h * c))
    o = tube(r, m, 12, True)
    c, s = math.cos(out), math.sin(out)
    for v in o.data.vertices: px, py = v.co.x, v.co.y; v.co.x = z + px * c - py * s; v.co.y = y + px * s + py * c
    return o

# A strip sewn round the cuff: (y, how far it stands off the leather), the same all round
def strip(prof, m):
    def at(y):
        y = min(CUFF[-1][0], max(CUFF[0][0], y)); j = max(k for k in range(len(CUFF) - 1) if CUFF[k][0] <= y); a, b = CUFF[j], CUFF[j + 1]; t = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
    return tube([(y, at(y)[0] + o, at(y)[1] + o) for y, o in prof], m, 32)

def glove(side):
    before = set(bpy.context.scene.objects)
    # the hand: palm and back in one, closed over the knuckles; every finger and the thumb its own piece sewn into it, so that
    # a closed fist shows its rolls of leather with a seam between each two (fused into one skin they closed to a bag)
    ring = []
    for i in range(18):
        y = 0.047 + (KNUCKLE - 0.047) * i / 17; j = max(k for k in range(len(HAND) - 1) if HAND[k][0] >= y - 1e-9); a, b = HAND[j], HAND[j + 1]; t = (y - a[0]) / (b[0] - a[0])
        ring.append((y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
    w0, h0 = ring[-1][1], ring[-1][2]
    for q in (0.5, 0.8, 0.96): c = math.sqrt(1 - q * q); ring.append((KNUCKLE - 0.0125 * q, w0 * (0.8 + 0.2 * c), h0 * (0.4 + 0.6 * c)))
    palm = tube(ring, hide, 28)
    bm = bmesh.new(); bm.from_mesh(palm.data); bm.verts.ensure_lookup_table(); bm.faces.new(bm.verts[-28:])   # (closed over the knuckles, open into the cuff)
    for v in bm.verts:   # each knuckle stands up a little under the leather
        x, y, z = v.co; v.co.z = H + (z - H) * (1 + 0.10 * math.cos(2 * math.pi * x / 0.034) * min(1, max(0, (-0.05 - y) / 0.025)) * (1 if abs(x) < 0.051 else 0))
    for v in bm.verts: x, y, z = v.co; v.co.z = H + (z - H) * (1 + 0.03 * (math.sin(x * 61 + 1) * math.cos(y * 73) + 0.6 * math.sin(x * 117 - y * 91)))   # worn: shallow dents
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(palm.data); bm.free()
    for z, out in FINGERS: finger(KNUCKLE, z, out, 0.080, 0.0195, 0.0145, 0.036, hide)
    finger(THUMB[0], THUMB[1], THUMB[2], 0.068, 0.0210, 0.0150, 0.030, hide)
    fine = []                                                  # the cuff, a ring every 7 mm or so
    for i in range(19):
        y = CUFF[0][0] + (CUFF[-1][0] - CUFF[0][0]) * i / 18; j = max(k for k in range(len(CUFF) - 1) if CUFF[k][0] <= y + 1e-9); a, b = CUFF[j], CUFF[j + 1]; t = (y - a[0]) / (b[0] - a[0])
        fine.append((y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
    tube(fine, cuff, 32, wrinkle=0.07)
    lip = CUFF[-1]; strip([(lip[0] - 0.012, 0.0004), (lip[0] - 0.011, 0.0022), (lip[0] + 0.001, 0.0024), (lip[0] + 0.0035, 0.0002), (lip[0] + 0.001, -0.0022), (lip[0] - 0.006, -0.0022)], cuff)   # hemmed over
    w = CUFF[0]; strip([(w[0] + 0.004, -0.0012), (w[0] - 0.0025, -0.0006), (w[0] - 0.004, 0.0012), (w[0] - 0.0025, 0.0032), (w[0] + 0.001, 0.0040), (w[0] + 0.006, 0.0040), (w[0] + 0.008, 0.0024), (w[0] + 0.0085, -0.0010)], seam)   # the yellow hem over the seam of hand and cuff
    for o in [o for o in bpy.context.scene.objects if o not in before]:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for v in bm.verts:   # blender: x across, y toward the fingers (glTF -z), z up. side +1: the thumb at +x
            v.co = Vector(((v.co.x * side + side * APART) * U, -v.co.y * U, v.co.z * U))
        if side > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(o.data); bm.free()
glove(1); glove(-1)
export('welding-gloves')
