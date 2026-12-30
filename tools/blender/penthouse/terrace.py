# What stands on the penthouse's terraces on Jeremiah's sheet A-401: three loungers by the pool, three round chairs with a pouf, two teak
# armchairs, four potted plants.   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/terrace.py   (LOOK=<dir>: a picture)
# Original work, CC0. Real sizes (est. from common outdoor furniture): lounger 2.0 x 0.7 m, seat 0.33 high; tub chair 0.84 across, seat 0.42.
# Metres in the P-frame (plib.py). Node: terrace
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
T = 'terrace'
from mathutils import Matrix, Vector
def tilt(o, x, y, z, a):
    """Turn a piece about the z-axis line through (x, y), a in degrees: up at its +x end."""
    R = Matrix.Translation(kb._g2b(x, y, z)) @ Matrix.Rotation(-math.radians(a), 4, 'Y') @ Matrix.Translation(-Vector(kb._g2b(x, y, z)))
    bpy.context.view_layer.update(); o.data.transform(R @ o.matrix_world); o.matrix_world = Matrix.Identity(4)
def lounger(x, z, yaw=0, back=48):
    """Feet to -x (the pool), its back to +x."""
    with Put(x, 0, z, yaw):
        for s in (-1, 1): slab(T, -1.0, .98, .22, .29, s * .33 - .025, s * .33 + .025, 'teak')
        for a in (-.92, .86):
            for s in (-1, 1): slab(T, a - .035, a + .035, 0, .22, s * .33 - .03, s * .33 + .03, 'teak')
            slab(T, a - .03, a + .03, .1, .15, -.3, .3, 'teak')
        for i in range(12): slab(T, -.98 + i * .11, -.90 + i * .11, .285, .305, -.33, .33, 'teak')
        for i in range(3): pad(T, -.98 + i * .435, -.55 + i * .435, .305, .385, -.32, .32, 'cushion')
        for s in (-1, 1): tilt(slab(T, .33, 1.02, .285, .315, s * .3 - .025, s * .3 + .025, 'teak'), .33, .3, 0, back)
        for i in range(6): tilt(slab(T, .36 + i * .115, .43 + i * .115, .29, .31, -.3, .3, 'teak'), .33, .3, 0, back)
        for a, b in ((.34, .68), (.69, 1.03)): tilt(pad(T, a, b, .315, .395, -.32, .32, 'cushion'), .33, .3, 0, back)
        bar(T, (.72, .27, 0), (.72, .7, 0), .03, 'teak')
def tub(x, z, yaw):
    """A round woven chair, open to its front (+z before it is turned)."""
    with Put(x, 0, z, yaw):
        n, rows, V, F = 40, 8, [], []
        def rim(a): return .5 + .34 * (max(0, -math.sin(a) * .5 + .5) ** 1.3)
        for side in (0, 1):
            for r in range(rows + 1):
                t = r / rows
                for i in range(n):
                    a = 2 * math.pi * i / n; h = rim(a); y = .17 + (h - .17) * t; R = .25 + .19 * math.sin(min(1, t * 1.25) * math.pi / 2) - side * .028 + .005 * math.sin(a * 20) * (1 if r % 2 else -1)
                    V.append((math.cos(a) * R, y + side * .012, math.sin(a) * R))
        w = (rows + 1) * n
        for r in range(rows):
            for i in range(n):
                q = (r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i); F += [q, tuple(w + k for k in reversed(q))]
        for i in range(n): F += [(rows * n + i, rows * n + (i + 1) % n, w + rows * n + (i + 1) % n, w + rows * n + i), (i, w + i, w + (i + 1) % n, (i + 1) % n)]
        mesh(T, V, F, 'wicker')
        tube(T, [(math.cos(2 * math.pi * i / 40) * .425, rim(2 * math.pi * i / 40) + .005, math.sin(2 * math.pi * i / 40) * .425) for i in range(41)], .022, 'teak', 8)
        turned(T, ((.24, .2), (.25, .22)), 0, 0, 'wicker', 24)
        turned(T, ((.18, .29), (.24, .3), (.285, .36), (.29, .42), (.23, .45), (.0001, .455)), 0, .01, 'cushion', 28)
        V, F = [], []                                              # the back's cushion, bent to the shell
        for i in range(13):
            a = math.radians(200 + i * 140 / 12); e = 1 - abs(i - 6) / 6 * .35
            for R, y in ((.36, .46), (.385, .46 + .3 * e), (.32, .48 + .31 * e), (.26, .44 + .2 * e), (.26, .45)): V.append((math.cos(a) * R, y, math.sin(a) * R))
        for i in range(12):
            for k in range(5): F.append((i * 5 + k, i * 5 + (k + 1) % 5, i * 5 + 5 + (k + 1) % 5, i * 5 + 5 + k))
        mesh(T, V, F + [(0, 1, 2, 3, 4), (60, 61, 62, 63, 64)], 'cushion')
        for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube(T, [(c * .22, .2, s * .22), (c * .31, 0, s * .31)], .02, 'teak', 8)
def armchair(x, z, yaw):
    with Put(x, 0, z, yaw):
        for sx in (-1, 1):
            for sz, h in ((-.34, .5), (.34, .6)): slab(T, sx * .35 - .03, sx * .35 + .03, 0, h, sz - .03, sz + .03, 'teak')
            slab(T, sx * .35 - .045, sx * .35 + .045, .6, .635, -.36, .4, 'teak'); slab(T, sx * .35 - .02, sx * .35 + .02, .24, .31, -.33, .33, 'teak')
            slab(T, sx * .35 - .015, sx * .35 + .015, .42, .46, -.33, .33, 'teak')
        for sz in (-.34, .34): slab(T, -.34, .34, .24, .31, sz - .02, sz + .02, 'teak')
        for i in range(6): slab(T, -.33, .33, .3, .315, -.31 + i * .11, -.24 + i * .11, 'teak')
        pad(T, -.32, .32, .315, .44, -.26, .37, 'cushion', .05)
        for sx in (-1, 1): bar(T, (sx * .33, .26, -.3), (sx * .33, .86, -.46), .045, 'teak')
        for i in range(4): bar(T, (-.33, .46 + i * .125, -.345 - i * .034), (.33, .46 + i * .125, -.345 - i * .034), .04, 'teak')
        o = pad(T, -.31, .31, .43, .86, -.32, -.2, 'cushion', .05)
        R = Matrix.Translation(kb._g2b(0, .43, -.26)) @ Matrix.Rotation(math.radians(14), 4, 'X') @ Matrix.Translation(-Vector(kb._g2b(0, .43, -.26)))
        bpy.context.view_layer.update(); o.data.transform(R @ o.matrix_world); o.matrix_world = Matrix.Identity(4)
def blade(x, y, z, az, up, l, w, droop, k, n=5, thick=.12):
    """One leaf: from its foot, pointing az (degrees) and up (degrees), sinking along its length."""
    V, F = [], []; c, s = math.cos(math.radians(az)), math.sin(math.radians(az)); px, py = 0, 0; e = math.radians(up)
    for i in range(n + 1):
        t = i / n; q = w * (.55 + .45 * math.sin(min(1, t * 2.2) * math.pi / 2)) * (1 - t ** 2.2) + .003
        P = (x + c * px, y + py, z + s * px)
        V += [(P[0] - s * q / 2, P[1] + q * .12, P[2] + c * q / 2), (P[0] + s * q / 2, P[1] + q * .12, P[2] - c * q / 2), (P[0], P[1] - q * thick, P[2])]
        px += l / n * math.cos(e); py += l / n * math.sin(e); e -= math.radians(droop) / n
    for i in range(n):
        for k2 in range(3): F.append((i * 3 + k2, i * 3 + (k2 + 1) % 3, i * 3 + 3 + (k2 + 1) % 3, i * 3 + 3 + k2))
    mesh(T, V, F + [(0, 1, 2), (n * 3, n * 3 + 1, n * 3 + 2)], k)
def pot(x, z, r, h, k):
    turned(T, ((r * .62, 0), (r * .8, h * .2), (r * .97, h * .62), (r, h * .9), (r * 1.03, h), (r * .9, h), (r * .86, h * .92), (.001, h * .9)), x, z, k, 24); turned(T, ((r * .86, h * .9), (r * .86, h * .905)), x, z, 'soil', 16)
def agave(x, z, r=.27, h=.46):
    pot(x, z, r, h, 'pot')
    for ring_, (n, up, l) in enumerate(((9, 22, .4), (8, 45, .42), (6, 66, .4), (3, 82, .34))):
        for i in range(n): blade(x, h * .9, z, i * 360 / n + ring_ * 23, up, l, .095, -14, 'agave')
def dracaena(x, z, r=.27, h=.5):
    pot(x, z, r, h, 'pot')
    for dx, dz, t in ((0, 0, .95), (.07, -.05, .62), (-.08, .03, .4)):
        tube(T, [(x + dx * .6, h * .88, z + dz * .6), (x + dx * .9, h + t * .5, z + dz * .9), (x + dx * 1.5, h + t, z + dz * 1.5)], .026, 'bark', 7)
        for i in range(22): blade(x + dx * 1.5, h + t - .05 + (i % 5) * .022, z + dz * 1.5, i * 137.5, 12 + (i * 37 % 60), .46 + (i % 4) * .05, .055, 62, 'palmleaf')
def upright(x, z, r=.26, h=.5):
    pot(x, z, r, h, 'potgrey')
    for i in range(20): q = .11 * (i % 4) / 3; a = i * 137.5; blade(x + math.cos(math.radians(a)) * q, h * .88, z + math.sin(math.radians(a)) * q, a, 80 - (i % 4) * 5, .95 - (i % 4) * .13, .07, -4, 'agave', 4)
for z in (6.0, 7.5, 10.1): lounger(-2.62, z, 0)
tub(-3.35, 2.45, math.radians(150)); tub(-1.75, 1.05, math.radians(20)); tub(-1.0, 2.75, math.radians(-75))
turned(T, ((.27, .02), (.31, .06), (.325, .18), (.31, .31), (.26, .36), (.001, .375)), -2.15, 2.75, 'rust', 28)
armchair(-2.35, 20.0, math.radians(-62)); armchair(-1.75, 21.3, math.radians(-62))
# (the fire pit's cushions, on shell.py's travertine seats: the floor there lies at -0.45)
def row(x0, x1, z0, z1, back, n):
    """Seat and back cushions side by side; back: which side they lean on."""
    along = back in 'we'
    for i in range(n):
        a, b = (z0, z1) if along else (x0, x1); u0, u1 = a + (b - a) * i / n + .01, a + (b - a) * (i + 1) / n - .01
        q = (x0 + .02, x1 - .02, u0, u1) if along else (u0, u1, z0 + .02, z1 - .02); pad(T, q[0], q[1], -.15, .0, q[2], q[3], 'cushion', .045)
        k = dict(w=(x0 + .07, x0 + .25, u0, u1), e=(x1 - .25, x1 - .07, u0, u1), s=(u0, u1, z1 - .25, z1 - .07))[back]; pad(T, k[0], k[1], .0, .4, k[2], k[3], 'cushion', .06)
row(-3.4, -2.55, 23.1, 26.9, 'w', 4); row(1.95, 2.8, 23.1, 28.2, 'e', 5); row(-.2, 1.95, 27.35, 28.2, 's', 2)
def pillow(x, z, yaw, lean, k='rustpillow'):
    with Put(x, .17, z, yaw):
        o = pad(T, -.22, .22, -.2, .2, -.07, .07, k, .069); R = Matrix.Rotation(math.radians(lean), 4, 'X'); bpy.context.view_layer.update(); o.data.transform(R @ o.matrix_world); o.matrix_world = Matrix.Identity(4)
pillow(-3.05, 23.5, math.radians(90), 18); pillow(2.42, 23.55, math.radians(-90), 18); pillow(2.4, 26.6, math.radians(-80), 20)
dracaena(-.75, 13.6); agave(-.78, 21.75); upright(9.62, 22.62)
out('terrace', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/ter-a.png', (-7, 2.4, 9), (-1.6, .4, 3), 34, size=(900, 560)); look(d + '/ter-b.png', (-6, 1.9, 24.5), (-1.4, .5, 20.6), 40, size=(900, 560))
