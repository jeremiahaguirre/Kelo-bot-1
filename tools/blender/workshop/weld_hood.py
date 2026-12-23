# Kelo-1 — tools/blender/workshop/weld_hood.py  (CC0, own work)
# His welding hood, weld-hood.glb (BUG-237), at real size for his own head (0.43 m wide where a man's is 0.16 m), three.js metres.
# Shape and parts of a common auto-darkening hood (est. from catalogue photos): a 2.5 mm nylon shell with a chin guard and a rolled edge,
# a filter cartridge in a frame let into the front, a clamp knob each side, and a headgear with a crown strap and a ratchet behind.
#   weld_hood           origin: the axis of the knobs, the middle of his headphones (0.1875 m over his head's joint)
#     hood_gear         stays on his head: brow pad, band (round the head as it is measured here), crown strap, arms, bolts, ratchet
#     hood_shell        swings on the bolts: shell, rolled edge, amber stripe, lens frame, cartridge, knobs; hood_lens: the filter
#       hood_grip_r/_l  the chin guard's lip, where his hands take it
#     hood_strap_mark   the underside of the crown strap, by which it hangs; hood_pad_mark: the brow
#   hood_hook           the hook on the column: origin on the column's face, level with hood_hook_rest, where the strap lies
import os, sys, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
import numpy as np

EAR = 0.1875          # the headphones' axis over his head's joint (0.3 units)
A = 0.2745            # the shell's half width at the knobs: his headphones are 0.254
WALL, N = 0.0025, 2.6
D2R = math.pi / 180

# --- His head, as it is drawn (assets/models/kelo/kelo.glb), from the knobs' axis
def head_points():
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'kelo', 'kelo.glb')
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]; out = []
    for nd in j['nodes']:
        if not nd.get('name', '').startswith('head.') or 'antenna' in nd['name']: continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            a = j['accessors'][p['attributes']['POSITION']]; v = j['bufferViews'][a['bufferView']]
            assert a['componentType'] == 5126 and not any(k in nd for k in ('translation', 'rotation', 'scale', 'matrix'))
            st = v.get('byteStride', 12); out.append(np.ndarray((a['count'], 3), '<f4', bn, v.get('byteOffset', 0) + a.get('byteOffset', 0), (st, 4)).astype(float))
            i = j['accessors'][p['indices']]; v = j['bufferViews'][i['bufferView']]; ty = {5121: 'u1', 5123: '<u2', 5125: '<u4'}[i['componentType']]
            t = out[-1][np.ndarray((i['count'],), ty, bn, v.get('byteOffset', 0) + i.get('byteOffset', 0))].reshape(-1, 3, 3)
            for a in range(7):   # (points all over its skin, not only the corners)
                for b in range(7 - a): out.append(t[:, 0] * (a / 6) + t[:, 1] * (b / 6) + t[:, 2] * ((6 - a - b) / 6))
    p = np.vstack(out); p[:, 1] -= EAR
    return p
HEAD = head_points()

def hull(pts):   # (convex, counter-clockwise)
    P = sorted(set((round(float(a), 5), round(float(b), 5)) for a, b in pts)); c = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    def half(Q):
        h = []
        for q in Q:
            while len(h) > 1 and c(h[-2], h[-1], q) <= 0: h.pop()
            h.append(q)
        return h[:-1]
    return half(P) + half(P[::-1])

# --- Mesh helpers
def mesh(name, verts, faces, m, parent, smooth=True, angle=38):
    me = bpy.data.meshes.new(name); me.from_pydata([B(*v) for v in verts], [], faces); bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    if smooth:
        for q in me.polygons: q.use_smooth = True
        me.use_auto_smooth = True; me.auto_smooth_angle = angle * D2R
    return o

def sweep(name, pts, section, m, parent, closed=True, up=None, smooth=True):
    """A section [(a, b), ...] carried along a line: a across it (outward), b along `up` (or the frame's own second way)."""
    P = [np.array(p, float) for p in pts]; n = len(P); V = []; F = []; k = len(section); mid = sum(P) / n
    for i in range(n):
        t = P[(i + 1) % n] - P[i - 1] if closed else P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; t /= np.linalg.norm(t)
        u = np.array(up[i] if up is not None and np.ndim(up) > 1 else (up if up is not None else P[i] - mid), float); u = u - t * u.dot(t); u /= np.linalg.norm(u); a = np.cross(t, u)
        if a.dot(P[i] - mid) < 0 and up is not None: a = -a
        V += [tuple(P[i] + a * s[0] + u * s[1]) for s in section]
    for i in range(n if closed else n - 1):
        for q in range(k): F.append((i * k + q, i * k + (q + 1) % k, (i + 1) % n * k + (q + 1) % k, (i + 1) % n * k + q))
    if not closed: F += [tuple(range(k)), tuple(range((n - 1) * k, n * k))[::-1]]
    return mesh(name, V, F, m, parent, smooth)

def rounded(w, h, r, n=6):
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos((a0 + 90 * i / n) * D2R), cy + r * math.sin((a0 + 90 * i / n) * D2R)) for i in range(n + 1)]
    return out

def ring(name, loops, m, parent, closed=True):
    """Loops of the same number of points one after the other ([(x, y, z), ...] each); closed: the last joins the first, else both ends are filled."""
    k = len(loops[0]); V = [v for l in loops for v in l]; F = []; n = len(loops)
    for i in range(n if closed else n - 1):
        for q in range(k): F.append((i * k + q, i * k + (q + 1) % k, (i + 1) % n * k + (q + 1) % k, (i + 1) % n * k + q))
    if not closed: F += [tuple(range(k)), tuple(range((n - 1) * k, n * k))[::-1]]
    return mesh(name, V, F, m, parent)

def join(name, parts):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); parts[0].name = name
    return parts[0]

reset()
shell_m = mat('hood_nylon', (0.205, 0.215, 0.235), rough=0.40); frame_m = mat('hood_frame', (0.25, 0.26, 0.28), rough=0.6); amber = mat('hood_amber', (1.0, 0.71, 0.28), rough=0.42)
lens_m = mat('hood_lens', (0.17, 0.36, 0.24), metal=0.35, rough=0.07); cell = mat('hood_cell', (0.05, 0.07, 0.16), metal=0.3, rough=0.18); knob_m = mat('hood_knob', (0.24, 0.25, 0.27), rough=0.5)
band_m = mat('hood_band', (0.30, 0.31, 0.34), rough=0.6); pad_m = mat('hood_pad', (0.42, 0.43, 0.46), rough=0.95); steel = mat('hood_steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
root = empty('weld_hood', 0, 0, 0); gear = empty('hood_gear', 0, 0, 0, root); sh = empty('hood_shell', 0, 0, 0, root)

# --- The shell: between the two knobs like a globe between its poles, flat round the knobs. phi: up from straight ahead (degrees)
PROF = [(-90, 0.296), (-66, 0.299), (-55, 0.299), (-45, 0.296), (-30, 0.285), (-15, 0.2712), (0, 0.262), (15, 0.2712), (30, 0.277), (45, 0.270), (60, 0.261), (75, 0.256), (100, 0.256)]
def R(phi):   # (a smooth line through the points: Catmull-Rom)
    x = [p[0] for p in PROF]; y = [p[1] for p in PROF]; phi = max(x[0], min(x[-1], phi)); i = max(0, min(len(x) - 2, next((k for k in range(len(x) - 1) if phi <= x[k + 1]), 0)))
    s = lambda k: (y[min(k + 1, len(x) - 1)] - y[max(k - 1, 0)]) / (x[min(k + 1, len(x) - 1)] - x[max(k - 1, 0)]); h = x[i + 1] - x[i]; t = (phi - x[i]) / h
    return (2 * t**3 - 3 * t**2 + 1) * y[i] + (t**3 - 2 * t**2 + t) * h * s(i) + (-2 * t**3 + 3 * t**2) * y[i + 1] + (t**3 - t**2) * h * s(i + 1)
def ss(a, b, v): t = max(0.0, min(1.0, (v - a) / (b - a))); return t * t * (3 - 2 * t)
UP, LOW, LUG = 61, -50, 0.046   # (which way its two edges run from the round lugs at the knobs)
def edges(rho):
    g = math.asin(min(1.0, LUG / max(rho, 1e-6))) / (math.pi / 2); e = (360 - (UP - LOW)) / 2 * g
    return LOW - e, UP + e
def at(c, x0, phi, off=0.0):
    r = c * R(phi) if -90 < phi < 100 else c * 0.27; tap = 1 - 0.27 * ss(0.10, 0.29, r) * ss(-8, -52, phi) - 0.05 * ss(0.12, 0.26, r) * ss(35, 75, phi)
    f = phi * D2R; return (x0 * A * tap, r * math.sin(f), r * math.cos(f))
# (across it: a flat side, a round shoulder, a front nearly flat; even steps along that line)
dense = [(math.sin(t) if t < math.pi / 2 else 1.0, math.cos(t) if t < math.pi / 2 else 0.0) for t in np.linspace(0, math.pi / 2, 4000)]
dense = [(a ** (2 / N), max(0.0, b) ** (2 / N)) for a, b in dense]; L = [0.0]
for i in range(1, len(dense)): L.append(L[-1] + math.hypot((dense[i][0] - dense[i - 1][0]) * A, (dense[i][1] - dense[i - 1][1]) * 0.27))
NX, NP = 14, 21; half = [dense[int(np.searchsorted(L, L[-1] * i / NX))if i < NX else -1] for i in range(NX + 1)]; half[0] = (0.0, 1.0); half[-1] = (1.0, 0.0)
cols = [(-x, c) for x, c in half[::-1]] + half[1:]
V, F = [], []
for x, c in cols:
    lo, hi = edges(c * 0.27)
    V += [at(c, x, lo + (hi - lo) * j / NP) for j in range(NP + 1)]
for i in range(len(cols) - 1):
    for j in range(NP): a = i * (NP + 1) + j; F.append((a, a + 1, a + NP + 2, a + NP + 1))
s = mesh('shell', V, F, shell_m, sh)
bm = bmesh.new(); bm.from_mesh(s.data); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
if sum((f.normal.dot(f.calc_center_median()) * f.calc_area()) for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
bm.to_mesh(s.data); bm.free()
bpy.context.view_layer.objects.active = s; md = s.modifiers.new('wall', 'SOLIDIFY'); md.thickness = WALL; md.offset = -1; md.use_even_offset = True; bpy.ops.object.modifier_apply(modifier='wall')
# the opening for the lens
cut = ring('cut', [[(x, y, z) for x, y in rounded(0.178, 0.122, 0.012)] for z in (0.20, 0.32)], shell_m, sh, closed=False)
bpy.context.view_layer.objects.active = s; md = s.modifiers.new('cut', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; bpy.ops.object.modifier_apply(modifier='cut'); bpy.data.objects.remove(cut, do_unlink=True)
# the rolled edge all round
rim = []
for (x, c), pick in [(q, 1) for q in cols if q[1] * 0.27 > LUG] + [(q, 0) for q in cols[::-1] if q[1] * 0.27 > LUG]: rim.append(at(c, x, edges(c * 0.27)[pick]))
for sx, k in ((1, len(rim) // 2), (-1, len(rim))):   # (round behind each knob)
    c = LUG / 0.27; x = max(q[0] for q in cols if q[1] >= c) * sx; rim.insert(k, at(c, x, edges(LUG)[1]))
q = [np.array(p) for p in rim]; out = []
for i in range(len(q)):
    a, b = q[i], q[(i + 1) % len(q)]; n = max(1, int(np.linalg.norm(b - a) / 0.02)); out += [a + (b - a) * t / n for t in range(n)]
sweep('rim', out, [(0.0036 * math.cos(t * math.pi / 4), 0.0036 * math.sin(t * math.pi / 4)) for t in range(8)], shell_m, sh)
# a stripe of his amber down the middle, for luck (laid into the shell)
V = []; F = []; n = 14
for i in range(n + 1):
    phi = 27 + 45 * i / n
    for x, o in ((-0.011, 0.0007), (0.011, 0.0007), (0.011, -0.001), (-0.011, -0.001)): r = R(phi) + o; V.append((x, r * math.sin(phi * D2R), r * math.cos(phi * D2R)))
for i in range(n):
    for k in range(4): F.append((i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k))
F += [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]; mesh('stripe', V, F, amber, sh)
# the frame: its flange lies on the shell, its body goes through the opening; the cartridge in it, the filter in the cartridge
z = lambda l, d: [(x, y, d) for x, y in l]; r = rounded
ring('frame', [z(r(0.160, 0.104, 0.008), 0.2690), z(r(0.186, 0.130, 0.013), 0.2735), z(r(0.194, 0.138, 0.016), 0.2705), z(r(0.196, 0.140, 0.016), 0.2540), z(r(0.1775, 0.1215, 0.012), 0.2540), z(r(0.1775, 0.1215, 0.012), 0.2380), z(r(0.156, 0.100, 0.007), 0.2380), z(r(0.156, 0.100, 0.007), 0.2660)], frame_m, sh)
wy = 0.010
win = lambda w, h, rr, d: [(x, y + wy, d) for x, y in rounded(w, h, rr)]
ring('cartridge', [win(0.112, 0.060, 0.004, 0.2600), z(r(0.158, 0.102, 0.006), 0.2600), z(r(0.158, 0.102, 0.006), 0.2420), win(0.112, 0.060, 0.004, 0.2420)], frame_m, sh)
box('solar', 0, -0.036, 0.2600, 0.112, 0.015, 0.0012, cell, sh)
for x in (-0.066, 0.066): tube('sensor', (x, 0.034, 0.2592), (x, 0.034, 0.2612), 0.0042, m=cell, parent=sh, seg=16)
lens = box('hood_lens', 0, wy, 0.2525, 0.115, 0.063, 0.009, lens_m, sh)
# the knobs, clamped on the shell
for sx in (-1, 1):
    ks = [tube('washer', (sx * 0.2715, 0, 0), (sx * 0.2775, 0, 0), 0.034, 0.032, m=frame_m, parent=sh, seg=28), tube('knob', (sx * 0.2770, 0, 0), (sx * 0.2930, 0, 0), 0.0250, 0.0225, m=knob_m, parent=sh, seg=28)]
    for i in range(10): a = i * math.pi / 5; ks.append(tube('rib', (sx * 0.2775, 0.0245 * math.sin(a), 0.0245 * math.cos(a)), (sx * 0.2915, 0.0225 * math.sin(a), 0.0225 * math.cos(a)), 0.0042, m=knob_m, parent=sh, seg=6))
    ks.append(tube('cap', (sx * 0.2925, 0, 0), (sx * 0.2940, 0, 0), 0.012, m=amber, parent=sh, seg=20))
lip = at(1, 0, edges(0.27)[0])
for sx, n in ((1, 'r'), (-1, 'l')): empty('hood_grip_' + n, sx * 0.085, lip[1], lip[2], sh)

# --- The headgear: a band round his head as it is, higher at the brow (over the face's frame) than behind
def band_y(zz): return 0.105 + 0.030 * ss(-0.19, 0.19, zz)
slab = [(p[0], p[2]) for p in HEAD if abs(p[1] - band_y(p[2])) < 0.016]; H = np.array(hull(slab + [(-x, zz) for x, zz in slab])); c = H.mean(0); band = []
for i in range(72):
    a = 2 * math.pi * i / 72; d = np.array([math.sin(a), math.cos(a)]); far = 0
    for k in range(len(H)):   # (where that way leaves the outline)
        p, e = H[k], H[(k + 1) % len(H)] - H[k]; det = d[0] * -e[1] + d[1] * e[0]
        if abs(det) < 1e-12: continue
        t = (p[0] * -e[1] + p[1] * e[0]) / det; u = (d[0] * p[1] - d[1] * p[0]) / det
        if t > 0 and -1e-6 <= u <= 1 + 1e-6: far = max(far, t)
    far += 0.0032 + 0.0060 * ss(0.44, 0.62, d[1]); band.append((d[0] * far, band_y(d[1] * far), d[1] * far))
flat = lambda w, h, o=0.0: [(o - w / 2, -h / 2), (o + w / 2, -h / 2), (o + w / 2, h / 2), (o - w / 2, h / 2)]
sweep('band', band, flat(0.0026, 0.022), band_m, gear, up=(0, 1, 0), smooth=True)
front = [band[i % 72] for i in range(-10, 11)]; sweep('brow_pad', front, flat(0.0062, 0.030, -0.0037), pad_m, gear, closed=False, up=(0, 1, 0))
Z = 0.076; top = [(p[0], p[1]) for p in HEAD if abs(p[2] - Z) < 0.011 and p[1] > 0.09]; end = min(band, key=lambda p: abs(p[2] - Z) + (0 if p[0] > 0 else 9)); ex = abs(end[0]); ey = end[1]
T = [p for p in hull(top + [(-x, y) for x, y in top] + [(-ex, ey - 0.012), (ex, ey - 0.012)]) if p[1] > ey]; T.sort(key=lambda p: -p[0]); T = [(ex + 0.0022, ey - 0.008), (ex + 0.0020, ey + 0.008)] + [(x * 1.012, y + 0.0030) for x, y in T if y > ey + 0.012] + [(-ex - 0.0020, ey + 0.008), (-ex - 0.0022, ey - 0.008)]
o = sweep('strap', [(x, y, Z) for x, y in T], flat(0.0024, 0.020), band_m, gear, closed=False, up=(0, 0, 1))
strap = max(y for x, y in T)
for sx in (-1, 1):   # the arms from the band down to the bolts, over his headphones
    e = min(band, key=lambda p: abs(p[2]) + (0 if p[0] * sx > 0 else 9)); x1 = abs(e[0])
    sweep('arm', [(sx * 0.2585, -0.014, 0), (sx * 0.2585, 0.020, 0), (sx * 0.2585, 0.060, 0), (sx * max(x1 + 0.002, 0.2520), e[1] - 0.008, e[2]), (sx * (x1 + 0.0022), e[1] + 0.009, e[2])], flat(0.0036, 0.028), band_m, gear, closed=False, up=(0, 0, 1))
    tube('spacer', (sx * 0.2595, 0, 0), (sx * 0.2724, 0, 0), 0.016, m=knob_m, parent=gear, seg=20); tube('bolt', (sx * 0.2568, 0, 0), (sx * 0.2800, 0, 0), 0.005, m=steel, parent=gear, seg=12)
bk = min(band, key=lambda p: p[2])
box('ratchet', 0, bk[1], bk[2] - 0.0050, 0.078, 0.030, 0.0110, band_m, gear, bevel=0.003); tube('ratchet_knob', (0, bk[1], bk[2] - 0.0100), (0, bk[1], bk[2] - 0.0220), 0.0185, 0.0170, m=knob_m, parent=gear, seg=24)
empty('hood_strap_mark', 0, strap - 0.0012, Z, gear); empty('hood_pad_mark', *band[0], gear)

join('hood_gear_mesh', [o for o in gear.children if o.type == 'MESH'])
sk = [o for o in sh.children if o.type == 'MESH' and o is not lens]; join('hood_shell_mesh', sk)

# --- The hook on the column: an arm out over the hood, down behind the crown strap and turned up in front of it. Its middle (0, 0, REACH) is where the strap lies
REACH, r0 = 0.335, 0.007
h = empty('hood_hook', 0, 0, 0)
hs = [box('plate', 0, 0.115, 0.003, 0.056, 0.110, 0.006, steel, h, bevel=0.0015), tube('weld', (0, 0.132, 0.005), (0, 0.132, 0.012), 0.012, 0.0075, m=steel, parent=h, seg=14)]
for y in (0.076, 0.155): hs.append(tube('bolt', (0, y, 0.005), (0, y, 0.011), 0.0075, m=steel, parent=h, seg=6))
way = [(0, 0.132, 0.004), (0, 0.132, REACH - 0.055), (0, 0.128, REACH - 0.036), (0, 0.115, REACH - 0.024), (0, 0.098, REACH - 0.020), (0, 0.020, REACH - 0.020), (0, 0.004, REACH - 0.016), (0, -0.0055, REACH - 0.007), (0, -r0, REACH), (0, -0.0055, REACH + 0.007), (0, 0.003, REACH + 0.015), (0, 0.020, REACH + 0.019)]
hs.append(sweep('rod', way, [(r0 * math.cos(t * math.pi / 5), r0 * math.sin(t * math.pi / 5)) for t in range(10)], steel, h, closed=False, up=(1, 0, 0)))
def ball(name, p, rr, m, parent):
    me = bpy.data.meshes.new(name); b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=14, v_segments=8, radius=rr)
    for v in b.verts: v.co = B(*p) + v.co
    b.to_mesh(me); b.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m); set_parent(o, parent)
    for f in me.polygons: f.use_smooth = True
    return o
hs.append(ball('end', (0, 0.021, REACH + 0.019), 0.0105, amber, h)); join('hood_hook_mesh', hs); empty('hood_hook_rest', 0, 0, REACH, h)
print('HOOD band y', round(band[0][1], 3), 'strap', round(strap, 4), 'lip', [round(v, 4) for v in lip], 'pad', [round(v, 4) for v in band[0]], 'back', round(bk[2], 3))
export('weld-hood')
