"""The western street of "Dust and Daylight" (js/lastudio.js LA_SETS.saloon), a front of the backlot 22 m wide: livery stable, saloon, sheriff's office on one boardwalk, a
stagecoach before them. blender -b -P tools/blender/studio/set_saloon.py
Real sizes: boardwalk 200 high and 1.6 deep, swing doors 1.1 high with their foot at 0.55, bar 1.07, whisky barrel 900 by 520 at its head, coach wheels 1.48 and 1.1 (a Concord
coach, 1.2 wide body on leather straps). He looks at his watch by the crate (mark 0), pours milk at the barrel or tightens the coach's wheel (mark 1), lifts his glass (mark 2)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street, mix, PI, PLY
S = Street(5); R = S.R
OLD, GREY, TAN, RED, YEL, IRON, BRASS, WHITE, DARK, STRAW, GREEN = 0x8a6a48, 0x9b8c78, 0xb08d5e, 0x7d241c, 0xd9a02f, 0x3a3834, 0xb98e3c, 0xe9e0cc, 0x241c15, 0xd0ac5c, 0x3f5a48
F, BW = -1.6, 0.2   # (the fronts' plane, the boardwalk's height)
S.lamps = [(x, 2.35, F - 1.7, 0.62, 1.5, True) for x in (-4.2, -1.6, 1.0, 3.4)] + [(-8.4, 2.4, F - 1.2, 0.6, 1.5, True), (7.9, 2.3, F - 1.2, 0.75, 1.4, True)]
# --- the street: earth, ruts, an edge that runs out over the lot's asphalt
def dirt(x, y, z): t = 0.5 + 0.25 * math.sin(x * 1.7 + z * 2.3) + 0.25 * math.sin(x * 0.63 - z * 1.1 + 2); return mix(0xa8814f, 0x8a6538, t) if abs(z - 3.0) > 0.09 and abs(z - 4.4) > 0.09 else mix(0x8a6538, 0x6f4f2b, 0.6)
nx, nz = 88, 26; V, Q = [], []
for j in range(nz + 1):
    for i in range(nx + 1):
        z = -0.05 + 5.15 * j / nz; x = -10.95 + 21.9 * i / nx
        if j == nz: z += 0.22 * math.sin(x * 2.1) + 0.12 * math.sin(x * 5.3)
        V.append((x, 0.012 if j < nz else 0.001, z))
for j in range(nz):
    for i in range(nx): a = j * (nx + 1) + i; Q.append((a, a + nx + 1, a + nx + 2, a + 1))
S.put(V, Q, dirt, 'matte', True)
for _ in range(90): S.rock(R.uniform(-10.6, 10.6), 0.008, R.choice((R.uniform(0.1, 0.5), R.uniform(4.3, 4.9))), R.uniform(0.03, 0.09), 0.04, 0.05, mix(0x9c8a70, 0x6d5c46, R.random()), R.randrange(99), sub=1)
# --- the boardwalk and its roof
for i in range(146): x = -10.95 + 0.15 * (i + 0.5); S.box(x, BW - 0.04, F / 2 + 0.03, 0.142, 0.04, -F + 0.06, mix(GREY, 0x5b4a38, 0.5 * R.random()))
S.box(0, 0.0, -0.04, 21.9, BW - 0.04, 0.05, 0x6b553c); [S.box(-10.8 + i * 1.8, 0, F / 2, 0.12, BW - 0.04, -F, 0x5b4a38) for i in range(13)]; S.box(-1.55, 0, 0.17, 1.6, 0.1, 0.3, mix(GREY, 0x5b4a38, 0.2), b=0.008)
def roof(x0, x1, posts, y=3.02, c=0x7d6a52):
    n = round((x1 - x0) / 0.2); w = (x1 - x0) / n
    for i in range(n): x = x0 + w * (i + 0.5); S.push(x, y + 0.2, F, rx=0.12); S.box(0, 0, 0.86, w - 0.008, 0.025, 1.78, mix(c, 0x3f3226, 0.5 * R.random())); S.pop()
    S.box((x0 + x1) / 2, y - 0.16, -0.09, x1 - x0, 0.15, 0.1, 0x6b553c, b=0.01); S.box((x0 + x1) / 2, y + 0.04, F + 0.05, x1 - x0, 0.14, 0.08, 0x6b553c); [S.box(x0 + 0.1 + i * (x1 - x0 - 0.2) / 6, y - 0.01, F / 2, 0.07, 0.1, -F, 0x6b553c, rx=0.12) for i in range(7)]
    for x in posts: S.box(x, BW, -0.09, 0.13, y - BW - 0.15, 0.13, 0x75593b, b=0.015); [S.box(x + s * 0.19, y - 0.42, -0.09, 0.05, 0.4, 0.07, 0x75593b, rz=-s * 0.8) for s in (-1, 1)]
roof(-5.65, 4.65, (-5.5, -3.0, -0.1, 2.2, 4.5)); roof(4.85, 10.9, (5.0, 7.8, 10.75), 2.8, 0x8a7458)
# --- the saloon: clapboards once painted ochre, a stepped front, its name, swing doors, a long window each side
S.push(0, 0, F)
X0, X1, H = -5.7, 4.7, 6.1; WL, DR, WR = (-5.1, -2.75, 0.95, 2.65), (-2.15, -0.85, BW, 2.75), (-0.2, 4.2, 0.95, 2.65); UP = [(x - 0.42, x + 0.42, 3.62, 4.75) for x in (-4.5, -1.9, 0.9, 3.5)]
OCHRE = 0xb98a45; S.flat(X0, X1, H, 0, OCHRE, holes=[WL, DR, WR] + UP); S.boards(X0, X1, BW, H, 0, OCHRE, [(a - 0.09, b + 0.09, c - 0.09, d + 0.14) for a, b, c, d in [WL, WR] + UP] + [(DR[0] - 0.1, DR[1] + 0.1, 0, DR[3] + 0.12)], 0.17, vary=0.3)
S.box(-0.5, H, -0.02, 5.2, 0.55, 0.05, PLY); S.boards(-3.1, 2.1, H, H + 0.55, 0.005, OCHRE, w=0.17, vary=0.3)
for x, w, y in ((-0.5, 5.4, H + 0.55), (-4.4, 2.75, H), (3.4, 2.75, H)): S.box(x, y, 0.09, w, 0.1, 0.32, WHITE, b=0.02); S.box(x, y - 0.1, 0.05, w - 0.06, 0.1, 0.16, 0xcdbf9f, b=0.015); [S.box(x - w / 2 + 0.2 + i * (w - 0.4) / round(w / 0.45), y - 0.27, 0.075, 0.09, 0.19, 0.14, WHITE, b=0.015) for i in range(round(w / 0.45) + 1)]
for x in (X0 + 0.1, X1 - 0.1): S.box(x, BW, 0.03, 0.2, H - BW, 0.05, WHITE, b=0.008)
S.box(-0.5, 5.0, 0.045, 5.6, 0.95, 0.05, 0x5b1f18, 'matte', b=0.01); [S.box(-0.5, y, 0.06, 5.7, 0.06, 0.06, YEL, 'satin', b=0.01) for y in (4.96, 5.93)]; S.text('SALOON', -0.5, 5.15, 0.07, 0.62, 0xf0cf83, 'matte', 0.03, fat=0.012)
for a, b, c, d in UP: S.dead(a, b, c, d, 0.0, WHITE, 0xc9b99a, (2, 2), sill=WHITE); S.box((a + b) / 2, d + 0.02, 0.04, b - a + 0.22, 0.13, 0.07, WHITE, b=0.015); [S.box(x, c - 0.05, 0.025, 0.09, d - c + 0.08, 0.03, WHITE) for x in (a - 0.05, b + 0.05)]
for q, n in ((WL, 2), (WR, 4)): S.glazed(*q, 0.0, WHITE, (n, 2), 0.08, 'matte', sill=WHITE); S.box((q[0] + q[1]) / 2, q[3] + 0.02, 0.03, q[1] - q[0] + 0.2, 0.12, 0.06, WHITE, b=0.012)
S.text('MILK', -3.34, 2.1, 0.006, 0.17, 0xf0cf83, 'satin', 0.002); S.text('WHISKEY', -4.5, 2.1, 0.006, 0.17, 0xf0cf83, 'satin', 0.002); S.text('COLD  DRINKS  &  HOT  MEALS', 2.0, 2.12, 0.006, 0.14, 0xf0cf83, 'satin', 0.002)
for x in (DR[0] - 0.05, DR[1] + 0.05): S.box(x, BW, 0.03, 0.12, DR[3] - BW, 0.07, WHITE, b=0.01)
S.box(-1.5, DR[3], 0.03, 1.55, 0.14, 0.08, WHITE, b=0.012)
for s, x, a in ((1, DR[0] + 0.02, 0.25), (-1, DR[1] - 0.02, -0.18)):   # (swing doors: a scooped top, louvres)
    S.push(x, 0.62, -0.02, ry=-a); W = 0.63
    for q in (0.045, W - 0.045): S.box(s * q, 0, 0, 0.085, 1.0 + (0.16 if q < 0.1 else 0.0), 0.04, 0x6d4325, 'satin', b=0.006)
    for y, h in ((0, 0.11), (0.5, 0.08)): S.box(s * W / 2, y, 0, W - 0.17, h, 0.036, 0x6d4325, 'satin', b=0.005)
    n = 8; S.put([p for i in range(n + 1) for t in [i / n] for p in ((s * (0.085 + (W - 0.17) * t), 0.92 + 0.0 * t, 0.018), (s * (0.085 + (W - 0.17) * t), 1.0 + 0.16 * (1 - t) ** 2 * 1.0, 0.018), (s * (0.085 + (W - 0.17) * t), 0.92, -0.018), (s * (0.085 + (W - 0.17) * t), 1.0 + 0.16 * (1 - t) ** 2, -0.018))],
          [f for i in range(n) for a in [i * 4] for f in (((a, a + 4, a + 5, a + 1), (a + 2, a + 3, a + 7, a + 6), (a + 1, a + 5, a + 7, a + 3)) if s > 0 else ((a, a + 1, a + 5, a + 4), (a + 2, a + 6, a + 7, a + 3), (a + 1, a + 3, a + 7, a + 5)))], 0x6d4325, 'satin')
    for y0, n in ((0.12, 7), (0.59, 6)): [S.box(s * W / 2, y0 + i * 0.054, 0, W - 0.17, 0.045, 0.012, 0x7d5030, 'satin', rx=-0.5) for i in range(n)]
    S.pop()
S.room(X0 + 0.15, X1 - 0.15, 3.0, 3.4, lambda x, y, z: mix(0x8f3f32, 0x5a3820, 0 if y > 1.35 else 1), floor=0x7a5836, ceil=0xb39a74, y0=0.0)
K, Z, G = 'baked', -3.46, BW
S.box(-0.5, 0.012, -1.76, 10.0, G - 0.012, 3.35, 0x7a5836, K)
S.box(1.9, G, -2.05, 5.0, 1.0, 0.55, 0x5f371d, K); S.box(1.9, G + 1.0, -2.02, 5.2, 0.06, 0.7, 0x8a5226, K, b=0.012); [S.box(-0.3 + i * 0.63, G + 0.14, -1.765, 0.5, 0.72, 0.02, 0x74452a, K) for i in range(8)]; S.rod((-0.6, G + 0.18, -1.62), (4.4, G + 0.18, -1.62), 0.022, BRASS, K); [S.rod((x, G + 0.18, -1.78), (x, G + 0.18, -1.62), 0.012, BRASS, K) for x in (-0.3, 1.1, 2.6, 4.1)]
S.box(1.9, G, Z + 0.25, 4.8, 0.95, 0.45, 0x5f371d, K); S.box(1.9, 1.75, Z + 0.03, 3.4, 1.0, 0.03, 0x9fb0b4, K); [S.box(x, 1.15, Z + 0.09, 0.14, 1.75, 0.14, 0x74452a, K, b=0.01) for x in (0.1, 3.7)]; S.box(1.9, 2.8, Z + 0.1, 4.0, 0.14, 0.2, 0x74452a, K, b=0.02)
for y in (1.35, 1.72): S.box(1.9, y, Z + 0.16, 3.5, 0.03, 0.2, 0x74452a, K)
for i in range(22):
    for y in (1.15, 1.38, 1.75):
        if (i + int(y * 9)) % 7 == 0: continue
        c = R.choice((0x6b3a14, 0x3f5a34, 0x9a5a1f, 0xb8c4c0, 0x2f4030)); x = 0.3 + i * 0.153; S.turn([(0.034, 0), (0.036, 0.13), (0.013, 0.185), (0.013, 0.225)], c, K, x, y, Z + 0.17, 10); S.face(x, y + 0.04, Z + 0.208, 0.045, 0.06, 0xe4d7b4)
for i in range(7): S.turn([(0.03, 0), (0.036, 0.11)], 0xcfdadb, K, 0.0 + i * 0.12 if i < 4 else 3.2 + i * 0.12, G + 1.06, -2.05 + 0.05 * (i % 2), 10, close=False)
S.turn([(0.07, 0), (0.1, 0.1), (0.05, 0.2), (0.09, 0.26)], BRASS, K, 4.15, G, -1.45, 12)   # (a spittoon)
for x, z in ((-4.4, -1.7), (-3.0, -2.5)):   # (card tables)
    S.turn([(0.28, 0), (0.05, 0.06), (0.05, 0.7), (0.5, 0.71), (0.52, 0.74)], 0x5f371d, K, x, G, z, 22); S.turn([(0.46, 0.742), (0.001, 0.743)], 0x33584a, K, x, G, z, 20, close=False)
    for i in range(5): S.push(x + 0.3 * math.cos(i * 1.26), G + 0.746, z + 0.28 * math.sin(i * 1.26), i); S.box(0, 0, 0, 0.065, 0.004, 0.09, 0xf0e6cc, K); S.pop()
    S.turn([(0.03, 0), (0.036, 0.1)], 0xcfdadb, K, x + 0.1, G + 0.744, z, 10); S.turn([(0.02, 0), (0.02, 0.04)], 0xb03a28, K, x - 0.12, G + 0.744, z + 0.05, 8); S.turn([(0.02, 0), (0.02, 0.06)], 0xe9e0cc, K, x - 0.17, G + 0.744, z + 0.02, 8)
    for a in (0.5, 2.7, 4.6): S.push(x + 0.75 * math.cos(a), G, z + 0.62 * math.sin(a), -a - PI / 2); S.box(0, 0.43, 0, 0.4, 0.035, 0.4, 0x74452a, K); [S.box(q * 0.17, 0, w * 0.17, 0.035, 0.43 if w > 0 else 0.95, 0.035, 0x5f371d, K) for q in (-1, 1) for w in (-1, 1)]; [S.box(0, y, -0.17, 0.36, 0.07, 0.02, 0x74452a, K) for y in (0.62, 0.82)]; S.pop()
S.box(-4.3, G, Z + 0.35, 1.45, 1.2, 0.55, 0x4a2a16, K, b=0.01); S.box(-4.3, G + 0.68, Z + 0.72, 1.4, 0.06, 0.22, 0xefe6d2, K); [S.box(-4.95 + i * 0.05, G + 0.742, Z + 0.67, 0.022, 0.012, 0.13, DARK, K) for i in range(26) if i % 7 not in (2, 6)]; S.face(-4.3, G + 0.85, Z + 0.63, 1.1, 0.26, 0x7d5030)   # (the piano)
for x, w, h, c in ((-4.3, 0.9, 0.55, 0x9c8a5a), (-2.7, 0.55, 0.7, 0x6f7d5a)): S.box(x, 1.75, Z + 0.03, w, h, 0.04, BRASS, K, b=0.01); S.face(x, 1.81, Z + 0.055, w - 0.12, h - 0.12, c); S.face(x, 1.81, Z + 0.058, w - 0.12, (h - 0.12) * 0.42, mix(c, 0x2b2a18, 0.6))
for x in (-4.2, -1.6, 1.0, 3.4):   # (lamps: a hub, four arms with their chimneys)
    S.rod((x, 2.3, -1.7), (x, 3.0, -1.7), 0.008, IRON, K, 5); S.turn([(0.02, 0), (0.05, 0.03), (0.02, 0.08)], IRON, K, x, 2.26, -1.7, 8)
    for i in range(4): a = PI / 4 + i * PI / 2; p = (x + 0.24 * math.cos(a), 2.28, -1.7 + 0.24 * math.sin(a)); S.rod((x, 2.29, -1.7), p, 0.008, IRON, K, 5); S.turn([(0.03, 0), (0.035, 0.03)], BRASS, K, p[0], 2.28, p[2], 8); S.turn([(0.024, 0), (0.034, 0.045), (0.02, 0.12)], 0xffdf9a, 'glow', p[0], 2.31, p[2], 9)
# --- the livery stable: rough upright boards, a gable, a door on rails, a stall and straw behind it
A0, A1, HA = -10.95, -5.85, 4.3; DA = (-9.6, -7.2, BW, 2.95); S.flat(A0, A1, HA, -0.02, 0x7a4a34, holes=[DA]); S.boards(A0, A1, BW, HA, -0.02, 0x8a4f36, [DA], 0.2, up=True, vary=0.35)
m = (A0 + A1) / 2; S.put([(A0, HA, -0.02), (A1, HA, -0.02), (A1, HA + 0.25, -0.02), (m, HA + 1.75, -0.02), (A0, HA + 0.25, -0.02)], [(0, 1, 2, 3, 4)], 0x7a4a34); S.put([(A0, HA, -0.05), (A1, HA, -0.05), (A1, HA + 0.25, -0.05), (m, HA + 1.75, -0.05), (A0, HA + 0.25, -0.05)], [(4, 3, 2, 1, 0)], PLY)
for i in range(25): x = A0 + 0.1 + i * 0.204; t = HA + 0.25 + 1.5 * (1 - abs(x - m) / 2.55); S.box(x, HA, -0.005, 0.194, t - HA - 0.07, 0.018, mix(0x8a4f36, 0, 0.35 * R.random()))
for s in (-1, 1): S.rod((m, HA + 1.75, 0.02), (m + s * 2.65, HA + 0.19, 0.02), 0.06, 0xd8c8a4, 'matte', 4)
S.box(m, HA + 0.45, 0.02, 0.8, 0.85, 0.03, 0x4a2c1d); [S.box(m, HA + 0.45 + q * 0.8, 0.035, 0.9, 0.07, 0.03, 0xd8c8a4) for q in (0, 1)]; S.rod((m, HA + 1.45, 0.0), (m, HA + 1.45, 0.85), 0.05, 0x5b4a38, 'matte', 6); S.rope([(m, HA + 1.42, 0.75), (m, HA + 0.6, 0.75)], 0.012, 0xc9b07a)
S.box(m, 3.35, 0.03, 3.6, 0.62, 0.05, 0xd8c8a4, b=0.01); S.text('LIVERY  STABLE', m, 3.52, 0.057, 0.28, 0x4a2415, 'matte', 0.02, fat=0.006); S.rod((A0 + 0.1, 3.1, 0.07), (A1 - 0.1, 3.1, 0.07), 0.02, IRON)
S.push(-7.0, BW + 0.02, 0.06); S.boards(-0.2, 1.05, 0, 2.8, 0, 0x7a4430, (), 0.2, up=True, vary=0.3); [S.box(0.42, y, 0.03, 1.25, 0.14, 0.03, 0x9b5a40) for y in (0.15, 1.35, 2.55)]; S.rod((-0.1, 0.25, 0.045), (0.95, 1.38, 0.045), 0.05, 0x9b5a40, 'matte', 4); [S.box(x, 2.75, 0.02, 0.05, 0.3, 0.03, IRON) for x in (0.0, 0.85)]; S.pop()
S.room(A0 + 0.1, A1 - 0.1, 3.05, 2.2, 0x7d5c3c, floor=0xb8935a, ceil=0x5b4028, z=-0.08)
S.box(-8.4, BW, -1.3, 0.09, 1.3, 1.7, 0x6b4a2c, K); [S.box(x, BW + y, -0.62, 1.5, 0.12, 0.05, 0x8a6238, K) for x in (-9.3, -7.55) for y in (0.35, 0.75, 1.12)]
for x, y, z, r in ((-9.7, BW, -1.9, 0.1), (-9.5, BW + 0.42, -1.9, -0.1), (-6.7, BW, -1.8, 0.0)): S.box(x, y, z, 0.95, 0.42, 0.5, STRAW, K, ry=r, b=0.03); [S.box(x + q * 0.25, y - 0.002, z, 0.02, 0.427, 0.506, 0x8a6a30, K, ry=r) for q in (-1, 1)]
for i, x in enumerate((-9.9, -9.2, -7.9)): S.rope([(x + 0.13 * math.cos(a * PI / 6) * (1 if abs(a - 9) > 1 else 0.9), 1.95 + 0.22 * math.sin(a * PI / 6), -2.2) for a in range(-3, 10)], 0.022, 0x5b3018 if i % 2 else 0x3a2415, K, 5)   # (collars on their pegs)
S.rod((-7.0, BW, -2.15), (-6.85, 1.75, -2.2), 0.016, 0x9a7a4a, K); [S.rod((-6.86 + q * 0.05, 1.7, -2.2), (-6.86 + q * 0.06, 2.0, -2.18), 0.006, IRON, K) for q in (-1, 0, 1)]; S.turn([(0.05, 0), (0.07, 0.03), (0.055, 0.17), (0.03, 0.2)], 0xffd98a, 'glow', -8.4, 2.28, -1.2, 10); S.rod((-8.4, 2.48, -1.2), (-8.4, 3.0, -1.2), 0.006, IRON, K); S.turn([(0.08, -0.02), (0.08, 0)], IRON, K, -8.4, 2.28, -1.2, 10)
# --- the sheriff: whitewashed adobe, bars, a star over the door, posters on the board
B0, B1, HB = 4.85, 10.95, 4.9; WB, DB = (7.7, 9.3, 1.15, 2.35), (5.7, 6.75, BW, 2.5); S.flat(B0, B1, HB, -0.02, 0xd8c6a2, holes=[WB, DB])
for x, w, y in ((7.9, 6.2, HB), (7.9, 2.4, HB + 0.35)): S.box(x, y - 0.02, -0.03, w, 0.1 if y > HB else 0.14, 0.3, 0xe6d8b8, b=0.03)
S.box(7.9, HB, -0.03, 2.2, 0.36, 0.14, 0xd8c6a2); [S.rod((5.3 + i * 0.86, 3.45, -0.05), (5.3 + i * 0.86, 3.45, 0.22), 0.07, 0x6b4a2c, 'matte', 9) for i in range(7)]
S.box(7.9, 3.75, 0.02, 3.5, 0.72, 0.05, 0x5f4128, b=0.01); S.text('SHERIFF', 7.9, 3.9, 0.047, 0.4, 0xf0e2bd, 'matte', 0.02, fat=0.01)
def star(x, y, z, r, c=YEL, k='metal'): P = [((r if i % 2 == 0 else r * 0.45) * math.sin(i * PI / 5), (r if i % 2 == 0 else r * 0.45) * math.cos(i * PI / 5)) for i in range(10)]; S.put([(x + a, y + b, z) for a, b in P] + [(x, y, z + r * 0.16)], [((i + 1) % 10, i, 10) for i in range(10)], c, k)
star(6.225, 2.78, 0.0, 0.17)
for x in (DB[0] - 0.05, DB[1] + 0.05): S.box(x, BW, 0.01, 0.13, 2.4, 0.09, 0x6b4a2c, b=0.01)
S.box(6.225, 2.5, 0.01, 1.35, 0.14, 0.1, 0x6b4a2c, b=0.01); S.push(DB[0] + 0.03, BW + 0.01, -0.04, ry=0.85); S.boards(0, 0.98, 0, 2.27, 0, 0x7a5230, (), 0.2, up=True, vary=0.2); [S.box(0.49, y, 0.028, 0.94, 0.12, 0.024, 0x5f3d22) for y in (0.25, 1.1, 1.95)]; S.pop()
S.box(8.5, 1.05, 0.02, 1.9, 0.1, 0.2, 0x6b4a2c, b=0.01); S.box(8.5, 2.35, 0.0, 1.9, 0.14, 0.1, 0x6b4a2c, b=0.01); [S.rod((7.82 + i * 0.17, 1.15, -0.03), (7.82 + i * 0.17, 2.35, -0.03), 0.014, IRON, 'metal', 6) for i in range(9)]; [S.box(8.5, y, -0.03, 1.6, 0.04, 0.02, IRON, 'metal') for y in (1.5, 2.0)]
S.box(10.15, 1.2, 0.01, 1.15, 1.05, 0.03, 0x8a6a48)
for x, y, r, n in ((9.88, 1.3, 0.03, 'DUSTY'), (10.42, 1.32, -0.04, 'SLIM')): S.push(x, y, 0.03, rz=r); S.box(0, 0, 0, 0.42, 0.62, 0.004, 0xe6d3a4); S.text('WANTED', 0, 0.51, 0.003, 0.065, DARK, 'matte', 0.002); S.box(0, 0.2, 0.003, 0.26, 0.27, 0.002, 0xc9b07a); S.push(0, 0.33, 0.005, rx=PI / 2); S.turn([(0.055, 0), (0.001, 0.002)], 0x6b4a2c, 'matte', n=12, close=False); S.pop(); S.box(0, 0.372, 0.005, 0.17, 0.016, 0.002, DARK); S.box(0, 0.385, 0.005, 0.09, 0.05, 0.002, DARK); S.text(n, 0, 0.12, 0.003, 0.04, DARK, 'matte', 0.002); S.text('$ 50', 0, 0.045, 0.003, 0.05, 0x7d241c, 'matte', 0.002); S.pop()
S.room(B0 + 0.1, B1 - 0.1, 2.75, 2.2, 0xc4ad82, floor=0x7a5836, ceil=0x8a6a48, z=-0.08)
S.box(7.3, BW, -1.2, 1.3, 0.76, 0.65, 0x5f371d, K, b=0.01); S.box(7.2, 0.96, -1.15, 0.35, 0.01, 0.28, 0xf0e6cc, K, ry=0.2); S.turn([(0.05, 0), (0.03, 0.05), (0.03, 0.1), (0.05, 0.12)], BRASS, K, 7.75, 0.96, -1.2, 10); S.turn([(0.045, 0.12), (0.055, 0.17), (0.025, 0.26)], 0xffdf9a, 'glow', 7.75, 0.96, -1.2, 10)
[S.rod((8.6 + i * 0.13, BW, -1.45), (8.6 + i * 0.13, 2.7, -1.45), 0.013, IRON, K, 5) for i in range(17)]; [S.box(9.65, y, -1.45, 2.15, 0.05, 0.03, IRON, K) for y in (0.6, 1.6, 2.5)]; S.box(9.7, 0.62, -2.0, 1.7, 0.1, 0.5, 0x8a8a72, K); S.rope([(8.2, 1.95, -2.24), (8.2, 1.75, -2.24)], 0.005, IRON, K); S.rope([(8.2 + 0.07 * math.sin(a), 1.7 + 0.07 * math.cos(a), -2.24) for a in [i * PI / 6 for i in range(13)]], 0.006, IRON, K, 4)
S.pendant(7.9, 2.3, -1.2, 2.75, IRON, 0.13)
S.pop()
for x in (-10.0, -6.8, 5.6, 10.0): S.prop(x, 4.2, F - 0.1, 3.6)
for x in (-4.6, -0.5, 3.6): S.prop(x, 5.9, F - 0.1, 4.7)
# --- on the boardwalk and before it: a bench, barrels, sacks, the rail with its trough, a lantern each side of the doors
def barrel(x, z, y=0.012, h=0.89, c=0x7a4f2b, lid=True):
    P = [(0.25, 0), (0.285, h * 0.25), (0.3, h * 0.5), (0.285, h * 0.75), (0.26, h - 0.012)]; n = 20; vs = [(r * math.cos(2 * PI * i / n), q, r * math.sin(2 * PI * i / n)) for r, q in P for i in range(n)]
    S.push(x, y, z); S.put(vs, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(4) for i in range(n)], [mix(c, 0x2f1c0d, 0.4 * ((i * 7) % 5) / 5) for j in range(4) for i in range(n)])
    S.turn([(0.262, h - 0.02), (0.262, h), (0.24, h), (0.238, h - 0.004)], c, 'matte', n=n, close=False); S.turn([(0.24, h - 0.004), (0.001, h - 0.0035)], mix(c, 0xd8b078, 0.35), 'matte', n=n, close=False)
    for a, b, q in ((0.258, 0.268, 0.03), (0.285, 0.29, 0.2), (0.29, 0.285, 0.62), (0.27, 0.264, 0.81)): S.turn([(a + 0.005, q * h / 0.89), (b + 0.005, q * h / 0.89 + 0.045)], IRON, 'metal', n=n, close=False)
    S.pop()
barrel(0.1, 2.52, h=0.78); barrel(3.12, 3.5, h=0.78); barrel(-5.25, -0.75, BW); barrel(-4.6, -0.95, BW, 0.8, 0x6b4426); barrel(4.95, 0.42)
S.push(8.6, BW, -1.15); S.box(0, 0.42, 0, 1.6, 0.05, 0.36, 0x75593b, b=0.01); [S.box(q * 0.68, 0, 0, 0.07, 0.42, 0.32, 0x6b553c) for q in (-1, 1)]; [S.box(0, 0.6 + 0.17 * j, -0.17, 1.6, 0.12, 0.03, 0x75593b, rx=-0.12) for j in (0, 1)]; [S.box(q * 0.7, 0.42, -0.16, 0.06, 0.48, 0.05, 0x6b553c, rx=-0.12) for q in (-1, 1)]; S.pop()
for x, y, z in ((-6.35, BW, -0.6), (-6.05, BW, -0.95), (-6.25, BW + 0.3, -0.78)): S.push(x, y, z, R.uniform(-0.5, 0.5)); S.box(0, 0, 0, 0.5, 0.31, 0.33, 0xc4ab7c, b=0.09); S.box(0, 0.12, 0.168, 0.22, 0.09, 0.003, 0x6b4426); S.pop()
for x in (-2.38, -0.62): S.rod((x, 2.45, F + 0.04), (x, 2.45, F + 0.22), 0.01, IRON); S.turn([(0.055, 0), (0.06, 0.02), (0.03, 0.03)], IRON, 'metal', x, 2.13, F + 0.22, 10); S.turn([(0.03, 0.03), (0.05, 0.08), (0.03, 0.2)], 0xffdc92, 'glow', x, 2.13, F + 0.22, 10); S.turn([(0.055, 0.2), (0.02, 0.27), (0.008, 0.32)], IRON, 'metal', x, 2.13, F + 0.22, 10)
for x in (-5.35, -3.05): S.box(x, 0, 0.42, 0.11, 1.08, 0.11, 0x6b553c, b=0.012)
S.rod((-5.6, 1.0, 0.42), (-2.8, 1.0, 0.42), 0.045, 0x8a6f50, 'matte', 9)
S.push(-4.2, 0.012, 0.95); S.box(0, 0.06, 0, 1.75, 0.03, 0.42, 0x6b553c); [S.box(0, 0.06, q * 0.215, 1.8, 0.4, 0.04, 0x7a6247, b=0.006) for q in (-1, 1)]; [S.box(q * 0.88, 0.06, 0, 0.04, 0.4, 0.42, 0x7a6247) for q in (-1, 1)]; S.box(0, 0.37, 0, 1.71, 0.006, 0.39, 0x5f7f86, 'glass'); [S.box(q * 0.6, 0, 0, 0.1, 0.06, 0.5, 0x5b4a38) for q in (-1, 1)]; S.pop()
S.box(-2.76, 0.012, 3.58, 0.5, 0.78, 0.44, 0xa07c4c, b=0.006); [S.box(-2.76, y, 3.808, 0.5, 0.09, 0.014, 0x86643a) for y in (0.03, 0.36, 0.69)]; S.text('DRY  GOODS', -2.76, 0.54, 3.802, 0.045, DARK, 'matte', 0.002); S.box(-2.98, 0.012, 3.0, 0.42, 0.34, 0.4, 0x8f6d42, ry=0.4, b=0.006)
def wheel(x, y, z, r, hub=0.1, n=14):
    S.push(x, y, z, rx=PI / 2); m = 32; w = 0.026
    for a, b, c, k in ((r - 0.075, r - 0.012, YEL, 'satin'), (r - 0.012, r, IRON, 'metal')): S.put([(q * math.cos(2 * PI * i / m), h, q * math.sin(2 * PI * i / m)) for q, h in ((a, -w), (b, -w), (b, w), (a, w)) for i in range(m)], [(j * m + i, ((j + 1) % 4) * m + i, ((j + 1) % 4) * m + (i + 1) % m, j * m + (i + 1) % m) for j in range(4) for i in range(m)], c, k)
    for i in range(n): a = 2 * PI * (i + 0.5) / n; S.rod((0.05 * math.cos(a), 0, 0.05 * math.sin(a)), ((r - 0.06) * math.cos(a), 0, (r - 0.06) * math.sin(a)), 0.021, YEL, 'satin', 6, r2=0.016)
    S.turn([(0.06, -0.1), (0.085, -0.05), (0.085, 0.05), (0.06, 0.1), (0.05, 0.11)], YEL, 'satin', n=16); [S.turn([(0.088, q), (0.088, q + 0.018)], IRON, 'metal', n=16) for q in (-0.06, 0.042)]; S.turn([(0.03, 0.11), (0.03, 0.15)], IRON, 'metal', n=6); S.pop()
# --- the coach: gold and red, on its two leather straps, trunks on the roof
CX, CZ = 1.98, 0.8; AR, AF = 1.0, 3.15
for x, r in ((AR, 0.74), (AF, 0.55)):
    for z in (CZ - 0.72, CZ + 0.72): wheel(x, r + 0.012, z, r)
    S.rod((x, r + 0.012, CZ - 0.72), (x, r + 0.012, CZ + 0.72), 0.035, IRON); S.box(x, r + 0.05, CZ, 0.12, 0.1, 1.15, YEL, 'satin', b=0.01); [S.box(x, r + 0.14, CZ + q * 0.45, 0.1, 0.95 - r + 0.12, 0.07, YEL, 'satin', b=0.01) for q in (-1, 1)]
S.box((AR + AF) / 2, 0.62, CZ, AF - AR, 0.09, 0.09, YEL, 'satin'); [S.rope([(AR - 0.05, 1.12, CZ + q * 0.45)] + [(AR + (AF - AR) * i / 10, 1.12 - 0.27 * math.sin(PI * i / 10), CZ + q * 0.45) for i in range(1, 10)] + [(AF + 0.05, 1.12, CZ + q * 0.45)], 0.03, 0x3a2415, 'matte', 6) for q in (-1, 1)]
S.rod((AF, 0.55, CZ), (AF + 2.6, 0.3, CZ), 0.04, YEL, 'satin', 8); S.box(AF + 2.2, 0.3, CZ, 0.05, 0.06, 0.9, YEL, 'satin', b=0.008); S.rod((AF + 2.55, 0.012, CZ), (AF + 2.55, 0.32, CZ), 0.03, 0x75593b, 'matte', 6)
def body(z, side):   # (the side: an egg cut flat on top; along: x - CX from -0.95 to 0.95)
    n = 14; return [(CX - 0.92 + 1.84 * i / n, 0.86 + 0.3 * abs(2 * i / n - 1) ** 2.4, z) for i in range(n + 1)] + [(CX + 0.98, 1.6, z), (CX + 0.93, 2.23, z), (CX - 0.93, 2.23, z), (CX - 0.98, 1.6, z)]
A, B = body(CZ + 0.58, 1), body(CZ - 0.58, -1); n = len(A); S.put(A + B, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], RED, 'satin')
for s in (1, -1):
    S.push(CX, 0, CZ + s * 0.582, ry=0 if s > 0 else PI)
    for x, w in ((-0.62, 0.4), (0.0, 0.44), (0.62, 0.4)): S.box(x, 1.56, 0.0, w, 0.5, 0.012, DARK, 'matte'); S.pane(x - w / 2, x + w / 2, 1.56, 2.06, 0.006, YEL, (1, 1), 0.035, 'satin'); abs(x) > 0.1 and S.cloth(x - w / 2 + 0.02, x + w / 2 - 0.02, 1.8, 2.05, 0.022, 0x5b3a22, 4, 0.008)
    S.box(0.0, 0.93, 0.004, 0.52, 1.18, 0.02, 0x8f2c22, 'satin', b=0.006); S.box(0.0, 1.03, 0.016, 0.4, 0.42, 0.006, 0x9c3528, 'satin', b=0.004); S.box(0.0, 1.55, 0.012, 0.44, 0.52, 0.012, DARK, 'matte'); S.pane(-0.22, 0.22, 1.56, 2.06, 0.02, YEL, (1, 1), 0.035, 'satin'); S.rod((0.2, 1.42, 0.03), (0.13, 1.42, 0.03), 0.011, BRASS)
    for x in (-0.62, 0.62): S.rope([(x - 0.17, 1.42, 0.008), (x - 0.1, 1.24, 0.008), (x, 1.3, 0.008), (x + 0.1, 1.24, 0.008), (x + 0.17, 1.42, 0.008), (x, 1.47, 0.008), (x - 0.17, 1.42, 0.008)], 0.006, YEL, 'satin', 4)
    S.box(0, 2.09, 0.012, 1.9, 0.11, 0.02, YEL, 'satin', b=0.004); S.text('OVERLAND  STAGE  LINE', 0, 2.115, 0.024, 0.058, RED, 'satin', 0.004); S.box(0, 0.72, 0.1, 0.3, 0.025, 0.16, IRON, 'metal', b=0.004); [S.rod((q * 0.13, 0.73, 0.04), (q * 0.13, 0.95, -0.01), 0.008, IRON) for q in (-1, 1)]
    S.pop(); z = CZ + s * 0.66; S.box(CX + 0.86, 1.62, z, 0.12, 0.2, 0.12, BRASS, 'metal', b=0.01); S.box(CX + 0.86, 1.65, z + s * 0.062, 0.08, 0.13, 0.006, 0xffdc92, 'glow'); S.turn([(0.05, 0), (0.03, 0.04), (0.015, 0.09)], BRASS, 'metal', CX + 0.86, 1.82, z, 8)
S.box(CX, 2.22, CZ, 1.98, 0.05, 1.24, 0x4a2415, 'satin', b=0.015); [S.rod((CX - 0.9, 2.43, CZ + q * 0.55), (CX + 0.75, 2.43, CZ + q * 0.55), 0.012, IRON) for q in (-1, 1)]; [S.rod((CX - 0.9 + i * 0.55, 2.26, CZ + q * 0.55), (CX - 0.9 + i * 0.55, 2.43, CZ + q * 0.55), 0.01, IRON) for i in range(4) for q in (-1, 1)]
for x, z, w, h, d, c in ((CX - 0.45, CZ - 0.12, 0.75, 0.36, 0.5, 0x6b4426), (CX + 0.3, CZ + 0.1, 0.55, 0.3, 0.6, 0x3f4f3a)): S.box(x, 2.27, z, w, h, d, c, 'satin', b=0.02); [S.box(x + q * w * 0.28, 2.268, z, 0.05, h + 0.008, d + 0.008, 0x2f1c0d) for q in (-1, 1)]; S.box(x, 2.27 + h * 0.55, z + d / 2 + 0.005, 0.08, 0.09, 0.012, BRASS, 'metal')
S.push(CX + 1.13, 1.5, CZ); S.box(0.1, 0, 0, 0.5, 0.06, 1.05, 0x5b1f18, 'satin', b=0.01); S.box(0.35, -0.42, 0, 0.05, 0.62, 1.05, RED, 'satin', rz=-0.35, b=0.008); S.box(0.0, 0.06, 0, 0.36, 0.13, 1.0, 0x3a2415, b=0.04); S.box(-0.17, 0.12, 0, 0.09, 0.42, 1.0, 0x3a2415, b=0.03); [S.rope([(0.15, 0.06, q * 0.52), (0.15, 0.3, q * 0.52), (-0.15, 0.36, q * 0.52)], 0.012, IRON) for q in (-1, 1)]; S.rope([(0.3, 0.1, 0.44), (0.42, 0.9, 0.5), (0.5, 1.35, 0.5)], 0.01, 0x5b3a22); S.pop()
S.box(CX - 1.17, 1.02, CZ, 0.42, 0.72, 1.0, 0x3a2415, b=0.06); [S.box(CX - 1.17, 1.01, CZ + q * 0.3, 0.432, 0.74, 0.05, 0x5b3a22, b=0.004) for q in (-1, 1)]
S.box(0.88, 0.012, 2.43, 0.5, 0.42, 0.3, 0x8a6238, b=0.006); S.box(0.88, 0.43, 2.43, 0.52, 0.02, 0.32, 0x75593b, b=0.004); [S.box(0.88 + q * 0.22, 0.02, 2.43, 0.03, 0.42, 0.31, IRON, 'metal') for q in (-1, 1)]
# the tall glass on the barrel, a second one, a plate of biscuits
def glass(x, y, z): S.turn([(0.028, 0), (0.03, 0.01), (0.035, 0.15), (0.0335, 0.15), (0.0285, 0.014)], 0xd5e2e4, 'glass', x, y, z, 18, close=False); S.turn([(0.0285, 0.014), (0.001, 0.0142)], 0xd5e2e4, 'glass', x, y, z, 14, close=False); S.turn([(0.001, 0), (0.028, 0.0005)], 0xb9c8ca, 'glass', x, y, z, 14, close=False)
T = 0.012 + 0.777; glass(0.225, T, 2.5); S.turn([(0.05, 0), (0.085, 0.012), (0.08, 0.014), (0.05, 0.004)], 0xe9e4da, 'satin', 3.2, T, 3.58, 18); [S.turn([(0.03, 0), (0.032, 0.012), (0.02, 0.018)], 0xc88a45, 'matte', 3.2 + dx, T + 0.006 + dy, 3.58 + dz, 10) for dx, dy, dz in ((0.02, 0, 0.015), (-0.025, 0, -0.01), (0.0, 0.015, 0.0))]
# --- his: the milk jug (white enamel, blue rim), the glass he lifts, his watch, the wrench for the hub
S.part('Jug'); S.push(0.09, -0.086, 0); S.turn([(0.055, 0), (0.066, 0.008), (0.07, 0.06), (0.05, 0.135), (0.054, 0.18), (0.05, 0.18), (0.046, 0.14), (0.062, 0.06), (0.055, 0.02)], 0xf4f1e8, 'satin', n=22, close=False); S.turn([(0.001, 0), (0.055, 0.0005)], 0xf4f1e8, 'satin', n=22, close=False); S.turn([(0.05, 0.148), (0.001, 0.149)], 0xf8f5ec, 'satin', n=18, close=False); S.turn([(0.0555, 0.174), (0.0555, 0.184)], 0x2f4f7d, 'satin', n=22, close=False)
S.both([(0.045, 0.183, -0.022), (0.062, 0.191, 0), (0.045, 0.183, 0.022), (0.046, 0.14, 0)], [(0, 1, 3), (1, 2, 3)], 0xf4f1e8, 'satin'); S.rope([(-0.05, 0.16, 0), (-0.085, 0.158, 0), (-0.094, 0.12, 0), (-0.092, 0.06, 0), (-0.064, 0.04, 0)], 0.008, 0x2f4f7d, 'satin', 8); S.pop()
S.part('Toast'); glass(0, -0.075, 0); S.turn([(0.029, -0.06), (0.033, 0.055), (0.001, 0.0555)], 0xf6f3ea, 'satin', n=16)
S.part('Watch'); S.push(0.045, 0, 0); S.turn([(0.02, -0.008), (0.027, -0.004), (0.027, 0.004), (0.022, 0.0075)], YEL, 'metal', n=22); S.turn([(0.022, 0.0078), (0.001, 0.008)], 0xf4efdc, 'satin', n=18, close=False); S.box(0, 0.0082, -0.006, 0.0025, 0.0006, 0.014, DARK); S.box(0.001, 0.0082, -0.004, 0.002, 0.0006, 0.01, DARK); S.pop(); S.rope([(0.018, 0, 0), (0.0, 0.0, 0.0), (-0.03, -0.004, 0.012), (-0.07, -0.005, 0.0), (-0.11, -0.005, 0.02)], 0.0028, YEL, 'metal', 5)
S.part('Wrench'); S.box(0.13, -0.006, 0, 0.38, 0.026, 0.012, IRON, 'metal', b=0.003); S.box(0.338, 0.02, 0, 0.06, 0.018, 0.02, IRON, 'metal', b=0.003); S.box(0.338, -0.052, 0, 0.06, 0.02, 0.02, IRON, 'metal', b=0.003); S.box(0.318, -0.05, 0, 0.022, 0.085, 0.018, IRON, 'metal', b=0.003); S.box(-0.02, -0.01, 0, 0.13, 0.034, 0.022, 0x6b4426, 'matte', b=0.006)
S.export('set-saloon')
