"""Sound Stage 2 itself, round whichever set plays (js/lastudio.js LA_HALL). blender -b -P tools/blender/studio/set_hall.py
Metres in the stage's own frame: the origin on the floor in the middle of the door wall, x to the right as one looks out of the door, z back into the hall (minus).
33.0 wide, 37.7 deep, 12.5 high (the building's own size, js/lastudio.js). Quilted lining 1.2 x 1.2 a field (est. after the acoustic blankets of real stages);
C-stand 1.0 to 2.6, apple box 508 x 305 x 203, equipment case 600 x 400 x 340, folding chair seat 0.45, director's chair seat 0.47 (the low kind), sandbag 7 kg (est.)."""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set
S = Set(); R = random.Random(5); pi = math.pi
HW, D, H = 16.27, 37.4, 12.36            # (the faces of the lining and of the roof's deck)
STEEL, DARK, PINE, BLACK, YEL, RED = 0x8d949c, 0x24272c, 0xb08a58, 0x141518, 0xe0b52c, 0xb3271e
QUILT = [0x5b626a, 0x565d65, 0x606770, 0x59616b]
# --- the lamps whose light lies on walls and roof: bulkheads along the walls, high-bay lamps under the trusses, the film light on the floor in the middle
WALL_Y = 4.6; BULK = []
for z in (-4, -11, -18, -25, -32): BULK += [(-HW, z, 'x', 1), (HW, z, 'x', -1)]
for x in (-12, -4, 4, 12): BULK += [(x, -D, 'z', 1)]
BULK += [(-9.5, -0.3, 'z', -1), (7.6, -0.3, 'z', -1), (13.2, -0.3, 'z', -1)]
BAYS = [(x, 9.0, z) for x in (-11, 11) for z in (-5, -14, -23, -32)] + [(0, 9.0, -20), (0, 9.0, -29)]
for a, b, ax, s in BULK: S.lamps.append((a + 0.45 * s, WALL_Y, b, 0.8, 1.7, False) if ax == 'x' else (a, WALL_Y, b + 0.45 * s, 0.8, 1.7, False))
for x, y, z in BAYS: S.lamps.append((x, y, z, 0.75, 5.0, True))
S.lamps.append((0, 1.5, -8, 0.55, 8.0, False))
K = 'baked'

def quilt(u0, u1, v0, v1, at, holes=()):
    """quilted lining in fields: at(u, v, out) gives the point; holes (u0, u1, v0, v1) are left open"""
    nu, nv = max(1, round((u1 - u0) / 1.2)), max(1, round((v1 - v0) / 1.2)); du, dv = (u1 - u0) / nu, (v1 - v0) / nv
    for i in range(nu):
        for j in range(nv):
            a, b = u0 + i * du, v0 + j * dv
            if any(a + du > h[0] + 0.02 and a < h[1] - 0.02 and b + dv > h[2] + 0.02 and b < h[3] - 0.02 for h in holes): continue
            vs = [at(a + du * p, b + dv * q, 0.07 if 0 < m < 3 and 0 < n < 3 else 0.0) for m, p in enumerate((0.012, 0.2, 0.8, 0.988)) for n, q in enumerate((0.012, 0.2, 0.8, 0.988))]
            S.put(vs, [(m * 4 + n, (m + 1) * 4 + n, (m + 1) * 4 + n + 1, m * 4 + n + 1) for m in range(3) for n in range(3)], QUILT[R.randrange(4)], K)

def wall(u0, u1, at, holes=(), foot=1.2):
    """a painted ply foot 1.2 high with its rail, the quilts over it"""
    quilt(u0, u1, foot, H, at, holes)
    n = round((u1 - u0) / 1.2)
    for i in range(n):
        a, b = u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n
        if any(b > h[0] + 0.02 and a < h[1] - 0.02 and h[2] < foot for h in holes): continue
        for y0, y1, c, o in ((0, 0.18, 0x23262a, 0.05), (0.18, foot - 0.07, 0x4b5661, 0.02), (foot - 0.07, foot, 0x7a6448, 0.07)): S.quad(at(a + 0.006, y0, o), at(b - 0.006, y0, o), at(b - 0.006, y1, o), at(a + 0.006, y1, o), c, K)

def bulk(p):
    """a bulkhead lamp in its cage, on the wall"""
    a, b, ax, s = p; S.push(a if ax == 'x' else a, WALL_Y, b, ry=(pi / 2 if s > 0 else -pi / 2) if ax == 'x' else (0 if s > 0 else pi))
    S.box(0, -0.09, 0.08, 0.3, 0.18, 0.05, DARK, K); S.box(0, -0.06, 0.125, 0.23, 0.12, 0.05, 0xfff0cf, 'lit', b=0.015)
    for t in (-0.07, 0, 0.07): S.box(t, -0.08, 0.158, 0.008, 0.16, 0.008, STEEL, K)
    S.rod((0, 0.09, 0.07), (0, H - WALL_Y, 0.07), 0.013, 0x6d747b, K, 6); S.pop()

# --- side and back walls
wall(-D, -0.3, lambda u, v, o: (-HW + o, v, -u - D - 0.3)); wall(-D, -0.3, lambda u, v, o: (HW - o, v, u)); wall(-HW, HW, lambda u, v, o: (u, v, -D + o))
for p in BULK[:14]: bulk(p)
# the cat walk along both side walls, 8.4 up: planks, a rail, its brackets
for s in (-1, 1):
    x = s * (HW - 0.62)
    for i in range(12): z = -1.6 - i * 2.95; S.box(x, 8.4, z - 1.46, 0.9, 0.05, 2.92, (0x8a6d47, 0x7f6340)[i % 2], K); S.rod((x - s * 0.45, 8.4, z), (x - s * 0.45, 9.5, z), 0.022, STEEL, K, 5); S.rod((s * HW, 7.7, z), (x - s * 0.42, 8.38, z), 0.025, STEEL, K, 5)
    for y in (8.95, 9.5): S.rod((x - s * 0.45, y, -1.4), (x - s * 0.45, y, -37.0), 0.022, STEEL, K, 6)
# a painted backdrop on its rail before the left wall: an evening over the hills, 15 x 7.4
BX = -12.6; Z0, Z1, Y0, Y1 = -5.0, -20.0, 0.5, 7.9
from set_lib import lin
SKY = [lin(c) for c in (0xf6d09a, 0xf0b98c, 0xd9a596, 0xb39db0, 0x8c9dc0, 0x7696c4)]
def sky(x, y, z):
    v = max(0.0, min(4.999, (y - 2.6) / (Y1 - 2.6) * 5 + 0.3 * math.sin(z * 0.7) + 0.25 * math.sin(z * 1.9 + y * 1.3))); i = int(v); f = v - i; return [a + (b - a) * f for a, b in zip(SKY[i], SKY[i + 1])]
NU, NV = 40, 14; sag = lambda i: 0.05 * math.sin(i * 1.1)
for i in range(NU):
    z0, z1 = Z0 + (Z1 - Z0) * i / NU, Z0 + (Z1 - Z0) * (i + 1) / NU
    for j in range(NV): y0, y1 = Y0 + (Y1 - Y0) * j / NV, Y0 + (Y1 - Y0) * (j + 1) / NV; S.quad((BX, y0, z0), (BX, y0, z1), (BX, y1, z1), (BX, y1, z0), sky, K)
    S.quad((BX - 0.02, Y0, z1), (BX - 0.02, Y0, z0), (BX - 0.02, Y1, z0), (BX - 0.02, Y1, z1), 0xa79f8c, K)
def ridge(y, a, f, p, c, o, c2):
    n = 90; c, c2 = lin(c), lin(c2)
    h = [y + a * math.sin(f * q + p) + a * 0.45 * math.sin(2.7 * f * q + 2 * p) + a * 0.13 * math.sin(9 * f * q + p) for q in [15.0 * i / n for i in range(n + 1)]]
    for i in range(n):
        z0, z1 = Z0 - 15.0 * i / n, Z0 - 15.0 * (i + 1) / n; col = lambda x, yy, z, h=h, c=c, c2=c2: c if yy > Y0 + 0.01 else c2
        S.quad((BX + o, Y0, z0), (BX + o, Y0, z1), (BX + o, h[i + 1], z1), (BX + o, h[i], z0), col, K)
ridge(4.0, 0.42, 0.42, 0.5, 0x9a94a6, 0.012, 0xc7a79b); ridge(3.2, 0.4, 0.6, 2.0, 0x7d828e, 0.02, 0xa8978f); ridge(2.35, 0.3, 0.85, 4.1, 0x5f6e60, 0.028, 0x8a8f78); ridge(1.6, 0.16, 1.3, 1.0, 0x3f5037, 0.036, 0x6b7450)
for z, h in ((-6.6, 5.6), (-8.0, 4.7), (-17.2, 6.1), (-18.6, 5.0), (-13.1, 4.2)):   # (painted palms)
    X = BX + 0.045; S.quad((X, 0.9, z + 0.07), (X, 0.9, z - 0.07), (X, h, z - 0.04), (X, h, z + 0.04), 0x4a4036, K)
    for t in range(9):
        a = t * 0.7 - 1.25 - (0 if t < 5 else 0.0); L = 1.0; pts = [(z + math.cos(a) * L * q, h + math.sin(a) * L * q - 0.75 * q * q) for q in (0, 0.35, 0.7, 1)]
        for (p0, q0), (p1, q1), w0, w1 in zip(pts, pts[1:], (0.05, 0.12, 0.09), (0.12, 0.09, 0.0)): v = [(X, q0 + w0, p0), (X, q0 - w0, p0), (X, q1 - w1, p1), (X, q1 + w1, p1)]; S.put(v, [(0, 1, 2, 3) if p1 < p0 else (3, 2, 1, 0)], 0x3a4a33, K)
S.rod((BX, Y0, Z0 + 0.2), (BX, Y0, Z1 - 0.2), 0.03, STEEL, K); S.rod((BX, Y1 + 0.12, Z0 + 0.3), (BX, Y1 + 0.12, Z1 - 0.3), 0.035, STEEL, K)
for i in range(0, 51, 2): z = Z0 + (Z1 - Z0) * i / NU; S.rod((BX, Y1 - 0.02, z), (BX, Y1 + 0.13, z), 0.008, 0xd8d2c2, K, 4)
for z in (-5.5, -9, -12.5, -16, -19.5): S.rod((BX, Y1 + 0.12, z), (BX, 10.0, z), 0.012, STEEL, K, 5)
# --- the roof: deck between seven trusses with their purlins, the high-bay lamps; with the building's roof it goes when one looks in from outside
S.part('Roof')
for i in range(14):
    for j in range(16): x0, x1, z0, z1 = -HW + i * 2 * HW / 14, -HW + (i + 1) * 2 * HW / 14, -0.3 - j * 2.32, -0.3 - (j + 1) * 2.32; S.quad((x0, H, z0), (x0, H, z1), (x1, H, z1), (x1, H, z0), (0x5a5148, 0x544b43)[(i + j) % 2], K)
for i in range(1, 14): S.box(-HW + i * 2 * HW / 14, H - 0.16, -D / 2, 0.08, 0.16, D - 0.6, 0x6d5a41, K)
for t in range(7):
    z = -2.6 - t * 5.4
    for y in (10.75, 12.1): S.box(0, y - 0.06, z, 2 * HW, 0.12, 0.14, 0x767d85, K)
    for i in range(12): x0 = -HW + i * 2 * HW / 12; m = x0 + HW / 12; S.rod((x0, 12.1, z), (m, 10.75, z), 0.035, 0x767d85, K, 5); S.rod((m, 10.75, z), (x0 + HW / 6, 12.1, z), 0.035, 0x767d85, K, 5)
for x, y, z in BAYS: S.rod((x, y + 0.3, z), (x, 10.7, z), 0.012, DARK, K, 5); S.turn([(0.27, 0), (0.24, 0.1), (0.1, 0.24), (0.07, 0.34)], 0x3c5548, K, x, y, z, 14, close=False); S.turn([(0.265, 0.02), (0.001, 0.021)], 0xfff0cf, 'lit', x, y, z, 14, close=False); S.turn([(0.001, 0.0), (0.262, 0.001)], 0xfff0cf, 'lit', x, y, z, 14, close=False)
# hung from the grid (10.0 up): space lights, banks of heads, cable in loops from pipe to pipe
for x, z in ((-2.5, -13.5), (2.5, -13.5), (-7, -13.5), (7, -13.5)): S.rod((x, 8.9, z), (x, 10.0, z), 0.012, DARK, K, 5); S.turn([(0.42, 0), (0.44, 0.75), (0.3, 0.82)], 0xd9d4c6, K, x, 8.05, z, 14); S.turn([(0.45, 0), (0.45, 0.06)], DARK, K, x, 8.78, z, 14)
for z in (-6.3, -8.8):
    for i in range(9):
        x = -6 + i * 1.5 + 0.3 * (i % 2)
        if min(abs(x - q) for q in (-4.4, 0, 4.4)) < 0.4: continue
        S.rod((x, 9.55, z), (x, 9.95, z), 0.014, DARK, K, 5); S.push(x, 9.4, z, rx=-0.7); S.turn([(0.1, -0.2), (0.13, -0.16), (0.13, 0.12), (0.15, 0.2)], (0x2b3138, 0x8a3a2c)[i % 3 == 0], K, 0, 0, 0, 10); S.pop()
for i in range(13): x = -HW + 2.2 + i * 2.4; zz = -5.0 - 3.6 * (i % 5); S.rope([(x + 2.4 * q, 9.93 - 0.55 * math.sin(pi * q) * (0.6 + 0.4 * (i % 3)), zz) for q in (0, 0.2, 0.4, 0.6, 0.8, 1)], 0.018, BLACK, K, 5)
for i in range(6): x = -13 + i * 5.2; S.rope([(x, 10.0, -6), (x + 0.1, 9.4, -7.4), (x, 9.2, -9), (x - 0.1, 9.5, -10.6), (x, 10.0, -12)], 0.02, BLACK, K, 5)
# --- the door wall: his door (3.75 to 5.0, 2.4 high), the elephant door in its rail, over his door the red lamp, by it the extinguisher and the telephone
S.part('Front'); F0 = -0.3; ED0, ED1, EH = -5.3, 1.55, 7.45
wall(-HW, HW, lambda u, v, o: (-u, v, F0 - o), holes=[(-5.05, -3.7, 0, 3.6), (-1.6, 5.4, 0, 7.6)])
for x0, x1, y0, y1 in ((5.0, 5.42, 0, 3.6), (3.35, 3.75, 0, 3.6), (3.75, 5.0, 2.4, 3.6), (1.55, 1.95, 0, 7.6), (1.95, 3.35, 0, 3.6), (-6.0, ED0, 0, 7.6)): S.box((x0 + x1) / 2, y0, F0 - 0.02, x1 - x0, y1 - y0, 0.05, 0x4b5661, K)
for i in range(6):
    a, b = ED0 + (ED1 - ED0) * i / 6, ED0 + (ED1 - ED0) * (i + 1) / 6
    for j in range(5): S.box((a + b) / 2, j * EH / 5 + 0.01, F0 - 0.09, b - a - 0.03, EH / 5 - 0.03, 0.12, (0x6b6f64, 0x656a60)[(i + j) % 2], K)
for y in (0.04, EH / 2, EH - 0.16): S.box((ED0 + ED1) / 2, y, F0 - 0.18, ED1 - ED0, 0.14, 0.08, 0x545a52, K)
S.box(-2.0, 7.55, F0 - 0.02, 8.4, 1.12, 0.05, 0x4b5661, K)
S.box((ED0 + ED1) / 2, EH, F0 - 0.16, 8.4, 0.2, 0.22, 0x767d85, K); [S.box(ED0 + 0.7 + i * 1.8, EH - 0.12, F0 - 0.24, 0.16, 0.26, 0.06, DARK, K) for i in range(4)]
for i in range(8): S.box(ED0 + 0.15 + i * 0.9, 0.9, F0 - 0.225, 0.42, 0.16, 0.01, YEL if i % 2 else BLACK, K, rz=0)
for x in (3.72, 5.03): S.box(x, 0, F0 - 0.06, 0.09, 2.45, 0.12, 0x2f343a, K)
S.box(4.375, 2.4, F0 - 0.06, 1.4, 0.1, 0.12, 0x2f343a, K)
S.box(4.375, 2.72, F0 - 0.1, 0.24, 0.16, 0.12, DARK, 'satin', b=0.01); S.push(4.375, 2.8, F0 - 0.16, rx=-pi / 2); S.turn([(0.075, 0), (0.07, 0.05), (0.045, 0.085), (0.001, 0.095)], 0xffffff, 'red', n=16); S.pop()
EX = 5.62
S.box(EX, 1.62, F0 - 0.06, 0.24, 0.24, 0.008, RED); S.box(EX, 1.67, F0 - 0.066, 0.05, 0.13, 0.004, 0xf2efe6); S.box(EX, 1.32, F0 - 0.08, 0.08, 0.05, 0.08, STEEL, 'metal')
S.turn([(0.07, 0), (0.08, 0.015), (0.08, 0.4), (0.055, 0.47), (0.025, 0.49)], RED, 'satin', EX, 0.86, F0 - 0.15, 16); S.turn([(0.02, 0), (0.02, 0.05)], BLACK, 'satin', EX, 1.35, F0 - 0.15, 8); S.box(EX, 1.4, F0 - 0.17, 0.03, 0.02, 0.15, BLACK, 'satin'); S.rope([(EX + 0.02, 1.38, F0 - 0.15), (EX + 0.1, 1.32, F0 - 0.16), (EX + 0.1, 1.05, F0 - 0.17), (EX + 0.085, 0.98, F0 - 0.17)], 0.011, BLACK, 'satin')
S.box(3.2, 1.35, F0 - 0.08, 0.2, 0.28, 0.08, 0x3a3f45, 'satin', b=0.012); S.box(3.13, 1.4, F0 - 0.14, 0.05, 0.2, 0.05, BLACK, 'satin', b=0.012)
for p in BULK[14:]: bulk(p)
# his door, its hinge the origin: 1.25 x 2.4, thick and padded, a push bar
S.part('Door'); S.stack = [S.stack[0]]
S.box(0.61, 0.012, 0, 1.2, 2.37, 0.09, 0x59636c, K, b=0.006)
for i in range(2):
    for j in range(4): S.box(0.33 + i * 0.56, 0.1 + j * 0.57, -0.05, 0.52, 0.52, 0.03, 0x666f78, K, b=0.02)
S.rod((0.12, 1.02, -0.12), (1.1, 1.02, -0.12), 0.018, 0xb9bfc5, K, 8); [S.box(x, 0.98, -0.09, 0.05, 0.08, 0.07, DARK, K) for x in (0.14, 1.08)]
# --- what stands on the floor, lit by the lamps as he is
S.part('Set')
def stand(x, z, h, a=0.3, bags=1, r=0.42):
    """a C-stand: three turned legs at two heights, its column, a bag on a leg"""
    for i in range(3): t = a + i * 2.094; y = 0.1 + 0.05 * i; S.rope([(x, y + 0.13, z), (x + 0.1 * math.cos(t), y + 0.12, z + 0.1 * math.sin(t)), (x + 0.2 * math.cos(t), 0.02, z + 0.2 * math.sin(t)), (x + r * math.cos(t), 0.018, z + r * math.sin(t))], 0.0125, STEEL, 'metal', 6)
    S.rod((x, 0.12, z), (x, h * 0.55, z), 0.0175, STEEL, 'metal', 8); S.rod((x, h * 0.55, z), (x, h, z), 0.0125, STEEL, 'metal', 8); S.turn([(0.03, 0), (0.03, 0.05)], DARK, 'satin', x, h * 0.55 - 0.03, z, 8)
    if bags: S.sandbag(x + 0.24 * math.cos(a), 0.03, z + 0.24 * math.sin(a), -a)
def flag(x, z, h, w, d, ry, c=0x111216, a=0.3):
    stand(x, z, h, a); S.push(x, h, z, ry); S.turn([(0.035, -0.02), (0.035, 0.03)], DARK, 'satin', n=8); S.rod((-0.12, 0, 0), (0.8, 0.0, 0), 0.008, STEEL); S.box(0.35 + w / 2, -d + 0.06, 0, w, d, 0.008, c); [S.box(0.35 + w / 2, y, 0, w + 0.016, 0.016, 0.016, STEEL, 'metal') for y in (-d + 0.052, 0.052)]; [S.box(0.35 + q * w, -d + 0.06, 0, 0.016, d, 0.016, STEEL, 'metal') for q in (0, 1)]; S.pop()
def softbox(x, z, tx, tz, h=2.35, a=0.5):
    stand(x, z, h - 0.12, a, 1, 0.55); S.push(x, h, z, math.atan2(tx - x, tz - z), rx=0.32)
    S.box(0, -0.16, -0.12, 0.2, 0.3, 0.24, DARK, 'satin', b=0.02); w, g, d = 0.62, 0.44, 0.5
    q = [(-0.1, -0.1, 0), (0.1, -0.1, 0), (0.1, 0.1, 0), (-0.1, 0.1, 0), (-w, -g, d), (w, -g, d), (w, g, d), (-w, g, d)]
    S.put(q, [(0, 1, 5, 4)[::-1], (1, 2, 6, 5)[::-1], (2, 3, 7, 6)[::-1], (3, 0, 4, 7)[::-1]], 0x17181c); S.put([(-w + 0.03, -g + 0.03, d - 0.02), (w - 0.03, -g + 0.03, d - 0.02), (w - 0.03, g - 0.03, d - 0.02), (-w + 0.03, g - 0.03, d - 0.02)], [(0, 1, 2, 3)], 0xfff4dc, 'soft')
    for s in (-1, 1): S.box(s * w, -g, d, 0.012, 2 * g, 0.05, 0x17181c); S.box(0, s * g - 0.006, d, 2 * w, 0.012, 0.05, 0x17181c)
    S.pop()
softbox(6.3, -4.3, -0.5, -8.2); softbox(-6.6, -4.9, -0.5, -8.2, 2.5, 2.4)
flag(5.55, -7.0, 2.7, 0.6, 0.9, 1.9, 0x111216, 0.1); flag(-5.9, -7.3, 2.6, 0.45, 0.6, 0.4, 0x111216, 2.2); flag(7.4, -9.6, 2.2, 0.9, 0.9, 0.9, 0xe4e2da, 2.0)
for x, z, a in ((9.0, -11.2, 0.1), (9.5, -11.3, 0.4), (10.0, -11.15, 0.2)): stand(x, z, 1.35, a, 0)
def apple(x, y, z, h, ry): S.box(x, y, z, 0.508, h, 0.305, 0xb98f58, 'matte', ry=ry, b=0.006); [S.box(x + s * 0.2545 * math.cos(ry), y + h / 2 - 0.02, z - s * 0.2545 * math.sin(ry), 0.004, 0.035, 0.1, 0x2a2118, ry=ry) for s in (-1, 1) if h > 0.09]
apple(0.35, 0, -2.3, 0.203, 0.15); apple(0.37, 0.203, -2.31, 0.203, 0.05); apple(0.34, 0.406, -2.29, 0.102, 0.25); apple(0.95, 0, -2.0, 0.203, -0.5)
for i in range(4): apple(8.3, i * 0.203, -2.1, 0.2, 0.02 * i)
def case(x, y, z, w, h, d, c, ry=0, wheels=False):
    S.push(x, y, z, ry); f = 0.09 if wheels else 0; S.box(0, f, 0, w, h, d, c, 'satin', b=0.006)
    if wheels: [S.push(a * (w / 2 - 0.08), 0.04, b * (d / 2 - 0.08), rz=pi / 2) or (S.turn([(0.04, -0.015), (0.04, 0.015)], BLACK, 'satin', n=10), S.pop()) for a in (-1, 1) for b in (-1, 1)]
    for a in (-1, 1):
        for b in (-1, 1): S.box(a * w / 2, f, b * d / 2, 0.03, h, 0.03, STEEL, 'metal', b=0.004)
    for yy in (0.0, h * 0.68, h - 0.02): S.box(0, f + yy, 0, w + 0.012, 0.02, d + 0.012, STEEL, 'metal')
    for a in (-0.28, 0.28): S.box(a * w, f + h * 0.62, d / 2 + 0.008, 0.06, 0.08, 0.012, STEEL, 'metal')
    S.box(0, f + h * 0.3, d / 2 + 0.006, 0.14, 0.05, 0.01, BLACK, 'satin'); S.pop()
CS = (0x20242b, 0x20242b, 0x2f4a6b, 0x6d2f2a, 0x20242b)
for i, (x, z, n, a) in enumerate(((8.9, -1.15, 3, pi), (9.7, -1.1, 2, pi), (10.6, -1.2, 3, pi + 0.05), (-7.0, -1.1, 2, pi), (-7.8, -1.15, 3, pi), (-8.7, -1.1, 1, pi - 0.1), (11.6, -9.9, 2, -pi / 2), (11.6, -10.8, 3, -pi / 2))):
    y = 0
    for k in range(n): w, h, d = ((0.75, 0.55, 0.55), (0.7, 0.36, 0.45), (0.6, 0.34, 0.4))[k]; case(x, y, z, w, h, d, CS[(i + k) % 5], a, k == 0); y += h + (0.09 if k == 0 else 0) + 0.004
# power: two boxes, cable from them to the lamps, the ramps over it where one walks past at the side (his way keeps free)
def distro(x, z, ry): S.push(x, 0, z, ry); S.box(0, 0.05, 0, 0.6, 0.5, 0.4, 0xc06a1f, 'satin', b=0.02); [S.push(-0.2 + 0.133 * i, 0.35 - 0.16 * j, 0.2, rx=pi / 2) or (S.turn([(0.045, 0), (0.045, 0.03), (0.034, 0.03)], (0x274f8f, RED)[j], 'satin', n=12), S.pop()) for i in range(4) for j in range(2)]; [S.box(s * 0.32, 0.02, 0, 0.03, 0.58, 0.44, STEEL, 'metal', b=0.006) for s in (-1, 1)]; S.pop()
distro(8.6, -4.6, -pi / 2); distro(-9.0, -5.6, pi / 2)
def cable(pts, r=0.013, c=BLACK):
    out = [pts[0]]
    for i in range(1, len(pts) - 1): a, b, d = pts[i - 1], pts[i], pts[i + 1]; out += [tuple(b[k] + (a[k] - b[k]) * 0.18 for k in (0, 1)), tuple(b[k] * 0.86 + (a[k] + d[k]) * 0.07 for k in (0, 1)), tuple(b[k] + (d[k] - b[k]) * 0.18 for k in (0, 1))]
    out.append(pts[-1]); S.rope([(x, r, z) for x, z in out], r, c, 'matte', 5)
for i, q in enumerate(([(8.3, -4.5), (7.4, -4.9), (6.3, -4.4)], [(8.3, -4.6), (7.0, -5.8), (5.0, -5.7)], [(8.3, -4.7), (7.8, -7.6), (6.7, -8.2)], [(8.3, -4.75), (7.95, -8.0), (7.0, -11.4), (3.0, -12.9), (-0.7, -12.9)], [(-8.7, -5.5), (-7.6, -4.3), (-6.6, -4.8)], [(-8.7, -5.6), (-7.2, -6.6), (-5.1, -5.7)], [(-8.7, -5.7), (-7.0, -5.0), (-5.6, -4.3), (-4.4, -4.25)], [(-9.0, -5.9), (-9.9, -5.0), (-10.4, -1.0)])): cable(q)
for i in range(9): a = i * 0.7; cable([(7.6 + 0.02 * i + 0.22 * math.cos(a + t * 0.52), -3.3 + 0.22 * math.sin(a + t * 0.52)) for t in range(3)], 0.012, BLACK)
for z in (-6.6, -7.5): S.push(7.86, 0, z, 0.1); S.put([(-0.25, 0, -0.45), (-0.09, 0.05, -0.45), (0.09, 0.05, -0.45), (0.25, 0, -0.45), (-0.25, 0, 0.45), (-0.09, 0.05, 0.45), (0.09, 0.05, 0.45), (0.25, 0, 0.45)], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (0, 1, 2, 3), (7, 6, 5, 4)], [BLACK, YEL, BLACK, BLACK, BLACK]); S.pop()
# video village: a cart with two monitors before the director (their pictures are drawn by the game), the script's folding table lamp stays out: no light without need
VX, VZ = -4.35, -4.2
for y in (0.12, 0.62): S.box(VX, y, VZ, 1.0, 0.03, 0.5, 0x3a3f45, 'satin', b=0.004)
for a in (-1, 1):
    for b in (-1, 1): S.rod((VX + a * 0.47, 0.08, VZ + b * 0.22), (VX + a * 0.47, 0.95 if b < 0 else 0.65, VZ + b * 0.22), 0.0125, STEEL); S.push(VX + a * 0.47, 0.04, VZ + b * 0.22, rz=pi / 2); S.turn([(0.04, -0.013), (0.04, 0.013)], BLACK, 'satin', n=10); S.pop()
for x, w, h, t in ((-0.25, 0.46, 0.28, 0.1), (0.27, 0.46, 0.28, -0.1)):
    S.push(VX + x, 0.96, VZ - 0.02, t); S.box(0, -h / 2 - 0.02, -0.03, w + 0.04, h + 0.04, 0.05, BLACK, 'satin', b=0.006); S.box(0, -0.31, -0.05, 0.06, 0.2, 0.03, DARK, 'satin'); S.box(0, -0.31, 0, 0.24, 0.012, 0.16, DARK, 'satin'); S.pop()
S.box(VX - 0.2, 0.15, VZ, 0.42, 0.14, 0.36, DARK, 'satin', b=0.006); S.box(VX + 0.26, 0.15, VZ, 0.3, 0.2, 0.36, 0x2f3338, 'satin', b=0.006); [S.box(VX - 0.35 + i * 0.05, 0.21, VZ + 0.181, 0.02, 0.02, 0.004, 0x9aa3ab, 'satin') for i in range(7)]
def dirchair(x, z, ry, c):
    """a folding director's chair, the low kind: seat 0.47, arms 0.68, back to 0.86"""
    S.push(x, 0, z, ry); W = 0xa9743f
    for d in (-0.2, 0.2): S.box(0, 0, d, 0.56, 0.03, 0.035, W, 'satin', b=0.004); S.rod((-0.25, 0.03, d), (0.25, 0.45, d), 0.014, W, 'satin', 6); S.rod((0.25, 0.03, d * 0.86), (-0.25, 0.45, d * 0.86), 0.014, W, 'satin', 6)
    for s in (-1, 1): S.box(s * 0.265, 0.44, 0, 0.035, 0.03, 0.46, W, 'satin', b=0.004); S.box(s * 0.285, 0.66, 0.0, 0.06, 0.022, 0.46, W, 'satin', b=0.004); [S.rod((s * 0.28, 0.46, d), (s * 0.28, 0.66, d), 0.012, W, 'satin', 6) for d in (-0.18, 0.18)]; S.rod((s * 0.28, 0.46, -0.21), (s * 0.28, 0.9, -0.25), 0.013, W, 'satin', 6)
    S.box(0, 0.452, 0, 0.5, 0.012, 0.42, c); S.box(0, 0.7, -0.24, 0.56, 0.18, 0.012, c, rx=-0.09); S.pop()
dirchair(-4.7, -2.75, pi - 0.22, 0x1f3a5f)
def folding(x, z, ry, c=0x3d434a):
    S.push(x, 0, z, ry)
    for s in (-1, 1): S.rod((s * 0.21, 0.01, 0.2), (s * 0.2, 0.84, -0.2), 0.011, c, 'satin', 6); S.rod((s * 0.18, 0.01, -0.22), (s * 0.18, 0.45, 0.14), 0.011, c, 'satin', 6)
    for y, d in ((0.12, 0.147), (0.12, -0.13)): S.rod((-0.2, y, d), (0.2, y, d), 0.008, c, 'satin', 6)
    S.box(0, 0.44, 0, 0.4, 0.02, 0.38, c, 'satin', b=0.006); S.box(0, 0.62, -0.13, 0.41, 0.2, 0.014, c, 'satin', rx=-0.45 + 0.02, b=0.004); S.pop()
folding(-5.85, -3.05, 2.35); folding(-6.7, -2.5, 2.3); [folding(12.6 + 0.02 * (i % 2), -4.2 - i * 0.62, -pi / 2) for i in range(4)]
def table(x, z, w, d, h, c, ry=0, cloth=None):
    S.push(x, 0, z, ry); S.box(0, h - 0.03, 0, w, 0.03, d, c, 'satin', b=0.005)
    for a in (-1, 1): S.rod((a * (w / 2 - 0.12), 0, -d / 2 + 0.06), (a * (w / 2 - 0.12), h - 0.03, -d / 2 + 0.06), 0.014, STEEL); S.rod((a * (w / 2 - 0.12), 0, d / 2 - 0.06), (a * (w / 2 - 0.12), h - 0.03, d / 2 - 0.06), 0.014, STEEL); S.rod((a * (w / 2 - 0.12), 0.12, -d / 2 + 0.06), (a * (w / 2 - 0.12), 0.12, d / 2 - 0.06), 0.01, STEEL)
    if cloth: S.box(0, h, 0, w + 0.03, 0.004, d + 0.03, cloth); S.cloth(-w / 2 - 0.012, w / 2 + 0.012, 0.16, h + 0.003, d / 2 + 0.03, cloth, 14, 0.012); S.cloth(-w / 2 - 0.012, w / 2 + 0.012, 0.16, h + 0.003, -d / 2 - 0.03, cloth, 14, 0.012)
def cup(x, y, z, c=0xf2efe8): S.turn([(0.028, 0), (0.038, 0.09), (0.035, 0.09), (0.028, 0.01)], c, 'satin', x, y, z, 10)
# the props on their table, each on its taped place
table(9.4, -7.4, 2.4, 0.76, 0.76, 0xcdbb95, -pi / 2); T = 0.76
for i in range(5): S.box(-0.96 + i * 0.48, T, 0, 0.42, 0.0015, 0.62, 0xf3eedf); S.box(-0.72 + i * 0.48, T + 0.0005, 0, 0.02, 0.002, 0.74, YEL)
S.box(-0.96, T, 0, 0.2, 0.07, 0.17, 0x1a1b1f, 'satin', b=0.02); S.box(-0.96, T + 0.09, -0.02, 0.24, 0.035, 0.045, 0x1a1b1f, 'satin', b=0.012); S.push(-0.96, T + 0.07, 0.03, rx=0.5); S.turn([(0.05, 0), (0.05, 0.012), (0.02, 0.013)], 0xe8e2d2, 'satin', n=16); S.pop()
S.turn([(0.07, 0), (0.07, 0.03), (0.05, 0.05), (0.055, 0.17), (0.03, 0.2), (0.03, 0.23)], 0x8b2f24, 'satin', -0.48, T, 0, 14); S.rope([(-0.55, T + 0.16, 0), (-0.55, T + 0.3, 0), (-0.41, T + 0.3, 0), (-0.41, T + 0.16, 0)], 0.004, STEEL)
for i, c in enumerate((0x2f4a6b, 0x7a3328, 0x44613b, 0xc49a45)): S.box(0.005 * (i % 2), T + i * 0.036, 0.01 * i, 0.17, 0.034, 0.24, c, 'satin', ry=0.12 * (i - 1.5)); S.box(0.005 * (i % 2) + 0.004, T + i * 0.036 + 0.004, 0.01 * i, 0.166, 0.026, 0.243, 0xece4cf, ry=0.12 * (i - 1.5))
S.turn([(0.05, 0), (0.09, 0.08), (0.06, 0.2), (0.04, 0.24), (0.055, 0.27), (0.05, 0.27)], 0x3f7d8c, 'satin', 0.48, T, 0, 18)
S.box(0.96, T, 0, 0.3, 0.16, 0.2, 0x7a5430, 'satin', b=0.01); S.box(0.96, T + 0.16, 0, 0.31, 0.02, 0.21, 0x6b4727, 'satin', b=0.006); S.box(0.96, T + 0.12, 0.103, 0.05, 0.06, 0.008, 0xc79a3f, 'metal'); S.pop()
# the rail of costumes
S.push(10.9, 0, -8.0, -pi / 2 + 0.05)
for s in (-1, 1): S.rod((s * 0.85, 0.06, 0), (s * 0.85, 1.6, 0), 0.0135, STEEL); S.rod((s * 0.85, 0.07, -0.25), (s * 0.85, 0.07, 0.25), 0.0135, STEEL); [S.push(s * 0.85, 0.03, d, rz=pi / 2) or (S.turn([(0.03, -0.012), (0.03, 0.012)], BLACK, 'satin', n=8), S.pop()) for d in (-0.24, 0.24)]
S.rod((-0.85, 1.6, 0), (0.85, 1.6, 0), 0.0135, STEEL); S.rod((-0.85, 0.09, 0), (0.85, 0.09, 0), 0.011, STEEL)
for i in range(13):
    x = -0.74 + i * 0.122; c = (0x8b2f24, 0x24324a, 0xd8cdb4, 0x4c6b4f, 0x6a4a73, 0xc48a34, 0x1d1f24)[(i * 3) % 7]; L = 0.75 + 0.35 * ((i * 5) % 4) / 3; b = 1.5
    S.rope([(x, 1.6, 0), (x, 1.635, 0.02), (x, 1.62, 0.035)], 0.0025, STEEL, 'metal', 4); S.rod((x, 1.6, 0), (x, 1.54, 0), 0.0025, STEEL, 'metal', 4)
    prof = [(1.52, 0.05), (b, 0.21), (b - 0.12, 0.23), (b - 0.45, 0.19), (b - L, 0.25)]; vs = [(x + s * 0.03 * (0.5 if j == 0 else 1) + 0.008 * math.sin(j * 2 + i), y, q * r) for j, (y, r) in enumerate(prof) for s, q in ((-1, -1), (-1, 0), (-1, 1), (1, 1), (1, 0), (1, -1))]
    S.put(vs, [(j * 6 + k, j * 6 + (k + 1) % 6, j * 6 + 6 + (k + 1) % 6, j * 6 + 6 + k) for j in range(4) for k in range(6)], c, 'matte', True)
    for q in (-1, 1): S.box(x, b - 0.55, q * 0.235, 0.045, 0.5, 0.06, c, rx=q * 0.12, b=0.012)
S.pop()
# the craft table: urn, cups, fruit, doughnuts under a cloth's edge
table(11.6, -2.3, 1.8, 0.7, 0.76, 0xcdbb95, pi, 0xd9d2bf); T = 0.764
S.turn([(0.12, 0), (0.12, 0.05), (0.14, 0.06), (0.14, 0.36), (0.1, 0.42), (0.02, 0.45)], STEEL, 'metal', -0.65, T, -0.05, 20); S.rod((-0.65, T + 0.1, 0.09), (-0.65, T + 0.1, 0.15), 0.01, BLACK, 'satin')
for i in range(10): cup(-0.38 + 0.09 * (i % 5), T, -0.12 + 0.1 * (i // 5))
S.turn([(0.09, 0), (0.17, 0.06), (0.165, 0.06), (0.09, 0.012)], 0xe9e4d8, 'satin', 0.3, T, 0, 20)
for i in range(8): a = i * 0.9; S.turn([(0.004, 0), (0.026, 0.008), (0.037, 0.034), (0.03, 0.06), (0.006, 0.07)], (0xd98324, 0xb02f25, 0x7d9a2f)[i % 3], 'satin', 0.3 + 0.075 * math.cos(a) * (i < 6), T + 0.03 + 0.05 * (i > 5), 0.075 * math.sin(a) * (i < 6), 10)
S.box(0.66, T, 0, 0.36, 0.05, 0.28, 0xeadfc6, b=0.004); [S.turn([(0.02, 0.0), (0.045, 0.006), (0.05, 0.02), (0.035, 0.034), (0.014, 0.03), (0.014, 0.012)], (0xc98a4b, 0x5b3320, 0xe0a3a8)[i % 3], 'satin', 0.55 + 0.11 * (i % 3), T + 0.05, -0.07 + 0.13 * (i // 3), 12, close=False) for i in range(6)]
S.pop()
# --- stored scenery: flats leaning in their rack behind the set and along the right wall, a stair unit, a column, a tower of scaffold
def leaning(x, z, w, h, c, ry, lean, back=False):
    S.push(x, 0, z, ry, rx=-lean); S.box(0, 0.01, 0, w, h, 0.012, [0x9c8156, PINE if back else c, PINE, PINE, PINE, PINE])
    if back:
        for y in (0.01, h / 2, h - 0.06): S.box(0, y, 0.03, w, 0.066, 0.045, PINE)
        for i in range(3): S.box((-1 + i) * (w / 2 - 0.035), 0.01, 0.031, 0.07, h, 0.045, PINE)
    S.pop()
SC = (0x7c4a3a, 0x4d6a72, 0xb9a67e, 0x59643f, 0x8c7c93, 0xc2b8a0)
for i in range(7): leaning(HW - 1.6 + 0.0 - i * 0.12, -15.2 - 0.35 * (i % 3), 2.4, 3.6 - 0.25 * (i % 2), SC[i % 6], -pi / 2, 0.2, i in (2, 6))
for i in range(6): leaning(HW - 1.5 - i * 0.12, -19.4 + 0.3 * (i % 2), 2.4, 3.0 + 0.3 * (i % 3), SC[(i + 3) % 6], -pi / 2, 0.2, i == 5)
for i in range(5): leaning(-7.5 + 0.35 * (i % 2), -D + 1.4 + i * 0.13, 3.0, 4.2 - 0.3 * (i % 2), SC[(i + 1) % 6], 0, 0.2, i == 4)
for i in range(5): leaning(2.5 + 0.3 * (i % 2), -D + 1.4 + i * 0.13, 2.4, 3.6, SC[(i + 4) % 6], 0, 0.2, i == 1)
for i in range(5): S.box(8.6, 0, -17.0 - i * 0.28, 1.4, 0.18 * (5 - i) if False else 0.18 * (i + 1), 0.28, (0xa08a68, 0x978160)[i % 2])
for i in range(8): a = i * pi / 4; S.box(9.0 + 0.27 * math.cos(a), 0.18, -21.0 + 0.27 * math.sin(a), 0.14, 2.9, 0.14, 0xd6cfbd, ry=-a, b=0.02)
S.turn([(0.42, 0), (0.42, 0.12), (0.34, 0.18)], 0xd6cfbd, 'matte', 9.0, 0, -21.0, 16); S.turn([(0.33, 0), (0.45, 0.14), (0.45, 0.24)], 0xd6cfbd, 'matte', 9.0, 3.08, -21.0, 16)
for x in (-9.6, -8.2):
    for z in (-14.6, -16.6): S.rod((x, 0.02, z), (x, 6.2, z), 0.024, STEEL); S.turn([(0.07, 0), (0.07, 0.02)], DARK, 'satin', x, 0, z, 10)
for k in range(4):
    y = 0.5 + k * 1.8
    for z in (-14.6, -16.6): S.rod((-9.6, y, z), (-8.2, y, z), 0.02, STEEL); (S.rod((-9.6, y, z), (-8.2, y + 1.8, z), 0.016, STEEL) if k < 3 else None)
    for x in (-9.6, -8.2): S.rod((x, y, -14.6), (x, y, -16.6), 0.02, STEEL)
for i in range(5): S.box(-9.46 + i * 0.28, 5.93, -15.6, 0.26, 0.04, 2.1, (0xa58a5a, 0x9b8052)[i % 2])
S.at = {'Door': (3.76, 0, -0.34)}
S.export('hall-stage')
