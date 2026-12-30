"""The coffee house of "Coffee House Crowd" (js/lastudio.js LA_SETS.cafe_extra), a front of the backlot 22 m wide: flower shop, the Sunrise Coffee House with its terrace,
book shop. blender -b -P tools/blender/studio/set_coffee.py
Real sizes: cafe tables 700 across and 740 high, chairs 450 seat, bar 1.05 high, door 2.15. He stands by the menu board (mark 0), at the table where he pours (mark 1),
at the next table (mark 2)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street, mix, PI, PLY
S = Street(11); R = S.R
CREAM, GREEN, GREEN2, GOLD, AMBER, WHITE, WOOD, OAK, BRASS, STEEL, TILE, DARK = 0xeadcbe, 0x2f6d56, 0x235443, 0xe0b352, 0xd98a2b, 0xf5efdf, 0x6d4327, 0x9a6a3c, 0xc9a04a, 0xc4c9cd, 0xb5613a, 0x23211f
S.lamps = [(x, 2.35, -1.5, 0.62, 1.5, True) for x in (-4.2, -2.4, 1.0, 2.6, 4.2)] + [(x, 2.6, -0.7, 0.7, 1.4, False) for x in (-8.3, 8.3)]
# --- the ground: slabs along the whole front
S.paving(-10.95, 10.95, 0, 4.75, (0xc7bfae, 0xb9b09d))
# --- the coffee house: stucco above, a green timber shopfront below
X0, X1, H = -5.45, 5.65, 7.35
WL, DR, WR = (-4.95, -1.6, 0.62, 2.95), (-1.25, -0.2, 0.02, 2.95), (0.15, 5.15, 0.62, 2.95)
UP = [(x - 0.5, x + 0.5, 4.75, 6.3) for x in (-4.3, -2.1, 0.1, 2.3, 4.5)]
S.push(0, 0, 0); S.flat(X0, X1, H, 0, CREAM, holes=[WL, DR, WR] + UP)
S.box((X0 + X1) / 2, 3.95, 0.05, X1 - X0, 0.1, 0.1, GREEN2, 'satin', b=0.02); S.box((X0 + X1) / 2, 3.2, 0.045, X1 - X0, 0.75, 0.09, GREEN, 'matte', b=0.01); S.box((X0 + X1) / 2, 3.14, 0.07, X1 - X0, 0.06, 0.14, GREEN2, 'satin', b=0.015)
S.text('SUNRISE  COFFEE  HOUSE', 0.1, 3.42, 0.092, 0.34, GOLD, 'matte', 0.02, fat=0.004)
for x in (X0 + 0.2, -1.42, 0.0, X1 - 0.2): w = 0.36 if abs(x) > 5 else 0.24; S.box(x, 0, 0.05, w, 3.14, 0.1, GREEN, 'satin', b=0.01); S.box(x, 0.0, 0.065, w + 0.04, 0.3, 0.13, GREEN2, 'satin', b=0.01); S.box(x, 0.75, 0.104, w * 0.55, 2.0, 0.012, GREEN2, 'satin', b=0.004); S.box(x, 2.98, 0.07, w + 0.06, 0.12, 0.14, GREEN2, 'satin', b=0.012)
for a, b in ((WL[0], WL[1]), (WR[0], WR[1])):   # (panels under the windows)
    S.box((a + b) / 2, 0.0, 0.03, b - a, 0.6, 0.06, GREEN, 'satin'); n = round((b - a) / 0.85); [S.box(a + (b - a) * (i + 0.5) / n, 0.14, 0.064, (b - a) / n - 0.16, 0.36, 0.012, GREEN2, 'satin', b=0.004) for i in range(n)]
S.glazed(WL[0], WL[1], 0.62, 2.35, 0.0, GREEN, (2, 1), 0.08, sill=GREEN2); S.glazed(WL[0], WL[1], 2.35, 2.95, 0.0, GREEN, (6, 1), 0.07)
S.glazed(WR[0], WR[1], 0.62, 2.35, 0.0, GREEN, (3, 1), 0.08, sill=GREEN2); S.glazed(WR[0], WR[1], 2.35, 2.95, 0.0, GREEN, (9, 1), 0.07)
S.text('CAKES', -2.42, 1.98, 0.006, 0.13, GOLD, 'satin', 0.002); S.text('COFFEE', -4.12, 1.98, 0.006, 0.13, GOLD, 'satin', 0.002); S.text('FRESH ROASTED DAILY', 4.3, 1.02, 0.006, 0.075, GOLD, 'satin', 0.002)
# the door stands open a little; its light above
S.glazed(DR[0], DR[1], 2.3, 2.95, 0.0, GREEN, (2, 1), 0.07); S.box((DR[0] + DR[1]) / 2, 0, 0.08, DR[1] - DR[0], 0.03, 0.4, 0x8d8779, b=0.006)
S.push(DR[0] + 0.05, 0.03, -0.02, ry=0.95); [S.box(q, 0, 0, 0.12, 2.22, 0.045, GREEN, 'satin', b=0.006) for q in (0.06, 0.9)]; [S.box(0.48, y, 0, 0.74, h, 0.045, GREEN, 'satin', b=0.006) for y, h in ((0, 0.75), (2.08, 0.14))]; S.box(0.48, 0.12, 0.024, 0.56, 0.5, 0.012, GREEN2, 'satin', b=0.004); S.quad((0.1, 0.75, 0.0), (0.86, 0.75, 0.0), (0.86, 2.08, 0.0), (0.1, 2.08, 0.0), 0x44525a, 'pane'); S.rod((0.88, 0.95, 0.06), (0.88, 1.25, 0.06), 0.012, BRASS); [S.rod((0.88, y, 0.02), (0.88, y, 0.06), 0.009, BRASS) for y in (0.96, 1.24)]; S.box(0.48, 1.35, 0.01, 0.3, 0.17, 0.008, WHITE, 'satin'); S.text('OPEN', 0.48, 1.4, 0.015, 0.07, 0xa3341f); S.pop()
S.awning(X0 + 0.08, X1 - 0.08, 3.12, 0.52, 1.35, AMBER, WHITE, 0.32)
for i in range(38): x = X0 + 0.25 + i * (X1 - X0 - 0.5) / 37; S.turn([(0.012, 0), (0.024, 0.03), (0.012, 0.055)], 0xffe2a4, 'glow', x, 2.335, 1.345, 7)
# upstairs: shuttered windows, flower boxes, a moulding, a coping of clay tiles
for i, (a, b, c, d) in enumerate(UP):
    S.dead(a, b, c, d, 0.0, WHITE, sill=WHITE); S.box((a + b) / 2, d + 0.02, 0.05, b - a + 0.2, 0.12, 0.1, WHITE, 'satin', b=0.02)
    for s, x in ((-1, a - 0.3), (1, b + 0.3)):
        S.box(x, c - 0.02, 0.025, 0.46, d - c + 0.04, 0.03, 0x2f6b57, 'satin', b=0.005); [S.face(x, c + 0.05 + j * 0.062, 0.055, 0.36, 0.05, 0x285e4c, 'satin', 0.014) for j in range(23)]
    S.box((a + b) / 2, c - 0.3, 0.2, 1.0, 0.2, 0.22, TILE, b=0.012); S.leaves((a + b) / 2, c - 0.02, 0.22, 0.5, 0.16, 0.16, 90, (0x3f7a35, 0x57903f), 0.07, flowers=(0xd8343f, 0xe85d6a)); [S.box(x, c - 0.42, 0.12, 0.03, 0.12, 0.2, DARK) for x in (a + 0.12, b - 0.12)]
S.box((X0 + X1) / 2, 6.72, 0.06, X1 - X0, 0.1, 0.12, WHITE, 'satin', b=0.02); S.box((X0 + X1) / 2, H - 0.02, -0.03, X1 - X0 + 0.1, 0.05, 0.34, WHITE, b=0.01)
for i in range(47): x = X0 + 0.02 + i * (X1 - X0 - 0.04) / 46; S.push(x, H + 0.03, 0.17, rx=-0.32); S.rod((0, 0, 0), (0, 0, -0.4), 0.085, mix(TILE, 0x6d2f18, 0.5 * R.random()), 'matte', 9, r2=0.1); S.pop()
S.pop()
# lamps on arms over the sign
for x in (-3.8, -1.2, 1.4, 4.0): S.rope([(x, 4.12, 0.05), (x, 4.2, 0.3), (x, 4.12, 0.42)], 0.012, DARK, 'satin'); S.turn([(0.1, 0), (0.09, 0.03), (0.03, 0.09)], GREEN2, 'satin', x, 4.02, 0.43, 14, close=False); S.turn([(0.08, 0.008), (0.001, 0.006)], 0xffedc4, 'glow', x, 4.02, 0.43, 12, close=False)
# --- inside: the bar with its machine, the case of cakes, shelves, small tables, five lamps
S.room(X0 + 0.15, X1 - 0.15, 3.1, 3.3, lambda x, y, z: mix(0xe3b877, 0x8a4f2c, 0 if y > 1.15 else 1), floor=0x8a5a35, ceil=0xe8dcc4)
K = 'baked'; Z = -3.36
for i in range(24): S.box(X0 + 0.4 + i * 0.45, 0.0, Z + 0.012, 0.02, 1.12, 0.02, 0x74421f, K)
S.box(0.1, 1.13, Z + 0.03, 10.8, 0.06, 0.06, 0x5f3518, K)
S.box(2.7, 0, -1.85, 4.6, 1.0, 0.6, WOOD, K); S.box(2.7, 1.0, -1.83, 4.8, 0.05, 0.74, 0xe9e4da, K, b=0.012); [S.box(0.75 + i * 0.65, 0.14, -1.545, 0.52, 0.72, 0.02, 0x84532f, K) for i in range(7)]; S.rod((0.4, 0.2, -1.42), (5.0, 0.2, -1.42), 0.02, BRASS, K)
# the espresso machine: a steel body, a brass eagle's rail, two groups, cups warming on top
S.push(1.25, 1.05, -1.8); S.box(0, 0, 0, 0.86, 0.1, 0.5, DARK, K, b=0.01); S.box(0, 0.1, -0.12, 0.82, 0.34, 0.24, STEEL, K, b=0.03); S.box(0, 0.36, 0, 0.88, 0.12, 0.5, 0xb03a28, K, b=0.04); S.box(0, 0.12, 0.05, 0.7, 0.012, 0.3, 0x8c9296, K)
for q in (-0.2, 0.2): S.turn([(0.045, 0), (0.045, 0.07)], STEEL, K, q, 0.29, 0.1, 12); S.rod((q, 0.29, 0.13), (q, 0.27, 0.3), 0.013, DARK, K); S.cup(q, 0.135, 0.1, k=K)
for q in (-0.38, 0.38): S.rope([(q, 0.36, 0.2), (q, 0.3, 0.24), (q, 0.16, 0.24)], 0.008, STEEL, K)
S.rod((-0.42, 0.53, 0.23), (0.42, 0.53, 0.23), 0.01, BRASS, K); [S.turn([(0.03, 0), (0.042, 0.07), (0.037, 0.07)], 0xf4f0e6, K, -0.32 + 0.1 * i, 0.482, -0.1 + 0.14 * j, 12, close=False) for i in range(7) for j in range(2)]; S.pop()
S.push(0.6, 1.05, -1.8); S.turn([(0.06, 0), (0.075, 0.02), (0.06, 0.25), (0.09, 0.27)], DARK, K, n=12); S.turn([(0.05, 0.27), (0.1, 0.42), (0.1, 0.45)], 0x6b4a34, K, n=12); S.pop()
# the case: three shelves of cakes and bread
S.box(3.3, 1.05, -1.8, 1.7, 0.03, 0.5, WOOD, K); [S.box(3.3, y, -1.8, 1.66, 0.012, 0.44, 0xcfdadb, K) for y in (1.3, 1.52)]; [S.box(x, 1.05, -1.57, 0.02, 0.6, 0.02, BRASS, K) for x in (2.46, 4.14)]; S.box(3.3, 1.63, -1.8, 1.72, 0.03, 0.5, BRASS, K); S.quad((2.46, 1.08, -1.555), (4.14, 1.08, -1.555), (4.14, 1.63, -1.555), (2.46, 1.63, -1.555), 0x44525a, 'pane')
for j, y in enumerate((1.082, 1.314, 1.534)):
    for i in range(9):
        x = 2.6 + i * 0.175; c = (0xc88a45, 0xa8652f, 0xe6c28a, 0x5a2f1c, 0xf0dcc0)[(i + j * 2) % 5]
        if (i + j) % 3 == 0: S.push(x, y, -1.74, R.uniform(-0.4, 0.4)); [S.turn([(0.012, 0), (0.028 - abs(q) * 0.008, 0.02), (0.012, 0.045)], c, K, q * 0.027, 0, abs(q) * -0.012, 8) for q in (-2, -1, 0, 1, 2)]; S.pop()   # (croissant)
        else: S.turn([(0.05, 0), (0.062, 0.025), (0.05, 0.05), (0.02, 0.062)], c, K, x, y, -1.74, 12)
S.box(4.65, 1.05, -1.85, 0.32, 0.28, 0.3, BRASS, K, b=0.02); S.box(4.65, 1.33, -1.9, 0.26, 0.12, 0.16, BRASS, K, b=0.02)   # (the till)
# behind the bar: tiles, two shelves of tins, jars and cups, the board
S.box(2.7, 0, Z + 0.24, 4.6, 0.9, 0.45, WOOD, K); S.box(2.7, 0.9, Z + 0.24, 4.7, 0.04, 0.5, 0xe9e4da, K)
for y in (1.45, 1.85): S.box(2.7, y, Z + 0.14, 4.4, 0.03, 0.24, WOOD, K); [S.box(q, y - 0.12, Z + 0.1, 0.03, 0.12, 0.16, BRASS, K) for q in (0.7, 2.7, 4.7)]
for i in range(26): x = 0.65 + i * 0.163; c = R.choice((0xb03a28, 0x2f6b57, 0xd9a441, 0x3b4a6b, 0xe9e2d2)); h = R.choice((0.16, 0.2, 0.24)); S.turn([(0.055, 0), (0.055, h), (0.05, h + 0.012)], c, K, x, 1.48, Z + 0.14, 10); S.box(x, 1.48 + h * 0.3, Z + 0.196, 0.05, h * 0.4, 0.003, 0xf3ead6, K); i % 2 or S.turn([(0.03, 0), (0.045, 0.075), (0.04, 0.075)], (0xf4f0e6, 0xd98a2b)[i % 4 // 2], K, x, 1.88, Z + 0.14, 12, close=False)
S.box(2.7, 2.2, Z + 0.03, 3.9, 0.72, 0.04, 0x22261f, K, b=0.01); S.box(2.7, 2.16, Z + 0.05, 4.0, 0.05, 0.05, WOOD, K); S.box(2.7, 2.9, Z + 0.05, 4.0, 0.05, 0.05, WOOD, K)
for i, (a, b) in enumerate((('ESPRESSO', '.35'), ('CAPPUCCINO', '.50'), ('OAT  LATTE', '.55'), ('OAT-OIL  LATTE', '.60'), ('CROISSANT', '.30'), ('CINNAMON  ROLL', '.40'), ('LEMON  CAKE', '.45'), ('COCOA', '.40'))): x, y = (0.95, 2.85)[i // 4], 2.73 - 0.155 * (i % 4); S.text(a, x, y, Z + 0.052, 0.085, 0xf3ead6, K, 0.0, 'LEFT'); S.text(b, x + 1.55, y, Z + 0.052, 0.085, 0xf0c468, K, 0.0, 'RIGHT')
# on the left: a bench along the wall, tables, pictures, shelves with plants
S.box(-3.4, 0, Z + 0.3, 3.4, 0.42, 0.5, WOOD, K); S.box(-3.4, 0.42, Z + 0.3, 3.4, 0.09, 0.5, 0x2f6b57, K, b=0.02); S.box(-3.4, 0.5, Z + 0.09, 3.4, 0.45, 0.09, 0x2f6b57, K, b=0.02)
for x in (-4.4, -3.2, -2.1):
    S.turn([(0.2, 0), (0.2, 0.015), (0.03, 0.04), (0.03, 0.72)], DARK, K, x, 0.012, -2.35, 14); S.turn([(0.32, 0), (0.33, 0.012), (0.33, 0.03)], 0xe9e4da, K, x, 0.73, -2.35, 22); S.cup(x - 0.1, 0.765, -2.3, k=K); S.saucer(x + 0.12, 0.76, -2.42, k=K, r=0.09)
    S.turn([(0.19, 0), (0.2, 0.03)], OAK, K, x, 0.45, -1.7, 16); [S.rod((x + 0.15 * math.cos(q), 0.012, -1.7 + 0.15 * math.sin(q)), (x + 0.12 * math.cos(q), 0.45, -1.7 + 0.12 * math.sin(q)), 0.013, DARK, K) for q in (0.8, 2.4, 3.9, 5.5)]
for x, w, h, c in ((-4.6, 0.5, 0.65, 0x3e6f86), (-3.75, 0.62, 0.46, 0xc46a3c), (-2.85, 0.5, 0.65, 0xd9b45a), (-2.0, 0.6, 0.46, 0x6b8f5a)):
    S.box(x, 1.55, Z + 0.025, w, h, 0.03, DARK, K, b=0.006); S.box(x, 1.6, Z + 0.042, w - 0.1, h - 0.1, 0.004, 0xf3ead6, K); S.box(x, 1.68, Z + 0.046, w - 0.24, h - 0.26, 0.003, c, K); S.rock(x, 1.72, Z + 0.048, w * 0.3, h * 0.3, 0.004, mix(c, 0xffffff, 0.45), 3, K, sub=1)
for x in (-4.2, -2.4, 1.0, 2.6, 4.2): S.pendant(x, 2.3, -1.5, 3.1, 0x2f6b57 if x < 0 else 0xb03a28)
S.box(0.0, 0, -2.9, 0.5, 2.1, 0.06, 0x4a2c18, K); S.text('STAFF', 0.0, 1.65, -2.868, 0.06, GOLD, K)
# --- the flower shop on the left: shingled front, buckets on steps before the window
A0, A1, HA = -10.95, -5.6, 6.5; WA, DA = (-10.4, -7.35, 0.62, 2.7), (-7.0, -6.05, 0.02, 2.7); UA = [(-10.1, -9.1, 4.3, 5.6), (-7.4, -6.4, 4.3, 5.6)]
S.flat(A0, A1, HA, -0.02, 0xa9605a, holes=[WA, DA] + UA); S.boards(A0, A1, 3.55, HA, -0.02, 0xb56c64, UA, 0.16); S.box(-8.28, 2.85, 0.02, 5.35, 0.7, 0.08, 0x5c2f3a, 'satin', b=0.01); S.text('FLOWERS', -8.28, 3.05, 0.062, 0.36, 0xf6e3d2, 'matte', 0.015, fat=0.004)
for x in (A0 + 0.2, -7.18, A1 - 0.2): S.box(x, 0, 0.01, 0.3, 2.85, 0.1, 0x5c2f3a, 'satin', b=0.01)
S.box(-8.875, 0, 0.0, 3.05, 0.6, 0.06, 0x5c2f3a, 'satin'); S.glazed(*WA, -0.02, 0x5c2f3a, (3, 1), 0.08, sill=0x4a2430); S.pane(DA[0], DA[1], 0.02, 2.7, -0.02, 0x5c2f3a, (1, 1), 0.08); S.box(-6.525, 0.03, -0.03, 0.8, 0.75, 0.04, 0x6f3a48, 'satin'); S.quad((-6.96, 0.78, -0.03), (-6.09, 0.78, -0.03), (-6.09, 2.66, -0.03), (-6.96, 2.66, -0.03), 0x44525a, 'pane'); S.rod((-6.2, 0.95, 0.03), (-6.2, 1.2, 0.03), 0.012, BRASS)
for a, b, c, d in UA: S.dead(a, b, c, d, -0.02, WHITE, 0xf2e6d8, sill=WHITE); S.box((a + b) / 2, d + 0.02, 0.02, 1.25, 0.12, 0.08, WHITE, 'satin', b=0.015)
S.box(-8.28, HA - 0.02, 0.02, 5.45, 0.18, 0.3, WHITE, 'satin', b=0.03); [S.box(A0 + 0.2 + i * 0.41, HA - 0.16, 0.06, 0.08, 0.14, 0.14, WHITE, 'satin', b=0.01) for i in range(13)]
S.awning(A0 + 0.1, -5.75, 2.88, 0.4, 0.95, 0x7f9f77, WHITE, 0.33)
S.room(A0 + 0.1, A1 - 0.1, 2.85, 1.5, 0xdfe6d2, floor=0x9a8f7a, z=-0.1)
for j, y in enumerate((0.5, 1.05, 1.6)):
    S.box(-8.9, y, -1.42, 3.4, 0.03, 0.26, 0xf0ead9, K)
    for i in range(10): x = -10.4 + i * 0.33; c = R.choice(((0xe4576a, 0xf08a9a), (0xf3c63a, 0xf7dc7a), (0xf5f0ea, 0xe6dccf), (0x9a5fc0, 0xc59ae0))); S.turn([(0.05, 0), (0.07, 0.16)], (0x8fa7a0, 0xc8713f)[i % 2], K, x, y + 0.03, -1.42, 9); [S.turn([(0.036, 0.02), (0.005, 0.045)], c[q % 2], K, x + 0.055 * math.cos(q * 1.3), y + 0.25 + 0.03 * (q % 3), -1.42 + 0.05 * math.sin(q * 1.3), 6) for q in range(4)]; S.turn([(0.02, 0), (0.07, 0.07), (0.05, 0.1)], 0x4f8a45, K, x, y + 0.17, -1.42, 7)
S.box(-6.5, 0, -1.2, 0.8, 0.95, 0.4, 0x6f3a48, K); S.turn([(0.05, 0), (0.07, 0.1)], BRASS, K, -6.5, 0.95, -1.2, 10)
for j in range(3):   # (steps with buckets outside)
    S.box(-8.9, 0, 0.32 + (2 - j) * 0.28, 2.9, 0.16 + j * 0.2, 0.27, OAK, b=0.006)
    for i in range(7): x = -10.15 + i * 0.415; z, y = 0.32 + (2 - j) * 0.28, 0.16 + j * 0.2; c = ((0xe4576a, 0xf39aa8), (0xf3c63a, 0xf08a2f), (0xf7f1ea, 0xf2d9dc), (0x8d57b8, 0xb98ad8), (0xd8343f, 0xe85d6a))[(i * 2 + j) % 5]; S.turn([(0.085, 0), (0.12, 0.24), (0.125, 0.245)], 0xa9b1b3, 'metal', x, y, z, 12); S.leaves(x, y + 0.33, z, 0.14, 0.13, 0.13, 26, (0x4a8a3e, 0x62a04c), 0.06, flowers=c); [S.turn([(0.034, 0.018), (0.012, 0.04)], R.choice(c), 'matte', x + 0.09 * math.cos(q * 2.4) * (0.4 + 0.6 * (q % 2)), y + 0.42 + 0.02 * (q % 3), z + 0.085 * math.sin(q * 2.4), 6) for q in range(6)]
# --- the book shop on the right: brick, a bay of books
B0, B1, HB = 5.8, 10.95, 6.95; WB, DB = (7.35, 10.4, 0.62, 2.7), (6.1, 7.05, 0.02, 2.7); UB = [(x - 0.42, x + 0.42, 4.3, 5.75) for x in (6.75, 8.38, 10.0)]
S.flat(B0, B1, HB, -0.02, 0xb9aea0, holes=[WB, DB] + UB); S.bricks(B0, B1, 3.5, HB, -0.014, 0x9a5a42, [(a - 0.06, b + 0.06, c - 0.1, d + 0.22) for a, b, c, d in UB])
S.box(8.375, 2.85, 0.03, 5.15, 0.65, 0.1, 0x24344f, 'satin', b=0.01); S.text('CORNER  BOOKS', 8.375, 3.03, 0.082, 0.3, 0xead9a8, 'matte', 0.015, fat=0.003)
for x in (B0 + 0.15, 7.2, B1 - 0.27): S.box(x, 0, 0.01, 0.28, 2.85, 0.1, 0x24344f, 'satin', b=0.01)
S.box(8.875, 0, 0.0, 3.05, 0.6, 0.06, 0x24344f, 'satin'); S.glazed(*WB, -0.02, 0x24344f, (2, 1), 0.08, sill=0x1b283d); S.pane(DB[0], DB[1], 0.02, 2.7, -0.02, 0x24344f, (1, 1), 0.08); S.box(6.575, 0.03, -0.03, 0.8, 0.75, 0.04, 0x2d4163, 'satin'); S.quad((6.14, 0.78, -0.03), (7.01, 0.78, -0.03), (7.01, 2.66, -0.03), (6.14, 2.66, -0.03), 0x44525a, 'pane'); S.rod((6.9, 0.95, 0.03), (6.9, 1.2, 0.03), 0.012, BRASS)
for a, b, c, d in UB: S.dead(a, b, c, d, -0.02, WHITE, 0xd9d2c0, sill=0xcfc4b0); S.box((a + b) / 2, d, 0.0, b - a + 0.16, 0.2, 0.05, 0xcfc4b0, b=0.01)
S.box(8.375, HB - 0.05, 0.03, 5.25, 0.22, 0.32, 0xcfc4b0, b=0.03); S.box(8.375, 6.35, 0.0, 5.15, 0.12, 0.08, 0xcfc4b0, b=0.02)
S.room(B0 + 0.1, B1 - 0.1, 2.85, 1.5, 0x5b4a3a, floor=0x6d4a2c, z=-0.1)
for j in range(6):
    y = 0.15 + j * 0.42; S.box(8.375, y, -1.42, 4.8, 0.03, 0.26, 0x4a2f1c, K); x = 6.05
    while x < 10.65: w = R.uniform(0.025, 0.05); h = R.uniform(0.2, 0.31); S.face(x + w / 2, y + 0.03, -1.31, w - 0.003, h, R.choice((0x8a2f2a, 0x2f4f6b, 0x3f6b45, 0xc9a04a, 0xe0d5bd, 0x5a3a6b, 0x7a4a2a, 0x24344f))); x += w + (0.12 if R.random() < 0.04 else 0)
S.box(8.875, 0.5, -0.45, 2.8, 0.05, 0.6, 0x4a2f1c, K)
for i in range(9): x = 7.65 + i * 0.31; c = R.choice((0x8a2f2a, 0x2f4f6b, 0x3f6b45, 0xc9a04a, 0x5a3a6b)); S.box(x, 0.55, -0.4 - 0.12 * (i % 2), 0.2, 0.28, 0.03, c, K, rx=-0.25); S.box(x, 0.68, -0.38 - 0.12 * (i % 2), 0.13, 0.05, 0.006, 0xf0e6cc, K, rx=-0.25)
S.box(6.6, 0.0, 0.62, 0.7, 0.75, 0.36, OAK, b=0.01); [S.box(6.33 + i * 0.06, 0.75, 0.62, 0.045, 0.22, 0.17, R.choice((0x8a2f2a, 0x2f4f6b, 0x3f6b45, 0xc9a04a, 0xe0d5bd))) for i in range(10)]; S.box(6.6, 0.4, 0.806, 0.5, 0.2, 0.008, WHITE); S.text('ALL  25 c', 6.6, 0.46, 0.811, 0.075, 0x8a2f2a)
# --- held up from behind
for x in (-9.6, -6.6, 6.8, 10.0): S.prop(x, 5.6, -0.1, 3.4)
for x in (-4.4, 0.2, 4.6): S.prop(x, 6.8, -0.1, 4.5)
# --- the terrace: tables with marble tops, bentwood chairs, bay trees, the menu on its easel
def table(x, z, r=0.35): S.turn([(0.2, 0), (0.21, 0.01), (0.06, 0.035), (0.028, 0.07), (0.028, 0.62), (0.07, 0.7)], DARK, 'satin', x, 0.012, z, 18); S.turn([(r - 0.01, 0), (r, 0.006), (r, 0.022), (r - 0.006, 0.028)], 0xe6e2da, 'satin', x, 0.712, z, 32); S.turn([(r + 0.004, 0.004), (r + 0.004, 0.02)], BRASS, 'metal', x, 0.712, z, 32, close=False)
def chair(x, z, ry):
    S.push(x, 0.012, z, ry); S.turn([(0.205, 0), (0.215, 0.012), (0.205, 0.026)], 0xc79a5c, 'satin', 0, 0.44, 0, 24); S.turn([(0.185, 0.0265), (0.001, 0.02)], 0xe2c48d, 'matte', 0, 0.44, 0, 20, close=False)
    for a in (0.7, 2.44, 3.85, 5.57): S.rod((0.22 * math.cos(a), 0, 0.22 * math.sin(a)), (0.17 * math.cos(a), 0.45, 0.17 * math.sin(a)), 0.013, 0x5a3218, 'satin', 7)
    for rr, ty, k in ((0.2, 0.44, 0.013), (0.12, 0.32, 0.009)): S.rope([(-rr, 0.44, -0.14 - 0.02), (-rr, 0.44 + ty * 0.6, -0.21)] + [(-rr * math.cos(PI * q / 8), 0.44 + ty * (0.6 + 0.4 * math.sin(PI * q / 8)), -0.215 - 0.015 * math.sin(PI * q / 8)) for q in range(1, 8)] + [(rr, 0.44 + ty * 0.6, -0.21), (rr, 0.44, -0.16)], k, 0x5a3218, 'satin', 5)
    S.rope([(0.16 * math.cos(2 * PI * q / 12), 0.2, 0.16 * math.sin(2 * PI * q / 12)) for q in range(13)], 0.008, 0x5a3218, 'satin', 4); S.pop()
T1, T2, T3, T4, T5 = (0.14, 2.52), (3.08, 3.5), (-4.1, 1.75), (4.35, 1.75), (-4.35, 3.95)
for t in (T1, T2, T3, T4, T5): table(*t)
for x, z, r in ((-0.62, 2.72, 1.75), (0.95, 2.58, -1.9), (3.86, 3.35, -1.4), (3.2, 4.28, 3.0), (-4.75, 1.6, 1.4), (-3.5, 1.35, -0.9), (4.95, 1.55, -1.3), (3.75, 1.25, 0.7), (-5.0, 3.85, 1.45), (-4.3, 3.2, 0.1)): chair(x, z, r)
Y = 0.74
S.saucer(-0.01, Y, 2.32); S.turn([(0.028, 0), (0.036, 0.006), (0.04, 0.085), (0.036, 0.085), (0.033, 0.012)], WHITE, 'satin', 0.225, Y, 2.5, 20, close=False); S.turn([(0.033, 0.012), (0.001, 0.0122)], WHITE, 'satin', 0.225, Y, 2.5, 16, close=False); S.rope([(0.262, Y + 0.068, 2.5), (0.288, Y + 0.064, 2.5), (0.288, Y + 0.03, 2.5), (0.26, Y + 0.024, 2.5)], 0.005, WHITE, 'satin')
S.turn([(0.035, 0), (0.042, 0.01), (0.03, 0.05), (0.036, 0.1)], 0xcfe0e4, 'glass', 0.18, Y, 2.74, 12); [S.turn([(0.004, 0), (0.004, 0.1), (0.026, 0.125), (0.01, 0.15)], c, 'matte', 0.18 + dx, Y + 0.05, 2.74 + dz, 7) for dx, dz, c in ((0, 0, 0xf3c63a), (0.022, 0.014, 0xf08a2f), (-0.02, 0.012, 0xf3c63a))]
S.saucer(-0.08, Y, 2.72, r=0.09); [S.turn([(0.012, 0), (0.026 - abs(q) * 0.007, 0.016), (0.012, 0.038)], 0xc88a45, 'matte', -0.08 + q * 0.025, Y + 0.008, 2.72 - abs(q) * 0.011, 8) for q in (-2, -1, 0, 1, 2)]
S.saucer(2.87, Y, 3.4); S.saucer(3.2, Y, 3.62); S.cup(3.2, Y + 0.006, 3.62, ry=2.2); S.box(3.22, Y, 3.36, 0.17, 0.006, 0.24, 0xf0ead9, ry=0.5); S.box(3.22, Y + 0.006, 3.36, 0.15, 0.002, 0.03, 0x33302b, ry=0.5)
for x, z in (T3, T4, T5): S.saucer(x + 0.1, Y, z + 0.06); S.cup(x + 0.1, Y + 0.006, z + 0.06, ry=1.0); S.turn([(0.032, 0), (0.03, 0.05), (0.036, 0.09)], 0xcfe0e4, 'glass', x - 0.12, Y, z - 0.05, 12)
def tree(x, z, h=1.0): S.turn([(0.15, 0), (0.2, 0.34), (0.215, 0.35), (0.215, 0.4), (0.19, 0.4), (0.185, 0.36)], TILE, 'matte', x, 0.012, z, 20, close=False); S.turn([(0.186, 0.36), (0.001, 0.37)], 0x3a2a1c, 'matte', x, 0.012, z, 16, close=False); S.rod((x, 0.36, z), (x + 0.01, h, z), 0.018, 0x6b4c30, 'matte', 8); S.leaves(x, h + 0.24, z, 0.3, 0.3, 0.3, 165, (0x3d6e35, 0x4f8440, 0x2f5a2b), 0.075)
tree(-1.62, 0.42); tree(0.02, 0.42); tree(5.35, 0.45); tree(-5.35, 0.45)
for x, z0, z1 in ((-5.3, 2.35, 4.45), (5.5, 2.35, 4.45)): S.box(x, 0, (z0 + z1) / 2, 0.34, 0.5, z1 - z0, GREEN, 'satin', b=0.012); S.box(x, 0.49, (z0 + z1) / 2, 0.38, 0.04, z1 - z0 + 0.04, GREEN2, 'satin', b=0.01); [S.leaves(x, 0.68, z0 + 0.2 + i * 0.283, 0.2, 0.18, 0.2, 46, (0x3d6e35, 0x4f8440), 0.08) for i in range(7)]
S.push(-3.2, 0.012, 3.62, ry=0.85)   # the easel: ash frame, a slate with today's list
for s in (-1, 1): S.push(0, 0, s * 0.19, rx=-s * 0.17); [S.box(q * 0.32, 0, 0, 0.045, 1.22, 0.028, OAK, 'satin', b=0.005) for q in (-1, 1)]; [S.box(0, y, 0, 0.62, 0.05, 0.026, OAK, 'satin', b=0.005) for y in (0.14, 1.14)]; S.box(0, 0.19, 0, 0.6, 0.96, 0.014, 0x262a27); s > 0 and S.chalk((("TODAY'S", 0xf0c468, 0.075), ('OAT-OIL  LATTE  .60',), ('CROISSANT  .30',), ('CINNAMON  ROLL  .40',), ('LEMON  CAKE  .45',), ('good  morning !', 0xe88a5a, 0.045)), 0, 1.0, 0.008, 0.036, 0.135); S.pop()
S.pop()
# --- his: the pot (origin: the middle of its grip, the spout to +x), the cup at the table, the cup he lifts to the street
S.part('Pot'); S.push(0.12, -0.09, 0); S.turn([(0.052, 0), (0.062, 0.008), (0.066, 0.05), (0.05, 0.125), (0.046, 0.15)], 0x2f6b8a, 'satin', n=22); S.turn([(0.048, 0.15), (0.05, 0.158), (0.02, 0.172), (0.012, 0.176), (0.014, 0.19), (0.004, 0.196)], 0x2f6b8a, 'satin', n=20); S.turn([(0.0665, 0.045), (0.0665, 0.053)], WHITE, 'satin', n=22, close=False)
S.rod((0.05, 0.045, 0), (0.1, 0.12, 0), 0.016, 0x2f6b8a, 'satin', 10, r2=0.009); S.rod((0.1, 0.12, 0), (0.115, 0.15, 0), 0.009, 0x2f6b8a, 'satin', 10, r2=0.01); S.rope([(-0.048, 0.14, 0), (-0.09, 0.145, 0), (-0.118, 0.125, 0), (-0.122, 0.07, 0), (-0.1, 0.035, 0), (-0.062, 0.03, 0)], 0.0085, DARK, 'satin', 8); S.pop()
for n in ('Cup', 'Cheers'): S.part(n); S.cup(0.056, -0.045, 0, drink=0x9a6238); S.turn([(0.026, 0.0185), (0.012, 0.0192), (0.001, 0.0194)], 0xf0dcc0, 'satin', 0.056, 0, 0, 14, close=False)
S.export('set-coffee')
