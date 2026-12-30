"""The strong room of "The Clockwork Vault" (js/lastudio.js LA_SETS.vault). blender -b -P tools/blender/studio/set_vault.py
A bank's vault of the 1920s: a round door 1.7 m across and 0.35 thick with its bolts, hung on the right, a brass wheel on it, the train of gears that drives its
bolts on the wall over it, the gold behind it; an old safe with its dial by mark 0, the key pad post before mark 1, the light beams before the door, the
golden blueprint under glass at mark 2."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(5)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
WALNUT, WALNUT2, STEEL, STEEL2, BRASS, GOLD, DARK, MARBLE, GREEN = 0x5a3520, 0x4a2a18, 0xa8b0b8, 0x7a838c, 0xc59636, 0xe0ac3a, 0x1a1c20, 0xd9d4c8, 0x1f4a3c
H = 3.6; DX, DY, DR, FZ = 0.3125, 1.32, 0.85, 0.85   # (the door's middle, its half, the steel front it hangs in)
# --- walls: walnut panels with a green cloth field over them, marble pilasters, a cornice
S.flat(-5, -1.75, H, 0, GREEN); S.flat(2.4, 5, H, 0, GREEN); [S.brace(x, -0.06) for x in (-4.2, -2.6, 3.0, 4.2)]
for s in (-1, 1): S.push(s * 5, 0, 2.2, ry=-s * PI / 2); S.flat(-2.2, 2.2, H, 0, GREEN); [S.brace(q, -0.06, back=0.9) for q in (-1.5, 1.4)]; S.pop()
def dado(x0, x1):
    S.box((x0 + x1) / 2, 0, 0.012, x1 - x0, 1.15, 0.024, WALNUT, 'satin'); S.box((x0 + x1) / 2, 1.15, 0.03, x1 - x0, 0.06, 0.06, WALNUT, 'satin', b=0.012); S.box((x0 + x1) / 2, 0, 0.025, x1 - x0, 0.16, 0.05, WALNUT2, 'satin', b=0.008); n = max(1, round((x1 - x0) / 0.75)); w = (x1 - x0) / n
    for i in range(n): S.box(x0 + w * (i + 0.5), 0.24, 0.028, w - 0.14, 0.82, 0.012, WALNUT2, 'satin', b=0.006); S.box(x0 + w * (i + 0.5), 0.3, 0.036, w - 0.26, 0.7, 0.014, WALNUT, 'satin', b=0.008)
    S.box((x0 + x1) / 2, H - 0.2, 0.06, x1 - x0, 0.18, 0.12, WALNUT, 'satin', b=0.03); S.box((x0 + x1) / 2, H - 0.26, 0.03, x1 - x0, 0.04, 0.06, BRASS, 'metal', b=0.01)
dado(-4.99, -1.75); dado(2.4, 4.99)
for s in (-1, 1): S.push(s * 5, 0, 2.2, ry=-s * PI / 2); dado(-2.18, 2.18); S.pop()
def vein(x, y, z): return mix(lin(MARBLE), lin(0x8f8a80), max(0, math.sin(x * 9 + y * 5.3 + 1.7 * math.sin(y * 3.1 + x * 7)) - 0.72) * 3)
for x in (-1.72, 2.36):
    n = 14; hs = [0.3 + 2.9 * k / 24 for k in range(25)]; S.box(x, 0, 0.72, 0.52, 0.26, 0.52, 0x3a3d42, 'satin', b=0.02); S.turn([(0.23, 0.26), (0.24, 0.29), (0.2, 0.33)], MARBLE, 'satin', x, 0, 0.72, 24); S.turn([(0.19 - 0.02 * h / 3, h) for h in hs], vein, 'satin', x, 0, 0.72, 24, close=False); S.turn([(0.18, 3.18), (0.2, 3.2), (0.24, 3.3)], BRASS, 'metal', x, 0, 0.72, 24); S.box(x, 3.3, 0.72, 0.54, 0.12, 0.54, MARBLE, 'satin', b=0.02)
# --- the steel front with the round hole, its ring of bolt heads
X0, X1 = -1.5, 2.12; n = 48
def ring(r0, r1, z0, z1, c, k, x=DX, y=DY, m=48, inner=True, outer=True):
    q = lambda r, z: [(x + r * math.cos(2 * PI * i / m), y + r * math.sin(2 * PI * i / m), z) for i in range(m)]; V = q(r0, z1) + q(r1, z1) + q(r0, z0) + q(r1, z0); i2 = lambda i: (i + 1) % m
    S.put(V, [(i, m + i, m + i2(i), i2(i)) for i in range(m)] + ([(i, i2(i), 2 * m + i2(i), 2 * m + i) for i in range(m)] if inner else []) + ([(m + i, 3 * m + i, 3 * m + i2(i), m + i2(i)) for i in range(m)] if outer else []), c, k)
def edge(a):   # (from the hole's middle out to the front's edge)
    c, s = math.cos(a), math.sin(a); t = min((X1 - DX) / c if c > 1e-6 else 9e9, (X0 - DX) / c if c < -1e-6 else 9e9, (3.5 - DY) / s if s > 1e-6 else 9e9, -DY / s if s < -1e-6 else 9e9); return DX + c * t, DY + s * t
A = sorted([2 * PI * i / n for i in range(n)] + [math.atan2(y - DY, x - DX) % (2 * PI) for x in (X0, X1) for y in (0, 3.5)]); m = len(A)
S.put([(DX + (DR + 0.03) * math.cos(a), DY + (DR + 0.03) * math.sin(a), FZ) for a in A] + [(*edge(a), FZ) for a in A], [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], 0x868f98, 'metal')
S.box((X0 + X1) / 2, 3.5, FZ / 2 + 0.03, X1 - X0 + 0.1, 0.1, FZ + 0.08, STEEL2, 'metal', b=0.015); [S.box(x, 0, FZ / 2, 0.02, 3.5, FZ, STEEL2, 'metal') for x in (X0, X1)]
ring(DR + 0.03, DR + 0.2, FZ, FZ + 0.05, STEEL, 'metal', inner=True); ring(DR - 0.02, DR + 0.03, 0.05, FZ + 0.03, STEEL2, 'metal')
for i in range(24): a = 2 * PI * (i + 0.5) / 24; S.push(DX + (DR + 0.115) * math.cos(a), DY + (DR + 0.115) * math.sin(a), FZ + 0.05, rx=PI / 2); S.turn([(0.03, 0), (0.028, 0.016), (0.012, 0.024)], BRASS, 'metal', n=10); S.pop()
for x in (X0 + 0.12, X1 - 0.12):
    for i in range(9): S.push(x, 0.25 + i * 0.38, FZ, rx=PI / 2); S.turn([(0.022, 0), (0.02, 0.01), (0.008, 0.015)], STEEL, 'metal', n=8); S.pop()
S.box(DX, 0, FZ + 0.43, 1.25, 0.02, 0.5, STEEL2, 'metal', b=0.006); S.box(DX, 0, FZ + 0.17, 1.1, 0.24, 0.3, STEEL2, 'metal', b=0.012); [S.box(DX - 0.45 + k * 0.1, 0.24, FZ + 0.17, 0.03, 0.006, 0.26, STEEL, 'metal') for k in range(10)]   # (the step to the hole's foot)
S.box(DX, 3.02, FZ + 0.02, 1.9, 0.3, 0.03, DARK, 'satin', b=0.006); S.text('CLOCKWORK VAULT', DX, 3.11, FZ + 0.036, 0.13, GOLD, 'metal', 0.006); S.rope([(DX - 0.92, 3.05, FZ + 0.036), (DX + 0.92, 3.05, FZ + 0.036), (DX + 0.92, 3.29, FZ + 0.036), (DX - 0.92, 3.29, FZ + 0.036), (DX - 0.92, 3.05, FZ + 0.036)], 0.006, BRASS, 'metal', 5)
# --- the room behind it: steel boxes on three sides, lamps along its ceiling, gold on a table and in rows
S.box(DX, 0, -0.95, 2.3, 2.75, 0.04, 0x4a5058, 'satin'); [S.box(DX + s * 1.15, 0, -0.09, 0.04, 2.75, 1.7, 0x4a5058, 'satin') for s in (-1, 1)]; S.box(DX, 0.28, -0.09, 2.3, 0.04, 1.7, 0x2d3138, 'satin'); S.box(DX, 2.45, -0.09, 2.3, 0.04, 1.7, 0x6a7078, 'satin'); S.box(DX, 2.42, -0.1, 1.5, 0.03, 0.2, 0xffedc4, 'glow')
for i in range(13):
    for j in range(8): x, y = DX - 1.03 + i * 0.172, 1.0 + j * 0.172; S.box(x, y, -0.925, 0.16, 0.16, 0.012, mix(lin(0xb58a3a), lin(0x8c6828), R.random()), 'metal', b=0.004); S.box(x, y + 0.1, -0.916, 0.07, 0.03, 0.004, 0xf0e4c2, 'satin'); S.box(x, y + 0.045, -0.916, 0.018, 0.026, 0.008, DARK)
S.box(DX, 0.32, -0.6, 1.5, 0.42, 0.42, WALNUT, 'satin', b=0.01); S.box(DX, 0.74, -0.6, 1.56, 0.03, 0.46, GREEN, 'matte', b=0.005)
def bar(x, y, z, ry=0): S.push(x, y, z, ry); a, b, c, d, h = 0.125, 0.036, 0.11, 0.026, 0.04; S.put([(-a, 0, -b), (a, 0, -b), (a, 0, b), (-a, 0, b), (-c, h, -d), (c, h, -d), (c, h, d), (-c, h, d)], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 0, 4, 5), (0, 3, 7, 4), (2, 1, 5, 6)], GOLD, 'metal'); S.pop()   # (a 400 oz bar: 250 x 72 x 40)
for x0 in (-0.45, 0.1, 0.6):
    for lay in range(4):
        for k in range(4 - lay): bar(DX + x0 - 0.02, 0.77 + lay * 0.041, -0.71 + (k + lay / 2) * 0.078, 0.0)
# --- the gears over the door: they turn slowly (js: spin). Teeth of one size, so that they mesh: pitch radius = teeth x 0.0095
MOD = 0.0095
def gear(t, z0, th, c, spokes=5):
    r = t * MOD; ro, ri = r + 0.009, r - 0.011; k = 4 * t; P = []
    for i in range(k): a = 2 * PI * i / k; q = ro if i % 4 in (1, 2) else ri; b = (0.25 if i % 4 == 1 else -0.25 if i % 4 == 2 else -0.2 if i % 4 == 0 else 0.2) * 2 * PI / k; P.append((q * math.cos(a + b), q * math.sin(a + b)))
    hub, rim9 = 0.028 + r * 0.12, r * 0.78; Q = [(rim9 * math.cos(2 * PI * i / k), rim9 * math.sin(2 * PI * i / k)) for i in range(k)]; V = [(x, y, z0 + th) for x, y in P] + [(x, y, z0 + th) for x, y in Q] + [(x, y, z0) for x, y in P] + [(x, y, z0) for x, y in Q]; j = lambda i: (i + 1) % k
    S.put(V, [f for i in range(k) for f in ((k + i, i, j(i), k + j(i)), (i, 2 * k + i, 2 * k + j(i), j(i)), (k + j(i), 3 * k + j(i), 3 * k + i, k + i))], c, 'metal')
    for i in range(spokes): a = 2 * PI * i / spokes; S.push(0, 0, z0 + th / 2, rz=a); S.box((hub + rim9) / 2 - 0.0, -0.018 - r * 0.02, 0, rim9 - hub + 0.03, 0.036 + r * 0.04, th * 0.7, c, 'metal', b=0.003); S.pop()
    S.push(0, 0, z0, rx=PI / 2); S.turn([(hub, 0), (hub, th * 1.3), (hub * 0.6, th * 1.5), (hub * 0.55, th * 1.9)], STEEL, 'metal', n=16); S.pop()
GEARS = [('GearA', 40, -0.62, 2.66), ('GearB', 24, None, None), ('GearC', 32, None, None), ('GearD', 16, None, None)]
def mesh_at(x, y, t0, t1, a): d = (t0 + t1) * MOD; return x + d * math.cos(a), y + d * math.sin(a)
gx, gy = -1.02, 2.6; places = {'GearA': (gx, gy, 40)}; bx, by = mesh_at(gx, gy, 40, 24, -1.25); places['GearB'] = (bx, by, 24); cx, cy = mesh_at(bx, by, 24, 18, -1.75); places['GearC'] = (cx, cy, 18); ex, ey = 1.76, 2.72; places['GearD'] = (ex, ey, 34); fx, fy = mesh_at(ex, ey, 34, 20, -1.45); places['GearE'] = (fx, fy, 20)
for nme, (x, y, t) in places.items():
    print('GEAR', nme, round(x, 4), round(y, 4), t); S.part('Set'); S.push(x, y, FZ, rx=PI / 2); S.turn([(0.03, 0), (0.03, 0.04)], DARK, 'metal', n=12); S.pop(); S.part(nme); gear(t, 0.03, 0.035, (BRASS, 0xb0652c, STEEL)[len(nme + str(t)) % 3 if t != 24 else 1])
S.part('Set')
# --- boxes with doors at the right wall and left, a lamp on brackets, a desk with the clerk's lamp at the back left
for x0, nx in ((2.72, 9),):
    S.box(x0 + nx * 0.24 / 2, 0.06, 0.2, nx * 0.24 + 0.06, 2.5, 0.4, STEEL2, 'metal', b=0.01)
    for i in range(nx):
        for j in range(12): x, y = x0 + 0.12 + i * 0.24, 0.14 + j * 0.2; S.box(x, y, 0.405, 0.226, 0.186, 0.014, mix(lin(0xb58a3a), lin(0x98742f), R.random()), 'metal', b=0.004); S.box(x, y + 0.115, 0.414, 0.07, 0.034, 0.004, 0xf0e4c2, 'satin'); S.box(x - 0.03, y + 0.05, 0.414, 0.022, 0.03, 0.012, DARK); S.box(x + 0.04, y + 0.05, 0.414, 0.022, 0.03, 0.012, DARK)
def sconce(x, y, z): S.box(x, y, z + 0.015, 0.09, 0.26, 0.03, BRASS, 'metal', b=0.01); S.rope([(x, y + 0.06, z + 0.03), (x, y + 0.03, z + 0.12), (x, y + 0.12, z + 0.15)], 0.011, BRASS, 'metal', 8); S.turn([(0.05, 0), (0.085, 0.13), (0.09, 0.15)], 0xffdf9f, 'glow', x, y + 0.13, z + 0.15, 18, close=False); S.turn([(0.05, 0.0), (0.02, -0.02)][::-1], BRASS, 'metal', x, y + 0.13, z + 0.15, 14)
for x in (-4.2, -2.6): sconce(x, 1.75, 0)
sconce(3.8, 2.8, 0.0)
S.push(-3.4, 0, 0.75); S.box(0, 0.74, 0, 1.5, 0.045, 0.75, WALNUT, 'satin', b=0.01); S.box(0, 0.785, 0, 1.2, 0.004, 0.55, GREEN, 'satin'); [S.box(q * 0.53, 0.0, 0, 0.4, 0.74, 0.68, WALNUT2, 'satin', b=0.01) for q in (-1, 1)]; [S.box(q * 0.53, 0.08 + k * 0.215, 0.345, 0.34, 0.19, 0.014, WALNUT, 'satin', b=0.005) for q in (-1, 1) for k in range(3)]; [S.box(q * 0.53, 0.165 + k * 0.215, 0.358, 0.09, 0.018, 0.018, BRASS, 'metal', b=0.004) for q in (-1, 1) for k in range(3)]; S.box(0, 0.35, 0.28, 0.66, 0.39, 0.02, WALNUT, 'satin')
S.turn([(0.09, 0), (0.085, 0.02), (0.015, 0.035), (0.012, 0.3)], BRASS, 'metal', -0.4, 0.787, -0.1, 16); S.push(-0.4, 1.1, -0.06); n = 12; q = [(0.075 * math.cos(PI * i / n), 0.07 * math.sin(PI * i / n)) for i in range(n + 1)]; S.both([(-0.15, y, z) for z, y in q] + [(0.15, y, z) for z, y in q], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], 0x2f7d5a, 'satin', True); S.rod((-0.12, 0.025, 0), (0.12, 0.025, 0), 0.016, 0xffe9b8, 'glow'); S.pop()
S.box(0.1, 0.789, 0.05, 0.3, 0.02, 0.22, 0x7a2430, 'satin', b=0.004); S.box(0.1, 0.809, 0.05, 0.28, 0.006, 0.2, 0xf0ead6); [S.box(0.42 + 0.004 * k, 0.789 + k * 0.022, -0.05, 0.2, 0.02, 0.15, (0x3a4a6a, 0x7a2430, 0x3f5a3a)[k], 'satin', ry=0.1 * k) for k in range(3)]; S.pop()
# --- the old safe by mark 0, turned to him and to us: its door with a painted line, hinges, a handle of three arms; its dial is a part
SX, SZ, SR = -2.95, 3.45, 1.1
S.push(SX, 0, SZ, ry=SR); S.box(0, 0.09, 0, 0.78, 1.32, 0.68, 0x24382f, 'satin', b=0.025); [S.turn([(0.045, 0), (0.05, 0.03), (0.05, 0.06), (0.04, 0.09)], DARK, 'metal', a * 0.32, 0, b * 0.27, 14) for a in (-1, 1) for b in (-1, 1)]; S.box(0, 1.41, 0, 0.84, 0.05, 0.74, 0x24382f, 'satin', b=0.015)
S.box(0, 0.19, 0.345, 0.66, 1.12, 0.03, 0x2c463a, 'satin', b=0.01); S.rope([(-0.28, 0.25, 0.362), (0.28, 0.25, 0.362), (0.28, 1.25, 0.362), (-0.28, 1.25, 0.362), (-0.28, 0.25, 0.362)], 0.004, GOLD, 'metal', 5); S.text('TICK & SONS', 0, 1.13, 0.361, 0.06, GOLD, 'metal', 0.003); S.text('SAFES', 0, 1.075, 0.361, 0.035, GOLD, 'metal', 0.003); [S.rod((-0.35, y, 0.35), (-0.35, y + 0.14, 0.35), 0.022, BRASS) for y in (0.3, 0.68, 1.06)]
S.push(0.02, 0.62, 0.36, rx=PI / 2); S.turn([(0.045, 0), (0.04, 0.03), (0.03, 0.045)], BRASS, 'metal', n=16); S.pop(); [S.rod((0.02, 0.62, 0.39), (0.02 + 0.12 * math.sin(a), 0.62 + 0.12 * math.cos(a), 0.4), 0.01, BRASS, 'metal', 8) for a in (0.3, 0.3 + 2 * PI / 3, 0.3 + 4 * PI / 3)]; S.push(0.02, 0.94, 0.36, rx=PI / 2); S.turn([(0.085, 0), (0.085, 0.012), (0.075, 0.016)], BRASS, 'metal', n=28); S.pop(); S.box(0.02, 1.013, 0.374, 0.006, 0.02, 0.006, 0xb0281f); S.pop()
c9, s9 = math.cos(SR), math.sin(SR); D9 = lambda lx, ly, lz: (SX + lx * c9 + lz * s9, ly, SZ - lx * s9 + lz * c9); print('DIAL', [round(v, 4) for v in D9(0.02, 0.94, 0.378)], 'AXIS', round(s9, 4), round(c9, 4))
# a stethoscope left on the safe
S.rope([D9(-0.2 + 0.05 * k, 1.466, 0.1 + 0.07 * math.sin(k * 1.1)) for k in range(9)], 0.006, DARK, 'matte', 6); S.turn([(0.022, 0), (0.022, 0.01), (0.012, 0.016)], STEEL, 'metal', *D9(0.22, 1.46, 0.1), 14)
# --- the key pad on its post before mark 1
KX, KZ = 0.08, 2.5; S.turn([(0.15, 0), (0.15, 0.015), (0.05, 0.04), (0.035, 0.07), (0.035, 0.93)], BRASS, 'metal', KX, 0, KZ, 22); S.push(KX, 0.98, KZ, rx=-0.45); S.box(0, -0.05, 0, 0.3, 0.05, 0.24, DARK, 'satin', b=0.012); S.box(0, 0, 0, 0.27, 0.006, 0.21, STEEL2, 'metal', b=0.002); S.box(0, 0.005, 0.075, 0.2, 0.005, 0.045, 0x3a0d0d, 'glow')
for i in range(4):
    for j in range(3): S.box(-0.09 + i * 0.06, 0.006, -0.07 + j * 0.048, 0.044, 0.009, 0.036, 0xf0ead8 if (i, j) != (3, 0) else 0x5fd08a, 'satin', b=0.003)
S.box(0, -0.01, 0.123, 0.12, 0.02, 0.004, BRASS, 'metal'); S.pop()
# --- the posts of the beams, left and right of the door
for x in (-0.98, 1.74): S.box(x, 0, 1.56, 0.09, 2.15, 0.09, DARK, 'satin', b=0.012); S.box(x, 2.15, 1.56, 0.13, 0.05, 0.13, BRASS, 'metal', b=0.01); S.box(x, 0, 1.56, 0.2, 0.03, 0.2, BRASS, 'metal', b=0.006); [S.box(x + (0.047 if x < 0 else -0.047), 0.3 + k * 0.26, 1.45, 0.006, 0.03, 0.03, 0xff5a4a, 'glow') for k in range(7)]
# --- the golden blueprint's case by mark 2: marble foot, brass edges, a velvet slope
CX, CZ = 2.5, 3.72; S.box(CX, 0, CZ, 0.5, 0.06, 0.42, 0x3a3d42, 'satin', b=0.01); S.box(CX, 0.06, CZ, 0.42, 0.78, 0.34, vein, 'satin', b=0.01); S.box(CX, 0.84, CZ, 0.5, 0.045, 0.42, WALNUT, 'satin', b=0.01); S.box(CX, 0.885, CZ, 0.44, 0.02, 0.36, 0x5a1220, 'matte', b=0.006); S.text('No. 1', CX, 0.6, CZ + 0.171, 0.08, GOLD, 'metal', 0.004)
for a in (-1, 1): S.box(CX + a * 0.13, 0.905, CZ, 0.02, 0.018, 0.09, BRASS, 'metal', b=0.004)
# --- parts. The door hangs at (1.23, 0, 0.9): its middle 0.9175 to the left of the hinge
HX, HZ = 1.23, 0.9; S.part('Door'); S.push(DX - HX, DY, 0)
def disc(r, z, c, k='metal', m=48): S.put([(r * math.cos(2 * PI * i / m), r * math.sin(2 * PI * i / m), z) for i in range(m)], [list(range(m))], c, k)
def step(r, z0, z1, c, m=48): S.put([(r * math.cos(2 * PI * i / m), r * math.sin(2 * PI * i / m), z) for z in (z1, z0) for i in range(m)], [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], c, 'metal', True)
ring(DR - 0.1, DR, 0.0, 0.12, STEEL, 'metal', 0, 0); ring(0.6, DR - 0.1, 0.05, 0.16, 0x949da6, 'metal', 0, 0, inner=False, outer=True); ring(0.56, 0.6, 0.1, 0.19, BRASS, 'metal', 0, 0); disc(0.565, 0.13, 0x7f8891)
step(DR - 0.06, -0.3, 0.0, STEEL); step(DR - 0.14, -0.38, -0.3, STEEL2); S.put([(q * math.cos(2 * PI * i / 48), q * math.sin(2 * PI * i / 48), z) for q, z in ((DR, 0.0), (DR - 0.06, 0.0), (DR - 0.06, -0.3), (DR - 0.14, -0.3)) for i in range(48)], [(a * 48 + i, a * 48 + (i + 1) % 48, (a + 1) * 48 + (i + 1) % 48, (a + 1) * 48 + i) for a in (0, 2) for i in range(48)], STEEL2, 'metal'); S.put([((DR - 0.14) * math.cos(-2 * PI * i / 48), (DR - 0.14) * math.sin(-2 * PI * i / 48), -0.38) for i in range(48)], [list(range(48))], STEEL2, 'metal')
for i in range(12):   # (bolts through the door's edge, rods from the middle that throw them)
    a = 2 * PI * i / 12; ca, sa = math.cos(a), math.sin(a); S.rod((ca * (DR - 0.1), sa * (DR - 0.1), -0.17), (ca * (DR - 0.012), sa * (DR - 0.012), -0.17), 0.035, BRASS, 'metal', 12); S.rod((ca * 0.2, sa * 0.2, 0.17), (ca * 0.72, sa * 0.72, 0.18), 0.016, STEEL, 'metal', 8); S.push(ca * 0.78, sa * 0.78, 0.16, rz=a); S.box(0, -0.035, 0.015, 0.11, 0.07, 0.03, BRASS, 'metal', b=0.006); S.pop()
S.push(0, 0, 0.13, rx=PI / 2); S.turn([(0.24, 0), (0.24, 0.05), (0.2, 0.07), (0.1, 0.08), (0.07, 0.14), (0.05, 0.28), (0.045, 0.4)], STEEL, 'metal', n=32); S.pop()
S.pop(); [S.box(0.0, DY + q * 0.42 - 0.11, 0.05, 0.2, 0.22, 0.12, STEEL2, 'metal', b=0.015) for q in (-1, 1)]; [S.box(-0.16, DY + q * 0.42 - 0.08, 0.09, 0.34, 0.16, 0.09, STEEL, 'metal', b=0.015) for q in (-1, 1)]; S.rod((0.0, DY - 0.62, 0.05), (0.0, DY + 0.62, 0.05), 0.035, BRASS)
S.part('Wheel'); n = 40; W = 0.27   # (its axle's end is the origin)
S.rope([(W * math.cos(2 * PI * i / n), W * math.sin(2 * PI * i / n), 0) for i in range(n + 1)], 0.017, BRASS, 'metal', 9); [S.rod((0.04 * math.cos(a), 0.04 * math.sin(a), 0), (W * math.cos(a), W * math.sin(a), 0), 0.012, BRASS) for a in [2 * PI * k / 5 for k in range(5)]]; S.push(0, 0, -0.03, rx=PI / 2); S.turn([(0.055, 0), (0.055, 0.045), (0.035, 0.065), (0.01, 0.07)], BRASS, 'metal', n=20); S.pop(); [S.push(W * math.cos(a), W * math.sin(a), 0, rz=a - PI / 2) or S.rod((0, 0, 0), (0, 0.09, 0), 0.013, BRASS, 'metal', 8, 0.018) or S.pop() for a in [2 * PI * k / 5 for k in range(5)]]
S.part('Dial'); S.push(0, 0, 0, ry=SR); S.push(0, 0, 0, rx=PI / 2); S.turn([(0.072, 0), (0.07, 0.008), (0.034, 0.012), (0.032, 0.04), (0.028, 0.044)], DARK, 'satin', n=28); S.pop(); [S.box(0.061 * math.sin(a), 0.061 * math.cos(a) - 0.005, 0.009, 0.0022 if k % 5 else 0.0035, 0.01, 0.0018, WHITE9, 'satin', rz=-a) for WHITE9 in (0xf0ead8,) for k, a in ((k, 2 * PI * k / 40) for k in range(40))]; [S.box(0.031 * math.sin(a), 0.031 * math.cos(a) - 0.002, 0.026, 0.004, 0.004, 0.03, STEEL2, 'metal') for a in [2 * PI * k / 14 for k in range(14)]]; S.pop()
S.part('Lasers')
for k in range(7): S.rod((-0.93, 0.315 + k * 0.26, 1.56), (1.69, 0.315 + ((k * 3 + 2) % 7) * 0.26, 1.56), 0.0035, 0xff3b30, 'glow', 5)
# --- his: the golden blueprint, rolled, with two bands
S.part('Blueprint'); S.push(rz=-PI / 2); S.turn([(0.019, -0.17), (0.022, -0.169), (0.022, 0.17), (0.019, 0.171)], GOLD, 'metal', n=18, close=False); S.turn([(0.02, -0.165), (0.006, -0.164)], 0x8c6828, 'metal', n=18, close=False); S.turn([(0.006, 0.164), (0.02, 0.165)][::-1], 0x8c6828, 'metal', n=18, close=False); [S.turn([(0.0232, y), (0.0232, y + 0.012)], 0x23406e, 'satin', n=18, close=False) for y in (-0.1, 0.09)]; S.pop()
S.export('set-vault')
