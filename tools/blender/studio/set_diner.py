"""The diner of "Diner at Dawn" (js/lastudio.js LA_SETS.diner). blender -b -P tools/blender/studio/set_diner.py
Real sizes: lunch counter 36 in (914) high, stools 30 in on 24 in centres, booth table 30 in high, bench seat 18 in; back bar 34 in. He serves behind the
counter (mark 1), stands by the booth on the left (mark 0) and at the counter's end by the window (mark 2)."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_lib import Set, lin
S = Set(); PI = math.pi; R = random.Random(4)
CREAM, TEAL, TEAL2, RED, RED2, STEEL, WHITE, DARK, WOOD, PINK = 0xe9dfc6, 0x3f8f8b, 0x357c79, 0xa3231f, 0x841a18, 0xc2c7cb, 0xe8e4da, 0x1c1e22, 0x7a4b2a, 0xff5d73
H = 3.4
WIN, DOOR, PASS = (2.45, 4.6, 0.95, 2.55), (-3.95, -3.0, 0.03, 2.15), (-1.55, -0.15, 1.35, 1.95)
S.three(H, CREAM, [WIN, DOOR, PASS], x0=-4.35, x1=5, skirt=DARK, braces=(-4.1, -2.4, 1.6, 4.85))
# wainscot in teal tiles up to 1.05 with a steel strip, on back and sides, a steel strip under the cornice
def tiles(x0, x1, y0, y1, z=0.0):
    w = 0.15; n = round((x1 - x0) / w); w = (x1 - x0) / n; m = round((y1 - y0) / 0.15); h = (y1 - y0) / m
    S.box((x0 + x1) / 2, y0, z + 0.002, x1 - x0, y1 - y0, 0.004, 0x9db7b0)
    for i in range(n):
        for j in range(m): S.quad((x0 + i * w + 0.003, y0 + (j + 1) * h - 0.003, z + 0.008), (x0 + i * w + 0.003, y0 + j * h + 0.003, z + 0.008), (x0 + (i + 1) * w - 0.003, y0 + j * h + 0.003, z + 0.008), (x0 + (i + 1) * w - 0.003, y0 + (j + 1) * h - 0.003, z + 0.008), R.choice((TEAL, TEAL, TEAL2, 0x46a09b)), 'satin')
def strip(x0, x1, y, h=0.04, z=0.0): S.box((x0 + x1) / 2, y, z + 0.011, x1 - x0, h, 0.022, STEEL, 'metal', b=0.006)
for a, b in ((-4.33, -4.02), (-2.93, -2.42), (1.95, 2.42), (4.63, 4.98)): tiles(a, b, 0.12, 1.02); strip(a, b, 1.02)
tiles(2.42, 4.63, 0.12, 0.87)
for x, y in ((-4.35, PI / 2), (5, -PI / 2)): S.push(x, 0, 2.2, ry=y); tiles(-2.18, 2.18, 0.12, 1.02); strip(-2.18, 2.18, 1.02); strip(-2.18, 2.18, H - 0.35, 0.03); strip(-2.18, 2.18, H - 0.28, 0.03); S.pop()
for y in (H - 0.35, H - 0.28): strip(-4.33, 4.98, y, 0.03)
# --- dawn and rain outside: a painted street behind window and door, the diner's own neon on its post
def dawn(x, y, z):
    t = max(0.0, min(1.0, (y - 0.9) / 1.7)); a, b, c = lin(0xffc27a), lin(0xd97f86), lin(0x4a5f96)
    q = [a[i] + (b[i] - a[i]) * t * 2 if t < 0.5 else b[i] + (c[i] - b[i]) * (t * 2 - 1) for i in range(3)]; return q
for x0, x1 in ((1.9, 5.2), (-4.5, -2.5)):
    S.sheet(x0, x1, 0, 2.9, -0.95, dawn, 8, 14)
    S.ridge(x0, x1, 0.0, lambda x: 1.08 + 0.13 * (int(x * 1.9 + 40) % 3) + (0.25 if int(x * 1.9 + 40) % 5 == 0 else 0), -0.94, 0x2b2c45, 90)
    S.ridge(x0, x1, 0.0, lambda x: 0.75, -0.93, 0x34374a, 2)
    for i in range(int((x1 - x0) * 9)): x = x0 + 0.08 + i * 0.11; y = 0.95 + 0.11 * R.randrange(4); R.random() < 0.4 and S.box(x, y, -0.938, 0.035, 0.05, 0.002, R.choice((0xf5c46a, 0xffdf9a, 0xd98f4a)), 'glow')
    for i in range(9): x = R.uniform(x0, x1); S.box(x, 0.55 - 0.05 * (i % 4), -0.928, R.uniform(0.2, 0.5), 0.012, 0.002, R.choice((0xd98a62, 0x9c5a78, 0xe8b06f)), 'glow')   # (light lying on the wet street)
    S.box((x0 + x1) / 2, 0, -1.0, x1 - x0, 0.05, 0.05, 0xb08a58); [S.box(x, 0, -0.985, 0.045, 2.85, 0.045, 0xb08a58) for x in (x0 + 0.05, x1 - 0.05)]; S.brace((x0 + x1) / 2, -0.97, 2.2, 0.8)
S.pane(*WIN, 0, STEEL, (2, 1), 0.06, 'metal'); S.box((WIN[0] + WIN[1]) / 2, WIN[2] - 0.06, 0.09, WIN[1] - WIN[0] + 0.2, 0.035, 0.22, WHITE, 'satin', b=0.008)
def rain(x0, x1, y0, y1, n):
    for _ in range(n): x, y, l = R.uniform(x0, x1), R.uniform(y0, y1 - 0.05), R.choice((0.008, 0.01, 0.014, 0.05, 0.09)); l = min(l, y - y0 + 0.004); S.box(x, y - l, -0.012, 0.005 if l > 0.02 else 0.008, l, 0.003, 0xbfcfe0, 'glow')
rain(WIN[0] + 0.04, WIN[1] - 0.04, WIN[2] + 0.04, WIN[3] - 0.04, 150)
# the neon: a steel box on its post beyond the glass, an arrow of bulbs round it
S.rod((3.95, 0, -0.62), (3.95, 1.45, -0.62), 0.045, 0x3a3f4a, 'metal'); S.box(3.95, 1.42, -0.62, 1.02, 0.62, 0.1, 0x1d2a44, 'satin', b=0.03)
S.text('DINER', 3.95, 1.67, -0.565, 0.22, PINK, 'glow', 0.02, fat=0.006); S.text('OPEN ALL NIGHT', 3.95, 1.52, -0.565, 0.065, 0x7fe9ee, 'glow', 0.012)
for i in range(30): a = i * 2 * PI / 30; x, y = max(-1, min(1, 1.3 * math.cos(a))) * 0.475, max(-1, min(1, 1.3 * math.sin(a))) * 0.275; S.turn([(0.012, 0), (0.014, 0.012), (0.006, 0.022)], 0xffe2a0, 'glow', 3.95 + x, 1.72 + y, -0.565, 6)
# half a curtain in the window, on a rod
S.rod((WIN[0] - 0.08, 2.36, 0.05), (WIN[1] + 0.08, 2.36, 0.05), 0.009, STEEL); S.cloth(WIN[0] - 0.05, WIN[1] + 0.05, 2.36, 2.62, 0.055, RED, 26, 0.016, c2=WHITE)
# --- the street door: steel and glass, a push bar, its OPEN card
dx = (DOOR[0] + DOOR[1]) / 2; S.pane(DOOR[0], DOOR[1], DOOR[2], DOOR[3], 0, STEEL, (1, 1), 0.07, 'metal')
for x in (DOOR[0] + 0.1, DOOR[1] - 0.1): S.box(x, 0.05, 0.0, 0.11, 2.05, 0.045, TEAL, 'satin', b=0.006)
for y, h in ((0.05, 0.32), (0.98, 0.09), (1.98, 0.12)): S.box(dx, y, 0.0, 0.66, h, 0.045, TEAL, 'satin', b=0.006)
S.box(dx, 0.1, 0.026, 0.6, 0.2, 0.006, STEEL, 'metal'); S.rod((dx - 0.3, 1.05, 0.075), (dx + 0.3, 1.05, 0.075), 0.013, STEEL); [S.rod((dx + q * 0.28, 1.05, 0.02), (dx + q * 0.28, 1.05, 0.075), 0.009, STEEL) for q in (-1, 1)]
rain(DOOR[0] + 0.16, DOOR[1] - 0.16, 1.1, 1.97, 34); S.box(dx, 1.4, 0.0, 0.34, 0.2, 0.012, RED, 'satin', b=0.003); S.text('OPEN', dx, 1.465, 0.007, 0.075, WHITE); S.rope([(dx - 0.13, 1.6, 0.004), (dx, 1.75, 0.004), (dx + 0.13, 1.6, 0.004)], 0.003, WHITE)
# --- the back bar: steel doors, steel top, quilted steel behind it, the pass to the kitchen
def carcass(x0, x1, z0, z1, h, c, kick=0.1): S.box((x0 + x1) / 2, kick, (z0 + z1) / 2, x1 - x0, h - kick, z1 - z0, c, 'satin', b=0.004); S.box((x0 + x1) / 2, 0, (z0 + z1) / 2 - 0.03, x1 - x0 - 0.03, kick, z1 - z0 - 0.06, DARK)
carcass(-2.35, 1.9, 0.012, 0.6, 0.83, 0xaab0b4)
for i in range(8):
    x = -2.35 + 4.25 / 8 * (i + 0.5); S.box(x, 0.13, 0.606, 0.515, 0.66, 0.016, STEEL, 'metal', b=0.005); S.box(x + (0.2 if i % 2 == 0 else -0.2), 0.62, 0.625, 0.02, 0.12, 0.022, DARK, 'satin', b=0.004)
S.box(-0.225, 0.83, 0.316, 4.31, 0.035, 0.64, STEEL, 'metal', b=0.008)
def quilt(x0, x1, y0, y1):   # (pressed steel in diamonds)
    n = round((x1 - x0) / 0.17); w = (x1 - x0) / n; m = round((y1 - y0) / 0.17); h = (y1 - y0) / m; S.box((x0 + x1) / 2, y0, 0.003, x1 - x0, y1 - y0, 0.006, 0x9ea4a9, 'metal')
    for i in range(n):
        for j in range(m): x, y = x0 + (i + 0.5) * w, y0 + (j + 0.5) * h; S.put([(x - w / 2 + 0.002, y, 0.007), (x, y - h / 2 + 0.002, 0.007), (x + w / 2 - 0.002, y, 0.007), (x, y + h / 2 - 0.002, 0.007), (x, y, 0.02)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], STEEL, 'metal')
quilt(-2.35, 1.9, 0.865, 1.27); quilt(-2.35, -1.63, 1.27, 1.95); quilt(-0.07, 1.9, 1.27, 1.46); strip(-2.35, 1.9, 1.95, 0.035)
S.box(0.915, 1.46, 0.006, 1.97, 0.49, 0.012, TEAL2, 'satin')
for y in (1.5, 1.72): S.box(0.6, y, 0.12, 1.2, 0.014, 0.22, 0xbcd4d2, 'glass'); [S.box(0.6 + q * 0.5, y - 0.07, 0.05, 0.018, 0.07, 0.09, STEEL, 'metal') for q in (-1, 1)]
for i in range(9): x = 0.09 + i * 0.128; S.turn([(0.03, 0), (0.008, 0.012), (0.008, 0.03), (0.036, 0.07), (0.044, 0.13)] if i % 3 else [(0.03, 0), (0.036, 0.12)], (0xbfd8dc, 0xe8b7bd, 0xcfe0c0)[i % 3], 'glass', x, 1.514, 0.12, 12); S.turn([(0.028, 0), (0.042, 0.03), (0.044, 0.085)], (WHITE, RED, WHITE, TEAL)[i % 4], 'satin', x, 1.734, 0.12, 12)
S.pane(*PASS, 0, STEEL, (1, 1), 0.06, 'metal'); S.box(-0.85, 1.305, 0.1, 1.5, 0.03, 0.3, STEEL, 'metal', b=0.006)
# the kitchen seen through it: tiled wall, hood, a rack of pans, a lamp over the pass
S.box(-0.85, 0.6, -0.86, 2.3, 1.75, 0.02, 0xcfd3c6); [S.box(-0.85, 1.3 + j * 0.12, -0.847, 2.3, 0.004, 0.004, 0x9ba199) for j in range(8)]
S.box(-0.85, 1.72, -0.65, 1.7, 0.3, 0.4, 0x9ea4a9, 'metal', b=0.01); S.rod((-1.5, 1.68, -0.4), (-0.2, 1.68, -0.4), 0.008, STEEL)
for i in range(5): S.push(-1.35 + i * 0.25, 1.6, -0.4, rx=PI / 2); S.turn([(0.07 + 0.012 * (i % 3), 0), (0.085 + 0.012 * (i % 3), 0.03)], (0x34373c, 0xb06a3c)[i % 2], 'metal', n=14); S.pop(); S.box(-1.35 + i * 0.25, 1.61, -0.39, 0.014, 0.085, 0.006, 0x34373c)
for x in (-1.15, -0.55): S.turn([(0.075, 0), (0.05, 0.05), (0.012, 0.08), (0.006, 0.2)], RED, 'satin', x, 1.78, 0.12, 14, close=False); S.turn([(0.02, 0.012), (0.03, 0.03), (0.02, 0.05)], 0xffe7b0, 'glow', x, 1.78, 0.12, 10); S.box(x, 1.95, 0.06, 0.012, 0.03, 0.14, STEEL, 'metal')
for i, x in enumerate((-1.4, -0.95)): S.turn([(0.08, 0), (0.12, 0.014), (0.118, 0.018), (0.07, 0.006)], WHITE, 'satin', x, 1.335, 0.13, 20); S.turn([(0.055, 0), (0.05, 0.02), (0.02, 0.028)], (0xd9a441, 0x8a4b22)[i], 'matte', x, 1.342, 0.13, 12)
S.turn([(0.03, 0), (0.045, 0.012), (0.04, 0.035), (0.01, 0.045), (0.008, 0.055)], 0xd9b13b, 'metal', -0.35, 1.335, 0.16, 14)
S.rod((-0.3, 1.86, 0.09), (-0.3, 1.96, 0.09), 0.006, STEEL); S.turn([(0.07, 0), (0.07, 0.03)], STEEL, 'metal', -0.3, 1.83, 0.09, 16); [S.box(-0.3 + 0.07 * math.sin(a), 1.72, 0.09 + 0.07 * math.cos(a), 0.05, 0.12, 0.002, 0xf3efe0, ry=a) for a in (0, 1.2, -1.1, 2.6)]
# the menu board over it all, a clock at five to six, the neon EAT
S.box(-0.95, 2.08, 0.02, 2.5, 0.85, 0.04, DARK, 'satin', b=0.006); S.box(-0.95, 2.72, 0.042, 2.42, 0.17, 0.006, RED, 'satin'); S.text('BREAKFAST ALL DAY', -0.95, 2.77, 0.045, 0.085, WHITE)
for i, (a, b) in enumerate((('EGGS & TOAST', '65'), ('PANCAKES', '70'), ('HASH BROWNS', '35'), ('WAFFLE', '75'), ('PIE  A LA MODE', '45'), ('COFFEE', '10'), ('MILK SHAKE', '40'), ('SOUP OF THE DAY', '50'))):
    x, y = (-2.12, -0.9)[i // 4], 2.59 - 0.13 * (i % 4); S.text(a, x, y, 0.041, 0.055, 0xf2ead2, align='LEFT', deep=0.003); S.text(b, x + 1.1, y, 0.041, 0.055, 0xf4c95d, align='RIGHT', deep=0.003)
S.text('EAT', 1.12, 2.2, 0.06, 0.42, PINK, 'glow', 0.03, fat=0.004); S.box(1.12, 2.1, 0.02, 1.35, 0.68, 0.04, 0x27465a, 'satin', b=0.01)
for y in (2.14, 2.725): S.rod((0.5, y, 0.07), (1.74, y, 0.07), 0.012, 0x7fe9ee, 'glow')
for x, y in ((0.62, 2.3), (1.62, 2.3), (0.62, 2.55), (1.62, 2.55)): S.rod((x, y, 0.035), (x, y, 0.075), 0.008, STEEL)
S.push(-2.62, 2.45, 0.0, rx=PI / 2); S.turn([(0.2, 0), (0.2, 0.05), (0.18, 0.065)], STEEL, 'metal', n=28); S.turn([(0.178, 0.066), (0.001, 0.067)], 0xf3eedd, n=28, close=False); S.pop()
for i in range(12): a = i * PI / 6; S.box(-2.62 + 0.15 * math.sin(a), 2.45 + 0.15 * math.cos(a) - 0.012, 0.068, 0.008, 0.024, 0.002, DARK, rz=-a)
S.rod((-2.62, 2.45, 0.072), (-2.62 - 0.045, 2.45 - 0.085, 0.072), 0.006, DARK, 'matte', 4); S.rod((-2.62, 2.45, 0.075), (-2.62 - 0.065, 2.45 + 0.115, 0.075), 0.004, DARK, 'matte', 4)
# on the back bar: brewer with two pots, shake mixer, toaster, cups in stacks, plates, jars of straws
def pot(x, y, z, ry=0.0, full=0.075):
    """a glass coffee pot of 1.8 l: 150 wide, 165 high; its handle on +x"""
    S.push(x, y, z, ry); S.turn([(0.058, 0), (0.074, 0.02), (0.076, 0.05), (0.07, full)], 0x2a150b, 'glass', n=20); S.turn([(0.07, full), (0.055, 0.11), (0.045, 0.13)], 0x8c9599, 'glass', n=20, close=False); S.turn([(0.047, 0.127), (0.05, 0.145), (0.05, 0.155)], 0xd97a28, 'satin', n=20, close=False); S.turn([(0.045, 0.155), (0.03, 0.163), (0.01, 0.168)], DARK, 'satin', n=16)
    S.rope([(0.048, 0.142, 0), (0.1, 0.145, 0), (0.115, 0.125, 0), (0.11, 0.055, 0), (0.095, 0.045, 0)], 0.0095, DARK, 'satin', 8); S.put([(-0.045, 0.155, -0.02), (-0.045, 0.155, 0.02), (-0.078, 0.158, 0), (-0.047, 0.12, 0)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], 0xd97a28, 'satin'); S.pop()
S.box(1.05, 0.865, 0.27, 0.62, 0.05, 0.42, STEEL, 'metal', b=0.01); S.box(1.05, 0.915, 0.13, 0.6, 0.42, 0.14, 0x8f969b, 'metal', b=0.01); S.box(1.05, 1.25, 0.27, 0.62, 0.17, 0.42, STEEL, 'metal', b=0.015); S.box(1.05, 1.42, 0.27, 0.5, 0.025, 0.34, DARK, 'satin')
for x in (0.9, 1.2): S.turn([(0.07, 0), (0.075, 0.012)], DARK, 'satin', x, 0.915, 0.33, 18); S.turn([(0.03, 0), (0.05, 0.06)], DARK, 'satin', x, 1.19, 0.33, 14); S.box(x, 1.32, 0.482, 0.05, 0.03, 0.01, 0xd8402f, 'glow')
pot(0.9, 0.927, 0.33, 0.7)
S.box(1.62, 0.865, 0.22, 0.2, 0.03, 0.24, 0x7fb8a8, 'satin', b=0.008); S.box(1.62, 0.895, 0.15, 0.09, 0.42, 0.09, 0x7fb8a8, 'satin', b=0.02); S.box(1.62, 1.28, 0.22, 0.11, 0.1, 0.22, 0x7fb8a8, 'satin', b=0.025); S.rod((1.62, 1.28, 0.28), (1.62, 1.02, 0.28), 0.005, STEEL); S.turn([(0.036, 0), (0.05, 0.17), (0.052, 0.175)], STEEL, 'metal', 1.62, 0.895, 0.28, 16)
for i in range(4):
    for j in range(3): S.turn([(0.028, 0), (0.042, 0.03), (0.044, 0.085)], WHITE, 'satin', 0.18 + i * 0.105, 0.865 + j * 0.055, 0.2 + 0.04 * (i % 2), 14); S.turn([(0.041, 0.055 * 2 + 0.0845), (0.03, 0.055 * 2 + 0.04)], 0xb9b4a8, 'satin', 0.18 + i * 0.105, 0.865, 0.2 + 0.04 * (i % 2), 14, close=False)
S.box(-0.35, 0.865, 0.28, 0.34, 0.2, 0.2, STEEL, 'metal', b=0.04); [S.box(-0.35 + q * 0.07, 1.063, 0.28, 0.025, 0.005, 0.14, 0x15161a) for q in (-1, 1)]; S.box(-0.17, 0.95, 0.28, 0.03, 0.02, 0.04, DARK)
for i in range(9): S.turn([(0.07, 0), (0.115, 0.012), (0.115, 0.015)], WHITE, 'satin', -2.1, 0.865 + i * 0.012, 0.3, 20)
for x, c in ((-1.72, 0xd8c79c), (-1.55, 0xb98a52), (-1.38, 0x4a2614)): S.turn([(0.05, 0), (0.055, 0.01), (0.055, 0.17)], c, 'glass', x, 0.865, 0.24, 16); S.turn([(0.057, 0.17), (0.057, 0.195), (0.03, 0.205), (0.012, 0.215)], STEEL, 'metal', x, 0.865, 0.24, 16)
# --- the counter, 914 high: rounded ends, teal panels between steel ribs, a red top with a ribbed steel edge
CX0, CX1, CZ0, CZ1, CH = -1.12, 1.94, 2.36, 2.92, 0.914
def slab(x0, x1, z0, z1, y, h, c, k, r=0.2, n=6):   # (a slab with round corners)
    P = [(cx + r * math.cos(a0 + PI / 2 * i / n), cz + r * math.sin(a0 + PI / 2 * i / n)) for cx, cz, a0 in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, PI / 2), (x0 + r, z0 + r, PI), (x1 - r, z0 + r, 1.5 * PI)) for i in range(n + 1)]
    m = len(P); S.put([(x, y, z) for x, z in P] + [(x, y + h, z) for x, z in P], [list(range(m)), list(range(2 * m - 1, m - 1, -1))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], c, k); return P
slab(CX0 + 0.09, CX1 - 0.09, CZ0 + 0.05, CZ1 - 0.17, 0, 0.12, DARK, 'satin', 0.12); P = slab(CX0 + 0.05, CX1 - 0.05, CZ0 + 0.03, CZ1 - 0.12, 0.12, CH - 0.17, TEAL, 'satin', 0.16)
for y in (0.12, 0.42, 0.72): slab(CX0 + 0.04, CX1 - 0.04, CZ0 + 0.02, CZ1 - 0.11, y, 0.025, STEEL, 'metal', 0.17)
for i in range(13): x = CX0 + 0.25 + i * (CX1 - CX0 - 0.5) / 12; S.box(x, 0.145, CZ1 - 0.115, 0.03, CH - 0.2, 0.012, STEEL, 'metal', b=0.004)
slab(CX0, CX1, CZ0, CZ1, CH - 0.05, 0.04, STEEL, 'metal', 0.2); [slab(CX0 - 0.004, CX1 + 0.004, CZ0 - 0.004, CZ1 + 0.004, CH - 0.044 + q * 0.014, 0.006, 0x8e959a, 'metal', 0.204) for q in range(3)]; slab(CX0 + 0.006, CX1 - 0.006, CZ0 + 0.006, CZ1 - 0.006, CH - 0.01, 0.01, 0xb93b32, 'satin', 0.195)
S.rod((CX0 + 0.25, 0.2, CZ1 + 0.02), (CX1 - 0.25, 0.2, CZ1 + 0.02), 0.02, 0xc79a3f); [S.rod((x, 0.2, CZ1 - 0.12), (x, 0.2, CZ1 + 0.02), 0.012, 0xc79a3f) for x in (CX0 + 0.35, 0.4, CX1 - 0.35)]
def stool(x, z, y=0.0):
    S.turn([(0.2, 0), (0.2, 0.012), (0.08, 0.04), (0.035, 0.07), (0.03, 0.64), (0.06, 0.67)], STEEL, 'metal', x, y, z, 20); S.turn([(0.17, 0), (0.185, 0.008), (0.185, 0.04), (0.17, 0.045)], STEEL, 'metal', x, y + 0.67, z, 24); S.turn([(0.175, 0), (0.185, 0.02), (0.17, 0.045), (0.08, 0.056), (0.01, 0.058)], RED, 'satin', x, y + 0.713, z, 24)
for x in (-0.75, -0.13, 0.95, 1.57): stool(x, 3.22)
# on it: the pie case, napkins, sugar, sauce, the guest's plate and mug, his pot at hand
PX, PZ = -0.68, 2.62; S.turn([(0.17, 0), (0.18, 0.012), (0.1, 0.02)], STEEL, 'metal', PX, CH, PZ, 28)
for y in (0.02, 0.17, 0.32): S.turn([(0.165, y), (0.17, y + 0.008)], STEEL, 'metal', PX, CH, PZ, 28)
for i in range(4): a = PI / 4 + i * PI / 2; S.rod((PX + 0.165 * math.cos(a), CH + 0.02, PZ + 0.165 * math.sin(a)), (PX + 0.165 * math.cos(a), CH + 0.45, PZ + 0.165 * math.sin(a)), 0.005, STEEL)
S.turn([(0.17, 0.445), (0.175, 0.46), (0.1, 0.485), (0.02, 0.495), (0.015, 0.52)], STEEL, 'metal', PX, CH, PZ, 28)
for y, c, cut in ((0.028, 0xc98a3c, 0), (0.178, 0xb5722c, 1), (0.328, 0xe9d9a4, 0)):
    n = 20; m = n - 3 * cut; S.turn([(0.115, 0), (0.14, 0.03), (0.146, 0.036), (0.13, 0.04)], 0xb5722c if c != 0xe9d9a4 else 0xc98a3c, 'matte', PX, CH + y, PZ, n); S.turn([(0.13, 0.04), (0.08, 0.052), (0.001, 0.056)], c, 'matte', PX, CH + y, PZ, n, close=False)
    if c == 0xc98a3c: [S.box(PX + q * 0.05, CH + y + 0.046, PZ, 0.014, 0.008, 0.17, 0xdca052, ry=r9) for q in (-1, 0, 1) for r9 in (0, PI / 2)]
def napkins(x, y, z): S.box(x, y, z, 0.1, 0.17, 0.12, STEEL, 'metal', b=0.012); S.box(x, y + 0.03, z + 0.061, 0.07, 0.11, 0.004, 0xf4f2ea)
def shaker(x, y, z, c=0xf0eee6): S.turn([(0.02, 0), (0.024, 0.01), (0.02, 0.07)], c, 'glass', x, y, z, 10); S.turn([(0.021, 0.07), (0.02, 0.088), (0.01, 0.095)], STEEL, 'metal', x, y, z, 10)
def bottle(x, y, z, c): S.turn([(0.028, 0), (0.032, 0.01), (0.032, 0.11), (0.014, 0.15), (0.008, 0.19)], c, 'satin', x, y, z, 12)
def mug(x, y, z, ry=0.0, coffee=True):
    S.push(x, y, z, ry); S.turn([(0.034, 0), (0.042, 0.008), (0.042, 0.092), (0.037, 0.092), (0.035, 0.02 if not coffee else 0.05)], WHITE, 'satin', n=20, close=False); S.turn([(0.035, 0.021 if not coffee else 0.07), (0.001, 0.0212 if not coffee else 0.0702)], 0x2a150b if coffee else 0xd9d4c8, 'satin', n=16, close=False); S.rope([(0.04, 0.078, 0), (0.066, 0.072, 0), (0.07, 0.045, 0), (0.06, 0.025, 0), (0.04, 0.02, 0)], 0.0065, WHITE, 'satin', 6); S.pop()
napkins(1.05, CH, 2.6); shaker(1.17, CH, 2.6); shaker(1.23, CH, 2.6, 0x6b4a2c); bottle(1.32, CH, 2.6, 0xb0281f); bottle(1.41, CH, 2.6, 0xe0b02f); S.turn([(0.035, 0), (0.038, 0.09), (0.03, 0.11)], 0xf4f2ea, 'glass', -0.36, CH, 2.6, 12); S.turn([(0.032, 0.11), (0.012, 0.135), (0.006, 0.15)], STEEL, 'metal', -0.36, CH, 2.6, 12)
MX, MZ = 0.225, 2.5; mug(MX, CH, MZ, PI * 0.5, False)   # (this one he fills)
S.turn([(0.07, 0), (0.12, 0.012), (0.118, 0.016), (0.07, 0.006)], WHITE, 'satin', 0.33, CH, 2.75, 22); S.turn([(0.06, 0), (0.06, 0.012), (0.045, 0.018)], 0xf6efda, 'satin', 0.305, CH + 0.008, 2.75, 14); S.turn([(0.02, 0.018), (0.012, 0.028), (0.001, 0.03)], 0xf0a72c, 'satin', 0.305, CH + 0.008, 2.75, 12); S.box(0.385, CH + 0.012, 2.76, 0.06, 0.014, 0.08, 0xc98f4a, ry=0.4, b=0.004)
[S.box(0.49 + 0.02 * q, CH, 2.75, 0.008, 0.003, 0.16, STEEL, 'metal') for q in (0, 1)]; S.box(1.7, CH, 2.62, 0.2, 0.006, 0.3, 0xf3efe0, ry=0.3); S.box(1.7, CH + 0.006, 2.62, 0.19, 0.004, 0.11, 0x2f3136, ry=0.3)
# --- the long bench on the left with two tables: at the near one he pours (mark 0)
BX = -4.33
S.box(BX + 0.27, 0.08, 2.3, 0.5, 0.34, 3.9, RED2, 'satin', b=0.01); S.box(BX + 0.27, 0, 2.3, 0.42, 0.08, 3.8, DARK)
for i in range(6):
    z = 0.35 + 0.65 * (i + 0.5); S.box(BX + 0.28, 0.41, z, 0.52, 0.11, 0.64, RED, 'satin', b=0.03); S.box(BX + 0.09, 0.5, z, 0.13, 0.52, 0.64, RED, 'satin', rz=0.1, b=0.035); [S.box(BX + 0.16, 0.6, z + q * 0.16, 0.02, 0.34, 0.014, RED2, 'satin', rz=0.1) for q in (-1, 0, 1)]
S.box(BX + 0.06, 1.0, 2.3, 0.1, 0.04, 3.94, STEEL, 'metal', b=0.01)
def table(x, z, w=0.76, d=0.86, h=0.74): S.turn([(0.26, 0), (0.26, 0.015), (0.05, 0.05), (0.036, 0.08), (0.036, h - 0.06), (0.12, h - 0.035)], STEEL, 'metal', x, 0, z, 20); S.box(x, h - 0.035, z, w, 0.033, d, STEEL, 'metal', b=0.01); S.box(x, h - 0.004, z, w - 0.012, 0.004, d - 0.012, 0xe9e2cf, 'satin')
TX, TZ = -2.98, 3.72; table(TX, TZ); table(TX - 0.02, 1.95); napkins(TX - 0.24, 0.74, TZ + 0.3); shaker(TX - 0.24, 0.74, TZ + 0.19); shaker(TX - 0.24, 0.74, TZ + 0.13, 0x6b4a2c); napkins(TX - 0.24, 0.74, 2.2); bottle(TX - 0.26, 0.74, 2.05, 0xb0281f); mug(TX - 0.1, 0.74, 1.8, 1.0)
mug(-2.76, 0.74, 3.79, 0.0, False); S.turn([(0.05, 0), (0.075, 0.01), (0.073, 0.014)], WHITE, 'satin', -2.9, 0.74, 4.02, 18); [S.box(-2.9 + 0.016 * q, 0.752, 4.02, 0.014, 0.012, 0.014, 0xf8f6f0, ry=q) for q in (-1, 1)]
# --- the booth under the window
S.box(4.22, 0.7, 1.4, 1.5, 0.035, 0.7, STEEL, 'metal', b=0.01); S.box(4.22, 0.7345, 1.4, 1.488, 0.004, 0.688, 0xe9e2cf, 'satin'); S.turn([(0.22, 0), (0.22, 0.015), (0.04, 0.05), (0.035, 0.7)], STEEL, 'metal', 3.85, 0, 1.4, 18)
for z, s in ((0.75, 1), (2.05, -1)):
    S.box(4.22, 0.08, z, 1.45, 0.33, 0.46, RED2, 'satin', b=0.01); S.box(4.22, 0, z, 1.35, 0.08, 0.4, DARK); S.box(4.22, 0.4, z, 1.47, 0.11, 0.5, RED, 'satin', b=0.035); S.box(4.22, 0.08, z - s * 0.29, 1.47, 1.0, 0.06, TEAL, 'satin', b=0.008); S.box(4.22, 1.08, z - s * 0.27, 1.49, 0.035, 0.12, STEEL, 'metal', b=0.01)
    for i in range(4): S.box(3.67 + i * 0.367, 0.52, z - s * 0.21, 0.36, 0.52, 0.1, (RED, WHITE)[i % 2], 'satin', b=0.03)
napkins(4.75, 0.739, 1.4); shaker(4.62, 0.739, 1.36); shaker(4.62, 0.739, 1.44, 0x6b4a2c); mug(4.0, 0.739, 1.5, 0.6); S.turn([(0.05, 0), (0.045, 0.02), (0.1, 0.05), (0.095, 0.05)], WHITE, 'satin', 4.05, 0.739, 1.2, 18)
# lamps on cords over counter and tables (hung from a rail over the back wall and the side flat)
for x, z, y0 in ((0.37, 0.45, 2.3), (4.22, 0.75, 2.05)): S.rod((x, 3.06, 0.02), (x, 3.06, z), 0.012, STEEL); S.rod((x, y0 + 0.14, z), (x, 3.06, z), 0.004, DARK, 'matte', 6); S.turn([(0.15, 0), (0.15, 0.01), (0.1, 0.07), (0.035, 0.11), (0.02, 0.15)], RED, 'satin', x, y0, z, 22, close=False); S.turn([(0.145, 0.008), (0.03, 0.09)][::-1], WHITE, 'satin', x, y0, z, 22, close=False); S.turn([(0.02, -0.005), (0.035, 0.02), (0.03, 0.05), (0.015, 0.07)], 0xffe9bd, 'glow', x, y0, z, 12)
# the juke box between counter and window: a round top, tubes of light, its list of songs
S.push(2.2, 0, 0.32); S.box(0, 0, 0, 0.42, 0.98, 0.5, WOOD, 'satin', b=0.01)
n = 14; A = [PI * i / n for i in range(n + 1)]; S.put([(0.21 * math.cos(a), 0.98 + 0.3 * math.sin(a), z) for z in (0.25, -0.25) for a in A], [list(range(n + 1)), list(range(2 * n + 1, n, -1))] + [(i, i + n + 1, i + n + 2, i + 1) for i in range(n)], WOOD, 'satin')
for r, c in ((0.185, 0xffb347), (0.155, 0xff6d5a)): S.rope([(r, 0.12, 0.262), (r, 0.98, 0.262)] + [(r * math.cos(a), 0.98 + r * 1.45 * math.sin(a), 0.262) for a in A[1:-1]] + [(-r, 0.98, 0.262), (-r, 0.12, 0.262)], 0.012, c, 'glow')
S.box(0, 0.72, 0.255, 0.24, 0.3, 0.012, 0xf5e7bd, 'glow'); [S.box(q * 0.06, 0.74 + j * 0.045, 0.262, 0.1, 0.03, 0.002, 0xb9402f if q < 0 else 0x35708a, 'glow') for q in (-1, 1) for j in range(6)]; S.box(0, 0.18, 0.255, 0.24, 0.46, 0.012, 0x8f969b, 'metal'); [S.box(0, 0.2 + j * 0.055, 0.264, 0.22, 0.02, 0.008, 0x2a2c31) for j in range(8)]; S.pop()
# --- his: the pot (origin at the middle of its grip, the handle on +x as at the counter), one for the counter, one for the table
for name in ('Pot', 'PotTable'): S.part(name); pot(0.115, -0.09, 0, PI)
S.export('set-diner')
