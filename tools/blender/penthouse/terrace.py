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
import real, furn
from real import rbox, padded, cushion, taper, smoothpts, turnedr
furn.S = T
def soft(x0, x1, y0, y1, z0, z1, k='cushion', seed=0): return padded(x0, x1, y0, y1, z0, z1, k, (y1 - y0) * .46, .010, .13, seed=seed, crease=.006)
def lounger(x, z, yaw=0, back=48, seed=0):
    """Feet to -x (the pool), its back to +x: a teak frame with eased edges, a mattress in five stuffed parts, a roll for the head."""
    with Put(x, 0, z, yaw):
        for s in (-1, 1): rbox(-1.0, .98, .22, .29, s * .33 - .025, s * .33 + .025, 'teak', .008, 2)
        for a in (-.92, .86):
            for s in (-1, 1): taper((a, 0, s * .33), (a, .225, s * .33), .045, .06, 'teak', .006)
            rbox(a - .025, a + .025, .1, .15, -.3, .3, 'teak', .006)
        for i in range(12): rbox(-.98 + i * .11, -.895 + i * .11, .285, .305, -.33, .33, 'teak', .004)
        for i in range(3): soft(-.985 + i * .437, -.552 + i * .437, .305, .40, -.32, .32, seed=seed + i)
        for s in (-1, 1): tilt(rbox(.33, 1.02, .285, .315, s * .3 - .025, s * .3 + .025, 'teak', .006), .33, .3, 0, back)
        for i in range(6): tilt(rbox(.36 + i * .115, .44 + i * .115, .29, .31, -.3, .3, 'teak', .004), .33, .3, 0, back)
        for i, (a, b) in enumerate(((.34, .685), (.69, 1.03))): tilt(soft(a, b, .315, .41, -.32, .32, seed=seed + 4 + i), .33, .3, 0, back)
        tilt(soft(.80, 1.0, .40, .49, -.26, .26, 'rustpillow', seed + 7), .33, .3, 0, back); bar(T, (.72, .27, 0), (.72, .7, 0), .03, 'teak')
def sidestool(x, z, k='teak'): turnedr(((.001, 0), (.17, 0), (.18, .012), (.115, .20), (.19, .43), (.205, .445), (.20, .46), (.001, .46)), x, z, k, 36)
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
def armchair(x, z, yaw, seed=0):
    with Put(x, 0, z, yaw):
        for sx in (-1, 1):
            for sz, h in ((-.34, .5), (.34, .605)): taper((sx * .35, 0, sz), (sx * .35, h, sz), .042, .06, 'teak', .007)
            rbox(sx * .35 - .045, sx * .35 + .045, .6, .635, -.36, .4, 'teak', .010, 2)
            for y0, y1 in ((.24, .31), (.42, .46)): rbox(sx * .35 - .017, sx * .35 + .017, y0, y1, -.33, .33, 'teak', .004)
        for sz in (-.34, .34): rbox(-.34, .34, .24, .31, sz - .02, sz + .02, 'teak', .005)
        for i in range(6): rbox(-.33, .33, .3, .315, -.31 + i * .11, -.24 + i * .11, 'teak', .003)
        cushion((0, .385, .06), .64, .64, .14, 'cushion', 90, seed=seed, side=.09, fill=5, res=.05, piping='cushion', dent=(0, -.02, .18, .02), soft=1.6)
        for sx in (-1, 1): taper((sx * .33, .26, -.3), (sx * .33, .86, -.46), .045, .04, 'teak', .006)
        for i in range(4): bar(T, (-.33, .46 + i * .125, -.345 - i * .034), (.33, .46 + i * .125, -.345 - i * .034), .04, 'teak')
        cushion((0, .665, -.27), .62, .46, .15, 'cushion', 15, seed=seed + 1, side=.05, fill=5, res=.05, piping='cushion', dent=(0, -.06, .16, .015), soft=1.4)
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
for i, z in enumerate((6.0, 7.5, 10.1)): lounger(-2.62, z, 0, seed=10 * i)
import suites as su
def terrace_things():
    """Teak stools between the loungers with a towel, a book, a glass; candles on the fire's stone."""
    sidestool(-2.25, 6.75); su.folded(-2.28, .46, 6.72, 'cushion', .22, .30, .045, 2); su.folded(-2.27, .506, 6.73, 'cushion', .21, .29, .04, 3)
    sidestool(-2.25, 9.52); su.tumbler(-2.30, .46, 9.48); su.tumbler(-2.18, .46, 9.56); sidestool(-2.72, 20.95); su.tumbler(-2.72, .46, 20.92)
terrace_things()
tub(-3.35, 2.45, math.radians(150)); tub(-1.75, 1.05, math.radians(20)); tub(-1.0, 2.75, math.radians(-75))
turnedr(((.001, .02), (.26, .02), (.305, .06), (.325, .13), (.327, .20), (.31, .29), (.27, .345), (.18, .37), (.001, .375)), -2.15, 2.75, 'rust', 48)
armchair(-2.35, 20.0, math.radians(-62), 3); armchair(-1.75, 21.3, math.radians(-62), 5)
# (the fire pit's cushions, on shell.py's travertine seats: the floor there lies at -0.45, their tops at 0)
def row(x0, x1, z0, z1, back, n):
    """Seat and back cushions side by side, sewn and stuffed, each a little dented where one sits; back: which side they lean on."""
    along = back in 'we'; a, b = (z0, z1) if along else (x0, x1); w = (b - a) / n; yaw = dict(w=90, e=-90, s=180)[back]
    for i in range(n):
        u = a + (i + .5) * w; cx, cz = ((x0 + x1) / 2, u) if along else (u, (z0 + z1) / 2)
        with Put(cx, 0, cz, math.radians(yaw)):
            cushion((0, -.078, .02), w - .012, .80, .165, 'cushion', 90, seed=i + int(x0 * 7), side=.12, fill=5, res=.055, piping='cushion', dent=(.03, -.02, .2, .018 if (i + n) % 3 else .006), soft=1.6)
            cushion((.004 * (i % 2), .205, -.245), w - .03, .42, .18, 'cushion', 12, seed=i + 3, side=.07, fill=5.5, res=.055, piping='cushion', roll=(-1) ** i * .9, dent=(0, -.08, .16, .016), soft=1.3)
row(-3.4, -2.55, 23.1, 26.9, 'w', 4); row(1.95, 2.8, 23.1, 28.2, 'e', 5); row(-.2, 1.95, 27.35, 28.2, 's', 2)
def pillow(x, z, yaw, lean, k='rustpillow', seed=0):
    with Put(x, .195, z, yaw): cushion((0, 0, 0), .46, .44, .17, k, lean, seed=seed, fill=4.6, keep=.2, roll=5 - seed * 4)
pillow(-3.0, 23.5, math.radians(90), 22, seed=0); pillow(-3.0, 26.4, math.radians(96), 24, seed=1); pillow(2.37, 23.55, math.radians(-90), 22, seed=2); pillow(2.36, 26.6, math.radians(-82), 24, seed=1); pillow(.4, 27.75, math.radians(172), 24, seed=0)
dracaena(-.75, 13.6); agave(-.78, 21.75); upright(9.62, 22.62)
out('terrace', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/ter-a.png', (-7, 2.4, 9), (-1.6, .4, 3), 34, size=(900, 560)); look(d + '/ter-b.png', (-6, 1.9, 24.5), (-1.4, .5, 20.6), 40, size=(900, 560))
