# What stands on the penthouse's terraces on Jeremiah's sheet A-401: three loungers by the pool, three round chairs with a pouf, two teak
# armchairs, four potted plants.   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/terrace.py   (LOOK=<dir>: a picture)
# Original work, CC0. Real sizes (est. from common outdoor furniture): lounger 2.0 x 0.7 m, seat 0.33 high; tub chair 0.84 across, seat 0.42.
# Metres in the P-frame (plib.py). Node: terrace
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
T = 'terrace'
from outdoor import *
furn.S = T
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
# lines of light let flush into the paving (js/lapenthouselook.js LA_PH_LINES throws their light): along the great glass, the pool, the south front, the long bed
for x0, z0, x1, z1 in ((-.42, .5, -.42, 21.2), (-4.42, 5.2, -4.42, 14.1), (.8, 22.42, 9.0, 22.42), (3.3, 25.3, 3.3, 28.8)): slab(T, x0 - .016, x1 + .016, .0008, .0035, z0 - .016, z1 + .016, 'bulb')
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
