"""What the street sets of the backlot share (set_coffee, set_saloon, set_palace; helpers over set_lib.Set). A front of the backlot is 22 m wide (js/lastudio.js: 35.2 u);
its wall stands at z = 0 or behind it, +z is the street. What is behind glass is painted with its own lamps' light (class 'baked'): a shallow furnished room, black flats and
bare ply round it, seen from behind as what it is. 'pane' is glass one sees through."""
import math, random
from set_lib import Set, CLASSES, lin
CLASSES['pane'] = (0.05, 0.0)
PI = math.pi; PLY, PINE, BLACK = 0xc09a66, 0xb08a58, 0x1b1c1f


def mix(a, b, t): a, b = lin(a), lin(b); return [a[i] + (b[i] - a[i]) * t for i in range(3)]


class Street(Set):
    def __init__(self, seed=1): super().__init__(); self.R = random.Random(seed); self.rest = 0.3

    def turn(self, prof, c, k='satin', x=0, y=0, z=0, n=16, close=True): super().turn(prof, c, k, x, y, z, max(6, round(n * 0.6)) if k == 'baked' else n, close)   # (behind glass nobody counts the corners)

    def face(self, x, y, z, w, h, c, k='baked', lean=0.0): self.quad((x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y + h, z - lean), (x - w / 2, y + h, z - lean), c, k)   # (only the side one sees)

    def grid(self, w, h, c, k='baked', nx=8, ny=5):
        """a board w x h facing +z of the frame it is in, its middle at the foot, cut up so that painted light falls on it softly"""
        self.sheet(-w / 2, w / 2, 0, h, 0, c, nx, ny, k)

    def room(self, x0, x1, y1, deep, back, side=None, floor=0x6b4a30, ceil=0xd9d2c2, z=-0.06, y0=0.0):
        """a room behind a front: its inside painted with light, ply outside"""
        w, m, h = x1 - x0, (x0 + x1) / 2, y1 - y0; side = side or back
        for x, zz, ry, ww, c in ((m, z - deep, 0, w, back), (x0, z - deep / 2, PI / 2, deep, side), (x1, z - deep / 2, -PI / 2, deep, side)): self.push(x, y0, zz, ry); self.grid(ww, h, c, nx=max(4, round(ww * 2)), ny=6); self.pop()
        self.push(m, y0 + 0.012, z, rx=-PI / 2); self.grid(w, deep, floor, nx=max(4, round(w * 2)), ny=6); self.pop(); self.push(m, y1, z - deep, rx=PI / 2); self.grid(w, deep, ceil, nx=max(4, round(w * 2)), ny=6); self.pop()
        self.box(m, y0, z - deep - 0.02, w + 0.06, h + 0.03, 0.03, PLY); [self.box(x + s * 0.02, y0, z - deep / 2, 0.03, h + 0.03, deep, PLY) for x, s in ((x0, -1), (x1, 1))]; self.box(m, y1 + 0.012, z - deep / 2, w + 0.06, 0.02, deep, PLY)
        for i in range(round(w / 1.2) + 1): self.box(x0 + w * i / round(w / 1.2), y0, z - deep - 0.06, 0.07, h, 0.045, PINE)

    def prop(self, x, h, z=-0.1, back=2.0, over=3.5):
        """a tower of scaffold tubes behind a front and its room that holds it up: ties over the room to the front, weights on its foot"""
        a, b, c = z - back + 1.0, z - back, 0x9aa0a4; ys = [max(over, h * 0.6), h]
        for dx in (-0.6, 0.6):
            for q in (a, b): self.rod((x + dx, 0.0, q), (x + dx, h, q), 0.024, c); self.turn([(0.075, 0), (0.075, 0.008)], c, 'metal', x + dx, 0, q, 8)
            for y in ys: self.rod((x + dx, y, z), (x + dx, y, b), 0.024, c)
            self.rod((x + dx, 0.15, a), (x + dx, over, b), 0.02, c); self.rod((x + dx, 0.15, a), (x + dx, 0.15, b), 0.02, c); self.sandbag(x + dx, 0.17, b + 0.3)
        for q in (a, b): [self.rod((x - 0.6, y, q), (x + 0.6, y, q), 0.02, c) for y in [0.15, 1.9] + ys]

    def boards(self, x0, x1, y0, y1, z, c, holes=(), w=0.14, up=False, k='matte', thick=0.018, vary=0.1):
        """clapboards (or upright boards) on a front, each its own shade, cut round the holes"""
        L = (x1 - x0) if up else (y1 - y0); n = max(1, round(L / w)); w = L / n
        for i in range(n):
            t = self.R.random(); q = mix(c, 0x000000, vary * t)
            a, b = (x0, x1)[0] + i * w if up else y0 + i * w, 0; e = a + w
            run = [(y0, y1)] if up else [(x0, x1)]
            for o in holes:
                p0, p1, q0, q1 = (o[0], o[1], o[2], o[3]) if up else (o[2], o[3], o[0], o[1])
                if p0 < e - 0.01 and a + 0.01 < p1: run = [s for f, g in run for s in ((f, min(g, q0)), (max(f, q1), g)) if s[1] - s[0] > 0.02]
            for f, g in run:
                if up: self.box(a + w / 2, f, z + thick / 2, w - 0.006, g - f, thick, q, k)
                else: self.put([(f, a, z + thick), (g, a, z + thick), (g, e, z + 0.004), (f, e, z + 0.004), (f, a, z), (g, a, z)], [(0, 1, 2, 3), (4, 5, 1, 0)], q, k)

    def bricks(self, x0, x1, y0, y1, z, c, holes=(), mortar=0xb9aea0, w=0.22, h=0.075):
        """brickwork in running bond: flush faces before the mortar"""
        n = round((y1 - y0) / h); h = (y1 - y0) / n
        for j in range(n):
            y = y0 + j * h; x = x0 - (w / 2 if j % 2 else 0)
            while x < x1 - 0.02:
                a, b = max(x0, x), min(x1, x + w); x += w
                if b - a < 0.03 or any(o[0] < b and a < o[1] and o[2] < y + h and y < o[3] for o in holes): continue
                t = self.R.random(); self.quad((a + 0.005, y + 0.005, z), (b - 0.005, y + 0.005, z), (b - 0.005, y + h - 0.005, z), (a + 0.005, y + h - 0.005, z), mix(c, 0x1a0d08 if t < 0.7 else 0xe8c0a0, 0.28 * (t if t < 0.7 else t - 0.7)))

    def glazed(self, x0, x1, y0, y1, z, c, bars=(1, 1), t=0.07, k='satin', sill=None):
        """a window: frame, bars and glass"""
        self.pane(x0, x1, y0, y1, z, c, bars, t, k); self.quad((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), 0x44525a, 'pane')
        if sill is not None: self.box((x0 + x1) / 2, y0 - 0.06, z + 0.07, x1 - x0 + 0.16, 0.05, 0.2, sill, 'satin', b=0.008)

    def dead(self, x0, x1, y0, y1, z, c, curtain=0xe9e2d2, bars=(2, 3), sill=None, t=0.06, room=0x2a2723):
        """a window upstairs: curtains a hand behind the glass, a dark board behind them (nobody goes up there)"""
        self.quad((x0, y0, z - 0.22), (x1, y0, z - 0.22), (x1, y1, z - 0.22), (x0, y1, z - 0.22), room); w = x1 - x0
        for s in (0, 1): a = x0 + 0.02 if not s else x1 - w * 0.36; self.cloth(a, a + w * 0.34, y0 + 0.03, y1 - 0.03, z - 0.13, curtain, 3, 0.03, gather=0.25)
        for a in (x0, x1): self.box(a, y0, z - 0.12, 0.012, y1 - y0, 0.2, room)
        self.box((x0 + x1) / 2, y0 - 0.02, z - 0.12, w, 0.02, 0.2, room); self.box((x0 + x1) / 2, y1, z - 0.12, w, 0.02, 0.2, room); self.glazed(x0, x1, y0, y1, z, c, bars, t, sill=sill)

    def leaves(self, x, y, z, rx, ry, rz, n, cs, size=0.06, flowers=None):
        """a shrub of single leaves, thicker outside"""
        R = self.R; [self.turn([(0.02, -ry), (rx * 0.55, -ry * 0.3), (rx * 0.58, ry * 0.15), (0.02, ry * 0.5)], mix(cs[0], 0, 0.45), 'matte', x, y, z, 9)]
        for i in range(round(n * 0.72)):
            u, v = R.uniform(0, 2 * PI), R.uniform(-0.75, 1); r = math.sqrt(max(0, 1 - v * v)); d = R.uniform(0.78, 1.0); self.push(x + rx * r * math.cos(u) * d, y + ry * v * d, z + rz * r * math.sin(u) * d, PI / 2 - u + R.uniform(-0.7, 0.7), R.uniform(-1.1, 0.3)); s = size * R.uniform(0.85, 1.4)
            f = flowers and i % 5 == 0; self.both([(0, 0, 0), (s * 0.42, s * 0.6, 0.006), (0, s * 1.25, 0), (-s * 0.42, s * 0.6, 0.006)], [(0, 1, 2, 3)], R.choice(flowers if f else cs)); self.pop()

    def awning(self, x0, x1, y, drop, out, c1, c2, w=0.3, z=0.0, k='matte', skirt=0.2):
        """a striped awning on its arms, with a scalloped edge"""
        n = max(2, round((x1 - x0) / w)); w = (x1 - x0) / n; y2 = y - drop
        for i in range(n):
            a, b, c = x0 + i * w, x0 + (i + 1) * w, (c1, c2)[i % 2]; self.both([(a, y, z + 0.02), (b, y, z + 0.02), (b, y2, z + out), (a, y2, z + out)], [(0, 3, 2, 1)], c, k)
            P = [(a, y2, z + out), (b, y2, z + out)] + [(b - w * j / 6, y2 - skirt * (0.62 + 0.38 * math.sin(PI * j / 6)), z + out + 0.006) for j in range(7)]; self.both(P, [tuple(range(len(P)))[::-1]], c, k)
        self.rod((x0, y2, z + out), (x1, y2, z + out), 0.018, 0xc9c5bb); self.rod((x0, y, z + 0.03), (x1, y, z + 0.03), 0.022, 0xc9c5bb)
        for x in (x0 + 0.05, (x0 + x1) / 2, x1 - 0.05): self.rod((x, y2, z + out), (x, y2 - 0.12, z + 0.02), 0.012, 0xc9c5bb)

    def pendant(self, x, y, z, top, c, r=0.16, k='baked', glow=0xffe3a8): self.rod((x, y + r * 0.8, z), (x, top, z), 0.006, 0x26221e, k, 5); self.turn([(r, 0), (r * 0.96, r * 0.14), (r * 0.4, r * 0.62), (r * 0.16, r * 0.85)], c, k, x, y, z, 14, close=False); self.turn([(r * 0.95, 0.001), (0.001, 0.0)], glow, 'glow', x, y, z, 14, close=False)
    def cup(self, x, y, z, c=0xf4f0e6, k='satin', drink=0x5a3218, ry=0.0, s=1.0):
        """a cup of 90 mm and its handle; drink: how far up"""
        self.push(x, y, z, ry); self.turn([(0.024 * s, 0), (0.03 * s, 0.006), (0.041 * s, 0.045 * s), (0.043 * s, 0.072 * s), (0.039 * s, 0.072 * s), (0.034 * s, 0.03 * s), (0.02 * s, 0.012 * s)], c, k, n=18, close=False)
        if drink: self.turn([(0.0385 * s, 0.062 * s), (0.001, 0.0622 * s)], drink, k, n=18, close=False)
        self.rope([(-0.04 * s, 0.058 * s, 0), (-0.062 * s, 0.056 * s, 0), (-0.066 * s, 0.036 * s, 0), (-0.036 * s, 0.022 * s, 0)], 0.005 * s, c, k); self.pop()
    def saucer(self, x, y, z, c=0xf4f0e6, r=0.075, k='satin'): self.turn([(r * 0.55, 0), (r, 0.01), (r * 0.97, 0.012), (r * 0.5, 0.005)], c, k, x, y, z, 20, close=False); self.turn([(r * 0.5, 0.0), (r * 0.5, 0.0055)], c, k, x, y, z, 16)
    def chalk(self, lines, x, y, z, h, step, c=0xf3efe2, k='matte', gap=0.0):
        for i, t in enumerate(lines): self.text(t[0], x, y - i * step, z, t[2] if len(t) > 2 else h, t[1] if len(t) > 1 else c, k, 0.002)
    def paving(self, x0, x1, z0, z1, cs, size=0.6, y=0.012, joint=0x77736a):
        """slabs with their joints, no higher than a coat of paint"""
        self.box((x0 + x1) / 2, -0.03, (z0 + z1) / 2, x1 - x0, 0.03 + y * 0.6, z1 - z0, joint); nx, nz = round((x1 - x0) / size), round((z1 - z0) / size); a, b = (x1 - x0) / nx, (z1 - z0) / nz
        for i in range(nx):
            for j in range(nz): q = 0.005; self.quad((x0 + i * a + q, y, z0 + (j + 1) * b - q), (x0 + (i + 1) * a - q, y, z0 + (j + 1) * b - q), (x0 + (i + 1) * a - q, y, z0 + j * b + q), (x0 + i * a + q, y, z0 + j * b + q), mix(cs[(i + j) % len(cs)], 0x4a463e, 0.18 * self.R.random()))
