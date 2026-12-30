"""The stage of the Roxy for "Encore at the Roxy" (js/lastudio.js LA_SETS.roxy). blender -b -P tools/blender/studio/set_roxy.py
A 1930s picture house stage: a stepped gold arch 7.6 m wide, velvet drawn aside, a sunburst cloth with the name in bulbs, the band's desks and
instruments on a riser, a box on each side, footlights in shells along the edge, his microphone (floor stand, head at 1.35 m) and the conductor's desk."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(3)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
GOLD, GOLD2, RED, RED2, WINE, IVORY, BRASS, DARK, BULB, OAK = 0xc99a3a, 0x9c7126, 0x9a1424, 0x6f0d1a, 0x3d0b16, 0xefe3c8, 0xd2a23c, 0x17171b, 0xffe7ae, 0x8a5a30
H = 4.3
# --- the stage floor: oak boards towards the house, waxed, a dark edge with the footlights in it
for i in range(50):
    x = -4.9 + i * 0.2; S.box(x, 0, 2.0, 0.196, 0.014, 5.0, mix(lin(OAK), lin(R.choice((0x774a26, 0x9c6a3a, 0x845530))), 0.7), 'satin', b=0.002)
S.box(0, 0, 4.42, 9.96, 0.045, 0.2, WINE, 'satin', b=0.01); S.box(0, 0.0, 4.53, 9.96, 0.03, 0.03, GOLD, 'metal', b=0.006)
for i in range(13):   # (footlights: a lamp in a brass shell, its back to the house)
    x = -4.2 + i * 0.7; S.push(x, 0.045, 4.42); n = 10; P = [(0.11 * math.cos(PI * k / n), 0.13 * math.sin(PI * k / n), 0.045 * math.sin(PI * k / n)) for k in range(n + 1)]
    S.both([(0, 0, 0.03)] + [(a, b, 0.03 + c * 0.6) for a, b, c in P], [(0, k + 1, k + 2) for k in range(n)], BRASS, 'metal'); [S.rod((0, 0.003, 0.036), (a * 0.96, b * 0.96, 0.036 + c * 0.6), 0.003, GOLD2, 'metal', 5) for a, b, c in P[1:-1:2]]
    S.turn([(0.012, 0), (0.024, 0.025), (0.018, 0.05), (0.004, 0.058)], BULB, 'glow', 0, 0.0, -0.01, 10); S.pop()
# --- the back cloth: a sunburst over a night-blue ground, a stair of gold, the name in letters set with bulbs
CX, CY, BZ = 0.0, 0.55, -1.5
def burst(x, y, z):
    a = math.atan2(y - CY, x - CX); d = math.hypot(x - CX, y - CY); k = 0.5 + 0.5 * math.sin(a * 26); return mix(mix(lin(0x7a1a2a), lin(0xd8872e), k), lin(0x240a1c), d / 4.6)
n, m = 130, 7
for i in range(n):   # (rays: each its own strip from the middle out to the cloth's edge)
    a, b = PI * i / n, PI * (i + 1) / n; k = (i // 5) % 2; c = [lin(0xc9762b), lin(0x7a1b2c)][k]; e = lin(0x5a1526) if k == 0 else lin(0x2b0a1c)
    def end(t): return min(4.6 / max(1e-6, abs(math.cos(t))), (H - CY) / max(1e-6, math.sin(t)))
    for j in range(m):
        q = [(CX + end(t) * f * math.cos(t), CY + end(t) * f * math.sin(t), BZ) for t, f in ((a, j / m), (a, (j + 1) / m), (b, (j + 1) / m), (b, j / m))]; S.put(q if j else [q[0], q[1], q[2]], [(0, 1, 2, 3)] if j else [(0, 1, 2)], lambda x, y, z, c=c, e=e: mix(c, e, math.hypot(x - CX, y - CY) / 3.6), 'glow')
S.box(0, 0, BZ + 0.01, 9.2, CY, 0.02, 0x2b0a1c, 'glow')
for r, c, dz in ((1.32, GOLD, 0.02), (1.22, 0x4a1020, 0.03)): S.put([(CX, CY, BZ + dz)] + [(CX + r * math.cos(PI * i / 40), CY + r * math.sin(PI * i / 40), BZ + dz) for i in range(41)], [(0, 1 + i, 2 + i) for i in range(40)], c, 'glow')
for i in range(33): a = PI * i / 32; S.turn([(0.016, 0), (0.024, 0.016), (0.012, 0.03)], BULB, 'glow', CX + 1.27 * math.cos(a), CY + 1.27 * math.sin(a), BZ + 0.045, 7)
# ROXY hangs before it on two wires: red letters edged in gold, bulbs along each stroke
LY, LH, LZ = 1.98, 0.62, -1.1; S.text('ROXY', 0, LY - 0.03, LZ - 0.05, LH + 0.06, GOLD, 'satin', 0.05, fat=0.045); S.text('ROXY', 0, LY, LZ, LH, 0xd0263a, 'glow', 0.03, fat=0.012)
for x in (-1.1, 1.1): S.rod((x, LY + 0.5, LZ - 0.04), (x, H - 0.05, LZ - 0.04), 0.005, DARK, 'matte', 5)
def bulbs(pts, gap=0.1):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); k = max(1, round(L / gap)); [S.turn([(0.012, 0), (0.019, 0.012), (0.008, 0.024)], BULB, 'glow', x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k - 0.012, LZ + 0.042, 6) for i in range(k)]
# (where the font's strokes run, measured on its letters: R, O, X, Y)
import bpy
cu = bpy.data.curves.new('t', 'FONT'); cu.body = 'ROXY'; cu.align_x = 'CENTER'; cu.size = LH / 0.7; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); XS = sorted(v.co.x for v in me.vertices); L0, L1 = XS[0], XS[-1]; bpy.data.objects.remove(o)
S.rope([(L0 - 0.18, LY - 0.14, LZ), (L1 + 0.18, LY - 0.14, LZ), (L1 + 0.18, LY + LH + 0.12, LZ), (L0 - 0.18, LY + LH + 0.12, LZ), (L0 - 0.18, LY - 0.14, LZ)], 0.018, GOLD, 'satin', 6); bulbs([(L0 - 0.18, LY - 0.14), (L1 + 0.18, LY - 0.14), (L1 + 0.18, LY + LH + 0.12), (L0 - 0.18, LY + LH + 0.12), (L0 - 0.18, LY - 0.14)], 0.12)
for x in (-4.4, -1.5, 1.5, 4.4): S.box(x, 0, BZ - 0.05, 0.07, H, 0.05, 0xb08a58); S.brace(x, BZ - 0.08, 3.0, 1.2)
for y in (0, 2.1, H - 0.07): S.box(0, y, BZ - 0.045, 9.2, 0.07, 0.045, 0xb08a58)
S.rod((-4.6, H - 0.03, BZ), (4.6, H - 0.03, BZ), 0.02, 0x9aa1a8)
# --- velvet: the house curtain drawn aside in deep folds, tied with gold cord, a swagged valance with its fringe
def velvet(x0, x1, y0, y1, z, folds, deep, tie=None, side=1):
    n = folds * 8; Y = [y1 - (y1 - y0) * j / 12 for j in range(13)]; vs = []; cs = []; m9 = x0 if side < 0 else x1
    def pinch(y): return 1.0 if tie is None else 1 - 0.55 * math.exp(-((y - tie) / 0.55) ** 2) * (1 if y > tie else 1)
    for y in Y: vs += [(m9 + ((x0 + (x1 - x0) * i / n) - m9) * pinch(y), y, z + deep * math.sin(2 * PI * folds * i / n + 0.3 * math.sin(y * 2)) * (0.6 + 0.4 * (y1 - y) / (y1 - y0))) for i in range(n + 1)]
    f = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(12) for i in range(n)]
    c = [mix(lin(RED2), lin(0xb71c30), 0.5 + 0.5 * math.sin(2 * PI * folds * (k % n + 0.5) / n)) for k in range(12 * n)]; S.put(vs, f, c, 'matte', True); S.put([(a, b, q - 0.006) for a, b, q in vs], [g[::-1] for g in f], c, 'matte', True)
    S.put([(x, 0.02 if y0 < 0.1 else y, q + 0.004) for x, y, q in vs[-(n + 1):]] + [(x, y + 0.07, q + 0.004) for x, y, q in vs[-(n + 1):]], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], GOLD, 'satin', True)
    if tie: w = (x1 - x0) * pinch(tie); a, b = (m9, m9 + side * -1 * w) if side > 0 else (m9, m9 + w); S.rope([(a, tie + 0.12, z + deep), (a * 0.5 + b * 0.5, tie - 0.03, z + deep * 1.7), (b, tie + 0.06, z + deep * 0.6)], 0.022, GOLD, 'satin', 8); S.turn([(0.02, 0.2), (0.045, 0.14), (0.03, 0.1), (0.05, 0.0)][::-1], GOLD, 'satin', a * 0.45 + b * 0.55, tie - 0.24, z + deep * 1.75, 10)
ZC = 0.42; velvet(-3.95, -2.25, 0.03, 3.45, ZC, 9, 0.085, 1.25, -1); velvet(2.25, 3.95, 0.03, 3.45, ZC, 9, 0.085, 1.25, 1)
for k in range(5):   # (the valance: five swags)
    x0 = -3.8 + k * 1.52; n = 14; ny = 6; vs = []
    for j in range(ny + 1): vs += [(x0 + 1.52 * i / n, 3.42 - (0.06 + 0.52 * math.sin(PI * i / n)) * j / ny - 0.02, 0.62 + 0.06 * math.sin(j / ny * PI * 3.5) * math.sin(PI * i / n) + 0.05 * j / ny) for i in range(n + 1)]
    S.put(vs, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(ny) for i in range(n)], [mix(lin(RED2), lin(0xb71c30), 0.5 + 0.5 * math.sin(j * 2.2)) for j in range(ny) for i in range(n)], 'matte', True)
    b = vs[-(n + 1):]; [S.box((p[0] + q[0]) / 2, min(p[1], q[1]) - 0.055, p[2], 0.06, 0.07, 0.012, (GOLD, GOLD2)[i % 2], 'satin', rz=math.atan2(q[1] - p[1], q[0] - p[0])) for i, (p, q) in enumerate(zip(b, b[1:]))]
    if k: S.turn([(0.05, 0.0), (0.035, 0.1), (0.05, 0.16), (0.02, 0.24), (0.02, 0.5)], GOLD, 'satin', x0, 2.92, 0.66, 10)
# --- the arch: fluted piers in three steps, a stepped head with a fan over the middle, bulbs in its inner edge
AZ = 0.95
for s in (-1, 1):
    for k, (w, z) in enumerate(((0.22, AZ), (0.22, AZ + 0.09), (0.3, AZ + 0.18))):
        x = s * (3.72 + (0.11, 0.33, 0.59)[k]); S.box(x, 0, z - 0.2, w, (3.42, 3.64, 3.86)[k], 0.4, (GOLD2, IVORY, GOLD)[k], 'satin', b=0.012); [S.box(x + q * w / 4, 0.35, z + 0.004, w / 9, 3.0, 0.016, (GOLD, GOLD, GOLD2)[k], 'satin', b=0.004) for q in (-1, 1)]
    S.box(s * 4.15, 0, AZ - 0.05, 1.02, 0.28, 0.6, GOLD2, 'satin', b=0.02); S.box(s * 4.15, 3.28, AZ - 0.02, 1.04, 0.1, 0.62, GOLD, 'satin', b=0.02)
    for i in range(24): S.turn([(0.014, 0), (0.021, 0.014), (0.01, 0.028)], BULB, 'glow', s * 3.69, 0.42 + i * 0.13, AZ + 0.02, 7)
for k, (y, h, z, c) in enumerate(((3.42, 0.24, AZ, GOLD2), (3.64, 0.24, AZ + 0.09, IVORY), (3.86, 0.3, AZ + 0.18, GOLD))): S.box(0, y, z - 0.2, 9.35, h, 0.4, c, 'satin', b=0.012)
for i in range(57): S.turn([(0.014, 0), (0.021, 0.014), (0.01, 0.028)], BULB, 'glow', -3.64 + i * 0.13, 3.43, AZ + 0.015, 7)
for i in range(9): a = PI * (i + 0.5) / 9; r = 0.62 - 0.1 * abs(i - 4) / 4; S.push(0, 3.5, AZ + 0.2, rz=a - PI / 2); S.put([(-0.03, 0.12, 0), (0.03, 0.12, 0), (0.085, r, 0), (0, r + 0.07, 0), (-0.085, r, 0)] + [(-0.03, 0.12, 0.03), (0.03, 0.12, 0.03), (0.085, r, 0.03), (0, r + 0.07, 0.03), (-0.085, r, 0.03)], [(5, 6, 7, 8, 9)] + [(k, (k + 1) % 5, 5 + (k + 1) % 5, 5 + k) for k in range(5)], (GOLD, IVORY)[i % 2], 'satin'); S.pop()
S.push(0, 3.5, AZ + 0.2, rx=PI / 2); S.turn([(0.15, 0), (0.15, 0.05), (0.1, 0.07)], RED, 'satin', n=20); S.pop()
# --- the house's side walls: dark red with a gold trellis, on each a box with its rail, drapes, two chairs and a shaded lamp
for s in (-1, 1):
    S.push(s * 5, 0, 2.75, ry=-s * PI / 2); S.flat(-1.7, 1.7, H, 0, WINE); [S.brace(q, -0.06, back=0.9) for q in (-1.1, 1.2)]
    S.box(0, 0, 0.02, 3.36, 0.5, 0.04, 0x55101f, 'satin', b=0.008); S.box(0, 0.5, 0.025, 3.36, 0.05, 0.06, GOLD, 'satin', b=0.01); S.box(0, H - 0.16, 0.04, 3.38, 0.14, 0.08, GOLD, 'satin', b=0.02)
    for i in range(-3, 4):
        for d in (-1, 1): a, b = (i * 0.5, 0.6), (i * 0.5 + d * 0.62, 1.55); abs(b[0]) < 1.66 and abs(a[0]) < 1.66 and S.rod((*a, 0.006), (*b, 0.006), 0.006, GOLD2, 'satin', 5)
    BY = 1.75; S.box(0, BY, 0.3, 2.2, 0.1, 0.6, IVORY, 'satin', b=0.015); S.box(0, BY + 0.1, 0.56, 2.2, 0.52, 0.07, IVORY, 'satin', b=0.01); S.box(0, BY + 0.6, 0.56, 2.28, 0.06, 0.14, RED, 'matte', b=0.025); S.box(0, BY - 0.07, 0.28, 1.9, 0.08, 0.5, GOLD, 'satin', b=0.02); S.box(0, BY - 0.16, 0.22, 1.4, 0.1, 0.36, GOLD2, 'satin', b=0.02)
    for i in range(7): S.push(-0.9 + i * 0.3, BY + 0.35, 0.598, rx=PI / 2); S.turn([(0.09, 0), (0.095, 0.008), (0.05, 0.014), (0.03, 0.022)], GOLD, 'satin', n=14); S.pop()
    for q in (-1, 1): S.cloth(q * 0.98 - 0.16, q * 0.98 + 0.16, BY + 0.1, BY + 2.02, 0.16, RED, 5, 0.03, gather=0.2, c2=RED2); S.box(q * 0.45, BY + 0.1, 0.2, 0.38, 0.4, 0.34, RED, b=0.03); S.box(q * 0.45, BY + 0.45, 0.06, 0.4, 0.45, 0.07, RED, b=0.03)
    S.cloth(-1.14, 1.14, BY + 1.86, BY + 2.12, 0.19, RED, 18, 0.02, c2=RED2); S.box(0, BY + 2.1, 0.12, 2.34, 0.06, 0.24, GOLD, 'satin', b=0.015)
    S.turn([(0.035, 0), (0.012, 0.02), (0.01, 0.1)], BRASS, 'metal', 0, BY + 0.66, 0.56, 10); S.turn([(0.07, 0.09), (0.045, 0.19)], 0xffc98a, 'glow', 0, BY + 0.66, 0.56, 14, close=False); S.pop()
# --- the band: a riser with three desks, chairs, trombone, trumpet, saxophone on their stands, a drum set, a double bass; all as left for the number
S.box(0, 0.014, -0.62, 5.2, 0.28, 1.35, WINE, 'satin', b=0.01); S.box(0, 0.294, -0.62, 5.24, 0.025, 1.39, OAK, 'satin', b=0.005); S.box(0, 0.25, 0.07, 5.24, 0.04, 0.03, GOLD, 'satin', b=0.008); RY = 0.319
for i, x in enumerate((-2.05, -1.15, -0.25)):
    S.push(x, RY, -0.2); S.box(0, 0, 0, 0.62, 0.78, 0.05, IVORY, 'satin', b=0.012); S.box(0, 0.76, -0.12, 0.66, 0.03, 0.32, GOLD, 'satin', b=0.01, rx=0.3); [S.box(q * 0.27, 0, -0.14, 0.04, 0.76, 0.26, IVORY, 'satin', b=0.008) for q in (-1, 1)]
    S.box(0, 0.52, 0.027, 0.56, 0.02, 0.006, GOLD, 'satin'); S.box(0, 0.12, 0.027, 0.56, 0.02, 0.006, GOLD, 'satin'); S.text('ROXY', 0, 0.26, 0.026, 0.15, RED, 'satin', 0.008, fat=0.004); S.box(0, 0.81, -0.12, 0.4, 0.004, 0.24, 0xf7f3e6, rx=0.3); S.pop()
    S.box(x, RY + 0.42, -0.75, 0.38, 0.04, 0.38, DARK, 'satin', b=0.01); S.box(x, RY + 0.62, -0.94, 0.36, 0.2, 0.03, DARK, 'satin', b=0.01); [S.rod((x + a * 0.16, RY, -0.75 + b * 0.16), (x + a * 0.16, RY + (0.42 if b > 0 else 0.8), -0.75 + b * (0.16 if b > 0 else 0.185)), 0.011, DARK, 'satin', 6) for a in (-1, 1) for b in (-1, 1)]
def bell(p, q, r0, r1, c=BRASS):   # (a brass bell from p towards q)
    from mathutils import Vector, Matrix
    a, b = Vector(p), Vector(q); d = b - a; L = d.length; S.stack.append(S.stack[-1] @ Matrix.Translation(a) @ Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4()); P = [(r0 + (r1 - r0) * t ** 3.2, L * t) for t in (0, 0.3, 0.55, 0.75, 0.9, 1)]; S.turn(P, c, 'metal', n=18, close=False); S.turn([(r * 0.94, h) for r, h in P][::-1], GOLD2, 'metal', n=18, close=False); S.stack.pop()
def stand(x, z, h, y=RY): [S.rod((x, y + 0.16, z), (x + 0.16 * math.cos(a), y, z + 0.16 * math.sin(a)), 0.008, DARK, 'satin', 6) for a in (0.4, 2.5, 4.6)]; S.rod((x, y + 0.12, z), (x, y + h, z), 0.009, DARK, 'satin', 7)
# trombone, bell up, before the first desk's side; trumpet; saxophone
x, z = -1.6, -0.28; stand(x, z, 0.62); S.rope([(x - 0.045, RY + 0.35, z + 0.03), (x - 0.045, RY + 1.0, z + 0.03)], 0.008, BRASS, 'metal', 8); bell((x - 0.045, RY + 0.95, z + 0.03), (x - 0.045, RY + 1.35, z + 0.03), 0.009, 0.1); S.rope([(x + 0.045, RY + 0.08, z + 0.03), (x + 0.045, RY + 0.98, z + 0.03)], 0.007, BRASS, 'metal', 8); S.rope([(x - 0.0, RY + 0.98, z + 0.03), (x - 0.0, RY + 0.08, z + 0.03), (x + 0.022, RY + 0.055, z + 0.03), (x + 0.045, RY + 0.08, z + 0.03)], 0.007, BRASS, 'metal', 8); S.rope([(x - 0.045, RY + 0.36, z + 0.03), (x - 0.02, RY + 0.31, z + 0.03), (x, RY + 0.36, z + 0.03)], 0.008, BRASS, 'metal', 8)
x, z = -0.7, -0.28; stand(x, z, 0.5); S.push(x, RY + 0.62, z, rz=-0.9); bell((0.0, 0, 0), (0.24, 0, 0), 0.007, 0.062); S.rod((-0.24, 0, 0), (0.0, 0, 0), 0.006, BRASS); S.rope([(-0.02, 0, 0), (-0.02, -0.07, 0), (-0.17, -0.07, 0), (-0.17, 0, 0.012)], 0.006, BRASS, 'metal', 7); [S.rod((-0.12 + q * 0.028, -0.1, 0), (-0.12 + q * 0.028, 0.035, 0), 0.009, BRASS, 'metal', 8) for q in range(3)]; S.turn([(0.004, 0), (0.012, 0.02)], BRASS, 'metal', n=8) ; S.pop()
x, z = 0.28, -0.2; stand(x, z, 0.4); S.rope([(x - 0.1, RY + 1.05, z), (x - 0.02, RY + 1.09, z), (x + 0.02, RY + 1.03, z), (x + 0.02, RY + 0.9, z), (x + 0.02, RY + 0.5, z), (x + 0.03, RY + 0.36, z + 0.01), (x + 0.1, RY + 0.3, z + 0.02), (x + 0.15, RY + 0.38, z + 0.03)], 0.022, BRASS, 'metal', 10); bell((x + 0.15, RY + 0.36, z + 0.03), (x + 0.17, RY + 0.68, z + 0.06), 0.028, 0.075); [S.turn([(0.014, 0), (0.014, 0.008)], IVORY, 'satin', x + 0.045, RY + 0.52 + k * 0.06, z + 0.012, 8) for k in range(6)]
# drums: bass drum with the house's letter, snare, two toms, high hat, two cymbals
x, z = 1.35, -0.62; S.push(x, RY + 0.29, z - 0.18, rx=PI / 2); S.turn([(0.28, 0), (0.285, 0.36)], RED, 'satin', n=28); S.turn([(0.29, 0.34), (0.295, 0.37), (0.27, 0.375)], BRASS, 'metal', n=28, close=False); S.turn([(0.27, 0.372), (0.001, 0.373)], IVORY, 'satin', n=28, close=False); S.pop(); S.text('R', x, RY + 0.17, z + 0.196, 0.24, RED, 'satin', 0.004)
for dx, dy, dz, r, h in ((-0.17, 0.6, 0.0, 0.14, 0.18), (0.18, 0.6, 0.0, 0.15, 0.2), (0.52, 0.2, -0.05, 0.19, 0.36), (-0.52, 0.5, 0.0, 0.17, 0.13)): S.turn([(r, 0), (r, h)], RED, 'satin', x + dx, RY + dy, z + dz, 22); [S.turn([(r + 0.006, h * q - 0.008), (r + 0.008, h * q + 0.012)], BRASS, 'metal', x + dx, RY + dy, z + dz, 22, close=False) for q in (0.03, 0.97)]; S.turn([(r * 0.98, h + 0.002), (0.001, h + 0.003)], IVORY, 'satin', x + dx, RY + dy, z + dz, 22, close=False); dy > 0.4 and dy < 0.55 and stand(x + dx, z + dz, 0.5); dy == 0.6 and S.rod((x + dx * 0.5, RY + 0.5, z), (x + dx, RY + 0.62, z), 0.01, BRASS)
S.rod((x + 0.44, RY, z - 0.05), (x + 0.44, RY + 0.22, z - 0.05), 0.01, DARK, 'satin'); S.rod((x + 0.6, RY, z - 0.05), (x + 0.6, RY + 0.22, z - 0.05), 0.01, DARK, 'satin')
for dx, dz, h, r in ((-0.72, 0.1, 0.95, 0.21), (0.75, 0.05, 1.05, 0.25), (-0.86, -0.32, 0.78, 0.17)): stand(x + dx, z + dz, h); S.turn([(r, h - 0.02), (r * 0.5, h - 0.008), (0.05, h), (0.03, h + 0.018), (0.008, h + 0.02)], BRASS, 'metal', x + dx, RY, z + dz, 26); S.turn([(r, h - 0.0205), (0.01, h - 0.014)][::-1], GOLD2, 'metal', x + dx, RY, z + dz, 26, close=False)
S.turn([(0.17, 0), (0.17, 0.05), (0.05, 0.055)], DARK, 'satin', x, RY + 0.46, z - 0.42, 18); stand(x, z - 0.42, 0.46)
# the double bass, leaning in its stand at the right
S.push(2.3, RY, -0.75, rz=-0.1, rx=-0.08); n = 28
def rim(t): a = 2 * PI * t; y = math.cos(a); return ((0.3 if y < -0.15 else 0.225) * math.sin(a) * (1 - 0.34 * math.exp(-((y + 0.02) / 0.22) ** 2)), 0.62 + 0.52 * y)
P = [rim(i / n) for i in range(n)]; S.put([(a, b, 0.1) for a, b in P] + [(a, b, -0.1) for a, b in P], [list(range(n))[::-1], list(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], [0x9a5222, 0x6b3515] + [0x5a2c12] * n, 'satin'); S.box(0, 0.72, 0.13, 0.055, 0.95, 0.03, DARK, 'satin', b=0.006); S.box(0, 1.6, 0.11, 0.06, 0.2, 0.05, 0x5a2c12, 'satin', b=0.015); S.turn([(0.03, 0), (0.05, 0.03), (0.02, 0.05)], 0x5a2c12, 'satin', 0, 1.79, 0.12, 10); S.box(0, 0.48, 0.12, 0.12, 0.12, 0.012, 0xc79a5a, 'satin'); [S.rod((q * 0.012, 0.26, 0.115), (q * 0.009, 1.62, 0.155), 0.0018, 0xd8d2c4, 'metal', 4) for q in (-1.5, -0.5, 0.5, 1.5)]; S.box(0, 0.2, 0.11, 0.07, 0.2, 0.014, DARK, 'satin'); [S.box(q * 0.12, 0.46, 0.102, 0.014, 0.17, 0.003, DARK, rz=q * 0.12) for q in (-1, 1)]; S.rod((0, 0.02, 0), (0, 0.12, 0), 0.01, 0x9aa1a8); S.pop()
S.rod((2.3, RY, -1.0), (2.36, RY + 0.95, -0.92), 0.012, DARK, 'satin'); S.box(2.3, RY, -0.88, 0.4, 0.03, 0.4, DARK, 'satin', b=0.008)
# --- the microphone at mark 1: round base, pole, a ribbed head
MX, MZ = 0.3125, 2.36
S.turn([(0.14, 0.014), (0.15, 0.022), (0.13, 0.04), (0.03, 0.055), (0.014, 0.07), (0.013, 0.75), (0.018, 0.755), (0.018, 0.8), (0.009, 0.81), (0.009, 1.12)], 0xc7ccd1, 'metal', MX, 0, MZ, 22); S.rod((MX, 1.11, MZ), (MX, 1.16, MZ), 0.014, 0xc7ccd1); S.push(MX, 1.235, MZ, rx=-0.2)
S.box(0, -0.085, 0, 0.1, 0.17, 0.075, 0xc7ccd1, 'metal', b=0.032); [S.box(0, -0.06 + k * 0.024, 0, 0.106, 0.009, 0.081, 0x6f757c, 'metal', b=0.004) for k in range(6)]; [S.box(q * 0.026, -0.075, 0, 0.007, 0.15, 0.084, 0xe0e4e8, 'metal', b=0.003) for q in (-1, 0, 1)]; S.pop()
S.rope([(MX + 0.13, 0.024, MZ + 0.03), (MX + 0.5, 0.024, MZ + 0.35), (MX + 1.2, 0.024, MZ - 0.5), (MX + 2.2, 0.024, MZ - 1.6)], 0.007, DARK, n=6)
# --- the conductor's desk by it, the score open, his baton on its ledge
DX, DZ = -0.12, 2.42; S.turn([(0.15, 0.014), (0.16, 0.022), (0.03, 0.045), (0.014, 0.06), (0.014, 0.88)], BRASS, 'metal', DX, 0, DZ, 18); S.push(DX, 0.93, DZ, rx=-0.5); S.box(0, -0.012, 0, 0.44, 0.012, 0.3, DARK, 'satin', b=0.004); S.box(0, 0, -0.15, 0.44, 0.022, 0.014, BRASS, 'metal', b=0.004)
for q in (-1, 1): S.box(q * 0.1, 0.001, 0.01, 0.195, 0.005, 0.26, 0xf7f3e6); [S.box(q * 0.1, 0.0063, -0.1 + k * 0.05 + e * 0.006, 0.17, 0.0004, 0.0012, 0x34343c) for k in range(5) for e in range(4)]; [S.box(q * 0.1 + R.uniform(-0.08, 0.08), 0.0064, -0.1 + k * 0.05 + R.uniform(0, 0.018), 0.005, 0.0005, 0.004, 0x17171b) for k in range(5) for _ in range(5)]
S.pop()
# --- his: the baton (380 long, cork grip)
S.part('Baton'); S.rod((-0.03, 0, 0), (0.35, 0, 0), 0.0032, 0xf7f3e6, 'satin', 6, 0.0018); S.push(rz=-PI / 2); S.turn([(0.004, -0.045), (0.012, -0.03), (0.01, 0.0), (0.005, 0.03)], 0xb98a52, 'matte', n=10); S.pop()
S.export('set-roxy')
