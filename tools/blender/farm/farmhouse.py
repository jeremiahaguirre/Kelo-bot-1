# The farmhouse, 13 x 10 m, two storeys under an 8/12 roof (farmhouse.glb) and its rooms downstairs (farmhouse_in.glb):
#   blender -b --python tools/blender/farm/farmhouse.py
# Real sizes: clapboard 15 cm to the weather, sash windows 1.0 x 1.25 m, doors 0.9 and 1.1 m, rooms 2.55 m high, counter 0.88 m, table 0.74 m (est., usual North American farmhouse
# sizes). x along the front, +z the front with the porch. Upstairs is shut off (the boxed stairs' door in the kitchen, curtains in the windows): nobody goes up.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import inkit
from inkit import *
from softkit import surf, cushion, pillow, drape, throw, curtain as curtains, coat as hung
inkit.TILE.update(cotton=.26, wool=.27, knit=.27, leather=.4, denim=.27, terry=.37, carpet=.5, wicker=.26, paper=.12, copper=.14, aluminium=.14, darkwood=.5, masonry=1.25, firebrick=.12, burlap=.27, vinyl=.08, suede=.29, canvas=.27)
reset()
W, D, H = 13.0, 10.0, 5.4
UP = .2                                  # the floor over the slab: level with the porch (js/farmmodels.js FARM_PORCH.top)
Y = lambda y: FY + y                     # over the slab
F = lambda y: FY + UP + y                # over the floor
CEIL = 2.55
R = inkit.R
white = M('paint', 'trim', 0xe6e1d4); side = M('own', 'clap', 0xd9d3c4, 0, .7); sheath = M('paint', 'sheath', 0xb9925f); stud = M('pine', 'stud', 0xc79d66); shingle = M('stone', 'shingle', 0x3f4347); brick = M('terracotta', 'band', 0x8a4b3a)
porch = M('paintedwood', 'porch', 0x75695a); blue = M('paint', 'porchceiling', 0xa9c4c4); green = M('paint', 'door', 0x35564a); iron = M('castiron', 'iron', 0x2a2b2d, .6, .6); black_ = M('paint', 'iron', 0x2a2b2d, 0, .5); brass = M('brass', 'brass', 0xb08d4a, .9, .35); galv = M('paint', 'gutter', 0xaeb4b8, 0, .4)
glass = M('own', 'glass', 0x9fb4bd, .0, .08, alpha=.2); curtain = M('cotton', 'curtain', 0xe6dfcd); stone = M('stone', 'foot', 0x8d8b85)

ALLF = list(inkit._F)
def seen(ids, *a, **k):   # a box of which only these faces are made (0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z): the rest nobody can ever see
    inkit._F = [ALLF[i] for i in ids]
    try: box(*a, **k)
    finally: inkit._F = ALLF
def wall(node, m, ax, pos, th, a, b, y0, y1, ops=()):
    """a wall along `ax` ('x' or 'z') from a to b, y0 to y1 (absolute), with openings (middle, width, foot, head)"""
    def put(a0, b0, c0, d0):
        if b0 - a0 < .005 or d0 - c0 < .005: return
        s = (b0 - a0, d0 - c0, th); at = ((a0 + b0) / 2, (c0 + d0) / 2, pos)
        box(node, m, s if ax == 'x' else (th, s[1], s[0]), at if ax == 'x' else (pos, at[1], at[0]))
    at = a
    for c, w, f, h in sorted(ops):
        if c + w / 2 <= a or c - w / 2 >= b: continue
        put(at, c - w / 2, y0, y1); put(max(a, c - w / 2), min(b, c + w / 2), y0, max(y0, min(y1, f))); put(max(a, c - w / 2), min(b, c + w / 2), min(y1, max(y0, h)), y1); at = c + w / 2
    put(at, b, y0, y1)
def P3(ax, u, y, p): return (u, y, p) if ax == 'x' else (p, y, u)
def S3(ax, u, y, p): return (u, y, p) if ax == 'x' else (p, y, u)
def facing(node, m, P, u, v):   # one face of a board wall: its corners, and where they are on the drawn board (js/farmhouse.js farmHouseBoards)
    add(node, m, P, [[0, 1, 2, 3]], [[(u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])]])
def lap(ax, a, b, y, p, s):   # a clapboard: only its face, leaning out at its foot; the shadow under the board above it is drawn on it, so it fades with distance instead of breaking into dashes
    lo, hi = y - .084, y + .084; o, i = p + s * .0145, p + s * .002; e, f = (a, b) if (s > 0) == (ax == 'x') else (b, a)
    facing('walls__e_clapboard', side, [P3(ax, e, lo, o), P3(ax, f, lo, o), P3(ax, f, hi, i), P3(ax, e, hi, i)], (e, f), (0, 1.12))
def bar(node, m, ax, u, y, p, su, sy, sp): box(node, m, S3(ax, su, sy, sp), P3(ax, u, y, p))

WW, WH, W0 = 1.0, 1.25, .95
LOW = {'f': [-4.4, -2.7, 2.7, 4.4], 'b': [-4.9, -.7, 2.6, 4.9], 'w': [2.2], 'e': [2.4, -3.0]}
HIGH = {'f': [-4.5, -1.5, 1.5, 4.5], 'b': [-4.5, -1.5, 1.5, 4.5], 'w': [-2.2, 2.2], 'e': [-2.2, 2.2]}
SIDES = {'f': ('x', 5.0, 1, 6.5), 'b': ('x', -5.0, -1, 6.5), 'w': ('z', -6.5, -1, 5.0), 'e': ('z', 6.5, 1, 5.0)}
DOOR = (0, 1.1, F(0), F(2.1))
def ops(k, low=True, high=True, grow=0):
    o = [(c, WW + 2 * grow, F(W0) - grow, F(W0 + WH) + grow) for c in LOW[k]] if low else []
    if high: o += [(c, WW + 2 * grow, F(W0 + 2.75) - grow, F(W0 + 2.75 + WH) + grow) for c in HIGH[k]]
    if k == 'f' and low: o.append((DOOR[0], DOOR[1] + 2 * grow, DOOR[2], DOOR[3] + grow))
    return o
MID = F(2.62)
def two(node, m, ax, pos, th, a, b, y0, y1, k, grow=0):   # (two storeys of openings: one band each)
    wall(node, m, ax, pos, th, a, b, y0, min(MID, y1), ops(k, True, False, grow)); wall(node, m, ax, pos, th, a, b, MID, y1, ops(k, False, True, grow))
# --- frame: sill, studs, joists, trusses (gone from sight once it is done: js/farmhouse.js)
for k, (ax, p, s, L) in SIDES.items():
    q = p - s * .07
    for y in (Y(.05), MID, Y(H - .05)): bar('frame__a_plates', stud, ax, 0, y, q, 2 * L - .16, .08, .09)
    n = int(2 * L / .6)
    for i in range(n + 1):
        u = -L + .1 + i * (2 * L - .2) / n
        for lo, hi, o in ((Y(.05), MID, ops(k, True, False)), (MID, Y(H - .05), ops(k, False, True))):
            if not any(abs(u - c) < w / 2 for c, w, _, _ in o): bar('frame__b_studs', stud, ax, u, (lo + hi) / 2, q, .04, hi - lo, .09)
for i in range(22): box('frame__c_joists', stud, (.045, .24, D - .3), (-6.3 + .6 * i, F(2.71), 0))
RISE = 8 / 12; RY = H + 5 * RISE
for i in range(22):
    x = -6.3 + .6 * i
    for s in (-1, 1): beam('frame__d_trusses', stud, (x, Y(H), s * 4.95), (x, Y(RY - .05), 0), .04, .09, (1, 0, 0))
    box('frame__d_trusses', stud, (.04, .09, 9.8), (x, Y(H + .02), 0))
# --- the outside walls: sheathing (it stops light and shadow), clapboard, corner boards, windows
for k, (ax, p, s, L) in SIDES.items():
    two('walls__b_long', sheath, ax, p - s * .07, .1, -L + (.02 if ax == 'x' else .12), L - (.02 if ax == 'x' else .12), Y(0), Y(H), k)
    n = int(H / .15)
    for i in range(n):
        y = Y(.075 + i * .15); low = y < MID; at = -L + .02
        cut = sorted((c, w) for c, w, f, h in ops(k, low, not low, .09) if f < y + .06 and h > y - .06)
        for c, w in cut + [(L - .02 + 1, 2)]:
            e = c - w / 2
            if e - at > .02:
                lap(ax, at, e, y, p, s)
            at = c + w / 2
    for e in (-1, 1): bar('walls__f_trim', white, ax, e * (L - .04), Y(H / 2), p + s * .018, .12, H, .03)
    bar('walls__f_trim', white, ax, 0, Y(H - .1), p + s * .02, 2 * L, .2, .03)
    bar('walls__a_foot', stone, ax, 0, Y(-.1), p + s * .015, 2 * L + .04, .24, .05)
    for c, w, f, h in ops(k):
        if f == F(0): continue
        up = f > MID; q = p + s * .03; my = (f + h) / 2; g_ = 'walls__g_windows'
        for d in (-1, 1): bar(g_, white, ax, c + d * (w / 2 + .045), my, q, .09, h - f + .02, .035)
        bar(g_, white, ax, c, h + .055, q, w + .24, .11, .045); bar(g_, white, ax, c, h + .12, q + s * .015, w + .28, .02, .08); bar(g_, white, ax, c, f - .03, q + s * .02, w + .26, .05, .1)
        for d in (-1, 1): bar(g_, white, ax, c + d * (w / 2 - .012), my, p - s * .07, .025, h - f, .165)      # jambs
        bar(g_, white, ax, c, h - .012, p - s * .07, w, .025, .165); bar(g_, white, ax, c, f + .012, p - s * .07, w, .025, .165)
        for j, (lo, hi, z) in enumerate(((my - .015, h - .024, -.035), (f + .024, my + .02, -.075))):                  # two sashes, the lower one behind
            z = p + s * z
            for d in (-1, 1): bar(g_, white, ax, c + d * (w / 2 - .05), (lo + hi) / 2, z, .055, hi - lo, .035)
            for yy in (lo + .022, hi - .022): bar(g_, white, ax, c, yy, z, w - .07, .045, .035)
            bar(g_, white, ax, c, (lo + hi) / 2, z, .018, hi - lo - .04, .025)
            bar(g_, glass, ax, c, (lo + hi) / 2, z, w - .14, hi - lo - .07, .004)
        if up:
            surf('walls__h_curtains', curtain, lambda u, v: P3(ax, c + (u - .5) * 1.02, h + .02 - v * (h - f + .02), p - s * (.135 + .016 * math.sin(u * 7 * math.tau))), 42, 1, 1.4, h - f, P3(ax, 0, 0, s))
for s in (-1, 1):   # gables
    n = int((RY - H) / .15)
    for i in range(n + 1):
        y = H + .075 + i * .15; half = max(.03, (RY - y - .05) / RISE)
        lap('z', -half, half, Y(y), s * 6.5, s); box('walls__d_gable', sheath, (.05, .152, 2 * half), (s * 6.455, Y(y), 0))
    box('walls__f_trim', white, (.03, .5, .4), (s * 6.525, Y(H + 1.9), 0))
    for j in range(5): box('walls__f_trim', black_, (.02, .05, .3), (s * 6.545, Y(H + 1.74 + j * .08), 0), (0, 0, s * -.5))
# the front door's frame, its light over the porch
for d in (-1, 1): box('walls__g_windows', white, (.1, 2.16, .05), (d * .6, F(1.08), 5.025)); box('walls__g_windows', white, (.03, 2.1, .17), (d * .535, F(1.05), 4.93))
box('walls__g_windows', white, (1.4, .13, .06), (0, F(2.165), 5.03)); box('walls__g_windows', white, (1.1, .03, .17), (0, F(2.085), 4.93)); box('walls__g_windows', stone, (1.1, .02, .2), (0, F(-.005), 4.93))
# its leaf, hung at x -0.53 on the inside: green, glass above
d_ = 'door__front'
for x in (-.46, .46): box(d_, green, (.13, 2.05, .045), (x, F(1.04), 4.9))
for y, h in ((.12, .22), (.95, .16), (1.99, .15)): box(d_, green, (.8, h, .045), (0, F(y), 4.9))
box(d_, green, (.06, .66, .045), (0, F(.55), 4.9)); box(d_, green, (.8, .7, .02), (0, F(.55), 4.9)); box(d_, green, (.03, .9, .03), (0, F(1.47), 4.9)); box(d_, green, (.8, .03, .03), (0, F(1.47), 4.9)); box(d_, glass, (.8, .9, .004), (0, F(1.47), 4.9))
for z in (-1, 1): lathe(d_, brass, [(0, .075), (.02, .07), (.028, .05), (.012, .03), (.012, .02), (.026, .015), (.026, 0)][::-1] if z > 0 else [(.026, -.0), (.026, -.015), (.012, -.02), (.012, -.03), (.028, -.05), (.02, -.07), (0, -.075)][::-1], (.45, F(1.0), 4.9 + z * .022), 12, 'z')
for y in (.25, 1.05, 1.85): pipe(d_, brass, [(-.528, F(y - .05), 4.875), (-.528, F(y + .05), 4.875)], .008, 6)
# --- roof: deck, shingles in courses, rakes, ridge, gutters, the brick chimney
ang = math.atan(RISE); half = 5.5; ln = half / math.cos(ang)
for s in (-1, 1):
    mid = Vector((0, Y(RY - half / 2 * RISE + .07), s * half / 2)); q = rotm((s * ang, 0, 0))
    box('roof__a_deck', sheath, (W + .9, .03, ln), mid, mtx=q)
    n = 32
    for i in range(n):
        t = -ln / 2 + (i + .5) * ln / n; box('roof__b_shingles', shingle, (W + 1.0, .012, ln / n + .05), mid + q @ Vector((0, .027 + .003 * (i % 2), s * t)), mtx=q @ rotm((s * -.03, 0, 0)))
    for e in (-1, 1): box('roof__c_rakes', white, (.03, .2, ln), mid + q @ Vector((e * (W / 2 + .47), -.06, 0)), mtx=q)
    ye = Y(RY - half * RISE + .03); box('roof__c_rakes', white, (W + .9, .18, .03), (0, ye - .03, s * (half - .02))); box('roof__c_rakes', white, (W + .9, .02, .52), (0, ye - .12, s * 5.25))
    pipe('roof__d_gutter', galv, [(-W / 2 - .45, ye - .0, s * (half + .045)), (W / 2 + .45, ye - .0, s * (half + .045))], .055, 8)
    for e in (-1, 1): pipe('roof__d_gutter', galv, [(e * (W / 2 + .1), ye, s * (half + .04)), (e * (W / 2 + .1), ye - .2, s * (half - .1)), (e * 6.42, ye - .45, s * 5.06), (e * 6.42, Y(.1), s * 5.06)], .035, 8, .05)
box('roof__e_ridge', shingle, (W + 1.0, .02, .3), (0, Y(RY + .115), 0))
CX, CZ = 3.9, -.72
reds = [M('terracotta', 'brick%d' % i, c) for i, c in enumerate((0x8f5442, 0x7d4638, 0x9c6450))]; mortar = M('stone', 'mortar', 0xa39c90)
def bricks(node, cx, cz, w, d, y0, h, front=False):
    """a stack in running bond, each brick 20 x 6 cm with its joint; front: only the face to +z"""
    box(node, mortar, (w - .012, h, d - .012), (cx, y0 + h / 2, cz))
    for r_ in range(int(h / .075)):
        y = y0 + .0375 + r_ * .075
        for ax, L, at, sides in ((0, w, cz, (1,) if front else (-1, 1)), (2, d, cx, () if front else (-1, 1))):
            n = max(2, round(L / .215)); b = L / n; e = [-L / 2] + [-L / 2 + (i + (.5 if r_ % 2 else 1)) * b for i in range(n)] + ([L / 2] if r_ % 2 else [])
            for u0, u1 in zip(e, e[1:]):
                for s in sides:
                    p = at + s * ((d if ax == 0 else w) / 2 - .003); u = (u0 + u1) / 2
                    box(node, reds[inkit.random.Random(int(u * 1e3) + r_ * 7).randrange(3)], (u1 - u0 - .01, .064, .012) if ax == 0 else (.012, .064, u1 - u0 - .01), (cx + u, y, p) if ax == 0 else (p, y, cz + u))
bricks('roof__f_chimney', CX, CZ, .9, .62, Y(H + 2.4), 1.95); box('roof__f_chimney', brick, (1.0, .12, .72), (CX, Y(H + 4.2), CZ)); box('roof__f_chimney', stone, (1.06, .07, .78), (CX, Y(H + 4.3), CZ)); lathe('roof__f_chimney', M('terracotta', 'flue', 0xb4694a), [(.13, 0), (.13, .35), (.1, .35), (.1, 0)], (CX, Y(H + 4.3), CZ), 14)
# --- porch: the deck, its step, posts, rails, its ceiling, roof
PW = W * .8
for i in range(int(PW / .13)): box('fit__a_porch', porch, (.125, .035, 2.4), (-PW / 2 + .065 + i * .13, F(-.0175), 6.2))
box('fit__a_porch', stone, (PW - .1, .17, 2.2), (0, Y(.08), 6.1)); box('fit__a_porch', porch, (PW, .1625, .03), (0, Y(.0815), 7.385))
box('fit__a_porch', porch, (PW, (FY + UP) / 2, .36), (0, (FY + UP) / 4, 7.58))
for x in (-4.94, -1.69, 1.69, 4.94):
    box('fit__b_posts', white, (.14, 2.45, .14), (x, F(1.225), 7.3)); box('fit__b_posts', white, (.2, .14, .2), (x, F(.07), 7.3)); box('fit__b_posts', white, (.2, .06, .2), (x, F(2.38), 7.3))
def rail(a, b):
    a, b = Vector(a), Vector(b); n = int((b - a).length / .12); ax = b - a; r = (.03, .72, .03)
    for y, h in ((.12, .05), (.86, .06)): beam('fit__c_rails', white, a + Vector((0, y, 0)), b + Vector((0, y, 0)), .07, h)
    for i in range(1, n): box('fit__c_rails', white, r, a + ax * i / n + Vector((0, .49, 0)))
for s in (-1, 1): rail((s * 4.87, F(0), 7.3), (s * 1.76, F(0), 7.3)); rail((s * 5.0, F(0), 7.25), (s * 5.0, F(0), 5.03))
box('fit__d_porchroof', white, (PW + .1, .18, .14), (0, F(2.5), 7.3)); box('fit__d_porchroof', blue, (PW, .02, 2.35), (0, F(2.6), 6.18))
for s in (-1, 1): box('fit__d_porchroof', white, (.1, .18, 2.2), (s * (PW / 2 - .1), F(2.5), 6.15))
q = rotm((.13, 0, 0))
box('fit__d_porchroof', sheath, (PW + .3, .03, 2.65), (0, F(2.79), 6.28), mtx=q)
for i in range(9): box('fit__d_porchroof', shingle, (PW + .36, .012, .35), Vector((0, F(2.81), 6.28)) + q @ Vector((0, .003 * (i % 2) + .004, -1.17 + i * .294)), mtx=q)
box('fit__d_porchroof', white, (PW + .3, .16, .03), (0, F(2.6), 7.58))
pipe('fit__e_light', black_, [(.85, F(1.95), 5.02), (.85, F(2.0), 5.14), (.85, F(1.95), 5.2)], .009, 6, .03); lens = M('own', 'lens', 0xa8a497, 0, .6, emit=0xffe2b0, emit_strength=0.0)
lathe('fit__e_light', black_, [(.07, .0), (.02, .06), (0, .06)], (.85, F(1.9), 5.2), 12); lathe('fit__e_light', lens, [(0, -.14), (.045, -.12), (.05, -.02), (.05, .005)], (.85, F(1.9), 5.2), 12)
for x in (2.2, 3.4):   # two slat chairs of his on the porch
    c = 'fit__f_chairs'
    for sx in (-1, 1):
        beam(c, green, (x + sx * .26, F(0), 6.05), (x + sx * .26, F(.62), 5.98), .04, .05); beam(c, green, (x + sx * .26, F(0), 5.55), (x + sx * .26, F(1.05), 5.35), .04, .05); box(c, green, (.09, .025, .62), (x + sx * .27, F(.61), 5.77))
    for i in range(5): box(c, green, (.52, .02, .085), (x, F(.36 + .012 * i), 5.55 + i * .1))
    for i in range(5): box(c, green, (.09, .62, .02), (x - .21 + i * .105, F(.74), 5.45), (-.19, 0, 0))
    box(c, green, (.52, .05, .03), (x, F(.95), 5.385)); box(c, green, (.52, .05, .04), (x, F(.36), 5.53))
save('farmhouse')
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'farmhouse_in.py')).read())
