"""The redwood valley of "Valley of the Pines" (js/lastudio.js LA_SETS.forest). blender -b -P tools/blender/studio/set_forest.py
A studio forest: plaster trunks after coast redwoods (bark in deep upright ridges, 1.0 to 1.5 m thick at the foot, cut off above the picture at 5 m),
a painted valley behind, sword ferns, mossy boulders, a spring. Mark 0 by the big trunk and the stump with his journal, mark 1 by the spring and signpost."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(11)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
def wave(x, *k): return sum(a * math.sin(f * x + p) for a, f, p in k)
# --- the painted valley: morning sky, three ridges in the haze, the river that comes out of them
TOP = 5.0
def sky(x, y, z): t = (y - 1.6) / 3.0; return mix(mix(lin(0xf7e2b4), lin(0xbfd9dc), t * 1.6), lin(0x7fb0cf), t * 1.6 - 0.6)
S.sheet(-5, 5, 0.0, TOP, -0.25, sky, 24, 14)
def hill(y, foot, c, d, z): S.ridge(-5, 5, foot, y, z, lambda x, h, _: mix(lin(d), lin(c), (h - foot) / 1.2), 100)
hill(lambda x: 2.75 + wave(x, (0.32, 0.9, 0.5), (0.1, 2.9, 1), (0.05, 7, 2)), 1.0, 0x9db9c4, 0xc7d5cc, -0.24); hill(lambda x: 2.25 + wave(x, (0.28, 1.1, 2.6), (0.08, 3.3, 0), (0.03, 9, 1)), 1.0, 0x6f9698, 0xa9c0b0, -0.23)
def pines(x, y0, amp, f): return y0 + amp * abs(((x * f) % 1) - 0.5) * (1 + 0.8 * math.sin(int(x * f) * 2.3))
hill(lambda x: 1.62 + 0.22 * abs(x - 0.7) ** 0.8 * 0.6 + pines(x, 0, 0.22, 7), 0.5, 0x3f6b5c, 0x7fa38a, -0.22)
# the river: from between the ridges towards us in two bends, light on it
P = [(0.95, 1.5, 0.05), (0.6, 1.36, 0.09), (1.0, 1.2, 0.17), (1.55, 1.02, 0.3), (1.1, 0.8, 0.5), (0.7, 0.45, 0.75)]
S.sheet(-5, 5, 0.0, 1.5, -0.215, lambda x, y, z: mix(lin(0x355a35), lin(0x7c9f6a), y / 1.5 + 0.1 * math.sin(x * 5 + y * 7)), 40, 8)
for i, ((x, y, w), (u, v, q)) in enumerate(zip(P, P[1:])):
    for j in range(6):
        a, b = j / 6, (j + 1) / 6; e = lambda t: (x + (u - x) * (t * t * (3 - 2 * t)), y + (v - y) * t, w + (q - w) * t); (xa, ya, wa), (xb, yb, wb) = e(a), e(b)
        S.quad((xa - wa, ya, -0.21), (xb - wb, yb, -0.21), (xb + wb, yb, -0.21), (xa + wa, ya, -0.21), lambda x9, y9, z9: mix(lin(0x5f9cae), lin(0xe8ecd2), (y9 - 0.4) / 1.0), 'glow')
hill(lambda x: 1.15 + 0.35 * max(0, abs(x - 0.95) - 1.0) + pines(x, 0, 0.42, 4.2) * min(1, max(0, abs(x - 0.95) - 0.75)) - 0.9 * max(0, 1.0 - abs(x - 0.95)), 0.1, 0x24493a, 0x3f6b4a, -0.205)
for x, w, d in ((-4.6, 0.2, 0.3), (-3.75, 0.13, 0.5), (-2.3, 0.18, 0.35), (-1.25, 0.1, 0.6), (-0.75, 0.07, 0.75), (2.25, 0.09, 0.7), (2.65, 0.14, 0.5), (3.75, 0.19, 0.35), (4.75, 0.12, 0.5)):   # (painted trunks going away into the haze)
    S.sheet(x - w, x + w, 0.6, TOP, -0.2 + 0.004 * (1 - d), lambda px, py, pz: mix(mix(lin(0x5b3a2b), lin(0x8a5b43), 0.5 + 0.5 * math.sin(px * 60)), lin(0xb6cdc6), d * (0.75 + 0.25 * py / TOP)), 6, 6)
    for i in range(14): y = 2.2 + i * 0.2 + 0.2 * math.sin(x * 9 + i); q = 1 if i % 2 else -1; S.put([(x, y, -0.195 + 0.0007 * i), (x + q * (w + 0.5 - 0.025 * i), y - 0.16, -0.195 + 0.0007 * i), (x + q * (w + 0.42 - 0.025 * i), y - 0.04, -0.195 + 0.0007 * i), (x, y + 0.13, -0.195 + 0.0007 * i)], [(0, 1, 2, 3) if q > 0 else (3, 2, 1, 0)], mix(lin(0x35593f), lin(0xb6cdc6), d * 0.45), 'glow')
for x in range(-5, 6): S.box(x * 0.995, 0, -0.29, 0.07, TOP, 0.045, 0xb08a58)
for y in (0, 1.6, 3.2, TOP - 0.07): S.box(0, y, -0.28, 10, 0.07, 0.045, 0xb08a58)
for x in (-4, -1.4, 1.4, 4): S.brace(x, -0.3, 3.4, 1.4)
# --- the ground: needles and earth, rising to the back and sides
def rise(x, z):
    f = max(0, 1.0 - z) ** 2 * 0.42 + max(0, abs(x) - 3.4) ** 2 * 0.12 * (1 if z < 2.9 else max(0, (3.6 - z) / 0.7)); return 0.012 + f * (1 + 0.25 * math.sin(x * 3 + z * 2))
GX = [-5 + 10 * i / 60 for i in range(61)]; GZ = [-0.15 + 4.75 * j / 30 for j in range(31)]
def edge(x, z): return z + (0.16 * math.sin(x * 2.1) + 0.1 * math.sin(x * 5.3) if z > 4.3 else 0)
def soil(x, y, z):
    n = 0.5 + 0.28 * math.sin(x * 2.3 + z * 1.7) + 0.2 * math.sin(x * 7.1 - z * 5.3) + 0.12 * math.sin(x * 17 + z * 23); path = max(0, 1 - abs(z - 3.5 + 0.3 * math.sin(x)) / 0.9) * 0.8
    return mix(mix(lin(0x4a3423), lin(0x6b4a2e), n), lin(0x4c5f2c), max(0, 0.75 - path) * (0.5 + 0.5 * math.sin(x * 3.3 + 1.0 + z * 2.9))) if path < 0.5 else mix(lin(0x7a5a3a), lin(0x8f6d47), n)
S.put([(x, rise(x, z), edge(x, z)) for z in GZ for x in GX], [(j * 61 + i, (j + 1) * 61 + i, (j + 1) * 61 + i + 1, j * 61 + i + 1) for j in range(30) for i in range(60)], soil, 'matte', True)
S.put([(x, rise(x, GZ[-1]), edge(x, GZ[-1])) for x in GX] + [(x, 0, edge(x, GZ[-1]) + 0.02) for x in GX], [(i, 61 + i, 62 + i, i + 1) for i in range(60)], 0x4a3423)
for _ in range(260):   # (needles, small twigs, cones)
    x, z = R.uniform(-4.8, 4.8), R.uniform(0.5, 4.4); S.box(x, rise(x, z), z, R.uniform(0.05, 0.13), 0.004, 0.006, R.choice((0xa8703a, 0x8a5a30, 0x5f6b2d)), ry=R.uniform(0, 3))
# --- redwoods
def trunk(x, z, r, h, seed, n=44, moss=0.5, root=0.55):
    q = random.Random(seed); K = [(q.uniform(0.5, 1), f, q.uniform(0, 6)) for f in (5, 8, 13)]; vs = []; hs = [-0.05, 0.12, 0.35, 0.8, 1.4, 2.2, 3.2, h]
    def rad(a, y):
        flare = 1 + root * math.exp(-max(0, y) * 3.2) * (0.7 + 0.5 * math.sin(4 * a + K[0][2])); t = a + 0.05 * math.sin(y * 1.3 + K[1][2]); return r * flare * (1 - 0.035 * y) * (1 + 0.03 * math.sin(K[0][1] * t + K[0][2]) + 0.035 * math.sin(K[2][1] * t + K[2][2]) + (0.05 if int(t / (2 * PI) * n + 100) % 2 else -0.05))
    for y in hs: vs += [(x + rad(2 * PI * i / n, y) * math.cos(2 * PI * i / n), y + rise(x, z) * (1 if y < 1 else 0), z + rad(2 * PI * i / n, y) * math.sin(2 * PI * i / n)) for i in range(n)]
    col = [mix(lin((0x7d4a30, 0x5f3626)[i % 2]), lin(0x9a6242), 0.4 * q.random()) for i in range(n)]
    def bark(i, j):   # (each ridge its colour from foot to top, a little lighter and darker along it)
        def c(px, py, pz): base = [v * (1 + 0.12 * math.sin(py * 2.1 + i * 1.7)) for v in col[i]]; return mix(base, lin(0x5f7434), moss * max(0, math.exp(-py * 1.1)) * (0.6 + 0.4 * math.sin(i * 0.7 + seed)))
        return c
    m = len(hs); S.put(vs, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m - 1) for i in range(n)], [bark(i, j) for j in range(m - 1) for i in range(n)], 'matte')
    S.put(vs[-n:], [list(range(n))[::-1]], 0xb58a5c)
    for k in range(9): a, y = q.uniform(-0.2, 3.3), 2.7 + (h - 3.1) * k / 8; bough(x + r * 0.9 * math.cos(a), y, z + r * 0.9 * math.sin(a), a, q.uniform(0.7, 1.35), q.random())
GREEN = (0x2f5a34, 0x3b6b3a, 0x274b30, 0x4a7a3f)
def bough(x, y, z, a, L, s, droop=0.35):
    """a branch: its stalk, flat sprays of needles to both sides, hanging a little"""
    ca, sa = math.cos(a), math.sin(a); at = lambda t: (x + ca * L * t, y - droop * L * t * t, z + sa * L * t); S.rope([at(t / 4) for t in range(5)], 0.012, 0x4a3020, n=5)
    for i in range(1, 15):
        t = i / 14; p = at(t); w = 0.34 * L * (1.12 - t) + 0.04
        for sd in (-1, 1):
            e = (p[0] + (ca * 0.45 - sd * sa * 0.9) * w, p[1] - 0.1 * w - 0.03, p[2] + (sa * 0.45 + sd * ca * 0.9) * w); g = R.choice(GREEN); d = 0.036 * L
            f = [(p[0] - ca * d, p[1], p[2] - sa * d), (e[0] - ca * d * 0.6, e[1], e[2] - sa * d * 0.6), e, (p[0] + ca * d, p[1], p[2] + sa * d)]; S.both(f, [(0, 1, 2, 3)], g)
trunk(-3.15, 3.15, 0.62, 5.0, 1, 52, 0.6, 0.25); trunk(-1.75, 0.55, 0.42, 5.0, 2); trunk(-4.35, 0.75, 0.5, 5.0, 3); trunk(3.2, 0.62, 0.5, 5.0, 4); trunk(4.55, 2.0, 0.56, 5.0, 5, 48); trunk(-2.85, 0.35, 0.28, 5.0, 6, 32); trunk(4.35, 0.25, 0.3, 5.0, 7, 32)
def pine(x, z, h, seed):   # (a young one: whorls of boughs to the ground)
    y0 = rise(x, z); S.rod((x, y0 - 0.02, z), (x, y0 + h, z), 0.035 * h / 2, 0x5c3a24, 'matte', 7, 0.006); n = int(h * 5)
    for i in range(n):
        t = (i + 0.5) / n; k = 6; [bough(x, y0 + 0.18 + (h - 0.2) * t, z, 2 * PI * j / k + i * 0.9 + seed, (1 - t) * h * 0.34 + 0.08, 0, 0.45) for j in range(k)]
pine(1.95, 0.5, 1.7, 1); pine(-0.95, 0.35, 1.25, 2); pine(3.95, 1.15, 1.1, 3)
def fern(x, z, r, seed):   # (sword fern: a crown of bowed fronds)
    q = random.Random(seed); y0 = rise(x, z)
    for i in range(11):
        a = i * 2 * PI / 11 + q.uniform(-0.2, 0.2); L = r * q.uniform(0.8, 1.1); up = q.uniform(0.75, 1.1); ca, sa = math.cos(a), math.sin(a); g = q.choice((0x4f8a3a, 0x3f7434, 0x5f9a45))
        at = lambda t: (x + ca * L * t, y0 + L * up * (t * 1.5 - 1.35 * t * t), z + sa * L * t); wd = lambda t: L * 0.13 * math.sin(PI * min(1, t * 0.9 + 0.12)) + 0.004
        m = 7; vs = []
        for j in range(m + 1): t = j / m; p, w = at(t), wd(t); vs += [(p[0] - sa * w, p[1] - w * 0.35, p[2] + ca * w), p, (p[0] + sa * w, p[1] - w * 0.35, p[2] - ca * w)]
        fs = [f for j in range(m) for f in ((3 * j, 3 * j + 3, 3 * j + 4, 3 * j + 1), (3 * j + 1, 3 * j + 4, 3 * j + 5, 3 * j + 2))]; S.both(vs, fs, g, 'matte', True)
for i, (x, z, r) in enumerate(((-4.4, 3.75, 0.5), (-2.55, 1.75, 0.45), (-1.05, 1.0, 0.42), (-3.3, 1.55, 0.5), (1.2, 0.5, 0.4), (2.85, 1.25, 0.4), (3.65, 1.75, 0.5), (3.55, 2.95, 0.42), (4.3, 3.6, 0.5), (-4.75, 2.3, 0.5), (0.35, 0.55, 0.38), (3.0, 1.95, 0.32))): fern(x, z, r, i)
MOSS = lambda c: (lambda x, y, z: mix(lin(c), lin(0x63823a), max(0, min(0.75, y * 0.7 - 0.05)) + 0.2 * math.sin(x * 9 + z * 7)))
for i, (x, z, w, h, d) in enumerate(((-2.35, 0.95, 0.7, 0.45, 0.5), (2.55, 0.55, 0.8, 0.55, 0.6), (3.95, 2.85, 0.6, 0.38, 0.5), (-0.35, 0.6, 0.45, 0.3, 0.4), (-4.65, 3.25, 0.5, 0.35, 0.5), (3.3, 2.3, 0.35, 0.2, 0.3), (4.75, 3.95, 0.4, 0.26, 0.4))): S.rock(x, rise(x, z) - 0.03, z, w, h, d, MOSS(0x77756c), i, smooth=False)
# a fallen log on the left at the back, its ring face to us
S.push(3.75, 0.2, 3.62, ry=0.5, rz=0); S.push(0, 0, 0, rz=PI / 2); S.turn([(0.2, -0.75), (0.215, -0.3), (0.2, 0.3), (0.19, 0.75)], MOSS(0x6b4028), 'matte', n=18); S.pop(); S.pop()
# --- the stump in front of mark 0 with his field journal, open, a pencil in it
SX, SZ, SH = -2.19, 4.24, 0.76
def stump(x, z, r, h, seed):
    q = random.Random(seed); n = 28; rr = lambda i, y: r * (1 + 0.5 * math.exp(-y * 7) * (0.8 + 0.4 * math.sin(i * 1.1))) * (1 + (0.035 if i % 2 else -0.035)); hs = (0, 0.1, 0.3, h)
    S.put([(x + rr(i, y) * math.cos(2 * PI * i / n), y, z + rr(i, y) * math.sin(2 * PI * i / n)) for y in hs for i in range(n)], [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(3) for i in range(n)], [mix(lin((0x7d4a30, 0x5c3322)[i % 2]), lin(0x5f7434), 0.3 * q.random()) for j in range(3) for i in range(n)])
    for k, c in enumerate((0xc99a66, 0xb9875a, 0xcfa471, 0xb9875a, 0xc99a66)): a, b = r * 0.98 * (1 - k * 0.2), r * 0.98 * (0.8 - k * 0.2); S.turn([(a, h + 0.0004), (max(b, 0.001), h + 0.0004)], c, 'matte', x, 0, z, n, close=False)
stump(SX, SZ, 0.29, SH, 3)
S.push(SX, SH, SZ - 0.04, ry=PI)
S.box(0, 0.001, 0, 0.31, 0.008, 0.215, 0x6b3f22, 'satin', b=0.003)
for s in (-1, 1): S.box(s * 0.075, 0.009, 0, 0.143, 0.011, 0.2, 0xf1e6cb, rz=-s * 0.02)
for i in range(5): S.box(-0.075, 0.0215, -0.07 + i * 0.03, 0.1, 0.0008, 0.0025, 0x6a6a72)   # (his notes on the left page)
for x0, y0, x1, y1 in ((0.02, 0.0, 0.05, -0.05), (0.05, -0.05, 0.07, -0.02), (0.07, -0.02, 0.1, -0.06), (0.1, -0.06, 0.13, 0.0), (0.02, 0.0, 0.13, 0.0)): S.rod((x0, 0.0212, y0 - 0.02), (x1, 0.0212, y1 - 0.02), 0.0011, 0x4a4a52, 'matte', 4)
S.box(0.0, 0.02, 0.11, 0.008, 0.002, 0.05, 0xa3231f); S.pop()
# (the compass he set down by it)
S.turn([(0.028, 0), (0.032, 0.004), (0.032, 0.013), (0.028, 0.015)], 0xc79a3f, 'metal', SX - 0.2, SH, SZ + 0.07, 18); S.turn([(0.027, 0.0152), (0.001, 0.0153)], 0xf3eedd, 'satin', SX - 0.2, SH, SZ + 0.07, 18, close=False); S.box(SX - 0.2, SH + 0.0155, SZ + 0.07, 0.005, 0.002, 0.04, 0xb0281f, ry=0.5)
# --- the spring at mark 1's side: a ledge of boulders, water out of a split in it into a bowl of stone, over its lip and away between pebbles
BX, BZ, BH = 1.02, 2.12, 0.56
S.rock(BX + 0.02, -0.04, BZ, 0.78, BH + 0.02, 0.74, MOSS(0x7b7a70), 21, rough=0.1); S.rock(BX + 0.5, -0.04, BZ + 0.2, 0.62, 0.78, 0.6, MOSS(0x86847a), 22, rough=0.3); S.rock(BX + 0.47, 0.56, BZ + 0.2, 0.44, 0.46, 0.4, MOSS(0x7d7b71), 41, rough=0.34); S.rock(BX + 0.2, -0.04, BZ + 0.5, 0.4, 0.42, 0.34, MOSS(0x74736a), 23); S.rock(BX - 0.1, -0.03, BZ + 0.52, 0.35, 0.22, 0.3, MOSS(0x7b7a70), 24)
n = 22; bowl = [(0.29, 0.0), (0.27, 0.11), (0.255, 0.135), (0.215, 0.135), (0.19, 0.1), (0.12, 0.075), (0.001, 0.07)]; bw = lambda i: 1 + 0.07 * math.sin(3 * i) + 0.04 * math.sin(7 * i)
S.put([(BX - 0.03 + r * bw(2 * PI * i / n) * math.cos(2 * PI * i / n), BH - 0.02 + y, BZ + r * bw(2 * PI * i / n) * math.sin(2 * PI * i / n)) for r, y in bowl for i in range(n)], [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(6) for i in range(n)], lambda x, y, z: mix(lin(0x8b897f), lin(0x63823a), 0.25 + 0.25 * math.sin(x * 23 + z * 17)), 'matte', True)
W = lambda x, y, z: mix(lin(0x6fb3ba), lin(0xd6efe9), 0.35 + 0.2 * math.sin(x * 5 + z * 4 + y * 9))
S.put([(BX - 0.03, BH + 0.095, BZ)] + [(BX - 0.03 + 0.212 * bw(2 * PI * i / n) * math.cos(2 * PI * i / n), BH + 0.095, BZ + 0.212 * bw(2 * PI * i / n) * math.sin(2 * PI * i / n)) for i in range(n)], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], W, 'glass', True)
fall = [(BX + 0.34, 0.95, BZ + 0.16), (BX + 0.22, 0.92, BZ + 0.1), (BX + 0.14, 0.82, BZ + 0.06), (BX + 0.1, 0.65, BZ + 0.04)]; S.rope(fall, 0.017, W, 'glass', 8); S.rope([(p[0] + 0.02, p[1] - 0.01, p[2] + 0.02) for p in fall], 0.009, 0xf0faf6, 'glass', 6)
S.rope([(BX - 0.06, BH + 0.1, BZ + 0.2), (BX - 0.08, BH + 0.06, BZ + 0.33), (BX - 0.1, 0.3, BZ + 0.44), (BX - 0.12, 0.03, BZ + 0.5)], 0.02, W, 'glass', 8)
B9 = [(0.72 + 1.5 * t, 2.74 + 0.12 * math.sin(t * 5.5) - 0.25 * t * t, 0.03 + 0.12 * math.sin(PI * min(1, t * 0.95 + 0.05))) for t in [i / 16 for i in range(17)]]   # (the brook, sinking away among the pebbles)
S.put([(x, 0.02, z + q * w) for x, z, w in B9 for q in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(16)], W, 'glass')
for _ in range(46): i = R.randrange(1, 16); s = R.choice((-1, 1)); x, z = B9[i][0] + R.uniform(-0.05, 0.05), B9[i][1] + s * (B9[i][2] + R.uniform(-0.02, 0.05)); S.rock(x, 0.004, z, *[R.uniform(0.03, 0.045) for _ in range(3)], R.choice((0x8b897f, 0x6d6a60, 0xa39e8f)), R.randrange(99), sub=1)
def tin(x, y, z, ry=0): S.push(x, y, z, ry); S.turn([(0.036, 0), (0.04, 0.004), (0.041, 0.078), (0.043, 0.08), (0.039, 0.08), (0.037, 0.012), (0.001, 0.011)], 0xdfe6e2, 'satin', n=18, close=False); S.turn([(0.0425, 0.077), (0.0445, 0.081), (0.0405, 0.083)], 0x27406b, 'satin', n=18, close=False); S.rope([(0.04, 0.066, 0), (0.066, 0.06, 0), (0.066, 0.025, 0), (0.04, 0.018, 0)], 0.005, 0xdfe6e2, 'satin', 6); S.pop()
S.rock(0.74, 0.32, 2.42, 0.3, 0.24, 0.24, MOSS(0x7b7a70), 25, rough=0.05); FL = 0.6; S.turn([(0.09, FL - 0.09), (0.085, FL)], 0x86847a, 'matte', 0.72, 0, 2.4, 12); tin(0.72, FL, 2.4, 2.4)   # (his mug on a flat stone)
# --- the signpost, carved, and the tracks by it
S.rod((-0.42, -0.02, 1.52), (-0.42, 1.75, 1.52), 0.05, 0x7a5636, 'matte', 9, 0.045); S.push(-0.42, 1.42, 1.57, ry=0.15)
for y, t, d in ((0.0, 'RIDGE TRAIL', 1), (-0.24, 'RIVER  2 MI', 1), (0.21, 'LOOKOUT', -1)):
    w = 0.3; tip = 0.09; v = [(-w, -0.08), (w, -0.08), (w + tip, 0.0), (w, 0.08), (-w, 0.08)]; v = v if d > 0 else [(-a, b) for a, b in v][::-1]; m = 5
    S.put([(a, y + b, 0.012) for a, b in v] + [(a, y + b, -0.012) for a, b in v], [list(range(m)), list(range(2 * m - 1, m - 1, -1))] + [(i, i + m, (i + 1) % m + m, (i + 1) % m) for i in range(m)], 0xa87a4c); S.text(t, 0, y - 0.035, 0.012, 0.07, 0xf3e6c4, 'matte', 0.004, fat=0.002)
S.pop(); S.rock(-0.55, 0.0, 1.45, 0.26, 0.16, 0.24, MOSS(0x7b7a70), 31); S.rock(-0.28, 0.0, 1.42, 0.2, 0.13, 0.18, MOSS(0x7b7a70), 32)
for i in range(6):   # (an eagle's foot: three toes before, one behind, 130 long, claws)
    x, z = 0.02 + i * 0.14, 2.36 + i * 0.13 + 0.09 * (i % 2); y = 0.0135; a0 = 0.8
    for a, L in ((a0, 0.075), (a0 + 0.55, 0.062), (a0 - 0.55, 0.062), (a0 + PI, 0.045)): dx, dz = math.sin(a), math.cos(a); S.both([(x - dz * 0.009, y, z + dx * 0.009), (x + dx * L, y, z + dz * L), (x + dz * 0.009, y, z - dx * 0.009)], [(0, 1, 2)], 0x2c1c10)
# a pack and a rolled blanket against the stump of the log on the right: the surveyors' camp
S.push(3.35, 0.02, 3.3, ry=-0.5); S.box(0, 0, 0, 0.36, 0.46, 0.2, 0x6d6b3c, b=0.05); S.box(0, 0.3, 0.09, 0.3, 0.16, 0.05, 0x5c5a32, b=0.02); S.box(0, 0.06, 0.11, 0.24, 0.18, 0.06, 0x5c5a32, b=0.02); [S.box(q * 0.09, 0.08, 0.13, 0.025, 0.36, 0.03, 0x7a4b2a, 'satin', b=0.005) for q in (-1, 1)]; S.push(-0.24, 0.52, 0, rz=-PI / 2); S.turn([(0.07, 0), (0.075, 0.02), (0.075, 0.46), (0.07, 0.48)], 0xa3452f, 'matte', n=16); S.pop(); S.pop()
# --- his: the pencil (its tip at -x), the dipper: a gourd-shaped tin bowl on a handle, 330 long
S.part('Pencil'); S.push(rz=0.0); S.rod((-0.05, 0, 0), (0.1, 0, 0), 0.0042, 0xd9a52b, 'satin', 6); S.rod((-0.05, 0, 0), (-0.068, 0, 0), 0.0042, 0xe0bd8e, 'matte', 6, 0.0009); S.rod((-0.066, 0, 0), (-0.071, 0, 0), 0.0012, 0x2a2a2e, 'matte', 6, 0.0004); S.rod((0.1, 0, 0), (0.112, 0, 0), 0.0045, 0xc9857d, 'matte', 6); S.pop()
S.part('Dipper'); S.rod((-0.09, 0.01, 0), (0.12, -0.012, 0), 0.008, 0x9a6a40, 'matte', 8); S.push(0.175, -0.05, 0); S.turn([(0.03, 0), (0.05, 0.012), (0.056, 0.05), (0.052, 0.05), (0.045, 0.014), (0.001, 0.006)], 0xb9bfc5, 'metal', n=18, close=False); S.turn([(0.05, 0.036), (0.001, 0.0362)], 0x9fd2d4, 'glass', n=16, close=False); S.pop()
S.export('set-forest')
