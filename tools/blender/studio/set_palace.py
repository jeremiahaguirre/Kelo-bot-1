"""The picture palace of "Midnight on Sunset" (js/lastudio.js LA_SETS.boulevard_heist), a front of the backlot 22 m wide: marquee with its lamps, box office, four pairs of
doors, the foyer behind them, posters and an exit in each wing. blender -b -P tools/blender/studio/set_palace.py
Real sizes: marquee 10.4 wide, its underside 3.35 up, doors 2.3 high, box office 1.5 across with its shelf at 1.05, poster cases for one-sheets (0.69 x 1.04), film can 385
across (a 2,000 ft reel). He sees the lamps flicker (mark 0), reads the courier's tag on the film trunk (mark 1), has the reel (mark 2)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street, mix, PI, PLY
S = Street(9); R = S.R
STONE, STONE2, PLUM, GOLD, BRASS, RED, WHITE, DARK, STEEL, TEAL, WARM = 0xcfc3ae, 0xb9ab93, 0x3a2350, 0xd9ac4c, 0xc99a42, 0x8c1c22, 0xf4ecd8, 0x1c1a20, 0xb9bec4, 0x1f5a5e, 0xffe2a6
WF, LZ = -0.4, -2.3   # (the wings' face, the doors' plane)
S.lamps = [(x, 2.7, LZ - 1.1, 0.7, 1.7, True) for x in (-3.4, 0, 3.4)] + [(x, 2.0, LZ - 1.6, 0.35, 1.2, False) for x in (-4.6, 4.6)]
# --- the ground: terrazzo under the marquee in a fan of colours, slabs before the wings, the red carpet
S.paving(-10.95, -5.25, WF, 4.75, (0xa9a196, 0x9c9488)); S.paving(5.25, 10.95, WF, 4.75, (0xa9a196, 0x9c9488)); S.paving(-5.25, 5.25, 2.2, 4.75, (0xa9a196, 0x9c9488))
S.box(0, -0.03, (LZ - 0.1 + 2.2) / 2, 10.5, 0.038, 2.3 - LZ, 0x6f5a4c)
for i in range(16):
    for j in range(7): x0, x1 = -5.25 + i * 0.65625, -5.25 + (i + 1) * 0.65625; z0, z1 = LZ - 0.1 + j * 0.657, LZ - 0.1 + (j + 1) * 0.657; S.quad((x0 + 0.006, 0.012, z1 - 0.006), (x1 - 0.006, 0.012, z1 - 0.006), (x1 - 0.006, 0.012, z0 + 0.006), (x0 + 0.006, 0.012, z0 + 0.006), mix((0x7d2f33, 0xcdb98f, 0x2f4f55)[(abs(2 * i - 15) // 2 + j) % 3], 0x5a5048, 0.12 * R.random()), 'satin')
S.box(0.0, 0.0, 1.75, 2.3, 0.021, 5.6, 0x9c1b22); [S.box(q * 1.09, 0.021, 1.75, 0.03, 0.002, 5.5, GOLD) for q in (-1, 1)]
# --- the wings: stone in courses, fluted piers, two poster cases and an exit in each
H = 7.4
for s in (-1, 1):
    a, b = (-10.95, -5.2) if s < 0 else (5.2, 10.95); ex = s * 9.75; hole = (ex - 0.55, ex + 0.55, 0.03, 2.35); win = [(s * c - 0.5, s * c + 0.5, 4.3, 6.1) for c in (6.6, 8.1, 9.6)]
    S.flat(a, b, H, WF, STONE, holes=[hole] + win)
    for j in range(12):
        y = 0.55 + j * 0.56 + 0.0
        for x0, x1 in ((a, b),):
            n = 6; off = 0.5 * (j % 2)
            for i in range(-1, n + 1):
                p, q = a + (i + off) * (b - a) / n, a + (i + 1 + off) * (b - a) / n; p, q = max(a, p), min(b, q)
                if q - p < 0.05 or any(o[0] < q and p < o[1] and o[2] < y + 0.56 and y < o[3] for o in [hole] + win): continue
                S.quad((p + 0.008, y + 0.008, WF + 0.004), (q - 0.008, y + 0.008, WF + 0.004), (q - 0.008, y + 0.552, WF + 0.004), (p + 0.008, y + 0.552, WF + 0.004), mix(STONE, STONE2, R.random()))
    [S.box((p + q) / 2, 0, WF + 0.03, q - p, 0.55, 0.06, 0x39313a, 'satin', b=0.01) for p, q in ((a, hole[0] - 0.08), (hole[1] + 0.08, b))]
    for x in (a + 0.22, b - 0.22): S.box(x, 0.55, WF + 0.06, 0.4, H - 0.55, 0.12, STONE2, b=0.02); [S.box(x + q * 0.11, 0.8, WF + 0.125, 0.055, H - 1.4, 0.03, STONE, b=0.012) for q in (-1, 0, 1)]
    for p, q, y0, y1 in win: S.dead(p, q, y0, y1, WF, 0x4a3a2a, 0x6b2f45, (2, 4), sill=STONE2, room=0x1d1822); S.box((p + q) / 2, y1 + 0.03, WF + 0.05, 1.2, 0.18, 0.1, GOLD, 'satin', b=0.02); [S.box((p + q) / 2 + d * 0.17, y1 + 0.22, WF + 0.03, 0.13, 0.36 - abs(d) * 0.09, 0.06, STONE2, b=0.015) for d in (-2, -1, 0, 1, 2)]
    for y, h, d in ((3.55, 0.12, 0.14), (3.72, 0.05, 0.1), (H - 0.45, 0.1, 0.12), (H - 0.02, 0.16, 0.3)): S.box((a + b) / 2, y, WF + d / 2 - 0.02, b - a + 0.04, h, d, STONE2 if y > 3.6 else GOLD, 'satin', b=0.015)
    n = 15; [S.put([(a + (b - a) * i / n, H - 0.33, WF + 0.02), (a + (b - a) * (i + 1) / n, H - 0.33, WF + 0.02), (a + (b - a) * (i + 0.5) / n, H - 0.06, WF + 0.02), (a + (b - a) * (i + 0.5) / n, H - 0.24, WF + 0.07)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], GOLD if i % 2 else TEAL, 'satin') for i in range(n)]
    # the exit: a steel door, its lit sign
    S.box(ex, 0.03, WF - 0.06, 1.08, 2.3, 0.04, 0x5a2a34, 'satin', b=0.006); [S.box(ex, y, WF - 0.035, 0.8, h, 0.014, 0x6d3541, 'satin', b=0.006) for y, h in ((0.25, 0.65), (1.25, 0.85))]; S.box(ex, 1.02, WF - 0.02, 0.86, 0.06, 0.05, STEEL, 'metal', b=0.012); [S.box(ex + q * 0.6, 0, WF + 0.02, 0.1, 2.43, 0.1, 0x39313a, 'satin', b=0.01) for q in (-1, 1)]; S.box(ex, 2.35, WF + 0.02, 1.3, 0.1, 0.1, 0x39313a, 'satin', b=0.01); S.rod((ex + 0.35, 1.13, WF - 0.02), (ex + 0.35, 1.18, WF - 0.02), 0.028, STEEL)
    S.box(ex, 2.55, WF + 0.08, 0.7, 0.3, 0.16, DARK, 'satin', b=0.015); S.text('EXIT', ex, 2.62, WF + 0.162, 0.16, 0xff5a3c, 'glow', 0.004, fat=0.004)
    # the cases: brass frame, a lamp in its head, a one-sheet of the house's films
    for x, t, u, c1, c2, c3 in (((-6.35, 'MIDNIGHT', 'ON SUNSET', 0x1e1b4b, 0xc084fc, 0xf4d98a), (-7.95, 'THE LAST', 'ORCHARD', 0x8a3b1c, 0xffb45a, 0xffe9c4)) if s < 0 else ((6.35, 'STARLIGHT', 'RUN', 0x0b1b33, 0x38bdf8, 0xf1f5f9), (7.95, 'MIDNIGHT', 'EXPRESS WEST', 0x16324f, 0xd98a4a, 0xf7d774))):
        S.box(x, 0.85, WF + 0.06, 1.0, 1.75, 0.12, BRASS, 'metal', b=0.015); S.box(x, 0.93, WF + 0.121, 0.86, 1.42, 0.006, DARK); S.box(x, 2.4, WF + 0.12, 0.86, 0.1, 0.06, WARM, 'glow'); S.push(x, 0.99, WF + 0.126)
        S.sheet(-0.38, 0.38, 0, 1.3, 0, lambda X, Y, Z, c1=c1, c2=c2, y0=0.99: mix(c1, c2, max(0, min(1, 1.1 - abs((Y - y0) - 0.55) * 2.2)) * 0.8), 2, 8, 'satin'); S.push(0.1, 0.72, 0.002, rx=PI / 2); S.turn([(0.17, 0), (0.001, 0.001)], c3, 'satin', n=20, close=False); S.pop()
        if x < -7 or x > 7: S.ridge(-0.38, 0.38, 0.32, lambda X, x=x: 0.5 + 0.06 * math.sin((X - x) * 14) + 0.05 * math.sin((X - x) * 5), 0.003, mix(c1, 0, 0.5), 14, 'satin')
        else: [S.box(-0.33 + i * 0.075, 0.3, 0.003, 0.066, 0.16 + 0.055 * ((i * 5) % 4), 0.002, mix(c1, 0, 0.55), 'satin') for i in range(10)]
        S.box(0, 0.36, 0.006, 0.05, 0.24, 0.003, DARK, 'satin'); S.turn([(0.001, 0), (0.04, 0.02), (0.001, 0.08)], DARK, 'satin', 0, 0.6, 0.006, 8); S.box(0, 0.655, 0.008, 0.13, 0.015, 0.003, DARK, 'satin'); S.box(0, 0.665, 0.008, 0.07, 0.05, 0.003, DARK, 'satin')
        S.text(t, 0, 0.2, 0.004, 0.09, c3, 'satin', 0.002); S.text(u, 0, 0.09, 0.004, 0.068, c3, 'satin', 0.002); S.text('STARRING  KELO-1', 0, 1.2, 0.004, 0.036, c3, 'satin', 0.002); S.pop()
# --- the middle: a tower in steps, fins of light, the name, a sun of gold over it
S.flat(-5.2, 5.2, 9.0, WF, STONE, holes=[(-5.2, 5.2, 0, 3.4)])
for x, h, w, d in ((0, 8.98, 5.8, 0.18), (0, 9.02, 3.2, 0.32)): S.box(x, 4.6, WF + d / 2, w, h - 4.6 + (0.45 if w < 4 else 0.0), d, mix(STONE, STONE2, 0.35 if w < 4 else 0.7), b=0.03)
for s in (-1, 1):
    for i, (x, h) in enumerate(((2.1, 8.6), (2.5, 8.15), (3.4, 7.7), (3.85, 7.25), (4.3, 6.8), (4.75, 6.35))): S.box(s * x, 4.6, WF + 0.24, 0.16, h - 4.6, 0.3, PLUM if i % 2 else GOLD, 'satin', b=0.03); S.box(s * (x + 0.16), 4.7, WF + (0.2 if x < 2.9 else 0.02), 0.035, h - 5.0, 0.03, 0xc7a2ff, 'glow')
S.box(0, 5.35, WF + 0.4, 3.6, 0.95, 0.16, PLUM, 'satin', b=0.03); [S.box(0, y, WF + 0.42, 3.72, 0.05, 0.2, GOLD, 'satin', b=0.012) for y in (5.31, 6.29)]; S.text('PALACE', 0, 5.56, WF + 0.482, 0.52, 0xffd98a, 'glow', 0.03, fat=0.008)
for i in range(13): a = PI * (i + 0.5) / 13; S.push(0, 6.75, WF + 0.33, rz=a - PI / 2); S.box(0, 0.42, 0, 0.13, 1.25 - 0.35 * (i % 2), 0.05, (GOLD, TEAL)[i % 2], 'satin', b=0.015); S.pop()
S.push(0, 6.75, WF + 0.33, rx=PI / 2); S.turn([(0.42, 0), (0.42, 0.05), (0.34, 0.09)], GOLD, 'satin', n=28); S.turn([(0.3, 0.092), (0.001, 0.1)], WARM, 'glow', n=24, close=False); S.pop(); S.box(0, 6.42, WF + 0.36, 3.0, 0.33, 0.1, STONE2, b=0.02)
for i in range(7): S.box(-1.35 + i * 0.45, 9.45, WF + 0.16, 0.2, 0.28 + 0.14 * (3 - abs(i - 3)), 0.2, GOLD if i % 2 else STONE2, 'satin', b=0.03)
S.box(0, 8.96, WF - 0.02, 10.5, 0.12, 0.3, STONE2, b=0.02)
# --- the marquee: a white board on three sides with its letters, rows of bulbs, a ceiling of lamps
MX, MZ, Y0, Y1 = 5.2, 1.3, 3.35, 4.62
S.box(0, Y0, (WF + MZ) / 2, 2 * MX, 0.1, MZ - WF, 0x5a4330, 'satin'); S.box(0, Y1 - 0.06, (WF + MZ) / 2, 2 * MX + 0.1, 0.1, MZ - WF + 0.05, PLUM, 'satin', b=0.02)
S.box(0, Y0 + 0.02, MZ - 0.05, 2 * MX, Y1 - Y0 - 0.05, 0.1, PLUM, 'satin'); [S.box(q * (MX - 0.05), Y0 + 0.02, (WF + MZ) / 2, 0.1, Y1 - Y0 - 0.05, MZ - WF, PLUM, 'satin') for q in (-1, 1)]
S.box(0, Y0 + 0.24, MZ + 0.005, 2 * MX - 0.5, 0.82, 0.012, 0xe9dcbc, 'glow'); [S.box(0, Y0 + 0.62, MZ + 0.013, 2 * MX - 0.5, 0.012, 0.004, 0x8d8674)]; [S.box(q * (MX + 0.002), Y0 + 0.24, 0.45, 0.012, 0.82, 1.35, 0xe9dcbc, 'glow') for q in (-1, 1)]
S.text('MIDNIGHT  ON  SUNSET', 0, Y0 + 0.69, MZ + 0.014, 0.28, 0x9c1b22, 'satin', 0.014); S.text("PREMIERE  TONIGHT  8  O'CLOCK", 0, Y0 + 0.31, MZ + 0.014, 0.21, DARK, 'satin', 0.014)
for q in (-1, 1): S.push(q * (MX + 0.01), 0, 0.45, ry=q * PI / 2); S.text('PREMIERE', 0, Y0 + 0.69, 0, 0.17, 0x9c1b22, 'satin', 0.01); S.text('TONIGHT', 0, Y0 + 0.36, 0, 0.17, DARK, 'satin', 0.01); S.pop()
rim = [(-MX + 0.13 + i * (2 * MX - 0.26) / 43, y, MZ + 0.012, 0) for i in range(44) for y in (Y0 + 0.11, Y1 - 0.2)] + [(q * (MX + 0.012), y, WF + 0.25 + i * 0.235, q) for q in (-1, 1) for i in range(7) for y in (Y0 + 0.11, Y1 - 0.2)]
def bulb(p, c, k): x, y, z, q = p; S.push(x, y, z, *((0, PI / 2, 0) if not q else (0, 0, -q * PI / 2))); S.turn([(0.02, 0), (0.034, 0.024), (0.022, 0.05), (0.001, 0.058)], c, k, n=7, close=False); S.pop()
for i, p in enumerate(rim): x, y, z, q = p; S.push(x, y, z, *((0, PI / 2, 0) if not q else (0, 0, -q * PI / 2))); S.turn([(0.045, -0.01), (0.045, 0.004), (0.024, 0.005)], BRASS, 'metal', n=8, close=False); S.pop()
for i in range(15):
    for j in range(4): x, z = -4.55 + i * 0.65, WF + 0.28 + j * 0.4; S.push(x, Y0, z, rx=PI); S.turn([(0.1, 0), (0.1, 0.012), (0.05, 0.02)], GOLD, 'satin', n=10); S.turn([(0.036, 0.018), (0.046, 0.045), (0.024, 0.085), (0.001, 0.09)], 0xffe9bd, 'glow', n=8, close=False); S.pop()
for x in (-3.6, 3.6): S.rod((x, 6.1, WF + 0.05), (x, Y1, MZ - 0.25), 0.022, STEEL)
# --- the lobby under it: side walls of plum and gold, doors of brass and glass, transoms, the box office
for s in (-1, 1):
    S.push(s * 5.2, 0, (LZ + WF) / 2, ry=-s * PI / 2); w = WF - LZ; S.box(0, 0, -0.02, w, 3.38, 0.04, PLUM, 'satin'); S.box(0, 0, 0.012, w, 0.5, 0.03, 0x39313a, 'satin'); [S.box(q * 0.62, 0.62, 0.012, 0.08, 2.55, 0.03, GOLD, 'satin', b=0.01) for q in (-1, 1)]; S.box(0, 0.8, 0.012, 0.92, 1.55, 0.04, BRASS, 'metal', b=0.012); S.box(0, 0.86, 0.034, 0.8, 1.43, 0.003, 0x1e1b4b); S.text('COMING', 0, 1.9, 0.037, 0.12, GOLD, 'satin', 0.002); S.text('SOON', 0, 1.7, 0.037, 0.12, GOLD, 'satin', 0.002); S.box(0, 1.0, 0.036, 0.6, 0.55, 0.002, 0xc084fc); S.box(0, 1.04, 0.0375, 0.6, 0.2, 0.002, 0x14122e); S.box(0, 2.5, 0.08, 0.3, 0.3, 0.12, BRASS, 'metal', b=0.03); S.box(0, 2.53, 0.142, 0.2, 0.24, 0.01, WARM, 'glow'); S.pop()
S.flat(-5.2, 5.2, 3.38, LZ, PLUM, holes=[(-4.95, 4.95, 0.02, 3.05)]); S.box(0, 3.36, (LZ + WF) / 2 - 0.05, 10.4, 0.03, WF - LZ + 0.15, 0xe2cf9f, 'satin'); S.box(0, 3.05, LZ + 0.02, 10.0, 0.1, 0.06, GOLD, 'satin', b=0.012)
D = [-4.95 + i * 9.9 / 4 for i in range(5)]
for i in range(5): S.box(D[i], 0, LZ + 0.01, 0.22 if 0 < i < 4 else 0.12, 3.06, 0.14, BRASS, 'metal', b=0.015)
for i in range(4):
    a, b = D[i] + (0.11 if i else 0.06), D[i + 1] - (0.11 if i < 3 else 0.06); m = (a + b) / 2; S.glazed(a, b, 2.38, 3.05, LZ, BRASS, (6, 1), 0.05, 'metal')
    for q in (0, 1):
        x0, x1 = (a, m) if not q else (m, b); w = x1 - x0; hx, s = (x0, 1) if not q else (x1, -1); open_ = 0.55 if (i, q) in ((1, 0), (2, 1)) else 0.0
        S.push(hx, 0.022, LZ, ry=s * open_); [S.box(s * t, 0, 0, 0.09, 2.34, 0.045, BRASS, 'metal', b=0.006) for t in (0.05, w - 0.05)]; [S.box(s * w / 2, y, 0, w - 0.18, h, 0.045, BRASS, 'metal', b=0.006) for y, h in ((0, 0.3), (2.22, 0.12))]; S.quad(*[(x, y, 0) for x, y in ((min(s * 0.09, s * (w - 0.09)), 0.3), (max(s * 0.09, s * (w - 0.09)), 0.3), (max(s * 0.09, s * (w - 0.09)), 2.22), (min(s * 0.09, s * (w - 0.09)), 2.22))], 0xdfeaf0, 'pane')
        S.push(s * (w - 0.14), 1.18, 0.05, rx=PI / 2); S.turn([(0.17, 0), (0.17, 0.016), (0.13, 0.018), (0.13, 0.0)], GOLD, 'satin', n=20, close=False); S.pop(); S.pop()
S.push(0, 0, -1.0)   # (the box office: eight sides, brass and glass, a lit crown)
n = 8; P8 = lambda r, h: [(r * math.cos(PI / 8 + i * PI / 4), h, r * math.sin(PI / 8 + i * PI / 4)) for i in range(n)]
def ring(r0, h0, r1, h1, c, k): S.put(P8(r0, h0) + P8(r1, h1), [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], c, k)
ring(0.78, 0.02, 0.78, 0.18, 0x39313a, 'satin'); ring(0.78, 0.18, 0.74, 0.18, GOLD, 'satin'); ring(0.74, 0.18, 0.74, 1.02, PLUM, 'satin'); ring(0.74, 1.02, 0.82, 1.02, BRASS, 'metal'); ring(0.82, 1.02, 0.82, 1.07, BRASS, 'metal'); ring(0.82, 1.07, 0.7, 1.07, BRASS, 'metal'); ring(0.7, 2.25, 0.84, 2.25, GOLD, 'satin'); ring(0.84, 2.25, 0.84, 2.62, PLUM, 'satin'); ring(0.84, 2.62, 0.5, 2.8, GOLD, 'satin'); ring(0.5, 2.8, 0.001, 2.84, GOLD, 'satin')
S.put(P8(0.69, 2.23), [tuple(range(n))], 0xffe9bd, 'glow'); S.put(P8(0.7, 1.06), [tuple(range(n))[::-1]], 0x5f371d, 'satin')
for i in range(n): a = PI / 8 + i * PI / 4; b = a + PI / 8; S.rod((0.72 * math.cos(a), 1.07, 0.72 * math.sin(a)), (0.72 * math.cos(a), 2.25, 0.72 * math.sin(a)), 0.025, BRASS); S.rod((0.745 * math.cos(a), 0.2, 0.745 * math.sin(a)), (0.745 * math.cos(a), 1.02, 0.745 * math.sin(a)), 0.02, GOLD, 'satin', 6); S.push(0.685 * math.sin(i * PI / 4), 0, 0.685 * math.cos(i * PI / 4), ry=i * PI / 4); S.box(0, 0.36, 0.004, 0.36, 0.5, 0.012, 0x4d3168, 'satin', b=0.004); i % 2 == 0 and S.put([(-0.1, 0.61, 0.018), (0, 0.45, 0.018), (0.1, 0.61, 0.018), (0, 0.77, 0.018)], [(0, 1, 2, 3)], GOLD, 'satin'); i == 4 or S.quad((-0.27, 1.07, -0.02), (0.27, 1.07, -0.02), (0.27, 2.25, -0.02), (-0.27, 2.25, -0.02), 0xdfeaf0, 'pane'); S.pop()
S.text('BOX  OFFICE', 0, 2.36, 0.782, 0.1, GOLD, 'satin', 0.006); S.box(0, 1.3, 0.7, 0.26, 0.17, 0.006, WHITE, 'satin'); S.text('ADULTS  50 c', 0, 1.4, 0.704, 0.03, DARK, 'satin', 0.002); S.text('ROBOTS  25 c', 0, 1.34, 0.704, 0.03, 0x9c1b22, 'satin', 0.002)
S.box(0.1, 1.065, 0.35, 0.28, 0.12, 0.2, BRASS, 'metal', b=0.01); S.turn([(0.055, 0), (0.055, 0.045)], 0xd8573f, 'satin', -0.25, 1.065, 0.42, 14); S.turn([(0.02, 0), (0.024, 0.06), (0.002, 0.075)], WARM, 'glow', 0.38, 1.13, 0.2, 8); S.box(0.38, 1.065, 0.2, 0.08, 0.065, 0.08, BRASS, 'metal', b=0.01); S.box(0, 0.45, -0.3, 0.4, 0.05, 0.4, 0x7a2030); S.box(0, 0.5, -0.5, 0.4, 0.55, 0.05, 0x7a2030, b=0.015)
S.pop()
for s in (-1, 1):   # (posts with their ropes by the box office)
    for z in (0.15, 1.05): S.turn([(0.15, 0), (0.15, 0.02), (0.03, 0.045), (0.025, 0.93), (0.045, 0.95), (0.04, 0.99), (0.001, 1.01)], BRASS, 'metal', s * 1.32, 0.012, z, 16)
    S.rope([(s * 1.32, 0.92 - 0.24 * math.sin(PI * i / 8), 0.17 + 0.86 * i / 8) for i in range(9)], 0.02, RED, 'matte', 7)
# --- the foyer: red walls, gold pilasters, stairs up to the balcony, the candy counter, lamps like tiers of a cake
S.room(-5.1, 5.1, 3.3, 2.5, lambda x, y, z: mix(0x9c2a32, 0x5c1620, 0 if y > 0.95 else 1), floor=0x7d1f28, ceil=0xd9c08a, z=LZ - 0.05)
K, Z = 'baked', LZ - 2.5
S.box(0, 0.93, Z + 0.03, 10.1, 0.06, 0.05, GOLD, K); [S.box(x, 0.012, Z + 0.06, 0.24, 3.2, 0.12, GOLD, K, b=0.02) for x in (-4.95, -2.25, 2.25, 4.95)]
for i in range(9): S.box(0, 0.012, LZ - 1.2 - i * 0.14, 3.0, 0.16 * (i + 1), 0.15, 0xe6d8bd, K); S.box(0, 0.16 * (i + 1) + 0.012, LZ - 1.2 - i * 0.14, 1.9, 0.01, 0.15, 0xa3202a, K); S.box(0, 0.16 * i + 0.02, LZ - 1.122 - i * 0.14, 1.9, 0.15, 0.006, 0x86161f, K)
for s in (-1, 1): S.rod((s * 1.5, 0.95, LZ - 1.15), (s * 1.5, 2.35, Z + 0.1), 0.035, GOLD, K); [S.rod((s * 1.5, 0.17 * i, LZ - 1.15 - i * 0.135), (s * 1.5, 0.95 + i * 0.165, LZ - 1.15 - i * 0.135), 0.014, GOLD, K, 5) for i in range(9)]; S.turn([(0.07, 0), (0.05, 0.9), (0.09, 0.95), (0.05, 1.1)], GOLD, K, s * 1.5, 0.012, LZ - 1.1, 10); S.cloth(s * 1.05 - 0.5, s * 1.05 + 0.5, 1.45, 3.2, Z + 0.1, 0xa3202a, 6, 0.04, K, gather=0.35)
S.box(-3.55, 0.012, LZ - 1.55, 1.9, 0.95, 0.6, 0x5f371d, K); S.box(-3.55, 0.96, LZ - 1.53, 2.0, 0.05, 0.7, GOLD, K); [S.box(-3.55, 1.01, LZ - 1.4 + q * 0.0, 1.7, 0.012, 0.3, 0xcfdadb, K)for q in (0,)]; [S.box(-4.3 + i * 0.13, 1.02, LZ - 1.35 - 0.12 * (i % 2), 0.1, 0.05 + 0.03 * (i % 3), 0.07, R.choice((0xd8343f, 0xf3c63a, 0x2f8f8b, 0xf0e6cc, 0x8d57b8)), K) for i in range(12)]
S.box(-3.0, 1.01, LZ - 1.75, 0.5, 0.75, 0.45, 0xc0262e, K, b=0.02); S.box(-3.0, 1.2, LZ - 1.52, 0.42, 0.46, 0.01, 0xf7e6b0, K); S.text('POPCORN', -3.0, 1.79, LZ - 1.51, 0.075, WHITE, K, 0.002)
S.box(3.55, 0.012, LZ - 2.0, 1.6, 0.42, 0.6, 0x6d1a24, K, b=0.05); S.box(3.55, 0.4, LZ - 2.27, 1.6, 0.5, 0.12, 0x6d1a24, K, b=0.05); S.box(3.55, 1.35, Z + 0.04, 1.3, 1.3, 0.05, GOLD, K, b=0.01); S.box(3.55, 1.43, Z + 0.07, 1.14, 1.14, 0.004, 0xa9b8bd, K); S.box(-3.6, 1.55, Z + 0.04, 1.3, 1.1, 0.05, GOLD, K, b=0.01); S.box(-3.6, 1.62, Z + 0.07, 1.16, 0.96, 0.004, 0x1e1b4b, K); S.text('PALACE', -3.6, 2.05, Z + 0.074, 0.16, GOLD, K, 0.002)
for x in (-3.4, 0, 3.4): S.rod((x, 2.95, LZ - 1.1), (x, 3.3, LZ - 1.1), 0.012, GOLD, K, 6); [S.turn([(r, y), (r, y + 0.07)], (0xffe9bd, 0xffdf9f)[j % 2], 'glow', x, 0, LZ - 1.1, 16) for j, (r, y) in enumerate(((0.12, 2.62), (0.2, 2.72), (0.3, 2.82)))]; [S.turn([(r, y), (r, y + 0.02)], GOLD, K, x, 0, LZ - 1.1, 16) for r, y in ((0.14, 2.69), (0.22, 2.79), (0.32, 2.89))]
# --- a street lamp, a litter bin, the wings' lamps
def lamp(x, z): S.turn([(0.16, 0), (0.16, 0.05), (0.1, 0.09), (0.1, 0.4), (0.06, 0.46), (0.045, 0.6), (0.038, 2.5), (0.06, 2.54), (0.045, 2.6)], 0x23302c, 'satin', x, 0.012, z, 14); S.turn([(0.06, 2.6), (0.15, 2.74), (0.16, 2.9), (0.1, 3.02), (0.02, 3.05)], WARM, 'glow', x, 0.012, z, 14); S.turn([(0.1, 3.03), (0.06, 3.08), (0.015, 3.16), (0.001, 3.22)], 0x23302c, 'satin', x, 0.012, z, 14)
lamp(-6.9, 2.6); lamp(6.9, 2.6); S.turn([(0.2, 0), (0.22, 0.65), (0.24, 0.66), (0.24, 0.7), (0.2, 0.7)], TEAL, 'satin', 5.5, 0.012, 0.2, 16, close=False); S.turn([(0.2, 0.6), (0.001, 0.601)], DARK, 'matte', 5.5, 0.012, 0.2, 14, close=False)
for x in (-8.5, 8.5): S.prop(x, 6.6, WF - 0.1, 3.4)
for x in (-3.4, 0.0, 3.4): S.prop(x, 8.6, WF - 0.1, 5.7)
# --- where he works: the film trunk on end with a can on it and the courier's tag; the usher's stand with the can he takes
def trunk(x, z, w, h, d): S.box(x, 0.03, z, w, h, d, 0x2f3b45, 'satin', b=0.01); [S.box(x + q * (w / 2 - 0.03), 0.028, z, 0.066, h + 0.004, d + 0.006, 0x4b5862, 'satin', b=0.004) for q in (-1, 1)]; [S.box(x + p * (w / 2 - 0.035), 0.027 + q * (h - 0.066), z + d / 2 + 0.002, 0.075, 0.072, 0.012, BRASS, 'metal', b=0.003) for p in (-1, 1) for q in (0, 1)]; S.box(x, 0.45, z + d / 2 + 0.006, 0.1, 0.09, 0.02, BRASS, 'metal', b=0.004); S.text('FILM', x, 0.6, z + d / 2 + 0.001, 0.075, WHITE, 'satin', 0.002); S.text('KEEP  COOL', x, 0.3, z + d / 2 + 0.001, 0.04, 0xe8b04a, 'satin', 0.002); [S.turn([(0.03, 0), (0.03, 0.02)], DARK, 'satin', x + p * (w / 2 - 0.06), 0.012, z + q * (d / 2 - 0.05), 8) for p in (-1, 1) for q in (-1, 1)]
def can(x=0, y=0, z=0, c=0xaab0b5): S.turn([(0.183, 0), (0.189, 0.004), (0.189, 0.022), (0.1925, 0.022), (0.1925, 0.04), (0.186, 0.044), (0.15, 0.044), (0.145, 0.04), (0.06, 0.04), (0.055, 0.044), (0.001, 0.044)], c, 'metal', x, y, z, 32); S.turn([(0.13, 0.0406), (0.075, 0.0406)], WHITE, 'satin', x, y, z, 24, close=False)
trunk(0.17, 2.52, 0.68, 0.77, 0.44); T = 0.8; can(0.02, T, 2.5)
S.push(0.36, T, 2.45, ry=-0.12); S.box(0, 0, 0, 0.15, 0.002, 0.085, 0xe6cf9a); [S.box(-0.005, 0.002, -0.028 + i * 0.018, 0.1, 0.0004, 0.002, 0x6b5a3a) for i in range(4)]; S.box(0.066, 0.002, 0, 0.012, 0.0006, 0.085, 0x9c1b22); S.pop(); S.rope([(0.285, T + 0.003, 2.45), (0.24, T + 0.02, 2.46), (0.2, T + 0.03, 2.46)], 0.0025, 0xc9b07a, 'matte', 4)
S.box(3.05, 0.012, 3.5, 0.42, 0.05, 0.42, 0x39313a, 'satin', b=0.01); S.box(3.05, 0.06, 3.5, 0.12, 0.84, 0.12, PLUM, 'satin', b=0.015); S.box(3.05, 0.9, 3.5, 0.48, 0.05, 0.46, 0x5f371d, 'satin', b=0.012); S.box(3.05, 0.88, 3.5, 0.5, 0.02, 0.48, BRASS, 'metal', b=0.005); S.box(3.05, 0.5, 3.561, 0.3, 0.16, 0.006, BRASS, 'metal'); S.text('USHER', 3.05, 0.55, 3.565, 0.055, DARK, 'satin', 0.002)
# --- his things
S.part('Bulbs'); [bulb(p, 0xfff0c4, 'glow') for p in rim]
S.part('Pencil'); S.rod((-0.071, 0, 0), (-0.058, 0, 0), 0.0008, 0x2a2624, 'satin', 7, r2=0.0042); S.rod((-0.058, 0, 0), (0.085, 0, 0), 0.0042, 0xd9a52b, 'satin', 7); S.rod((0.085, 0, 0), (0.1, 0, 0), 0.0045, 0xb03a48, 'satin', 7)
S.part('Keys'); S.rope([(0.02 + 0.026 * math.cos(i * PI / 7), 0, 0.026 * math.sin(i * PI / 7)) for i in range(15)], 0.002, STEEL, 'metal', 5)
for a, c in ((0.25, BRASS), (-0.35, STEEL), (-0.9, BRASS)): S.push(0.02 + 0.024 * math.cos(a), 0, -0.024 * math.sin(a), a); S.turn([(0.0125, -0.0015), (0.0125, 0.0015)], c, 'metal', 0.014, 0, 0, 12); S.box(0.047, -0.0014, 0, 0.045, 0.0028, 0.006, c, 'metal'); S.box(0.064, -0.0014, 0.005, 0.008, 0.0028, 0.007, c, 'metal'); S.pop()
S.part('Can'); can(0.185, -0.02, 0)
S.export('set-palace')
