"""The bridge and engine bay of the "Starlight Run" (js/lastudio.js LA_SETS.starship). blender -b -P tools/blender/studio/set_starship.py
A film ship: ribs and panels round a wide window on the stars (painted, home far off), the captain's chair, the helm desk before mark 0 (working top at 0.9 m),
the warp coil with its nut and key pad before mark 1, a sliding door with its number."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(12)
def mix(a, b, t): t = max(0.0, min(1.0, t)); return [p + (q - p) * t for p, q in zip(a, b)]
HULL, HULL2, DARK, STEEL, CYAN, VIOLET, AMBER, GREEN, PINK, WHITE = 0xb9c2cc, 0x8d98a6, 0x1b222d, 0x9aa5b1, 0x4fd8ee, 0xa78bfa, 0xffb347, 0x5fe0a0, 0xf472b6, 0xe6ecf2
H = 3.7
# --- deck: plates of 0.8 m with a dark joint, a lit strip along both sides of the way to the window
S.box(0, 0, 2.15, 9.96, 0.008, 4.6, DARK)
for i in range(12):
    for j in range(6): x, z = -4.55 + i * 0.827, 0.24 + j * 0.77; S.box(x, 0.004, z, 0.81, 0.012, 0.752, mix(lin(0x4b5563), lin(0x5b6675), R.random()), 'satin', b=0.003); (i + j) % 3 == 0 and [S.turn([(0.012, 0), (0.01, 0.002)], 0x2b3340, 'metal', x + a * 0.36, 0.016, z + b * 0.33, 6) for a in (-1, 1) for b in (-1, 1)]
# --- space on a board behind the window: stars, a band of haze, home (blue, a limb of light), its moon
def space(x, y, z): b = math.exp(-((y - 1.9 - 0.28 * x + 0.12 * math.sin(x * 2.3)) / 0.55) ** 2) * (0.7 + 0.3 * math.sin(x * 4 + y * 5)); return mix(mix(lin(0x070b18), lin(0x3b2a66), b), lin(0x2f6f8f), 0.35 * b * (0.5 + 0.5 * math.sin(x * 1.7 + 1)))
S.sheet(-3.9, 3.9, 0.6, 3.5, -0.8, space, 60, 24)
def disc(x, y, z, r, c, k='glow', n=28): S.put([(x, y, z)] + [(x + r * math.cos(2 * PI * i / n), y + r * math.sin(2 * PI * i / n), z) for i in range(n)], [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], c, k)
for i in range(330): x, y = R.uniform(-3.85, 3.85), R.uniform(0.65, 3.45); r = R.choice((0.004, 0.004, 0.006, 0.006, 0.009)); disc(x, y, -0.795, r, R.choice((0xffffff, 0xcfe0ff, 0xffe3c0, 0x9fb4d8)), n=6)
PX, PY, PR = 2.05, 2.05, 0.62
for r, c in ((1.06, 0x1d4672), (1.035, 0x3c80b8), (1.015, 0x74b4e0)): disc(PX, PY, -0.79 + (1.1 - r) * 0.02, PR * r, c, n=40)
n = 26; land = lambda x, y: math.sin(x * 7.1 + 1.3) * math.cos(y * 6.3 + x * 2) + 0.35 * math.sin(x * 19 + y * 15)
def earth(x, y, z): d = ((x - PX) * -0.75 + (y - PY) * 0.6) / PR; c = mix(lin(0x1f5fa8), lin(0x4f8a4a), 1 if land(x, y) > 0.35 else 0); c = mix(c, lin(0xf2f6fa), max(0, math.sin(x * 11 + y * 23) - 0.45) * 1.2); return mix(lin(0x0a1224), c, 0.42 + 0.75 * d)
S.put([(PX, PY, -0.785)] + [(PX + PR * k / 12 * math.cos(2 * PI * i / 48), PY + PR * k / 12 * math.sin(2 * PI * i / 48), -0.785) for k in range(1, 13) for i in range(48)], [(0, 1 + i, 1 + (i + 1) % 48) for i in range(48)] + [(1 + (k - 1) * 48 + i, 1 + k * 48 + i, 1 + k * 48 + (i + 1) % 48, 1 + (k - 1) * 48 + (i + 1) % 48) for k in range(1, 12) for i in range(48)], earth, 'glow', True)
disc(1.05, 2.75, -0.785, 0.1, 0xb9bcc4); disc(1.03, 2.77, -0.784, 0.02, 0x8f939c, n=8); disc(1.09, 2.72, -0.784, 0.016, 0x8f939c, n=8)
for i in range(16): x = -2.6 + i * 0.13 + R.uniform(-0.05, 0.05); y = 1.35 + 0.17 * math.sin(i) + i * 0.03; r = R.uniform(0.02, 0.055); k = 7; S.put([(x + r * R.uniform(0.7, 1.1) * math.cos(2 * PI * a / k), y + r * 0.8 * math.sin(2 * PI * a / k), -0.783) for a in range(k)], [tuple(range(k))], R.choice((0x6b6258, 0x82776a, 0x584f48)), 'glow')   # (the belt)
for x in (-3.8, -1.3, 1.3, 3.8): S.box(x, 0, -0.85, 0.07, 3.5, 0.05, 0xb08a58); S.brace(x, -0.86, 2.6, 0.9)
# --- the front wall round the window: an eight-sided opening 6.6 wide, a deep frame, a mullion raked to either side, panels below and above
WX, W0, W1 = 3.3, 1.12, 2.92
OPEN = [(-WX + 0.45, W0), (WX - 0.45, W0), (WX, W0 + 0.5), (WX, W1 - 0.45), (WX - 0.45, W1), (-WX + 0.45, W1), (-WX, W1 - 0.45), (-WX, W0 + 0.5)]
S.box(0, 0, -0.03, 10, W0, 0.06, HULL, 'satin'); S.box(0, W1, -0.03, 10, H - W1, 0.06, HULL, 'satin'); [S.box(s * (WX + 5) / 2, W0, -0.03, 5 - WX, W1 - W0, 0.06, HULL, 'satin') for s in (-1, 1)]
for a, b in ((0, 7), (1, 2), (4, 3), (5, 6)): (xa, ya), (xb, yb) = OPEN[a], OPEN[b]; cx = math.copysign(WX, xa); cy = W0 if ya < 2 else W1; v = [(xa, ya), (cx, cy), (xb, yb)]; v = v if (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]) > 0 else v[::-1]; S.put([(p, q, 0.0) for p, q in v], [(0, 1, 2)], HULL, 'satin'); S.put([(p, q, -0.06) for p, q in v], [(2, 1, 0)], HULL, 'satin')
def frame(P, t, z0, z1, c, k='satin'):
    m = len(P); cx, cy = 0, (W0 + W1) / 2; O = [(x * (1 + t / WX), cy + (y - cy) * (1 + t / 0.9)) for x, y in P]; S.put([(x, y, z1) for x, y in P] + [(x, y, z1) for x, y in O] + [(x, y, z0) for x, y in P] + [(x, y, 0) for x, y in O], [f for i in range(m) for f in (((i + 1) % m, i, m + i, m + (i + 1) % m), (i, (i + 1) % m, 2 * m + (i + 1) % m, 2 * m + i), (m + (i + 1) % m, m + i, 3 * m + i, 3 * m + (i + 1) % m))], c, k)
frame(OPEN, 0.13, -0.1, 0.16, HULL2); frame([(x * 1.045, 2.02 + (y - 2.02) * 1.16) for x, y in OPEN], 0.03, 0.0, 0.175, CYAN, 'glow')
for x in (-1.15, 1.15): S.rod((x, W0, 0.02), (x * 0.86, W1, 0.02), 0.045, HULL2, 'satin', 6)
def panel(x0, x1, y0, y1, z=0.0, c=HULL, inset=0.012): S.box((x0 + x1) / 2, y0 + 0.008, z + inset / 2, x1 - x0 - 0.016, y1 - y0 - 0.016, inset, c, 'satin', b=0.005)
for i in range(8): x = -4.0 + i; panel(x - 0.5 + (0.0 if i else -0.45), x + 0.5 + (0.45 if i == 7 else 0), 0.14, 0.78, 0, (HULL, 0xa9b3be)[i % 2]); panel(x - 0.5, x + 0.5, 3.12, H - 0.02, 0, (0xa9b3be, HULL)[i % 2])
S.box(0, 0.0, 0.03, 9.96, 0.13, 0.06, DARK, 'satin'); S.box(0, 0.13, 0.03, 9.9, 0.02, 0.035, CYAN, 'glow')
# side walls: ribs that lean in to the ceiling, padded panels between, a row of lights at hand height; the door on the left with its number
for s in (-1, 1):
    S.push(s * 5, 0, 2.2, ry=-s * PI / 2); S.flat(-2.2, 2.2, H, 0, HULL); [S.brace(q, -0.06, back=0.9) for q in (-1.5, 1.4)]
    for i in range(4):
        x = -2.1 + i * 1.4; P = [(0, 0), (0, H), (0.62, H), (0.42, H - 0.45), (0.17, 2.5), (0.13, 1.0), (0.26, 0.0)]; m = len(P); S.put([(x - 0.09, y, z) for z, y in P] + [(x + 0.09, y, z) for z, y in P], [list(range(m)), list(range(2 * m - 1, m - 1, -1))] + [(k, m + k, m + (k + 1) % m, (k + 1) % m) for k in range(m)][::1], HULL2, 'satin'); S.box(x, 1.1, 0.146, 0.035, 1.3, 0.012, WHITE, 'glow')
    for i in range(3):
        x0, x1 = -2.1 + i * 1.4 + 0.1, -0.7 + i * 1.4 - 0.1; door = (s < 0 and i == 0) or (s > 0 and i == 1)
        if door:
            S.box((x0 + x1) / 2, 0.0, 0.02, x1 - x0, 2.2, 0.04, DARK, 'satin'); [S.box((x0 + x1) / 2 + q * (x1 - x0) / 4, 0.02, 0.05, (x1 - x0) / 2 - 0.012, 2.16, 0.03, 0x6d7a8a, 'satin', b=0.008) for q in (-1, 1)]; S.box((x0 + x1) / 2, 1.15, 0.069, x1 - x0 - 0.03, 0.1, 0.008, AMBER, 'satin'); S.text('DECK 3', (x0 + x1) / 2, 1.5, 0.066, 0.15, WHITE, 'satin', 0.004); S.box(x1 + 0.03, 1.2, 0.16, 0.07, 0.16, 0.02, DARK, 'satin', b=0.005); S.box(x1 + 0.03, 1.26, 0.172, 0.045, 0.06, 0.004, GREEN, 'glow'); panel(x0, x1, 2.25, H - 0.05)
        else:
            [S.box((x0 + x1) / 2, 0.15 + j * 0.42, 0.03, x1 - x0 - 0.02, 0.4, 0.06, (HULL, 0xa9b3be)[j % 2], 'satin', b=0.02) for j in range(2)]; panel(x0, x1, 1.72, 2.6); panel(x0, x1, 2.6, H - 0.05, 0, 0xa9b3be)
            S.box((x0 + x1) / 2, 1.02, 0.03, x1 - x0 - 0.02, 0.66, 0.05, DARK, 'satin', b=0.01); S.box((x0 + x1) / 2 - 0.22, 1.12, 0.057, 0.6, 0.46, 0.006, 0x0c2434, 'glow')
            [S.box((x0 + x1) / 2 - 0.46 + k * 0.08, 1.16, 0.061, 0.05, 0.08 + 0.3 * R.random(), 0.003, (CYAN, VIOLET)[s > 0], 'glow') for k in range(7)]; [S.box((x0 + x1) / 2 + 0.22 + (k % 3) * 0.1, 1.14 + (k // 3) * 0.1, 0.058, 0.07, 0.06, 0.012, R.choice((CYAN, AMBER, GREEN, PINK, 0x3b4a5c, 0x3b4a5c)), 'glow') for k in range(12)]
    S.pop()
# a beam across the top with lamps in it, on the ribs
S.box(0, H - 0.2, 0.5, 9.9, 0.18, 0.4, HULL2, 'satin', b=0.03); [S.box(-3.6 + i * 1.2, H - 0.215, 0.5, 0.8, 0.02, 0.16, WHITE, 'glow') for i in range(7)]
# --- the desk under the window: sloped keys and screens
def slope(x0, x1, z0, z1, y0, y1, h0, c=HULL, ry=0):
    """a desk seen from the room: its foot set back, its top sloping from y1 at the back to y0 before one"""
    P = [(z0, 0.0), (z0, y1), (z0 + 0.12, y1), (z1, y0), (z1, y0 - h0), (z1 - 0.18, 0.12), (z1 - 0.18, 0)]; m = len(P); S.put([(x0, y, z) for z, y in P] + [(x1, y, z) for z, y in P], [list(range(m))[::-1], list(range(m, 2 * m))] + [(k, (k + 1) % m, m + (k + 1) % m, m + k) for k in range(m)], c, 'satin')
def keys(w, d, n, m, seed):   # (lit keys on a slope: pushed to its middle)
    q = random.Random(seed)
    for i in range(n):
        for j in range(m): S.box(-w / 2 + w * (i + 0.5) / n, 0.002, -d / 2 + d * (j + 0.5) / m, w / n - 0.012, 0.012, d / m - 0.012, q.choice((CYAN, 0x35506a, 0x35506a, AMBER, 0x35506a, GREEN, 0x35506a, VIOLET, WHITE)), 'glow', b=0.003)
slope(-2.9, 2.9, 0.1, 0.62, 0.78, 1.04, 0.1); A = math.atan2(0.26, 0.4)
for i in range(6):
    x = -2.4 + i * 0.96; S.push(x, 0.91, 0.42, rx=A); S.box(0, 0, 0, 0.8, 0.008, 0.36, DARK, 'satin'); S.push(-0.2, 0.008, 0.0); S.box(0, 0, 0, 0.34, 0.004, 0.3, 0x0c2434, 'glow')
    if i % 3 == 0: [S.rope([(0.13 * r * math.cos(a), 0.006, 0.13 * r * math.sin(a)) for a in [2 * PI * k / 20 for k in range(21)]], 0.002, CYAN, 'glow', 4) for r in (0.4, 0.7, 1)]; S.rod((0, 0.006, 0), (0.09, 0.006, -0.09), 0.002, GREEN, 'glow', 4)
    elif i % 3 == 1: S.rope([(-0.15 + 0.02 * k, 0.006, 0.08 * math.sin(k * 1.1) * math.sin(k * 0.3)) for k in range(16)], 0.003, PINK, 'glow', 4)
    else: [S.box(-0.12 + k * 0.05, 0.004, 0.02, 0.03, 0.002, 0.06 + 0.16 * R.random(), (GREEN, AMBER)[k == 3], 'glow') for k in range(6)]
    S.pop(); S.push(0.2, 0.008, 0); keys(0.32, 0.3, 5, 4, i); S.pop(); S.pop()
for x in (-0.45, 1.9):   # (two stools for the crew)
    S.turn([(0.22, 0.016), (0.22, 0.03), (0.05, 0.05), (0.04, 0.44)], STEEL, 'metal', x, 0, 1.12, 18); S.box(x, 0.44, 1.12, 0.44, 0.07, 0.42, DARK, 'satin', b=0.03); S.box(x, 0.55, 1.33, 0.42, 0.42, 0.06, DARK, 'satin', b=0.025, rx=0.12); S.box(x, 0.46, 1.33, 0.08, 0.15, 0.03, STEEL, 'metal')
# --- the captain's chair on its round step between the marks at the back
KX, KZ = -1.75, 1.3
# --- the helm before mark 0: a curved desk he stands behind, its top to him, its lit front to us
MX, MZ = -2.1875, 3.75; HW = 0.62
P = [(4.05, 0.85), (4.42, 0.95), (4.42, 0.87), (4.3, 0.16), (4.3, 0.016), (4.16, 0.016), (4.16, 0.16), (4.05, 0.77)]; m = len(P)
S.put([(MX - HW, y, z) for z, y in P] + [(MX + HW, y, z) for z, y in P], [list(range(m)), list(range(2 * m - 1, m - 1, -1))] + [(k, m + k, m + (k + 1) % m, (k + 1) % m) for k in range(m)], HULL, 'satin')
S.box(MX, 0.12, 4.325, 1.1, 0.03, 0.02, CYAN, 'glow'); S.push(MX, 0.52, 4.367, rx=0.168); S.box(0, -0.2, 0, 0.9, 0.42, 0.012, DARK, 'satin', b=0.004); S.text('STARLIGHT', 0, 0.02, 0.007, 0.09, WHITE, 'satin', 0.004); S.box(0, -0.06, 0.008, 0.62, 0.014, 0.004, AMBER, 'glow'); S.text('HELM  01', 0, -0.15, 0.007, 0.05, CYAN, 'glow', 0.003); S.pop()
TA = -math.atan2(0.1, 0.37); S.push(MX, 0.9, 4.235, rx=TA); S.box(0, 0.0, 0, 1.16, 0.008, 0.33, DARK, 'satin'); [(S.push(q * 0.2, 0.008, -0.04), keys(0.3, 0.2, 5, 4, 40 + q), S.pop()) for q in (-1, 1)]; S.box(0.46, 0.008, 0, 0.18, 0.004, 0.24, 0x0c2434, 'glow'); S.rope([(0.39 + 0.012 * k, 0.014, 0.05 * math.sin(k * 0.9)) for k in range(13)], 0.0025, GREEN, 'glow', 4); [S.box(-0.46 + q * 0.05, 0.008, 0, 0.022, 0.012, 0.22, 0x35506a, 'glow') for q in (-1, 0, 1)]; [S.box(-0.46 + q * 0.05, 0.012, -0.05 + 0.05 * q, 0.034, 0.03, 0.024, WHITE, 'satin', b=0.005) for q in (-1, 0, 1)]; S.pop()
# --- the captain's chair: a ring to stand on, a shell on a stalk, arms with a few lit keys
S.turn([(0.5, 0.016), (0.5, 0.1), (0.46, 0.12), (0.001, 0.12)], HULL2, 'satin', KX, 0, KZ, 36, close=False); S.turn([(0.505, 0.05), (0.508, 0.07)], CYAN, 'glow', KX, 0, KZ, 36, close=False); S.turn([(0.2, 0.12), (0.18, 0.16), (0.07, 0.2), (0.07, 0.5)], STEEL, 'metal', KX, 0, KZ, 20)
S.push(KX, 0, KZ, ry=0.25); S.box(0, 0.48, 0, 0.58, 0.12, 0.56, 0x7a2430, 'satin', b=0.045); S.box(0, 0.58, -0.27, 0.56, 0.78, 0.12, 0x7a2430, 'satin', b=0.05, rx=-0.16); S.box(0, 0.5, -0.33, 0.66, 0.92, 0.07, HULL, 'satin', b=0.03, rx=-0.16); S.box(0, 1.33, -0.38, 0.34, 0.2, 0.11, 0x7a2430, 'satin', b=0.045, rx=-0.16)
for q in (-1, 1): S.box(q * 0.36, 0.5, 0.0, 0.1, 0.24, 0.5, HULL, 'satin', b=0.025); S.box(q * 0.36, 0.735, 0.04, 0.12, 0.03, 0.56, DARK, 'satin', b=0.01); [S.box(q * 0.36, 0.763, 0.1 + k * 0.05, 0.07, 0.008, 0.032, (CYAN, AMBER, GREEN, PINK)[k], 'glow') for k in range(4)]
S.pop()
# --- the warp coil and its key pad, on one body before mark 1. (NUT: what the wrench is on)
CX, CZ = 0.1, 2.39; S.box(0.33, 0.016, 2.44, 1.06, 0.1, 0.56, DARK, 'satin', b=0.015); S.box(0.33, 0.116, 2.44, 1.02, 0.1, 0.52, HULL2, 'satin', b=0.02)
S.turn([(0.26, 0.216), (0.25, 0.25), (0.13, 0.27)], STEEL, 'metal', CX, 0, CZ, 28); S.turn([(0.085, 0.26), (0.085, 0.8)], lambda x, y, z: mix(lin(0x2fb6e8), lin(0xd8fbff), 0.5 + 0.5 * math.sin(y * 34)), 'glow', CX, 0, CZ, 20, close=False)
for k in range(5):
    y = 0.31 + k * 0.105; vs = []; nr, nc = 26, 8
    for i in range(nr):
        a = 2 * PI * i / nr; vs += [(CX + (0.175 + 0.034 * math.cos(2 * PI * c / nc)) * math.cos(a), y + 0.034 * math.sin(2 * PI * c / nc), CZ + (0.175 + 0.034 * math.cos(2 * PI * c / nc)) * math.sin(a)) for c in range(nc)]
    S.put(vs, [(i * nc + c, i * nc + (c + 1) % nc, ((i + 1) % nr) * nc + (c + 1) % nc, ((i + 1) % nr) * nc + c) for i in range(nr) for c in range(nc)], (0xc7793a, 0xb0652c)[k % 2], 'metal', True)
for a in (PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4): S.rod((CX + 0.235 * math.cos(a), 0.24, CZ + 0.235 * math.sin(a)), (CX + 0.235 * math.cos(a), 0.83, CZ + 0.235 * math.sin(a)), 0.014, STEEL)
S.turn([(0.265, 0.82), (0.27, 0.835), (0.27, 0.86), (0.25, 0.875), (0.08, 0.885)], HULL, 'satin', CX, 0, CZ, 28); S.turn([(0.036, 0.885), (0.036, 0.93), (0.03, 0.935)], AMBER, 'metal', CX, 0, CZ, 6); [S.turn([(0.014, 0.872), (0.014, 0.886)], STEEL, 'metal', CX + 0.19 * math.cos(a), 0, CZ + 0.19 * math.sin(a), 6) for a in [k * PI / 3 for k in range(6)]]
for q in (-1, 1): S.rope([(CX + q * 0.2, 0.24, CZ + 0.2), (CX + q * 0.3, 0.3, CZ + 0.24), (CX + 0.42 + q * 0.03, 0.3, CZ + 0.18)], 0.018, (0xa3231f, DARK)[q > 0], 'satin', 8)
S.box(0.66, 0.2, 2.46, 0.3, 0.62, 0.42, HULL, 'satin', b=0.02); S.box(0.66, 0.3, 2.675, 0.22, 0.4, 0.012, DARK, 'satin', b=0.004); [S.box(0.66, 0.36 + k * 0.05, 2.682, 0.16, 0.02, 0.006, CYAN if k < 4 else AMBER, 'glow') for k in range(6)]
S.push(0.66, 0.89, 2.44, rx=-0.32); S.box(0, -0.06, 0, 0.36, 0.05, 0.36, HULL2, 'satin', b=0.015); S.box(0, -0.01, 0, 0.32, 0.008, 0.32, DARK, 'satin'); S.push(0, -0.002, -0.05); keys(0.28, 0.18, 4, 4, 77); S.pop(); S.box(0, -0.002, 0.1, 0.27, 0.004, 0.08, 0x0c2434, 'glow'); S.rope([(-0.12 + 0.02 * k, 0.004, 0.1 + 0.025 * math.sin(k * 1.3)) for k in range(13)], 0.0022, CYAN, 'glow', 4); S.pop()
S.rod((0.66, 0.8, 2.44), (0.66, 0.85, 2.44), 0.05, STEEL)
# a tray for the wrench between coil and pad
S.rod((0.44, 0.2, 2.44), (0.44, 0.79, 2.44), 0.02, STEEL); S.box(0.44, 0.785, 2.44, 0.125, 0.014, 0.42, HULL2, 'satin', b=0.005); S.box(0.44, 0.799, 2.44, 0.11, 0.004, 0.4, DARK, 'matte')
# the tool trolley at his right hand: three drawers, a mat on its top
TX, TZ = -0.46, 2.44; S.box(TX, 0.09, TZ, 0.46, 0.68, 0.36, 0x7a2430, 'satin', b=0.012); S.box(TX, 0.77, TZ, 0.48, 0.02, 0.38, STEEL, 'metal', b=0.005); S.box(TX, 0.79, TZ, 0.44, 0.006, 0.34, DARK, 'matte')
for k in range(3): S.box(TX, 0.13 + k * 0.21, TZ + 0.182, 0.42, 0.19, 0.012, 0x8d2c3a, 'satin', b=0.004); S.box(TX, 0.26 + k * 0.21, TZ + 0.194, 0.24, 0.018, 0.018, STEEL, 'metal', b=0.004)
for a in (-1, 1):
    for b in (-1, 1): S.push(TX + a * 0.18, 0.056, TZ + b * 0.13, rz=PI / 2); S.turn([(0.04, -0.012), (0.04, 0.012)], DARK, 'satin', n=12); S.pop()
[S.rod((TX - 0.16 + k * 0.07, 0.803, TZ + 0.07), (TX - 0.16 + k * 0.07, 0.803, TZ + 0.15), 0.007, STEEL) for k in range(5)]
# cases by the right wall, a stool of cable, a tool roll
for x, y, z, w, h, d, r in ((4.05, 0.016, 1.75, 0.7, 0.42, 0.5, 0.15), (4.1, 0.436, 1.78, 0.6, 0.32, 0.45, 0.05), (4.15, 0.016, 2.55, 0.5, 0.5, 0.5, -0.2)): S.push(x, y, z, ry=r); S.box(0, 0, 0, w, h, d, 0x55606e, 'satin', b=0.02); [S.box(q * w * 0.3, 0, 0, 0.05, h + 0.01, d + 0.012, HULL2, 'satin', b=0.006) for q in (-1, 1)]; S.box(0, h * 0.55, d / 2 + 0.004, w * 0.4, 0.05, 0.012, AMBER, 'satin'); S.pop()
# --- his: the plasma wrench (300 long): an open jaw at +x, a grip with a lit cell
S.part('Wrench'); S.push(); S.box(0.0, -0.016, 0, 0.13, 0.032, 0.03, DARK, 'satin', b=0.01); S.box(0.1, -0.012, 0, 0.09, 0.024, 0.036, STEEL, 'metal', b=0.006); S.box(0.03, 0.013, 0, 0.055, 0.006, 0.014, CYAN, 'glow'); S.box(0.155, -0.01, 0, 0.04, 0.02, 0.08, STEEL, 'metal', b=0.005); [S.box(0.198, -0.01, q * 0.047, 0.07, 0.02, 0.018, STEEL, 'metal', b=0.005) for q in (-1, 1)]; S.box(-0.075, -0.014, 0, 0.022, 0.028, 0.034, AMBER, 'satin', b=0.006); S.pop()
S.export('set-starship')
