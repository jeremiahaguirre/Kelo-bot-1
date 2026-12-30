"""Pier 4 at night for "Rain on Pier 4" (js/lastudio.js LA_SETS.noir). blender -b -P tools/blender/studio/set_noir.py
Wet planks (200 wide), a cast-iron lamp post (3.2 m), brick dock house of the harbour master, crates, bollards, the ferry in the fog on the painted harbour.
Rain comes from the pipe with its heads over the back of the set, as on a real stage. The crate before mark 1 has the key and his notebook, that before mark 2 the ledger."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(8)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
BRICK, IRON, PLANK, CRATE, BRASS, LAMP = 0x6b3a30, 0x23272e, 0x57493c, 0x9a7347, 0xc79a3f, 0xffe3a3
TOP = 3.7
# --- the harbour: a sky that is only fog and a moon behind it, the far shore's lights, water; lamps' light lies on it
def night(x, y, z):
    c = mix(lin(0x4a5a72), lin(0x18243a), (y - 0.9) / 2.4); d = math.hypot(x - 3.1, y - 2.95); return mix(c, lin(0xb9c6d4), 0.75 * math.exp(-(d / 0.42) ** 2) + 0.35 * math.exp(-(d / 1.1) ** 2))
S.sheet(-5, 5, 0.85, TOP, -0.6, night, 50, 24)
def disc(x, y, z, r, c, k='glow', n=24): S.put([(x, y, z)] + [(x + r * math.cos(2 * PI * i / n), y + r * math.sin(2 * PI * i / n), z) for i in range(n)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], c, k)
disc(3.1, 2.95, -0.595, 0.15, 0xdfe6ea)
S.ridge(-5, 5, 0.85, lambda x: 1.32 + 0.1 * math.sin(x * 1.3 + 1) + 0.06 * math.sin(x * 3.7), -0.59, lambda x, y, z: mix(lin(0x3d4b60), lin(0x2a3850), (y - 0.85) * 2), 60)
S.ridge(-5, 5, 0.85, lambda x: 1.14 + (0.05 + 0.14 * (int(x * 3.1 + 60) * 7 % 5) / 5 if int(x * 3.1 + 60) % 4 else 0), -0.585, lambda x, y, z: mix(lin(0x46546a), lin(0x202c42), (y - 0.85) * 3), 200)
for _ in range(60): x = R.uniform(-4.9, 4.9); S.box(x, R.uniform(0.95, 1.2), -0.582, 0.022, 0.026, 0.002, R.choice((0xd9b36c, 0xb98f52, 0x9fb0c0)), 'glow')
S.sheet(-5, 5, 0.0, 0.9, -0.58, lambda x, y, z: mix(lin(0x101a2b), lin(0x46546a), (y + 0.2) / 1.1), 20, 8)
for _ in range(46): x, y = R.uniform(-4.8, 4.8), R.uniform(0.05, 0.86); S.box(x, y, -0.575, R.uniform(0.1, 0.4), 0.008, 0.002, R.choice((0x5d6f88, 0x6d7f94, 0x9c8860)), 'glow')
# the ferry, 7 m of it on the board: white decks, two rows of lit windows, its funnel, all paling into the fog
def ship(c, y=0.0): return lambda px, py, pz: mix(lin(c), lin(0x5b6a80), 0.42 + 0.25 * max(0, (1.1 - py)))
FX = 1.0; Z = -0.55
for pts, c in (([(-1.75, 0.72), (1.62, 0.72), (1.95, 1.12), (-1.85, 1.12)], 0x1b2a44), ([(-1.85, 1.12), (1.95, 1.12), (1.97, 1.17), (-1.86, 1.17)], 0xd6d2c4), ([(-1.6, 1.17), (1.45, 1.17), (1.4, 1.52), (-1.6, 1.52)], 0xcac6b8), ([(-1.7, 1.52), (1.55, 1.52), (1.55, 1.56), (-1.7, 1.56)], 0xe3dfd2), ([(-1.25, 1.56), (1.0, 1.56), (0.95, 1.86), (-1.25, 1.86)], 0xc2beb0), ([(0.55, 1.86), (0.95, 1.86), (0.9, 2.08), (0.55, 2.08)], 0xcac6b8), ([(-0.55, 1.86), (-0.15, 1.86), (-0.2, 2.3), (-0.55, 2.3)], 0x9c3a2c), ([(-0.55, 2.2), (-0.19, 2.2), (-0.2, 2.3), (-0.55, 2.3)], 0x1b2a44)): S.put([(FX + a, b, Z) for a, b in pts], [tuple(range(len(pts)))], ship(c), 'glow'); Z += 0.004
for i in range(14): S.box(FX - 1.48 + i * 0.212, 1.27, -0.51, 0.1, 0.13, 0.003, LAMP if i % 5 else 0x6a7488, 'glow')
for i in range(10): S.box(FX - 1.12 + i * 0.212, 1.65, -0.51, 0.1, 0.11, 0.003, LAMP if i % 4 != 1 else 0x6a7488, 'glow')
S.box(FX + 0.75, 1.93, -0.51, 0.24, 0.08, 0.003, 0xfff0c4, 'glow'); S.text('VALLEY QUEEN', FX - 0.2, 0.93, -0.513, 0.09, 0xb9c0c8, 'glow', 0.002)
for i in range(14): S.box(FX - 1.48 + i * 0.212, 0.5 - 0.05 * (i % 3), -0.572, 0.07, 0.1, 0.002, 0xa88d58, 'glow')
S.rod((FX + 1.2, 1.56, -0.52), (FX + 1.2, 2.35, -0.52), 0.008, 0x8a94a2, 'glow', 5); disc(FX + 1.2, 2.35, -0.505, 0.022, 0xff6a55, n=10)
for x in (-4.9, -2.5, 0, 2.5, 4.9): S.box(x, 0, -0.64, 0.07, TOP, 0.045, 0xb08a58)
for y in (0, 1.8, TOP - 0.07): S.box(0, y, -0.63, 10, 0.07, 0.045, 0xb08a58)
for x in (-3.8, -0.8, 1.6, 4.2): S.brace(x, -0.66, 2.6, 1.1)
# --- the pier: planks across, wet: some shine more; its edge beam, piles, bollards with a rope, chain between posts
for i in range(47):
    x = -4.6 + i * 0.2; c = mix(lin(PLANK), lin((0x3f362e, 0x6a5a49, 0x4b4036)[R.randrange(3)]), 0.6); S.box(x, 0, 2.42, 0.192, 0.02, 4.0, c, 'satin', b=0.004); [S.turn([(0.006, 0), (0.005, 0.002)], 0x24262a, 'metal', x + q * 0.06, 0.02, z, 6) for z in (0.6, 2.4, 4.3) for q in (-1, 1)]
S.box(0, 0, 0.36, 9.4, 0.16, 0.2, 0x3a3129, b=0.02); S.box(0, 0, -0.17, 9.98, 0.006, 0.88, 0x101a2b, 'satin')
for x in (-1.9, 0.85, 3.4): S.rod((x, 0, 0.22), (x, 0.62, 0.22), 0.14, 0x3a3129, 'matte', 14, 0.13); S.turn([(0.135, 0.62), (0.13, 0.65), (0.02, 0.7)], 0x5c6168, 'matte', x, 0, 0.22, 14)
def bollard(x, z): S.turn([(0.17, 0.02), (0.17, 0.05), (0.1, 0.07), (0.085, 0.3), (0.13, 0.36), (0.14, 0.41), (0.1, 0.46), (0.02, 0.475)], IRON, 'satin', x, 0, z, 20)
bollard(-0.55, 0.85); bollard(1.95, 0.85)
for k in range(3): S.turn([(0.1, 0.13 + k * 0.045), (0.125, 0.15 + k * 0.045), (0.1, 0.175 + k * 0.045)], 0xb79a6b, 'matte', 1.95, 0, 0.85, 18, close=False)
S.rope([(1.85, 0.2, 0.8), (1.5, 0.3, 0.45), (1.3, 0.42, 0.1), (1.1, 0.75, -0.4)], 0.022, 0xb79a6b, n=7)
for k in range(4): a = 0.12 + 0.035 * k; S.rope([(2.45 + a * math.cos(t * PI / 8), 0.04 + 0.03 * (3 - k) * 0.4, 1.1 + a * math.sin(t * PI / 8)) for t in range(17)], 0.018, 0xb79a6b, n=6)   # (a coil)
# water standing on the planks, the lamps' light in it
def pool(x, z, w, d, c, seed):
    q = random.Random(seed); n = 18; S.put([(x, 0.0215, z)] + [(x + w * (0.8 + 0.25 * q.random()) * math.cos(2 * PI * i / n), 0.0215, z + d * (0.8 + 0.25 * q.random()) * math.sin(2 * PI * i / n)) for i in range(n)], [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)], c, 'glass')
def lit(x0, z0, c): return lambda x, y, z: mix(lin(0x222c3a), lin(c), 0.9 * math.exp(-((x - x0) / 0.22) ** 2 - ((z - z0) / 0.4) ** 2))
pool(-1.1, 1.75, 0.55, 0.35, lit(-1.1, 1.7, 0xc9a660), 1); pool(1.4, 1.35, 0.5, 0.22, lit(1.3, 1.3, 0x7d8ea4), 2); pool(0.9, 3.75, 0.6, 0.28, lit(0.8, 3.7, 0x5d6f88), 3); pool(-3.0, 2.2, 0.4, 0.3, lit(-3.0, 2.0, 0x4fb6d8), 4); pool(3.5, 2.6, 0.45, 0.3, lit(3.5, 2.6, 0x7d8ea4), 5)
# --- the lamp post on a stepped foot, its lantern with four panes
LX, LZ = -1.1, 1.0
S.turn([(0.17, 0.02), (0.17, 0.1), (0.13, 0.13), (0.13, 0.28), (0.09, 0.34), (0.055, 0.42), (0.05, 1.2), (0.065, 1.23), (0.05, 1.26), (0.04, 2.65), (0.06, 2.68), (0.045, 2.72), (0.05, 2.78)], IRON, 'satin', LX, 0, LZ, 16)
S.rod((LX - 0.24, 2.5, LZ), (LX + 0.24, 2.5, LZ), 0.014, IRON, 'satin'); S.turn([(0.09, 2.78), (0.1, 2.8), (0.1, 2.82)], IRON, 'satin', LX, 0, LZ, 4)
S.put([(LX + s * r, y, LZ + t * r) for r, y in ((0.075, 2.82), (0.13, 3.12)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], lambda x, y, z: mix(lin(0xffd98a), lin(0xfff4d2), (y - 2.82) / 0.2), 'glow')
for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1)): S.rod((LX + s * 0.077, 2.82, LZ + t * 0.077), (LX + s * 0.133, 3.12, LZ + t * 0.133), 0.009, IRON, 'satin', 6)
S.put([(LX + s * 0.16, 3.12, LZ + t * 0.16) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(LX + s * 0.05, 3.27, LZ + t * 0.05) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0), (7, 6, 5, 4)], IRON, 'satin'); S.turn([(0.03, 3.27), (0.02, 3.33), (0.03, 3.36), (0.004, 3.4)], IRON, 'satin', LX, 0, LZ, 10)
S.box(LX, 1.55, LZ + 0.055, 0.34, 0.2, 0.012, 0x1d2a44, 'satin', b=0.003); S.text('PIER 4', LX, 1.61, LZ + 0.062, 0.085, 0xf0ead8)
# --- the dock house on the left: brick in bond, a stone sill, its lit window with bars, the harbour master's door and sign, roof edge and downpipe
HX0, HX1, HZ, HH = -4.75, -2.35, 1.15, 3.45
def bricks(x0, x1, y0, y1, holes=(), w=0.22, h=0.075):
    X, Y = (sorted({a, b, *[q for o in holes for q in o[i:i + 2]]}) for a, b, i in ((x0, x1, 0), (y0, y1, 2)))
    [S.box((a + b) / 2, e, -0.02, b - a, f - e, 0.02, 0x4a4440) for a, b in zip(X, X[1:]) for e, f in zip(Y, Y[1:]) if not any(o[0] <= a and b <= o[1] and o[2] <= e and f <= o[3] for o in holes)]
    for j in range(int((y1 - y0) / h)):
        x = x0 - (w / 2 if j % 2 else 0)
        while x < x1 - 0.01:
            a, b = max(x, x0) + 0.004, min(x + w, x1) - 0.004; y = y0 + j * h; x += w; runs = [(a, b)]
            for o in holes:
                if o[2] < y + h and y < o[3]: runs = [t for p, q in runs for t in ((p, min(q, o[0])), (max(p, o[1]), q)) if t[1] - t[0] > 0.02]
            for p, q in runs: c = mix(lin(BRICK), lin(R.choice((0x54302a, 0x7d4638, 0x5f3a34))), 0.7); S.put([(p, y + 0.004, 0.008), (q, y + 0.004, 0.008), (q, y + h - 0.004, 0.008), (p, y + h - 0.004, 0.008), (p, y + 0.004, 0), (q, y + 0.004, 0), (q, y + h - 0.004, 0), (p, y + h - 0.004, 0)], [(0, 1, 2, 3), (3, 2, 6, 7), (0, 4, 5, 1), (1, 5, 6, 2), (0, 3, 7, 4)], c)
W, D = (-3.2, -2.55, 1.15, 2.1), (-4.5, -3.6, 0.0, 2.1)
S.push(0, 0, HZ); bricks(HX0, HX1, 0, HH, [W, D]); S.pop(); S.push(HX1, 0, HZ, ry=PI / 2); bricks(0.0, 0.95, 0, HH); S.pop()
for x in (HX0 + 0.05, (HX0 + HX1) / 2 - 0.05, HX1 - 0.05): S.box(x, 0, HZ - 0.045, 0.07, HH, 0.05, 0xb08a58)
S.box((HX0 + HX1) / 2, HH, HZ - 0.42, HX1 - HX0 + 0.16, 0.09, 1.2, 0x3a4048, 'satin', b=0.015); S.box((W[0] + W[1]) / 2, W[2] - 0.07, HZ + 0.02, 0.8, 0.07, 0.14, 0x8d8a82, b=0.01); S.box((W[0] + W[1]) / 2, W[3], HZ + 0.0, 0.8, 0.12, 0.05, 0x8d8a82, b=0.01); S.box((D[0] + D[1]) / 2, D[3], HZ + 0.0, 1.05, 0.14, 0.05, 0x8d8a82, b=0.01)
S.push(0, 0, HZ - 0.03); S.pane(W[0], W[1], W[2], W[3], 0, 0x2f3d44, (2, 2), 0.05); S.sheet(W[0], W[1], W[2], W[3], -0.03, lambda x, y, z: mix(lin(0xc98d45), lin(0xffdc94), 1 - math.hypot(x + 2.8, y - 1.85) / 0.8), 8, 8)
S.quad((W[0] + 0.02, 1.55, -0.02), (W[0] + 0.02, 1.17, -0.02), (W[0] + 0.24, 1.17, -0.02), (W[0] + 0.24, 1.42, -0.02), 0x5a3a20, 'glow'); S.box(-2.8, 1.98, -0.02, 0.2, 0.05, 0.004, 0x2f3d33, 'glow')
S.box((D[0] + D[1]) / 2, 0.02, -0.01, 0.9, 2.08, 0.05, 0x263a44, 'satin', b=0.005); [S.box((D[0] + D[1]) / 2 + q * 0.2, y, 0.018, 0.32, h, 0.012, 0x30495a, 'satin', b=0.004) for q in (-1, 1) for y, h in ((0.2, 0.7), (1.05, 0.25))]
S.box((D[0] + D[1]) / 2, 1.42, 0.018, 0.68, 0.48, 0.008, 0xe2b468, 'glow'); S.text('HARBOR MASTER', (D[0] + D[1]) / 2, 1.62, 0.023, 0.062, 0x1c2430, 'glow', 0.002); S.turn([(0.012, 0), (0.028, 0.02), (0.026, 0.045), (0.01, 0.055)], BRASS, 'metal', D[1] - 0.09, 0.98, 0.03, 12); S.pop()
S.push(-3.42, 2.42, HZ + 0.03); S.box(0, 0, 0, 1.7, 0.55, 0.07, 0x111c2e, 'satin', b=0.02); S.text('PIER 4', 0, 0.13, 0.04, 0.3, 0x6fd6f2, 'glow', 0.022, fat=0.004); S.rope([(-0.78, 0.06, 0.05), (0.78, 0.06, 0.05), (0.78, 0.49, 0.05), (-0.78, 0.49, 0.05), (-0.78, 0.06, 0.05)], 0.009, 0xf0705c, 'glow', 6); S.pop()
S.rod((HX1 - 0.08, 0.05, HZ + 0.06), (HX1 - 0.08, HH, HZ + 0.06), 0.035, 0x3a4048, 'satin', 10); [S.box(HX1 - 0.08, y, HZ + 0.03, 0.12, 0.03, 0.08, 0x2b3036, 'satin') for y in (0.6, 1.9, 3.0)]
# a life ring on the brick, the tide board
S.push(-3.43, 1.45, HZ + 0.035, rx=PI / 2)
for i in range(24): a, b = 2 * PI * i / 24, 2 * PI * (i + 1) / 24; S.rod((0.15 * math.cos(a), 0, 0.15 * math.sin(a)), (0.15 * math.cos(b), 0, 0.15 * math.sin(b)), 0.035, 0xb0392c if (i // 3) % 2 else 0xe3ddcc, 'satin', 8)
S.pop()
# --- crates: boards on battens, stencilled; barrels, a hand cart, nets on the right
def crate(x, z, w, h, d, ry=0.0, mark=None, y=0.02):
    S.push(x, y, z, ry); n = max(2, round(h / 0.13)); S.box(0, 0.005, 0, w - 0.05, h - 0.01, d - 0.05, 0x5c4327)
    for j in range(n): S.box(0, j * h / n + 0.003, 0, w - 0.03, h / n - 0.008, d - 0.03, mix(lin(CRATE), lin(R.choice((0x7f5d38, 0xa98251))), 0.6), b=0.003)
    for sx in (-1, 1):
        for sz in (-1, 1): S.box(sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.006), 0.07, h, 0.02, 0x8a6640, b=0.002); S.box(sx * (w / 2 - 0.006), 0, sz * (d / 2 - 0.045), 0.02, h, 0.07, 0x8a6640, b=0.002)
    if mark: S.text(mark, 0, h * 0.42, d / 2 - 0.0145, 0.075, 0x2a2018, deep=0.003)
    S.box(0, h - 0.004, 0, w, 0.012, d, 0xa17c4e, b=0.003); S.pop()
def barrel(x, z, c=0x5f4630): S.turn([(0.23, 0.02), (0.27, 0.2), (0.285, 0.44), (0.27, 0.68), (0.23, 0.86)], c, 'matte', x, 0, z, 20); [S.turn([(r + 0.003, y), (r + 0.006, y + 0.045)], 0x34383e, 'metal', x, 0, z, 20, close=False) for r, y in ((0.243, 0.08), (0.273, 0.24), (0.272, 0.6), (0.24, 0.76))]; S.turn([(0.215, 0.835), (0.001, 0.836)], 0x4c3826, 'matte', x, 0, z, 20, close=False)
CH = 0.782   # (a crate's top: 0.02 + 0.75 + its lid)
crate(-3.35, 3.35, 0.9, 0.8, 0.8, 0.25, 'PIER 4'); crate(-3.4, 3.3, 0.55, 0.5, 0.5, -0.15, 'FRAGILE', 0.832); crate(-4.2, 2.45, 0.8, 0.7, 0.7, 0.1, 'SEATTLE'); barrel(-3.2, 2.42)
crate(0.3125, 2.55, 0.86, 0.75, 0.56, 0, 'VALLEY QUEEN'); crate(2.5, 3.74, 0.76, 0.75, 0.5, 0, 'MANIFEST 9')
crate(4.05, 1.5, 1.0, 0.9, 0.9, -0.2, 'THIS SIDE UP'); crate(4.1, 1.45, 0.7, 0.6, 0.6, 0.2, 'TEA', 0.932); crate(3.05, 0.95, 0.7, 0.6, 0.6, 0.15, 'CANNERY'); barrel(4.35, 2.6); barrel(3.85, 2.9, 0x54402e)
# footprints in the wet from the crate to the ferry: sole and heel, size nine (290 long)
for i in range(7):
    t = i / 6; x, z = -2.6 + 1.3 * t, 4.12 - 0.5 * t - 1.5 * max(0, t - 0.35); s = 1 if i % 2 else -1; S.push(x, 0.0225, z, ry=PI / 2 + 0.5 + 0.8 * t); S.push(s * 0.09, 0, 0)
    for a, b, w, d in ((0, 0.05, 0.05, 0.085), (0, -0.1, 0.036, 0.04)): S.put([(a, 0, b)] + [(a + w * math.cos(2 * PI * k / 12), 0, b + d * math.sin(2 * PI * k / 12)) for k in range(12)], [(0, 1 + (k + 1) % 12, 1 + k) for k in range(12)], 0x15181d, 'glass')
    S.pop(); S.pop()
# --- what lies on the crates: his notebook, a lantern; the ledger, open, the manifest on its board
NX, NZ = 0.44, 2.47; S.push(NX, CH, NZ, ry=PI); S.box(0, 0.001, 0, 0.2, 0.004, 0.15, 0x2a2320, 'satin'); [S.box(s * 0.049, 0.005, 0, 0.094, 0.007, 0.142, 0xede3c8) for s in (-1, 1)]; [S.box(-0.049, 0.0122, -0.05 + i * 0.018, 0.075, 0.0006, 0.0022, 0x4a4c58) for i in range(6)]; S.box(0.0, 0.004, 0, 0.004, 0.0085, 0.15, 0x2a2320); S.pop()
def lantern(x, y, z): S.turn([(0.07, 0), (0.075, 0.01), (0.075, 0.05), (0.045, 0.065)], 0x7d2a22, 'satin', x, y, z, 18); S.turn([(0.042, 0.066), (0.058, 0.1), (0.056, 0.15), (0.04, 0.185)], lambda px, py, pz: mix(lin(0xffc35a), lin(0xffe9b8), 1 - abs(py - y - 0.11) * 14), 'glow', x, y, z, 16); S.turn([(0.045, 0.185), (0.05, 0.2), (0.03, 0.235), (0.012, 0.24)], 0x7d2a22, 'satin', x, y, z, 18); [S.rod((x + q * 0.068, y + 0.05, z), (x + q * 0.05, y + 0.2, z), 0.005, IRON, 'metal', 6) for q in (-1, 1)]; S.rope([(x - 0.05, y + 0.2, z), (x - 0.045, y + 0.29, z), (x, y + 0.315, z), (x + 0.045, y + 0.29, z), (x + 0.05, y + 0.2, z)], 0.003, IRON, 'metal', 5)
lantern(0.0, CH, 2.7)
S.push(2.55, CH, 3.68, ry=PI); S.box(0, 0.001, 0, 0.42, 0.006, 0.3, 0x5a2320, 'satin', b=0.002)
for s in (-1, 1): S.box(s * 0.103, 0.007, 0, 0.198, 0.014, 0.285, 0xe9dfc2, rz=-s * 0.015); [S.box(s * 0.103, 0.0225, -0.115 + i * 0.022, 0.17, 0.0006, 0.0016, 0x8a93a0) for i in range(11)]; [S.box(s * 0.103 + q, 0.0226, 0, 0.0014, 0.0006, 0.26, 0xb0564a) for q in (-0.04, 0.05)]
for i in range(8): S.box(-0.14 + 0.01 * (i % 3), 0.0232, -0.12 + i * 0.022, 0.07, 0.0006, 0.004, 0x2b3350); S.box(-0.03, 0.0232, -0.12 + i * 0.022, 0.03, 0.0006, 0.004, 0x2b3350)
S.pop(); S.push(2.24, CH, 3.83, ry=0.25); S.box(0, 0, 0, 0.16, 0.006, 0.22, 0x7a5636); S.box(0, 0.006, 0.004, 0.145, 0.002, 0.195, 0xf0ead6); S.box(0, 0.006, -0.1, 0.06, 0.012, 0.016, 0xb9bfc5, 'metal', b=0.003); [S.box(-0.01, 0.0082, -0.07 + i * 0.022, 0.1, 0.0005, 0.004, 0x3a3f4a) for i in range(7)]; S.pop()
# --- the rain pipe over the back of the set on two stands, its heads
S.rod((-2.2, 3.62, 0.55), (4.7, 3.62, 0.55), 0.022, 0x9aa1a8); [S.turn([(0.04, 0), (0.015, 0.05), (0.012, 0.1)], 0x9aa1a8, 'metal', x, 3.52, 0.55, 10) for x in (-1.8, -0.6, 0.6, 1.8, 3.0, 4.2)]
for x in (-2.15, 4.65): S.rod((x, 0.0, -0.05), (x, 3.62, -0.05), 0.022, IRON, 'satin'); S.rod((x, 3.62, -0.05), (x, 3.62, 0.56), 0.02, IRON, 'satin'); [S.rod((x, 0.4, -0.05), (x + 0.3 * math.cos(a), 0.02, -0.05 + 0.22 * math.sin(a)), 0.012, IRON, 'satin', 6) for a in (0.5, 2.6, 4.7)]
# --- moving: the rain (a pattern that repeats every 0.875 m, js/lastudio.js lets it fall so far and begins again)
S.part('Rain'); per = 0.875
for _ in range(110):
    x, z, y0, L = R.uniform(-2.1, 4.6), R.uniform(0.3, 1.0), R.uniform(0, per), R.uniform(0.07, 0.16)
    for k in range(4):
        y = y0 + k * per + 0.03
        if y + L < 3.5: S.both([(x - 0.0022, y, z), (x + 0.0022, y, z), (x + 0.0015, y + L, z), (x - 0.0015, y + L, z)], [(0, 1, 2, 3)], 0x8fa3b8, 'glow')
# --- his: the brass key (90 long; he holds it by its bow), pencil and pen
S.part('Key'); S.rope([(0.0 + 0.016 * math.cos(t * PI / 6), 0.0, 0.016 * math.sin(t * PI / 6)) for t in range(13)], 0.0042, BRASS, 'metal', 8); S.rod((0.016, 0, 0), (0.075, 0, 0), 0.0045, BRASS, 'metal', 8); S.rod((0.018, 0, 0), (0.024, 0, 0), 0.0075, BRASS, 'metal', 10); [S.box(x, -0.0025, 0.011, 0.006, 0.005, d, BRASS, 'metal') for x, d in ((0.058, 0.02), (0.067, 0.014), (0.0745, 0.02))]
def pencil(c, tip): S.rod((-0.05, 0, 0), (0.09, 0, 0), 0.0045, c, 'satin', 7); S.rod((-0.05, 0, 0), (-0.071, 0, 0), 0.0045, tip, 'metal' if tip == BRASS else 'matte', 7, 0.0007)
S.part('Pencil'); pencil(0xd9a52b, 0x3a3230); S.part('Pen'); pencil(0x1c2430, BRASS)
S.export('set-noir')
