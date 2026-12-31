# The packing shed (10 x 8 m, 3.6 m to its eaves), its outside and its inside. After real small vegetable packing sheds: a steel building with ribbed panels and a white liner, a sliding
# door 2.4 x 2.4 m, a walk-in cooler 3 x 4 m of insulated panels with a sliding door, a barrel washer 0.84 m across and 1.9 m long, a roller conveyor, a stainless packing table with a bench
# scale, a triple sink, an egg bench with a candler, 40 x 30 x 22 cm crates. Sizes est., no data sheet was at hand.
# blender -b --python tools/blender/farm/packshed.py . x east, y up, z to its front.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
from inkit import _buf
reset()
green = M('paint', 'siding', 0x3f7352, .2, .5); trim = M('paint', 'trim', 0xe4e6e2, .1, .5); roofm = M('galvanised', 'roof', 0x4d555b, .55, .5); under = M('plywood', 'under', 0xc6a273, 0, .8)
post = M('galvanised', 'post', 0xaeb6ba, .8, .42); liner = M('plastic', 'liner', 0xe9ebe8, 0, .42); slab = M('concrete', 'slab', 0xaaa79c, 0, .62); panel = M('paint', 'panel', 0xeef0ef, .05, .38)
inox = M('machined', 'inox', 0xcfd5d8, .92, .26); inoxb = M('steel', 'brushed', 0xb9c0c4, .9, .36); zinc = M('galvanised', 'zinc', 0xaeb6ba, .85, .4); dark = M('steel', 'dark', 0x4a4f53, .8, .45)
black = M('plastic', 'black', 0x1c1e21, 0, .45); grey = M('plastic', 'grey', 0x8f979c, 0, .4); red = M('plastic', 'red', 0xb3261e, 0, .4); blue = M('plastic', 'blue', 0x1f5a9c, 0, .4); crate_ = M('plastic', 'crate', 0x2f7a4c, 0, .5)
motor = M('paint', 'motor', 0x2c5f94, .3, .45); wood = M('pine', 'pallet', 0xbd9a68, 0, .85); card = M('kraft', 'card', 0xb68d5c, 0, .9); pulp = M('kraft', 'pulp', 0xa9a69a, 0, 1); paper = M('kraft', 'paper', 0xece7d8, 0, .9); copper = M('brass', 'copper', 0xb8714a, .95, .3)
hose = M('rubber', 'hosered', 0x8e2a22, 0, .6); gum = M('rubber', 'gum', 0x15171a, 0, .8); ash = M('oak', 'handle', 0xb98d56, 0, .6); foam = M('rubber', 'foam', 0x5b6670, 0, .95)
glass = M('own', 'glass', 0xbcd0d6, 0, .08); lens = M('own', 'lens', 0xfff4e0, 0, .4); screen = M('own', 'screen', 0x16384a, 0, .25); shade = M('own', 'shade', 0x000000, 0, 1); crop = M('own', 'crop', 0xffffff, 0, .75); egg = M('own', 'egg', 0xc58a5e, 0, .55)
W, D, H, C, SL = 5.0, 4.0, 3.6, 3.3, .32; F = lambda y: FY + y; top = lambda z: F(H) + (D - abs(z)) * SL
DOOR = (-1.2, 1.2, 0, 2.4); FRONT = [DOOR, (-4.1, -2.5, 1.25, 2.25)]; BACK = [(.3, 1.9, 1.9, 2.6), (2.6, 4.2, 1.9, 2.6)]; WEST = [(1.2, 2.8, 1.75, 2.55)]; EAST = [(.2, 1.8, 1.75, 2.55)]
rnd = random.Random(5)
def rects(a0, a1, b0, b1, holes):
    A = sorted({a0, a1, *[q for h in holes for q in h[:2] if a0 < q < a1]})
    for x0, x1 in zip(A, A[1:]):
        y = b0
        for h in sorted([h for h in holes if h[0] <= x0 and h[1] >= x1], key=lambda h: h[2]):
            if h[2] > y + .001: yield x0, x1, y, h[2]
            y = h[3]
        if b1 > y + .001: yield x0, x1, y, b1
# what is in his way, by hand where parts' bounds would close a way: walls beside their openings, the cooler beside its door
def _w(along, pos, e, holes): return [(x0, x1, pos - .09, pos + .09) if along == 'x' else (pos - .09, pos + .09, x0, x1) for x0, x1, a, b in rects(-e, e, 0, .3, [h for h in holes if h[2] < .05])]
CX0, CX1, CZ0, CZ1, CH, CD = -4.72, -1.72, -3.78, .22, 2.6, (-1.4, -.4)   # the cooler, its door's opening along z
FIXED.update({'walls__c_front': _w('x', 3.93, 5, FRONT), 'walls__c_back': _w('x', -3.93, 5, []), 'walls__c_west': _w('z', -4.93, 4, []), 'walls__c_east': _w('z', 4.93, 4, []),
  'fit__cooler': [(CX0, CX1, CZ0, CZ0 + .1), (CX0, CX1, CZ1 - .1, CZ1), (CX0, CX0 + .1, CZ0, CZ1), (CX1 - .1, CX1, CZ0, CD[0]), (CX1 - .1, CX1, CD[1], CZ1)]})
for q in ('front', 'back', 'west', 'east'): FIXED['walls__c_lin_' + q] = []; FIXED['frame__' + q] = []
for q in ('walls__trim', 'walls__track', 'walls__lamp', 'fit__pipes', 'fit__conduit', 'fit__ctrack', 'fit__cooltrim'): FIXED[q] = []
FIXED['roof__gutter'] = [(x - .05, x + .05, z - .08, z + .08) for x in (-4.94, 4.94) for z in (-4.12, 4.12)]
# --- slab with a ramp, the trench drain before the wash line with its grating
box('frame__slab', slab, (10, FY, 8), (0, FY / 2, 0))
add('frame__slab', slab, [(-1.3, FY, D), (1.3, FY, D), (1.3, .004, D + .9), (-1.3, .004, D + .9), (-1.3, 0, D), (1.3, 0, D)], [[0, 3, 2, 1], [0, 4, 3], [1, 2, 5]], [[(0, 0), (0, .9), (2.6, .9), (2.6, 0)], [(0, 0), (0, .15), (.9, 0)], [(0, 0), (.9, 0), (0, .15)]])
box('fit__drain', dark, (6, .004, .2), (1.75, F(.002), -1.75)); [box('fit__drain', inoxb, (.022, .012, .2), (-1.22 + i * .0595, F(.008), -1.75)) for i in range(101)]; [box('fit__drain', inoxb, (6.02, .014, .018), (1.75, F(.008), z)) for z in (-1.85, -1.65)]
# --- walls: galvanised girts and posts, ribbed green panels, the white liner, trims, sashes
def wall(name, along, pos, out, holes):
    e = W if along == 'x' else D; P = (lambda a, y, d=0: (a, y, pos + out * d)) if along == 'x' else (lambda a, y, d=0: (pos + out * d, y, a)); S = (lambda l, h, d: (l, h, d)) if along == 'x' else (lambda l, h, d: (d, h, l))
    n = 5 if along == 'x' else 4; A = [-e + .08 + (2 * e - .16) * i / n for i in range(n + 1)] + [q for h in holes if h[2] < .05 for q in (h[0] - .05, h[1] + .05)]
    for a in A:
        if any(h[0] < a < h[1] for h in holes if h[2] < .05): continue
        for x0, x1, y0, y1 in rects(a - .001, a + .001, 0, H, [(h[0] - .06, h[1] + .06, h[2] - .06, h[3] + .06) for h in holes if h[2] > .05]):
            if x1 - x0 > .0005: box('frame__' + name, post, S(.1, y1 - y0, .1), P(a, F((y0 + y1) / 2), -.07)); break
    for y in (.05, 1.15, 2.7, H - .05):
        for x0, x1, a, b in rects(-e + .05, e - .05, y - .03, y + .03, [h for h in holes if h[2] < y < h[3]]): box('frame__' + name, post, S(x1 - x0, .06, .08), P((x0 + x1) / 2, F(y), -.07))
    for x0, x1, a, b in rects(-e, e, -.1, H, holes): box('walls__c_' + name, green, S(x1 - x0, b - a, .012), P((x0 + x1) / 2, F((a + b) / 2), 0))
    for i in range(int(2 * e / .25)):
        s = -e + .125 + i * .25
        for x0, x1, a, b in rects(s - .02, s + .02, -.1, H, [(h[0] - .09, h[1] + .09, h[2] - .09, h[3] + .09) for h in holes]):
            if x1 - x0 > .03: box('walls__c_' + name, green, S(.04, b - a, .022), P(s, F((a + b) / 2), .015))
    i0 = e - .15
    for x0, x1, a, b in rects(-i0, i0, 0, C, holes): box('walls__c_lin_' + name, liner, S(x1 - x0, b - a, .02), P((x0 + x1) / 2, F((a + b) / 2), -.14))
    for i in range(int(2 * i0 / .5)):
        s = -i0 + .25 + i * .5
        for x0, x1, a, b in rects(s - .006, s + .006, .12, C, [(h[0] - .08, h[1] + .08, h[2] - .08, h[3] + .08) for h in holes]): box('walls__c_lin_' + name, liner, S(.012, b - a, .006), P(s, F((a + b) / 2), -.153)) if x1 - x0 > .01 else None
    for x0, x1, a, b in rects(-i0, i0, 0, .12, holes): box('walls__c_lin_' + name, grey, S(x1 - x0, .12, .014), P((x0 + x1) / 2, F(.06), -.157))
    for h in holes:
        w = .08; door = h[2] < .05; m, my = (h[0] + h[1]) / 2, (h[2] + h[3]) / 2
        for s in (h[0] - w / 2, h[1] + w / 2): box('walls__trim', trim, S(w, h[3] - h[2] + (w if door else 2 * w), .03), P(s, F(my + (w / 2 if door else 0)), .022))
        for y in [h[3] + w / 2] + ([] if door else [h[2] - w / 2]): box('walls__trim', trim, S(h[1] - h[0], w, .03), P(m, F(y), .022))
        for s in (h[0] + .008, h[1] - .008): box('walls__trim', trim, S(.016, h[3] - h[2], .16), P(s, F(my), -.075))
        for y in [h[3] - .008] + ([] if door else [h[2] + .008]): box('walls__trim', trim, S(h[1] - h[0], .016, .16), P(m, F(y), -.075))
        if not door:
            for s in (h[0] + .035, m, h[1] - .035): box('walls__sash', trim, S(.04, h[3] - h[2] - .03, .04), P(s, F(my), -.05))
            for y in (h[2] + .035, h[3] - .035): box('walls__sash', trim, S(h[1] - h[0] - .03, .04, .04), P(m, F(y), -.05))
            box('walls__glass', glass, S(h[1] - h[0] - .06, h[3] - h[2] - .06, .005), P(m, F(my), -.05)); box('walls__sash', dark, S(.09, .02, .03), P(m + .1, F(h[2] + .05), -.085))
    for x0, x1, y0, y1 in rects(-e + .05, e - .05, 0, H, holes): box('fit__shade', shade, S(x1 - x0, y1 - y0, .05), P((x0 + x1) / 2, F((y0 + y1) / 2), -.07))
wall('front', 'x', D, 1, FRONT); wall('back', 'x', -D, -1, BACK); wall('west', 'z', -W, -1, WEST); wall('east', 'z', W, 1, EAST)
for x in (-W, W):
    for z in (-D, D): box('walls__trim', trim, (.12, H + .1, .12), (x * .998, F(H / 2 - .05), z * .998))
    s = 1 if x > 0 else -1; q = [(x, F(H) - .01, -D), (x, F(H) - .01, D), (x, top(0), 0)]; f = [0, 2, 1] if s > 0 else [0, 1, 2]; add('walls__gable', green, q, [f], [[(q[i][1], q[i][2]) for i in f]])
    for i in range(31): z = -3.75 + i * .25; h = (D - abs(z)) * SL; box('walls__gable', green, (.022, h, .04), (x + s * .01, F(H) + h / 2, z))
    box('walls__vent', trim, (.03, .42, .42), (x + s * .022, F(H + .6), 0)); [box('walls__vent', dark, (.03, .012, .36), (x + s * .036, F(H + .45 + i * .06), 0), (0, 0, s * .5)) for i in range(6)]
# --- ceiling, steel trusses, ribbed roof, gutters
box('roof__ceiling', liner, (9.7, .02, 7.7), (0, F(C + .01), 0)); [box('roof__ceiling', liner, (.012, .005, 7.68), (-4.5 + i * 1.0, F(C - .002), 0)) for i in range(10)]
for i in range(6):
    x = -4.9 + i * 1.96; box('roof__truss', post, (.06, .1, 7.9), (x, F(H + .05), 0)); [beam('roof__truss', post, (x, top(s * 4.3) + .03, s * 4.3), (x, top(0) + .03, 0), .06, .1) for s in (-1, 1)]; beam('roof__truss', post, (x, F(H + .1), 0), (x, top(0), 0), .05, .06)
for s in (-1, 1):
    n = 44; V = []; fs = []
    for i in range(n + 1):
        x = -5.3 + 10.6 * i / n
        for a, h in ((x - .03, 0), (x - .015, .03), (x + .015, .03), (x + .03, 0)): a = max(-5.3, min(5.3, a)); V += [(a, top(4.4) + .1 + h, s * 4.4), (a, top(0) + .1 + h, 0)]
    for i in range(len(V) // 2 - 1): f = [i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1]; fs.append(f if s > 0 else f[::-1])
    add('roof__steel', roofm, V, fs, [[(V[k][0], V[k][2]) for k in f] for f in fs]); add('roof__steel', under, [(x, y - .012, z) for x, y, z in V], [f[::-1] for f in fs], [[(V[k][0], V[k][2]) for k in f[::-1]] for f in fs])
    box('roof__fascia', trim, (10.62, .16, .024), (0, top(4.42) + .03, s * 4.42)); box('roof__soffit', trim, (10.6, .012, .42), (0, top(4.42) - .045, s * 4.21)); lathe('roof__gutter', trim, [(0, 0), (.055, 0), (.055, 10.6), (0, 10.6)], (-5.3, top(4.42) + .02, s * 4.485), 10, 'x')
    for x in (-4.94, 4.94): pipe('roof__gutter', trim, [(x, top(4.42) - .02, s * 4.485), (x, F(H - .2), s * 4.06), (x, .1, s * 4.06), (x, .06, s * 4.25)], .035, 8, .06)
    for x in (-5.3, 5.3): beam('roof__fascia', trim, (x, top(4.42) + .03, s * 4.42), (x, top(0) + .03, 0), .024, .16)
    beam('fit__shade', shade, (0, top(4.3) + .05, s * 4.3), (0, top(0) + .05, 0), 10.4, .04)
for x in (-(W - .07), (W - .07)): q = [(x, F(H) - .02, -D), (x, F(H) - .02, D), (x, top(0) + .03, 0)]; add('fit__shade', shade, q, [[0, 1, 2], [2, 1, 0]], [[(q[i][1], q[i][2]) for i in f] for f in ([0, 1, 2], [2, 1, 0])])   # (the gables over the walls: the sun came in there, over the ceiling)
beam('roof__cap', roofm, (-5.31, top(0) + .125, 0), (5.31, top(0) + .125, 0), .34, .03)
# --- the sliding door on its track, a lamp over it
Z = D + .085
box('door__slide', green, (2.56, 2.46, .03), (0, F(1.24), Z)); [box('door__slide', green, (.04, 2.4, .05), (-1.125 + i * .25, F(1.24), Z)) for i in range(10)]
for x in (-1.25, 1.25): box('door__slide', trim, (.08, 2.5, .05), (x, F(1.25), Z))
for y in (.04, 1.24, 2.46): box('door__slide', trim, (2.5, .08, .056), (0, F(y), Z))
for s in (-1, 1): pipe('door__slide', dark, [(-1.12, F(1.0), Z + s * .025), (-1.12, F(1.0), Z + s * .055), (-1.12, F(1.25), Z + s * .055), (-1.12, F(1.25), Z + s * .025)], .009, 8, .015)
for x in (-.9, .9): box('door__slide', zinc, (.05, .16, .01), (x, F(2.56), Z + .02)); lathe('door__slide', zinc, [(0, 0), (.035, 0), (.035, .02), (0, .02)], (x, F(2.62), Z), 14, 'z')
box('walls__track', zinc, (5.1, .05, .06), (1.27, F(2.66), Z + .01)); [box('walls__track', zinc, (.05, .1, .1), (x, F(2.7), D + .06)) for x in (-1.2, 0, 1.2, 2.4, 3.7)]; box('walls__track', trim, (5.2, .012, .17), (1.27, F(2.76), D + .1))
lathe('walls__lamp', dark, [(0, .12), (.14, 0), (.15, 0), (.03, .16), (0, .16)], (-1.75, F(2.55), D + .3), 18); pipe('walls__lamp', dark, [(-1.75, F(2.7), D + .3), (-1.75, F(2.85), D + .25), (-1.75, F(2.85), D)], .012, 8, .05); lathe('walls__lamp', lens, [(0, -.02), (.03, 0), (.03, .05), (0, .05)], (-1.75, F(2.56), D + .3), 12)
# --- the walk-in cooler: panels with their joints, its sliding door, thermometer, strip curtain rail, the evaporator in it, the condensing unit on its roof
def cw(x, z, sx, sz, y=CH / 2, h=CH): box('fit__cooler', panel, (sx, h, sz), (x, F(y), z))
cx, cz = (CX0 + CX1) / 2, (CZ0 + CZ1) / 2
cw(cx, CZ0 + .05, 3, .1); cw(cx, CZ1 - .05, 3, .1); cw(CX0 + .05, cz, .1, 3.8); cw(CX1 - .05, (CZ0 + CD[0]) / 2 + .05, .1, CD[0] - CZ0 - .1); cw(CX1 - .05, (CD[1] + CZ1) / 2 - .05, .1, CZ1 - CD[1] - .1); cw(CX1 - .05, sum(CD) / 2, .1, 1.0, 2.35, .5); box('fit__cooler', panel, (3, .1, 4), (cx, F(CH + .05), cz))
for i in range(1, 4): box('fit__cooltrim', grey, (.004, CH, .008), (CX1 + .001, F(CH / 2), CZ0 + i * 1.0 - (.2 if i == 3 else 0))) if i != 3 else None
for i in range(1, 3): box('fit__cooltrim', grey, (.008, CH, .004), (CX0 + i * 1.0, F(CH / 2), CZ1 + .001))
for z in (CZ0, CZ1): box('fit__cooltrim', inoxb, (.05, CH, .05), (CX1 - .02, F(CH / 2), z + (.02 if z < 0 else -.02)))
for z in (CD[0] - .03, CD[1] + .03): box('fit__cooltrim', inoxb, (.13, 2.13, .06), (CX1 - .05, F(1.065), z))
box('fit__cooltrim', inoxb, (.13, .06, 1.12), (CX1 - .05, F(2.13), sum(CD) / 2)); box('fit__cooltrim', inoxb, (.12, .008, 1.0), (CX1 - .05, F(.004), sum(CD) / 2))
zc = sum(CD) / 2; X = CX1 + .075
box('door__cool', panel, (.08, 2.14, 1.14), (X, F(1.09), zc)); [box('door__cool', inoxb, (.09, 2.14, .04), (X, F(1.09), zc + s * .56)) for s in (-1, 1)]; [box('door__cool', inoxb, (.09, .04, 1.1), (X, F(y), zc)) for y in (.04, 2.14)]
pipe('door__cool', inoxb, [(X + .04, F(.85), zc + .4), (X + .1, F(.85), zc + .4), (X + .1, F(1.3), zc + .4), (X + .04, F(1.3), zc + .4)], .012, 8, .03); pipe('door__cool', inoxb, [(X - .04, F(.95), zc + .4), (X - .065, F(.95), zc + .4), (X - .065, F(1.2), zc + .4), (X - .04, F(1.2), zc + .4)], .008, 8, .01)
for z in (zc - .4, zc + .4): box('door__cool', zinc, (.012, .16, .05), (X + .03, F(2.23), z)); lathe('door__cool', zinc, [(0, 0), (.03, 0), (.03, .02), (0, .02)], (X, F(2.28), z), 12, 'x')
box('fit__ctrack', zinc, (.06, .05, 2.4), (X, F(2.32), zc - .6)); [box('fit__ctrack', zinc, (.1, .05, .05), (CX1 + .04, F(2.35), z)) for z in (-2.6, -1.5, -.4)]
box('fit__cooltrim', grey, (.05, .16, .22), (CX1 + .025, F(1.55), -.08)); box('fit__cooltrim', screen, (.004, .07, .13), (CX1 + .052, F(1.57), -.08)); [lathe('fit__cooltrim', m, [(0, 0), (.009, 0), (.009, .008), (0, .008)], (CX1 + .05, F(1.495), -.13 + i * .05), 10, 'x') for i, m in enumerate((grey, blue, red))]
box('fit__evap', panel, (1.5, .34, .42), (cx, F(2.38), -3.42)); [(lathe('fit__evap', black, [(0, 0), (.14, 0), (.14, .012), (0, .012)], (cx + s * .38, F(2.38), -3.21), 20, 'z'), torus('fit__evap', zinc, (cx + s * .38, F(2.38), -3.19), .13, .005, 'z', 20, 5), torus('fit__evap', zinc, (cx + s * .38, F(2.38), -3.19), .07, .004, 'z', 16, 5)) for s in (-1, 1)]
[beam('fit__evap', zinc, (cx + s * .38 + a * .13, F(2.38), -3.19), (cx + s * .38 - a * .13, F(2.38), -3.19), .006, .006) for s in (-1, 1) for a in (1,)]
box('fit__clamp', trim, (.12, .08, 1.0), (cx, F(2.55), -1.2)); box('fit__lens', lens, (.1, .03, .94), (cx, F(2.5), -1.2))
Y = CH + .1; box('fit__condenser', grey, (.9, .04, .5), (cx, F(Y + .02), -3.2)); box('fit__condenser', dark, (.34, .32, .44), (cx + .24, F(Y + .2), -3.2)); lathe('fit__condenser', black, [(0, 0), (.12, 0), (.13, .04), (.13, .2), (.07, .26), (0, .26)], (cx - .2, F(Y + .04), -3.2), 18); torus('fit__condenser', zinc, (cx + .24, F(Y + .2), -2.97), .14, .006, 'z', 20, 5)
[pipe('fit__condenser', m, [(cx - .2 + i * .06, F(Y + .28), -3.2), (cx - .2 + i * .06, F(Y + .36), -3.2), (cx - .5, F(Y + .36), -3.2 - i * .05), (cx - .5, F(Y), -3.2 - i * .05)], r, 8, .04) for i, (r, m) in enumerate(((.008, copper), (.016, foam)))]
def pallet(node, x, z, w=1.2, d=1.0):
    for i in range(7): box(node, wood, (w, .02, .1), (x, F(.13), z - d / 2 + .05 + i * (d - .1) / 6))
    for s in (-1, 0, 1): box(node, wood, (.09, .1, d), (x + s * (w / 2 - .045), F(.07), z)); box(node, wood, (.1, .02, d), (x + s * (w / 2 - .05), F(.01), z))
pallet('fit__pallet1', -4.0, -3.05); pallet('fit__pallet2', -2.62, -3.05)
for z, y in ((-.02, .5), (-.02, 1.05), (-.02, 1.6)): box('fit__crack', zinc, (2.2, .02, .36), (-3.4, F(y), z))   # (the shelf for eggs, along the cooler's front wall)
[pipe('fit__crack', zinc, [(x, F(.01), z), (x, F(1.9), z)], .014, 8) for x in (-4.48, -2.32) for z in (-.19, .1)]
def carton(node, x, y, z, m=pulp): box(node, m, (.1, .035, .3), (x, y + .0175, z)); box(node, m, (.09, .032, .29), (x, y + .05, z))
# (the cartons on the shelf at 1.06 m are drawn by what the store holds, js/farmpack.js)
# --- the barrel washer: slats on two hoops, four wheels, motor, tray, spray bar, the hopper at its east end, the chute onto the conveyor
BX0, BX1, BY, BZ, R_ = 2.7, 4.45, 1.0, -3.12, .4
for i in range(28): a = i / 28 * math.tau; box('door__drum', wood, (BX1 - BX0, .02, .07), ((BX0 + BX1) / 2, F(BY + R_ * math.cos(a)), BZ + R_ * math.sin(a)), (a, 0, 0))
for x in (BX0 + .03, BX0 + .5, BX1 - .5, BX1 - .03): torus('door__drum', zinc, (x, F(BY), BZ), R_ + .02, .016, 'x', 36, 6)
for x in (BX0 + .5, BX1 - .5):
    for s in (-1, 1): lathe('fit__washer', gum, [(0, 0), (.05, 0), (.05, .04), (0, .04)], (x - .02, F(BY - .387), BZ + s * .28), 14, 'x'); box('fit__washer', zinc, (.05, .16, .05), (x + .05, F(BY - .44), BZ + s * .28))
for s in (-1, 1): box('fit__washer', zinc, (1.85, .06, .05), ((BX0 + BX1) / 2, F(.5), BZ + s * .32)); [box('fit__washer', zinc, (.05, .5, .05), (x, F(.25), BZ + s * .32)) for x in (BX0 + .02, BX1 - .02)]
for x in (BX0 + .02, BX1 - .02): box('fit__washer', zinc, (.05, .05, .6), (x, F(.2), BZ))
box('fit__washer', inox, (1.6, .012, .6), ((BX0 + BX1) / 2, F(.36), BZ)); [box('fit__washer', inox, (1.6, .08, .012), ((BX0 + BX1) / 2, F(.4), BZ + s * .3)) for s in (-1, 1)]; pipe('fit__washer', grey, [(BX0 + .3, F(.35), BZ + .1), (BX0 + .3, F(.05), BZ + .1)], .03, 10); pipe('fit__washer', grey, [(BX0 + .3, F(.05), BZ + .08), (BX0 + .3, F(.03), -1.86)], .03, 10)
lathe('fit__washer', motor, [(0, 0), (.09, 0), (.1, .02), (.1, .22), (.08, .25), (0, .25)], (BX0 + .75, F(.25), BZ), 18, 'x'); box('fit__washer', motor, (.14, .06, .14), (BX0 + .88, F(.36), BZ)) ; box('fit__washer', zinc, (.3, .02, .66), (BX0 + .88, F(.14), BZ)) 
pipe('fit__washer', inoxb, [(BX0 - .06, F(BY + .22), BZ), (BX1 + .06, F(BY + .22), BZ)], .012, 8); pipe('fit__washer', inoxb, [(BX1 + .06, F(BY + .22), BZ), (BX1 + .06, F(1.7), BZ), (BX1 + .06, F(1.7), -3.84)], .012, 8, .03); box('fit__washer', zinc, (.03, .75, .04), (BX0 - .06, F(.86), BZ - .44)); box('fit__washer', zinc, (.03, .04, .46), (BX0 - .06, F(BY + .22), BZ - .22)); box('fit__washer', zinc, (.03, .04, .14), (BX0 - .04, F(.5), BZ - .38))
box('fit__hopper', inox, (.34, .012, .5), (BX1 + .16, F(BY - .08), BZ), (0, 0, .35)); [box('fit__hopper', inox, (.34, .2, .012), (BX1 + .17, F(BY + .02), BZ + s * .25)) for s in (-1, 1)]; [box('fit__hopper', zinc, (.03, BY - .05, .03), (BX1 + .3, F((BY - .05) / 2), BZ + s * .23)) for s in (-1, 1)]
box('fit__chute', inox, (.34, .012, .5), (BX0 - .16, F(.8), BZ), (0, 0, .4)); [box('fit__chute', inox, (.36, .1, .012), (BX0 - .16, F(.84), BZ + s * .25)) for s in (-1, 1)]; box('fit__chute', zinc, (.03, .3, .4), (BX0 - .02, F(.68), BZ))
box('fit__panel', grey, (.12, .3, .1), (3.6, F(1.62), -3.78)); [lathe('fit__panel', m, [(0, 0), (.022, 0), (.018, .02), (0, .022)], (3.6, F(1.69 - i * .1), -3.73), 14, 'z') for i, m in enumerate((crate_, red))]; pipe('fit__conduit', grey, [(3.6, F(1.77), -3.82), (3.6, F(C), -3.82)], .011, 8)
# --- the roller conveyor and the packing table in one line, 4 m, 0.72 up; the scale on the table's end, a roll of labels, a knife rack
TY, TZ = .74, -3.12
for z in (TZ - .3, TZ + .3): box('fit__rollers', inoxb, (2.4, .09, .03), (1.2, F(TY - .035), z))
for i in range(24): lathe('fit__rollers', zinc, [(0, 0), (.022, 0), (.022, .56), (0, .56)], (.06 + i * .1, F(TY - .022), TZ - .28), 10, 'z')
for x in (.12, 1.2, 2.28): [box('fit__rollers', inoxb, (.04, TY - .08, .04), (x, F((TY - .08) / 2), TZ + s * .3)) for s in (-1, 1)]; box('fit__rollers', inoxb, (.03, .03, .58), (x, F(.24), TZ))
box('fit__table', inox, (1.44, .03, .68), (-.74, F(TY - .015), TZ)); box('fit__table', inox, (1.44, .12, .014), (-.74, F(TY + .06), TZ - .335)); box('fit__table', inoxb, (1.36, .02, .58), (-.74, F(.24), TZ)); [pipe('fit__table', inoxb, [(x, F(.02), TZ + s * .29), (x, F(TY - .03), TZ + s * .29)], .02, 8) for x in (-1.4, -.08) for s in (-1, 1)]
[lathe('fit__table', black, [(0, 0), (.03, 0), (.024, .03), (0, .03)], (x, F(0), TZ + s * .29), 10) for x in (-1.4, -.08) for s in (-1, 1)]
SX = -1.14; box('fit__scale', dark, (.4, .035, .36), (SX, F(TY + .018), TZ + .13)); box('fit__scale', inox, (.42, .012, .38), (SX, F(TY + .042), TZ + .13)); pipe('fit__scale', inoxb, [(SX, F(TY + .02), TZ - .1), (SX, F(TY + .46), TZ - .1)], .014, 8); box('fit__scale', grey, (.24, .15, .06), (SX, F(TY + .5), TZ - .08), (-.25, 0, 0)); box('fit__scale', screen, (.17, .055, .004), (SX, F(TY + .515), TZ - .046), (-.25, 0, 0))
lathe('fit__labels', paper, [(.02, 0), (.05, 0), (.05, .07), (.02, .07)], (-.2, F(TY), TZ - .22), 18); box('fit__labels', black, (.16, .012, .14), (-.2, F(TY + .006), TZ - .22)); 
for i in range(3): box('fit__boxes', card, (.4, .22, .3), (-.98 + i * .42, F(.36), TZ))
box('fit__board', trim, (1.1, .6, .012), (-.85, F(1.6), -3.842)); [box('fit__board', paper, (.21, .3, .004), (-1.2 + i * .33, F(1.6), -3.834)) for i in range(3)]; [box('fit__board', dark, (.15, .005, .002), (-1.2 + i * .33, F(1.7 - j * .035), -3.831)) for i in range(3) for j in range(6)]
# --- the triple sink on the east wall with its tap and pre-rinse
QX, QZ, RIM = 4.5, 1.0, .8
for z in (QZ - .72, QZ, QZ + .72):
    for q in ((.012, .3, .6, QX - .25, z), (.012, .3, .6, QX + .22, z), (.47, .3, .012, QX, z - .3), (.47, .3, .012, QX, z + .3)): box('fit__sink', inox, q[:3], (q[3], F(RIM - .15), q[4]))
    box('fit__sink', inox, (.47, .012, .6), (QX, F(RIM - .3), z)); lathe('fit__sink', dark, [(0, 0), (.035, 0), (.03, .006), (0, .006)], (QX, F(RIM - .294), z), 14); pipe('fit__sink', inoxb, [(QX, F(RIM - .3), z), (QX, F(.2), z), (QX + .1, F(.2), z)], .022, 8, .04)
pipe('fit__sink', grey, [(QX + .1, F(.2), QZ - .8), (QX + .1, F(.2), QZ + .9), (QX + .1, F(.02), QZ + .9)], .028, 8, .05)
for a in ((QX - .28, .06), (QX + .27, .1)): box('fit__sink', inox, (a[1], .02, 2.2), (a[0], F(RIM), QZ))
for z, w in ((QZ - 1.06, .1), (QZ - .36, .12), (QZ + .36, .12), (QZ + 1.06, .1)): box('fit__sink', inox, (.5, .02, w), (QX, F(RIM), z))
box('fit__sink', inox, (.014, .34, 2.2), (4.835, F(RIM + .16), QZ)); [pipe('fit__sink', inoxb, [(x, F(.02), z), (x, F(RIM - .01), z)], .02, 8) for x in (QX - .25, QX + .25) for z in (QZ - 1.05, QZ + 1.05)]
pipe('fit__sink', inox, [(4.82, F(1.05), QZ), (4.75, F(1.05), QZ), (4.75, F(1.25), QZ), (4.5, F(1.25), QZ), (4.5, F(1.15), QZ)], .012, 10, .05); [lathe('fit__sink', m, [(0, 0), (.022, 0), (.02, .02), (0, .02)], (4.75, F(1.05), QZ + q), 12, 'z') for q, m in ((-.06, blue), (.04, red))]
pipe('fit__sink', inoxb, [(4.78, F(1.05), QZ + .5), (4.78, F(1.7), QZ + .5), (4.6, F(1.75), QZ + .5), (4.48, F(1.5), QZ + .5), (4.48, F(1.3), QZ + .5)], .01, 8, .06); lathe('fit__sink', black, [(0, 0), (.03, 0), (.02, .06), (0, .06)], (4.48, F(1.24), QZ + .5), 12); pipe('fit__pipes', copper, [(4.82, F(1.05), QZ + .5), (4.82, F(1.05), QZ - .06), (4.82, F(2.9), QZ - .06), (4.82, F(2.9), -3.82), (4.51, F(2.9), -3.82), (4.51, F(1.7), -3.82)], .011, 8, .04)
# --- the egg bench on the west wall: candler, basket, cartons; the shelf over it with boxes laid flat
EZ0, EZ1, EY = .75, 3.05, .76
box('fit__eggbench', inox, (.62, .03, EZ1 - EZ0), (-4.52, F(EY - .015), 1.9)); box('fit__eggbench', inoxb, (.56, .02, EZ1 - EZ0 - .1), (-4.52, F(.24), 1.9)); [pipe('fit__eggbench', inoxb, [(x, F(.02), z), (x, F(EY - .03), z)], .02, 8) for x in (-4.77, -4.27) for z in (EZ0 + .06, 1.9, EZ1 - .06)]
box('fit__candler', dark, (.18, .16, .24), (-4.43, F(EY + .08), 1.46)); lathe('fit__candler', black, [(.03, 0), (.035, .04), (.028, .045), (.02, .02)], (-4.43, F(EY + .16), 1.46), 16); lathe('fit__candler', lens, [(0, 0), (.02, 0), (.02, .02), (0, .02)], (-4.43, F(EY + .16), 1.46), 12)
[carton('fit__cartons', -4.7 + (i % 2) * .12, F(EY) + (i // 2) * .068, 2.75) for i in range(8)]; box('fit__eggshelf', wood, (.34, .024, 2.0), (-4.68, F(1.55), 1.75)); [beam('fit__eggshelf', dark, (-4.55, F(1.54), z), (-4.84, F(1.32), z), .02, .02) for z in (1.0, 1.75, 2.5)]
for i in range(14): box('fit__eggshelf', card, (.3, .008, .5), (-4.68 + rnd.uniform(-.008, .008), F(1.566 + i * .009), 1.12 + rnd.uniform(-.01, .01)))
[carton('fit__eggshelf', -4.76 + (i % 2) * .12, F(1.562) + (i // 2 % 3) * .068, 1.62 + (i // 6) * .32) for i in range(12)]
pallet('fit__pallet4', 2.2, 1.2)   # (the day's harvest stands on it, drawn by js/farmpack.js)
# --- empty crates and a hand truck in the front corner, hose on its reel, hand basin, squeegee, bin, switch and board
def crate(node, x, y, z, m=crate_):
    for s in (-1, 1):
        box(node, m, (.4, .03, .012), (x, y + .205, z + s * .144)); box(node, m, (.4, .11, .008), (x, y + .075, z + s * .143)); box(node, m, (.4, .012, .014), (x, y + .15, z + s * .144))
        box(node, m, (.012, .03, .3), (x + s * .194, y + .205, z)); box(node, m, (.008, .13, .3), (x + s * .193, y + .075, z)); [box(node, m, (.02, .21, .02), (x + s * .186, y + .105, z + q * .136)) for q in (-1, 1)]; box(node, m, (.012, .06, .06), (x + s * .194, y + .16, z - .11)); box(node, m, (.012, .06, .06), (x + s * .194, y + .16, z + .11))
        for q in (-.1, 0, .1): box(node, m, (.012, .2, .012), (x + q, y + .1, z + s * .144))
    box(node, m, (.38, .01, .28), (x, y + .01, z))
crate('tool__crate', 0, 0, 0)
pallet('fit__pallet3', 3.9, 3.2)
for x in (3.5, 3.92, 4.3):
    for z in (2.95, 3.27): [crate('fit__empties', x, F(.142 + i * .222), z) for i in range(3 + (x < 4) + (z > 3))]
def heap(n, r, rx, seed):
    q = random.Random(seed)
    for i in range(n): x, z = q.uniform(-.165, .165), q.uniform(-.115, .115); rr = r * q.uniform(.85, 1.12); y = .19 - rr * .55 + .035 * (1 - (x / .18) ** 2) * (1 - (z / .13) ** 2); p = [(rr * math.sin(a), -rr * rx * math.cos(a)) for a in [math.pi * k / 6 for k in range(7)]]; lathe('tool__heap', crop, p, (x, y, z), 9, 'y', True, Matrix.Rotation(q.uniform(0, 3), 3, 'Y') @ Matrix.Rotation(q.uniform(.6, 1.6), 3, 'X'))
heap(44, .034, 1.25, 3); box('tool__heap', crop, (.37, .012, .27), (0, .165, 0))
# beans: one long pod, its seeds showing in it, bent a little; a handful of them as he holds it (across his fist, along z), and a crate's worth lying anyhow
def pod(node, at, l, bend, mtx, k=7, n=6):
    P = [(-l / 2 + l * i / k) for i in range(k + 1)]; r = [.0014, .0055, .0064, .0056, .0065, .0056, .0050, .0009] if k == 7 else [.0012, .0056, .0062, .0061, .0054, .0009]; at = Vector(at); V, F_, U = [], [], []
    for i, z in enumerate(P):
        for j in range(n): a = math.tau * j / n; V.append(mtx @ Vector((math.cos(a) * r[i] * .8, math.sin(a) * r[i] + bend * (1 - (2 * z / l) ** 2), z)) + at)
    for i in range(k):
        for j in range(n): e = (j + 1) % n; F_.append([i * n + j, i * n + e, (i + 1) * n + e, (i + 1) * n + j]); U.append([(0, 0), (0, .01), (.02, .01), (.02, 0)])
    add(node, crop, V, F_, U, True)
def euler(x, y, z): return Matrix.Rotation(y, 3, 'Y') @ Matrix.Rotation(x, 3, 'X') @ Matrix.Rotation(z, 3, 'Z')
qb = random.Random(8)
for i in range(9): a = i / 9 * math.tau; r_ = .010 if i else 0; pod('tool__beans', (math.cos(a) * r_, math.sin(a) * r_, qb.uniform(-.018, .018)), qb.uniform(.155, .190), .009, euler(qb.uniform(-.16, .16), qb.uniform(-.16, .16), a))
for i in range(110): x, z = qb.uniform(-.095, .095), qb.uniform(-.045, .045); pod('tool__beanheap', (x, .166 + .034 * (1 - (x / .18) ** 2) * (1 - (z / .13) ** 2) * qb.uniform(.5, 1.05), z), qb.uniform(.15, .185), .010, euler(qb.uniform(-.13, .13), qb.uniform(0, math.pi), qb.uniform(0, 6)), 5, 5)
box('tool__beanheap', crop, (.36, .012, .26), (0, .158, 0))
lathe('tool__potato', crop, [(.032 * math.sin(a), -.042 * math.cos(a)) for a in [math.pi * k / 7 for k in range(8)]], (0, 0, 0), 12); lathe('tool__egg', egg, [(.022 * math.sin(a), -.028 * math.cos(a) * (1.12 if math.cos(a) < 0 else 1)) for a in [math.pi * k / 7 for k in range(8)]], (0, 0, 0), 12)
box('tool__carton', pulp, (.3, .035, .1), (0, .0175, 0)); [box('tool__carton', pulp, (.004, .012, .09), (-.125 + i * .05, .04, 0)) for i in range(6)]; [lathe('tool__carton', egg, [(0, .012), (.019, .024), (.02, .036), (.013, .052), (0, .058)], (-.125 + i * .05 + (.025 if i < 5 else -.0) * 0, .0, s * .024), 9) for i in range(6) for s in (-1, 1)]
carton('tool__box', 0, 0, 0); box('tool__lid', pulp, (.1, .032, .3), (.05, .016, 0))   # (a full one, shut; the lid turns on its back edge)
HX = 2.35; box('fit__reel', dark, (.3, .1, .05), (HX, F(1.3), 3.835)); [lathe('fit__reel', red, [(0, 0), (.2, 0), (.2, .008), (0, .008)], (HX, F(1.3), z), 24, 'z') for z in (3.62, 3.79)]; [torus('fit__reel', hose, (HX, F(1.3), 3.64 + i * .027), .15, .013, 'z', 26, 7) for i in range(6)]; pipe('fit__reel', hose, [(HX - .15, F(1.3), 3.65), (HX - .16, F(.85), 3.65)], .012, 8)
box('fit__rail', inoxb, (.8, .05, .015), (1.72, F(1.25), 3.838)); pipe('fit__rail', ash, [(1.6, F(.08), 3.78), (1.6, F(1.35), 3.8)], .0125, 10); box('fit__rail', inoxb, (.4, .04, .03), (1.6, F(.05), 3.78)); box('fit__rail', gum, (.4, .035, .008), (1.6, F(.018), 3.78)); pipe('fit__rail', ash, [(1.95, F(.1), 3.78), (1.95, F(1.35), 3.8)], .0125, 10); box('fit__rail', blue, (.26, .03, .07), (1.95, F(.09), 3.78)); box('fit__rail', liner, (.25, .07, .06), (1.95, F(.04), 3.78))
box('fit__basin', panel, (.4, .14, .3), (-1.9, F(.82), 3.7)); lathe('fit__basin', inoxb, [(0, 0), (.02, 0), (.02, .006), (0, .006)], (-1.9, F(.892), 3.68), 10); pipe('fit__basin', inoxb, [(-1.9, F(.89), 3.8), (-1.9, F(1.02), 3.8), (-1.9, F(1.02), 3.68)], .01, 8, .03); pipe('fit__basin', liner, [(-1.9, F(.75), 3.72), (-1.9, F(.5), 3.72), (-1.9, F(.5), 3.84)], .02, 8, .04)
lathe('fit__bin', grey, [(0, 0), (.16, 0), (.19, .55), (.2, .55), (.18, .58), (0, .6)], (-2.6, F(0), 3.55), 20); box('fit__switch', liner, (.08, .12, .02), (1.36, F(1.15), 3.835)); pipe('fit__conduit', grey, [(1.36, F(1.21), 3.835), (1.36, F(C), 3.835)], .009, 6)
for x, z in ((.3, -2.2), (3.2, -2.2), (.3, 1.4), (3.2, 1.4), (-3.2, 2.0)): box('fit__lamps', trim, (1.3, .07, .12), (x, F(C - .037), z)); box('fit__lens', lens, (1.24, .03, .1), (x, F(C - .085), z))
outside(skip=('fit__shade', *{n for n, _ in _buf if n.startswith('tool__')}), never=('pine', 'paint.panel', 'paint.motor'))   # (its siding and trim are painted steel)
save('packshed')
