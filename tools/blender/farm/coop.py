# The chicken coop (6 x 4 m on skids, a shed roof 2.6 m at the front and 2.05 m at the back over its floor), its outside and its inside. Sizes after real laying
# houses: nest holes 30 x 32 cm, one for six hens; 20 cm of roost a hen, bars 5 x 10 cm laid flat, 60 cm up over a droppings board; a pop hole 35 x 42 cm; est. for the
# rest. blender -b --python tools/blender/farm/coop.py . The window's bay is at x = 1.5, the door at x = -1.5, the pop hole in the east wall at z = 0, where they always were.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
reset()
red = M('paintedwood', 'red', 0x9c3b28, 0, .75); white = M('paintedwood', 'white', 0xe9e5da, 0, .6); pine = M('pine', 'stud', 0xc9a470, 0, .8); ply = M('plywood', 'ply', 0xc6a273, 0, .8)
floor = M('plywood', 'floor', 0x9d7d55, 0, .85); skid = M('pine', 'skid', 0x7f7a55, 0, .85); zinc = M('galvanised', 'zinc', 0xb4babd, .8, .4); roofm = M('galvanised', 'roof', 0x6b767d, .6, .5)
steel = M('steel', 'dark', 0x55595c, .8, .45); brass = M('brass', 'latch', 0xb08a45, .9, .35); straw = M('straw', 'bed', 0xd9bd6c, 0, .95); shav = M('straw', 'shavings', 0xcdae7c, 0, .95)
plred = M('plastic', 'red', 0xb5281f, 0, .4); plwhite = M('plastic', 'white', 0xe8e8e2, 0, .4); black = M('plastic', 'black', 0x1d1e20, 0, .5); dirt = M('straw', 'droppings', 0x8d8570, 0, 1); ash = M('oak', 'handle', 0xb98d56, 0, .6)
bulb = M('own', 'lens', 0xfff0cf, 0, .4); glass = M('own', 'pane', 0xbcd0d6, 0, .1); rope = M('rope', 'cord', 0xc3b28c, 0, .9); wick = M('pine', 'basket', 0xa8763d, 0, .8)
W, D, T = 3.0, 2.0, .09; F = lambda y: FY + y
top = lambda z: F(2.05 + (z + D) / (2 * D) * .55)       # the rafters' underside
def rects(a0, a1, b0, b1, holes):
    """a wall's plan of rectangles round its openings (a: along it, b: up)"""
    A = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for x0, x1 in zip(A, A[1:]):
        y = b0
        for h in sorted([h for h in holes if h[0] <= x0 and h[1] >= x1], key=lambda h: h[2]):
            if h[2] > y + .001: yield x0, x1, y, h[2]
            y = h[3]
        if b1 > y + .001: yield x0, x1, y, b1
# --- under it: two skids, joists, the floor
for z in (-1.5, 1.5): box('frame__skids', skid, (6.3, .1, .14), (0, .05, z))
for i in range(11): box('frame__joists', pine, (.045, .04, 3.96), (-2.9 + i * .58, FY - .036, 0))
box('frame__floor', floor, (6, .018, 4), (0, FY - .009, 0))
# --- the stud frame, seen from inside; openings: door, window, back vents, pop hole
DOOR, WIN, POP = (-1.98, -1.02, 0, 1.92), (1.02, 1.98, 1.05, 1.72), (-.19, .19, .04, .48); VENT = [(-2.0, -1.4, 1.6, 1.8), (1.4, 2.0, 1.6, 1.8)]
def studs(node, along, pos, a0, a1, holes, hi):
    n = round((a1 - a0) / .6); S = [a0 + .022 + (a1 - a0 - .044) * i / n for i in range(n + 1)] + [q for h in holes for q in (h[0] - .022, h[1] + .022)]
    P = (lambda a, y: (a, y, pos)) if along == 'x' else (lambda a, y: (pos, y, a)); sz = (lambda l, h, d: (l, h, d)) if along == 'x' else (lambda l, h, d: (d, h, l))
    for s in S:
        cuts = [h for h in holes if h[0] - .001 < s < h[1] + .001]; y = .045
        for c in cuts:
            if c[2] - y > .1: box(node, pine, sz(.045, c[2] - y - .045, .07), P(s, F((y + c[2] - .045) / 2)))
            y = c[3] + .045
        t = hi(s) - FY - .045
        if t - y > .06: box(node, pine, sz(.045, t - y, .07), P(s, F((y + t) / 2)))
    for h in holes:
        for y in (h[2] - .022, h[3] + .022):
            if y > .06: box(node, pine, sz(h[1] - h[0], .045, .07), P((h[0] + h[1]) / 2, F(y)))
    for x0, x1, _, _ in rects(a0, a1, 0, .04, [h for h in holes if h[2] < .05]): box(node, pine, sz(x1 - x0, .045, .07), P((x0 + x1) / 2, F(.022)))
studs('frame__c_front', 'x', D - .055, -2.98, 2.98, [DOOR, WIN], lambda s: top(D)); studs('frame__c_back', 'x', -D + .055, -2.98, 2.98, VENT, lambda s: top(-D))
studs('frame__c_west', 'z', -W + .055, -1.9, 1.9, [], top); studs('frame__c_east', 'z', W - .055, -1.9, 1.9, [POP], top)
for z in (D - .055, -D + .055): box('frame__plates', pine, (5.96, .045, .07), (0, top(z) - .0225, z))
for x in (-W + .055, W - .055): beam('frame__plates', pine, (x, top(-D) - .022, -D + .02), (x, top(D) - .022, D - .02), .07, .045)
# --- the skin: plywood inside of it, red boards with battens outside, white trim
def wall(node, along, pos, out, a0, a1, holes, hi):
    P = (lambda a, y, d: (a, y, pos + out * d)) if along == 'x' else (lambda a, y, d: (pos + out * d, y, a)); sz = (lambda l, h, d: (l, h, d)) if along == 'x' else (lambda l, h, d: (d, h, l))
    if along == 'x':
        for x0, x1, y0, y1 in rects(a0, a1, -.05, hi(0) - FY + .09, holes): box(node, red, sz(x1 - x0, y1 - y0, .012), P((x0 + x1) / 2, F((y0 + y1) / 2), .012)); box(node, ply, sz(x1 - x0, y1 - y0, .006), P((x0 + x1) / 2, F((y0 + y1) / 2), .003))
    else:   # (the ends: their top goes with the roof)
        A = sorted({a0, a1, *[q for h in holes for q in h[:2]]})
        for z0, z1 in zip(A, A[1:]):
            spans = [(-.05, None)]
            for h in holes:
                if h[0] <= z0 and h[1] >= z1: spans = [(-.05, h[2]), (h[3], None)]
            for y0, y1 in spans:
                for m, d0, d1 in ((red, .006, .018), (ply, 0, .006)):
                    ya, yb = (F(y1), F(y1)) if y1 is not None else (hi(z0) + .09, hi(z1) + .09); p = [(z0, F(y0)), (z1, F(y0)), (z1, yb), (z0, ya)]
                    d = d1 if m == red else d0; q = [P(z, y, d) for z, y in p]; f = [0, 1, 2, 3] if (out < 0) == (m == red) else [3, 2, 1, 0]
                    add(node, m, q, [f], [[(p[i][1], p[i][0]) for i in f]])
    n = round((a1 - a0) / .4)
    for i in range(n + 1):
        s = a0 + (a1 - a0) * i / n; y = -.05
        for h in sorted([h for h in holes if h[0] - .09 < s < h[1] + .09], key=lambda h: h[2]):
            if h[2] - .08 > y + .1: box(node, red, sz(.04, h[2] - .08 - y, .016), P(s, F((y + h[2] - .08) / 2), .026))
            y = h[3] + .08
        t = hi(s) - FY + .05
        if t > y + .1: box(node, red, sz(.04, t - y, .016), P(s, F((y + t) / 2), .026))
    for h in holes:   # casings
        w = .07
        for s in (h[0] - w / 2, h[1] + w / 2): box(node, white, sz(w, h[3] - h[2] + (w if h[2] > .01 else 0) + w, .022), P(s, F((h[2] + h[3]) / 2 + (0 if h[2] > .01 else w / 2)), .029))
        for y in ([h[3] + w / 2] + ([h[2] - w / 2] if h[2] > .06 else [])): box(node, white, sz(h[1] - h[0], w, .022), P((h[0] + h[1]) / 2, F(y), .029))
wall('walls__c_front', 'x', D - .02, 1, -W, W, [DOOR, WIN], lambda s: top(D)); wall('walls__c_back', 'x', -D + .02, -1, -W, W, VENT, lambda s: top(-D))
wall('walls__c_west', 'z', -W + .02, -1, -1.98, 1.98, [], top); wall('walls__c_east', 'z', W - .02, 1, -1.98, 1.98, [POP], top)
for x in (-W, W):
    for z in (-D, D): box('walls__trim', white, (.1, top(z) - FY + .12, .1), (x * .994, F((top(z) - FY) / 2 + .0), z * .994))
# the window: a sash in four panes on its sill, hooked; wire over the vents
for a in (1.05, 1.5, 1.95): box('walls__sash', white, (.045, .67, .035), (a, F(1.385), D - .02))
for y in (1.075, 1.385, 1.695): box('walls__sash', white, (.9, .045, .035), (1.5, F(y), D - .02))
box('walls__sash', white, (1.12, .03, .12), (1.5, F(.985), D + .03)); box('walls__pane', glass, (.88, .62, .004), (1.5, F(1.385), D - .02)); pipe('walls__sash', brass, [(1.5, F(1.12), D - .045), (1.5, F(1.12), D - .075), (1.56, F(1.1), D - .075)], .004, 5)
for v in VENT:
    for i in range(13): box('walls__wire', zinc, (.003, .2, .003), (v[0] + (v[1] - v[0]) * i / 12, F(1.7), -D + .01))
    for i in range(5): box('walls__wire', zinc, (.6, .003, .003), ((v[0] + v[1]) / 2, F(1.6 + i * .05), -D + .01))
    box('walls__wire', white, (.68, .012, .16), ((v[0] + v[1]) / 2, F(1.86), -D - .09), (.35, 0, 0))
# --- roof: rafters, purlins, ribbed steel with its overhang
sl = math.atan2(.55, 2 * D)
for i in range(11): x = -2.95 + i * .59; beam('roof__rafters', pine, (x, top(-D - .28) + .045, -D - .28), (x, top(D + .35) + .045, D + .35), .045, .09)
for i in range(6): z = -D - .2 + i * (2 * D + .47) / 5; box('roof__rafters', pine, (6.4, .025, .09), (0, top(z) + .103, z), (-sl, 0, 0))
prof = []   # a rib every 20 cm
for i in range(33): x = -3.25 + i * 6.5 / 32; prof += [(x - .02, 0), (x - .012, .02), (x + .012, .02), (x + .02, 0)]
z0, z1 = -D - .32, D + .4; V = [(x, top(z) + .118 + h, z) for x, h in prof for z in (z0, z1)]; N = len(prof); fs = [[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] for i in range(N - 1)]
add('roof__steel', roofm, V, fs, [[(V[k][0], V[k][2]) for k in f] for f in fs]); add('roof__steel', zinc, [(x, y - .002, z) for x, y, z in V], [f[::-1] for f in fs], [[(V[k][0], V[k][2]) for k in f[::-1]] for f in fs])
for z in (z0 + .01, z1 - .01): box('roof__fascia', white, (6.5, .13, .02), (0, top(z) + .05, z))
for x in (-3.24, 3.24): beam('roof__fascia', white, (x, top(z0) + .05, z0), (x, top(z1) + .05, z1), .02, .13)
# --- the door: boards on a Z brace, hung on its west jamb (its own hinge line is x = -1.97), and the pop hole's slide in its tracks
dn = 'door__main'; dx = -1.5
for i in range(6): box(dn, red, (.152, 1.86, .022), (-1.888 + i * .1552, F(.955), D + .001))
for y in (.25, 1.62): box(dn, white, (.92, .1, .02), (dx, F(y), D - .02)); box(dn, steel, (.34, .035, .005), (-1.8, F(y), D + .015)); pipe(dn, steel, [(-1.975, F(y - .05), D + .018), (-1.975, F(y + .05), D + .018)], .008, 6)
beam(dn, white, (-1.9, F(.32), D - .02), (-1.1, F(1.55), D - .02), .1, .02, (0, 0, 1)); pipe(dn, brass, [(-1.1, F(.95), D + .012), (-1.1, F(.95), D + .06), (-1.1, F(1.1), D + .06), (-1.1, F(1.1), D + .012)], .007, 6)
pipe(dn, brass, [(-1.1, F(.95), D - .03), (-1.1, F(.95), D - .07), (-1.1, F(1.07), D - .07), (-1.1, F(1.07), D - .03)], .007, 6)
box('door__pop', zinc, (.004, .5, .42), (W - .1, F(.28), 0)); box('door__pop', steel, (.012, .03, .42), (W - .102, F(.515), 0)); torus('door__pop', brass, (W - .102, F(.545), 0), .015, .003, 'x', 10, 5)
for s in (-1, 1): box('fit__track', steel, (.02, 1.12, .015), (W - .1, F(.58), s * .218))
box('fit__track', black, (.09, .16, .2), (W - .12, F(1.26), 0)); pipe('fit__track', zinc, [(W - .1, F(1.1), 0), (W - .1, F(1.2), 0)], .008, 6); pipe('fit__track', black, [(W - .1, F(1.33), .04), (W - .1, F(1.95), .04)], .005, 5)
# the ramp: a plank with cleats from the sill to the ground
beam('fit__ramp', pine, (W + .01, F(.02), 0), (W + .92, .015, 0), .34, .024)
for i in range(6): t = (i + .7) / 6.6; box('fit__ramp', pine, (.02, .014, .32), (W + .01 + .91 * t, F(.02) + (.015 - F(.02)) * t + .018, 0), (0, 0, -.16))
box('fit__ramp', pine, (.05, .11, .3), (W + .45, .055, 0))
# --- the nest boxes: ten holes in two rows on the west wall, a lip and a perch before each, straw in them, a steep top nobody roosts on
nx0, nx1, nz0, hw = -2.9, -2.52, -1.1, .33
for r_ in range(2):
    y = .5 + r_ * .4; box('fit__nests', ply, (nx1 - nx0, .014, 5 * hw), ((nx0 + nx1) / 2, F(y), nz0 + 2.5 * hw)); box('fit__nests', pine, (.018, .1, 5 * hw), (nx1 - .009, F(y + .05), nz0 + 2.5 * hw))
    pipe('fit__nests', ash, [(nx1 + .13, F(y - .03), nz0), (nx1 + .13, F(y - .03), nz0 + 5 * hw)], .014, 8)
    for i in range(3): beam('fit__nests', pine, (nx1 - .02, F(y - .025), nz0 + .02 + i * (2.5 * hw - .02)), (nx1 + .145, F(y - .03), nz0 + .02 + i * (2.5 * hw - .02)), .02, .035)
    for i in range(5): litter('fit__neststraw', straw, nx0 + .02, nx1 - .02, nz0 + i * hw + .015, nz0 + (i + 1) * hw - .015, F(y + .02), .075, .07, r_ * 5 + i, 9)
for i in range(6): box('fit__nests', ply, (nx1 - nx0, .8, .014), ((nx0 + nx1) / 2, F(.9), nz0 + i * hw))
beam('fit__nests', ply, (nx0, F(1.66), nz0 + 2.5 * hw), (nx1 + .05, F(1.27), nz0 + 2.5 * hw), 5 * hw + .04, .014)
for s in (0, 5): add('fit__nests', ply, [(nx0, F(1.29), nz0 + s * hw), (nx1, F(1.29), nz0 + s * hw), (nx0, F(1.64), nz0 + s * hw)], [[0, 1, 2], [2, 1, 0]], [[(0, 0), (.38, 0), (0, .35)], [(0, .35), (.38, 0), (0, 0)]])
for z in (nz0 + .02, nz0 + 5 * hw - .02): box('fit__nests', pine, (.04, .5, .04), (nx1 - .03, F(.25), z)); box('fit__nests', pine, (.04, .5, .04), (nx0 + .03, F(.25), z))
# --- roosts: three bars on trestles over the droppings board, a rim to it, what lies on it
rx0, rx1 = -1.9, 2.35
box('fit__board', ply, (rx1 - rx0, .018, .96), ((rx0 + rx1) / 2, F(.5), -1.42)); box('fit__board', pine, (rx1 - rx0, .05, .02), ((rx0 + rx1) / 2, F(.516), -.935))
for x in (rx0 + .05, (rx0 + rx1) / 2, rx1 - .05):
    for z in (-1.85, -.98): box('fit__board', pine, (.045, .49, .07), (x, F(.245), z))
    box('fit__board', pine, (.04, .07, .9), (x, F(.455), -1.415))
    for z in (-1.72, -1.4, -1.08): box('fit__roosts', pine, (.04, .1, .06), (x, F(.559), z))
for z in (-1.72, -1.4, -1.08): box('fit__roosts', ash, (rx1 - rx0, .045, .09), ((rx0 + rx1) / 2, F(.63), z))
litter('stock__droppings', dirt, rx0 + .05, rx1 - .05, -1.86, -.98, F(.509), .022, .11, 3, 0)
# --- shavings and straw over the floor (bare by the door), a feeder and a drinker on chains
litter('stock__bedding', shav, -2.85, 2.85, -1.88, 1.35, F(.002), .035, .16, 11, 120, straw)
def chain(x, z, y):
    # (oval links of 3 mm wire, 44 x 20 mm, each through the next: one every 38 mm. Round ones 38 mm high every 50 mm hung in the air with gaps between them)
    n = max(2, round((top(z) - y) / .038)); p = (top(z) - y) / n; hy = p / 2 + .003
    for i in range(n):
        c = Vector((x, y + p * (i + .5), z)); w = []
        for k in range(11): a = k * math.tau / 10; s = math.sin(a) * .0085; w.append(c + Vector((0 if i % 2 else s, math.copysign(abs(math.cos(a)) ** .7, math.cos(a)) * hy, s if i % 2 else 0)))
        pipe('fit__chains', zinc, w, .003, 4, caps=False)
fx, fz = .55, .55
lathe('fit__feeder', zinc, [(0, 0), (.2, 0), (.215, .015), (.215, .07), (.205, .075), (.205, .02), (.09, .02)], (fx, F(.13), fz), 28); lathe('fit__feeder', zinc, [(.125, 0), (.125, .42), (.13, .425), (.118, .425), (.118, .02)], (fx, F(.18), fz), 28)
lathe('stock__mash', shav, [(.2, 0), (.13, .035), (.06, .05), (0, .05)], (fx, F(.16), fz), 20); lathe('stock__mashtop', shav, [(.117, 0), (.06, .03), (0, .035)], (fx, F(.5), fz), 16)
for i in range(3): a = i * math.tau / 3; pipe('fit__feeder', zinc, [(fx + .12 * math.cos(a), F(.2), fz + .12 * math.sin(a)), (fx + .205 * math.cos(a), F(.19), fz + .205 * math.sin(a))], .004, 5)
pipe('fit__feeder', zinc, [(fx - .125, F(.58), fz), (fx - .1, F(.7), fz), (fx + .1, F(.7), fz), (fx + .125, F(.58), fz)], .004, 6, .05); chain(fx, fz, F(.7))
wx, wz = 1.75, .55
lathe('fit__drinker', plred, [(0, 0), (.17, 0), (.185, .015), (.185, .06), (.175, .062), (.17, .025), (.1, .025)], (wx, F(.12), wz), 28); lathe('fit__drinker', plwhite, [(.12, .03), (.125, .05), (.125, .26), (.11, .31), (.05, .335), (.05, .36), (0, .36)], (wx, F(.12), wz), 28)
lathe('fit__drinker', M('own', 'water', 0x9fc0cc, 0, .05), [(.172, 0), (.1, 0)], (wx, F(.166), wz), 24); torus('fit__drinker', steel, (wx, F(.5), wz), .025, .004, 'z', 12, 5); chain(wx, wz, F(.52))
# --- by the door: the feed can and its scoop, on the front wall the egg basket's hook, a shovel, a scraper and a broom; oyster shell; the lamp and its timer
lathe('fit__can', zinc, [(0, .01), (.18, .01), (.19, 0), (.2, .2), (.205, .22), (.2, .24), (.21, .52), (.215, .53)], (-2.6, F(0), 1.55), 24); lathe('door__lid', zinc, [(.222, 0), (.222, .03), (.1, .065), (0, .07)], (-2.6, F(.515), 1.55), 24); pipe('door__lid', zinc, [(-2.65, F(.58), 1.55), (-2.65, F(.61), 1.55), (-2.55, F(.61), 1.55), (-2.55, F(.58), 1.55)], .005, 6)
box('fit__hooks', pine, (1.5, .09, .02), (-.1, F(1.32), D - .1))
for x in (-.75, -.35, .05, .45): pipe('fit__hooks', steel, [(x, F(1.34), D - .11), (x, F(1.31), D - .16), (x, F(1.345), D - .175)], .005, 6)
def tool(x, m, head):
    pipe('fit__tools', ash, [(x, F(.36), D - .15), (x, F(1.36), D - .165)], .013, 8); head(x)
tool(.05, 0, lambda x: (box('fit__tools', steel, (.24, .3, .006), (x, F(.24), D - .148), (.05, 0, 0)), pipe('fit__tools', steel, [(x, F(.36), D - .15), (x, F(.48), D - .152)], .018, 8)))
tool(.45, 0, lambda x: (box('fit__tools', pine, (.3, .05, .06), (x, F(.34), D - .15)), [box('fit__tools', straw, (.012, .14, .04), (x - .14 + i * .02, F(.25), D - .15), (0, 0, (i - 7) * .012)) for i in range(15)]))
lathe('fit__lamp', zinc, [(.13, 0), (.125, .015), (.05, .08), (.03, .13), (0, .13)], (0, F(1.93), .3), 20); lathe('fit__bulb', bulb, [(0, -.03), (.028, -.012), (.032, .012), (.015, .05)], (0, F(1.95), .3), 12); pipe('fit__lamp', black, [(0, F(2.05), .3), (0, top(.3) + .01, .3)], .005, 5)
box('fit__lamp', plwhite, (.09, .13, .05), (-.8, F(1.62), D - .115)); pipe('fit__lamp', black, [(-.8, F(1.68), D - .1), (-.8, top(D) - .06, D - .1)], .005, 5)
box('fit__shell', ply, (.2, .1, .1), (2.86, F(.42), 1.1)); box('fit__shell', plwhite, (.18, .01, .085), (2.86, F(.468), 1.1))
# --- things of his hands: the egg basket of wire, an egg, a scraper, a scoop
n = 'tool__basket'
for k in range(5): torus(n, zinc, (0, .02 + k * .035, 0), .1 + k * .012, .0025, 'y', 22, 4)
for i in range(14): a = i * math.tau / 14; pipe(n, zinc, [(0, .012, 0), (.09 * math.cos(a), .014, .09 * math.sin(a)), (.15 * math.cos(a), .165, .15 * math.sin(a))], .0018, 4)
pipe(n, zinc, [(-.148, .16, 0), (-.12, .27, 0), (-.05, .32, 0), (.05, .32, 0), (.12, .27, 0), (.148, .16, 0)], .0035, 6, .03); lathe(n, ash, [(.011, -.05), (.013, 0), (.011, .05)], (0, .32, 0), 8, 'x')
lathe('tool__egg', M('own', 'egg', 0xc58a5e, 0, .55), [(0, -.022), (.011, -.02), (.019, -.01), (.0215, .002), (.0185, .016), (.011, .027), (0, .032)], (0, .022, 0), 14)
pipe('tool__scraper', ash, [(0, 0, 0), (0, .9, 0)], .012, 8); box('tool__scraper', steel, (.2, .09, .004), (0, -.03, 0)); pipe('tool__scraper', steel, [(0, 0, 0), (0, .06, 0)], .016, 8)
box('tool__scoop', zinc, (.11, .006, .16), (0, 0, .08)); [box('tool__scoop', zinc, (.004, .05, .16), (s * .055, .025, .08)) for s in (-1, 1)]; box('tool__scoop', zinc, (.11, .05, .004), (0, .025, 0)); pipe('tool__scoop', ash, [(0, .025, 0), (0, .03, -.12)], .012, 8)
save('coop')
