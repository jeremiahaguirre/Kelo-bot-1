# What fills the penthouse's roof after sheet A-401: the sunken bay with the "dedicated mechanical penthouse plant, zoned ERV air-handling units",
# the pool's "thermal heat pump", and the shaded deck under the helipad's disc: ribs, their lamps, a bench round the drum, chairs, planters.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/roof.py   (LOOK=<dir>: pictures)
# Original work, CC0. Metres in the P-frame; the roof lies at +7.9, the bay's walls end at +9.45 and nothing in it stands over them. Nodes: plant, shade
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
P, D, Y = 'plant', 'shade', 7.9
def box(P_, x0, x1, y0, y1, z0, z1, k): slab(P_, x0, x1, Y + y0, Y + y1, z0, z1, k)
def louvre(P_, x0, x1, z, y0, y1, s):
    """A field of blades on a face looking to s along z."""
    box(P_, x0, x1, y0, y1, *sorted((z, z + s * .006)), 'black'); n = round((y1 - y0) / .055)
    for i in range(n): y = y0 + (i + .5) * (y1 - y0) / n; box(P_, x0, x1, y - .014, y + .01, *sorted((z + s * .006, z + s * .03)), 'potgrey')
def fan(P_, x, z, y, r=.36):
    ring(P_, r, r + .04, Y + y, Y + y + .12, x, z, 'black', n=28); cyl(P_, r, Y + y, Y + y + .01, x, z, 'black', 28); cyl(P_, .07, Y + y, Y + y + .09, x, z, 'steel', 14)
    for i in range(5): a = i * math.tau / 5; c, s = math.cos(a), math.sin(a); bar(P_, (x + c * .06, Y + y + .05, z + s * .06), (x + c * (r - .03), Y + y + .06, z + s * (r - .03)), .05, 'steel')
    for q in (.12, .22, .32): ring(P_, q, q + .008, Y + y + .11, Y + y + .118, x, z, 'steel', n=24)
    for i in range(4): a = i * math.pi / 4; c, s = math.cos(a) * r, math.sin(a) * r; bar(P_, (x - c, Y + y + .114, z - s), (x + c, Y + y + .114, z + s), .008, 'steel')
# --- the grating he can walk on, from the bay's south wall round the units ---
for a in ((10.0, 15.65, 7.75, 8.45), (12.4, 13.2, 8.45, 13.9)):
    x0, x1, z0, z1 = a; box(P, x0, x1, .1, .115, z0, z1, 'grate'); [box(P, *q, 'steel') for q in ((x0, x1, .06, .14, z0, z0 + .03), (x0, x1, .06, .14, z1 - .03, z1), (x0, x0 + .03, .06, .14, z0, z1), (x1 - .03, x1, .06, .14, z0, z1))]
# --- three air units with their heat wheels, on dampers ---
for i, (x, z) in enumerate(((11.15, 9.6), (11.15, 11.1), (11.15, 12.6))):
    for a in (-1, 1): box(P, x - .95, x + .95, 0, .12, z + a * .4 - .05, z + a * .4 + .05, 'black')
    box(P, x - 1.0, x + 1.0, .12, 1.25, z - .52, z + .52, 'plantgrey'); box(P, x - 1.03, x + 1.03, 1.25, 1.29, z - .55, z + .55, 'steel'); box(P, x - .02, x + .02, .13, 1.24, z - .527, z + .527, 'black')
    for s in (-1, 1): louvre(P, x - .92, x - .35, z + s * .52, .3, 1.1, s); box(P, x + .12, x + .82, .22, 1.15, *sorted((z + s * .52, z + s * .532)), 'potgrey'); box(P, x + .17, x + .2, .6, .8, *sorted((z + s * .532, z + s * .56)), 'black')
    box(P, x + .4, x + .62, .85, 1.0, z + .532, z + .536, 'padyellow'); cyl(P, .025, Y + 1.29, Y + 1.38, x - .7, z, 'steel', 10)
    box(P, x + 1.0, x + 1.22, .45, .95, z - .3, z + .3, 'steel')                            # its duct, down into the house
    box(P, x + 1.0 - .02, x + 1.04, .4, 1.0, z - .35, z + .35, 'steel')
# --- the heat pump of the pool and the two chillers east of the walk ---
for z, k in ((9.7, 'heat'), (11.35, 'cold')):
    box(P, 13.55, 15.35, 0, .1, z - .55, z - .45, 'black'); box(P, 13.55, 15.35, 0, .1, z + .45, z + .55, 'black'); box(P, 13.5, 15.4, .1, 1.2, z - .6, z + .6, 'plantgrey')
    for s in (-1, 1): louvre(P, 13.6, 15.3, z + s * .6, .22, 1.1, s)
    for x in (13.98, 14.92): fan(P, x, z, 1.2)
# expansion tank, pumps, manifold on the bay's south-east corner
turned(P, ((.2, Y + .12), (.24, Y + .18), (.24, Y + .95), (.2, Y + 1.05), (.03, Y + 1.09)), 15.2, 13.2, 'padred', 20)
for i in range(2): x = 13.85 + i * .6; box(P, x - .2, x + .2, 0, .12, 12.85, 13.35, 'concrete'); kb.cyl(P, .12, .3, x, Y + .34, 13.0, M('spandrel'), verts=18, axis='z'); turned(P, ((.1, Y + .12), (.13, Y + .2), (.13, Y + .5), (.08, Y + .56), (.08, Y + .62)), x, 13.25, 'steel', 16); cyl(P, .035, Y + .62, Y + .95, x, 13.25, 'steel', 10)
tube(P, [(13.6, Y + .95, 13.25), (15.2, Y + .95, 13.25)], .045, 'steel', 12)
for i in range(3): x = 13.75 + i * .5; ring(P, .06, .075, Y + 1.12, Y + 1.13, x, 13.25, 'padred', n=16); cyl(P, .01, Y + .95, Y + 1.13, x, 13.25, 'steel', 6)
# pipes in their lagging along the east wall, on supports, and a cable tray along the west
for i, (k, r) in enumerate((('steel', .07), ('steel', .07), ('bronze', .035), ('bronze', .035))): x = 15.6 - .04 - i * .0; y = .35 + i * .2; tube(P, [(15.58, Y + y, 8.6), (15.58, Y + y, 13.95)], r * .9, k, 10); tube(P, [(15.58, Y + y, 9.7 + (i % 2) * .2), (15.4, Y + y, 9.7 + (i % 2) * .2)], r * .8, k, 10)
for z in (8.9, 10.5, 12.2, 13.7): box(P, 15.56, 15.6, 0, 1.05, z - .02, z + .02, 'steel')
box(P, 10.0, 10.12, 1.05, 1.07, 8.6, 13.95, 'grate'); [box(P, 10.0, 10.12, 1.03, 1.07, 8.7 + i * .85, 8.73 + i * .85, 'steel') for i in range(7)]; [tube(P, [(10.03 + i * .025, Y + 1.085, 8.6), (10.03 + i * .025, Y + 1.085, 13.95)], .009, 'black', 6) for i in range(3)]
# the control cabinet at the north wall beside the rooflight; a ladder over the bay's wall
box(P, 10.05, 10.45, .1, 1.3, 7.2, 7.6, 'zinc'); box(P, 10.45, 10.46, .15, 1.25, 7.23, 7.57, 'plantgrey'); box(P, 10.46, 10.48, .65, .8, 7.28, 7.31, 'black')
for x in (12.6, 13.0): tube(P, [(x, Y + .1, 13.98), (x, Y + 1.53, 13.98)], .018, 'steel', 8)
for i in range(5): tube(P, [(12.6, Y + .35 + i * .28, 13.98), (13.0, Y + .35 + i * .28, 13.98)], .013, 'steel', 8)
# --- under the helipad: ribs out to the disc's edge, every one with its lamp ---
HX, HZ, HY = 21.3, 9.4, 11.6
for i in range(16):
    a = math.radians(i * 22.5 + 11.25); c, s = math.cos(a), math.sin(a); prof = [(4.88, HY - .74), (7.85, HY - .34), (7.85, HY - .5), (4.88, HY - 1.25)]; V = []
    for q in (-.11, .11): V += [(HX + c * r - s * q, y, HZ + s * r + c * q) for r, y in prof]
    mesh(D, V, [(0, 1, 2, 3), (4, 5, 6, 7)] + [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)], 'concrete')
    m = 6.3; y = HY - .5 - .75 * (7.85 - m) / 2.97 - .004; cyl(D, .075, y - .05, y, HX + c * m, HZ + s * m, 'black', 14); cyl(D, .058, y - .058, y - .05, HX + c * m, HZ + s * m, 'downlight', 14)
# --- the deck in its shade, east of the drum: boards, a bench bent round the wall, chairs to the view, planters ---
box(D, 26.35, 29.7, 0, .03, 4.6, 14.4, 'deck')
def arc(r0, r1, y0, y1, k, a0, a1): ring(D, r0, r1, Y + y0, Y + y1, HX, HZ, k, a0, a1, n=20)
arc(5.02, 5.5, .36, .42, 'teak', -26, 34); arc(4.93, 5.0, .55, .95, 'teak', -26, 34)
for i in range(6): a = -24 + i * 11.2; arc(5.05, 5.45, .03, .36, 'concrete', a, a + 3)
for i in range(4): a = -25 + i * 14.8; arc(5.03, 5.48, .42, .5, 'cushion', a, a + 14)
def armchair(x, z, yaw):
    with Put(x, Y + .03, z, yaw):
        for sx in (-1, 1):
            for sz, h in ((-.34, .5), (.34, .6)): slab(D, sx * .35 - .03, sx * .35 + .03, 0, h, sz - .03, sz + .03, 'teak')
            slab(D, sx * .35 - .045, sx * .35 + .045, .6, .635, -.36, .4, 'teak'); slab(D, sx * .35 - .02, sx * .35 + .02, .24, .31, -.33, .33, 'teak')
        for sz in (-.34, .34): slab(D, -.34, .34, .24, .31, sz - .02, sz + .02, 'teak')
        for i in range(6): slab(D, -.33, .33, .3, .315, -.31 + i * .11, -.24 + i * .11, 'teak')
        pad(D, -.32, .32, .315, .44, -.26, .37, 'cushion', .05)
        for i in range(4): bar(D, (-.33, .46 + i * .125, -.345 - i * .034), (.33, .46 + i * .125, -.345 - i * .034), .04, 'teak')
        pad(D, -.31, .31, .45, .88, -.33, -.2, 'cushion', .05)
armchair(28.1, 7.4, math.radians(75)); armchair(28.1, 9.0, math.radians(105)); armchair(28.1, 11.3, math.radians(80))
for x, z in ((28.2, 8.2), (28.2, 10.4)): turned(D, ((.17, Y + .03), (.18, Y + .05), (.12, Y + .22), (.2, Y + .45), (.21, Y + .48), (.001, Y + .48)), x, z, 'teak', 22)
turned(D, ((.03, Y + .48), (.06, Y + .5), (.07, Y + .6), (.055, Y + .68), (.05, Y + .68), (.001, Y + .52)), 28.2, 8.2, 'greyglass', 16)
PL = ((26.6, 29.4, 4.8, 5.7), (28.7, 29.55, 12.5, 14.1), (16.35, 17.1, 11.9, 14.5))
for x0, x1, z0, z1 in PL: box(D, x0, x1, 0, .5, z0, z1, 'travertine'); box(D, x0 + .07, x1 - .07, .5, .52, z0 + .07, z1 - .07, 'soil')
# west of the drum's door: a broad bench at the green roof's edge, for the evening sun
box(D, 17.4, 19.4, 0, .03, 14.0, 15.0, 'deck'); box(D, 17.5, 19.3, .36, .42, 14.1, 14.55, 'teak'); [box(D, x, x + .12, .03, .36, 14.15, 14.5, 'concrete') for x in (17.65, 19.03)]
out('roof', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/rf-a.png', (8, 13, 17), (13.3, 8, 10.4), 34, size=(900, 640)); look(d + '/rf-b.png', (29.6, 9.6, 15.5), (25.5, 9, 8), 20, size=(900, 640))
