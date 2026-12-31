# The way up to the platform inside the hall, what stands still of it (for inside.py, which bakes it with the room): stair, escalator's body, landing, signs' frames.
import math
from way import *
def build(K):
    mesh, box, turned, flat, TK, SW, rows, rn = (K[k] for k in ('mesh', 'box', 'turned', 'flat', 'TK', 'SW', 'courses', 'rn')); X0, X1, HEAD, FOOT, B0 = UP['x0'], UP['x1'], UP['head'], UP['foot'], UP['base']; EX, W = E['x'], P['deep'] - .36; LX, LZ = UP['land']['x0'], UP['land']['z0']
    def band(what, x0, x1, pts, lo, hi, floor=None):   # a band along pts [(z, y)], from y + lo (not under `floor`) to y + hi
        v = []
        if floor is not None: pts = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(pts, pts[1:]) for m in [max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / .4))] for t in [i / m for i in range(m)]] + [pts[-1]]   # (where it runs into the floor it has to follow both)
        for z, y in pts:
            a = y + lo if floor is None else max(floor, y + lo); b = max(a + .002, y + hi); v += [(x0, a, z), (x1, a, z), (x1, b, z), (x0, b, z)]
        n = len(pts); f = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n - 1) for j in range(4)] + [(0, 1, 2, 3), tuple(4 * n - 4 + j for j in (3, 2, 1, 0))]; return mesh(what, v, f)
    # --- the stair: terrazzo steps with a brass edge, a bronze string on either side, travertine beneath
    z, y = FOOT, FY
    for i in range(1, UP['risers']):
        y += R; d = UP['rest'] if i == UP['n1'] else UP['tread']; box('terrazzo', X0, X1, y - R - (.0 if i > 1 else -.004), y, z - d, z, 0); mesh('brass', [(X0 + .1, y + .004, z - .03), (X1 - .1, y + .004, z - .03), (X1 - .1, y + .004, z - .09), (X0 + .1, y + .004, z - .09)], [(0, 1, 2, 3)], light='small'); z -= d
    box('terrazzo', X0, X1, PL - R, PL - .004, HEAD - .2, HEAD, 0)
    band('bronze', X0 - .12, X0, [(FOOT + .12, FY + .1)] + STAIR, -.95, .14, FY); band('bronze', X1, W - .055, [(FOOT + .12, FY + .1)] + STAIR, -.1, .3, FY)
    under = [(B0 + .06, MID), (Z2, MID), (HEAD - .1, PL - R)]; band('travertine', X0, W - .055, under, -.95, -.5)
    for x in (X0 - .06, W - .19):   # rails at 0.9 m, level on for a step at both ends
        band('bronze', x - .045, x + .045, [(FOOT + .5, FY + R)] + STAIR + [(HEAD - .5, PL)], 1.4, 1.49)
        for z, y in [(FOOT + .4, FY + R)] + [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b, n in ((STAIR[0], STAIR[1], 4), (STAIR[2], STAIR[3], 4)) for t in [(i + .5) / n for i in range(n)]]:
            if x < 27: box('bronze', x - .03, x + .03, max(FY, y - .3), y + 1.41, z - .03, z + .03, .008)
            else: box('bronze', x - .02, W - .05, y + 1.38, y + 1.42, z - .02, z + .02, .006)
    # --- the escalator's body: skirts beside the steps, decks, bronze sides, comb plates
    L = [line(s) for s in stops(-.95, LEN + .95)]
    def cladding(s):   # brushed bronze plates of 1.2 m with a dark joint between, in three rows along the slope
        n = round((LEN + 1.9) / 1.92); a = [-.95 + (LEN + 1.9) * i / n for i in range(n + 1)]; knots = stops(-.95, LEN + .95)
        for u, w in zip(a, a[1:]):
            pts = [line(k) for k in [u + .012] + [k for k in knots if u + .05 < k < w - .05] + [w - .012]]
            for lo, hi in ((-1.55, -.99), (-.965, .19), (.215, .46)):
                if max(p[1] for p in pts) + hi > FY + .06: band('bronze', *sorted((EX + s * (E['side'] - .012), EX + s * E['side'])), pts, lo, hi, FY)
    for s in (-1, 1):
        q = lambda a, b: sorted((EX + s * a, EX + s * b)); band('bronze', *q(E['half'] + .015, E['half'] + .05), L, -.42, .46, FY - .02); band('bronze', *q(E['half'] + .015, E['side']), L, .46, .52); band('black', *q(E['side'] - .05, E['side'] - .012), L, -1.55, .46, FY); cladding(s)
        for o in (.2, -.98): band('brass', *q(E['side'] - .01, E['side'] + .012), [p for p in L if p[1] + o > FY + .05], o, o + .05)
        for (z, y), d in ((L[0], 1), (L[-1], -1)): box('bronze', *q(E['half'] + .016, E['side']), max(FY, y - 1.55), y + .52, *sorted((z + d * .002, z + d * .02)), .004)   # (its ends closed)
    band('bronze', EX - E['side'] + .06, EX + E['side'] - .06, [p for p in L if p[1] - 1.55 > FY + .1], -1.55, -1.5)
    for y, a, d in ((FY, COMB, 1), (PL, HEAD, -1)):
        h = E['half'] + .01; box('bronze', EX - h, EX + h, y - .02, y + .014, *sorted((a + d * .26, a + d * E['plate'])), .004); box('brass', EX - h, EX + h, y - .02, y + .012, *sorted((a, a + d * .25)), .004)
        for i in range(24): x = EX - h + 2 * h * (i + .5) / 24; mesh('black', [(x - .008, y + .0165, a + d * .34), (x + .008, y + .0165, a + d * .34), (x + .008, y + .0165, a + d * (E['plate'] - .1)), (x - .008, y + .0165, a + d * (E['plate'] - .1))], [(0, 1, 2, 3)], light='small')
    # --- the closed foot beneath both: travertine in the walls' courses, cut along the slope, a bronze foot
    XW = EX - E['side'] + .03
    low = lambda z: next(((y0 + (y1 - y0) * (z0 - z) / (z0 - z1)) for (z0, y0), (z1, y1) in zip(L, L[1:]) if z1 <= z <= z0), FY) - 1.5
    zend = B0
    while low(zend) > FY + .3: zend += .02
    def cut(a, b, c, d, f):   # the part of a slab under the line f
        q = [(a, c), (b, c), (b, d), (a, d)]; out = []
        for i in range(4):
            p, r = q[i], q[(i + 1) % 4]; u, v = f(p[0]) - p[1], f(r[0]) - r[1]
            if u >= 0: out.append(p)
            if (u >= 0) != (v >= 0): t = u / (u - v); out.append((p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t))
        return out
    def wall(axis, at, face, a0, a1, f):
        n = max(1, round((a1 - a0) / SW)); w = (a1 - a0) / n; j = .008
        for r, (c, d) in enumerate(rows(FY + .3, max(f(a0), f(a1)))):
            for i in range(-1 if r % 2 else 0, n):
                a, b = max(a0, a0 + (i + .5 * (r % 2)) * w) + j, min(a1, a0 + (i + 1 + .5 * (r % 2)) * w) - j
                if b - a < .1: continue
                q = cut(a, b, c + j, d - j, f); m = len(q)
                if m < 3 or max(p[1] for p in q) - c < .06: continue
                K['stone'](axis, at, face, q)
    wall('z', XW, -1, B0, zend, low); wall('x', B0, -1, XW, W - .055, lambda x: 4.62 if x < EX + E['side'] else MID - .94)
    mesh('black', [(XW + .01, FY, B0 + .01), (XW + .01, FY, zend), (XW + .01, low(B0), B0 + .01)], [(0, 1, 2)], light='small'); mesh('black', [(XW, FY, B0 + .01), (W, FY, B0 + .01), (W, MID - .6, B0 + .01), (XW, MID - .2, B0 + .01)], [(0, 1, 2, 3)], light='small')
    box('bronze', XW - .08, XW, FY, FY + .3, B0 - .08, zend + .6, .02); box('bronze', XW, W - .055, FY, FY + .3, B0 - .08, B0, .02)
    # --- the landing: terrazzo, oak slats with lamps beneath, bronze edges and rails, one post
    flat('terrazzo', PL + .002, [(LZ + .08, LX + .08, W + .3), (HEAD - .2, LX + .08, W + .3)])
    box('steel', P['deep'] - .06, P['line']['side'][0] + .16, PL - .02, PL + .012, -P['len'] / 2 + .3, P['bow']['z'], .01)   # (the sill the glass wall stands on, out to the paving: there the bare deck lay open as a blue line)
    z0, z1 = LZ + .1, HEAD - .22; n = round((z1 - z0) / .123)
    for i in range(n): z = z0 + (z1 - z0) * (i + .5) / n; K['slat'](LX + .1, W - .06, PL - .56, PL - .44, z - .043, z + .043)
    box('black', LX + .1, W - .06, PL - .43, PL - .41, z0, z1, 0)
    K['rim'](LX, W - .06, LZ, LZ + .08, '+z'); K['rim'](LX, LX + .08, LZ + .08, HEAD - .1, '+x'); box('bronze', X0, W - .06, PL - .6, PL - R - .01, HEAD - .2, HEAD - .13, .01)
    for q, by in (((LX, W - .1, PL + 1.67, PL + 1.75, LZ, LZ + .09), (0., .6)), ((LX, LX + .09, PL + 1.67, PL + 1.75, LZ + .1, HEAD - .1), (.6, 0.))): o = box('bronze', *q, .02); o['how'], o['by'] = 'small', by
    for x, z in [(LX + (W - .14 - LX) * i / 5, LZ + .045) for i in range(6)] + [(LX + .045, LZ + (HEAD - .16 - LZ) * i / 4) for i in range(1, 5)]: o = box('bronze', x - .03, x + .03, PL, PL + 1.68, z - .03, z + .03, .008); o['how'], o['by'] = 'small', (0., .6) if z < LZ + .1 else (.6, 0.)
    turned('bronze', LX + .45, LZ + .45, [(.46, FY), (.46, FY + .2), (.36, FY + .26), (.36, PL - .75), (.44, PL - .7), (.44, PL - .58)], 28)
    lamps = [(x, z) for x in (25.9, 28.2) for z in (-11.0, -8.0)]
    for x, z in lamps: turned('bronze', x, z, [(.2, PL - .6), (.2, PL - .5)], 20); turned('lamp', x, z, [(.16, PL - .604), (.16, PL - .59)], 20)
    # --- the frames of the signs, each with a line of light: TRAINS over the foot (and along the escalator's side), the way out at the head
    S = UP['sign']; ym = (S['y0'] + S['y1']) / 2
    for x in (S['x0'], S['x1']): turned('bronze', x, S['z'], [(.2, FY), (.2, FY + .06), (.085, FY + .09), (.085, S['y1'] + .1), (.05, S['y1'] + .14)], 20)
    box('bronze', S['x0'] + .08, S['x1'] - .08, S['y0'], S['y1'], S['z'] - .06, S['z'] + .06, .02); K['tube'](S['x0'] + .3, S['x1'] - .3, S['y0'], S['z'], .042)
    box('bronze', S['x0'] - .06, S['x0'] + .06, S['y0'], S['y1'], S['z'] - 2.7, S['z'] - .07, .02)
    y0 = PL + 3.9; zs = HEAD - .45
    for x in (X0 - .06, W - .19): box('bronze', x - .06, x + .06, PL, y0 + .8, zs - .06, zs + .06, .02)
    box('bronze', X0, W - .25, y0, y0 + .8, zs - .1, zs + .1, .03); K['tube'](X0 + .3, W - .55, y0, zs, .06)
    return [((x, PL - .64, z), 26) for x, z in lamps] + [((x, S['y0'] - .1, S['z']), 38) for x in (24.05, 27.85)] + [((x, y0 - .1, zs), 26) for x in (26.6, 29.1)]
