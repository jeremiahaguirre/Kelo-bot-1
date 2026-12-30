# The penthouse's great room on Jeremiah's sheet A-401: chimney wall, piano, both seating groups, curtains, paintings, dining table for 14
# under the library, bookcases on both levels, the spiral stair, the kitchen with its island, the wine room.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/salon.py   (LOOK=<dir>: pictures)
# Original work, CC0. Real sizes (est. from common furniture): sofa 2.6 x 0.95, seat 0.44; dining table 4.9 x 1.2 x 0.75; concert-size
# grand 2.1 x 1.5; counter 0.92; bar stool 0.68. Metres in the P-frame (plib.py). Nodes: salon (level 1), stair, library (level 2), hearth (its fire)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
from mathutils import Matrix, Vector
S, R, L = 'salon', 'stair', 'library'
def lean(o, deg, y=0, z=0):
    """Turn a piece back about the x-axis through (y, z)."""
    A = Vector(kb._g2b(0, y, z)); M4 = Matrix.Translation(A) @ Matrix.Rotation(math.radians(deg), 4, 'X') @ Matrix.Translation(-A)
    bpy.context.view_layer.update(); o.data.transform(M4 @ o.matrix_world); o.matrix_world = Matrix.Identity(4); return o
# --- furniture: each faces +z before it is turned ---
def sofa(x, z, yaw, l=2.6, pillows=()):
    with Put(x, 0, z, yaw):
        slab(S, -l / 2 + .06, l / 2 - .06, .1, .17, -.4, .42, 'walnut')
        for a in (-1, 1):
            for b in (-.36, .38): slab(S, a * (l / 2 - .12) - .03, a * (l / 2 - .12) + .03, 0, .1, b - .03, b + .03, 'black')
            pad(S, *sorted((a * l / 2, a * (l / 2 - .17))), .15, .64, -.46, .47, 'linen', .05)
        pad(S, -l / 2 + .02, l / 2 - .02, .15, .82, -.47, -.28, 'linen', .06); pad(S, -l / 2 + .16, l / 2 - .16, .15, .3, -.3, .46, 'linen', .03)
        n = 3 if l < 2.9 else 4; w = (l - .36) / n
        for i in range(n): u = -l / 2 + .18 + i * w; pad(S, u + .005, u + w - .005, .29, .45, -.24, .48, 'linen', .05); lean(pad(S, u + .01, u + w - .01, .44, .86, -.3, -.14, 'linen', .07), 9, .44, -.22)
        for px, k in pillows: lean(pad(S, px - .22, px + .22, .46, .88, -.12, .02, k, .065), 20, .46, -.05)
def club(x, z, yaw):
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            for b in (-.3, .3): slab(S, a * .32 - .02, a * .32 + .02, 0, .12, b - .02, b + .02, 'black')
            pad(S, *sorted((a * .41, a * .28)), .12, .6, -.4, .4, 'cognac', .055)
        pad(S, -.4, .4, .12, .84, -.42, -.24, 'cognac', .07); pad(S, -.29, .29, .12, .3, -.26, .4, 'cognac', .03); pad(S, -.285, .285, .29, .45, -.24, .42, 'cognac', .06)
def table(x, z, yaw, w, d, h, top='viola', leg='walnut'):
    with Put(x, 0, z, yaw):
        slab(S, -w / 2, w / 2, h - .045, h, -d / 2, d / 2, top); slab(S, -w / 2 + .05, w / 2 - .05, .1, .125, -d / 2 + .05, d / 2 - .05, leg)
        for a in (-1, 1):
            for b in (-1, 1): slab(S, a * (w / 2 - .06) - .03, a * (w / 2 - .06) + .03, 0, h - .045, b * (d / 2 - .06) - .03, b * (d / 2 - .06) + .03, leg)
def vase(x, y, z, k='greyglass', r=.07, h=.2):
    turned(S, ((r * .5, y), (r, y + h * .3), (r * .9, y + h * .7), (r * .6, y + h), (r * .5, y + h), (r * .7, y + h * .6), (.001, y + h * .2)), x, z, k, 16)
def stoolround(x, z, r=.22, h=.46, k='bronze'):
    turned(S, ((r * .75, 0), (r * .8, .02), (r * .55, h * .5), (r * .95, h - .03), (r, h), (.001, h)), x, z, k, 24)
def rug(x0, x1, z0, z1, k): slab(S, x0, x1, .001, .014, z0, z1, k); slab(S, x0 + .12, x1 - .12, .0145, .0155, z0 + .12, z1 - .12, 'rugline'); slab(S, x0 + .16, x1 - .16, .016, .0165, z0 + .16, z1 - .16, k)
def chair(P, x, z, yaw, k='cognac'):
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            slab(P, a * .19 - .018, a * .19 + .018, 0, .45, .16, .196, 'walnut'); bar(P, (a * .19, 0, -.22), (a * .19, .47, -.19), .036, 'walnut')
        slab(P, -.21, .21, .4, .45, -.2, .2, 'walnut'); pad(P, -.23, .23, .44, .5, -.21, .24, k, .025); lean(pad(P, -.225, .225, .47, .95, -.235, -.18, k, .025), 8, .47, -.2)
def plant(x, z, h=1.3):
    turned(S, ((.15, 0), (.19, .1), (.21, .34), (.215, .42), (.19, .42), (.001, .38)), x, z, 'potgrey', 20)
    for i in range(26):
        a = math.radians(i * 137.5); u = math.radians(28 + (i * 37) % 58); l = (h - .42) * (.65 + .35 * ((i * 13) % 10) / 10); V, F = [], []; n = 5; px = py = 0; e = u
        for j in range(n + 1):
            t = j / n; q = .06 * math.sin(math.pi * min(1, t * .9 + .1)) + .004; X, Y, Z = x + math.cos(a) * px, .38 + py, z + math.sin(a) * px
            V += [(X - math.sin(a) * q, Y + q * .2, Z + math.cos(a) * q), (X + math.sin(a) * q, Y + q * .2, Z - math.cos(a) * q), (X, Y - q * .2, Z)]; px += l / n * math.cos(e); py += l / n * math.sin(e); e -= .19
        for j in range(n):
            for k in range(3): F.append((j * 3 + k, j * 3 + (k + 1) % 3, j * 3 + 3 + (k + 1) % 3, j * 3 + 3 + k))
        mesh(S, V, F + [(0, 1, 2), (n * 3, n * 3 + 1, n * 3 + 2)], 'palmleaf')
def lampstand(x, z): cyl(S, .15, 0, .02, x, z, 'bronze', 20); cyl(S, .012, .02, 1.35, x, z, 'bronze', 8); cyl(S, .2, 1.3, 1.6, x, z, 'shade', 24, r2=.15)
# --- the chimney's wall: book-matched marble 2.6 m wide, 7.2 m high, the fire in it, the hearth before it ---
CX, F0 = 4.55, .3
for a, b, c, d in ((CX - 1.3, CX + 1.3, 1.62, 7.18), (CX - 1.3, CX - .72, .0, 1.62), (CX + .72, CX + 1.3, 0, 1.62)):
    m = (a + b) / 2; slab(S, a, min(b, CX) if a < CX else a, c, d, F0, .72, 'viola') if a < CX else None; slab(S, max(a, CX), b, c, d, F0, .72, 'viola') if b > CX else None
slab(S, CX - .72, CX + .72, 0, .42, F0, .72, 'viola'); slab(S, CX - .72, CX + .72, .42, 1.62, F0, F0 + .04, 'black'); slab(S, CX - .72, CX + .72, .42, .45, F0, .72, 'black')
for a in (-1, 1): slab(S, *sorted((CX + a * .72, CX + a * .69)), .45, 1.32, F0 + .04, .7, 'black')
slab(S, CX - .72, CX + .72, 1.3, 1.62, .6, .72, 'viola')
for a, b, c, d, e in ((-1.5, -.8, .3, 1.5, .84), (.8, 1.5, .3, 1.5, .84), (-1.5, 1.5, 1.3, 1.5, .84)): slab(S, CX + a, CX + b, c, d, .72, e, 'viola')
slab(S, CX - 1.6, CX + 1.6, 1.5, 1.57, .72, .95, 'viola'); slab(S, CX - 1.7, CX + 1.7, 0, .3, .72, 1.4, 'viola')
for i, a in enumerate((.15, -.25, .4, -.1)): kb.cyl(S, .055, .8, CX - .15 + i * .1, .52 + (i % 2) * .09, .5 + (i - 1.5) * .05, M('log'), verts=9, axis='x', ry=a)
for i in range(7):
    x = CX - .42 + i * .14; h = (.3, .42, .5, .6, .46, .4, .28)[i]; prof = ((0, .6), (.2, 1), (.45, .8), (.72, .42), (.9, .15), (1, .01)); V, F = [], []
    for t, q in prof:
        for a in range(6): c = math.radians(a * 60); V.append((x + .05 * math.sin(i * 2 + t * 3) * t + math.cos(c) * .075 * q, .54 + h * t, .5 + math.sin(c) * .06 * q))
    for k in range(5):
        for a in range(6): F.append((k * 6 + a, k * 6 + (a + 1) % 6, k * 6 + 6 + (a + 1) % 6, k * 6 + 6 + a))
    mesh('hearth', V, F, 'fire')
vase(CX - 1.2, 1.57, .85, 'greyglass', .06, .14); vase(CX + 1.1, 1.57, .85, 'bronze', .07, .16)
# --- curtains: folds, full height, on both sides of the tall windows ---
def curtain(P, ax, at, a, b, y0, y1, k='curtain'):
    n = max(6, round((b - a) / .045)); V, F = [], []
    for i in range(n + 1):
        u = a + (b - a) * i / n; w = .055 * math.sin(i * 1.25) + .012 * math.sin(i * .7)
        for y, q in ((y0, 1.15), (y1, .8)):
            for s in (-.004, .004): V.append((u, y, at + w * q + s) if ax == 'x' else (at + w * q + s, y, u))
    for i in range(n):
        p, q = i * 4, i * 4 + 4; F += [(p, q, q + 2, p + 2), (p + 1, p + 3, q + 3, q + 1), (p, p + 1, q + 1, q), (p + 2, q + 2, q + 3, p + 3)]
    mesh(P, V, F + [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)], k)
for a, b in ((.3, .85), (2.65, 3.2), (5.95, 6.5), (8.25, 9.0)): curtain(S, 'x', .52, a, b, .02, 7.1)
for a, b in ((.75, 1.3), (12.4, 12.95), (14.0, 14.5), (20.7, 21.3)): curtain(S, 'z', .3, a, b, .02, 7.1, 'sheer')
kb.cyl(S, .018, 9.6, 4.9, 7.13, .52, M('bronze'), verts=8, axis='x')
# --- the grand piano by the great window: its keys to the south ---
with Put(1.75, 0, 3.5, math.radians(12)):
    O = [(-.75, .62), (.75, .62), (.75, -.2), (.66, -.72), (.42, -1.12), (.1, -1.42), (-.3, -1.5), (-.62, -1.38), (-.75, -1.1)]
    n = len(O)
    for y0, y1, k, q in ((.62, .95, 'piano', 1), (.9, .952, 'brass', .92)): mesh(S, [(x * q, y, z * q) for y in (y0, y1 + (.004 if q < 1 else 0)) for x, z in O], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], k)
    T = Matrix.Translation(Vector(kb._g2b(-.75, .97, 0))) @ Matrix.Rotation(-math.radians(38), 4, 'Y') @ Matrix.Translation(-Vector(kb._g2b(-.75, .97, 0)))
    lid = [p for p in O if p[1] < .4]; lid = [(.75, .3), *lid, (-.75, .3)]; m = len(lid); o = mesh(S, [(x, y, z) for y in (.96, .985) for x, z in lid], [tuple(range(m)), tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], 'piano'); o.data.transform(T)
    bar(S, (.6, .95, -.35), (.33, 1.79, -.35), .025, 'piano'); slab(S, -.75, .75, .62, .72, .62, .86, 'piano'); slab(S, -.66, .66, .72, .74, .63, .8, 'ivory')
    for i in range(36):
        if i % 7 not in (2, 6): slab(S, -.64 + i * .0365, -.625 + i * .0365, .74, .75, .63, .72, 'black')
    for a in (-1, 1): slab(S, *sorted((a * .75, a * .67)), .62, .78, .62, .87, 'piano')
    slab(S, -.4, .4, .98, 1.2, .2, .215, 'piano')
    for x, z in ((-.62, .5), (.62, .5), (-.2, -1.2)): turned(S, ((.03, 0), (.04, .06), (.045, .4), (.07, .62)), x, z, 'piano', 12)
    slab(S, -.03, .03, .1, .62, .35, .39, 'piano'); pad(S, -.38, .38, .42, .5, 1.12, 1.48, 'black', .03)
    for a in (-1, 1):
        for b in (1.16, 1.44): slab(S, a * .34 - .02, a * .34 + .02, 0, .43, b - .02, b + .02, 'piano')
# --- the hearth's seating: two sofas facing each other, two cognac chairs, the low table ---
rug(2.7, 7.6, 3.1, 8.3, 'rug'); sofa(6.95, 4.9, math.radians(-90), 2.6, ((-.85, 'rustpillow'), (.8, 'sagepillow'))); sofa(5.0, 7.75, math.pi, 2.6, ((.8, 'linenpillow'),)); club(3.0, 4.7, math.radians(80)); club(3.05, 6.1, math.radians(95))
table(5.0, 5.4, 0, 1.5, 1.0, .4); vase(4.7, .4, 5.3, 'leafglass'); vase(5.15, .4, 5.5, 'leafglass', .08, .22); stoolround(3.35, 7.55); stoolround(7.3, 7.0, .2, .5, 'wicker')
plant(2.55, 1.2, 1.35); plant(6.65, 1.2, 1.1); lampstand(9.45, 1.1)
# --- the glazed corner: two sofas side by side to the north, the long one to the east, two round chairs, the square table, a rug ---
rug(2.0, 8.6, 14.6, 20.4, 'rugleaf'); sofa(3.7, 14.9, 0, 2.6, ((-.8, 'rustpillow'), (0, 'linenpillow'), (.85, 'rustpillow'))); sofa(7.0, 14.9, 0, 2.6, ((-.6, 'rustpillow'), (.85, 'rustpillow'))); sofa(8.35, 18.0, math.radians(-90), 3.0)
table(5.0, 17.3, 0, 1.35, 1.35, .42); vase(4.95, .42, 17.25, 'greyglass', .13, .34); table(5.35, 14.8, 0, .5, .5, .5, 'walnut')
turned(S, ((.09, .5), (.12, .58), (.07, .68), (.05, .7), (.001, .7)), 5.35, 14.8, 'ivory', 16)
for i in range(16): a = i * 2.4; r = .04 + .11 * ((i * 7) % 10) / 10; kb.box(S, .09, .09, .09, 5.35 + math.cos(a) * r, .8 + .16 * ((i * 3) % 7) / 7, 14.8 + math.sin(a) * r, M('ivory'), ry=a, rx=.6)
for x, z, w in ((2.75, 17.2, 90), (3.1, 18.8, 60)):
    with Put(x, 0, z, math.radians(w)):
        n, V, F = 28, [], []
        for s in (0, 1):
            for r in range(5):
                for i in range(n): a = 2 * math.pi * i / n; t = r / 4; h = .4 + .4 * (max(0, .5 - .5 * math.sin(a)) ** 1.2); q = .3 + .13 * math.sin(t * 1.5) - s * .06; V.append((math.cos(a) * q, .06 + (h - .06) * t + s * .01, math.sin(a) * q))
        for r in range(4):
            for i in range(n): q = (r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i); F += [q, tuple(5 * n + k for k in reversed(q))]
        for i in range(n): F += [(4 * n + i, 4 * n + (i + 1) % n, 9 * n + (i + 1) % n, 9 * n + i), (i, 5 * n + i, 5 * n + (i + 1) % n, (i + 1) % n)]
        mesh(S, V, F, 'sage'); turned(S, ((.3, .24), (.33, .3), (.33, .4), (.29, .45), (.001, .455)), 0, .02, 'sage', 24)
# --- dining for 14 under the library ---
DX, DZ = 12.3, 4.75
slab(S, DX - .6, DX + .6, .7, .75, DZ - 2.45, DZ + 2.45, 'walnut')
for z in (-1.7, 0, 1.7): slab(S, DX - .35, DX + .35, 0, .03, DZ + z - .2, DZ + z + .2, 'walnut'); slab(S, DX - .06, DX + .06, .03, .7, DZ + z - .14, DZ + z + .14, 'walnut')
for i in range(6): z = DZ - 2.0 + i * .8; chair(S, DX - .78, z, math.radians(90)); chair(S, DX + .78, z, math.radians(-90))
chair(S, DX, DZ - 2.68, 0); chair(S, DX, DZ + 2.68, math.pi)
for z in (-1.3, 0, 1.2): vase(DX, .75, DZ + z, 'greyglass' if z else 'ivory', .07, .16)
for z in (-1.4, 0, 1.4): cyl(S, .006, 2.05, 3.4, DX, DZ + z, 'bronze', 6); turned(S, ((.02, 2.08), (.16, 1.95), (.19, 1.82), (.18, 1.82), (.15, 1.94), (.001, 2.04)), DX, DZ + z, 'bronze', 20); cyl(S, .05, 1.86, 1.94, DX, DZ + z, 'bulb', 10)
# --- bookcases on both levels, facing the salon; the books in fours to a row ---
BOOK = ('bookred', 'bookblue', 'bookgreen', 'booktan', 'bookgrey', 'bookcream', 'booktan', 'bookcream')
def bookcase(P, y, h, z0, z1, x=14.55, deep=.36, low=.78):
    n = max(1, round((z1 - z0) / .98)); w = (z1 - z0) / n
    slab(P, x + deep - .02, x + deep, y, y + h, z0, z1, 'walnut'); slab(P, x - .03, x + deep, y, y + .09, z0, z1, 'walnut'); slab(P, x - .04, x + deep, y + h - .12, y + h, z0, z1, 'walnut'); slab(P, x - .05, x + deep, y + low, y + low + .04, z0, z1, 'walnut')
    for i in range(n + 1): slab(P, x - .02, x + deep - .02, y + .09, y + h - .12, z0 + i * w - .025, z0 + i * w + .025, 'walnut')
    for i in range(n):
        for a in (0, .5): slab(P, x - .015, x + .01, y + .11, y + low - .02, z0 + (i + a) * w + .03, z0 + (i + a + .5) * w - .03, 'walnut'); slab(P, x - .035, x - .015, y + low - .2, y + low - .08, z0 + (i + .5) * w + (.05 if a else -.06), z0 + (i + .5) * w + (.06 if a else -.05), 'brass')
        rows = int((h - low - .2) / .36); g = (h - low - .16) / rows
        for r in range(rows):
            yy = y + low + .04 + r * g; r and slab(P, x + .01, x + deep - .02, yy - .025, yy, z0 + i * w + .025, z0 + (i + 1) * w - .025, 'walnut'); u = z0 + i * w + .035; k = i * 11 + r * 5
            while u < z0 + (i + 1) * w - .1:
                if k % 9 == 7: u += .09; k += 1; continue
                bw = .07 + (k * 7 % 5) * .022; bh = g - .06 - (k * 5 % 4) * .025; slab(P, x + .05 + (k * 3 % 3) * .012, x + deep - .06, yy, yy + bh, u, min(u + bw, z0 + (i + 1) * w - .04), BOOK[k % 8]); u += bw + .003; k += 1
bookcase(S, 0, 3.36, .75, 8.55); bookcase(L, 3.8, 3.36, .75, 6.6); bookcase(L, 3.8, 3.36, 8.4, 9.3)
# --- the north wall inside: plaster behind the paintings, both levels, three paintings ---
slab(S, 10.55, 14.95, 0, 3.4, .2, .3, 'plaster'); slab(L, 10.55, 14.95, 3.8, 7.18, .2, .3, 'plaster')
def painting(P, x, y, w, h, k):
    slab(P, x - w / 2, x + w / 2, y - h / 2, y + h / 2, .3, .335, 'walnut'); slab(P, x - w / 2 + .04, x + w / 2 - .04, y - h / 2 + .04, y + h / 2 - .04, .335, .34, 'ivory'); slab(P, x - w / 2 + .12, x + w / 2 - .12, y - h / 2 + .12, y + h / 2 - .12, .34, .343, k)
painting(S, 11.4, 1.75, .95, 1.5, 'art1'); painting(S, 13.5, 1.75, .95, 1.5, 'art2'); painting(L, 11.6, 5.55, .95, 1.5, 'art2')
# --- the library's floor edge and its glass; the stair ---
def edge(z0, z1): slab(L, 9.86, 10.02, 3.36, 3.86, z0, z1, 'plaster')
edge(.3, 10.4)
def glassx(x, z0, z1, y=3.8): n = max(1, round((z1 - z0) / 1.4)); w = (z1 - z0) / n; [slab(L, x - .008, x + .008, y + .02, y + 1.08, z0 + i * w + .01, z0 + (i + 1) * w - .01, 'glass') for i in range(n)]; slab(L, x - .025, x + .025, y + 1.08, y + 1.12, z0, z1, 'steel'); slab(L, x - .03, x + .03, y, y + .1, z0, z1, 'steel')
def glassz(z, x0, x1, y=3.8): n = max(1, round((x1 - x0) / 1.4)); w = (x1 - x0) / n; [slab(L, x0 + i * w + .01, x0 + (i + 1) * w - .01, y + .02, y + 1.08, z - .008, z + .008, 'glass') for i in range(n)]; slab(L, x0, x1, y + 1.08, y + 1.12, z - .025, z + .025, 'steel'); slab(L, x0, x1, y, y + .1, z - .03, z + .03, 'steel')
glassx(10.02, .35, 10.38); glassz(10.38, 10.02, 12.05); glassx(14.2, 13.4, 16.4)
# 22 risers of 0.1727, 300 degrees round (11.8, 12.4), inner edge 0.55, outer 1.9; it arrives at the library's floor on the east side
SX, SZ, RI, RO, N, H = 11.8, 12.4, .55, 1.9, 22, 3.8
A1 = -25; TURN = 300                                             # degrees where the last tread ends (0 = +x, 90 = +z); it winds up anticlockwise seen from above
def at(a, r, y): c = math.radians(a); return (SX + math.cos(c) * r, y, SZ + math.sin(c) * r)
step = TURN / (N - 1)
def ang(i): return A1 + TURN - i * step                          # i treads up from the foot
for i in range(N - 1):
    y = (i + 1) * H / N; V, F = [], []; m = 4
    for t in range(m + 1):
        a = ang(i) - step * 1.06 * t / m
        for r in (RI, RO): V += [at(a, r, y - .055), at(a, r, y)]
    for t in range(m): p = t * 4; F += [(p, p + 4, p + 6, p + 2), (p + 1, p + 3, p + 7, p + 5), (p, p + 1, p + 5, p + 4), (p + 2, p + 6, p + 7, p + 3)]
    mesh(R, V, F + [(0, 2, 3, 1), (m * 4, m * 4 + 1, m * 4 + 3, m * 4 + 2)], 'tread')
def ribbon(r, w, y0, y1, k, a0=0, a1=1, n=60):
    """A band winding up with the stair at radius r: from y0 to y1 over its own line."""
    V, F = [], []
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n; a = A1 + TURN - TURN * t; y = H * (t * (N - 1) + .5) / N
        for rr in (r, r + w): V += [at(a, rr, y + y0), at(a, rr, y + y1)]
    for i in range(n): p = i * 4; F += [(p, p + 4, p + 6, p + 2), (p + 1, p + 3, p + 7, p + 5), (p, p + 1, p + 5, p + 4), (p + 2, p + 6, p + 7, p + 3)]
    mesh(R, V, F + [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)], k)
for r, w in ((RO, .05), (RI - .05, .05)): ribbon(r, w, -.3, .16, 'plaster'); ribbon(r + .018, .012, .16, 1.02, 'glass'); ribbon(r, .05, 1.02, 1.06, 'steel')
# (the landing between the stair's head and the library's floor)
a = A1; P0, P1 = at(a, RI - .05, 3.8), at(a, RO + .05, 3.8); V = [(P0[0], 3.5, P0[2]), (P1[0], 3.5, P1[2]), (14.25, 3.5, 11.0), (14.25, 3.5, 10.36), (12.05, 3.5, 10.36)]; V += [(x, 3.8, z) for x, _, z in V]
mesh(L, V, [(0, 1, 2, 3, 4), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)], 'plaster')
glassx(14.2, 11.05, 13.4)
# --- the kitchen: the island with four stools, the run behind it, tall units, the wall to the scullery ---
slab(S, 10.6, 10.76, 0, 3.4, 16.4, 16.6, 'plaster')
slab(S, 12.2, 13.35, 0, .1, 17.35, 20.65, 'black'); slab(S, 12.15, 13.4, .1, .87, 17.3, 20.7, 'walnut'); slab(S, 11.8, 13.45, .87, .93, 17.2, 20.8, 'arabescato'); slab(S, 11.8, 13.45, 0, .87, 20.74, 20.8, 'arabescato')
slab(S, 12.75, 13.3, .93, .938, 18.6, 19.5, 'black')
for i in range(22): slab(S, 12.13, 12.15, .12, .85, 17.34 + i * .152, 17.42 + i * .152, 'walnut')
for i in range(4):
    z = 17.75 + i * .82
    with Put(11.55, 0, z, math.radians(90)):
        for a in (-1, 1):
            for b in (-1, 1): bar(S, (a * .2, 0, b * .2), (a * .15, .64, b * .15), .022, 'black')
        for a in (-1, 1): slab(S, -.18, .18, .22, .24, a * .18 - .01, a * .18 + .01, 'black')
        turned(S, ((.17, .63), (.2, .65), (.205, .69), (.18, .71), (.001, .705)), 0, 0, 'cognac', 20)
        V, F = [], []
        for i2 in range(13):
            a = math.radians(200 + i2 * 140 / 12); q = math.sin(math.radians(i2 * 15))
            for r, y in ((.205, .68), (.225, .74 + .2 * q), (.195, .74 + .2 * q), (.18, .7)): V.append((math.cos(a) * r, y, math.sin(a) * r))
        for i2 in range(12):
            for k in range(4): F.append((i2 * 4 + k, i2 * 4 + (k + 1) % 4, i2 * 4 + 4 + (k + 1) % 4, i2 * 4 + 4 + k))
        mesh(S, V, F + [(0, 1, 2, 3), (48, 49, 50, 51)], 'cognac')
KX = 15.0                                                        # the run's front; its back wall at 15.65
slab(S, 15.65, 15.8, 0, 3.4, 16.5, 21.0, 'plaster'); slab(S, KX + .06, 15.65, 0, .1, 17.9, 21.0, 'black'); slab(S, KX, 15.65, .1, .88, 17.9, 21.0, 'oakfront'); slab(S, KX - .03, 15.65, .88, .92, 17.9, 21.0, 'arabescato'); slab(S, 15.63, 15.65, .92, 1.5, 17.9, 21.0, 'arabescato')
for i in range(5): slab(S, KX - .02, KX, .12, .86, 17.91 + i * .62, 18.51 + i * .62, 'oakfront'); slab(S, KX - .045, KX - .02, .78, .8, 18.0 + i * .62, 18.42 + i * .62, 'bronze'); slab(S, 15.28, 15.3, 1.52, 2.5, 17.91 + i * .62, 18.51 + i * .62, 'oakfront')
slab(S, 15.3, 15.65, 1.5, 2.52, 17.9, 21.0, 'oakfront'); slab(S, 15.35, 15.6, 1.485, 1.5, 17.95, 20.95, 'downlight')
slab(S, KX + .08, KX + .56, .92, .927, 18.4, 19.2, 'black'); slab(S, KX + .12, KX + .5, .915, .922, 19.9, 20.5, 'steel'); tube(S, [(15.55, .92, 20.2), (15.55, 1.2, 20.2), (15.45, 1.27, 20.2), (15.32, 1.2, 20.2)], .012, 'bronze', 8)
slab(S, KX, 15.65, 0, 2.52, 16.55, 17.9, 'steel')               # the big fridge: two doors
for z in (16.56, 17.23): slab(S, KX - .03, KX, .12, 2.5, z, z + .66, 'steel')
for z in (17.17, 17.28): slab(S, KX - .07, KX - .03, .9, 1.9, z - .012, z + .012, 'black')
slab(S, 15.2, 15.5, .92, 1.3, 17.98, 18.3, 'steel'); slab(S, 15.19, 15.2, 1.08, 1.26, 18.0, 18.28, 'black'); cyl(S, .02, 1.02, 1.08, 15.12, 18.14, 'steel', 8); slab(S, 15.1, 15.22, 1.07, 1.1, 18.11, 18.17, 'steel')   # espresso: its cup goes under the spout
for i, (k, q) in enumerate((('arabescato', .07), ('ivory', .06), ('booktan', .065))): cyl(S, q, .92, 1.1 + i * .03, 15.5, 19.35 + i * .17, k, 14)
for z in (17.9, 19.0, 20.1): cyl(S, .005, 2.0, 3.4, 12.6, z, 'bronze', 6); cyl(S, .11, 1.8, 2.0, 12.6, z, 'greyglass', 16, r2=.05); cyl(S, .035, 1.84, 1.9, 12.6, z, 'bulb', 10)
# --- the wine room: glass on two sides, racks to the ceiling, bottles lying ---
WX0, WX1, WZ0, WZ1 = 19.6, 23.2, 18.4, 21.65
for a, b in ((WZ0, 19.4), (20.3, WZ1)): slab(S, WX0 - .01, WX0 + .01, .05, 3.35, a, b, 'glass')
slab(S, WX0 - .01, WX0 + .01, 2.2, 3.35, 19.4, 20.3, 'glass'); slab(S, WX0, WX1, .05, 3.35, WZ0 - .01, WZ0 + .01, 'glass')
for y in (0, 3.35): slab(S, WX0 - .03, WX0 + .03, y, y + .05, WZ0, WZ1, 'black'); slab(S, WX0, WX1, y, y + .05, WZ0 - .03, WZ0 + .03, 'black')
for z in (WZ0, 19.4, 20.3, WZ1 - .03): slab(S, WX0 - .025, WX0 + .025, 0, 3.4, z - .02, z + .02, 'black')
slab(S, WX1, WX1 + .1, 0, 3.4, WZ0, WZ1, 'plaster')
for i in range(8): slab(S, WX1 - .36, WX1, 0, 3.1, WZ0 + .1 + i * .42, WZ0 + .13 + i * .42, 'walnut')
for r in range(11): slab(S, WX1 - .36, WX1, .1 + r * .28, .115 + r * .28, WZ0 + .1, WZ0 + 3.07, 'walnut')
for i in range(7):
    for r in range(10):
        for k in range(3):
            if (i * 5 + r * 3 + k) % 6: kb.cyl(S, .038, .22, WX1 - .16, .155 + r * .28, WZ0 + .2 + i * .42 + k * .11, M('bottle'), verts=8, axis='x'); kb.cyl(S, .014, .09, WX1 - .31, .155 + r * .28, WZ0 + .2 + i * .42 + k * .11, M('bookred' if k else 'bronze'), verts=6, axis='x')
table(21.0, 20.0, 0, .9, .6, .92, 'walnut', 'bronze')
out('salon', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; z = (1100, 760)
    look(d + '/sal-a.png', (-7, 9, 21), (7, .8, 7.5), 30, size=z); look(d + '/sal-b.png', (1.2, 1.9, 19.5), (12, 2.6, 9), 22, size=z); look(d + '/sal-c.png', (9.0, 2.3, 13.6), (15, 1.0, 19), 24, size=z)
