"""The two rooms of the studio he uses for every job, furnished for what they are (js/lastudiolot.js LA_ROOMS): the casting and production offices, costume and make-up.
blender -b -P tools/blender/studio/set_rooms.py [-- casting|costume]
Metres, y up, the origin on the floor in the middle of the front; the room lies at -z. The shell, floor and ceiling are the building's (js/lashops.js laShopShell). Real sizes:
desk 740, seat 450, counter 1.05, make-up counter 750, rail 1.65, partitions 3.0 with doors of 2.1. What he takes stays the game's own (js/lastudio.js): notices, sides, shelves' pieces."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set_street import Street, mix, PI
WHITE, CREAM, DARK, STEEL, BRASS, OAK, WALNUT, NAVY, TEAL, MUST, RUST, GREEN, GREY, PAPER = 0xf1ede4, 0xe6dcc6, 0x232428, 0xb9bfc4, 0xc49a45, 0xa97a48, 0x6a432a, 0x24344f, 0x2f6d70, 0xd19a35, 0xb0502f, 0x3f7a45, 0x8d9298, 0xf6f1e2
WARM = 0xfff0cf


class Room(Street):
    def wall(self, x0, x1, h, z, c, holes=(), t=0.1, base=WALNUT, ry=0, at=(0, 0)):
        """a partition with openings, a skirting on both sides"""
        self.push(at[0], 0, at[1], ry); xs = sorted({x0, x1, *[q for o in holes for q in o[:2]]}); ys = sorted({0, h, *[q for o in holes for q in o[2:]]})
        for a, b in zip(xs, xs[1:]):
            for e, f in zip(ys, ys[1:]):
                if not any(o[0] <= a and b <= o[1] and o[2] <= e and f <= o[3] for o in holes): self.box((a + b) / 2, e, z, b - a, f - e, t, c)
        run = [(x0, x1)]
        for o in holes:
            if o[2] < 0.1: run = [s for a, b in run for s in ((a, min(b, o[0])), (max(a, o[1]), b)) if s[1] - s[0] > 0.05]
        for a, b in run: [self.box((a + b) / 2, 0, z + q * (t / 2 + 0.008), b - a, 0.11, 0.016, base, 'satin') for q in (-1, 1)]
        self.pop()
    def swivel(self, x, z, ry, c=NAVY, y=0.0):
        self.push(x, y, z, ry); [self.push(0, 0, 0, k * 2 * PI / 5) or self.box(0.14, 0.055, 0, 0.27, 0.035, 0.045, DARK, 'satin') or self.turn([(0.028, 0), (0.028, 0.05)], DARK, 'satin', 0.26, 0, 0, 8) or self.pop() for k in range(5)]; self.rod((0, 0.07, 0), (0, 0.42, 0), 0.025, STEEL)
        self.box(0, 0.42, 0, 0.48, 0.08, 0.46, c, b=0.03); self.box(0, 0.56, -0.23, 0.44, 0.46, 0.07, c, b=0.03, rx=-0.12); self.rod((0, 0.44, -0.2), (0, 0.62, -0.26), 0.018, STEEL); [self.box(q * 0.26, 0.62, 0, 0.05, 0.03, 0.26, DARK, 'satin', b=0.01) or self.rod((q * 0.26, 0.45, 0.0), (q * 0.26, 0.62, 0.0), 0.012, STEEL) for q in (-1, 1)]; self.pop()
    def side(self, x, z, ry, c=OAK, pad=MUST):
        """a plain wooden chair, its seat at 450"""
        self.push(x, 0, z, ry); [self.box(a * 0.18, 0, b * 0.18, 0.035, 0.44 if b > 0 else 0.86, 0.035, c, 'satin') for a in (-1, 1) for b in (-1, 1)]; self.box(0, 0.42, 0, 0.42, 0.03, 0.42, c, 'satin', b=0.006); self.box(0, 0.45, 0.01, 0.38, 0.03, 0.36, pad, b=0.012); [self.box(0, y, -0.18, 0.36, 0.07, 0.02, c, 'satin', b=0.005) for y in (0.6, 0.76)]; self.pop()
    def desk(self, x, z, ry, w=1.6, d=0.75, c=WALNUT, front=True):
        self.push(x, 0, z, ry); self.box(0, 0.7, 0, w, 0.04, d, c, 'satin', b=0.008)
        for q in (-1, 1): self.box(q * (w / 2 - 0.22), 0.03, 0, 0.4, 0.67, d - 0.08, mix(c, 0, 0.15), 'satin', b=0.005); [self.box(q * (w / 2 - 0.22), 0.08 + k * 0.21, -d / 2 + 0.035, 0.35, 0.18, 0.012, c, 'satin', b=0.004) or self.box(q * (w / 2 - 0.22), 0.17 + k * 0.21, -d / 2 + 0.025, 0.1, 0.014, 0.014, BRASS, 'metal') for k in range(3)]
        front and self.box(0, 0.2, d / 2 - 0.05, w - 0.8, 0.5, 0.02, mix(c, 0, 0.1), 'satin'); self.pop()
    def lamp(self, x, y, z, c=GREEN): self.turn([(0.08, 0), (0.08, 0.015), (0.015, 0.03), (0.012, 0.3)], BRASS, 'metal', x, y, z, 14); self.turn([(0.12, 0.27), (0.1, 0.33), (0.035, 0.38), (0.01, 0.385)], c, 'satin', x, y, z, 16, close=False); self.turn([(0.108, 0.285), (0.001, 0.284)], WARM, 'glow', x, y, z, 14, close=False)
    def phone(self, x, y, z, ry=0.0, c=DARK): self.push(x, y, z, ry); self.box(0, 0, 0, 0.17, 0.05, 0.2, c, 'satin', b=0.015); self.turn([(0.045, 0.05), (0.04, 0.062), (0.015, 0.064)], WHITE, 'satin', 0, 0, 0.03, 12); self.box(0, 0.07, -0.06, 0.22, 0.03, 0.045, c, 'satin', b=0.012); self.box(0, 0.04, -0.06, 0.08, 0.035, 0.04, c, 'satin'); self.pop()
    def writer(self, x, y, z, ry=0.0, c=TEAL): self.push(x, y, z, ry); self.box(0, 0, 0, 0.36, 0.07, 0.34, c, 'satin', b=0.015); self.box(0, 0.06, -0.07, 0.34, 0.09, 0.18, c, 'satin', b=0.02); self.rod((-0.2, 0.17, -0.06), (0.2, 0.17, -0.06), 0.022, DARK, 'satin'); self.box(0, 0.17, -0.09, 0.21, 0.2, 0.004, PAPER, rx=-0.25); [self.box(-0.13 + 0.029 * k, 0.072, 0.03 + r * 0.032, 0.02, 0.012, 0.02, WHITE, 'satin') for r in range(4) for k in range(10)]; self.pop()
    def papers(self, x, y, z, n=3, c=PAPER): [self.box(x + self.R.uniform(-0.02, 0.02), y + k * 0.012, z + self.R.uniform(-0.02, 0.02), 0.21, 0.01, 0.29, c, ry=self.R.uniform(-0.2, 0.2)) for k in range(n)]
    def cabinet(self, x, z, ry, n=4, c=GREY): self.push(x, 0, z, ry); self.box(0, 0, 0, 0.46, 0.33 * n + 0.03, 0.62, c, 'satin', b=0.006); [self.box(0, 0.03 + k * 0.33, 0.315, 0.42, 0.3, 0.012, mix(c, 0xffffff, 0.12), 'satin', b=0.004) or self.box(0, 0.2 + k * 0.33, 0.33, 0.1, 0.018, 0.018, STEEL, 'metal') or self.box(0, 0.25 + k * 0.33, 0.323, 0.08, 0.035, 0.004, PAPER) for k in range(n)]; self.pop()
    def shelf(self, x, z, ry, w=1.6, h=2.0, d=0.32, n=5, c=WALNUT, fill=None):
        self.push(x, 0, z, ry); [self.box(q * (w / 2 - 0.015), 0, 0, 0.03, h, d, c, 'satin') for q in (-1, 1)]; self.box(0, 0, -d / 2 + 0.008, w, h, 0.012, mix(c, 0, 0.2))
        for k in range(n + 1): self.box(0, 0.06 + (h - 0.1) * k / n, 0, w - 0.05, 0.025, d - 0.01, c, 'satin')
        for k in range(n):
            y = 0.085 + (h - 0.1) * k / n; fill and fill(self, y, w - 0.1, d, (h - 0.1) / n - 0.04, k)
        self.pop()
    def books(self, y, w, d, h, k):
        x = -w / 2
        while x < w / 2 - 0.05: t = self.R.uniform(0.025, 0.055); q = min(h, self.R.uniform(0.2, 0.3)); self.face(x + t / 2, y, d / 2 - 0.07, t - 0.004, q, self.R.choice((0x8a2f2a, 0x2f4f6b, 0x3f6b45, 0xc9a04a, 0xe0d5bd, 0x5a3a6b, 0x7a4a2a)), 'matte'); self.put([(x, y + q, d / 2 - 0.07), (x + t - 0.004, y + q, d / 2 - 0.07), (x + t - 0.004, y + q, -d / 2 + 0.03), (x, y + q, -d / 2 + 0.03)], [(0, 1, 2, 3)], PAPER); x += t + (0.16 if self.R.random() < 0.06 else 0)
    def cans(self, y, w, d, h, k):
        for i in range(int(w / 0.42)):
            for j in range(self.R.randrange(2, 6)): self.turn([(0.17, 0), (0.17, 0.036), (0.15, 0.04)], (STEEL, 0x9a8a55, 0x6f7a80)[(i + j) % 3], 'metal', -w / 2 + 0.22 + i * 0.42, y + j * 0.042, 0, 16)
    def frame(self, x, y, z, w, h, ry, paint): self.push(x, y, z, ry); self.box(0, 0, 0.012, w, h, 0.024, DARK, 'satin', b=0.005); self.push(0, 0.03, 0.026); paint(self, w - 0.06, h - 0.06); self.pop(); self.pop()
    def onesheet(self, x, z, ry, t, u, c1, c2, c3, y=1.05):
        def p(S, w, h):
            S.sheet(-w / 2, w / 2, 0, h, 0, lambda X, Y, Z: mix(c1, c2, 0.0), 1, 1, 'satin'); S.box(0, h * 0.42, 0, w, h * 0.2, 0.001, mix(c1, c2, 0.5), 'satin'); S.push(w * 0.1, h * 0.62, 0.002, rx=PI / 2); S.turn([(w * 0.24, 0), (0.001, 0.001)], c3, 'satin', n=20, close=False); S.pop()
            S.ridge(-w / 2, w / 2, 0.0, lambda X: h * (0.3 + 0.05 * math.sin(X * 13) + 0.03 * math.sin(X * 29)), 0.004, mix(c1, 0, 0.55), 14, 'satin'); S.text(t, 0, h * 0.15, 0.006, 0.075, c3, 'satin', 0.002); S.text(u, 0, h * 0.06, 0.006, 0.055, c3, 'satin', 0.002)
        self.frame(x, y, z, 0.75, 1.1, ry, p)
    def plant(self, x, z, h=1.5, pot=TEAL, y=0.0):
        self.turn([(0.16, 0), (0.21, 0.36), (0.225, 0.36), (0.225, 0.4), (0.19, 0.4), (0.185, 0.36)], pot, 'satin', x, y, z, 18, close=False); self.turn([(0.186, 0.36), (0.001, 0.37)], 0x3a2a1c, 'matte', x, y, z, 12, close=False)
        for i in range(15):   # (long bent leaves)
            a, l, up = i * 2.4, self.R.uniform(0.35, 0.6), self.R.uniform(0.55, 1.0) * (h - 0.4); P = [(l * t * t * math.cos(a), 0.36 + up * math.sin(t * 1.9) / math.sin(1.9) * (1.0 if t < 1 else 0.96), l * t * t * math.sin(a)) for t in (0, 0.35, 0.65, 0.85, 1.0)]; W = (0.012, 0.045, 0.06, 0.04, 0.003); px, pz = -math.sin(a), math.cos(a)
            V = [q for (X, Y, Z), w in zip(P, W) for q in ((x + X + px * w, y + Y, z + Z + pz * w), (x + X - px * w, y + Y, z + Z - pz * w))]; self.both(V, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(4)], (0x3d7a3c, 0x4f8f45, 0x2f6a35)[i % 3], 'matte', True)
    def rug(self, x, z, w, d, c1, c2): self.box(x, 0.002, z, w, 0.01, d, c1); [self.box(x, 0.012, z + q * (d / 2 - 0.16), w - 0.24, 0.001, 0.05, c2) for q in (-1, 1)]; [self.box(x + q * (w / 2 - 0.16), 0.012, z, 0.05, 0.001, d - 0.3, c2) for q in (-1, 1)]
    def sofa(self, x, z, ry, w=2.0, c=TEAL):
        self.push(x, 0, z, ry); [self.rod((a * (w / 2 - 0.1), 0, b * 0.3), (a * (w / 2 - 0.13), 0.14, b * 0.27), 0.018, WALNUT, 'satin') for a in (-1, 1) for b in (-1, 1)]; self.box(0, 0.13, 0, w, 0.16, 0.82, mix(c, 0, 0.15), b=0.03); self.box(0, 0.25, -0.33, w, 0.58, 0.18, c, b=0.06, rx=-0.1); n = round(w / 0.66)
        for i in range(n): self.box(-w / 2 + 0.12 + (w - 0.24) * (i + 0.5) / n, 0.28, 0.05, (w - 0.24) / n - 0.01, 0.16, 0.64, c, b=0.04)
        [self.box(q * (w / 2 - 0.06), 0.2, 0, 0.13, 0.42, 0.82, c, b=0.05) for q in (-1, 1)]; self.pop()
    def tube(self, x, y, z, l, ry=0): self.push(x, y, z, ry); self.box(0, 0.02, 0, l, 0.05, 0.16, WHITE, 'satin', b=0.01); self.box(0, 0.0, 0, l - 0.06, 0.022, 0.1, 0xfff6e4, 'glow'); self.pop()


def casting():
    S = Room(21); R = S.R; W2, D = 24.05, 14.9   # (his ways: along z -1.3 to -2.6 to the board in the west, back along -4.8 through the opening to the audition room)
    # --- the wall between lobby and audition room with its opening, the glazed offices at the back
    AX = 1.25
    S.push(AX, 0, 0, ry=PI / 2); S.wall(0.35, 14.7, 3.0, 0, 0xe9e3d4, [(4.0, 5.5, 0, 2.3)], 0.12); [S.box(q, 0, 0, 0.09, 2.38, 0.18, WALNUT, 'satin', b=0.01) for q in (3.96, 5.54)]; S.box(4.75, 2.3, 0, 1.67, 0.1, 0.18, WALNUT, 'satin', b=0.01); S.box(7.2, 2.5, 0, 14.0, 0.05, 0.14, WALNUT, 'satin'); S.pop()
    S.push(AX - 0.07, 0, -4.75, ry=-PI / 2); S.text('AUDITIONS', 0, 2.52, 0.0, 0.13, WALNUT, 'satin', 0.01); S.pop(); S.box(AX - 0.13, 2.62, -3.6, 0.14, 0.14, 0.3, DARK, 'satin', b=0.01); S.push(AX - 0.205, 2.65, -3.6, ry=-PI / 2); S.text('QUIET', 0, 0, 0, 0.07, 0xff5a3c, 'glow', 0.004); S.pop()
    OZ = -10.2; names = ('ACCOUNTS', 'STORY', 'DIRECTOR', 'PRODUCER'); w = 5.6; X0 = -22.0
    for i in range(4):
        a, b = X0 + i * w, X0 + (i + 1) * w; d0 = a + 0.45; holes = [(d0, d0 + 0.95, 0, 2.15), (d0 + 1.3, b - 0.4, 0.95, 2.15)]
        S.wall(a, b, 3.0, OZ, 0xe9e3d4, holes, 0.1); S.box((a + b) / 2, 2.4, OZ, w, 0.05, 0.13, WALNUT, 'satin'); S.glazed(d0 + 1.3, b - 0.4, 0.95, 2.15, OZ, WALNUT, (4, 1), 0.06); [S.box(q, 0, OZ, 0.07, 2.18, 0.13, WALNUT, 'satin') for q in (d0 - 0.02, d0 + 0.97)]; S.box(d0 + 0.475, 2.15, OZ, 1.08, 0.07, 0.13, WALNUT, 'satin')
        S.push(d0, 0.01, OZ - 0.02, ry=1.25); [S.box(q, 0, 0, 0.13, 2.1, 0.04, OAK, 'satin') for q in (0.065, 0.865)]; S.box(0.465, 0, 0, 0.7, 0.95, 0.04, OAK, 'satin'); S.box(0.465, 1.98, 0, 0.7, 0.12, 0.04, OAK, 'satin'); S.quad((0.13, 0.95, 0), (0.8, 0.95, 0), (0.8, 1.98, 0), (0.13, 1.98, 0), 0x44525a, 'pane'); S.rod((0.85, 1.0, 0.02), (0.85, 1.0, 0.07), 0.022, BRASS); S.pop()
        S.text(names[i], d0 + 2.0, 2.5, OZ + 0.052, 0.13, WALNUT, 'satin', 0.01)
        S.push(b, 0, 0, ry=PI / 2); S.wall(-OZ, 14.65, 3.0, 0, 0xe9e3d4, (), 0.1); S.pop()
        cx = a + 3.2; c = (MUST, TEAL, RUST, NAVY)[i]; S.rug(cx, -12.5, 3.2, 2.4, mix(c, 0x3a342c, 0.45), CREAM); S.desk(cx, -12.7, 0); S.swivel(cx, -13.5, 0, c); [S.side(cx + q * 0.5, -11.7, PI - q * 0.2, OAK, c) for q in (-1, 1)]
        S.lamp(cx - 0.62, 0.74, -12.75, c); S.phone(cx + 0.55, 0.74, -12.6, 0.3); S.papers(cx + 0.05, 0.74, -12.6, 3); i < 2 and S.writer(cx - 0.15, 0.74, -12.8, PI); S.shelf(b - 1.25, -14.55, 0, 1.9, 2.1, 0.32, 5, WALNUT, Room.books if i != 2 else Room.cans); S.cabinet(a + 0.4, -14.3, 0); S.tube(cx, 2.86, -12.4, 1.6)
        if i == 1:   # (story: cards on a board, a film told in rows)
            S.box(cx - 1.2, 1.0, -14.62, 2.0, 1.25, 0.03, 0xb08a5a); [S.box(cx - 2.05 + k * 0.28, 1.95 - r * 0.24, -14.6, 0.2, 0.15, 0.004, (PAPER, 0xf3d98a, 0xbfdce0)[(k + r) % 3], rz=R.uniform(-0.06, 0.06)) for r in range(4) for k in range(7) if (k * r) % 5 != 4]
        elif i == 2:   # (the director: drawn pictures of the scenes, a model of a set)
            S.box(cx - 1.2, 1.0, -14.62, 2.0, 1.25, 0.03, 0x3c4048); [S.box(cx - 1.95 + k * 0.5, 1.75 - r * 0.38, -14.6, 0.42, 0.26, 0.004, PAPER) or S.box(cx - 1.95 + k * 0.5, 1.79 - r * 0.38, -14.597, 0.36, 0.09 + 0.03 * ((k + r) % 3), 0.003, (0x8a94a0, 0x5d6874, 0xb9a78a)[(k * 2 + r) % 3]) for r in range(3) for k in range(4)]
        elif i == 3: S.onesheet(cx - 1.4, -14.63, 0, 'THE LAST', 'ORCHARD', 0x8a3b1c, 0xffb45a, 0xffe9c4); S.onesheet(cx - 0.5, -14.63, 0, 'STARLIGHT', 'RUN', 0x0b1b33, 0x38bdf8, 0xf1f5f9); [S.turn([(0.05, 0), (0.05, 0.03), (0.018, 0.05), (0.03, 0.12), (0.045, 0.2), (0.02, 0.26), (0.03, 0.3), (0.001, 0.33)], 0xd9ac4c, 'metal', b - 1.25 + q, 2.02, -14.5, 12) for q in (-0.4, 0, 0.4)]
        else: S.box(cx - 1.3, 1.1, -14.62, 1.5, 1.0, 0.03, WHITE, b=0.01); [S.box(cx - 1.3, 1.25 + k * 0.13, -14.603, 1.35, 0.008, 0.002, GREY) for k in range(6)]; [S.box(cx - 1.85 + k * 0.16, 1.18, -14.602, 0.1, 0.1 + 0.09 * ((k * 3) % 7), 0.003, (TEAL, MUST, RUST)[k % 3]) for k in range(8)]
    # --- reception: a counter by the door, its bell and book, a screen of oak behind with the house's name
    RX, RZ = -4.2, -7.5; S.box(RX, 0, RZ, 3.0, 1.0, 0.55, WALNUT, 'satin', b=0.01); S.box(RX, 1.0, RZ + 0.02, 3.2, 0.05, 0.72, 0xd8d2c6, 'satin', b=0.012); [S.box(RX - 1.32 + k * 0.33, 0.12, RZ + 0.283, 0.26, 0.76, 0.014, mix(WALNUT, OAK, 0.35), 'satin', b=0.005) for k in range(9)]; S.box(RX, 0.0, RZ + 0.24, 2.9, 0.08, 0.1, DARK, 'satin')
    S.swivel(RX - 0.2, RZ - 0.85, 0.2, TEAL); S.phone(RX + 0.9, 1.05, RZ - 0.02, 0.2, WHITE); S.turn([(0.05, 0), (0.05, 0.01), (0.04, 0.035), (0.01, 0.05), (0.006, 0.06)], BRASS, 'metal', RX + 0.35, 1.05, RZ + 0.18, 14); S.box(RX - 0.5, 1.05, RZ + 0.12, 0.42, 0.02, 0.3, WHITE, ry=0.1); S.box(RX - 0.5, 1.07, RZ + 0.12, 0.008, 0.002, 0.29, GREY, ry=0.1); S.lamp(RX - 1.25, 1.05, RZ, RUST)
    S.turn([(0.05, 0), (0.08, 0.08), (0.05, 0.2), (0.06, 0.24)], TEAL, 'satin', RX + 1.3, 1.05, RZ, 14); S.leaves(RX + 1.3, 1.42, RZ, 0.2, 0.17, 0.2, 70, (0x4a8a3e, 0x62a04c), 0.07, flowers=(0xf3c63a, 0xf08a2f, 0xf7f1ea))
    S.box(RX, 0, RZ - 1.6, 4.2, 2.5, 0.08, WALNUT, 'satin'); [S.box(RX - 2.0 + k * 0.2, 0.05, RZ - 1.553, 0.13, 2.4, 0.02, OAK, 'satin', b=0.005) for k in range(21)]; S.box(RX, 1.62, RZ - 1.53, 3.3, 0.6, 0.03, NAVY, 'satin', b=0.01); S.text('CASTING  &  PRODUCTION', RX, 1.84, RZ - 1.513, 0.17, 0xf0dca8, 'satin', 0.014); S.text('KELO  STUDIOS', RX, 1.69, RZ - 1.513, 0.075, 0xf0dca8, 'satin', 0.008)
    # --- where one waits: sofas about a low table with magazines, a water cooler, a clock, the house's films on the walls
    S.rug(-14.5, -7.4, 4.8, 3.4, 0x7d3b2c, CREAM); S.sofa(-14.5, -8.75, 0, 2.4, TEAL); S.sofa(-16.6, -7.3, PI / 2, 1.7, MUST); S.sofa(-12.4, -7.3, -PI / 2, 1.7, MUST); S.box(-14.5, 0.34, -7.3, 1.3, 0.035, 0.7, WALNUT, 'satin', b=0.01); [S.rod((-14.5 + a * 0.55, 0.01, -7.3 + b * 0.27), (-14.5 + a * 0.5, 0.35, -7.3 + b * 0.24), 0.016, WALNUT, 'satin') for a in (-1, 1) for b in (-1, 1)]
    for k, (dx, dz, c) in enumerate(((-0.35, 0.08, RUST), (-0.05, -0.1, TEAL), (0.3, 0.1, NAVY), (0.32, 0.08, MUST))): S.box(-14.5 + dx, 0.376 + (0.006 if k == 3 else 0), -7.3 + dz, 0.21, 0.006, 0.28, c, 'satin', ry=0.3 * k); S.box(-14.5 + dx, 0.382 + (0.006 if k == 3 else 0), -7.3 + dz, 0.13, 0.001, 0.12, PAPER, 'satin', ry=0.3 * k)
    S.box(-10.6, 0, -9.7, 0.32, 0.95, 0.32, WHITE, 'satin', b=0.02); S.turn([(0.05, 0.95), (0.13, 1.03), (0.135, 1.33), (0.11, 1.38), (0.03, 1.39)], 0x9fc9d6, 'glass', -10.6, 0, -9.7, 18); S.box(-10.6, 0.7, -9.53, 0.2, 0.02, 0.1, GREY, 'satin'); [S.box(-10.6 + q * 0.05, 0.85, -9.52, 0.025, 0.05, 0.04, (0x3a78b0, 0xb03a28)[q > 0], 'satin') for q in (-1, 1)]
    for x, z, h in ((-18.2, -8.9, 1.7), (-10.9, -5.9, 1.4), (-1.0, -9.6, 1.7), (-23.3, -9.5, 1.6)): S.plant(x, z, h, (TEAL, RUST, MUST)[int(abs(x)) % 3])
    films = (('MIDNIGHT', 'EXPRESS WEST', 0x16324f, 0xd98a4a, 0xf7d774), ('DINER', 'AT DAWN', 0x1f2937, 0xf59e0b, 0xffe2b0), ('RAIN ON', 'PIER 4', 0x0f172a, 0x94a3b8, 0xe2e8f0), ('VALLEY OF', 'THE PINES', 0x064e3b, 0x6ee7b7, 0xeafbe7), ('ENCORE', 'AT THE ROXY', 0x4c0519, 0xfb7185, 0xffe4e6), ('DUST AND', 'DAYLIGHT', 0x3b1d0e, 0xfbbf24, 0xffedc0))
    for k, f in enumerate(films): S.onesheet(-20.5 + k * 1.6, -0.42, PI, *f)   # (on the inside of the front, west of the window)
    S.push(AX - 0.07, 2.62, -7.2, ry=-PI / 2); S.push(0, 0, 0, rx=PI / 2); S.turn([(0.19, 0), (0.19, 0.04), (0.17, 0.045)], WALNUT, 'satin', n=26); S.turn([(0.168, 0.046), (0.001, 0.047)], WHITE, 'satin', n=24, close=False); S.pop(); S.rod((0, 0, 0.05), (0.06, 0.07, 0.05), 0.006, DARK, 'satin', 4); S.rod((0, 0, 0.05), (-0.02, 0.13, 0.05), 0.005, DARK, 'satin', 4); S.pop()
    # --- the audition room: a grey cloth behind his mark's far side, soft lamps, chairs along the wall, the director's things on the table's side
    S.box(5.6, 0, -11.2, 4.6, 0.02, 0.05, STEEL, 'metal'); [S.rod((x, 0, -11.2), (x, 2.75, -11.2), 0.02, STEEL) or S.box(x, 0, -11.2, 0.6, 0.03, 0.06, STEEL, 'metal') or S.box(x, 0, -11.2, 0.06, 0.03, 0.6, STEEL, 'metal') for x in (3.2, 8.0)]; S.rod((3.1, 2.72, -11.2), (8.1, 2.72, -11.2), 0.02, STEEL); S.cloth(3.25, 7.95, 0.04, 2.7, -11.17, 0x5a6470, 26, 0.045)
    for x, a in ((3.0, 0.5), (8.4, -0.5)):   # (soft lamps on stands, turned to his mark)
        S.push(x, 0, -8.3, ry=a); [S.push(0, 0, 0, k * 2.094) or S.rod((0, 0.45, 0), (0.5, 0.02, 0), 0.013, DARK, 'satin', 6) or S.pop() for k in range(3)]; S.rod((0, 0.02, 0), (0, 1.95, 0), 0.016, STEEL); S.push(0, 2.05, 0.02, rx=0.28); S.box(0, -0.35, 0, 0.95, 0.7, 0.12, DARK, 'satin', b=0.02); S.box(0, -0.31, 0.062, 0.87, 0.62, 0.012, 0xfff3dc, 'glow'); S.pop(); S.pop()
    for k in range(4): S.side(1.75, -8.9 - k * 0.75, PI / 2, OAK, (TEAL, MUST)[k % 2])
    S.box(2.6, 0.0, -0.8, 1.6, 0.78, 0.45, WALNUT, 'satin', b=0.01); S.turn([(0.07, 0), (0.075, 0.2), (0.05, 0.24)], STEEL, 'metal', 2.1, 0.78, -0.8, 14); [S.cup(2.45 + 0.13 * k, 0.78, -0.75) for k in range(4)]; S.papers(3.15, 0.78, -0.8, 5)
    S.wall(0.35, 14.7, 3.0, 0, 0xe9e3d4, [(4.0, 5.2, 0, 2.2)], 0.12, ry=PI / 2, at=(11.0, 0)); S.push(10.93, 0, -4.6, ry=-PI / 2); [S.box(q * 0.64, 0, 0, 0.09, 2.25, 0.05, WALNUT, 'satin') for q in (-1, 1)]; S.box(0, 2.2, 0, 1.37, 0.09, 0.05, WALNUT, 'satin'); S.text('READING  ROOM', 0, 2.4, 0.0, 0.11, WALNUT, 'satin', 0.01); S.pop()
    for k in range(3): S.box(10.92, 1.0, -7.4 - k * 1.5, 0.03, 1.2, 1.2, (0x74808c, 0x67737f)[k % 2], b=0.015)   # (sound panels)
    # --- the reading room: the long table with everybody's script, the scenes of the film on the wall
    S.rug(17.2, -7.2, 9.6, 4.6, NAVY, CREAM); S.box(17.2, 0.7, -7.2, 6.8, 0.045, 1.5, OAK, 'satin', b=0.012); [S.box(17.2 + q * 2.7, 0, -7.2, 0.12, 0.7, 1.1, WALNUT, 'satin', b=0.01) for q in (-1, 0, 1)]
    for k in range(7):
        for s in (-1, 1): x = 14.4 + k * 0.93; S.side(x, -7.2 - s * 1.12, 0 if s > 0 else PI, OAK, (TEAL, MUST, RUST)[k % 3]); S.box(x, 0.746, -7.2 - s * 0.45, 0.21, 0.012, 0.29, PAPER, ry=R.uniform(-0.15, 0.15)); S.box(x, 0.759, -7.2 - s * 0.45, 0.12, 0.001, 0.04, DARK); k % 2 or S.cup(x + 0.24, 0.746, -7.2 - s * 0.35)
    [S.turn([(0.05, 0), (0.06, 0.18), (0.035, 0.24), (0.045, 0.26)], 0xb7d5dc, 'glass', 16 + k * 2.4, 0.746, -7.2, 14) for k in range(2)]; S.box(17.2, 1.0, -14.62, 5.2, 1.5, 0.03, 0xb08a5a); [S.box(14.95 + k * 0.5, 2.05 - r * 0.42, -14.6, 0.38, 0.27, 0.004, PAPER, rz=R.uniform(-0.03, 0.03)) or S.box(14.95 + k * 0.5, 2.1 - r * 0.42, -14.597, 0.32, 0.08 + 0.03 * ((k * 5 + r) % 4), 0.003, (0x8a94a0, 0x5d6874, 0xb9a78a, 0x9a5f45)[(k + r) % 4]) for r in range(3) for k in range(10)]
    S.shelf(23.5, -4.5, -PI / 2, 3.0, 2.1, 0.34, 5, WALNUT, Room.books); S.shelf(23.5, -9.5, -PI / 2, 3.0, 2.1, 0.34, 5, WALNUT, Room.cans); S.plant(12.0, -13.9, 1.8, RUST); S.plant(22.9, -13.6, 1.8, TEAL); S.plant(12.0, -0.9, 1.5, MUST); S.sofa(17.2, -0.95, PI, 2.4, RUST); [S.pendant(15.2 + k * 2.0, 2.15, -7.2, 5.1, TEAL, 0.26, 'satin') for k in range(3)]
    S.export('room-casting')


def costume():
    S = Room(33); R = S.R   # (his ways: from the door along the shelves' front at x -2.9, z -2 to -10.6; to the counter round the chair at -2.5 -10.75)
    K = 0.625
    # --- the costume shelves he takes the pieces from: the boards where the game has them (0.5, 0.9, 1.3 m), a back of ply, uprights, a rail of names over them
    X, D0, Z0, Z1 = -3.75, 0.5, -1.875, -10.625; [S.box(X, y - 0.032, (Z0 + Z1) / 2, D0, 0.032, Z0 - Z1, OAK, 'satin', b=0.005) for y in (0.5, 0.9, 1.3)]; S.box(X, 0.0, (Z0 + Z1) / 2, D0, 0.08, Z0 - Z1, WALNUT, 'satin'); S.box(X, 1.85, (Z0 + Z1) / 2, D0, 0.035, Z0 - Z1 + 0.04, OAK, 'satin', b=0.005); S.box(X - D0 / 2 + 0.008, 0.08, (Z0 + Z1) / 2, 0.016, 1.77, Z0 - Z1, 0xd8c39a)
    [S.box(X, 0.0, Z0 - (Z0 - Z1) * k / 7, D0, 1.87, 0.03, OAK, 'satin') for k in (0, 7)]; [S.box(X - 0.235, 0.08, Z0 - (Z0 - Z1) * k / 7, 0.03, 1.77, 0.04, OAK, 'satin') for k in range(1, 7)]; [S.box(X + D0 / 2 - 0.01, 1.76, Z0 - 0.45 - k * 0.62, 0.012, 0.07, 0.3, PAPER, b=0.002) for k in range(14)]
    for k in range(12): c = R.choice((RUST, TEAL, MUST, NAVY, 0x5b2f45, CREAM)); S.turn([(0.16, 0), (0.17, 0.16), (0.175, 0.165), (0.175, 0.2), (0.001, 0.205)], c, 'satin', X, 1.886, Z0 - 0.4 - k * 0.72, 18); S.turn([(0.177, 0.13), (0.177, 0.16)], CREAM, 'satin', X, 1.886, Z0 - 0.4 - k * 0.72, 18, close=False)   # (hat boxes on top)
    # --- make-up: the counter he uses (0.75 high, x -3.56 to -1.44), a mirror with its lamps, one more place on either side, chairs that turn
    def station(x, w, mine):
        S.box(x, 0.69, -11.5, w, 0.06, 0.375, WHITE, 'satin', b=0.008); [S.box(x + q * (w / 2 - 0.21), 0.06, -11.5, 0.4, 0.63, 0.34, 0xe7cfd6, 'satin', b=0.006) for q in (-1, 1)]; [S.box(x + q * (w / 2 - 0.21), 0.1 + k * 0.2, -11.325, 0.36, 0.17, 0.012, WHITE, 'satin', b=0.004) or S.turn([(0.012, 0), (0.014, 0.012)], BRASS, 'metal', x + q * (w / 2 - 0.21), 0.185 + k * 0.2, -11.315, 8) for q in (-1, 1) for k in range(3)]
        S.box(x, 0.82, -11.79, w - 0.1, 1.08, 0.05, WHITE, 'satin', b=0.01); S.box(x, 0.93, -11.762, w - 0.36, 0.86, 0.006, 0xc4d3d9, 'mirror')
        n = 5; L = [(x + q * (w / 2 - 0.115), 0.93 + 0.86 * (k + 0.5) / n) for q in (-1, 1) for k in range(n)] + [(x - w / 2 + 0.115 + (w - 0.23) * (k + 0.5) / 7, 1.845) for k in range(7)]
        for bx, by in L: S.push(bx, by, -11.765, rx=PI / 2); S.turn([(0.03, 0), (0.03, 0.012)], BRASS, 'metal', n=10); S.turn([(0.018, 0.012), (0.034, 0.035), (0.026, 0.062), (0.001, 0.07)], WARM, 'glow', n=9, close=False); S.pop()
        if not mine:   # (their things: pots, brushes in a glass, a wig on its block, a towel)
            for k in range(6): S.turn([(0.022, 0), (0.024, 0.03 + 0.02 * (k % 3)), (0.02, 0.045 + 0.02 * (k % 3))], R.choice((0xd9738a, 0xf0c9a0, 0x7a4a5e, BRASS, WHITE)), 'satin', x - w / 2 + 0.15 + k * 0.07, 0.75, -11.55 + 0.05 * (k % 2), 10)
            S.turn([(0.03, 0), (0.035, 0.1)], 0xb7d5dc, 'glass', x + 0.1, 0.75, -11.58, 12); [S.rod((x + 0.1, 0.76, -11.58), (x + 0.1 + 0.04 * math.cos(k), 0.94, -11.58 + 0.03 * math.sin(k)), 0.004, WALNUT, 'satin', 5) or S.turn([(0.006, 0), (0.011, 0.02), (0.004, 0.035)], 0xe8c6a0, 'matte', x + 0.1 + 0.04 * math.cos(k), 0.94, -11.58 + 0.03 * math.sin(k), 6) for k in range(5)]; head(x + w / 2 - 0.2, 0.75, -11.55, (0x7a3b1c, 0xd9b45a)[x > -4]); S.box(x - 0.12, 0.75, -11.42, 0.24, 0.035, 0.14, 0xe9a9b8, b=0.012)
    def head(x, y, z, c):   # (a wig on its block)
        S.turn([(0.07, 0), (0.07, 0.015), (0.035, 0.03), (0.035, 0.08), (0.06, 0.12), (0.078, 0.18), (0.075, 0.23), (0.05, 0.275), (0.001, 0.29)], 0xeedcc4, 'matte', x, y, z, 14); S.turn([(0.088, 0.1), (0.098, 0.18), (0.09, 0.25), (0.055, 0.3), (0.001, 0.312)], c, 'matte', x, y, z - 0.012, 12, close=False)
    def seat(x, z, ry, c=0x5b2f45): S.push(x, 0, z, ry); S.turn([(0.26, 0), (0.26, 0.02), (0.06, 0.05), (0.04, 0.07), (0.04, 0.38)], STEEL, 'metal', n=22); S.box(0, 0.38, 0, 0.5, 0.11, 0.48, c, b=0.035); S.box(0, 0.5, -0.24, 0.48, 0.42, 0.09, c, b=0.035, rx=-0.1); [S.box(q * 0.28, 0.62, -0.02, 0.06, 0.04, 0.34, DARK, 'satin', b=0.015) or S.rod((q * 0.28, 0.44, 0.05), (q * 0.28, 0.62, 0.05), 0.014, STEEL) for q in (-1, 1)]; S.box(0, 0.16, 0.34, 0.32, 0.025, 0.12, STEEL, 'metal', b=0.006); S.rod((0, 0.12, 0.05), (0, 0.17, 0.34), 0.014, STEEL); S.pop()
    station(-2.5, 2.12, True); station(-5.4, 1.9, False); station(0.0, 1.7, False); [seat(x, z, a) for x, z, a in ((-2.5, -10.95, PI), (-5.4, -10.6, PI + 0.4), (0.05, -10.55, PI - 0.5))]
    S.text('MAKE-UP', -2.5, 2.05, -11.79, 0.16, 0x831843, 'satin', 0.012)
    # --- the workroom west of the shelves: two sewing tables, the cutting table with a pattern on its cloth, bolts of cloth, figures, thread, the iron
    def sew(x, z, ry, c):
        S.push(x, 0, z, ry); S.box(0, 0.7, 0, 1.25, 0.035, 0.62, OAK, 'satin', b=0.008); [S.box(q * 0.55, 0, 0, 0.05, 0.7, 0.5, DARK, 'satin') for q in (-1, 1)]; S.box(0, 0.12, 0, 0.42, 0.02, 0.26, DARK, 'satin', rx=0.15); S.box(0.1, 0.735, -0.05, 0.42, 0.05, 0.19, c, 'satin', b=0.012); S.box(0.27, 0.785, -0.05, 0.1, 0.22, 0.12, c, 'satin', b=0.02); S.box(0.1, 0.94, -0.05, 0.42, 0.085, 0.11, c, 'satin', b=0.025); S.box(-0.07, 0.83, -0.05, 0.07, 0.13, 0.09, c, 'satin', b=0.015); S.rod((-0.07, 0.785, -0.05), (-0.07, 0.84, -0.05), 0.004, STEEL); S.push(0.32, 0.93, -0.05, rz=-PI / 2); S.turn([(0.06, 0), (0.06, 0.02)], STEEL, 'metal', n=16); S.pop(); S.turn([(0.014, 0), (0.014, 0.05)], RUST, 'satin', 0.15, 1.025, -0.05, 8)
        S.box(-0.28, 0.737, 0.08, 0.5, 0.012, 0.34, c if c != DARK else 0x8a2f4a, b=0.004, ry=0.15); S.lamp(-0.5, 0.735, -0.2, TEAL); S.pop()
    sew(-9.2, -2.0, 0, DARK); sew(-7.0, -2.0, 0, TEAL); S.swivel(-9.2, -2.75, 0, RUST); S.swivel(-7.0, -2.75, 0.2, RUST)
    CX, CZ = -8.6, -6.2; S.box(CX, 0.86, CZ, 3.0, 0.05, 1.5, OAK, 'satin', b=0.01); [S.box(CX + a * 1.35, 0, CZ + b * 0.6, 0.09, 0.86, 0.09, WALNUT, 'satin') for a in (-1, 1) for b in (-1, 1)]; S.box(CX, 0.25, CZ, 2.8, 0.03, 1.3, OAK, 'satin'); S.box(CX - 0.3, 0.911, CZ, 1.9, 0.006, 1.15, 0x7a2f4a, ry=0.03)
    for x, z, w, d, a in ((-0.8, -0.15, 0.5, 0.75, 0.1), (-0.15, 0.05, 0.42, 0.8, -0.08), (0.42, -0.1, 0.4, 0.55, 0.2)): S.box(CX + x, 0.918, CZ + z, w, 0.002, d, 0xe4cf9c, ry=a); S.box(CX + x, 0.9205, CZ + z, w - 0.08, 0.0005, 0.008, DARK, ry=a)
    S.push(CX + 1.1, 0.915, CZ + 0.3, ry=0.6); [S.rope([(0.0, 0.004, 0), (0.13, 0.004, q * 0.028)], 0.006, STEEL, 'metal', 5) or S.rope([(-0.11 + 0.028 * math.cos(k * PI / 4), 0.006, q * 0.032 + 0.022 * math.sin(k * PI / 4)) for k in range(9)], 0.006, DARK, 'satin', 5) or S.rod((-0.085, 0.006, q * 0.02), (0, 0.005, 0), 0.006, DARK, 'satin', 5) for q in (-1, 1)]; S.pop(); S.rope([(CX + 0.95, 0.915, CZ - 0.5), (CX + 1.15, 0.915, CZ - 0.35), (CX + 1.0, 0.915, CZ - 0.1), (CX + 1.3, 0.915, CZ - 0.05)], 0.005, 0xf3d24a, 'satin', 4)
    for k in range(5): S.push(CX - 1.2 + k * 0.55, 0.36, CZ, rx=PI / 2); S.turn([(0.075, -0.55), (0.075, 0.55)], (0xb03a4a, 0x2f6d70, 0xd19a35, 0x4a3a6b, 0xe6dcc6)[k], 'matte', n=14); S.pop()
    S.push(-13.55, 0, -6.4, ry=PI / 2)   # (bolts of cloth in their rack along the west wall)
    [S.box(q * 2.4, 0, 0, 0.05, 2.1, 0.5, OAK, 'satin') for q in (-1, 0, 1)]; [S.box(0, 0.12 + k * 0.48, 0, 4.8, 0.03, 0.5, OAK, 'satin') for k in range(5)]
    for r in range(4):
        for k in range(17): S.push(-2.24 + k * 0.28, 0.265 + r * 0.48, -0.2); S.push(0, 0, 0, rx=PI / 2); q = 0.08 + 0.03 * R.random(); S.turn([(q, 0), (q, 0.5)], R.choice((0xb03a4a, 0x7a2f4a, 0x2f6d70, 0xd19a35, 0x4a3a6b, 0xe6dcc6, 0x3f6b45, 0x24344f, 0xc46a3c, 0x8d9298, 0xd98aa0)), 'matte', n=12); S.turn([(0.02, 0.5), (0.02, 0.503)], WALNUT, 'matte', n=8); S.pop(); S.pop()
    S.pop()
    def figure(x, z, ry, c, c2, skirt=False):   # (a dressmaker's figure with work on it)
        S.push(x, 0, z, ry); [S.push(0, 0, 0, k * 2.094) or S.rod((0, 0.2, 0), (0.24, 0.02, 0), 0.016, WALNUT, 'satin', 6) or S.pop() for k in range(3)]; S.rod((0, 0.18, 0), (0, 0.85, 0), 0.018, WALNUT, 'satin'); V = [(0.13, 0.8), (0.17, 0.88), (0.125, 1.05), (0.165, 1.24), (0.15, 1.36), (0.06, 1.42), (0.05, 1.48)]
        S.push(0, 0, 0); S.stack.append(S.stack[-1] @ __import__('mathutils').Matrix.Diagonal((1.15, 1, 0.8, 1))); S.turn(V, c, 'matte', n=20); S.turn([(0.05, 1.48), (0.02, 1.51), (0.02, 1.54)], WALNUT, 'satin', n=10)
        if skirt: S.turn([(0.36, 0.3), (0.28, 0.7), (0.136, 1.04)], c2, 'matte', n=26, close=False); S.turn([(0.355, 0.302), (0.275, 0.7), (0.13, 1.04)][::-1], c2, 'matte', n=26, close=False)
        else: S.turn([(0.21, 0.72), (0.185, 0.9), (0.14, 1.05), (0.18, 1.24), (0.16, 1.38)], c2, 'matte', n=22, close=False); [S.turn([(0.008, 0), (0.012, 0.006)], BRASS, 'metal', 0.0, 0.9 + k * 0.11, 0.19, 7) for k in range(4)]
        S.stack.pop(); S.pop(); S.pop()
    figure(-11.4, -2.2, 0.5, CREAM, 0x7a2f4a, True); figure(-12.6, -2.6, 0.9, CREAM, 0x24344f); figure(-6.0, -8.4, -0.6, CREAM, 0x2f6d70, True)
    S.box(-13.0, 1.0, -0.42, 1.7, 1.2, 0.03, 0xb08a5a); [S.rod((-13.72 + k * 0.13, 1.12 + r * 0.17, -0.43), (-13.72 + k * 0.13, 1.12 + r * 0.17, -0.52), 0.005, WALNUT, 'satin', 4) or S.push(-13.72 + k * 0.13, 1.12 + r * 0.17, -0.45, rx=-PI / 2) or S.turn([(0.03, 0), (0.024, 0.005), (0.024, 0.05), (0.03, 0.055)], R.choice((RUST, TEAL, MUST, NAVY, 0xd98aa0, 0x7a2f4a, WHITE, GREEN)), 'matte', n=9) or S.pop() for r in range(6) for k in range(12)]   # (thread on its pegs)
    S.push(-10.8, 0, -9.6, ry=0.25); S.box(0, 0.86, 0, 1.25, 0.04, 0.36, 0xd8d8de, b=0.015); S.rod((-0.45, 0, 0.16), (0.3, 0.86, -0.1), 0.014, STEEL); S.rod((0.45, 0, 0.16), (-0.3, 0.86, -0.1), 0.014, STEEL); S.rod((-0.45, 0, -0.16), (0.3, 0.86, 0.1), 0.014, STEEL); S.rod((0.45, 0, -0.16), (-0.3, 0.86, 0.1), 0.014, STEEL); S.put([(-0.1, 0.9, -0.06), (0.06, 0.9, -0.06), (0.13, 0.9, 0), (0.06, 0.9, 0.06), (-0.1, 0.9, 0.06), (-0.09, 0.95, -0.045), (0.05, 0.95, -0.045), (0.09, 0.95, 0), (0.05, 0.95, 0.045), (-0.09, 0.95, 0.045)], [(5, 9, 8, 7, 6), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4), (4, 9, 5, 0)], STEEL, 'metal'); S.rope([(-0.07, 0.95, 0), (-0.07, 1.0, 0), (0.05, 1.0, 0), (0.05, 0.95, 0)], 0.012, DARK, 'satin'); S.pop()
    S.shelf(-8.6, -12.0, 0, 2.6, 2.0, 0.36, 4, OAK, lambda S, y, w, d, h, k: [S.box(-w / 2 + 0.2 + i * 0.36, y, 0, 0.3, 0.2 + 0.05 * (i % 2), 0.28, (0xd8c39a, 0xc9b489, 0xe4d6b4)[(i + k) % 3], b=0.004) or S.box(-w / 2 + 0.2 + i * 0.36, y + 0.07, 0.143, 0.12, 0.07, 0.003, PAPER) for i in range(int(w / 0.36))])
    # --- the wardrobe east: rails with every film's clothes, shoes, the fitting place with its three mirrors, two cabins with curtains
    def dress(z, c, k):   # (one piece on its hanger, seen from the side: a body of cloth, sleeves)
        l = (0.75, 1.05, 0.9)[k % 3]; S.rod((0, 1.6, z), (0, 1.66, z), 0.004, STEEL, 'metal', 4); w = 0.22
        S.put([(-0.05, 1.6, z - 0.01), (0.05, 1.6, z - 0.01), (w, 1.5, z - 0.022), (w * 1.05, 1.6 - l, z - 0.03), (-w * 1.05, 1.6 - l, z - 0.03), (-w, 1.5, z - 0.022), (-0.05, 1.6, z + 0.01), (0.05, 1.6, z + 0.01), (w, 1.5, z + 0.022), (w * 1.05, 1.6 - l, z + 0.03), (-w * 1.05, 1.6 - l, z + 0.03), (-w, 1.5, z + 0.022)], [(0, 1, 2, 3, 4, 5)[::1], (11, 10, 9, 8, 7, 6), (1, 7, 8, 2), (2, 8, 9, 3), (3, 9, 10, 4), (4, 10, 11, 5), (5, 11, 6, 0)], c)
        k % 2 and [S.put([(q * w, 1.5, z - 0.02), (q * (w + 0.08), 1.42, z - 0.02), (q * (w + 0.06), 1.0, z - 0.02), (q * (w - 0.01), 1.0, z - 0.02), (q * w, 1.5, z + 0.02), (q * (w + 0.08), 1.42, z + 0.02), (q * (w + 0.06), 1.0, z + 0.02), (q * (w - 0.01), 1.0, z + 0.02)], [(0, 1, 2, 3)[::q], (7, 6, 5, 4)[::q], (1, 0, 4, 5)[::q], (2, 1, 5, 6)[::q]], c) for q in (-1, 1)]
    def rail(x, z0, z1, name, cs):
        S.push(x, 0, 0); S.rod((0, 1.66, z0 + 0.05), (0, 1.66, z1 - 0.05), 0.016, STEEL); L = z0 - z1; n = round(L / 0.075)
        for z in (z0, z1): S.box(0, 0.05, z, 0.55, 0.04, 0.04, STEEL, 'metal'); [S.rod((q * 0.02, 0.07, z), (q * 0.02, 1.68, z), 0.013, STEEL) for q in (-1, 1)]; [S.turn([(0.03, 0), (0.03, 0.05)], DARK, 'satin', q * 0.24, 0, z, 8) for q in (-1, 1)]
        [S.box(q * 0.26, 0.05, (z0 + z1) / 2, 0.03, 0.03, L, STEEL, 'metal') for q in (-1, 1)]
        for k in range(n): dress(z0 - 0.09 - (L - 0.18) * (k + 0.5) / n, mix(cs[(k // 3) % len(cs)], 0, 0.25 * R.random()), R.randrange(6))
        S.box(0, 1.72, z0, 0.5, 0.2, 0.012, PAPER, 'satin', b=0.003); S.text(name, 0, 1.79, z0 + 0.007, 0.05, 0x831843, 'satin', 0.002); S.pop()
    rail(1.55, -1.9, -5.6, 'WESTERN', (0x7a4a2a, 0xb98a45, 0x8a2f2a, 0xc9b489, 0x3a4a6b)); rail(1.55, -6.1, -9.6, 'STARSHIP', (0x38708f, 0xd9dde2, 0x24344f, 0x6b7f8f)); rail(3.7, -1.9, -5.6, 'ROXY', (0x9c1b3a, 0xd9ac4c, 0x5b2f6b, 0xe58ea0, 0x1c1a20)); rail(3.7, -6.1, -9.6, 'PIER 4', (0x5a6470, 0x8a7a5e, 0x24344f, 0x3a3d42))
    S.push(13.88, 0, -4.4, ry=-PI / 2); [S.box(q * 2.2, 0, 0, 0.04, 1.75, 0.34, OAK, 'satin') for q in (-1, 1)]; [S.box(0, 0.1 + k * 0.32, 0, 4.4, 0.025, 0.34, OAK, 'satin', rx=0.12) for k in range(5)]   # (shoes in pairs, hats over them)
    for r in range(5):
        for k in range(14):
            c = R.choice((0x3a2415, 0x1c1a20, 0x8a2f2a, 0x9a6a3c, 0xd8d2c6, 0x24344f)); x = -2.0 + k * 0.307
            for q in (-0.055, 0.055): S.box(x + q, 0.125 + r * 0.32, 0.0, 0.08, 0.05, 0.25, c, 'satin', b=0.015, rx=0.12); S.box(x + q, 0.16 + r * 0.32, -0.07, 0.07, 0.1 if (r + k) % 3 else 0.2, 0.09, c, 'satin', b=0.012)
    [head(-1.9 + k * 0.55, 1.75, 0, (0x7a3b1c, 0xd9b45a, 0x1c1a20, 0x9a9da2, 0xb0502f)[k % 5]) for k in range(8)]; S.pop()
    FX, FZ = 9.0, -9.3; S.turn([(0.75, 0), (0.75, 0.16), (0.72, 0.18)], WALNUT, 'satin', FX, 0, FZ, 32); S.turn([(0.7, 0.181), (0.001, 0.182)], 0x831843, 'matte', FX, 0, FZ, 28, close=False)
    for a, dx, dz in ((0, 0, -1.7), (0.7, -1.35, -1.25), (-0.7, 1.35, -1.25)): S.push(FX + dx, 0, FZ + dz, ry=a); S.box(0, 0.05, 0, 1.1, 2.15, 0.05, WALNUT, 'satin', b=0.012); S.box(0, 0.12, 0.028, 0.98, 2.0, 0.006, 0xc4d3d9, 'mirror'); [S.box(q * 0.45, 0, 0, 0.06, 0.05, 0.4, WALNUT, 'satin') for q in (-1, 1)]; S.pop()
    for k in range(2):   # (cabins)
        x = 12.0 + k * 1.3 - 0.0; S.box(x - 0.63, 0, -11.45, 0.04, 2.2, 1.45, 0xe7cfd6, 'satin'); k and S.box(x + 0.63, 0, -11.45, 0.04, 2.2, 1.45, 0xe7cfd6, 'satin'); S.rod((x - 0.62, 2.12, -10.75), (x + 0.62, 2.12, -10.75), 0.014, BRASS); S.cloth(x - 0.6 if k else x - 0.6, x + 0.1 if k else x + 0.58, 0.12, 2.11, -10.74, 0x831843, 9, 0.04); S.box(x, 0.42, -11.9, 1.1, 0.05, 0.4, OAK, 'satin')
    S.sofa(9.0, -5.6, 0, 1.9, 0xb0607a); S.rug(9.0, -5.2, 3.2, 2.2, 0x5b2f45, CREAM); S.desk(8.2, -1.6, PI, 1.7); S.writer(8.0, 0.74, -1.6, 0, 0xb0607a); S.lamp(8.85, 0.74, -1.6, MUST); S.swivel(8.2, -0.95, PI, NAVY); S.papers(7.6, 0.74, -1.55, 4)
    S.box(10.9, 1.0, -0.42, 2.2, 1.3, 0.03, 0xb08a5a); [S.box(10.05 + k * 0.42, 1.12 + r * 0.6, -0.445, 0.32, 0.5, 0.004, PAPER, rz=R.uniform(-0.04, 0.04)) or S.box(10.05 + k * 0.42, 1.2 + r * 0.6, -0.449, 0.09, 0.32, 0.003, R.choice((RUST, TEAL, 0x831843, NAVY, MUST))) for r in range(2) for k in range(5)]   # (drawings of costumes)
    [S.plant(x, z, h, c) for x, z, h, c in ((12.9, -0.95, 1.6, TEAL), (6.0, -0.9, 1.4, 0xb0607a), (6.9, -11.7, 1.7, MUST), (-13.6, -11.6, 1.7, TEAL))]; [S.pendant(x, 2.3, z, 4.85, c, 0.24, 'satin') for x, z, c in ((-8.6, -6.2, TEAL), (-9.2, -2.0, MUST), (-7.0, -2.0, MUST), (9.0, -5.2, 0xb0607a))]
    S.export('room-costume')


if __name__ == '__main__':   # (its furniture is used by set_lot.py too)
    for n in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['casting', 'costume']: {'casting': casting, 'costume': costume}[n]()
