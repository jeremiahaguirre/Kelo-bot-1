"""Pacific Motors' lot after sheet C-101 (js/lamotors.js). blender -b -P tools/blender/la-motors/site.py
Parts: Lines (paint on the ground), Site (kerbs, fence of 2.44 m, gates, wash bay, trash enclosure, signs, stops), Lamp (one post, 8 m), Fence (its pickets), Shrub and ShrubFar (one, its foot at 0, 1 m round)."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from building import *
from set_lib import CLASSES
CLASSES['paint'] = (0.8, 0.0)
LINE, BLACK, KERB, BLOCK, CORR = 0xdfe0dc, 0x202327, 0xa9a59b, 0xb9b1a2, 0xc3c9cd
Y = 0.012


class Lot(Motors):
    def line(self, x0, z0, x1, z1, w=0.1, c=LINE):
        d = math.hypot(x1 - x0, z1 - z0); a, b = -(z1 - z0) / d * w / 2, (x1 - x0) / d * w / 2; self.quad((x0 + a, Y, z0 + b), (x1 + a, Y, z1 + b), (x1 - a, Y, z1 - b), (x0 - a, Y, z0 - b), c, 'paint')
    def words(self, t, x, z, ry, h, c=LINE): self.push(x, Y, z, ry, -PI / 2); self.text(t, 0, 0, 0, h, c, 'paint', 0.001); self.pop()
    def arrow(self, x, z, ry, l=2.2): self.push(x, 0, z, ry); self.line(0, -l / 2, 0, l / 2 - 0.6, 0.14); self.put([(-0.32, Y, l / 2 - 0.65), (0.32, Y, l / 2 - 0.65), (0, Y, l / 2)], [(2, 1, 0)], LINE, 'paint'); self.pop()
    def fence(self, x0, z0, x1, z1, h=2.44, step=0.14):
        """welded steel: posts of 60 mm each 2.4 m, two rails, pickets of 20"""
        L = math.hypot(x1 - x0, z1 - z0); self.push(x0, 0, z0, -math.atan2(z1 - z0, x1 - x0)); n = max(1, round(L / 2.4))
        for i in range(n + 1): self.box(L * i / n, 0, 0, 0.06, h + 0.05, 0.06, BLACK, 'satin')
        for y in (0.18, h - 0.22): self.box(L / 2, y, 0, L, 0.04, 0.035, BLACK, 'satin')
        was = self.now; self.part('Fence')
        for i in range(1, round(L / step)): x = i * step; a = 0.01; self.put([(x - a, 0.08, -a), (x + a, 0.08, -a), (x + a, 0.08, a), (x - a, 0.08, a), (x - a, h, -a), (x + a, h, -a), (x + a, h, a), (x - a, h, a)], [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], BLACK, 'satin')
        self.part(was)
        self.pop()
    def kerb(self, x0, x1, z0, z1, h=0.14, w=0.15, r=0.0):
        """a kerb round a bed, its corners rounded"""
        r = min(r or 0.35, (x1 - x0) / 2 - 0.01, (z1 - z0) / 2 - 0.01); P = []
        for cx, cz, a in ((x1 - r, z1 - r, 0), (x0 + r, z1 - r, 1), (x0 + r, z0 + r, 2), (x1 - r, z0 + r, 3)): P += [(cx, cz, (a + k / 4) * PI / 2) for k in range(5)]
        V = [q for cx, cz, t in P for q in ((cx + r * math.cos(t), 0, cz + r * math.sin(t)), (cx + r * math.cos(t), h, cz + r * math.sin(t)), (cx + (r - w) * math.cos(t), h, cz + (r - w) * math.sin(t)), (cx + (r - w) * math.cos(t), h - 0.05, cz + (r - w) * math.sin(t)))]; n = len(P)
        self.put(V, [f for i in range(n) for j in [(i + 1) % n] for f in ((4 * i + 1, 4 * j + 1, 4 * j, 4 * i), (4 * i + 2, 4 * j + 2, 4 * j + 1, 4 * i + 1), (4 * i + 3, 4 * j + 3, 4 * j + 2, 4 * i + 2))], KERB)
    def sign(self, t, x, z, ry, y=2.1, h=0.16, sub=None, bg=BLUE, w=None):
        w = w or max(len(t) * h * 0.74, len(sub or '') * h * 0.45) + 0.3; q = h * (3.2 if sub else 2.2); self.push(x, 0, z, ry)
        [self.box(s * (w / 2 - 0.12), 0, 0, 0.06, y + q, 0.06, SLATE, 'satin') for s in (-1, 1)]; self.box(0, y, 0.045, w, q, 0.03, bg, 'satin', b=0.005); self.text(t, 0, y + q - h * 1.6, 0.061, h, 0xf4f5f6, 'satin', 0.001); sub and self.text(sub, 0, y + h * 0.55, 0.061, h * 0.6, 0xf4f5f6, 'satin', 0.001); self.pop()
    def apron(self, x0, x1, dip=0.0, walk=4.0):
        """a drive over the pavement (frame: x along the street, +z on to the lot, 0 the lot's edge): concrete let into it, its lip laid down over the kerb to the gutter with a flare
        at both ends, and down to the lot; dip: how high the lot's paving lies there. The town's pavement top is at 0.031, the road at -0.025"""
        T, G, C = 0.041, -0.0205, 0xc0b9ac; k, o = -walk - 0.2, 0.62; a, b, f = x0, x1, 0.55
        self.put([(a, G, k - 0.42), (b, G, k - 0.42), (b, T, k + 0.05), (a, T, k + 0.05), (a - f, T, k + 0.05), (b + f, T, k + 0.05), (a - f, T - 0.008, k + 0.0), (b + f, T - 0.008, k + 0.0), (a, T, -0.25), (b, T, -0.25), (b, dip + 0.003, 0.4), (a, dip + 0.003, 0.4), (a, 0.0, -0.25), (b, 0.0, -0.25)], [(3, 2, 1, 0), (4, 3, 0), (4, 0, 6), (2, 5, 1), (5, 7, 1), (8, 9, 2, 3), (11, 10, 9, 8), (8, 12, 11), (9, 10, 13)], C)
        n = max(2, round((b - a) / 1.5)); [self.box(a + (b - a) * i / n, T - 0.002, (k - 0.25) / 2, 0.018, 0.0035, -0.25 - k, 0x857f75) for i in range(n + 1)]; [self.box((a + b) / 2, T - 0.002, z, b - a, 0.0035, 0.018, 0x857f75) for z in (k + 0.05, k + 1.35, k + 2.65, -0.25)]
    def access(self, x, z, ry):
        """the wheelchair sign, white on blue, 1.2 m"""
        self.push(x, 0, z, ry, -PI / 2); self.quad((-0.75, -0.75, Y), (0.75, -0.75, Y), (0.75, 0.75, Y), (-0.75, 0.75, Y), 0x1c55a5, 'paint')
        def bar(a, b, c, d, w): L = math.hypot(c - a, d - b); p, q = -(d - b) / L * w / 2, (c - a) / L * w / 2; self.quad((a - p, b - q, Y + 0.002), (c - p, d - q, Y + 0.002), (c + p, d + q, Y + 0.002), (a + p, b + q, Y + 0.002), LINE, 'paint')
        self.put([(-0.08 + 0.09 * math.cos(k * PI / 5), 0.5 + 0.09 * math.sin(k * PI / 5), Y + 0.002) for k in range(10)], [tuple(range(10))], LINE, 'paint'); bar(-0.08, 0.38, -0.05, 0.02, 0.1); bar(-0.05, 0.22, 0.2, 0.2, 0.07); bar(-0.05, 0.03, 0.22, 0.03, 0.1); bar(0.2, 0.05, 0.32, -0.34, 0.09)
        [bar(-0.06 + 0.32 * math.cos(a), -0.12 + 0.32 * math.sin(a), -0.06 + 0.32 * math.cos(a + 0.4), -0.12 + 0.32 * math.sin(a + 0.4), 0.07) for a in [1.9 + 0.38 * k for k in range(11)]]; self.pop()


def lines(S):
    S.part('Lines'); h = DEEP / 2; w = STALL / 2; done = set()
    for kind, x, z, way, _ in stalls():
        for s in (-1, 1):
            a = (x - h + 0.1, z + s * w, x + h - 0.1, z + s * w) if way == 'x' else (x + s * w, z - h + 0.1, x + s * w, z + h - 0.1); k = tuple(round(v, 2) for v in a)
            if k not in done: done.add(k); S.line(*a)
    for x in ROWS: S.line(x + DEEP, RZ, x + DEEP, RZ + RN * STALL)
    for x0, x1, z0, z1, way in ((1.3, 6.6, 14.2, 16.64, 'x'), (48.4, 50.4, 2.1, 7.4, 'z')):   # (the walkways beside the accessible bays)
        for i in range(5): t = (i + 0.5) / 5; S.line(x0 + (x1 - x0) * t - 0.4, z0 + 0.1, x0 + (x1 - x0) * t + 0.4, z1 - 0.1, 0.1, 0x3f7fc4) if way == 'x' else S.line(x0 + 0.1, z0 + (z1 - z0) * t - 0.4, x1 - 0.1, z0 + (z1 - z0) * t + 0.4, 0.1, 0x3f7fc4)
        [S.line(*q, 0.1, 0x3f7fc4) for q in ((x0, z0, x1, z0), (x0, z1, x1, z1), (x0, z0, x0, z1), (x1, z0, x1, z1))]
    S.access(5.4, 18.0, PI / 2); S.access(51.77, 6.2, PI)
    for x, z, ry in ((10.35, 44, 0), (10.35, 66, 0), (28.6, 50, PI), (28.6, 70, PI), (46.9, 52, 0), (46.9, 72, 0), (9.6, 28.6, -PI / 2), (30, 28.6, PI / 2), (58, 11.1, PI / 2), (74.6, 15, 0)): S.arrow(x, z, ry)
    S.words('CUSTOMER PARKING ONLY', 9.6, 22, PI / 2, 0.42); S.words('VISITOR PARKING', 62, 11.9, 0, 0.5); S.words('KEEP CLEAR', 25.5, 27.6, 0, 0.6); S.words('DELIVERY', 63.4, 58, 0, 0.95)
    for x0, z0, x1, z1 in ((54.5, 36, 54.5, 60), (72.2, 36, 72.2, 60), (54.5, 60, 72.2, 60)): S.line(x0, z0, x1, z1, 0.12, 0xd9b23a)
    for i in range(12): S.line(16 + i * 4.4, 28.55, 18 + i * 4.4, 28.55, 0.1, 0xd9b23a)


def site(S):
    S.part('Site'); L = LOT
    for x0, x1, z0, z1 in green(): S.kerb(x0, x1, z0, z1, r=0.7 if z1 - z0 < 1.5 and x1 - x0 < 12 else 0.35)
    S.push(0, 0, 0, PI / 2); S.apron(-31.9, -25.2); S.pop(); S.push(W, 0, 0, -PI / 2); S.apron(25.2, 31.9); S.pop()   # (the drive at Studio Way and at Station Street; none meets Ocean Avenue, as drawn)
    # the fence round the car lot, cut at the corner as drawn, and its gates
    c = 4.6; f = S.fence; z0, z1 = L['z0'], L['z1']; g0, g1 = GATE
    f(1.1, z0, g0, z0); f(g1, z0, L['x1'], z0); f(1.1, z0, 1.1, z1 - c + 0.1); f(1.1, z1 - c + 0.1, 1.1 + c, z1 + 0.1); f(1.1 + c, z1 + 0.1, L['x2'], z1 + 0.1); (x, a, b), (x2, a2, b2) = SLIDE
    f(x, z0, x, a); f(x, b, x, EQUIP['z0']); f(x, EQUIP['z0'], x2, EQUIP['z0']); f(x2, EQUIP['z0'], x2, a2); f(x2, b2, x2, z1 + 0.1)
    for p, ry in ((g0, -PI / 2 - 0.12), (g1, -PI / 2 + 0.12)): e = (p + 2.45 * math.cos(ry), z0 - 2.45 * math.sin(ry)); f(p, z0 + 0.09, e[0], e[1]); S.box(p, 0, z0, 0.12, 2.7, 0.12, BLACK, 'satin')
    for x, a, b, s in ((x + 0.16, a, b, 1), (x2 + 0.16, a2, b2, 1)): f(x, b - 0.3, x, b + (b - a) * 0.72); S.box(x, 0.0, (a + b) / 2 + (b - a) * 0.36, 0.05, 0.03, (b - a) * 1.72, STEEL, 'metal'); [S.box(x - 0.08, 0, q, 0.14, 2.75, 0.14, BLACK, 'satin') for q in (a, b)]
    # the delivery yard's wall, open to the drive and to the equipment yard
    y = YARD; wl = lambda x0, z0, x1, z1: S.box((x0 + x1) / 2, 0, (z0 + z1) / 2, abs(x1 - x0) + 0.2, 1.9, abs(z1 - z0) + 0.2, BLOCK) or S.box((x0 + x1) / 2, 1.9, (z0 + z1) / 2, abs(x1 - x0) + 0.28, 0.07, abs(z1 - z0) + 0.28, KERB)
    wl(y['x1'], 38.5, y['x1'], 78.9); wl(66.5, y['z1'], y['x1'], y['z1']); wl(65.1, 79.0, 66.9, 79.0); wl(70.6, 79.0, y['x1'], 79.0); wl(y['x1'], 79.0, y['x1'], 90.1); wl(65.05, 79.0, 65.05, 90.1)
    # the wash and detail bay: block walls, a steel roof on posts, open to the yard; hoses, brush, tank, drain
    x0, x1, a, b = WASH['x0'], WASH['x1'], WASH['z0'], WASH['z1']; m, n = (x0 + x1) / 2, (a + b) / 2
    S.box(m, 0.0, n, x1 - x0, 0.02, b - a, 0x9fb3bf, 'satin'); S.box(x0, 0, n, 0.2, 2.6, b - a, BLOCK); S.box(x1, 0, n, 0.2, 2.6, b - a, BLOCK); S.box(m, 0, b, x1 - x0 + 0.2, 3.9, 0.2, BLOCK); S.box(m, 0.021, n, 0.3, 0.004, b - a - 1.4, 0x33383d, 'satin')
    for q in (a + 0.15, n, b - 0.25): [S.box(p, 0, q, 0.16, 3.9, 0.16, BLUE, 'satin') for p in (x0 + 0.2, x1 - 0.2)]; S.box(m, 3.9, q, x1 - x0 + 0.5, 0.29, 0.14, BLUE, 'satin')
    r = round((x1 - x0 + 1) / 0.5)
    for i in range(r): p = x0 - 0.5 + (i + 0.5) * (x1 - x0 + 1) / r; S.box(p, 4.18, n, 0.3, 0.05, b - a + 1.1, CORR, 'satin'); S.box(p + 0.25, 4.18, n, 0.2, 0.02, b - a + 1.1, mix(CORR, 0, 0.1), 'satin')
    S.box(m, 3.55, a - 0.45, x1 - x0 + 0.9, 0.62, 0.06, BLUE, 'satin'); S.push(m, 0, a - 0.482, PI); S.text('WASH & DETAIL', 0, 3.7, 0, 0.34, 0xf4f5f6, 'satin', 0.003); S.pop()
    for q in (a + 3.5, a + 8.5): S.box(x0 + 0.3, 0, q, 0.4, 1.3, 0.6, BLUE, 'satin', b=0.02); S.rope([(x0 + 0.5, 1.1, q), (x0 + 0.8, 0.4, q + 0.3), (x0 + 0.7, 0.05, q + 0.8), (x0 + 0.55, 0.05, q + 0.2)], 0.018, DARK); S.box(m, 3.86, q, 5.5, 0.04, 0.2, ALU, 'satin'); S.box(m, 3.845, q, 5.4, 0.014, 0.14, 0xfff6e4, 'lamp'); [S.rod((m + k, 3.89, q), (m + k, 4.19, q), 0.012, ALU) for k in (-2, 2)]; S.box(x1 - 0.35, 0, q, 0.45, 1.8, 1.0, 0x77828c, 'satin', b=0.012)
    S.turn([(0.6, 0), (0.62, 0.05), (0.62, 1.7), (0.4, 1.95), (0.12, 2.0)], 0xe3e6e4, 'satin', x1 - 0.85, 0, b - 0.85, 22)
    # the trash enclosure, by the wall of the equipment yard
    u, v = 57.9, 65.0; [S.box(*q, BLOCK) for q in ((u - 1.35, 0, v, 0.2, 1.9, 2.3), (u + 1.35, 0, v, 0.2, 1.9, 2.3), (u, 0, v - 1.15, 2.9, 1.9, 0.2))]
    for s in (-1, 1): S.push(u + s * 1.25, 0, v + 1.16, 0 if s < 0 else PI); S.box(0.6, 0.1, 0, 1.18, 1.7, 0.05, 0x55606a, 'satin'); [S.box(0.6, k, 0.03, 1.18, 0.07, 0.03, SLATE, 'satin') for k in (0.25, 1.55)]; S.pop()
    S.put([(u - 0.95, 0.15, v - 0.8), (u + 0.95, 0.15, v - 0.8), (u + 0.95, 0.15, v + 0.4), (u - 0.95, 0.15, v + 0.4), (u - 0.95, 1.35, v - 0.95), (u + 0.95, 1.35, v - 0.95), (u + 0.95, 1.1, v + 0.65), (u - 0.95, 1.1, v + 0.65)], [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (6, 7, 3, 2), (7, 4, 0, 3), (5, 6, 2, 1)], 0x2f5c46, 'satin')
    [S.turn([(0.08, 0), (0.08, 0.16)], DARK, 'satin', u + a * 0.8, 0, v - 0.2 + b * 0.45, 10) for a in (-1, 1) for b in (-1, 1)]
    # the transformer of the utility strip; pallets and tyres in the yard
    S.box(53.7, 0, 66, 3.0, 0.12, 2.4, KERB); S.box(53.7, 0.12, 66, 1.9, 1.5, 1.4, 0x5d6f5c, 'satin', b=0.03); [S.box(53.7 + q * 0.47, 0.25, 66.71, 0.9, 1.25, 0.03, 0x667a64, 'satin') for q in (-1, 1)]; [S.turn([(0.08, 0), (0.08, 1.0), (0.04, 1.05)], 0xe0b32a, 'satin', 53.7 + q * 1.35, 0, 67.0, 12) for q in (-1, 1)]
    for i in range(6): [S.box(61.6 + k * 0.5, 0.0 + i * 0.112, 64.6, 0.1, 0.09, 1.0, 0xa98a60) for k in (-1, 0, 1)]; [S.box(61.6, 0.09 + i * 0.112, 64.15 + k * 0.18, 1.2, 0.022, 0.1, 0xb99a6e) for k in range(6)]
    for k in range(2): [S.tyre(63.4 + k * 0.72, i * 0.21, 64.7, 0, True) for i in range(5)]
    # wheel stops where bays meet a walk or a bed; the walks beside the building
    for kind, x, z, way, _ in stalls():
        if kind in ('visit', 'access', 'staff', 'yard'): S.box(*((x + (-1 if kind != 'yard' else 1) * 2.05, 0.0, z, 0.15, 0.11, 1.8) if way == 'x' else (x, 0.0, z + (-1 if z < 10 else 1) * 2.05, 1.8, 0.11, 0.15)), KERB, b=0.02)
    # signs, in right English
    S.sign('CUSTOMER & VISITOR PARKING', 0.75, 19.5, PI / 2, h=0.14, sub='PACIFIC MOTORS'); S.sign('CUSTOMER & VISITOR PARKING', 60.0, 1.0, PI, h=0.16); S.sign('INVENTORY LOT', 14.35, z0 - 0.16, PI, h=0.16, sub='NEW & PRE-OWNED VEHICLES'); S.sign('DELIVERY', 57.0, 32.9, PI, h=0.26, sub='CAR CARRIER LOADING & UNLOADING'); S.sign('STAFF PARKING', 69.0 + 4.0, 78.75, PI, y=2.0, h=0.16); S.sign('EQUIPMENT YARD', 68.4, 63.3, PI, h=0.16)
    for x, z, ry in ((1.12, 18.0, PI / 2), (51.77, 1.75, 0)): S.push(x, 0, z, ry); S.rod((0, 0, 0), (0, 2.2, 0), 0.025, ALU); S.box(0, 1.75, 0.03, 0.3, 0.45, 0.01, 0x1c55a5, 'satin'); S.text('P', 0, 1.88, 0.037, 0.2, 0xf4f5f6, 'satin', 0.001); S.pop()
    for z in (15.2, 16.9): S.turn([(0.08, 0), (0.08, 0.95), (0.04, 1.0)], 0xe0b32a, 'satin', SHOP - 0.45, 0, z + (0.45 if z > 16 else -0.45), 12)
    S.part('Lamp'); S.box(0, 0, 0, 0.45, 0.6, 0.45, KERB, b=0.03); S.rod((0, 0.6, 0), (0, 8.0, 0), 0.085, SLATE, 'satin', 12, 0.055); S.box(0, 7.96, 0, 1.7, 0.06, 0.07, SLATE, 'satin')
    for s in (-1, 1): S.box(s * 0.85, 7.93, 0, 0.62, 0.09, 0.32, SLATE, 'satin', b=0.02); S.box(s * 0.85, 7.915, 0, 0.52, 0.016, 0.24, 0xfff6e4, 'lamp')
    CLASSES['lamp'] = (0.6, 0.0)
    S.part('Shrub'); S.leaves(0, 0.72, 0, 1.0, 0.85, 1.0, 300, (0x4f7a3a, 0x3f6a31, 0x5d8a44, 0x35592b), 0.17)
    S.turn([(0.02, 0.02), (0.72, 0.18), (0.95, 0.62), (0.8, 1.15), (0.36, 1.48), (0.01, 1.52)], 0xff00ff, 'matte', n=9, close=False)
    S.part('ShrubFar'); S.leaves(0, 0.72, 0, 1.0, 0.85, 1.0, 72, (0x4f7a3a, 0x3f6a31, 0x5d8a44, 0x35592b), 0.42)
    # (its shadow from further off: one closed shape, told by its colour, js/lamotors.js laMotorsShade)
    S.turn([(0.02, 0.02), (0.72, 0.18), (0.95, 0.62), (0.8, 1.15), (0.36, 1.48), (0.01, 1.52)], 0xff00ff, 'matte', n=9, close=False)


if __name__ == '__main__':
    CLASSES['lamp'] = (0.6, 0.0); S = Lot(7); lines(S); site(S); S.export('site', OUT)
