# The old corner of LA Station's hall, made like the rest of it (for inside.py, which bakes it with the room): the footbridge's mezzanine and the gallery along the
# north wall, the stair down from it, the two ticket machines, the boards' frames, the oak ceiling beneath the roof's service bay. Where the way runs: js/labridge.js laBridgePlan.
import math
from way import *
MZ = dict(x0=.3, x1=6.4, z0=-25.3, z1=-13.6); SZ, SW2, TR, NA, NB_, REST = -16.1, 1.92 / 2, .448, 15, 16, 3.0   # (the same numbers as laBridgePlan's M and S2)
XA = MZ['x1'] + NA * TR; XB = XA + REST; XF = XB + NB_ * TR; YL = PL - NA * R   # head and foot of the flights, the landing between
GZ = -17.3   # the gallery's edge
MACHINES = (13.8, 16.8); MACHZ = -24.4
def stairline(): return [(MZ['x1'], PL), (XA, YL), (XB, YL), (XF - TR, FY + R)]   # its steps' front edges (x, y)
def build(K):
    mesh, box, turned, flat, top, P = (K[k] for k in ('mesh', 'box', 'turned', 'flat', 'top', 'P')); W = P['deep'] - .36
    def band(what, z0, z1, pts, lo, hi):   # a band along pts [(x, y)]
        pts = sorted({*pts} | {(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(pts, pts[1:]) for e in (lo, hi) if a[1] != b[1] for t in [(FY - e - a[1]) / (b[1] - a[1])] if 0 < t < 1})   # (where its edge meets the floor it has a corner: drawn straight on to the foot, it left the steps' undersides bare)
        v = [q for x, y in pts for q in ((x, max(FY, y + lo), z0), (x, max(FY, y + lo), z1), (x, max(FY + .002, y + hi), z1), (x, max(FY + .002, y + hi), z0))]; n = len(pts)
        return mesh(what, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n - 1) for j in range(4)] + [(0, 1, 2, 3), tuple(4 * n - 4 + j for j in (3, 2, 1, 0))])
    # --- floors up there: terrazzo to the edges
    flat('terrazzo', PL + .002, [(MZ['z0'] + .06, .36, MZ['x1'] - .06), (MZ['z1'] - .06, .36, MZ['x1'] - .06)]); flat('terrazzo', PL + .002, [(MZ['z0'] + .06, MZ['x1'] - .06, P['deep']), (GZ - .04, MZ['x1'] - .06, P['deep'])])
    # --- the mezzanine: oak slats beneath, bronze edges, two posts in sleeves as the gallery's
    z0, z1 = MZ['z0'], MZ['z1'] - .1; n = round((z1 - z0) / .123)
    for i in range(n): z = z0 + (z1 - z0) * (i + .5) / n; K['slat'](.36, MZ['x1'] - .1, PL - .56, PL - .44, z - .043, z + .043)
    box('black', .36, MZ['x1'] - .1, PL - .43, PL - .41, z0, z1, 0)
    K['rim'](.36, MZ['x1'] + .02, MZ['z1'] - .06, MZ['z1'] + .02, '-z'); K['rim'](MZ['x1'] - .06, MZ['x1'] + .02, GZ + .041, MZ['z1'] - .06, '-x')
    for x in (.95, 6.0): turned('bronze', x, MZ['z1'] - .4, [(.46, FY), (.46, FY + .2), (.36, FY + .26), (.36, PL - .75), (.44, PL - .7), (.44, PL - .58)], 28)
    # --- its stair: closed steps of terrazzo with a brass edge, bronze strings, pale plaster beneath, one post under the landing
    x, y = MZ['x1'], PL
    for i in range(1, NA + NB_):
        y -= R; d = TR + REST if i == NA else TR; box('terrazzo', x, x + d, y - R - .0, y, SZ - SW2, SZ + SW2, 0); mesh('brass', [(x + d - .09, y + .004, SZ - SW2 + .1), (x + d - .03, y + .004, SZ - SW2 + .1), (x + d - .03, y + .004, SZ + SW2 - .1), (x + d - .09, y + .004, SZ + SW2 - .1)], [(0, 1, 2, 3)], light='small'); x += d
    q = stairline(); run = [(q[0][0] + .01, PL)] + q[1:] + [(XF - .3, FY + R - .148 * R / TR)]
    for s in (-1, 1): band('bronze', *sorted((SZ + s * SW2, SZ + s * (SW2 + .11))), run, -.82, .12)
    band('plaster', SZ - SW2, SZ + SW2, run, -.7, -.565)
    turned('bronze', (XA + XB) / 2, SZ, [(.36, FY), (.36, FY + .2), (.25, FY + .25), (.25, YL - .8), (.36, YL - .74), (.36, YL - .6)], 24)
    rail = stairline()
    for s in (-1, 1):
        z = SZ + s * (SW2 + .055); band('bronze', z - .045, z + .045, rail + [(XF, FY + R)], 1.4, 1.49)['how'] = 'small'   # (rails take the light of what is beside them: where two meet, their hidden ends spread black over the corner)
        for x, y in [(XF - .07, FY)] + [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b, m in ((rail[0], rail[1], 4), (rail[1], rail[2], 2), (rail[2], rail[3], 4)) for t in [(i + .5) / m for i in range(m)]]: box('bronze', x - .03, x + .03, max(FY, y - .3), max(y, FY + (R if y == FY else 0)) + 1.41, z - .03, z + .03, .008)
    # --- rails round the open edges at 1.07 m (their glass: escalator.py)
    e_ = MZ['x1'] - .02
    for a, b in edges():
        (x0, z0), (x1, z1) = a, b; by = (-.6, 0.) if x0 == x1 else (0., -.6); q = (min(x0, x1) - .045, max(x0, x1) + .045, PL + 1.67, PL + 1.75, min(z0, z1) - .045, max(z0, z1) + .045); o = box('bronze', *q, .02); o['how'], o['by'] = 'small', by; l = math.hypot(x1 - x0, z1 - z0); m = max(1, round(l / 1.9))
        for i in range(m + 1):
            t = i / m
            if (x0, x1)[i == m] in (e_ - .092, e_ + .092) and i in (0, m): continue   # (the corner's post stands there)
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t; o = box('bronze', x - .03, x + .03, PL, PL + 1.68, z - .03, z + .03, .008); o['how'], o['by'] = 'small', by
    lamps = [(x, z) for x in (2.0, 4.8) for z in (-23.6, -20.0, -15.6)]
    for x, z in lamps: turned('bronze', x, z, [(.2, PL - .6), (.2, PL - .5)], 20); turned('lamp', x, z, [(.16, PL - .604), (.16, PL - .59)], 20)
    # --- two ticket machines (0.75 m wide, 1.75 m high) in a surround of travertine: steel, a black front, slots, a tray, a lamp over each. Their screens: js/lastationin.js
    F = MACHZ + .3; X0, X1 = MACHINES[0] - 1.05, MACHINES[1] + 1.05; b0 = P['len'] / -2 + .42
    box('travertine', X0, X1, FY + 3.12, FY + 3.42, b0, F + .06, .03, 2); [box('travertine', a, b, FY, FY + 3.11, b0, F + .06, .03, 2) for a, b in ((X0, X0 + .3), (X1 - .3, X1))]
    box('oak', X0 + .31, X1 - .31, FY, FY + 3.11, b0, b0 + .1, .01)
    for x in MACHINES:
        box('steel', x - .6, x + .6, FY + .14, FY + 2.8, b0 + .12, F - .03, .05, 3); box('black', x - .55, x + .55, FY, FY + .14, b0 + .12, F - .09, .01)
        box('black', x - .5, x + .5, FY + .98, FY + 2.62, F - .035, F - .008, .02, 2); box('lamp', x - .42, x + .42, FY + 2.665, FY + 2.735, F - .034, F - .015, .005)
        for a, b, c, d in ((x + .08, x + .28, 1.06, 1.1), (x - .4, x - .2, 1.06, 1.1), (x - .3, x + .3, .6, .82)): box('brass', a - .02, b + .02, FY + c - .02, FY + d + .02, F - .03, F - .002, .006); box('black', a, b, FY + c, FY + d, F - .012, F, .003)
        for i in range(12): u, w = x - .07 + .07 * (i % 3), FY + 1.2 + .08 * (i // 3); box('steel', u - .025, u + .025, w - .028, w + .028, F - .012, F + .004, .006)
    # --- the board of the next train beneath the gallery's edge, and the one over the machines
    box('bronze', 18.72, 23.88, PL - 2.05, PL - .55, GZ - .13, GZ + .005, .03); box('bronze', 13.75, 16.85, FY + 4.85, FY + 5.55, b0, b0 + .1, .02); K['tube'](14.0, 16.6, FY + 4.85, b0 + .05, .04)
    # --- beneath the service bay the roof has no glass: a ceiling of oak slats along the slope, dark felt behind, a bronze frame round it
    x0, x1, z0, z1 = 15.38, 26.96, -9.66, 11.36; n = 58; D = 1.47
    for i in range(n): z = z0 + (z1 - z0) * (i + .5) / n; y = top(z) - D; K['slat'](x0, x1, y - .14, y, z - .085, z + .085)
    m = 14; ys = [(z0 + (z1 - z0) * i / m) for i in range(m + 1)]
    def slope(what, xa, xb, lo, hi): v = [q for z in ys for q in ((xa, top(z) - lo, z), (xb, top(z) - lo, z), (xb, top(z) - hi, z), (xa, top(z) - hi, z))]; mesh(what, v, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(m) for j in range(4)] + [(0, 1, 2, 3), tuple(4 * m + j for j in (3, 2, 1, 0))])
    slope('black', x0, x1, D - .035, D - .02); slope('bronze', x0 - .12, x0 - .01, D + .16, D - .02); slope('bronze', x1 + .01, x1 + .12, D + .16, D - .02)
    for z in (z0 - .06, z1 + .06): box('bronze', x0 - .12, x1 + .12, top(z) - D - .16, top(z) - D + .02, z - .05, z + .05, .01)
    return [((x, PL - .64, z), 34) for x, z in lamps] + [((x, FY + 2.6, F + .12), 5) for x in MACHINES] + [((x, FY + 4.78, b0 + .2), 8) for x in (14.4, 16.2)]
def edges():
    e = MZ['x1'] - .02; return [((e, GZ - .02), (e, SZ - SW2 - .1)), ((e, SZ + SW2 + .1), (e, MZ['z1'] - .02)), ((.4, MZ['z1'] - .02), (e - .092, MZ['z1'] - .02)), ((e + .092, GZ - .02), (P['deep'] - .46, GZ - .02))]
