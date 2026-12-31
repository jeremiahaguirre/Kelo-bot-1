# 24 in beach cruiser (the youth size that fits a 1.34 m rider): 24 x 2.125 in balloon tyres (0.61 m across),
# 1.06 m wheelbase, about 1.62 m long, 0.64 m swept handlebar, saddle top 0.80 m, bar grips 0.98 m (est., typical
# 24 in cruiser listings). Standing on its tyres (z = 0), front to +x.
# Moving parts are separate named nodes: FrontWheel, RearWheel (spin about their hubs), Steer (fork + bars, turns
# about the head tube), Crank (pedals), SeatPost (post + saddle, slides along the seat tube: saddle top 0.67-0.86 m,
# est.; exported at 0.80 m), Frame (the rest). Each node's origin is its pivot (SeatPost's: the seat tube top).
# Chain (its own node: the game rolls its picture of links along it, js/lacoast.js laBikeSpinner; its uv runs once round in whole pairs of links).
# The drive on the bike's right (-y here): a flat 44-tooth chainwheel (12.7 mm pitch: 0.089 m to the pins) with five arms, a 22-tooth sprocket, the chain round
# both 46 mm out, a stamped guard over its upper run on two brackets, the crank arms outside it. Curved fenders on stays, 24 spokes a wheel, a sprung saddle 0.26 x 0.20 m,
# rubber grips with a flange (est., after common 24 in single-speed cruisers). Below the 9,833 triangles of the home bicycle.
# The seat tube ends 0.56 m up (est., a low youth frame) so the post can go down far enough for a 1.49 m rider
# with short legs (Kelo, js/lacoast.js laCruiseFit) to keep both feet on the pedals through the stroke.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
import bpy, bmesh
from mathutils import Vector
reset()
paint = mat('paint', (0.06, 0.65, 0.7), metal=0.3, rough=0.35)
chrome = mat('chrome', (0.85, 0.86, 0.88), metal=0.9, rough=0.2)
steel = mat('steel', (0.66, 0.68, 0.71), metal=0.5, rough=0.38)
tyre = mat('tyre', (0.08, 0.08, 0.08), rough=0.85)
wall = mat('whitewall', (0.92, 0.9, 0.84), rough=0.7)
seat = mat('saddle', (0.62, 0.38, 0.22), rough=0.65)
lamp = mat('reflector', (0.95, 0.45, 0.05), rough=0.3)
red = mat('tail', (0.8, 0.05, 0.05), rough=0.3)
chainm = mat('chain', (1, 1, 1), metal=0.25, rough=0.45)
R, WB = 0.305, 1.06
RX, FX = -WB / 2, WB / 2
V = Vector
parts = {}
def part(name, objs, pivot):
    parts[name] = (objs, pivot)

# --- shapes of its own: rings of points joined (loft), a tube along a smooth line (sweep), a flat band between two outlines (band)
def mesh(verts, faces, m, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def loft(rings, m, closed=True, caps=True, loop=False):
    n = len(rings[0]); vs = [p for r in rings for p in r]; fs = []; k = len(rings)
    for i in range(k if loop else k - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n; c, d = ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j; fs.append((a, b, c, d))
    if caps and not loop: fs += [tuple(range(n)), tuple(range((k - 1) * n, k * n))[::-1]]
    return mesh(vs, fs, m)
def smooth(pts, n):   # (Catmull-Rom through the points)
    P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n; a, b, c, d = P[i - 1:i + 3]; out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]
def sweep(pts, r, m, n=4, seg=8):   # (r: one radius, or one for each point given)
    line = smooth(pts, n); rs = [r] * len(line) if not isinstance(r, (list, tuple)) else [r[min(i // n, len(r) - 1)] + (r[min(i // n + 1, len(r) - 1)] - r[min(i // n, len(r) - 1)]) * (i % n) / n for i in range(len(line))]
    rings, u = [], None
    for i, p in enumerate(line):
        d = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized(); u = (u - d * u.dot(d)).normalized() if u else d.orthogonal().normalized(); w = d.cross(u)
        rings.append([p + (u * math.cos(2 * math.pi * k / seg) + w * math.sin(2 * math.pi * k / seg)) * rs[i] for k in range(seg)])
    return loft(rings, m)
def band(outer, inner, y0, y1, m):   # (outlines of as many points in x, z, between y0 and y1)
    n = len(outer); vs = [V((p[0], y, p[1])) for y in (y0, y1) for L in (outer, inner) for p in L]; fs = []
    for i in range(n):
        j = (i + 1) % n; o0, i0, o1, i1 = 0, n, 2 * n, 3 * n
        fs += [(o0 + i, o0 + j, i0 + j, i0 + i), (o1 + i, i1 + i, i1 + j, o1 + j), (o0 + i, o1 + i, o1 + j, o0 + j), (i0 + i, i0 + j, i1 + j, i1 + i)]
    return mesh(vs, fs, m)
def plate(pts, y0, y1, m):
    n = len(pts); return mesh([V((x, y, z)) for y in (y0, y1) for x, z in pts], [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
def across(x, z, y0, y1, r, m, verts=10): return strut((x, y0, z), (x, y1, z), r, m, verts=verts)
def toothed(cx, cz, teeth, r, hole, y0, y1, m, fine=True):   # (r: to the pins; a tooth 5 mm over them, its valley 3 mm under)
    out, inn = [], []
    for k in range(teeth):
        for f, q in (((-0.28, -0.003), (0.0, 0.0045), (0.28, -0.003)) if fine else ((0.0, 0.0045), (0.5, -0.003))):
            a = 2 * math.pi * (k + f) / teeth; out.append((cx + (r + q) * math.cos(a), cz + (r + q) * math.sin(a))); inn.append((cx + hole * math.cos(a), cz + hole * math.sin(a)))
    return band(out, inn, y0, y1, m)
def fender(cx, a0, a1, n=13):   # (a thin curved shell over the tyre, its edges turned down)
    rings = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); w = 0.033 * (0.72 + 0.28 * math.sin(math.pi * min(1, 5 * min(i, n - i) / n) / 2)); d = V((math.cos(a), 0, math.sin(a)))
        prof = [(-1, 0.306), (-0.8, 0.317), (0, 0.3235), (0.8, 0.317), (1, 0.306)]; top = [V((cx, 0, R)) + d * r + V((0, w * u, 0)) for u, r in prof]; low = [V((cx, 0, R)) + d * (r - 0.0022) + V((0, w * u * 0.95, 0)) for u, r in prof][::-1]
        rings.append(top + low)
    return loft(rings, paint)

# --- Wheels: balloon tyre, white wall, rim, spokes from the hub's flanges; the sprocket on the rear one
PITCH = 0.0127; RC, RS = 44 * PITCH / 2 / math.pi, 22 * PITCH / 2 / math.pi; CY = -0.046
def wheel(x, name, extra=()):
    turn = (math.pi / 2, 0, 0)
    objs = [torus(R - 0.027, 0.027, loc=(x, 0, R), m=tyre, rot=turn, maj=36, mn=7)]
    for s in (-1, 1): objs.append(loft([[V((x + r * math.cos(2 * math.pi * k / 36), y, R + r * math.sin(2 * math.pi * k / 36))) for k in range(36)] for r, y in ((0.264, s * 0.0262), (0.246, s * 0.0205))], wall, caps=False))
    objs += [torus(0.243, 0.0095, loc=(x, 0, R), m=chrome, rot=turn, maj=36, mn=4), across(x, R, -0.050, 0.050, 0.0085, steel, 8), across(x, R, -0.026, 0.026, 0.016, chrome, 10)]
    for s in (-1, 1): objs.append(across(x, R, s * 0.026, s * 0.029, 0.029, chrome, 14))
    for k in range(24):
        a = 2 * math.pi * k / 24; s = 1 if k % 2 else -1; b = a + (0.9 if k % 4 < 2 else -0.9)
        objs.append(strut((x + 0.026 * math.cos(b), s * 0.0275, R + 0.026 * math.sin(b)), (x + 0.236 * math.cos(a), s * 0.003, R + 0.236 * math.sin(a)), 0.0011, chrome, verts=3))
    part(name, objs + list(extra), (x, 0, R))
wheel(RX, 'RearWheel', [toothed(RX, R, 22, RS, 0.018, CY - 0.0015, CY + 0.0015, steel, False)]); wheel(FX, 'FrontWheel')

# --- Frame: head tube, a curved cantilever top tube, down tube, seat tube, stays bowed round the tyre and inside the chain, dropouts
head_top, head_bot = V((FX - 0.20, 0, 0.84)), V((FX - 0.15, 0, 0.68))
bb = V((-0.02, 0, 0.27)); seat_line = V((RX + 0.30, 0, 0.74))   # the seat tube's line (bb to here, 65.9 deg)
axis = (seat_line - bb).normalized()
seat_top = bb + axis * ((0.56 - bb.z) / axis.z)   # where the seat tube ends (the post's collar)
hd = (head_top - head_bot).normalized(); rear = V((RX, 0, R))
fr = [strut(head_bot, head_top, 0.0215, paint, verts=12), sweep([head_top - hd * 0.035, V((0.19, 0, 0.705)), V((0.05, 0, 0.62)), V((-0.05, 0, 0.545)), seat_top - axis * 0.07], 0.0165, paint, 4, 10),
      sweep([head_bot + hd * 0.02, head_bot.lerp(bb, 0.5) + V((0.012, 0, -0.012)), bb], 0.0195, paint, 5, 10), strut(bb, seat_top, 0.0165, paint, verts=10), across(bb.x, bb.z, -0.034, 0.034, 0.024, paint, 14), across(bb.x, bb.z, -0.036, 0.036, 0.019, chrome, 12),
      cyl(0.0215, 0.026, loc=tuple(seat_top - axis * 0.013), m=chrome, rot=axis.to_track_quat('Z', 'Y').to_euler(), verts=12)]
for p in (head_top - hd * 0.004, head_bot + hd * 0.004): fr.append(strut(p - hd * 0.006, p + hd * 0.006, 0.0245, chrome, verts=12))
for s in (-1, 1):
    fr.append(sweep([bb + V((-0.012, s * 0.016, 0)), V((-0.115, s * 0.029, 0.276)), V((-0.25, s * 0.043, 0.285)), V((-0.42, s * 0.056, 0.297)), V((RX + 0.012, s * 0.061, R))], 0.0078, paint, 3, 7))
    fr.append(sweep([seat_top - axis * 0.028 + V((0, s * 0.012, 0)), seat_top.lerp(rear, 0.14) + V((0, s * 0.036, 0)), seat_top.lerp(rear, 0.55) + V((0, s * 0.047, 0)), V((RX + 0.008, s * 0.061, R + 0.012))], 0.0068, paint, 3, 7))
    fr.append(plate([(RX - 0.018, R - 0.018), (RX + 0.022, R - 0.014), (RX + 0.026, R + 0.006), (RX + 0.010, R + 0.024), (RX - 0.014, R + 0.018)], s * 0.0595, s * 0.0635, paint)); fr.append(across(RX, R, s * 0.049, s * 0.073, 0.0085, chrome, 6))
# the rear fender with its stays, the tail reflector
fr.append(fender(RX, 32, 160))
for s in (-1, 1): a = math.radians(138); fr.append(strut((RX, s * 0.066, R), (RX + 0.309 * math.cos(a), s * 0.033, R + 0.309 * math.sin(a)), 0.0026, chrome, verts=4))
a = math.radians(146); d = V((math.cos(a), 0, math.sin(a))); q = V((RX, 0, R)) + d * 0.330; fr.append(strut(q, q + d * 0.012, 0.014, red, verts=8)); fr.append(strut(seat_top.lerp(rear, 0.30) + V((0, -0.040, 0)), seat_top.lerp(rear, 0.30) + V((0, 0.040, 0)), 0.005, paint, verts=6))
# the chain guard: a stamped plate outside the chain, from the front of the chainwheel over it and back along the upper run, its rim turned in, on two brackets
GY = -0.0572; out = [(bb.x + 0.108 * math.cos(math.radians(t)), bb.z + 0.108 * math.sin(math.radians(t))) for t in range(-24, 97, 10)]; inner = [(bb.x + 0.080 * math.cos(math.radians(t)), bb.z + 0.080 * math.sin(math.radians(t))) for t in range(126, -25, -10)]
tail = [(-0.16, 0.3775), (-0.30, 0.3755), (-0.425, 0.3715), (-0.445, 0.3640), (-0.450, 0.3520), (-0.440, 0.3400), (-0.30, 0.3370), (-0.16, 0.3355)]
fr.append(plate(out + tail + inner, GY - 0.0011, GY + 0.0011, paint)); rim = out + tail[:4]
fr.append(loft([[V((x, GY - 0.0011, z)), V((x, GY + 0.0105, z)), V((x + (bb.x - x) * 0.02, GY + 0.0105, z - 0.0018)), V((x + (bb.x - x) * 0.02, GY, z - 0.0018))] for x, z in rim], paint))
g1 = V((bb.x + 0.101 * math.cos(math.radians(46)), GY, bb.z + 0.101 * math.sin(math.radians(46)))); fr.append(strut(g1, V((g1.x, -0.012, g1.z)), 0.0035, chrome, verts=6)); # (its rear bracket up to the right seat stay, where that really runs)
ln = smooth([seat_top - axis * 0.028 + V((0, -0.012, 0)), seat_top.lerp(rear, 0.14) + V((0, -0.036, 0)), seat_top.lerp(rear, 0.55) + V((0, -0.047, 0)), V((RX + 0.008, -0.061, R + 0.012))], 12)
hit = min(ln, key=lambda q: abs(q.x + 0.385)); fr.append(strut((hit.x, GY, 0.3690), hit, 0.0035, chrome, verts=6)); print('  part bracket ends at', [round(c, 4) for c in hit])
# the stand, folded up along the left stay
fr.append(sweep([V((-0.12, 0.030, 0.262)), V((-0.17, 0.052, 0.250)), V((-0.33, 0.072, 0.262)), V((-0.40, 0.078, 0.258))], 0.0055, steel, 3, 6))
part('Frame', fr, (0, 0, 0))

# --- Chain: round both wheels of teeth, its links a picture (js/lacoast.js laChainTexture)
def chain():
    A, B, ra, rb = bb, V((RX, 0, R)), RC, RS; d = B - A; L = math.hypot(d.x, d.z); base = math.atan2(d.z, d.x); off = math.acos((ra - rb) / L)
    pt = lambda c, r, t: V((c.x + r * math.cos(t), 0, c.z + r * math.sin(t))); up, dn = base - off, base + off   # (up: where the upper run leaves them)
    line = [pt(B, rb, up + (dn - up) * k / 9) for k in range(10)][::-1]; F = [pt(A, ra, up - (2 * math.pi - (dn - up)) * k / 24) for k in range(25)]
    path = line + [line[-1].lerp(F[0], k / 4) for k in (1, 2, 3)] + F + [F[-1].lerp(line[0], k / 4) for k in (1, 2, 3)]
    n = len(path); run = [0.0]
    for i in range(n): run.append(run[-1] + (path[(i + 1) % n] - path[i]).length)
    pairs = round(run[-1] / (2 * PITCH)); vs, fs, uv = [], [], []; h, w = 0.0043, 0.0044
    for i in range(n):
        t = (path[(i + 1) % n] - path[i - 1]).normalized(); o = V((t.z, 0, -t.x)); vs += [path[i] + o * a * h + V((0, CY + b * w, 0)) for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
    for i in range(n):
        for k in range(4):
            j = (i + 1) % n; fs.append((i * 4 + k, i * 4 + (k + 1) % 4, j * 4 + (k + 1) % 4, j * 4 + k)); u0, u1 = run[i] / run[-1] * pairs, run[i + 1] / run[-1] * pairs; lo, hi = ((0.5, 1.0), (0.0, 0.5), (0.5, 1.0), (0.5, 0.0))[k]; uv.append([(u0, lo), (u0, hi), (u1, hi), (u1, lo)])
    me = bpy.data.meshes.new('Chain'); me.from_pydata([tuple(v) for v in vs], [], fs); L_ = me.uv_layers.new(name='UVMap')
    for p, q in zip(me.polygons, uv):
        for li, c in zip(p.loop_indices, q): L_.data[li].uv = c
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('Chain', me); bpy.context.scene.collection.objects.link(o); me.materials.append(chainm); return o
part('Chain', [chain()], (0, 0, 0))

# --- Seat post and saddle: the post runs down inside the tube (0.12 m inserted at the top setting); a wide sprung saddle, its top rounded, on two coils and its rails
clamp = seat_top + axis * ((0.765 - seat_top.z) / axis.z); cx = clamp.x - 0.006
rows = []
for x, w, h, dep in ((-0.130, 0.055, -0.010, 0.016), (-0.122, 0.082, -0.003, 0.028), (-0.095, 0.098, 0.0, 0.036), (-0.055, 0.100, -0.001, 0.038), (-0.015, 0.086, -0.003, 0.036), (0.030, 0.058, -0.004, 0.033), (0.075, 0.036, -0.003, 0.031), (0.110, 0.027, -0.004, 0.027), (0.127, 0.017, -0.010, 0.017)):
    z = 0.80 + h; rows.append([V((cx + x, w * u, z - dep * v)) for u, v in ((-0.80, 1.0), (-1.0, 0.72), (-0.97, 0.38), (-0.72, 0.10), (-0.35, 0.0), (0.0, 0.03), (0.35, 0.0), (0.72, 0.10), (0.97, 0.38), (1.0, 0.72), (0.80, 1.0))])
sp = [strut(seat_top - axis * 0.12, clamp, 0.0125, chrome, verts=12), loft(rows, seat), across(clamp.x, clamp.z - 0.004, -0.024, 0.024, 0.012, steel, 10)]
for s in (-1, 1):
    sp.append(sweep([V((cx + 0.100, s * 0.010, 0.772)), V((cx + 0.04, s * 0.022, 0.757)), V((cx - 0.05, s * 0.028, 0.754)), V((cx - 0.088, s * 0.058, 0.738))], 0.0034, steel, 3, 5))
    coil = []; turns = 3; n = 18
    for k in range(n + 1): t = 2 * math.pi * turns * k / n; coil.append(V((cx - 0.088 + 0.0125 * math.cos(t), s * 0.058 + 0.0125 * math.sin(t), 0.736 + 0.030 * k / n)))
    sp.append(sweep(coil, 0.0025, chrome, 1, 3))
part('SeatPost', sp, tuple(seat_top))

# --- Steer: fork with its crown, front fender with stays, stem, swept bars in one bend, rubber grips
st = [strut(head_bot - hd * 0.030, head_bot, 0.0165, chrome, verts=10), strut(head_top, head_top + V((-0.02, 0, 0.08)), 0.0125, chrome, verts=10), fender(FX, 20, 162)]
bt = head_top + V((-0.02, 0, 0.08)); crown = head_bot - hd * 0.022
st.append(strut(bt + V((0, -0.022, 0)), bt + V((0, 0.022, 0)), 0.018, chrome, verts=8))
for s in (-1, 1):
    st.append(sweep([crown + V((0, s * 0.002, 0)), crown + V((0.004, s * 0.040, -0.006)), crown.lerp(V((FX, 0, R)), 0.45) + V((-0.008, s * 0.050, 0)), V((FX, s * 0.053, R))], [0.0125, 0.0125, 0.0105, 0.0085], chrome, 3, 8)); st.append(across(FX, R, s * 0.047, s * 0.068, 0.0085, chrome, 6))
    a = math.radians(140); st.append(strut((FX, s * 0.060, R), (FX + 0.309 * math.cos(a), s * 0.033, R + 0.309 * math.sin(a)), 0.0026, chrome, verts=4))
    g0, g1 = V((bt.x - 0.16, s * 0.30, 0.97)), V((bt.x - 0.25, s * 0.32, 0.98)); e = (g1 - g0).normalized()
    st.append(sweep([bt, bt + V((0.014, s * 0.07, 0.014)), bt + V((-0.012, s * 0.18, 0.040)), bt + V((-0.085, s * 0.268, 0.049)), g0, g1 - e * 0.01], 0.011, chrome, 3, 8))
    prof = [(-0.012, 0.0215), (-0.007, 0.0215), (-0.004, 0.0158)] + [(0.006 + 0.0185 * k + f, r) for k in range(4) for f, r in ((0, 0.0162), (0.009, 0.0176))] + [(0.084, 0.0180), (0.091, 0.0165), (0.0945, 0.0095)]
    u = e.orthogonal().normalized(); w = e.cross(u); st.append(loft([[g0 + e * t + (u * math.cos(2 * math.pi * k / 8) + w * math.sin(2 * math.pi * k / 8)) * r for k in range(8)] for t, r in prof], seat))
part('Steer', st, tuple(head_bot))

# --- Crank: the chainwheel with its five arms on the right, both crank arms, the pedals (a cage with two rubber blocks and reflectors; the game cuts them off to keep them level)
cr = [toothed(bb.x, bb.z, 44, RC, 0.072, CY - 0.0016, CY + 0.0016, chrome), band([(bb.x + 0.026 * math.cos(2 * math.pi * k / 12), bb.z + 0.026 * math.sin(2 * math.pi * k / 12)) for k in range(12)], [(bb.x + 0.012 * math.cos(2 * math.pi * k / 12), bb.z + 0.012 * math.sin(2 * math.pi * k / 12)) for k in range(12)], CY - 0.0016, CY + 0.0016, chrome),
      across(bb.x, bb.z, -0.077, 0.077, 0.0095, steel, 10)]
for k in range(5):
    a = 2 * math.pi * k / 5 + 0.3; u, w = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a))); c = [bb + u * 0.022 + w * 0.010, bb + u * 0.075 + w * 0.0065, bb + u * 0.075 - w * 0.0065, bb + u * 0.022 - w * 0.010]; cr.append(plate([(p.x, p.z) for p in c], CY - 0.0014, CY + 0.0014, chrome))
for s in (1, -1):   # (s 1: the arm ahead, on the left)
    y, px = s * 0.0700, bb.x + s * 0.165
    cr.append(loft([[V((bb.x + s * x, y + b * 0.0062, bb.z + c * h)) for b, c in ((-1, -0.7), (-0.7, -1), (0.7, -1), (1, -0.7), (1, 0.7), (0.7, 1), (-0.7, 1), (-1, 0.7))] for x, h in ((-0.017, 0.007), (-0.010, 0.0145), (0.008, 0.0150), (0.05, 0.0100), (0.135, 0.0085), (0.158, 0.0120), (0.170, 0.0115), (0.176, 0.006))], chrome))
    cr.append(across(px, bb.z, s * 0.0800, s * 0.158, 0.0060, steel, 8))
    for x0 in (-0.030, 0.030): cr.append(box((0.026, 0.066, 0.0190), loc=(px + x0, s * 0.1230, bb.z), m=tyre, bevel=0.003)); cr.append(box((0.0022, 0.040, 0.0095), loc=(px + x0 * 1.45, s * 0.1230, bb.z), m=lamp))
    for y0 in (0.0862, 0.1590): cr.append(box((0.080, 0.0020, 0.0150), loc=(px, s * y0, bb.z), m=steel))
part('Crank', cr, tuple(bb))
tris, size = stats()
# join each part into one named node whose origin is its pivot
bpy.ops.object.select_all(action='DESELECT')
for name, (objs, pivot) in parts.items():
    for o in objs:
        apply(o)
        if name != 'Chain':
            while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object; o.name = name
    bpy.context.scene.cursor.location = pivot
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    shade_smooth(o)
path = os.path.join(out_dir(), 'beach-cruiser.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_texcoords=True,
                          export_normals=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False)
for o in bpy.context.scene.objects:
    if o.type == 'MESH': print('  part', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
print('KELO_MODEL beach-cruiser tris=%d size=%.3f,%.3f,%.3f kb=%.1f' % (tris, size.x, size.y, size.z, os.path.getsize(path) / 1024))
render_check('beach-cruiser', size)
