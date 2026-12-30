"""The lakeside workshop of "Okanagan Horizon" (js/lastudio.js LA_SETS.indie_star). blender -b -P tools/blender/studio/set_indie_star.py
Evening on a valley lake, painted on the cloth; before it the shore, a dock of boards, an open timber workshop with its bench, and a rowing boat of 2.5 m on
two trestles whose rim he paints at mark 1. Postcards of his friends hang in the workshop."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
from set_plants import pine, tuft
S = Set(); PI = math.pi; R = random.Random(21)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
PINE, OAK, STEEL, BLUE, WHITE, RED, DARK, BRASS = 0xb58550, 0x8a5a30, 0xa8b0b8, 0x2f6f96, 0xece6d8, 0xa3342a, 0x26282d, 0xc79a3f
TOP, SX, SY, BZ = 4.4, 1.15, 1.95, -0.5
# --- the painted evening: sun low over the ridge, its light in the air and on the water
def sky(x, y, z):
    t = (y - 1.5) / 2.9; c = mix(lin(0xffc873), lin(0xf29a6a), t * 3) if t < 0.33 else mix(lin(0xf29a6a), lin(0x6f7fb4), (t - 0.33) * 1.5); d = math.hypot((x - SX) * 0.8, y - SY); return mix(c, lin(0xfff0b8), 0.9 * math.exp(-(d / 0.5) ** 2) + 0.35 * math.exp(-(d / 1.5) ** 2))
S.sheet(-5, 5, 1.2, TOP, BZ, sky, 50, 28)
S.put([(SX, SY, BZ + 0.004)] + [(SX + 0.15 * math.cos(2 * PI * i / 30), SY + 0.15 * math.sin(2 * PI * i / 30), BZ + 0.004) for i in range(30)], [(0, 1 + i, 1 + (i + 1) % 30) for i in range(30)], 0xfffbe2, 'glow')
for x, y, w in ((-2.6, 3.3, 1.4), (-0.6, 2.95, 1.0), (3.2, 3.15, 1.3), (1.9, 3.6, 0.9), (-3.9, 2.7, 0.8)): S.put([(x + w * u, y + 0.055 * v, BZ + 0.003) for u, v in ((-0.5, 0), (-0.25, 0.9), (0.05, 0.5), (0.3, 1.2), (0.5, 0.1), (0.2, -0.5), (-0.2, -0.4))], [tuple(range(6, -1, -1))], mix(lin(0xffc9a0), lin(0xc98a9a), (y - 2.6)), 'glow')
def hill(y, top, foot, z, base=1.2): S.ridge(-5, 5, base, y, z, lambda px, py, pz: mix(mix(lin(foot), lin(top), (py - base) / 1.0), lin(0xffd28a), 0.4 * math.exp(-((px - SX) / 1.1) ** 2)), 110)
hill(lambda x: 1.95 + 0.2 * math.sin(x * 0.8 + 2) + 0.08 * math.sin(x * 2.3) + 0.03 * math.sin(x * 6), 0x9a86a8, 0xd9a58e, BZ + 0.008)
hill(lambda x: 1.62 + 0.34 * (abs(x - 1.1) / 3) ** 1.4 + 0.07 * math.sin(x * 2.9 + 1), 0x8a6a78, 0xc98f6a, BZ + 0.012)
near = lambda x: 1.36 + 0.75 * max(0, abs(x - 1.0) - 0.9) ** 0.9 * 0.55 + 0.05 * math.sin(x * 4.1); hill(near, 0x8f7038, 0xb98d4a, BZ + 0.016)
for q9 in range(170):   # (pines on the dry slopes, vines in rows below)
    x = R.uniform(-4.9, 4.9); t = near(x)
    if t < 1.46: continue
    y = R.uniform(1.27, t); h = 0.09 + 0.07 * R.random(); S.put([(x - h * 0.24, y, BZ + 0.018 + q9 * 4e-5), (x + h * 0.24, y, BZ + 0.018 + q9 * 4e-5), (x, y + h, BZ + 0.018 + q9 * 4e-5)], [(0, 1, 2)], R.choice((0x3f5530, 0x4d6035, 0x35482c)), 'glow')
for k in range(9): x = -4.7 + k * 0.17; S.quad((x, 1.24, BZ + 0.021), (x + 0.07, 1.24, BZ + 0.021), (x + 0.3, 1.46, BZ + 0.021), (x + 0.26, 1.46, BZ + 0.021), 0x6d7f3c, 'glow')
def lake(x, y, z): t = (1.24 - y) / 1.24; g = math.exp(-((x - SX) / (0.16 + 0.5 * t)) ** 2); return mix(mix(lin(0xd9a070), lin(0x2f5f80), t * 1.7), lin(0xffe6a0), 0.65 * g)
S.sheet(-5, 5, 0.0, 1.24, BZ + 0.024, lake, 60, 14)
for _ in range(210): x, y = R.uniform(-4.9, 4.9), 1.22 * (1 - R.random() ** 1.5); t = 1 - y / 1.24; near9 = abs(x - SX) < 0.2 + 0.55 * t; S.box(x, y, BZ + 0.026, R.uniform(0.05, 0.12) * (1 + 2.5 * t), 0.004 + 0.008 * t, 0.002, R.choice((0xfff3c4, 0xffdf94)) if near9 else R.choice((0x6f93a8, 0x9a9a94, 0x4a7890)), 'glow')
S.put([(1.9 + a, 1.15 + b, BZ + 0.03) for a, b in ((-0.16, 0), (0.16, 0), (0.2, 0.045), (-0.2, 0.045))], [(0, 1, 2, 3)], 0x4a3528, 'glow'); S.put([(1.9, 1.2, BZ + 0.03), (2.05, 1.23, BZ + 0.03), (1.9, 1.5, BZ + 0.03)], [(0, 1, 2)], 0xfff0d0, 'glow')   # (a sail)
for x in (-4.9, -2.4, 0, 2.4, 4.9): S.box(x, 0, BZ - 0.04, 0.07, TOP, 0.045, PINE)
for y in (0, 2.1, TOP - 0.07): S.box(0, y, BZ - 0.03, 10, 0.07, 0.045, PINE)
for x in (-3.7, -1.2, 1.2, 3.7): S.brace(x, BZ - 0.06, 3.0, 1.2)
# --- water before the cloth, the shore's stones, sand and dry grass
S.put([(x, 0.012, z) for z in (BZ + 0.03, 0.15, 0.6, 1.02) for x in [-5 + 0.5 * i for i in range(21)]], [(j * 21 + i, (j + 1) * 21 + i, (j + 1) * 21 + i + 1, j * 21 + i + 1) for j in range(3) for i in range(20)], lambda x, y, z: mix(mix(lin(0x2f5f80), lin(0x6f8f98), (z + 0.5) / 1.5), lin(0xffe0a0), 0.45 * math.exp(-((x - SX) / 0.6) ** 2)), 'glass', True)
def shore(x): return 0.78 + 0.12 * math.sin(x * 1.9) + 0.06 * math.sin(x * 5.1)
NX, NZ = 60, 20; G = [(-5 + 10 * i / NX, shore(-5 + 10 * i / NX) + (4.55 + 0.1 * math.sin(i * 0.9) - shore(-5 + 10 * i / NX)) * j / NZ) for j in range(NZ + 1) for i in range(NX + 1)]
def sand(x, y, z): t = (z - shore(x)); n = 0.5 + 0.3 * math.sin(x * 3.1 + z * 2.2) + 0.2 * math.sin(x * 9 - z * 7); return mix(mix(lin(0x7a6a52), lin(0xb39a6e), t * 3), mix(lin(0x9a8a4a), lin(0xb79d5c), n), min(0.85, t - 0.4))
S.put([(x, 0.006 + 0.02 * min(1, (z - shore(x)) * 4), z) for x, z in G], [(j * (NX + 1) + i, (j + 1) * (NX + 1) + i, (j + 1) * (NX + 1) + i + 1, j * (NX + 1) + i + 1) for j in range(NZ) for i in range(NX)], sand, 'matte', True)
S.put([(x, 0.026, z) for x, z in G[-(NX + 1):]] + [(x, 0, z + 0.02) for x, z in G[-(NX + 1):]], [(i, NX + 1 + i, NX + 2 + i, i + 1) for i in range(NX)], 0x9a8a4a)
for i in range(70): x = R.uniform(-2.5, 4.9); r = R.uniform(0.03, 0.09); 1.75 < x < 3.25 or S.rock(x, 0.0, shore(x) + R.uniform(-0.12, 0.16), r * 1.4, r * 0.7, r, R.choice((0x8b897f, 0x6d6a60, 0xa39e8f, 0x9a8574)), i, sub=1)
for i in range(60):
    x, z = R.uniform(-4.9, 4.9), R.uniform(1.1, 4.4)
    if (x < -2.5 and z < 2.3) or (1.6 < x < 3.4) or (-1.6 < x < 2.3 and z < 4.0) or math.hypot(x + 2.19, z - 3.75) < 0.7 or (x > -2.8 and x < 2.8 and 3.0 < z < 4.5) or (-2.4 < x < -0.6 and z > 1.6): continue
    tuft(S, R, x, 0.024, z, 0.24, (0xc2a95e, 0xa8924c, 0x8f8a45))
pine(S, R, 4.35, 0.02, 1.35, 3.3, 1, 0x7a4a2c, (0x4f6b38, 0x5a7840, 0x45602f), 0.25); pine(S, R, -1.95, 0.02, 0.98, 1.3, 2, 0x7a4a2c, (0x4f6b38, 0x5a7840, 0x45602f)); pine(S, R, 3.75, 0.02, 0.75, 1.5, 3, 0x7a4a2c, (0x4f6b38, 0x5a7840, 0x45602f))
# --- the dock: boards across two beams, from the shore out over the water; posts with rope at its far end, a lantern on one
for i in range(30): z = -0.22 + i * 0.15; S.box(2.5, 0.022, z, 1.3 + 0.03 * math.sin(i * 7), 0.022, 0.14, mix(lin(0xa88a62), lin(R.choice((0x8f7350, 0xb99b72, 0x9c7f58))), 0.7), b=0.003)
for x in (1.9, 3.1):
    for z in (-0.2, 0.62): S.rod((x, 0, z), (x, 0.85, z), 0.06, 0x6f553a, 'matte', 10, 0.055); S.turn([(0.062, 0.6), (0.066, 0.63), (0.062, 0.66)], 0xcbb68a, 'matte', x, 0, z, 12, close=False)
    S.rope([(x, 0.63, -0.2 + 0.82 * k / 8) if k in (0, 8) else (x, 0.63 - 0.14 * math.sin(PI * k / 8), -0.2 + 0.82 * k / 8) for k in range(9)], 0.013, 0xcbb68a, n=6)
def lantern(x, y, z): S.turn([(0.06, 0), (0.065, 0.01), (0.062, 0.05), (0.04, 0.06)], 0x3f5a48, 'satin', x, y, z, 16); S.turn([(0.036, 0.06), (0.05, 0.09), (0.048, 0.14), (0.034, 0.17)], 0xffd98a, 'glow', x, y, z, 14); S.turn([(0.04, 0.17), (0.045, 0.185), (0.025, 0.215), (0.01, 0.22)], 0x3f5a48, 'satin', x, y, z, 16); S.rope([(x - 0.045, y + 0.18, z), (x - 0.04, y + 0.26, z), (x, y + 0.285, z), (x + 0.04, y + 0.26, z), (x + 0.045, y + 0.18, z)], 0.003, DARK, 'metal', 5)
lantern(1.9, 0.85, 0.62); S.rod((3.28, 0.03, 0.45), (3.62, 1.7, -0.1), 0.011, 0xb98a52, 'matte', 7, 0.004)
# --- the open workshop: posts, a boarded back and side, shingled roof over the front, bench, tools, jars of bolts, postcards
WX0, WX1, WZ0, WZ1 = -4.9, -2.62, 0.02, 2.15
for x in (WX0 + 0.06, WX1 - 0.05):
    for z, h in ((WZ0 + 0.07, 2.95), (WZ1 - 0.06, 2.45)): S.box(x, 0, z, 0.12, h, 0.12, 0x7a5636, b=0.008)
for i in range(16): S.box(WX0 + 0.07 + i * 0.1425, 0.02, WZ0 + 0.01, 0.138, 2.9, 0.022, mix(lin(0x9a7348), lin(R.choice((0x83603a, 0xaa8455))), 0.7), b=0.003)
for i in range(14): S.box(WX0 + 0.012, 0.02, WZ0 + 0.1 + i * 0.147, 0.022, 2.88 - 0.031 * i - 0.05, 0.142, mix(lin(0x9a7348), lin(R.choice((0x83603a, 0xaa8455))), 0.7), b=0.003)
P = math.atan2(0.5, 2.13)
for z, y in ((WZ0 + 0.07, 2.95), (WZ1 - 0.06, 2.45)): S.box((WX0 + WX1) / 2, y, z, WX1 - WX0 + 0.3, 0.12, 0.1, 0x7a5636, b=0.006)
S.push((WX0 + WX1) / 2, 2.85, (WZ0 + WZ1) / 2, rx=P)
[S.box(-1.15 + k * 0.575, -0.05, 0, 0.06, 0.1, 2.5, 0x7a5636) for k in range(5)]
for j in range(12):
    for i in range(14): S.box(-1.31 + i * 0.2 + (0.05 if j % 2 else -0.02), 0.06, -1.24 + j * 0.215, 0.192, 0.016, 0.24, mix(lin(0x6b5a48), lin(R.choice((0x5a4a3a, 0x7d6b56))), 0.7), rx=0.05, b=0.002)
S.pop()
S.push((WX0 + WX1) / 2, 2.3, WZ1 + 0.02); S.box(0, 0, 0, 1.9, 0.26, 0.03, 0x2f5a6a, 'satin', b=0.006); S.text('LAKESIDE WORKSHOP', 0, 0.085, 0.016, 0.11, WHITE, 'satin', 0.005); S.pop()
S.box(-3.85, 0.84, 0.42, 1.95, 0.06, 0.68, OAK, 'satin', b=0.008); [S.box(-3.85 + a * 0.88, 0, 0.42 + b * 0.26, 0.09, 0.84, 0.09, OAK, b=0.005) for a in (-1, 1) for b in (-1, 1)]; S.box(-3.85, 0.2, 0.42, 1.75, 0.03, 0.55, OAK); S.box(-3.85, 0.74, 0.7, 1.75, 0.1, 0.03, OAK)
S.box(-3.1, 0.9, 0.62, 0.14, 0.13, 0.2, 0x3f5f78, 'satin', b=0.015); S.box(-3.1, 0.92, 0.8, 0.15, 0.13, 0.05, 0x3f5f78, 'satin', b=0.012); S.rod((-3.1, 0.93, 0.8), (-3.1, 0.93, 0.93), 0.012, STEEL); S.rod((-3.19, 0.93, 0.92), (-3.01, 0.93, 0.92), 0.007, STEEL)
for i, c in enumerate((0x9aa1a8, 0xb98a3a, 0x7d848c, 0xa07038, 0x8d949c)):   # (every bolt has its jar)
    x = -4.6 + i * 0.13; S.turn([(0.045, 0), (0.05, 0.01), (0.05, 0.11), (0.04, 0.125)], 0xc4d2d2, 'glass', x, 0.9, 0.2, 14); S.turn([(0.043, 0.125), (0.043, 0.145)], (RED, BRASS)[i % 2], 'satin', x, 0.9, 0.2, 14); S.turn([(0.0512, 0.012), (0.0512, 0.07)], c, 'metal', x, 0.9, 0.2, 14, close=False)
S.box(-3.95, 0.9, 0.5, 0.42, 0.16, 0.2, RED, 'satin', b=0.012); S.rod((-4.05, 1.09, 0.5), (-3.85, 1.09, 0.5), 0.01, STEEL); S.box(-4.45, 0.9, 0.55, 0.3, 0.03, 0.05, PINE, b=0.004); S.rod((-3.55, 0.905, 0.55), (-3.35, 0.905, 0.6), 0.008, STEEL)
for i in range(6): x = -4.6 + i * 0.17; S.box(x, 1.72, 0.05, 0.02, 0.1, 0.03, DARK, 'satin'); S.box(x, 1.4 + 0.03 * (i % 3), 0.055, 0.026, 0.3, 0.02, (OAK, RED, OAK, BLUE, OAK, RED)[i], 'satin', b=0.006); S.box(x, 1.68, 0.055, 0.1 if i in (0, 4) else 0.03, 0.05 if i in (0, 4) else 0.16, 0.022, STEEL, 'metal', b=0.004)
S.put([(-4.72, 1.98, 0.05), (-3.78, 1.94, 0.05), (-3.78, 2.06, 0.05), (-4.72, 2.16, 0.05)], [(0, 1, 2, 3)], STEEL, 'metal'); S.box(-4.75, 1.97, 0.05, 0.14, 0.2, 0.03, OAK, 'satin', b=0.02)   # (a hand saw)
S.box(-3.1, 1.38, 0.045, 0.78, 0.74, 0.02, 0xb98a5a, b=0.004); [S.box(-3.1 + a * 0.39, 1.36, 0.05, 0.03, 0.78, 0.03, OAK) for a in (-1, 1)]; [S.box(-3.1, y, 0.05, 0.8, 0.03, 0.03, OAK) for y in (1.36, 2.11)]
for i in range(9):   # (the postcards: each a small view)
    x, y, a = -3.35 + (i % 3) * 0.245, 1.45 + (i // 3) * 0.215, R.uniform(-0.12, 0.12); S.push(x, y + 0.07, 0.057, rz=a); S.box(0, -0.065, 0, 0.19, 0.13, 0.002, 0xf6f0e0); c, d = ((0x7fb4d8, 0x5f8a4a), (0xf0a35e, 0x5a3f6a), (0x9ac4d8, 0xd9c48a), (0x35508a, 0xe8e4f0), (0xe9b8a0, 0x7a5a44), (0x6fa0c0, 0x2f5a3a), (0xf4d48a, 0xa3603a), (0xa8d0dc, 0x3f7f90), (0xd98a9a, 0x4a3a5a))[i]; S.box(0, -0.052, 0.002, 0.168, 0.104, 0.001, c); S.put([(-0.084, -0.052, 0.0036), (0.084, -0.052, 0.0036), (0.084, -0.01, 0.0036), (0.03, 0.018, 0.0036), (-0.02, -0.014, 0.0036), (-0.084, 0.008, 0.0036)], [tuple(range(6))], d); S.turn([(0.006, 0), (0.006, 0.006)], RED, 'satin', 0, 0.054, 0.004, 8); S.pop()
S.rod((-3.7, 2.62, 1.3), (-3.7, 2.42, 1.3), 0.004, DARK, 'matte', 5); lantern(-3.7, 2.14, 1.3)
for x, z, r in ((-2.95, 1.35, 0.2), (-3.0, 1.75, -0.1)): S.push(x, 0.026, z, ry=r); [S.box(0, 0.0 + k * 0.095, q * 0.16, 0.42, 0.08, 0.014, PINE) for k in range(3) for q in (-1, 1)]; [S.box(q * 0.2, 0, 0, 0.014, 0.28, 0.33, PINE) for q in (-1, 1)]; S.box(0, 0.02, 0, 0.39, 0.14, 0.3, 0x7a5636); [S.turn([(0.006, -0.036), (0.026, -0.03), (0.039, -0.006), (0.037, 0.014), (0.022, 0.032), (0.004, 0.03)], R.choice((0xb0342a, 0xc25a2c, 0xc9a13a)), 'satin', -0.15 + 0.075 * (k % 5), 0.215 + 0.02 * (k % 2), -0.11 + 0.075 * (k // 5), 10) for k in range(20)]; S.pop()   # (apples of the valley)
# --- the rowing boat on two trestles: clinker planks, white rim, thwarts, oars in it, her name on the bow
BX, BZ1, L, B = 0.42, 2.73, 2.5, 0.92
def half(u): return max(0.0, math.sin(PI * min(1, 0.09 + 0.91 * u) ** 0.8)) ** 0.62   # (u 0 the stern .. 1 the bow: how wide)
def sheer(u): return 0.84 + 0.14 * (2 * abs(u - 0.45)) ** 2.2 * 0.9
def keel(u): return 0.47 + 0.3 * max(0, u - 0.72) ** 1.6 * 4 + 0.02 * (1 - u)
N, K = 26, 6
def pt(u, k, out=1.0):   # (k 0 the keel .. K the rim)
    t = k / K; w = B / 2 * half(u) * (math.sin(t * PI / 2) ** 0.62) * out; return BX - L / 2 + L * u + 0.1 * max(0, u - 0.8) * 5 * t, keel(u) + (sheer(u) - keel(u)) * t ** 1.35, w
for sd in (-1, 1):
    for k in range(K):
        vs = []
        for i in range(N + 1): u = i / N; a, b = pt(u, k), pt(u, k + 1); vs += [(a[0], a[1], BZ1 + sd * (a[2] + 0.004)), (b[0], b[1], BZ1 + sd * (b[2] + 0.014))]
        f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(N)]; f = f if sd > 0 else [q[::-1] for q in f]; c = BLUE if k < K - 1 else WHITE; S.put(vs, f, c, 'satin'); S.put([(x, y, z - sd * 0.02) for x, y, z in vs], [q[::-1] for q in f], 0xa9773f, 'satin')
    r = [pt(i / N, K) for i in range(N + 1)]; S.rope([(x, y, BZ1 + sd * (z + 0.006)) for x, y, z in r], 0.02, 0xb9803f if sd > 0 else 0xb9803f, 'satin', 8)
u0 = [pt(0, k) for k in range(K + 1)]; S.both([(x, y, BZ1 + z) for x, y, z in u0] + [(x, y, BZ1 - z) for x, y, z in u0[::-1]], [tuple(range(2 * K + 2))], 0x9a6a38, 'satin')
S.rope([(BX - L / 2 + L * i / 12, keel(i / 12) - 0.012, BZ1) for i in range(13)] + [(BX + L / 2 + 0.1, sheer(1) + 0.03, BZ1)], 0.018, 0x9a6a38, 'satin', 6)
for u in (0.25, 0.52, 0.76): a = pt(u, 4); S.box(a[0], a[1] - 0.01, BZ1, 0.2, 0.025, 2 * a[2] - 0.02, 0xb9803f, 'satin', b=0.004)
for q in (-1, 1): S.rod((BX - 0.95, 0.76, BZ1 + q * 0.1), (BX + 0.85, 0.79, BZ1 + q * 0.12), 0.018, PINE, 'satin', 8); S.box(BX - 1.02, 0.745, BZ1 + q * 0.1, 0.34, 0.02, 0.12, PINE, 'satin', b=0.008)
S.push(BX + 0.62, 0.725, BZ1 + pt(0.74, 4.6)[2] + 0.028, ry=0.33, rx=-0.2); S.text('HORIZON', -0.02, 0, 0, 0.085, WHITE, 'satin', 0.004); S.pop()
for x in (BX - 0.7, BX + 0.55):
    u = (x - BX + L / 2) / L; y = keel(u) - 0.03; S.box(x, y - 0.09, BZ1, 0.09, 0.09, 0.86, PINE, b=0.005); S.box(x, y, BZ1 + 0.24, 0.07, 0.07, 0.05, 0x5a7a5a); S.box(x, y, BZ1 - 0.24, 0.07, 0.07, 0.05, 0x5a7a5a)
    for a in (-1, 1):
        for b in (-1, 1): S.rod((x + a * 0.02, y - 0.03, BZ1 + b * 0.33), (x + a * 0.17, 0.02, BZ1 + b * 0.4), 0.022, PINE, 'matte', 6)
# a board across the rims with the paint tin and a rag; the drop cloth under it all
TX = BX + 0.42; u = (TX - BX + L / 2) / L; TY = sheer(u) + 0.026; S.box(TX, TY, BZ1, 0.26, 0.022, 1.02, PINE, b=0.004); TT = TY + 0.022; print('BOARD', round(TX, 3), round(TT, 4), 'RIM at 0.2', [round(v, 4) for v in pt((0.2 - BX + L / 2) / L, K)])
S.turn([(0.05, 0), (0.052, 0.004), (0.052, 0.1), (0.055, 0.104), (0.048, 0.104), (0.048, 0.085)], STEEL, 'metal', TX + 0.03, TT, BZ1 - 0.18, 20, close=False); S.turn([(0.048, 0.086), (0.001, 0.0862)], WHITE, 'satin', TX + 0.03, TT, BZ1 - 0.18, 18, close=False); S.turn([(0.0528, 0.02), (0.0528, 0.08)], BLUE, 'satin', TX + 0.03, TT, BZ1 - 0.18, 20, close=False)
S.box(TX, TT, BZ1 + 0.2, 0.17, 0.012, 0.14, 0xd8d0be, ry=0.4, b=0.005)
S.put([(BX + a * 1.35 + 0.05 * math.sin(b * 9), 0.029, BZ1 + b * 0.5 + 0.04 * math.sin(a * 11)) for b in (-1, -0.33, 0.33, 1) for a in [-1 + 0.2 * i for i in range(11)]], [(j * 11 + i, (j + 1) * 11 + i, (j + 1) * 11 + i + 1, j * 11 + i + 1) for j in range(3) for i in range(10)], lambda x, y, z: mix(lin(0xd9d2c0), lin(0xb9b09a), 0.5 + 0.5 * math.sin(x * 13 + z * 9)), 'matte', True)
# --- his: the brush, 50 mm wide, white paint on its hairs; its tip at -x
S.part('Brush'); S.box(0.035, -0.006, 0, 0.13, 0.012, 0.022, RED, 'satin', b=0.005); S.box(-0.035, -0.006, 0, 0.03, 0.013, 0.036, OAK, 'satin', b=0.004); S.box(-0.062, -0.0065, 0, 0.032, 0.014, 0.05, STEEL, 'metal'); S.box(-0.098, -0.0055, 0, 0.042, 0.011, 0.046, WHITE, 'satin', b=0.003)
S.export('set-indie')
