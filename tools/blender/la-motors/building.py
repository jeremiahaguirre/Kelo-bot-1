"""Pacific Motors' building after sheet A-102, inside and outside (js/lamotors.js). blender -b -P tools/blender/la-motors/building.py
Parts: Shell (walls, storefront, doors that stand), Roof (showroom and offices), WorkRoof (workshop and parts), Rooms (showroom, offices, reception), Work (workshop), Parts,
SlideL, SlideR (the automatic doors), RestDoor (on its hinge). Real sizes: door 2.1, desk 0.74, counter 1.05, worktop 0.9, seat 0.45, stool 0.66, two-post lift 2.75 clear
and 3.65 high, roll-up door 3.25 x 3.6, storage rack 2.1, tyre 0.66."""
import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plan import *
sys.argv = [a for a in sys.argv if a != '--'] + ['--']   # (set_rooms builds its own rooms on import, unless told: none)
from set_rooms import Room, mix, PI, DARK, STEEL, PAPER, GREY, WALNUT
WHITE, OFFW, BLUE, ALU, TAN, SAND, OAK, SLATE, CARD, RED, LIFT = 0xe9e8e3, 0xdcd9d1, 0x1e4f8a, 0x9aa2aa, 0xa9845a, 0xc9b594, 0xb98d5c, 0x3c444d, 0xb18a5a, 0xa8302a, 0x2563b0
SKIRT, GLASS = 0x6d7278, 0x8fb0bf


class Motors(Room):
    def wall(self, x0, x1, h, z, c, holes=(), t=0.1, base=SKIRT, ry=0, at=(0, 0)):
        """a wall with openings in one skin: every corner shared, so that no seam shows; a skirting on both sides"""
        self.push(at[0], 0, at[1], ry); xs = sorted({x0, x1, *[q for o in holes for q in o[:2]]}); ys = sorted({0, h, *[q for o in holes for q in o[2:]]}); nx, ny = len(xs), len(ys); full = lambda i, j: 0 <= i < nx - 1 and 0 <= j < ny - 1 and not any(o[0] <= xs[i] + 1e-6 and xs[i + 1] <= o[1] + 1e-6 and o[2] <= ys[j] + 1e-6 and ys[j + 1] <= o[3] + 1e-6 for o in holes)
        V = [(x, y, z + s * t / 2) for s in (-1, 1) for y in ys for x in xs]; n = nx * ny; v = lambda i, j, s: s * n + j * nx + i; FF = []
        for i in range(nx - 1):
            for j in range(ny - 1):
                if not full(i, j): continue
                FF += [(v(i, j, 1), v(i + 1, j, 1), v(i + 1, j + 1, 1), v(i, j + 1, 1)), (v(i + 1, j, 0), v(i, j, 0), v(i, j + 1, 0), v(i + 1, j + 1, 0))]
                if not full(i - 1, j): FF.append((v(i, j, 0), v(i, j, 1), v(i, j + 1, 1), v(i, j + 1, 0)))
                if not full(i + 1, j): FF.append((v(i + 1, j, 1), v(i + 1, j, 0), v(i + 1, j + 1, 0), v(i + 1, j + 1, 1)))
                if not full(i, j + 1): FF.append((v(i, j + 1, 1), v(i + 1, j + 1, 1), v(i + 1, j + 1, 0), v(i, j + 1, 0)))
                if j and not full(i, j - 1): FF.append((v(i, j, 0), v(i + 1, j, 0), v(i + 1, j, 1), v(i, j, 1)))
        self.put(V, FF, c); run = [(x0, x1)]
        for o in holes:
            if o[2] < 0.1: run = [s for a, b in run for s in ((a, min(b, o[0])), (max(a, o[1]), b)) if s[1] - s[0] > 0.05]
        for a, b in run: [self.box((a + b) / 2, 0, z + q * (t / 2 + 0.008), b - a, 0.11, 0.016, base, 'satin') for q in (-1, 1)]
        self.pop()
    def east(self, x0, x1, h, z, c, holes=(), t=0.2, base=SKIRT): self.wall(x0, x1, h, z, c, holes, t, base)
    def south(self, x, z0, z1, h, c, holes=(), t=0.2, base=SKIRT): self.wall(z0, z1, h, 0, c, holes, t, base, ry=-PI / 2, at=(x, 0))
    def store(self, a, b, h, step=2.24, rail=2.72, holes=(), foot=0.12, top=0.1):
        """a storefront along local x at z 0: aluminium posts, a foot, a transom, a head, glass between; holes: doorways (a, b, height)"""
        n = max(1, round((b - a) / step)); xs = [a + (b - a) * i / n for i in range(n + 1)]
        xs = [x for x in xs if not any(p - 0.3 < x < q + 0.3 for p, q, _ in holes)] + [e for p, q, _ in holes for e in (p, q)]; xs.sort()
        for x in xs: self.box(x, 0, 0, 0.07, h, 0.14, ALU, 'metal')
        for p, q in zip(xs, xs[1:]):
            hole = next((u for u in holes if u[0] <= p + 1e-6 and q <= u[1] + 1e-6), None); y0 = hole[2] if hole else 0
            if not hole: self.box((p + q) / 2, 0, 0, q - p, foot, 0.12, ALU, 'metal')
            if rail > y0 + 0.1: self.box((p + q) / 2, rail, 0, q - p, 0.06, 0.1, ALU, 'metal')
            if hole: self.box((p + q) / 2, y0, 0, q - p, 0.1, 0.16, ALU, 'metal'); y0 += 0.1
            self.box((p + q) / 2, h - top, 0, q - p, top, 0.12, ALU, 'metal')
            for e, f in ((max(y0, foot), rail), (rail + 0.06, h - top)):
                if f - e > 0.05: self.both([(p + 0.035, e, 0), (q - 0.035, e, 0), (q - 0.035, f, 0), (p + 0.035, f, 0)], [(0, 1, 2, 3)], GLASS, 'pane')
    def win(self, x, y0, w, h, z=0.0, t=0.24):
        """a window through a wall along local x: frame, one bar, glass, sill outside (-z)"""
        for s in (-1, 1): self.box(x + s * (w / 2 - 0.03), y0, z, 0.06, h, t, ALU, 'metal')
        self.box(x, y0, z, w, 0.06, t, ALU, 'metal'); self.box(x, y0 + h - 0.06, z, w, 0.06, t, ALU, 'metal'); self.box(x, y0, z, 0.045, h, 0.07, ALU, 'metal')
        self.both([(x - w / 2, y0, z), (x + w / 2, y0, z), (x + w / 2, y0 + h, z), (x - w / 2, y0 + h, z)], [(0, 1, 2, 3)], GLASS, 'pane'); self.box(x, y0 - 0.05, z - t / 2 - 0.05, w + 0.16, 0.05, 0.16, OFFW)
    def jamb(self, x0, x1, h, t=0.14, c=ALU):
        for x, s in ((x0, 1), (x1, -1)): self.box(x + s * 0.02, 0, 0, 0.04, h, t, c, 'satin')
        self.box((x0 + x1) / 2, h - 0.04, 0, x1 - x0, 0.04, t, c, 'satin')
    def leaf(self, w, ry=0.0, h=2.06, c=OAK, x=0.0, glass=False, z=0.0):
        """a door's leaf on its hinge at x, running to +x when shut"""
        self.push(x, 0.01, z, ry)
        if glass:
            for a, b, e, f in ((0, 0.08, 0, h), (w - 0.08, w, 0, h), (0.08, w - 0.08, 0, 0.2), (0.08, w - 0.08, h - 0.1, h)): self.box((a + b) / 2, e, 0, b - a, f - e, 0.045, ALU, 'metal')
            self.both([(0.08, 0.2, 0), (w - 0.08, 0.2, 0), (w - 0.08, h - 0.1, 0), (0.08, h - 0.1, 0)], [(0, 1, 2, 3)], GLASS, 'pane')
        else: self.box(w / 2, 0, 0, w, h, 0.042, c, 'satin', b=0.004)
        for s in (-1, 1): self.rod((w - 0.07, 1.0, 0), (w - 0.07, 1.0, s * 0.06), 0.011, STEEL); self.rod((w - 0.07, 1.0, s * 0.06), (w - 0.19, 1.0, s * 0.06), 0.011, STEEL)
        self.pop()
    def plate(self, t, x, y, z, ry, w=None, h=0.075, bg=BLUE, fg=0xf4f5f6):
        w = w or len(t) * h * 0.72 + 0.12; self.push(x, y, z, ry); self.box(0, 0, 0.006, w, h * 2, 0.012, bg, 'satin'); self.text(t, 0, h * 0.5, 0.0125, h, fg, 'satin', 0.001); self.pop()
    def screen(self, x, y, z, ry, w=0.54): self.push(x, y, z, ry); self.box(0, 0, 0, 0.22, 0.015, 0.17, DARK, 'satin'); self.rod((0, 0, 0), (0, 0.16, 0), 0.018, DARK, 'satin'); self.box(0, 0.12, 0.01, w, w * 0.58, 0.035, DARK, 'satin', b=0.006); self.quad((-w / 2 + 0.015, 0.135, 0.0285), (w / 2 - 0.015, 0.135, 0.0285), (w / 2 - 0.015, 0.105 + w * 0.58, 0.0285), (-w / 2 + 0.015, 0.105 + w * 0.58, 0.0285), 0x2d4a66, 'glow'); self.box(0, 0, 0.25, 0.42, 0.018, 0.14, DARK, 'satin'); self.pop()
    def base(self, x, z, ry, w, d=0.62, h=0.9, c=OFFW, top=SLATE, n=None):
        """floor cabinets with a worktop, their doors to +z"""
        self.push(x, 0, z, ry); self.box(0, 0.09, 0, w, h - 0.13, d - 0.04, c, 'satin'); self.box(0, 0, -0.03, w - 0.04, 0.09, d - 0.12, DARK); self.box(0, h - 0.04, 0, w + 0.03, 0.04, d + 0.02, top, 'satin', b=0.006); n = n or max(1, round(w / 0.5))
        for i in range(n): q = -w / 2 + w * (i + 0.5) / n; self.box(q, 0.11, d / 2 - 0.012, w / n - 0.012, h - 0.17, 0.018, c, 'satin', b=0.003); self.box(q + w / n * 0.32, h - 0.3, d / 2 + 0.008, 0.012, 0.13, 0.02, STEEL, 'metal')
        self.pop()
    def column(self, x, z, h): self.turn([(0.15, 0), (0.15, h)], WHITE, 'satin', x, 0, z, 20); self.turn([(0.19, 0), (0.19, 0.12), (0.152, 0.14)], ALU, 'metal', x, 0, z, 20, close=False)
    def pot(self, x, z, h=1.7): self.plant(x, z, h, 0xb9a07c)
    def table(self, x, z, w, d, h=0.42, c=OAK, ry=0.0): self.push(x, 0, z, ry); self.box(0, h - 0.045, 0, w, 0.045, d, c, 'satin', b=0.01); self.box(0, 0.14, 0, w - 0.16, 0.02, d - 0.14, mix(c, 0, 0.2), 'satin'); [self.box(a * (w / 2 - 0.06), 0, b * (d / 2 - 0.06), 0.05, h - 0.045, 0.05, c, 'satin') for a in (-1, 1) for b in (-1, 1)]; self.pop()
    def rack(self, x, z, ry, w=1.2, h=2.1, d=0.45, n=5, kind=0):
        """steel shelving with parts: boxes, filters, cans, brake discs, belts"""
        R = self.R; self.push(x, 0, z, ry)
        for a in (-1, 1):
            for b in (-1, 1): self.box(a * (w / 2 - 0.02), 0, b * (d / 2 - 0.02), 0.04, h, 0.04, SLATE, 'satin')
        for k in range(n):
            y = 0.12 + (h - 0.35) * k / (n - 1); self.box(0, y, 0, w, 0.03, d, 0x8b929a, 'satin'); q = -w / 2 + 0.06; y += 0.03; room = (h - 0.35) / (n - 1) - 0.09
            self.box(0, y - 0.03, d / 2 + 0.002, w - 0.1, 0.03, 0.004, PAPER)
            while q < w / 2 - 0.14:
                t = (kind + k + int(R.random() * 3)) % 5
                if t == 1: [self.turn([(0.045, 0), (0.045, 0.1), (0.03, 0.115)], (0xd6702a, 0x24344f)[k % 2], 'satin', q + 0.06, y, b, 7, close=False) for b in (0.1,)]; q += 0.13
                elif t == 2 and room > 0.2: self.box(q + 0.07, y, 0.06, 0.12, 0.2, 0.2, (0x24272c, 0x7a2320, 0x23486b)[int(R.random() * 3)], 'satin'); self.box(q + 0.1, y + 0.2, 0.06, 0.035, 0.03, 0.035, 0xd8b23a, 'satin'); q += 0.15
                elif t == 3: self.push(q + 0.15, y + 0.002, 0.03); [self.turn([(0.135, j * 0.046), (0.135, j * 0.046 + 0.022), (0.07, j * 0.046 + 0.024), (0.07, j * 0.046 + 0.046)], 0x8d9399, 'metal', n=11, close=False) for j in range(1 + int(R.random() * 2))]; self.pop(); q += 0.32
                else: u, v = R.uniform(0.16, 0.34), min(room, R.uniform(0.12, 0.3)); u = min(u, w / 2 - 0.05 - q); self.box(q + u / 2, y, 0.02, u - 0.015, v, d - 0.12, mix(CARD, (0xffffff, 0x3a2a18)[int(R.random() * 2)], R.random() * 0.3)); self.box(q + u / 2, y + v * 0.3, d / 2 - 0.038, u * 0.5, v * 0.35, 0.003, (PAPER, BLUE, RED)[int(R.random() * 3)]); q += u
        self.pop()
    def tyre(self, x, y, z, ry=0.0, lie=False):
        self.push(x, y, z, ry, 0 if lie else PI / 2); self.turn([(0.21, 0.02), (0.29, 0.0), (0.325, 0.03), (0.33, 0.105), (0.325, 0.18), (0.29, 0.21), (0.21, 0.19), (0.2, 0.105), (0.21, 0.02)], 0x1b1c1e, 'matte', n=22, close=False); self.pop()
    def tyres(self, x, z, ry, w=3.2):
        self.push(x, 0, z, ry)
        for a in (-w / 2, 0, w / 2): [self.box(a, 0, b, 0.05, 1.75, 0.05, SLATE, 'satin') for b in (-0.2, 0.2)]
        for y in (0.12, 0.98):
            for b in (-0.13, 0.13): self.rod((-w / 2, y, b), (w / 2, y, b), 0.02, SLATE, 'satin')
            for i in range(int(w / 0.235)): self.tyre(-w / 2 + 0.05 + i * 0.235, y + 0.317, 0, PI / 2)
        self.pop()
    def lift(self, x, z, up):
        """a two-post lift, its beam overhead; up: how high its arms stand"""
        for s in (-1, 1):
            p = x + s * 1.52; self.box(p, 0, z, 0.3, 0.02, 0.5, SLATE); self.box(p + s * 0.05, 0, z, 0.06, 3.65, 0.36, LIFT, 'satin'); [self.box(p - s * 0.05, 0, z + b * 0.16, 0.18, 3.65, 0.045, LIFT, 'satin') for b in (-1, 1)]
            self.box(p - s * 0.07, up + 0.02, z, 0.2, 0.55, 0.26, 0x2b3036, 'satin')
            for b in (-1, 1): q = (x + s * 0.72, up + 0.07, z + b * 0.95); self.rod((p - s * 0.12, up + 0.07, z + b * 0.08), q, 0.05, 0x2b3036, 'satin', 6, 0.038); self.turn([(0.075, 0), (0.075, 0.03), (0.06, 0.06)], 0x17181a, 'matte', q[0], up + 0.09, q[2], 12)
        self.box(x, 3.6, z, 3.4, 0.14, 0.3, LIFT, 'satin'); self.box(x + 1.52 - 0.02, 1.25, z - 0.24, 0.2, 0.32, 0.12, 0x2b3036, 'satin'); [self.turn([(0.02, 0), (0.02, 0.02)], c, 'satin', x + 1.46 + 0.08 * i, 1.42, z - 0.31, 8) for i, c in enumerate((0x2f9a4a, RED))]
    def hose(self, x, y, z, low):
        """an exhaust hose on its reel under the duct: down, a loop, its funnel hooked up at hand height"""
        self.push(x, y, z, rz=PI / 2); self.turn([(0.2, -0.14), (0.23, -0.1), (0.23, 0.1), (0.2, 0.14)], 0xc9862a, 'satin', n=16); self.pop(); P = [(x + 0.12, y, z)] + [(x + 0.16 - 0.16 * (1 - math.cos(PI * k / 10)), y - 0.25 - (y - low - 0.25) * math.sin(PI * k / 10) ** 0.55, z + 0.03 * k / 10) for k in range(1, 9)]
        self.rope(P, 0.042, 0x2c2f33, 'satin', 8); q = P[-1]; self.turn([(0.075, -0.2), (0.06, -0.1), (0.045, 0.06)], 0xb4bbc1, 'metal', q[0], q[1] + 0.02, q[2], 12, close=False)
    def bench(self, x, z, w): self.box(x, 0.86, z, w, 0.05, 0.75, OAK, 'satin', b=0.008); [self.box(x + a * (w / 2 - 0.05), 0, z + b * 0.3, 0.07, 0.86, 0.07, SLATE, 'satin') for a in (-1, 0, 1) for b in (-1, 1)]; self.box(x, 0.2, z, w - 0.1, 0.03, 0.6, SLATE, 'satin')
    def chest(self, x, z, ry, c=RED, w=0.75): self.push(x, 0, z, ry); [self.turn([(0.05, 0), (0.05, 0.052)], DARK, 'satin', a * (w / 2 - 0.08), 0, b * 0.16, 8) for a in (-1, 1) for b in (-1, 1)]; self.box(0, 0.05, 0, w, 0.95, 0.46, c, 'satin', b=0.012); [self.box(0, 0.09 + k * 0.148, 0.232, w - 0.05, 0.136, 0.012, mix(c, 0xffffff, 0.06), 'satin', b=0.003) or self.box(0, 0.19 + k * 0.148, 0.245, w - 0.12, 0.014, 0.014, STEEL, 'metal') for k in range(6)]; self.pop()


def shell(S):
    S.part('Shell'); WM = WHITE
    # Ocean Avenue: the storefront, the offices' wall, the service entrance
    S.push(0, 0, FRONT); S.store(WEST, OFF, 4.15, holes=[(DOOR[0], DOOR[1], 2.4)]); S.box((WEST + OFF) / 2, 4.15, 0, OFF - WEST, H - 4.15, 0.2, WM); S.pop()
    S.push(WEST, 0, 0, -PI / 2); S.store(FRONT, MID, 4.15); S.box((FRONT + MID) / 2, 4.15, 0, MID - FRONT, H - 4.15, 0.2, WM); S.pop()
    S.south(OFF, FRONT, OFRONT, H, WM)
    ow = [X(p) for p in (770, 872, 1010)]; d0, d1, sw = X(1137) - 0.9, X(1137) + 0.9, X(1275)
    S.east(OFF, EAST, H, OFRONT, WM, [(x - 0.75, x + 0.75, 0.9, 2.5) for x in ow] + [(d0, d1, 0, 2.4), (sw - 1.6, sw + 1.6, 0.9, 2.5)])
    S.push(0, 0, OFRONT); [S.win(x, 0.9, 1.5, 1.6) for x in ow]; S.win(sw, 0.9, 3.2, 1.6); S.jamb(d0, d1, 2.4, 0.24); S.box((d0 + d1) / 2, 2.12, 0, 1.8, 0.05, 0.1, ALU, 'metal'); S.leaf(0.86, 0, 2.08, x=d0 + 0.04, glass=True); S.leaf(0.86, PI, 2.08, x=d1 - 0.04, glass=True); S.both([(d0, 2.17, 0), (d1, 2.17, 0), (d1, 2.36, 0), (d0, 2.36, 0)], [(0, 1, 2, 3)], GLASS, 'pane'); S.pop()
    # the east wall and its door
    e0, e1 = Z(1645), Z(1608); S.south(EAST, OFRONT, REAR, HS, WM, [(e0, e1, 0, 2.15)] + [(z - 0.9, z + 0.9, 3.3, 4.3) for z in (13.0, 17.4, 21.8)]); S.push(EAST, 0, 0, -PI / 2); S.jamb(e0, e1, 2.15, 0.24); S.leaf(e1 - e0 - 0.08, 0, x=e0 + 0.04, glass=True); [S.win(z, 3.3, 1.8, 1.0) for z in (13.0, 17.4, 21.8)]; S.pop()
    # the rear: five roll-up doors, the service intake's door
    i0, i1 = X(1112), X(1145); S.east(SHOP, EAST, HS, REAR, WM, [(a, b, 0, 3.6) for a, b in BAYS] + [(i0, i1, 0, 2.15)] + [(X(1215) + k * 2.6, X(1215) + k * 2.6 + 1.8, 3.3, 4.3) for k in (0, 1)])
    S.push(0, 0, REAR); S.jamb(i0, i1, 2.15, 0.24); S.leaf(i1 - i0 - 0.08, 0, x=i0 + 0.04, c=0x7d868e); [S.win(X(1215) + k * 2.6 + 0.9, 3.3, 1.8, 1.0) for k in (0, 1)]; S.pop()
    for k, (a, b) in enumerate(BAYS):
        low = (3.3, 3.3, 2.6, 0.02, 3.3)[k]; m = (a + b) / 2; S.turn([(0.17, a - 0.05), (0.17, b + 0.05)], 0xb4bac0, 'satin', 0, 0, 0, 3) if False else S.rod((a - 0.08, 3.86, REAR - 0.3), (b + 0.08, 3.86, REAR - 0.3), 0.19, 0xb4bac0, 'satin', 18)
        for s, x in ((1, a), (-1, b)): S.box(x - s * 0.04, 0, REAR - 0.13, 0.1, 3.8, 0.09, SLATE, 'satin'); S.turn([(0.09, 0), (0.09, 0.95), (0.05, 1.0)], 0xe0b32a, 'satin', x - s * 0.02 - s * 0.12, 0, REAR + 0.26, 12)
        n = round((3.75 - low) / 0.1)
        for i in range(n): y = low + (3.75 - low) * i / n; S.put([(a, y, REAR - 0.115), (b, y, REAR - 0.115), (b, y + 0.085, REAR - 0.1), (a, y + 0.085, REAR - 0.1), (b, y + 0.1, REAR - 0.115), (a, y + 0.1, REAR - 0.115)], [(0, 1, 2, 3), (3, 2, 4, 5)], 0xc3c8cc, 'satin'); S.quad((b, y, REAR - 0.13), (a, y, REAR - 0.13), (a, y + 0.1, REAR - 0.13), (b, y + 0.1, REAR - 0.13), 0xb0b6bb, 'satin')
        S.box(m, low, REAR - 0.12, b - a, 0.07, 0.06, DARK, 'satin'); S.plate(str(k + 1), m, 4.35, REAR + 0.1, 0, 0.5, 0.26)
        S.plate(f'BAY {k + 1}', m, 4.2, REAR - 0.1, PI, 1.0, 0.16)
    # the workshop's west wall with the garage entry; the wall behind the showroom and the offices
    g0, g1 = Z(1410), Z(1340); S.south(SHOP, MID, REAR, HS, WM, [(g0, g1, 0, 2.3), (19.6, 22.4, 3.3, 4.3)]); S.push(SHOP, 0, 0, -PI / 2); S.jamb(g0, g1, 2.3, 0.24); S.win(21.0, 3.3, 2.8, 1.0); S.pop(); S.push(SHOP, 0, g0 + 0.04, 0); S.leaf(0.98, PI - 0.2, 2.2, c=0x7d868e); S.pop(); S.push(SHOP, 0, g1 - 0.04); S.leaf(0.98, PI + 0.2, 2.2, c=0x7d868e); S.pop()
    x0, x1 = X(255), X(305); S.east(WEST, SHOP, H, MID, WM, [(x0, x1, 0, 2.3)]); S.push(0, 0, MID); S.jamb(x0, x1, 2.3, 0.24); S.leaf(0.7, 0, 2.2, x=x0 + 0.04, glass=True); S.leaf(0.7, PI, 2.2, x=x1 - 0.04, glass=True); S.pop()
    iw = [X(767), X(878)]; S.east(SHOP, SERV, HS, MID, WM, [(x - 0.8, x + 0.8, 1.2, 2.2) for x in iw]); S.push(0, 0, MID); [S.win(x, 1.2, 1.6, 1.0) for x in iw]; S.pop()
    # between workshop and parts, offices and service; parts and reception
    p0, p1, c0, c1 = Z(1420), Z(1350), Z(1660), Z(1600); S.south(SERV, MID, REAR, HS, WM, [(p0, p1, 0, 2.3)]); S.push(SERV, 0, 0, -PI / 2); S.jamb(p0, p1, 2.3, 0.24); S.pop(); S.push(SERV, 0, p0 + 0.04); S.leaf(0.98, 0.15, 2.2, c=0x7d868e); S.pop(); S.push(SERV, 0, p1 - 0.04); S.leaf(0.98, -0.15, 2.2, c=0x7d868e); S.pop()
    S.south(SERV, OFRONT, MID, H, WM, [(c0, c1, 0, 2.4)], 0.12); q0, q1 = X(1118), X(1151); S.east(SERV, EAST, HS, PARTS, WM, [(q0, q1, 0, 2.15)], 0.12); S.push(0, 0, PARTS); S.jamb(q0, q1, 2.15); S.leaf(q1 - q0 - 0.08, -1.2, x=q0 + 0.04); S.pop()
    # the offices on their corridor
    IN = OFFW; S.south(OFF, OFRONT, MID, H, IN, [(c0, c1, 0, 2.4)], 0.12)
    top = [(X(780), X(812)), (X(834), X(866)), (X(956), X(988))]; low = [(X(780), X(812)), (X(905), X(937)), (X(952), X(984))]
    S.east(OFF, SERV, HP, c1, IN, [(a, b, 0, 2.15) for a, b in top], 0.1); S.east(OFF, SERV, HP, c0, IN, [(a, b, 0, 2.15) for a, b in low], 0.1)
    for p in (820, 945): S.south(X(p), c1, MID, HP, IN, (), 0.1); S.south(X(p), OFRONT, c0, HP, IN, (), 0.1)
    r0, r1 = Z(1548), Z(1516); S.south(X(1004), c1, Z(1508), HP, IN, [(r0, r1, 0, 2.15)], 0.1); S.east(X(1004), SERV, HP, Z(1508), IN, (), 0.1)
    S.push(X(1004), 0, 0, -PI / 2); S.jamb(r0, r1, 2.15, 0.12); S.pop(); S.push(X(1004), 0, r0 + 0.04, -PI / 2); S.leaf(r1 - r0 - 0.08, 0); S.pop()
    for (z, rows, s, names) in ((c1, top, 1, ('SALES 1', 'SALES 2', 'MANAGER')), (c0, low, -1, ('SALES 3', 'SALES 4', 'CONFERENCE'))):
        for (a, b), t in zip(rows, names): S.push(0, 0, z); S.jamb(a, b, 2.15, 0.12); S.leaf(b - a - 0.08, -s * (1.35 if t != 'MANAGER' else 1.2), x=a + 0.04); S.pop(); S.plate(t, b + 0.33 if t not in ('MANAGER', 'SALES 4') else a - 0.42, 1.5, z - s * 0.052, PI if s > 0 else 0, h=0.05)
    # the restrooms: two stalls, a wall round them, their door (RestDoor)
    a, b = X(610), X(641); S.south(X(602), c1, MID, HP, IN, (), 0.1); S.east(X(602), OFF, HP, c1, IN, [(a, b, 0, 2.15)], 0.1); S.push(0, 0, c1); S.jamb(a, b, 2.15, 0.12); S.pop(); S.plate('RESTROOMS', b + 0.55, 1.55, c1 - 0.052, PI, h=0.06)
    S.part('RestDoor'); S.leaf(b - a - 0.09)
    S.part('SlideL'); w = 0.95; S.leaf(w, 0, 2.36, glass=True); S.part('SlideR'); S.leaf(w, PI, 2.36, glass=True)


def roofs(S):
    def deck(x0, x1, z0, z1, h, c=0xb0afa8):
        S.box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.22, z1 - z0, c)
        for x in (x0, x1): S.box(x, h, (z0 + z1) / 2, 0.22, 0.6, z1 - z0 + 0.22, WHITE)
        for z in (z0, z1): S.box((x0 + x1) / 2, h, z, x1 - x0, 0.6, 0.22, WHITE)
    def ceil(x0, x1, z0, z1, y, lamps):
        S.quad((x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1), 0xe4e3dd)
        for x, z, w, d in lamps: S.box(x, y - 0.035, z, w + 0.06, 0.033, d + 0.06, ALU, 'satin'); S.quad((x - w / 2, y - 0.037, z - d / 2), (x + w / 2, y - 0.037, z - d / 2), (x + w / 2, y - 0.037, z + d / 2), (x - w / 2, y - 0.037, z + d / 2), 0xfff6e4, 'lit')
    S.part('Roof'); deck(WEST, OFF, FRONT, MID, H); deck(OFF, SERV, OFRONT, MID, H); deck(SERV, EAST, OFRONT, PARTS, H)
    ceil(WEST, OFF, FRONT, MID, H - 0.1, [(WEST + 2 + i * 2.95, FRONT + 1.8 + j * 2.9, 1.2, 0.6) for i in range(6) for j in range(4)])
    c0, c1 = Z(1660), Z(1600); rooms = [(X(a), X(b)) for a, b in ((690, 820), (820, 945), (945, 1085))]
    ceil(OFF, SERV, OFRONT, MID, HP, [((a + b) / 2, (e + f) / 2, 1.2, 0.6) for a, b in rooms for e, f in ((OFRONT, c0), (c0, c1), (c1, MID))])
    ceil(X(602), OFF, c1, MID, HP - 0.002, [((X(602) + OFF) / 2, (c1 + MID) / 2, 0.6, 0.6)]); ceil(SERV, EAST, OFRONT, PARTS, 3.2, [(x, z, 1.2, 0.6) for x in (38.6, 41.4, 44.2) for z in (4.9, 8.0)])
    # the blue band over Ocean Avenue and the park side, the canopy over the doors
    for a, b, z in ((WEST - 0.15, OFF + 0.15, FRONT), (OFF, EAST + 0.15, OFRONT)): S.box((a + b) / 2, H - 0.55, z - 0.16, b - a, 1.3, 0.1, BLUE, 'satin'); S.box((a + b) / 2, H - 0.6, z - 0.17, b - a, 0.05, 0.14, ALU, 'metal')
    S.box(WEST - 0.16, H - 0.55, (FRONT + MID) / 2, 0.1, 1.3, MID - FRONT + 0.3, BLUE, 'satin')
    for x, z, w in ((sum(DOOR) / 2, FRONT, 3.2), (X(1137), OFRONT, 2.8)): S.box(x, 2.95, z - 0.75, w, 0.14, 1.3, BLUE, 'satin', b=0.01); S.box(x, 2.935, z - 0.75, w - 0.5, 0.016, 0.5, 0xfff6e4, 'lit'); [S.rod((x + s * (w / 2 - 0.2), 3.09, z - 1.2), (x + s * (w / 2 - 0.2), 4.2, z - 0.1), 0.014, ALU) for s in (-1, 1)]
    S.part('WorkRoof'); deck(SHOP, SERV, MID, REAR, HS); deck(SERV, EAST, PARTS, REAR, HS)
    ceil(SHOP, SERV, MID, REAR, HS - 0.02, []); ceil(SERV, EAST, PARTS, REAR, HS - 0.02, [])
    for x in [SHOP + 0.2 + 2.27 * i for i in range(11)]: S.box(x, HS - 0.35, (MID + REAR) / 2, 0.1, 0.33, REAR - MID - 0.2, 0xc7cacc, 'satin')
    for m in MIDS: [(S.box(m, 4.95, z, 0.24, 0.07, 1.5, ALU, 'satin'), S.quad((m - 0.1, 4.948, z - 0.72), (m + 0.1, 4.948, z - 0.72), (m + 0.1, 4.948, z + 0.72), (m - 0.1, 4.948, z + 0.72), 0xfff6e4, 'lit'), [S.rod((m, 5.0, z + q), (m, HS - 0.02, z + q), 0.006, DARK, 'satin', 5) for q in (-0.6, 0.6)]) for z in (15.4, 18.4, 22.6)]
    for x in (38.9, 41.4, 43.9): [(S.box(x, 4.6, z, 0.24, 0.07, 1.5, ALU, 'satin'), S.quad((x - 0.1, 4.598, z - 0.72), (x + 0.1, 4.598, z - 0.72), (x + 0.1, 4.598, z + 0.72), (x - 0.1, 4.598, z + 0.72), 0xfff6e4, 'lit'), [S.rod((x, 4.65, z + q), (x, HS - 0.02, z + q), 0.006, DARK, 'satin', 5) for q in (-0.6, 0.6)]) for z in (12.4, 17.0, 21.6)]


def rooms(S):
    S.part('Rooms'); c0, c1 = Z(1660), Z(1600)
    # showroom: pads under the cars, columns, plants
    for x, z, ry, l in CARS: S.push(x, 0, z, ry); S.box(0, 0.001, 0, 2.5, 0.03, l - 0.2, 0x8d9096, 'satin', b=0.01); S.pop()
    for p, q in ((317, 1466), (458, 1466), (172, 1598), (172, 1700), (317, 1842), (530, 1842)): S.column(X(p) + (0.1 if p == 172 else 0), Z(q), 4.6)
    for p, q in ((176, 1472), (178, 1834), (424, 1838), (512, 1838), (676, 1590)): S.pot(X(p), Z(q))
    # the stand for the electric bike and scooter at the park side
    S.box(10.15, 0, 7.7, 1.25, 0.09, 2.3, SLATE, 'satin', b=0.01); S.push(9.62, 0, 7.7, PI / 2); [S.rod((a, 0.05, 0), (a, 1.05, 0), 0.018, STEEL) for a in (-0.8, 0.8)]; S.box(0, 0.75, 0.0, 1.9, 0.32, 0.03, DARK, 'satin'); S.text('E-MOBILITY', 0, 0.9, 0.016, 0.1, 0x7cc7ee, 'satin', 0.001); S.text('BIKES & SCOOTERS', 0, 0.79, 0.016, 0.06, 0xe8eef2, 'satin', 0.001); S.pop()
    # the greeting desk, in two arms as drawn
    for (x, z, ry, w) in ((X(603), Z(1674) + 0.25, PI, 1.75), (21.08, 6.955, PI - 0.62, 1.5)): S.push(x, 0, z, ry); S.box(0, 0.08, -0.22, w, 0.95, 0.1, BLUE, 'satin'); S.box(0, 0, -0.2, w - 0.04, 0.08, 0.08, DARK); S.box(0, 1.03, -0.2, w + 0.06, 0.035, 0.34, SAND, 'satin', b=0.008); S.box(0, 0.7, 0.18, w, 0.035, 0.7, SAND, 'satin', b=0.006); [S.box(s * (w / 2 - 0.02), 0, 0.15, 0.035, 0.7, 0.66, OFFW, 'satin') for s in (-1, 1)]; S.pop()
    S.rod((21.68, 0.0, 7.555), (21.68, 1.03, 7.555), 0.075, BLUE, 'satin', 14); S.rod((21.68, 1.03, 7.54), (21.68, 1.065, 7.54), 0.17, SAND, 'satin', 18)   # (the corner between the two)
    S.screen(X(612), 0.735, Z(1682) + 0.25, PI - 0.1); S.phone(X(580), 0.735, Z(1690) + 0.25, PI); S.papers(X(596), 0.735, Z(1690) + 0.25, 3); S.swivel(X(604), Z(1708) + 0.3, 0.2, DARK); S.push(X(603), 0, Z(1674) + 0.522); S.text('RECEPTION', 0, 0.55, 0.002, 0.14, 0xeef1f4, 'satin', 0.003); S.pop()
    # sofas, table and television in the corner behind
    S.rug(X(538), Z(1530), 2.3, 2.6, 0xb9ab95, 0x8d7b62); S.sofa(X(495), Z(1535), PI / 2, 2.5, TAN); S.sofa(X(548), Z(1474), PI, 1.75, TAN); S.table(X(545), Z(1535), 0.65, 1.3)
    S.base(X(602) - 0.3, Z(1532), -PI / 2, 2.0, 0.42, 0.55, OAK, WALNUT); S.push(X(602) - 0.085, 1.15, Z(1532), -PI / 2); S.box(0, 0, 0, 1.45, 0.83, 0.05, DARK, 'satin', b=0.008); S.quad((-0.7, 0.02, 0.0265), (0.7, 0.02, 0.0265), (0.7, 0.81, 0.0265), (-0.7, 0.81, 0.0265), 0x223c58, 'glow'); S.ridge(-0.7, 0.7, 0.02, lambda x: 0.3 + 0.1 * math.sin(x * 4 + 1), 0.0275, 0x3f6d59, 20); S.push(0.05, 0.2, 0.029); S.box(0, 0.05, 0, 0.62, 0.11, 0.001, 0xb23227, 'glow'); S.box(-0.02, 0.15, 0, 0.32, 0.09, 0.001, 0xb23227, 'glow'); [S.push(q, 0.05, 0.001, rx=PI / 2) or S.turn([(0.055, 0), (0.001, 0.001)], 0x101113, 'glow', n=14, close=False) or S.pop() for q in (-0.19, 0.19)]; S.pop(); S.pop(); S.table(X(588), Z(1470), 0.5, 0.5, 0.5); S.papers(X(588), 0.505, Z(1470), 2, 0xd9c7a0)
    # the open waiting lounge at the street window
    S.rug(X(605), Z(1768), 3.4, 2.3, 0xa7b0ae, 0x6f7f80); S.sofa(X(613), Z(1826), 0, 2.6, TAN); S.sofa(X(541), 4.2, PI / 2, 1.6, TAN); S.sofa(X(674), 4.2, -PI / 2, 1.6, TAN); S.table(X(606), 4.2, 1.2, 0.7); S.papers(X(596), 0.425, 4.25, 3, 0xc8d4dc); S.papers(X(620), 0.425, 4.12, 2, 0xd9b7a0)
    for p in (556, 672): S.table(X(p), Z(1822), 0.45, 0.45, 0.5); S.lamp(X(p), 0.505, Z(1822), 0xe6dcc6)
    # coffee: cabinets with a sink, a machine, cups
    x, z = OFF - 0.41, 6.58; S.base(x, z, -PI / 2, 1.55, 0.62, 0.9, OFFW, SLATE); S.push(x, 0.9, z, -PI / 2)
    S.box(0.45, 0.001, 0.0, 0.42, 0.006, 0.36, STEEL, 'metal'); S.box(0.45, 0.0075, 0.0, 0.36, 0.001, 0.3, 0x4a5056, 'metal'); S.rope([(0.45, 0, -0.2), (0.45, 0.24, -0.2), (0.45, 0.27, -0.12), (0.45, 0.2, -0.06)], 0.012, STEEL, 'metal')
    S.box(-0.3, 0.0, -0.05, 0.34, 0.05, 0.42, DARK, 'satin', b=0.01); S.box(-0.3, 0.05, -0.17, 0.34, 0.33, 0.18, DARK, 'satin', b=0.012); S.box(-0.3, 0.3, -0.03, 0.34, 0.12, 0.38, 0xb9bfc4, 'metal', b=0.015); S.rod((-0.3, 0.3, 0.05), (-0.3, 0.25, 0.05), 0.018, DARK, 'satin'); [S.box(-0.4 + k * 0.05, 0.34, 0.162, 0.03, 0.03, 0.006, c, 'satin') for k, c in enumerate((0x3f7a45, PAPER, PAPER))]; S.box(-0.3, 0.05, 0.05, 0.2, 0.008, 0.16, STEEL, 'metal')
    for i in range(3): S.cup(-0.02 + 0.1 * (i % 3), 0, -0.14, drink=None); S.cup(-0.02 + 0.1 * i, 0, -0.03, drink=None) if i else None
    S.turn([(0.05, 0), (0.05, 0.16), (0.03, 0.18)], 0xc9a26a, 'satin', -0.62, 0, -0.1, 14); S.pop(); S.push(OFF - 0.23, 1.5, z, -PI / 2); S.box(0, 0, 0, 1.5, 0.62, 0.32, OFFW, 'satin', b=0.005); [S.box(q, 0.02, 0.166, 0.48, 0.58, 0.016, OFFW, 'satin', b=0.003) for q in (-0.5, 0, 0.5)]; S.pop()
    # restrooms: two stalls with their doors, washbasin and mirror, towels
    a, b = X(602) + 0.05, OFF - 0.06; m = (a + b) / 2; z1 = MID - 0.1; zs = z1 - 1.55
    S.box(m, 0.25, (z1 + zs) / 2, 0.03, 1.8, z1 - zs, 0x77828c, 'satin')
    for s, c in ((-1, (a + m) / 2), (1, (m + b) / 2)):
        w = (b - a) / 2; S.box(c - w * 0.41, 0.0, zs, w * 0.16, 2.05, 0.03, 0x77828c, 'satin'); S.box(c + w * 0.41, 0.0, zs, w * 0.16, 2.05, 0.03, 0x77828c, 'satin'); S.push(c - w * 0.332, 0.25, zs, 0.0 if s > 0 else -1.0); S.box(w * 0.32, 0, 0, w * 0.63, 1.75, 0.025, 0x8793a0, 'satin'); S.pop()
        S.push(c, 0, z1 - 0.085, PI); S.box(0, 0.4, 0.0, 0.42, 0.4, 0.17, WHITE, 'satin', b=0.03); S.turn([(0.12, 0), (0.1, 0.18), (0.19, 0.38), (0.2, 0.41)], WHITE, 'satin', 0, 0, 0.34, 20); S.box(0, 0, 0.18, 0.2, 0.38, 0.24, WHITE, 'satin', b=0.03); S.turn([(0.205, 0.41), (0.205, 0.435), (0.19, 0.44)], 0xf4f3ee, 'satin', 0, 0, 0.34, 20); S.pop(); S.push(c + s * (w / 2 - 0.05), 0.65, z1 - 0.7, PI / 2, rx=PI / 2); S.turn([(0.055, -0.05), (0.055, 0.05)], PAPER, 'matte', n=12); S.pop()
    S.push(b - 0.28, 0, Z(1553), -PI / 2); S.box(0, 0.78, 0, 0.95, 0.07, 0.5, SLATE, 'satin', b=0.01); [S.box(q * 0.42, 0, 0, 0.05, 0.78, 0.4, ALU, 'satin') for q in (-1, 1)]; S.turn([(0.17, 0.851), (0.12, 0.853), (0.02, 0.855)], WHITE, 'satin', 0, 0, 0.02, 20, close=False); S.rope([(0, 0.85, -0.17), (0, 1.02, -0.17), (0, 1.03, -0.08), (0, 0.99, -0.05)], 0.012, STEEL, 'metal'); S.quad((-0.42, 1.15, -0.265), (0.42, 1.15, -0.265), (0.42, 1.95, -0.265), (-0.42, 1.95, -0.265), 0xc3d2d8, 'mirror'); S.box(0.3, 0.85, -0.1, 0.07, 0.16, 0.07, 0x9cc0c9, 'satin', b=0.01); S.box(0.68, 1.2, -0.22, 0.3, 0.36, 0.12, STEEL, 'metal'); S.box(0, 1.13, -0.275, 0.88, 0.84, 0.018, ALU, 'satin'); S.pop()
    # sales offices: a blue desk at the window or the wall, visitors' chairs, a cabinet
    for (p0, p1, sgn, side) in ((690, 820, 1, 1), (820, 945, 1, -1), (690, 820, -1, 1), (820, 945, -1, -1)):
        x0, x1 = X(p0), X(p1); z = MID - 1.0 if sgn > 0 else OFRONT + 1.0; dx = (x0 + x1) / 2 + side * 0.65; ry = 0 if sgn < 0 else PI
        S.box((x0 + x1) / 2, 0.001, (MID + c1) / 2 if sgn > 0 else (OFRONT + c0) / 2, x1 - x0 - 0.12, 0.008, (MID - c1 if sgn > 0 else c0 - OFRONT) - 0.2, 0x8aa0b4)
        S.desk(dx, z, ry, 1.6, 0.75, 0x7ea6c4); S.swivel(dx, z - sgn * 0 + (sgn) * 0.62, ry, DARK) ; S.screen(dx + 0.35 * sgn, 0.74, z + sgn * 0.02, ry + PI); S.papers(dx - 0.35 * sgn, 0.742, z, 3); S.phone(dx - 0.62 * sgn, 0.742, z, ry + PI)
        for q in (-0.42, 0.42): S.side(dx + q, z - sgn * 0.95, 0 if sgn > 0 else PI, DARK, 0x4f6d88)
        S.cabinet((x0 + 0.42) if side > 0 else (x1 - 0.42), z + sgn * 0.45, (PI if sgn > 0 else 0), 3); S.push((x0 + 0.056) if side > 0 else (x1 - 0.056), 1.35, z - sgn * 1.1, PI / 2 if side > 0 else -PI / 2); S.box(0, 0, 0.01, 0.9, 0.6, 0.02, DARK, 'satin'); S.quad((-0.42, 0.03, 0.021), (0.42, 0.03, 0.021), (0.42, 0.57, 0.021), (-0.42, 0.57, 0.021), 0x93aebb, 'satin'); S.ridge(-0.42, 0.42, 0.03, lambda x: 0.2 + 0.08 * math.sin(x * 7 + p0 * sgn), 0.0225, 0x4d6b58, 14, 'satin'); S.pop()
    # the manager's desk, chairs, cabinet; the record room
    S.box((X(945) + SERV) / 2, 0.001, (Z(1508) + MID) / 2, SERV - X(945) - 0.12, 0.008, MID - Z(1508) - 0.16, 0x8f7f6b); S.desk(X(1032), Z(1482), -PI / 2, 1.35, 0.7, WALNUT); S.swivel(X(1060), Z(1482), -PI / 2, 0x5a3a24); S.screen(X(1034), 0.74, Z(1474), PI / 2); S.papers(X(1030), 0.742, Z(1492), 2); S.side(X(1002), Z(1484), PI / 2, WALNUT, TAN); S.cabinet(X(960), Z(1464), PI, 3, WALNUT)
    for i in range(3): S.shelf(X(1014) + 0.45 + i * 0.63, Z(1508) - 0.23, PI, 0.62, 2.0, 0.32, 5, 0x9aa0a6, Room.books)
    S.cabinet(SERV - 0.4, Z(1592), -PI / 2, 4); S.cabinet(SERV - 0.4, Z(1575), -PI / 2, 4); S.cabinet(SERV - 0.4, Z(1558), -PI / 2, 4)
    # the conference room
    m, z = (X(945) + SERV) / 2, (OFRONT + c0) / 2 - 0.1; S.box(m, 0.001, (OFRONT + c0) / 2, SERV - X(945) - 0.12, 0.008, c0 - OFRONT - 0.2, 0x7f8f86); S.box(m, 0.7, z, 2.2, 0.045, 1.05, WALNUT, 'satin', b=0.015); [S.box(m + s * 0.7, 0, z, 0.09, 0.7, 0.6, DARK, 'satin') for s in (-1, 1)]; S.papers(m - 0.5, 0.75, z, 2); S.papers(m + 0.4, 0.75, z + 0.1, 2)
    for q in (-0.7, 0, 0.7): S.swivel(m + q, z - 0.85, 0, SLATE); S.swivel(m + q, z + 0.85, PI, SLATE)
    S.push(SERV - 0.08, 1.1, z, -PI / 2); S.box(0, 0, 0, 1.2, 0.7, 0.04, DARK, 'satin', b=0.006); S.quad((-0.57, 0.03, 0.022), (0.57, 0.03, 0.022), (0.57, 0.67, 0.022), (-0.57, 0.67, 0.022), 0x24435f, 'glow'); S.pop()
    # service reception: the counter in a U with its stools, the kitchenette in it, the desk behind, chairs
    a, b, zt, zb = X(1172), X(1292), Z(1703), Z(1787); S.push((a + b) / 2, 0, zt); S.box(0, 0.08, 0.08, b - a, 0.95, 0.42, BLUE, 'satin'); S.box(0, 0, 0.06, b - a - 0.06, 0.08, 0.36, DARK); S.box(0, 1.03, 0.1, b - a + 0.1, 0.04, 0.72, SAND, 'satin', b=0.01); S.text('SERVICE', 0, 0.55, 0.292, 0.16, 0xeef1f4, 'satin', 0.003); S.pop()
    for p in (1188, 1215, 1243): S.push(X(p), 0, zt + 0.78); S.turn([(0.2, 0), (0.2, 0.02), (0.03, 0.05), (0.03, 0.6)], STEEL, 'metal', n=18); S.turn([(0.17, 0.6), (0.19, 0.63), (0.18, 0.68), (0.02, 0.69)], TAN, 'matte', n=20); S.turn([(0.15, 0.24), (0.15, 0.26), (0.03, 0.26)], STEEL, 'metal', n=18); S.pop()
    S.base(b - 0.33, (zt + zb) / 2 - 0.03, -PI / 2, zt - zb - 0.55, 0.62, 0.9); S.base((a + b) / 2, zb, 0, b - a, 0.62, 0.9); S.push(b - 0.33, 0.9, (zt + zb) / 2 - 0.1, -PI / 2); S.box(0, 0.001, 0, 0.46, 0.006, 0.38, STEEL, 'metal'); S.box(0, 0.0075, 0, 0.4, 0.001, 0.32, 0x4a5056, 'metal'); S.rope([(0, 0, -0.22), (0, 0.24, -0.22), (0, 0.27, -0.12), (0, 0.2, -0.06)], 0.012, STEEL, 'metal'); S.pop()
    S.box(X(1226), 0.9, zb, 0.58, 0.012, 0.5, 0x1b1d20, 'satin', b=0.004); [S.turn([(0.09, 0.913), (0.075, 0.9135), (0.001, 0.914)], 0x3a3d42, 'satin', X(1226) + q * 0.14, 0, zb + w * 0.12, 18, close=False) for q in (-1, 1) for w in (-1, 1)]; S.screen(X(1190), 1.07, zt + 0.02, PI)
    S.box(EAST - 0.45, 0, Z(1705), 0.68, 1.75, 0.72, 0xc9cdd1, 'satin', b=0.015); S.box(EAST - 0.8, 0.65, Z(1705) - 0.25, 0.02, 0.8, 0.02, STEEL, 'metal')
    S.desk((X(1172) + X(1372)) / 2, PARTS - 0.45, PI, 4.6, 0.6, SAND, False); S.swivel(X(1200), PARTS - 1.05, 0, DARK); S.screen(X(1222), 0.74, PARTS - 0.42, PI); S.papers(X(1262), 0.742, PARTS - 0.45, 4); S.screen(X(1300), 0.74, PARTS - 0.42, PI); S.plate('SERVICE RECEPTION', X(1275), 2.3, PARTS - 0.062, PI, h=0.13); S.plate('PARTS', X(1135), 2.25, PARTS - 0.062, PI, h=0.09)
    S.base(SERV + 0.4, Z(1732), PI / 2, 3.4, 0.6, 0.9, OFFW, SAND); S.pot(SERV + 0.42, Z(1790) - 0.05, 1.4); [S.box(SERV + 0.28, 0.9, Z(1732) + q, 0.24, 0.3, 0.03, (BLUE, RED, 0x3f7a45, OAK)[i % 4], 'satin') for i, q in enumerate((-1.2, -0.8, -0.2, 0.3, 0.9))]


def work(S):
    S.part('Work')
    # painted bay lines, the lifts, bay 5's alignment rack
    for p in (487, 624, 760, 899): [S.box(X(p), 0.001, 17.7 + i * 0.75, 0.07, 0.002, 0.45, 0xd9b23a) for i in range(9)]
    for i in range(30): S.box(SHOP + 0.5 + i * 0.75, 0.001, 17.55, 0.45, 0.002, 0.07, 0xd9b23a) if SHOP + 0.5 + i * 0.75 < SERV - 0.4 else None
    for k in range(4): S.lift(MIDS[k], BAYZ, RAISED[k])
    m = MIDS[4]
    for s in (-1, 1): S.box(m + s * 0.8, 0.02, BAYZ, 0.52, 0.16, 5.0, LIFT, 'satin', b=0.01); S.put([(m + s * 0.8 - 0.26, 0.18, BAYZ + 2.5), (m + s * 0.8 + 0.26, 0.18, BAYZ + 2.5), (m + s * 0.8 + 0.26, 0.005, BAYZ + 3.3), (m + s * 0.8 - 0.26, 0.005, BAYZ + 3.3)], [(3, 2, 1, 0)], LIFT, 'satin'); S.turn([(0.2, 0.181), (0.2, 0.187), (0.02, 0.188)], STEEL, 'metal', m + s * 0.8, 0, BAYZ - 1.36, 20, close=False)
    S.box(m, 0, BAYZ - 3.15, 0.6, 1.25, 0.5, BLUE, 'satin', b=0.02); S.screen(m, 1.25, BAYZ - 3.15, 0, 0.6); [S.rod((m + s * 1.55, 0, BAYZ - 2.9), (m + s * 1.55, 2.5, BAYZ - 2.9), 0.04, DARK, 'satin') or S.box(m + s * 1.55, 2.3, BAYZ - 2.86, 0.3, 0.16, 0.16, DARK, 'satin', b=0.02) for s in (-1, 1)]
    S.push(SERV - 0.1, 2.1, REAR - 0.95, -PI / 2); S.box(0, 0, 0.125, 0.7, 0.7, 0.26, 0xc7ccd1, 'satin', b=0.02); S.push(0, 0.35, 0.25, rx=PI / 2); S.turn([(0.26, 0), (0.26, 0.03), (0.12, 0.04), (0.12, 0.14), (0.26, 0.15), (0.26, 0.18)], BLUE, 'satin', n=20); S.pop(); S.rope([(0.2, 0.2, 0.32), (0.22, -0.8, 0.33), (0.1, -1.3, 0.35), (-0.05, -0.9, 0.33)], 0.014, DARK); S.pop()
    # the exhaust system: a duct on the west wall and over the bays, a hose for each, the fan on the back wall
    y = 4.55; S.rod((SHOP + 0.5, y, BAYZ - 2.2), (SERV - 3.4, y, BAYZ - 2.2), 0.13, 0xb4bbc1, 'metal', 14); [S.rod((MIDS[k] + 0.95, y, BAYZ - 2.2), (MIDS[k] + 0.95, 3.95, BAYZ - 2.2), 0.08, 0xb4bbc1, 'metal', 12) or S.hose(MIDS[k] + 0.95, 3.73, BAYZ - 2.2, 1.7) for k in range(4)]
    S.rod((X(890), y, BAYZ - 2.2), (X(890), y, MID + 0.5), 0.13, 0xb4bbc1, 'metal', 14); S.rod((X(890), y, MID + 0.5), (X(890), 1.3, MID + 0.5), 0.13, 0xb4bbc1, 'metal', 14); S.box(X(908), 0, MID + 0.55, 1.9, 1.3, 0.8, 0x6f7c88, 'satin', b=0.03); [S.box(X(908) + q * 0.13, 0.2, MID + 0.96, 0.05, 0.9, 0.02, DARK) for q in range(-5, 6)]
    S.plate('EXHAUST SYSTEM', X(908), 1.9, MID + 0.102, 0, h=0.08)
    for i, z in enumerate((19.6, 20.6, 21.6)): S.box(SHOP + 0.35, 0, z, 0.46, 1.9, 0.9, (0x6f7c88, 0x58636e)[i % 2], 'satin', b=0.012); [S.box(SHOP + 0.585, 0.12, z + q * 0.215, 0.012, 1.7, 0.41, 0x7d8a96, 'satin') or S.box(SHOP + 0.6, 0.9, z + q * 0.05, 0.02, 0.16, 0.015, STEEL, 'metal') for q in (-1, 1)]
    # along the back wall: tyres, the long bench with vices and tools, the wash basin, a compressor
    S.tyres(X(420), MID + 0.42, 0, 3.2); S.tyres(X(1015), MID + 0.42, 0, 1.2)
    x = X(595); S.bench(x, MID + 0.5, 4.3); S.chest(X(516), MID + 0.42, 0); S.chest(X(674), MID + 0.42, 0, BLUE); S.box(x, 1.05, MID + 0.115, 4.2, 0.95, 0.03, 0x59646e, 'satin')
    for i in range(22): h = 0.12 + 0.2 * S.R.random(); S.box(x - 2.0 + i * 0.19, 1.85 - h, MID + 0.14, 0.022 + 0.02 * S.R.random(), h, 0.016, (STEEL, RED, 0xd6a02a, DARK)[i % 4], 'metal' if i % 4 == 0 else 'satin')
    for q in (-1.3, 1.1): S.box(x + q, 0.91, MID + 0.68, 0.16, 0.1, 0.2, 0x2f4f6b, 'satin', b=0.015); S.box(x + q, 0.98, MID + 0.8, 0.18, 0.09, 0.05, 0x2f4f6b, 'satin', b=0.01); S.rod((x + q, 1.0, MID + 0.82), (x + q, 1.0, MID + 0.98), 0.014, STEEL); S.rod((x + q - 0.1, 1.0, MID + 0.98), (x + q + 0.1, 1.0, MID + 0.98), 0.008, STEEL)
    S.box(x - 0.2, 0.91, MID + 0.5, 0.5, 0.02, 0.32, PAPER); S.box(x + 0.45, 0.91, MID + 0.45, 0.4, 0.2, 0.2, RED, 'satin', b=0.02); S.turn([(0.12, 0), (0.12, 0.05), (0.115, 0.05), (0.11, 0.01)], STEEL, 'metal', x + 0.0, 0.93, MID + 0.5, 18)
    S.base(X(775), MID + 0.42, 0, 2.3, 0.62, 0.9, 0xb9c0c6, STEEL); S.box(X(757), 0.901, MID + 0.45, 0.6, 0.004, 0.42, 0x5a6066, 'metal'); S.rope([(X(757), 0.9, MID + 0.2), (X(757), 1.2, MID + 0.2), (X(757), 1.22, MID + 0.32), (X(757), 1.12, MID + 0.36)], 0.013, STEEL, 'metal'); S.push(X(800), 0.9, MID + 0.42); [S.turn([(0.05, 0), (0.05, 0.18), (0.03, 0.2)], c, 'satin', q, 0, 0, 12) for q, c in ((0, 0xd6702a), (0.13, 0x3f7a45), (0.26, 0x24344f))]; S.pop()
    S.push(X(1052), 0, MID + 0.6); S.rod((-0.55, 0.42, 0), (0.45, 0.42, 0), 0.24, RED, 'satin', 20); [S.box(q, 0, 0, 0.05, 0.24, 0.34, DARK, 'satin') for q in (-0.4, 0.3)]; S.box(-0.1, 0.64, 0, 0.5, 0.28, 0.3, DARK, 'satin', b=0.03); S.pop()
    # doors' side of bay 5: cabinets and chests
    for i, z in enumerate((18.9, 19.8, 20.7)): S.chest(SERV - 0.36, z, -PI / 2, (RED, BLUE, RED)[i], 0.85)
    for p, z in ((487, 24.1), (760, 24.1)): S.turn([(0.23, 0), (0.23, 0.85), (0.21, 0.88)], (0x23486b, 0x7a2320)[p > 600], 'satin', X(p), 0, z - 0.05, 18)


def parts(S):
    S.part('Parts')
    for i in range(5): S.rack(X(1177) + i * 1.24, REAR - 0.36, PI, kind=i)
    for i in range(7): S.rack(EAST - 0.35, REAR - 1.75 - i * 1.24, -PI / 2, kind=i + 1)
    a, b = X(1160), X(1302); m = (a + b) / 2
    S.push(m, 0, Z(1180)); S.box(0, 0.08, 0, b - a, 0.95, 0.5, BLUE, 'satin'); S.box(0, 0, 0, b - a - 0.06, 0.08, 0.42, DARK); S.box(0, 1.03, 0, b - a + 0.1, 0.04, 0.75, SAND, 'satin', b=0.01); S.text('PARTS', 0, 0.55, 0.252, 0.18, 0xeef1f4, 'satin', 0.003); S.pop(); S.screen(m + 0.9, 1.07, Z(1180), PI); S.box(m - 0.6, 1.07, Z(1180), 0.4, 0.16, 0.26, CARD); S.box(m - 1.1, 1.07, Z(1180) + 0.05, 0.24, 0.1, 0.2, CARD)
    for q in (1266, 1356, 1448):
        for i in range(3): S.rack(m + (i - 1) * 1.38, Z(q) + 0.24, 0, 1.36, kind=i + q); S.rack(m + (i - 1) * 1.38, Z(q) - 0.24, PI, 1.36, kind=i + q + 2)
    for i in range(4): S.rack(SERV + 0.36, Z(1330) + 0.4 + i * 1.24, PI / 2, kind=i + 2)
    S.base(SERV + 0.42, 11.9, PI / 2, 3.0, 0.6, 0.9, 0xb9c0c6, SAND); S.base(X(1250), PARTS + 0.42, 0, 4.4, 0.6, 0.9, 0xb9c0c6, SAND); [S.box(X(1250) - 1.8 + i * 0.6, 0.9, PARTS + 0.35, 0.34, 0.14 + 0.1 * (i % 3), 0.3, CARD) for i in range(6)]; S.plate('PARTS DEPARTMENT', X(1250), 2.4, PARTS + 0.062, 0, h=0.14)
    S.desk(EAST - 0.55, Z(1510), -PI / 2, 1.5, 0.75, SAND); S.swivel(EAST - 1.2, Z(1510), PI / 2, TAN); S.screen(EAST - 0.45, 0.74, Z(1510), -PI / 2); S.plate('SERVICE INTAKE', X(1128), 2.3, REAR - 0.102, PI, h=0.08)


BAYZ, RAISED = 20.6, (1.45, 0.1, 0.1, 1.0)
CARS = ((X(387), 4.45, 0, 5.3), (X(387), 10.95, 0, 5.3), (12.0, 4.35, 0.68, 5.3), (11.9, 10.75, -0.68, 6.2))   # (middle x, z, how it is turned, the pad's length; the pickup at the park side)
if __name__ == '__main__':
    S = Motors(4); shell(S); roofs(S); rooms(S); work(S); parts(S)
    os.makedirs(OUT, exist_ok=True); S.export('building', OUT)
