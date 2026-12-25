# What stands in the machine shed (run by shed.py): shed_in.glb the hall (lamps, power, oil, tyres, racks, spares), workshop.glb the workshop corner in the north-east, mill.glb the
# roller mill with its auger and the stone flour mill (js/farmshed.js shows each once he owns it). Real sizes: 205 L drum 58 x 88 cm, pallet 1.2 x 1.0 m, tractor tyre 1.75 m, 52 in tool
# chest, 80 gal compressor 60 cm x 1.9 m, 230 A welder on its cart, 8 in grinder; est. for the rest.
import math
P = lambda tag, rgb, r=.45: M('paint', tag, rgb, 0, r)
bl = P('blue', 0x2f5d8a); rd = P('red', 0xa8231c, .35); ye = P('yellow', 0xd8a51d); gn = P('green', 0x3f6b46); bk = P('black', 0x232527, .5); wh = P('white', 0xe6e6e0); gy = P('grey', 0x8b9296); og = P('orange', 0xc9591c); pb = P('peg', 0xb9b3a2, .8)
st = M('steel', 'st', 0x7d8386, .8, .4); zn = M('galvanised', 'zn', 0xb4babd, .8, .4); rb = M('rubber', 'rb', 0x232323, 0, .85); pl = M('pine', 'pal', 0xb9966a, 0, .85); ok = M('oak', 'top', 0xa67c4c, 0, .6); ash_ = M('oak', 'handle', 0xc09a63, 0, .55); br = M('brass', 'br', 0xb08a45, .9, .35)
pw = M('plastic', 'wh', 0xe8e8e2, 0, .4); pr = M('plastic', 'rd', 0xb5281f, 0, .4); pbk = M('plastic', 'bk', 0x1d1e20, 0, .5); pbu = M('plastic', 'bu', 0x2b5fa3, 0, .4); pye = M('plastic', 'ye', 0xe0b21f, 0, .4); pgn = M('plastic', 'gn', 0x2f7a45, 0, .4)
kr = M('kraft', 'box', 0xb08a5c, 0, .85); sack = M('canvas', 'sack', 0xd9cba6, 0, .95); lens = M('own', 'lens', 0xfff0cf, 0, .4); clear = M('own', 'pane', 0xbcd0d6, 0, .1); rag = M('canvas', 'rag', 0x9c4a3c, 0, .95); iron = M('castiron', 'iron', 0x3b3f43, .6, .6); grain = M('straw', 'grain', 0xc99a3f, 0, .9); cur = M('own', 'curtain', 0xb4431c, 0, .4)
def pallet(n, x, z, y=0, turn=0):
    q = rotm((0, turn, 0)); c = Vector((x, Y(y), z)); b = lambda s, p: box(n, pl, s, c + q @ Vector(p), mtx=q)
    for k in (-.45, 0, .45): b((1.2, .078, .09), (0, .06, k)); b((1.2, .02, .1), (0, .011, k))
    for i in range(7): b((.13, .022, 1.0), (-.53 + i * .177, .11, 0))
def drum(n, m, x, z, y=0, h=.88):
    lathe(n, m, [(0, 0), (.285, 0), (.292, .012), (.286, .03), (.286, .29), (.295, .305), (.286, .32), (.286, .57), (.295, .585), (.286, .6), (.286, h - .02), (.292, h), (.28, h), (.276, h - .015), (0, h - .015)], (x, Y(y), z), 22); lathe(n, zn, [(0, 0), (.03, 0), (.03, .02), (0, .02)], (x + .19, Y(y + h - .015), z), 10)
def jug(n, m, x, y, z, k=1.0): box(n, m, (.16 * k, .2 * k, .1 * k), (x, Y(y + .1 * k), z)); lathe(n, m, [(.05 * k, 0), (.022 * k, .035 * k), (.022 * k, .055 * k)], (x - .03 * k, Y(y + .2 * k), z), 10); lathe(n, pbk, [(.025 * k, 0), (.025 * k, .02 * k), (0, .02 * k)], (x - .03 * k, Y(y + .25 * k), z), 10); pipe(n, m, [(x + .01 * k, Y(y + .19 * k), z), (x + .01 * k, Y(y + .24 * k), z), (x + .065 * k, Y(y + .24 * k), z), (x + .065 * k, Y(y + .19 * k), z)], .009 * k, 6)
def tin(n, m, x, y, z, r=.055, h=.13): lathe(n, m, [(0, 0), (r, 0), (r, h), (r * .94, h), (r * .94, h - .006), (0, h - .006)], (x, Y(y), z), 14)
def bigtyre(n, c, r, w, ax='x', lean=0):
    """a tractor tyre with its bars, no rim"""
    q0 = {'x': rotm((0, 0, -math.pi / 2)), 'y': Matrix.Identity(3), 'z': rotm((math.pi / 2, 0, 0))}[ax]; q = rotm((lean, 0, 0)) @ q0 if ax == 'z' else rotm((0, 0, lean)) @ q0; c = Vector(c)
    lathe(n, rb, [(r * .56, -w * .42), (r * .62, -w * .5), (r * .82, -w * .52), (r * .94, -w * .46), (r * .95, w * .46), (r * .82, w * .52), (r * .62, w * .5), (r * .56, w * .42), (r * .53, 0), (r * .56, -w * .42)], c, 32, mtx=q)
    for i in range(40):
        a = i / 40 * math.tau; s = 1 if i % 2 else -1; e = Vector((math.cos(a), 0, math.sin(a))); t = Vector((-math.sin(a), 0, math.cos(a))); up = Vector((0, 1, 0)); d = (up * s + t * .75).normalized(); m_ = Matrix((e, d, e.cross(d))).transposed()
        box(n, rb, (.05 * r, w * .62, .055), c + q @ (e * r * .97 + up * (s * w * .23)), mtx=q @ m_)
def lamp(n, x, z, y=4.9):
    box(n, wh, (1.25, .05, .3), (x, Y(y), z)); [box(n, wh, (1.25, .008, .1), (x, Y(y - .035), z + s * .19), (s * .7, 0, 0)) for s in (-1, 1)]; [box(n, lens, (1.18, .012, .07), (x, Y(y - .03), z + s * .075)) for s in (-1, 1)]
    for s in (-1, 1): pipe(n, zn, [(x + s * .5, Y(y + .02), z), (x + s * .5, Y(under(z) - .18), z)], .004, 4)
# --- lamps, power: the panel by the man door, conduit along the eave, drops to switches and sockets
for x in (-12.7, -7.5, -2.1, 2.1, 7.5, 12.7):
    for z in (-5.0, 1.1): lamp('fit__lamps', x, z)
for z in (-5.0, 1.1): pipe('fit__conduit', zn, [(-13.3, Y(4.96), z + .16), (13.3, Y(4.96), z + .16)], .011, 6)
for z0, z1 in ((7.84, 1.26),): pipe('fit__conduit', zn, [(3.55, Y(1.95), z0), (3.55, Y(5.45), z0), (3.55, Y(5.6), 7.0), (3.55, Y(4.96), z1), (3.55, Y(4.96), -4.84)], .013, 6, .08)
def outlet(n, x, y, z, side): s = {'f': (.075, .12, .05), 'b': (.075, .12, .05), 'e': (.05, .12, .075), 'w': (.05, .12, .075)}[side]; box(n, zn, s, (x, Y(y), z)); d = {'f': (0, 0, -.028), 'b': (0, 0, .028), 'e': (-.028, 0, 0), 'w': (.028, 0, 0)}[side]; [box(n, pbk, (.025, .03, .004) if side in 'fb' else (.004, .03, .025), (x + d[0], Y(y + v), z + d[2])) for v in (-.028, .028)]
n = 'fit__panel'; box(n, gy, (.42, .85, .13), (3.55, Y(1.55), 7.83)); box(n, gy, (.36, .72, .012), (3.55, Y(1.53), 7.76)); box(n, st, (.025, .09, .02), (3.42, Y(1.5), 7.75)); box(n, ye, (.09, .07, .002), (3.62, Y(1.8), 7.752))
box(n, zn, (.075, .12, .05), (2.86, Y(1.2), 7.86)); [box(n, pbk, (.012, .028, .02), (2.845 + i * .03, Y(1.2), 7.83)) for i in range(2)]; pipe(n, zn, [(2.86, Y(1.26), 7.86), (2.86, Y(2.3), 7.86), (3.5, Y(2.3), 7.86), (3.5, Y(1.97), 7.86)], .011, 6, .06)
for d in DOORS: o = 3.9 if d > 0 else -3.55; box(n, gy, (.09, .16, .06), (o, Y(1.1), 7.85)); [lathe(n, m_, [(.018, 0), (.018, .02), (0, .02)], (o, Y(1.1 + v), 7.82), 10, 'z', mtx=rotm((-math.pi / 2, 0, 0))) for v, m_ in ((.045, pgn), (0, pr), (-.045, pbk))]; pipe(n, zn, [(o, Y(1.18), 7.86), (o, Y(5.4), 7.86)], .009, 6)
# --- safety by the door: extinguisher, first aid, brooms and shovels on a rail
n = 'fit__safety'; lathe(n, rd, [(0, 0), (.08, 0), (.08, .4), (.05, .47), (.025, .5)], (1.05, Y(.95), 7.74), 14); lathe(n, bk, [(.03, 0), (.03, .05), (0, .05)], (1.05, Y(1.45), 7.74), 10); pipe(n, bk, [(1.05, Y(1.48), 7.74), (.94, Y(1.42), 7.74), (.94, Y(1.05), 7.74)], .009, 6, .05); box(n, zn, (.1, .04, .1), (1.05, Y(1.2), 7.82)); box(n, wh, (.32, .32, .1), (.55, Y(1.6), 7.83)); box(n, pgn, (.14, .045, .003), (.55, Y(1.6), 7.778)); box(n, pgn, (.045, .14, .003), (.55, Y(1.6), 7.777))
n = 'fit__rail'; box(n, ash_, (2.6, .09, .025), (-1.9, Y(1.62), 7.85)); RAIL = [-3.0, -2.6, -2.2, -1.8, -1.4, -1.0]
for i, x in enumerate(RAIL):
    [pipe(n, zn, [(x + s * .03, Y(1.62), 7.83), (x + s * .03, Y(1.62), 7.76), (x + s * .03, Y(1.65), 7.74)], .005, 5) for s in (-1, 1)]
    if i == 5: continue   # (the broom's own place: it is in his hands when he sweeps, tool__broom)
    pipe(n, ash_, [(x, Y(1.7), 7.76), (x, Y(.42 if i % 2 else .5), 7.76)], .016, 8)
    if i in (0, 2): box(n, st, (.26, .34, .012), (x, Y(.3), 7.76), (.08, 0, 0)); box(n, st, (.26, .03, .03), (x, Y(.47), 7.76))
    elif i == 1: box(n, st, (.36, .05, .03), (x, Y(.42), 7.76)); [pipe(n, st, [(x - .16 + k * .08, Y(.42), 7.76), (x - .16 + k * .08, Y(.28), 7.74)], .005, 5) for k in range(5)]
    elif i == 3: [pipe(n, st, [(x - .09 + k * .06, Y(.44), 7.76), (x - .09 + k * .06, Y(.12), 7.75)], .006, 5) for k in range(4)]; pipe(n, st, [(x - .09, Y(.44), 7.76), (x + .09, Y(.44), 7.76)], .007, 5)
    else: box(n, st, (.6, .1, .02), (x, Y(.4), 7.76))
box(n, bl, (.32, .012, .26), (-.35, Y(.02), 7.68)); [box(n, bl, (.012, .08, .26), (-.35 + s * .16, Y(.06), 7.68)) for s in (-1, 1)]; box(n, bl, (.32, .1, .012), (-.35, Y(.065), 7.81)); pipe(n, bl, [(-.35, Y(.1), 7.8), (-.35, Y(.85), 7.84)], .01, 6)
# --- oil and grease on a spill pallet: three drums with pumps, a grease keg, cans, funnels and jugs on a shelf over it
n = 'fit__oil_a'; box(n, pye, (2.0, .14, .8), (-10.6, Y(.07), -7.3)); [box(n, pbk, (1.86, .012, .05), (-10.6, Y(.146), -7.6 + k * .1)) for k in range(7)]
for k, m_ in enumerate((bl, bk, rd)):
    x = -11.22 + k * .62; drum(n, m_, x, -7.3, .152); box(n, wh, (.2, .16, .002), (x, Y(.62), -7.013))
    pipe(n, st, [(x - .19, Y(1.0), -7.3), (x - .19, Y(1.42), -7.3), (x - .19, Y(1.45), -7.05), (x - .19, Y(1.33), -7.02)], .014, 8, .05); pipe(n, st, [(x - .19, Y(1.4), -7.3), (x - .06, Y(1.56), -7.3)], .009, 6); lathe(n, iron, [(.03, 0), (.035, .06), (.02, .1)], (x - .19, Y(1.3), -7.3), 10)
lathe(n, rd, [(0, 0), (.18, 0), (.18, .45), (.185, .46), (.185, .48), (0, .48)], (-9.3, Y(0), -7.3), 18); pipe(n, st, [(-9.3, Y(.48), -7.3), (-9.3, Y(.9), -7.3), (-9.12, Y(1.02), -7.3)], .013, 8); pipe(n, pbk, [(-9.3, Y(.55), -7.3), (-9.1, Y(.62), -7.15), (-9.05, Y(.3), -7.05), (-9.18, Y(.1), -7.0), (-9.35, Y(.05), -7.0), (-9.5, Y(.02), -7.05)], .008, 6, .08)
n = 'fit__oil_shelf'; box(n, zn, (2.3, .025, .32), (-10.6, Y(1.8), -7.66)); [beam(n, zn, (-10.6 + s * 1.05, Y(1.5), -7.8), (-10.6 + s * 1.05, Y(1.79), -7.54), .03, .02) for s in (-1, 0, 1)]
for k, m_ in enumerate((pye, pye, pbk, pr, pbu, pbu, pw, pgn)): jug(n, m_, -11.6 + k * .2, 1.813, -7.64)
for k in range(4): tin(n, (rd, bl, ye, wh)[k], -9.96 + k * .15, 1.813, -7.62)
for k in range(3): lathe(n, (pye, pr, zn)[k], [(.012, 0), (.014, .1), (.09 + k * .02, .22), (.093 + k * .02, .24), (.088 + k * .02, .22), (.01, .1)], (-11.4 + k * .3, Y(1.2), -7.72), 14); [pipe(n, zn, [(-11.4 + k * .3, Y(1.44), -7.87), (-11.4 + k * .3, Y(1.44), -7.62)], .004, 4) for k in range(3)]
# --- tyres: spares for the tractor in a steel rack, two small ones flat, tubes on hooks
n = 'fit__tyres'
for k in range(2): bigtyre(n, (-6.75 + k * .62, Y(.84), -6.98), .84, .5)
bigtyre(n, (-5.35, Y(.63), -7.18), .62, .36)
for x in (-7.15, -4.95): [pipe(n, bl, [(x, Y(0), z), (x, Y(1.25), z)], .024, 8) for z in (-7.66, -6.3)]; [pipe(n, bl, [(x, Y(y), -7.66), (x, Y(y), -6.3)], .02, 8) for y in (.1, 1.2)]
for z in (-7.66, -6.3): pipe(n, bl, [(-7.15, Y(.1), z), (-4.95, Y(.1), z)], .02, 8)
pipe(n, bl, [(-7.15, Y(1.2), -7.66), (-4.95, Y(1.2), -7.66)], .02, 8)
for k in range(3): bigtyre(n, (-3.9, Y(.13 + k * .25), -7.35), .4, .24, 'y')
for k in range(3): torus(n, rb, (-6.5 + k * .75, Y(1.98), -7.79), .28, .035, 'z', 22, 7); pipe(n, zn, [(-6.5 + k * .75, Y(2.22), -7.87), (-6.5 + k * .75, Y(2.22), -7.72), (-6.5 + k * .75, Y(2.26), -7.71)], .008, 6)
# --- pallet rack along the west wall: spares of the tools, twine, wrap, drums
n = 'fit__rack'; X0, X1 = -14.5, -13.45
for z in (-6.9, -4.2, -1.5):
    for x in (X0, X1): box(n, bl, (.09, 3.3, .09), (x, Y(1.65), z)); box(n, zn, (.14, .008, .14), (x, Y(.004), z))
    for k in range(5): beam(n, bl, (X0, Y(.3 + k * .6), z), (X1, Y(.3 + (k + (1 if k < 5 else 0)) * .6), z), .03, .03)
for y in (1.25, 2.55):
    for z0, z1 in ((-6.9, -4.2), (-4.2, -1.5)):
        for x in (X0, X1): box(n, og, (.05, .11, z1 - z0 - .09), (x, Y(y), (z0 + z1) / 2))
        for k in range(12): box(n, zn, (1.0, .012, .03), ((X0 + X1) / 2, Y(y + .061), z0 + .22 + k * .205))
g = 'fit__rack_goods'
for z in (-6.2, -4.95): pallet(g, -13.97, z, 0, math.pi / 2)
for i in range(4): [box(g, sack, (.42, .13, .62), (-14.22 + s * .48, Y(.19 + i * .125), -6.2 + (.02 if i % 2 else -.02)), (0, (.04 if i % 2 else -.05) + s * .02, 0)) for s in (0, 1)]
drum(g, pbu, -14.2, -5.25, .121); drum(g, pbu, -13.72, -4.72, .121)
for z in (-3.55, -2.25): pallet(g, -13.97, z, 0, math.pi / 2)
box(g, pl, (.95, .5, .95), (-13.97, Y(.372), -3.55)); [box(g, pl, (.97, .09, .02), (-13.97, Y(.2 + k * .17), -3.55 + s * .485)) for k in range(3) for s in (-1, 1)]; [beam(g, iron, (-14.3 + k * .13, Y(.64), -3.8), (-14.3 + k * .13, Y(.7), -3.3), .05, .012) for k in range(6)]   # a crate of plough points
for i in range(3):
    for s in (-1, 1): lathe(g, (pgn, wh)[i % 2], [(.04, -.6), (.14, -.6), (.14, .6), (.04, .6)], (-13.97 + s * .2 + .0, Y(.27 + i * .25), -2.25), 14, 'z')   # net wrap
for i in range(5): box(g, kr, (.5, .3, .42), (-14.1 + .05 * (i % 2), Y(1.47), -6.5 + i * .49), (0, .05 * ((i * 7) % 3 - 1), 0)); box(g, wh, (.002, .1, .16), (-13.84 + .05 * (i % 2), Y(1.5), -6.5 + i * .49), (0, .05 * ((i * 7) % 3 - 1), 0))
for i in range(6): lathe(g, (og, pbu)[i % 2], [(.03, 0), (.13, 0), (.14, .05), (.14, .22), (.13, .27), (.03, .27)], (-14.2 + .33 * (i % 2), Y(1.325), -3.85 + .32 * (i // 2 * 1)), 16)   # twine
box(g, gn, (.55, .28, .8), (-13.97, Y(1.47), -2.2)); box(g, bk, (.57, .03, .82), (-13.97, Y(1.62), -2.2))
for i in range(4): box(g, kr, (.7, .34, .5), (-14.0, Y(2.79), -6.45 + i * .57), (0, .03 * (i % 3 - 1), 0))
for i in range(3): lathe(g, wh, [(.04, -.38), (.12, -.38), (.12, .38), (.04, .38)], (-14.25 + i * .27, Y(2.74), -3.3), 14, 'z')
for i in range(8): torus(g, rb, (-13.97, Y(2.65 + i * .035), -2.2), .24 + .015 * (i % 3), .016, 'y', 18, 5)
# --- on the west wall forward of it: discs and sweeps on pins, chains, hitch things
n = 'fit__spares'; box(n, pl, (.04, 1.0, 4.6), (-14.76, Y(1.6), 3.7)); [box(n, pl, (.06, 1.6, .09), (-14.79, Y(1.6), 1.55 + i * 2.15)) for i in range(3)]
for i in range(4):
    z = 1.95 + i * .56; pipe(n, st, [(-14.76, Y(1.78), z), (-14.5, Y(1.8), z)], .012, 6)
    for k in range(3): lathe(n, iron, [(.03, .02), (.12, .012), (.25, -.015), (.255, -.018), (.25, -.02), (.12, .007), (.03, .014)], (-14.7 + k * .06, Y(1.78), z), 20, 'x')
for i in range(5):
    z = 4.3 + i * .36; pipe(n, st, [(-14.76, Y(1.95), z), (-14.64, Y(1.95), z), (-14.63, Y(1.99), z)], .009, 6); m_ = (st, iron, rd, st, iron)[i]
    if i in (0, 3): [torus(n, m_, (-14.65, Y(1.9 - k * .055), z), .028, .008, 'xz'[k % 2], 10, 5) for k in range(14 - i)]
    elif i == 2: pipe(n, m_, [(-14.65, Y(1.95), z), (-14.65, Y(1.35), z)], .022, 8); [lathe(n, st, [(.02, -.03), (.04, -.02), (.04, .02), (.02, .03)], (-14.65, Y(v), z), 10, 'x') for v in (1.35, 1.93)]
    else: pipe(n, m_, [(-14.65, Y(1.95), z - .05), (-14.65, Y(1.5), z - .09), (-14.65, Y(1.4), z), (-14.65, Y(1.5), z + .09), (-14.65, Y(1.95), z + .05)], .014, 6, .05)
n = 'fit__ladder'; [box(n, og, (3.6, .08, .03), (-1.4, Y(v), -7.8)) for v in (1.5, 1.9)]; [pipe(n, zn, [(-3.0 + i * .3, Y(1.5), -7.8), (-3.0 + i * .3, Y(1.9), -7.8)], .015, 6) for i in range(12)]; [pipe(n, bk, [(x, Y(1.4), -7.9), (x, Y(1.4), -7.74), (x, Y(1.47), -7.73)], .009, 6) for x in (-2.6, -.2)]
n = 'fit__bags'; pallet(n, -1.0, -7.2); [box(n, (sack, kr)[k % 2], (.56, .13, .44), (-1.29 + (k % 2) * .58, Y(.19 + (k // 4) * .128), -7.44 + ((k // 2) % 2) * .47), (0, .03 * (k % 3 - 1), 0)) for k in range(14)]
pallet(n, 1.0, -7.2, 0); pallet(n, 1.0, -7.2, .124); pallet(n, 1.02, -7.18, .248, .04)
# (the marks on the floor are one picture: shed_floor.py)
# --- THE REPAIR BAY between the two doors: a hay wagon's running gear, its rear axle up on stands, one wheel off and lying beside it, the hub open; the jack, a creeper, a lamp on a
# tripod with its cable, an air hose from the column with the impact wrench, a pan, a bucket, blocks, an open box of parts
gr = P('gear', 0x8a4030, .75); gc = P('rim', 0xcdbf98, .6); n = 'fit__bay'; gx, zf, zr, tr, wr = -2.25, 1.55, -1.45, .86, .36
def wheel(c, ax, on=True):
    bigtyre(n, c, wr, .2, ax); m_ = rotm((0, 0, -math.pi / 2)) if ax == 'x' else Matrix.Identity(3)
    lathe(n, gc, [(.2, -.085), (.205, -.09), (.19, -.05), (.17, -.01), (.06, .0), (.06, .006), (.17, -.004), (.195, .05), (.205, .09), (.2, .085)], c, 20, mtx=m_)
    [lathe(n, zn, [(0, -.014), (.011, -.014), (.011, .016), (0, .016)], Vector(c) + m_ @ Vector((math.cos(a) * .1, 0, math.sin(a) * .1)), 6, mtx=m_) for a in [i / 5 * math.tau for i in range(5)]] if on else None
up_ = .07   # (the rear axle is jacked up that far)
for z, u in ((zf, 0), (zr, up_)):
    box(n, gr, (1.46, .09, .09), (gx, Y(wr + u), z)); box(n, gr, (1.0, .1, .1), (gx, Y(wr + .2 + u), z)); [box(n, gr, (.08, .16, .1), (gx + s * .42, Y(wr + .1 + u), z)) for s in (-1, 1)]; [box(n, gr, (.04, .26, .09), (gx + s * .5, Y(wr + .36 + u), z)) for s in (-1, 1)]
    for s in (-1, 1): lathe(n, iron, [(.0, -.06), (.05, -.06), (.055, .0), (.075, .01), (.075, .022), (.04, .03), (.04, .07), (0, .075)] if s > 0 else [(0, -.075), (.04, -.07), (.04, -.03), (.075, -.022), (.075, -.01), (.055, 0), (.05, .06), (0, .06)], (gx + s * (tr - .06), Y(wr + u), z), 14, 'x')
beam(n, gr, (gx, Y(wr + .06), zf), (gx, Y(wr + up_ + .06), zr), .09, .09); [beam(n, gr, (gx, Y(wr + .05), zf - 1.1), (gx + s * .55, Y(wr + up_ + .04), zr + .03), .05, .05) for s in (-1, 1)]
pipe(n, gr, [(gx, Y(wr), zf + .05), (gx, Y(wr - .02), zf + .5), (gx, Y(.16), zf + 1.75)], .035, 8, .1); torus(n, iron, (gx, Y(.15), zf + 1.82), .06, .016, 'y', 14, 6); box(n, pl, (.3, .1, .14), (gx, Y(.05), zf + 1.6)); [beam(n, gr, (gx + s * .5, Y(wr), zf + .02), (gx, Y(wr - .02), zf + .55), .04, .04) for s in (-1, 1)]
[wheel((gx + s * tr, Y(wr), zf), 'x') for s in (-1, 1)]; wheel((gx + tr, Y(wr + up_), zr), 'x'); wheel((gx - 1.12, Y(.11), zr + .95), 'y', False)
[lathe(n, zn, [(0, -.02), (.008, -.02), (.008, .02), (0, .02)], (gx - tr + .02, Y(wr + up_ + math.cos(a) * .058), zr + math.sin(a) * .058), 6, 'x') for a in [i / 5 * math.tau for i in range(5)]]
for s in (-1, 1):   # the stands
    c = (gx + s * .55, zr); [beam(n, ye, (c[0] + sx * .12, Y(0), c[1] + sz * .12), (c[0] + sx * .025, Y(.27), c[1] + sz * .025), .03, .008) for sx in (-1, 1) for sz in (-1, 1)]; [box(n, ye, (.2, .02, .012), (c[0], Y(.1), c[1] + sz * .085)) for sz in (-1, 1)]; pipe(n, st, [(c[0], Y(.22), c[1]), (c[0], Y(.372), c[1])], .018, 8); box(n, st, (.09, .014, .06), (c[0], Y(.378), c[1]))
# the floor jack, its handle up; the creeper; pan, bucket, blocks, box, rag, the nuts in a tin
j = (gx + .02, -2.25); [box(n, rd, (.012, .12, .56), (j[0] + s * .11, Y(.11), j[1])) for s in (-1, 1)]; [lathe(n, iron, [(0, -.02), (.05, -.02), (.05, .02), (0, .02)], (j[0] + s * .14, Y(.05), j[1] + e), 12, 'x') for s in (-1, 1) for e in (-.24, .24)]; beam(n, rd, (j[0], Y(.12), j[1] - .1), (j[0], Y(.2), j[1] + .24), .1, .04); lathe(n, iron, [(0, 0), (.05, 0), (.05, .02), (0, .02)], (j[0], Y(.22), j[1] + .25), 12); pipe(n, st, [(j[0], Y(.14), j[1] - .22), (j[0], Y(1.0), j[1] - .75)], .014, 8); pipe(n, pbk, [(j[0], Y(.87), j[1] - .67), (j[0], Y(1.02), j[1] - .762)], .018, 8)
q = rotm((0, .25, 0)); c = Vector((-.62, 0, -.35)); b = lambda m_, s_, p_: box(n, m_, s_, c + q @ Vector((p_[0], Y(p_[1]), p_[2])), mtx=q); b(pbk, (.44, .03, .95), (0, .085, 0)); b(rd, (.3, .05, .2), (0, .12, -.36)); [b(st, (.03, .025, .98), (s * .22, .075, 0)) for s in (-1, 1)]
[lathe(n, pbk, [(0, -.012), (.028, -.012), (.028, .012), (0, .012)], c + q @ Vector((sx * .2, Y(.034), sz * .4)), 10, 'x') for sx in (-1, 1) for sz in (-1, 0, 1)]; [lathe(n, st, [(0, .0), (.012, 0), (.012, .035), (0, .035)], c + q @ Vector((sx * .2, Y(.035), sz * .4)), 6) for sx in (-1, 1) for sz in (-1, 0, 1)]
lathe(n, pbk, [(0, .004), (.2, .004), (.23, .09), (.222, .09), (.195, .012), (0, .012)], (gx - tr + .02, Y(0), zr - .02), 18); lathe(n, zn, [(0, .004), (.11, .004), (.145, .27), (.152, .275), (.14, .27), (.108, .012), (0, .012)], (-3.75, Y(0), -.95), 18); torus(n, zn, (-3.75, Y(.27), -.95), .146, .004, 'x', 14, 4, 0, math.pi)
for k in range(3): box(n, pl, (.4, .09, .14), (-3.72, Y(.045 + k * .09), .75), (0, (.1, -.25, .4)[k], 0))
box(n, kr, (.36, .2, .3), (-.72, Y(.1), 1.25), (0, .3, 0)); lathe(n, iron, [(.03, 0), (.055, 0), (.055, .03), (.03, .03)], (-.72, Y(.2), 1.22), 14); tin(n, bl, -3.45, 0, -1.95, .05, .07); box(n, rag, (.26, .012, .2), (-3.4, Y(.006), -1.55), (0, .7, 0)); box(n, st, (.3, .012, .03), (-3.15, Y(.006), -.95), (0, .5, 0))
# the lamp on its tripod, its cable to the column; the air drop on the column, the hose over the floor to the wrench
t = (-3.6, -2.55); [pipe(n, bk, [(t[0], Y(.55), t[1]), (t[0] + math.cos(a) * .36, Y(0), t[1] + math.sin(a) * .36)], .011, 6) for a in (.5, 2.6, 4.7)]; pipe(n, bk, [(t[0], Y(.4), t[1]), (t[0], Y(1.35), t[1])], .013, 8); q = rotm((0, .85, 0)) @ rotm((.45, 0, 0)); c = Vector((t[0], Y(1.4), t[1])); box(n, ye, (.3, .2, .07), c, mtx=q); box(n, lens, (.26, .16, .01), c + q @ Vector((0, 0, .037)), mtx=q); torus(n, bk, c + q @ Vector((0, .1, 0)), .05, .008, 'z', 10, 5, 0, math.pi)
box(n, gy, (.1, .16, .06), (0, Y(1.25), -7.36)); pipe(n, zn, [(0, Y(1.33), -7.35), (0, Y(4.9), -7.35), (0, Y(4.96), -5.0)], .009, 6, .05); pipe('stock__hoses', og, [c + q @ Vector((0, -.05, -.04)), (t[0] - .05, Y(.6), t[1] - .1), (t[0] - .1, Y(.02), t[1] - .4), (-2.9, Y(.012), -4.0), (-3.2, Y(.012), -5.0), (-1.9, Y(.012), -5.9), (-.35, Y(.012), -6.2), (-.02, Y(.03), -7.1), (0, Y(1.17), -7.33)], .007, 6, .3)
pipe(n, zn, [(.16, Y(4.9), -7.4), (.16, Y(1.2), -7.4)], .013, 8); box(n, bl, (.05, .12, .05), (.16, Y(1.35), -7.4)); lathe(n, br, [(0, -.06), (.014, -.06), (.014, 0), (0, 0)], (.16, Y(1.2), -7.4), 8)
pipe('stock__hoses', pr, [(.16, Y(1.15), -7.4), (.17, Y(.4), -7.36), (.2, Y(.014), -7.0), (.1, Y(.014), -5.4), (-1.2, Y(.014), -4.6), (-1.0, Y(.014), -3.4), (-2.6, Y(.014), -3.2), (-3.5, Y(.014), -2.1), (-3.35, Y(.03), -1.28)], .009, 6, .4)
box(n, st, (.06, .07, .16), (-3.33, Y(.035), -1.17), (0, .15, 0)); box(n, pbk, (.045, .05, .13), (-3.4, Y(.03), -1.24), (0, 1.3, 0)); lathe(n, st, [(0, 0), (.018, 0), (.018, .07), (0, .07)], (-3.32, Y(.04), -1.09), 8, 'z')
# --- what stands about along the walls: buckets, a shop vac, boots, a scrap drum, a tarp on a pallet, cans, a clock and a calendar (the chaff in the corners is in the floor's picture: shed_floor.py)
n = 'fit__about'
for k in range(4): lathe(n, (pw, pye, pw, bl)[k], [(0, 0), (.125, 0), (.15, .3), (.156, .3), (.156, .32), (.146, .32)], (11.75, Y(k * .06), 7.5), 16)
lathe(n, zn, [(0, .004), (.13, .004), (.17, .28), (.178, .285), (.165, .28), (.127, .012), (0, .012)], (12.2, Y(0), 7.55), 16)
lathe(n, pbk, [(0, .08), (.2, .08), (.21, .42), (.2, .44), (0, .44)], (4.0, Y(0), 7.4), 18); lathe(n, pr, [(.205, .44), (.2, .52), (.12, .62), (0, .63)], (4.0, Y(0), 7.4), 18); [lathe(n, pbk, [(0, -.015), (.035, -.015), (.035, .015), (0, .015)], (4.0 + sx * .16, Y(.035), 7.4 + sz * .16), 10, 'x') for sx in (-1, 1) for sz in (-1, 1)]; pipe(n, pbk, [(4.0, Y(.36), 7.2), (4.0, Y(.34), 7.05), (3.6, Y(.1), 6.98), (3.45, Y(.03), 7.35), (3.5, Y(.03), 7.65), (3.62, Y(.5), 7.72)], .022, 8, .12)
for s in (0, 1): box(n, pgn, (.1, .1, .28), (1.35 + s * .13, Y(.05), 7.6), (0, .1 * s, 0)); lathe(n, pgn, [(.055, .08), (.06, .34), (.052, .34), (.05, .1)], (1.35 + s * .13, Y(0), 7.67), 12)
drum(n, rd, -11.6, 7.45, 0, .7); [pipe(n, (iron, st, zn)[k % 3], [(-11.6 + math.cos(k * 1.3) * .1, Y(.3), 7.45 + math.sin(k * 1.3) * .1), (-11.6 + math.cos(k * 1.3) * .24, Y(1.0 + .1 * (k % 3)), 7.45 + math.sin(k * 1.3) * .2)], .012 + .004 * (k % 2), 6) for k in range(6)]
pallet(n, 13.6, 7.25); box(n, bl, (.95, .22, .75), (13.6, Y(.232), 7.25), (0, .04, 0)); box(n, bl, (.8, .1, .6), (13.62, Y(.39), 7.24), (0, -.06, 0)); pipe(n, pye, [(13.15, Y(.45), 7.0), (13.6, Y(.455), 7.3), (14.0, Y(.45), 7.1)], .006, 5, .2)
for k, m_ in enumerate((pr, pr, pye)): jug(n, m_, -12.5 - k * .42, 0, 7.55, 1.9)
lathe(n, wh, [(0, 0), (.15, 0), (.15, .03), (.16, .035), (.16, 0)], (.55, Y(2.25), 7.84), 22, mtx=rotm((-math.pi / 2, 0, 0))); [box(n, bk, (.008, l, .002), (.55 + math.sin(a) * l / 2, Y(2.25) + math.cos(a) * l / 2, 7.805), (0, 0, -a)) for l, a in ((.08, .9), (.12, 3.6))]
box(n, wh, (.3, .42, .004), (-.35, Y(1.75), 7.86)); box(n, bl, (.3, .2, .005), (-.35, Y(1.86), 7.858)); [box(n, gy, (.26, .003, .005), (-.35, Y(1.56 + i * .035), 7.857)) for i in range(5)]
# --- the broom, by itself: his hands take it (js/farmshed.js); at rest on the rail
n = 'tool__broom'; pipe(n, ash_, [(0, .1, 0), (0, 1.2, 0)], .013, 8); box(n, ash_, (.45, .045, .07), (0, .1, 0)); [box(n, M('straw', 'bristle', 0xb08d4a, 0, .95), (.026, .08, .056), (-.21 + i * .03, .04, 0), (0, 0, .03 * math.sin(i * 2.1))) for i in range(15)]
save('shed_in')

# --- THE WORKSHOP CORNER ------------------------------------------------------------------------------------------------------------------------------
n = 'fit__bench'; BY = .92
for x in (5.1, 6.7, 8.3, 9.9): [box(n, bl, (.07, BY - .06, .07), (x, Y((BY - .06) / 2), z)) for z in (-7.66, -6.98)]; box(n, bl, (.06, .06, .62), (x, Y(.22), -7.32)); box(n, bl, (.06, .06, .62), (x, Y(BY - .1), -7.32))
for z in (-7.66, -6.98): box(n, bl, (4.8, .07, .05), (7.5, Y(BY - .1), z))
for i in range(6): box(n, ok, (4.96, .06, .133), (7.5, Y(BY - .03), -7.66 + i * .134))
box(n, ok, (4.8, .025, .6), (7.5, Y(.26), -7.32))
for i in range(3): x = 5.95 + i * .52; box(n, gy, (.48, .15, .55), (x, Y(.72), -7.27)); box(n, gy, (.49, .16, .02), (x, Y(.72), -6.985)); pipe(n, st, [(x - .08, Y(.73), -6.975), (x - .08, Y(.73), -6.945), (x + .08, Y(.73), -6.945), (x + .08, Y(.73), -6.975)], .006, 6)
g = 'fit__bench_under'
for i, m_ in enumerate((kr, pgn, kr, pbk)): box(g, m_, (.42, .28, .4), (5.45 + i * .5, Y(.415), -7.3), (0, .06 * (i % 3 - 1), 0))
for i in range(3): drum(g, (rd, bl, wh)[i], 8.0 + i * .001, -7.3 + i * .0001, .275, .3) if i == 0 else tin(g, (rd, bl, wh)[i], 8.55 + i * .22, .275, -7.3, .09, .24)
# the vise on the bench's east end
n = 'fit__vise'; V = lambda x, y, z: (9.3 + x, Y(BY + y), -7.02 + z)
lathe(n, bl, [(0, 0), (.1, 0), (.1, .025), (.06, .04), (.055, .08)], V(0, 0, -.02), 16); box(n, bl, (.1, .07, .22), V(0, .11, -.02)); box(n, bl, (.15, .1, .06), V(0, .165, -.045)); box(n, st, (.152, .03, .012), V(0, .2, -.012)); box(n, bl, (.15, .1, .055), V(0, .165, .075)); box(n, st, (.152, .03, .012), V(0, .2, .042)); box(n, bl, (.07, .05, .2), V(0, .115, .12)); pipe(n, st, [V(0, .115, .2), V(0, .115, .27)], .013, 10); pipe(n, st, [V(-.12, .1, .26), V(.12, .13, .26)], .008, 8); [lathe(n, st, [(0, -.012), (.013, 0), (0, .012)], V(s * .12, .115 + s * .015, .26), 8) for s in (-1, 1)]
for a in range(4): bolt(n, zn, V(.08 * math.cos(a * 1.571 + .785), .022, -.02 + .08 * math.sin(a * 1.571 + .785)), 'y', .011)
# the grinder on its own post before the bench's west end: two wheels, guards, rests, eye shields, a water pot
n = 'fit__grinder'; G = lambda x, y, z: (4.35 + x, Y(1.02 + y), -6.95 + z)
lathe(n, iron, [(0, 0), (.2, 0), (.2, .025), (.06, .05), (.045, .1), (.045, .84), (.11, .87), (.11, .885), (0, .885)], (4.35, Y(0), -6.95), 18); box(n, gy, (.2, .05, .16), G(0, -.11, 0)); lathe(n, gy, [(0, -.14), (.05, -.14), (.08, -.11), (.082, .11), (.05, .14), (0, .14)], G(0, 0, 0), 18, 'x')
for s in (-1, 1):
    lathe(n, M('stone', 'wheel', 0x9aa0a6 if s < 0 else 0xb9b2a4, 0, .95), [(0, -.0127), (.1016, -.0127), (.1016, .0127), (0, .0127)], G(s * .19, 0, 0), 28, 'x', False); pipe(n, st, [G(s * .13, 0, 0), G(s * .24, 0, 0)], .008, 8); lathe(n, zn, [(.03, -.018), (.03, .018)], G(s * .19, 0, 0), 14, 'x')
    pts = [(math.cos(a) * .116, math.sin(a) * .116) for a in [(.25 + i * .15) * math.pi for i in range(10)]]   # the guard, open to the front
    for (z0, y0), (z1, y1) in zip(pts, pts[1:]): beam(n, gy, G(s * .19, y0, z0), G(s * .19, y1, z1), .05, .004)
    box(n, st, (.07, .008, .05), G(s * .19, -.012, .13)); beam(n, st, G(s * .19, -.02, .12), G(s * .13, -.09, .05), .02, .006); box(n, clear, (.08, .07, .003), G(s * .19, .11, .13), (-.5, 0, 0)); pipe(n, st, [G(s * .15, .1, .06), G(s * .15, .13, .12)], .004, 5)
box(n, pbk, (.03, .04, .012), G(0, -.11, .085)); tin(n, zn, 4.35, .72, -6.78, .06, .1); pipe(n, zn, [(4.35, Y(.75), -6.9), (4.35, Y(.75), -6.84)], .008, 6); pipe(n, pbk, [G(0, -.1, -.08), G(0, -.5, -.12), G(.02, -.98, -.2), (4.4, Y(.05), -7.8), (4.4, Y(1.15), -7.85)], .006, 6, .1)
# tools on the wall over the bench: a grey peg board, every one hung on its own hooks; rows of small bins for bolts
n = 'fit__pegs'; box(n, pb, (3.1, 1.12, .018), (6.65, Y(1.72), -7.84)); [box(n, pl, (3.14, .035, .05), (6.65, Y(v), -7.85)) for v in (1.15, 2.29)]
hook = lambda x, y: pipe(n, zn, [(x, Y(y), -7.83), (x, Y(y), -7.79), (x, Y(y + .015), -7.785)], .003, 5); Z = -7.808
for i in range(12):   # combination spanners, 8 to 30 mm
    x, l = 5.25 + i * .085, .13 + i * .017; hook(x, 2.2); torus(n, st, (x, Y(2.19), Z), .009 + i * .0009, .004, 'z', 12, 5); box(n, st, (.011 + i * .0005, l, .005), (x, Y(2.18 - l / 2), Z)); [box(n, st, (.007, .03, .007), (x + s * (.008 + i * .0006), Y(2.18 - l - .008), Z), (0, 0, s * .2)) for s in (-1, 1)]
for i in range(8): x = 6.4 + i * .075; hook(x, 2.18); lathe(n, (pr, pye)[i % 2], [(0, 0), (.013, .005), (.015, .05), (.012, .095), (0, .1)], (x, Y(2.09), Z + .008), 10); pipe(n, st, [(x, Y(2.09), Z + .008), (x, Y(1.96 - .012 * i), Z + .008)], .0035, 5)
for i in range(4):   # hammers
    x = 7.15 + i * .17; [hook(x + s * .025, 2.14) for s in (-1, 1)]; pipe(n, ash_, [(x, Y(2.2), Z + .012), (x, Y(1.86), Z + .012)], .012, 8); lathe(n, st if i < 3 else pbk, [(.018, -.055), (.02, -.03), (.013, -.01), (.013, .02), (.021, .03), (.021, .055)], (x, Y(2.18), Z + .012), 10, 'x')
for i in range(5): x = 5.3 + i * .14; hook(x, 1.72); [pipe(n, m_, [(x, Y(1.72), Z), (x + s * .022, Y(1.6), Z)], .008, 6) for s, m_ in ((-1, (pr, pbu, pye)[i % 3]), (1, (pr, pbu, pye)[i % 3]))]; [box(n, st, (.012, .06, .01), (x + s * .008, Y(1.755), Z), (0, 0, s * .1)) for s in (-1, 1)]
pipe(n, ash_, [(6.12, Y(1.7), Z + .01), (6.2, Y(1.76), Z + .01), (6.22, Y(1.64), Z + .01)], .013, 6); box(n, st, (.5, .09, .002), (6.47, Y(1.68), Z + .01), (0, 0, -.05)); hook(6.18, 1.75)
box(n, st, (.32, .03, .004), (7.0, Y(1.74), Z)); box(n, st, (.03, .22, .004), (6.855, Y(1.64), Z)); hook(6.9, 1.755); [torus(n, iron, (7.45 + i * .19, Y(1.62), Z + .01), .05 + i * .012, .007, 'z', 14, 5, .6, 5.6) for i in range(3)]; [hook(7.45 + i * .19, 1.67 + i * .012) for i in range(3)]
for i in range(16): lathe(n, st, [(0, 0), (.009 + i * .0007, 0), (.009 + i * .0007, .035), (0, .035)], (5.24 + i * .058, Y(1.42), Z + .012), 8); 
box(n, rd, (.98, .012, .045), (5.68, Y(1.414), -7.81)); [pipe(n, pbk, [(7.0 + i * .24, Y(1.5), Z + .01), (7.03 + i * .24, Y(1.32), Z + .01), (7.09 + i * .24, Y(1.3), Z + .01), (7.13 + i * .24, Y(1.5), Z + .01)], .006, 5, .04) for i in range(4)]; [hook(7.065 + i * .24, 1.49) for i in range(4)]
n = 'fit__bins'; box(n, gy, (1.5, 1.12, .015), (9.1, Y(1.72), -7.85))
for r_ in range(6):
    for i in range(8):
        x, y, m_ = 8.46 + i * .183, 1.2 + r_ * .185, (pbu, pr, pye)[(r_ + (i // 4)) % 3]; box(n, m_, (.165, .008, .16), (x, Y(y), -7.76)); [box(n, m_, (.006, .1, .16), (x + s * .08, Y(y + .05), -7.76)) for s in (-1, 1)]; box(n, m_, (.165, .13, .006), (x, Y(y + .06), -7.838)); box(n, m_, (.165, .055, .006), (x, Y(y + .03), -7.683)); box(n, wh, (.07, .025, .002), (x, Y(y + .03), -7.679)); box(n, zn, (.15, .03 + .01 * ((r_ * 3 + i) % 4), .13), (x, Y(y + .025), -7.76))
# things lying on the bench
n = 'fit__bench_top'; b_ = BY; box(n, rag, (.24, .012, .18), (8.6, Y(b_ + .006), -7.2), (0, .4, 0)); tin(n, ye, 8.25, b_, -7.55); tin(n, pbk, 8.1, b_, -7.58, .035, .16); box(n, rd, (.42, .19, .2), (5.55, Y(b_ + .095), -7.5)); pipe(n, bk, [(5.42, Y(b_ + .19), -7.5), (5.42, Y(b_ + .23), -7.5), (5.68, Y(b_ + .23), -7.5), (5.68, Y(b_ + .19), -7.5)], .01, 6, .02)
box(n, wh, (.21, .006, .28), (6.5, Y(b_ + .003), -7.25), (0, .15, 0)); box(n, st, (.3, .02, .035), (7.2, Y(b_ + .01), -7.2), (0, -.35, 0)); box(n, iron, (.16, .012, .09), (7.6, Y(b_ + .006), -7.35), (0, .2, 0)); lathe(n, st, [(.02, 0), (.045, 0), (.045, .03), (.02, .03)], (7.35, Y(b_), -7.45), 14); box(n, gn, (.14, .1, .28), (6.1, Y(b_ + .05), -7.45), (0, .1, 0)); box(n, bk, (.1, .06, .06), (6.1, Y(b_ + .13), -7.45))
# the grease gun on its hook at the bench's end of the board, and by itself for his hands
def greasegun(n, at, q=None):
    q = q or Matrix.Identity(3); at = Vector(at); f = lambda x, y, z: at + q @ Vector((x, y, z)); L = q @ rotm((math.pi / 2, 0, 0))
    lathe(n, rd, [(0, -.29), (.02, -.29), (.028, -.28), (.028, -.02), (.024, 0), (.024, .035), (0, .035)], f(0, 0, 0), 14, mtx=L); lathe(n, st, [(.03, -.03), (.03, 0)], f(0, 0, 0), 14, mtx=L); box(n, iron, (.036, .05, .06), f(0, .005, .05), mtx=q); pipe(n, st, [f(0, .03, .05), f(0, .045, -.05), f(0, .055, -.24)], .008, 8); pipe(n, pbk, [f(0, .045, -.09), f(0, .055, -.245)], .012, 8); pipe(n, pbk, [f(0, 0, .07), f(0, .0, .2), f(0, -.02, .32), f(0, -.05, .4)], .007, 7, .05); lathe(n, br, [(.009, 0), (.01, .03), (.006, .035)], f(0, -.05, .4), 8, mtx=L)
hk = 'stock__greasegun'; greasegun(hk, (8.62, Y(BY + .041), -7.08), rotm((0, 1.3, 0)))
# tool chest, 52 in: two cabinets of drawers, a mat on top
n = 'fit__chest'; box(n, rd, (1.32, .88, .52), (3.0, Y(.58), -7.55)); [lathe(n, rb, [(0, -.02), (.065, -.02), (.065, .02), (0, .02)], (3.0 + sx * .55, Y(.065), -7.55 + sz * .18), 14, 'x') for sx in (-1, 1) for sz in (-1, 1)]; [box(n, st, (.09, .08, .06), (3.0 + sx * .55, Y(.11), -7.55 + sz * .18)) for sx in (-1, 1) for sz in (-1, 1)]
for c in range(2):
    y = .97
    for h in ((.08, .08, .1, .1, .14, .24) if c else (.08, .08, .08, .12, .18, .2)): y -= h + .006; box(n, rd, (.62, h, .012), (2.685 + c * .63, Y(y + h / 2), -7.286)); box(n, zn, (.58, .014, .018), (2.685 + c * .63, Y(y + h - .012), -7.276))
box(n, rb, (1.3, .012, .5), (3.0, Y(1.026), -7.55)); box(n, st, (.3, .012, .03), (2.8, Y(1.04), -7.5), (0, .5, 0)); tin(n, bl, 3.4, 1.032, -7.6); box(n, rd, (.4, .22, .2), (3.05, Y(1.142), -7.66)); pipe(n, st, [(3.68, Y(.6), -7.75), (3.75, Y(.6), -7.75), (3.75, Y(.6), -7.35), (3.68, Y(.6), -7.35)], .012, 8, .03)
# compressor: upright tank, pump with fins, motor, belt guard, gauge, drain; hose reel over it
n = 'fit__compressor'; c = (11.35, -7.3); lathe(n, bl, [(0, .12), (.2, .15), (.3, .24), (.305, .3), (.305, 1.2), (.29, 1.27), (.2, 1.35), (0, 1.38)], (c[0], Y(0), c[1]), 26); [box(n, bl, (.05, .24, .1), (c[0] + math.cos(a) * .27, Y(.12), c[1] + math.sin(a) * .27), (0, -a, 0)) for a in (.5, 2.6, 4.7)]
box(n, bl, (.62, .02, .4), (c[0], Y(1.4), c[1])); [box(n, bl, (.05, .06, .3), (c[0] + s * .2, Y(1.36), c[1])) for s in (-1, 1)]; box(n, iron, (.18, .16, .16), (c[0] - .16, Y(1.49), c[1])); [box(n, iron, (.17, .012, .17), (c[0] - .16, Y(1.59 + k * .026), c[1])) for k in range(7)]; box(n, iron, (.18, .04, .18), (c[0] - .16, Y(1.78), c[1])); lathe(n, gy, [(0, -.14), (.085, -.14), (.09, -.12), (.09, .11), (0, .14)], (c[0] + .17, Y(1.5), c[1] - .02), 16, 'z')
box(n, bk, (.6, .3, .07), (c[0], Y(1.58), c[1] + .2)); [box(n, zn, (.012, .24, .003), (c[0] - .24 + k * .04, Y(1.58), c[1] + .237)) for k in range(13)]; pipe(n, br, [(c[0] - .24, Y(1.76), c[1]), (c[0] - .36, Y(1.7), c[1]), (c[0] - .36, Y(1.2), c[1]), (c[0] - .29, Y(1.15), c[1])], .009, 7, .06); box(n, pbk, (.09, .1, .08), (c[0] + .33, Y(1.12), c[1] + .1)); lathe(n, wh, [(0, 0), (.035, 0), (.035, .02), (0, .02)], (c[0] + .18, Y(1.0), c[1] + .25), 14, mtx=rotm((math.pi / 2, .6, 0)))
n = 'fit__hose'; torus(n, og, (11.35, Y(2.7), -7.62), .17, .045, 'x', 22, 8); torus(n, og, (11.41, Y(2.7), -7.62), .13, .04, 'x', 20, 8); [lathe(n, rd, [(.05, -.004), (.25, -.004), (.25, .004), (.05, .004)], (11.35 + v, Y(2.7), -7.62), 22, 'x', False) for v in (-.07, .12)]; box(n, rd, (.24, .06, .3), (11.375, Y(2.42), -7.72)); box(n, rd, (.05, .34, .04), (11.52, Y(2.56), -7.7)); box(n, rd, (.3, .3, .02), (11.375, Y(2.5), -7.86)); pipe(n, pbk, [(11.6, Y(1.35), -7.5), (11.6, Y(2.4), -7.8), (11.52, Y(2.7), -7.66)], .009, 6, .1); pipe(n, og, [(11.38, Y(2.53), -7.55), (11.38, Y(2.12), -7.5)], .009, 7); lathe(n, br, [(.012, -.05), (.012, 0)], (11.38, Y(2.12), -7.5), 8)
# drill press: base, column, table, head, belt cover, three-arm feed
n = 'fit__drillpress'; x, z = 12.55, -7.35; box(n, iron, (.3, .05, .48), (x, Y(.025), z + .05)); pipe(n, st, [(x, Y(.05), z - .08), (x, Y(1.66), z - .08)], .04, 14); box(n, iron, (.32, .03, .32), (x, Y(.95), z + .15)); box(n, iron, (.1, .1, .2), (x, Y(.93), z - .03)); box(n, gn, (.22, .24, .42), (x, Y(1.5), z + .06)); box(n, gn, (.26, .1, .6), (x, Y(1.68), z - .0)); lathe(n, gy, [(0, -.12), (.075, -.12), (.075, .1), (0, .12)], (x, Y(1.48), z - .24), 14); lathe(n, st, [(.03, 0), (.03, .1)], (x, Y(1.28), z + .15), 12); lathe(n, st, [(.012, 0), (.022, .02), (.024, .07)], (x, Y(1.21), z + .15), 12); pipe(n, st, [(x, Y(1.21), z + .15), (x, Y(1.1), z + .15)], .005, 6)
for a in range(3): t = a * 2.094 + .4; pipe(n, st, [(x + .12, Y(1.45), z + .12), (x + .15, Y(1.45 + math.sin(t) * .17), z + .12 + math.cos(t) * .17)], .006, 6); lathe(n, pbk, [(0, -.018), (.018, 0), (0, .018)], (x + .15, Y(1.45 + math.sin(t) * .18), z + .12 + math.cos(t) * .18), 8)
# the welder on its cart with the gas bottle, and the steel table before it; a curtain on a rail
n = 'fit__welder'; x, z = 14.15, -7.3; box(n, bk, (.42, .025, .85), (x, Y(.16), z)); [lathe(n, rb, [(0, -.02), (.1, -.02), (.1, .02), (0, .02)], (x + s * .23, Y(.1), z - .3), 16, 'x') for s in (-1, 1)]; [lathe(n, rb, [(0, -.015), (.045, -.015), (.045, .015), (0, .015)], (x + s * .15, Y(.045), z + .34), 12, 'x') for s in (-1, 1)]; [box(n, bk, (.03, .08, .03), (x + s * .15, Y(.12), z + .34)) for s in (-1, 1)]
box(n, rd, (.3, .42, .5), (x, Y(.385), z + .12)); box(n, bk, (.27, .18, .012), (x, Y(.48), z + .373)); [lathe(n, pbk, [(.022, 0), (.02, .02), (0, .02)], (x - .07 + k * .14, Y(.5), z + .378), 12, mtx=rotm((math.pi / 2, 0, 0))) for k in range(2)]; [lathe(n, br, [(.018, 0), (.018, .03), (0, .03)], (x - .08 + k * .16, Y(.27), z + .37), 10, mtx=rotm((math.pi / 2, 0, 0))) for k in range(2)]; [pipe(n, bk, [(x + s * .16, Y(.6), z + .3), (x + s * .16, Y(.92), z + .4)], .011, 7) for s in (-1, 1)]; pipe(n, bk, [(x - .16, Y(.92), z + .4), (x + .16, Y(.92), z + .4)], .013, 8)
lathe(n, gn, [(0, .175), (.09, .175), (.1, .2), (.1, 1.2), (.085, 1.29), (.035, 1.36), (.035, 1.4)], (x, Y(0), z - .29), 18); lathe(n, br, [(.02, 1.4), (.02, 1.47), (0, 1.47)], (x, Y(0), z - .29), 8); [lathe(n, br, [(0, 0), (.028, 0), (.028, .018), (0, .018)], (x - .06 + k * .08, Y(1.5), z - .24), 12, mtx=rotm((math.pi / 2, 0, 0))) for k in range(2)]; box(n, br, (.12, .035, .035), (x - .02, Y(1.45), z - .27)); torus(n, zn, (x, Y(.95), z - .29), .104, .004, 'y', 18, 4)
pipe(n, pbk, [(x + .08, Y(.27), z + .39), (x + .1, Y(.2), z + .5), (x + .24, Y(.55), z + .46), (x + .24, Y(.75), z + .3), (x + .17, Y(.8), z + .3)], .012, 7, .08); torus(n, pbk, (x + .19, Y(.68), z + .25), .1, .012, 'x', 18, 6); torus(n, pbk, (x + .215, Y(.67), z + .25), .115, .01, 'x', 18, 6)
n = 'fit__weldtable'; x, z = 13.75, -4.7; box(n, iron, (.8, .02, 1.3), (x, Y(.88), z)); [pipe(n, st, [(x + sx * .34, Y(0), z + sz * .58), (x + sx * .34, Y(.87), z + sz * .58)], .025, 6) for sx in (-1, 1) for sz in (-1, 1)]; [pipe(n, st, [(x - .34, Y(.25), z + s * .58), (x + .34, Y(.25), z + s * .58)], .015, 6) for s in (-1, 1)]; [box(n, st, (.72, .006, .04), (x, Y(.262), z - .5 + k * .125)) for k in range(9)]
box(n, st, (.09, .008, .4), (x + .1, Y(.895), z - .2), (0, .3, 0)); box(n, st, (.09, .09, .008), (x + .05, Y(.935), z - .05), (0, .3, 0)); [box(n, br, (.02, .1, .03), (x - .36, Y(.92), z + .5 + s * .02), (s * .25, 0, 0)) for s in (-1, 1)]; pipe(n, pbk, [(x - .36, Y(.96), z + .5), (x - .5, Y(.6), z + .62), (x - .44, Y(.1), z + .7), (x - .1, Y(.03), z + .85)], .009, 6, .1); box(n, fm2 := P('firebrick', 0xb98f6b, .9), (.23, .065, .115), (x + .2, Y(.923), z + .35))
n = 'fit__curtain'; pipe(n, zn, [(12.3, Y(2.15), -5.75), (12.3, Y(2.15), -3.3), (14.9, Y(2.15), -3.3)], .014, 7, .15); pipe(n, zn, [(12.3, Y(2.15), -4.5), (12.3, Y(under(-4.5) - .18), -4.5)], .006, 5); pipe(n, zn, [(13.6, Y(2.15), -3.3), (13.6, Y(under(-3.3) - .18), -3.3)], .006, 5)
CUR = [(14.85 - i * .045, .3 * 0 + math.sin(i * 1.05) * .035 - 3.3) for i in range(22)]; add(n, cur, [(a, Y(y), b) for a, b in CUR for y in (.25, 2.1)], [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(21)] + [[2 * i + 2, 2 * i + 3, 2 * i + 1, 2 * i] for i in range(21)], [[(0, 0), (0, 1), (1, 1), (1, 0)]] * 42, True); [torus(n, zn, (a, Y(2.13), -3.3), .022, .003, 'x', 10, 4) for a, b in CUR[::5]]
# shelves on the east wall: filters, belts on pegs, paint, a radio; floor jack, stands, creeper, drain pan, waste bin, anvil
n = 'fit__shelves'; z = -1.7
for v in (.12, .62, 1.12, 1.62): box(n, gy, (.42, .025, 1.5), (14.62, Y(v), z))
for sx in (-1, 1): [box(n, gy, (.035, 1.95, .035), (14.62 + sx * .2, Y(.975), z + sz * .74)) for sz in (-1, 1)]
g = 'fit__shelf_goods'
for k in range(6): lathe(g, (wh, og, bk)[k % 3], [(0, 0), (.05, 0), (.052, .01), (.052, .15), (.045, .17), (0, .17)], (14.62, Y(1.133), z - .62 + k * .13), 14)
for k in range(5): box(g, kr, (.3, .22 + .04 * (k % 2), .24), (14.62, Y(.75 + .02 * (k % 2)), z - .58 + k * .29)); 
for k in range(4): lathe(g, (wh, gn, rd, bl)[k], [(0, 0), (.085, 0), (.085, .19), (.08, .195), (0, .19)], (14.62, Y(.133), z - .55 + k * .22), 16)
box(g, pbk, (.12, .16, .3), (14.6, Y(1.715), z - .4)); [lathe(g, zn, [(.05, 0), (.045, .008), (0, .004)], (14.54, Y(1.7), z - .4 + s * .09), 14, mtx=rotm((0, 0, math.pi / 2))) for s in (-1, 1)]; pipe(g, zn, [(14.6, Y(1.79), z - .28), (14.62, Y(2.1), z - .15)], .002, 4); [tin(g, m_, 14.62, 1.633, z + .05 + k * .17, .05, .2) for k, m_ in enumerate((bl, ye, gn, wh))]
n = 'fit__belts'; [pipe(n, zn, [(14.9, Y(1.95), .0 - .7 + k * .0 + .0 + k * .16 + .05), (14.72, Y(1.95), -.65 + k * .16), (14.71, Y(1.98), -.65 + k * .16)], .006, 5) for k in range(3)]; [pipe(n, rb, [(14.76, Y(1.94), -.65 + k * .16 - .02), (14.76, Y(1.3 + k * .1), -.65 + k * .16 - .055), (14.76, Y(1.22 + k * .1), -.65 + k * .16), (14.76, Y(1.3 + k * .1), -.65 + k * .16 + .055), (14.76, Y(1.94), -.65 + k * .16 + .02)], .007, 5, .05) for k in range(3)]
n = 'fit__jack'; x, z = 11.7, -6.15
lathe(n, pbk, [(0, 0), (.24, 0), (.27, .1), (.265, .1), (.235, .008), (0, .008)], (10.45, Y(0), -7.5), 20)
for k in range(2): [beam(n, rd, (14.4 + sx * .13, Y(0), -3.75 + k * .0 + sz * .11 - .0), (14.4 + sx * .03, Y(.3), -3.75 + sz * .03), .03, .008) for sx in (-1, 1) for sz in (-1, 1)] if k == 0 else [pipe(n, st, [(14.4, Y(.26), -3.75), (14.4, Y(.42), -3.75)], .02, 8), box(n, st, (.1, .02, .05), (14.4, Y(.43), -3.75))]
n = 'fit__waste'; lathe(n, rd, [(0, 0), (.2, 0), (.21, .5), (.215, .52), (.2, .5), (.19, .02), (0, .02)], (1.95, Y(0), -7.6), 18); lathe(n, rd, [(.215, .52), (.1, .6), (0, .62)], (1.95, Y(0), -7.6), 18)
# the blade in his hand at the grinder, and the grease gun
# the gate's strap hinge (js/farmweld.js): 0 at the middle of its seam, on the table; its barrel at -x with the pin's ends, the leaf at +x, the seam along z
n = 'tool__hinge'; box(n, st, (.165, .008, .12), (.1, .004, 0)); [lathe(n, iron, [(0, 0), (.017, 0), (.017, .056), (.009, .056), (.009, 0)], (0, .017, z0), 14, 'z') for z0 in (-.06, .004)]; lathe(n, zn, [(0, 0), (.0085, 0), (.0085, .14), (0, .14)], (0, .017, -.07), 10, 'z'); [lathe(n, iron, [(0, 0), (.0065, 0), (.0065, .0006), (0, .0006)], (x, .008, z), 10, mtx=rotm((-math.pi / 2, 0, 0))) for x in (.09, .15) for z in (-.036, .036)]
box('tool__hingecrack', pbk, (.0035, .0012, .118), (.0185, .0083, 0), (0, .02, 0))
n = 'tool__blade'; box(n, st, (.46, .006, .065), (0, 0, 0)); [box(n, zn, (.13, .003, .012), (s * .165, 0, -.036), (.35, 0, 0)) for s in (-1, 1)]; lathe(n, iron, [(0, -.004), (.013, -.004), (.013, .004), (0, .004)], (0, 0, 0), 12)
greasegun('tool__greasegun', (0, 0, 0))
for s in ('fit__plugs',): outlet(s, 5.0, 1.15 - .0, -7.86, 'b'); outlet(s, 10.2, 1.2, -7.86, 'b'); outlet(s, 14.88, 1.2, -6.6, 'e')
pipe('fit__plugs', zn, [(5.0, Y(1.2), -7.87), (5.0, Y(2.38), -7.87), (10.2, Y(2.38), -7.87), (10.2, Y(1.26), -7.87)], .01, 6, .05); pipe('fit__plugs', zn, [(10.2, Y(2.38), -7.87), (12.2, Y(2.38), -7.87), (12.2, Y(4.96), -7.6), (12.2, Y(4.98), -5.0)], .01, 6, .05); pipe('fit__plugs', zn, [(12.2, Y(2.38), -7.87), (14.89, Y(2.38), -7.87), (14.89, Y(2.38), -6.6), (14.89, Y(1.26), -6.6)], .01, 6, .05)
save('workshop')

# --- THE MILLS ----------------------------------------------------------------------------------------------------------------------------------------
# roller mill: a grain tote (1.2 m, 0.9 t) with its slide, a 100 mm auger with its motor up to the hopper, two rolls in a housing on legs, 5 hp motor behind a belt guard, the spout with a bag on it
n = 'stock__roller'; hx, hz = 13.05, 3.2; T_ = (13.9, 5.3)
def funnel(n, m, c, a, b, y0, y1, t=.006, a2=None, b2=None):
    """a square hopper: half sides a at the bottom (y0) and b at the top (y1), its walls t thick"""
    a2, b2 = a2 or a, b2 or b; v = [(c[0] + sx * p, Y(y), c[1] + sz * q_) for y, p, q_ in ((y0, a, a2), (y1, b, b2)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(c[0] + sx * p, Y(y), c[1] + sz * q_) for y, p, q_ in ((y0, a - t, a2 - t), (y1, b - t, b2 - t)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    F = []; [F.extend(([i, 4 + i, 4 + (i + 1) % 4, (i + 1) % 4], [8 + i, 8 + (i + 1) % 4, 12 + (i + 1) % 4, 12 + i], [4 + i, 12 + i, 12 + (i + 1) % 4, 4 + (i + 1) % 4])) for i in range(4)]; add(n, m, v, F, [[(0, 0), (0, .6), (.6, .6), (.6, 0)]] * len(F))
for sx in (-1, 1):
    for sz in (-1, 1): box(n, gn, (.06, .62, .06), (hx + sx * .32, Y(.31), hz + sz * .3)); box(n, gn, (.12, .012, .12), (hx + sx * .32, Y(.006), hz + sz * .3))
    box(n, gn, (.05, .05, .6), (hx + sx * .32, Y(.6), hz))
box(n, gn, (.7, .36, .62), (hx, Y(.8), hz)); box(n, gn, (.012, .24, .46), (hx - .356, Y(.8), hz)); [bolt(n, zn, (hx - .362, Y(.8 + sy * .09), hz + sz * .2), 'x', .012) for sy in (-1, 1) for sz in (-1, 1)]; funnel(n, zn, (hx, hz), .16, .42, .98, 1.5); [lathe(n, iron, [(0, -.03), (.05, -.03), (.05, .03), (0, .03)], (hx + s * .12, Y(.82), hz + .34), 14, 'z') for s in (-1, 1)]
box(n, bk, (.62, .34, .09), (hx + .1, Y(.72), hz + .4)); lathe(n, gy, [(0, -.17), (.095, -.17), (.1, -.14), (.1, .14), (0, .17)], (hx + .22, Y(.42), hz + .12), 16, 'z'); box(n, gn, (.3, .02, .34), (hx + .2, Y(.31), hz + .12)); torus(n, st, (hx - .4, Y(.95), hz + .1), .07, .007, 'x', 16, 6); pipe(n, st, [(hx - .36, Y(.95), hz + .1), (hx - .41, Y(.95), hz + .1)], .01, 6)
funnel(n, zn, (hx, hz - .06), .1, .24, .42, .62); v0 = (hx - .0, Y(.42), hz - .06); funnel(n, sack, (hx, hz - .06), .2, .105, .02, .44, .004, .15, .1); box(n, sack, (.36, .02, .27), (hx, Y(.02), hz - .06)); torus(n, M('rope', 'tie', 0xc3b28c, 0, .9), (hx, Y(.4), hz - .06), .125, .006, 'y', 14, 5)
# the tote, its frame, the auger
funnel(n, zn, T_, .56, .56, .75, 1.55); funnel(n, zn, T_, .1, .56, .34, .75); box(n, grain, (1.09, .02, 1.09), (T_[0], Y(1.38), T_[1])); [box(n, og, (.06, 1.56, .06), (T_[0] + sx * .59, Y(.78), T_[1] + sz * .59)) for sx in (-1, 1) for sz in (-1, 1)]; [box(n, og, (1.18, .06, .04), (T_[0], Y(v), T_[1] + s * .59)) for s in (-1, 1) for v in (.1, .72, 1.5)]; [box(n, og, (.04, .06, 1.18), (T_[0] + s * .59, Y(v), T_[1])) for s in (-1, 1) for v in (.1, .72, 1.5)]
box(n, zn, (.3, .012, .22), (T_[0], Y(.335), T_[1])); a_, b_2 = Vector((T_[0], Y(.22), T_[1] + .05)), Vector((hx + .05, Y(1.95), hz + .06)); funnel(n, zn, T_, .13, .11, .16, .335); pipe(n, zn, [a_, b_2], .055, 14); pipe(n, zn, [b_2.lerp(a_, .045), (b_2.x + .03, Y(1.45), b_2.z + .1)], .05, 12); d_ = (b_2 - a_).normalized(); pipe(n, bl, [b_2 + d_ * .01, b_2 + d_ * .26], .08, 14); box(n, bl, (.09, .07, .08), b_2 + d_ * .14 + Vector((0, .09, 0)))
for t in (.55,): p_ = a_.lerp(b_2, t); [pipe(n, og, [p_ - Vector((0, .055, 0)), (p_.x + s * .28, Y(0), p_.z + .0)], .014, 7) for s in (-1, 1)]
pipe(n, pbk, [b_2 + d_ * .14 + Vector((.04, .1, 0)), (14.4, Y(2.35), 3.6), (14.88, Y(2.3), 3.5), (14.88, Y(1.45), 3.5)], .007, 6, .1); box(n, gy, (.1, .3, .2), (14.86, Y(1.32), 3.5)); [lathe(n, m_, [(.018, 0), (.018, .02), (0, .02)], (14.81, Y(1.36 + v), 3.5), 10, mtx=rotm((0, 0, math.pi / 2))) for v, m_ in ((.05, pgn), (-.05, pr))]; pipe(n, pbk, [(14.86, Y(1.18), 3.5), (14.86, Y(.05), 3.5), (hx + .5, Y(.03), hz + .1), (hx + .32, Y(.4), hz + .12)], .008, 6, .06)
for i in range(3): box(n, sack, (.5, .14, .72), (14.45, Y(.19 + i * .135), 1.95), (0, .04 * (i - 1), 0))
pallet(n, 14.3, 1.95, 0, math.pi / 2); [box(n, sack, (.5, .14, .72), (13.94, Y(.19 + i * .135), 1.96), (0, -.03 * (i - 1), 0)) for i in range(2)]
# stone mill: a pine case, the stones in their round housing under a hopper with a shoe, a 1.5 kW motor behind, the spout into a flour bin; scale, scoop and sacks on a table
n = 'stock__flour'; fx, fz = 14.05, -.1
box(n, pl, (.62, .06, .62), (fx, Y(.72), fz)); [box(n, pl, (.07, .72, .07), (fx + sx * .27, Y(.36), fz + sz * .27)) for sx in (-1, 1) for sz in (-1, 1)]; [box(n, pl, (.56, .07, .03), (fx, Y(.2), fz + s * .27)) for s in (-1, 1)]; [box(n, pl, (.03, .07, .56), (fx + .27, Y(.2), fz))]
lathe(n, ok, [(0, .75), (.27, .75), (.275, .77), (.275, 1.0), (.26, 1.02), (0, 1.02)], (fx, Y(0), fz), 28); [torus(n, br, (fx, Y(v), fz), .277, .004, 'y', 28, 4) for v in (.79, .98)]; funnel(n, ok, (fx, fz), .06, .25, 1.13, 1.5, .014); [box(n, ok, (.03, .42, .03), (fx + sx * .2, Y(1.22), fz + sz * .2)) for sx in (-1, 1) for sz in (-1, 1)]; funnel(n, ok, (fx, fz), .03, .06, 1.02, 1.13, .008); box(n, M('straw', 'wheat', 0xc79a4a, 0, .9), (.4, .012, .4), (fx, Y(1.42), fz)); lathe(n, gy, [(0, 0), (.08, 0), (.085, .02), (.085, .24), (0, .27)], (fx + .08, Y(.4), fz + .06), 16); lathe(n, br, [(.035, 0), (.035, .02), (0, .02)], (fx - .24, Y(1.03), fz), 12)
funnel(n, ok, (fx - .33, fz), .05, .07, .74, .84, .01); box(n, ok, (.16, .1, .12), (fx - .3, Y(.88), fz)); lathe(n, zn, [(0, .02), (.17, .02), (.18, .06), (.18, .56), (.19, .57), (.175, .56), (.175, .05), (0, .04)], (fx - .36, Y(0), fz), 22); lathe(n, M('canvas', 'meal', 0xe6d9b8, 0, 1), [(.17, .0), (.09, .05), (0, .07)], (fx - .36, Y(.4), fz), 18)
# before it, at his height (his shoulders are 1.04 m up, his arms 46 cm long): two steps of 21 cm up to the hopper's lip; a table with the sacks of wheat, 12 kg each, and a crate
# for the empty ones; a stool with the flour sack he fills. The sacks and the scoop are drawn by js/farmsheds.js: they go through his hands
for x0, x1, h in ((13.42, 13.76, .21), (13.74, 14.42, .42)):
    for k in range(4): box(n, pl, (x1 - x0, .03, .13), ((x0 + x1) / 2, Y(h - .015), .325 + k * .137))
    for z in (.285, .775): box(n, pl, (x1 - x0 - .02, .09, .03), ((x0 + x1) / 2 + .01, Y(h - .075), z)); [box(n, pl, (.06, h - .03, .03), (x, Y((h - .03) / 2), z)) for x in (x0 + .05, x1 - .03)]
    box(n, pl, (.02, .09, .47), (x0 + .02, Y(h - .075), .53))
for k in range(4): box(n, pl, (1.4, .03, .118), (13.05, Y(.705), 1.36 + k * .125))
for z in (1.33, 1.76): box(n, pl, (1.34, .08, .03), (13.05, Y(.65), z)); box(n, pl, (1.3, .06, .03), (13.05, Y(.18), z)); [box(n, pl, (.06, .69, .06), (13.05 + s * .64, Y(.345), z + (.03 if z < 1.5 else -.03))) for s in (-1, 1)]
for k in range(2): box(n, pl, (.35, .085, .014), (12.55, Y(.765 + k * .09), 1.31)); box(n, pl, (.35, .085, .014), (12.55, Y(.765 + k * .09), 1.79)); [box(n, pl, (.014, .085, .494), (12.55 + s * .168, Y(.765 + k * .09), 1.55)) for s in (-1, 1)]
box(n, pl, (.34, .03, .34), (13.64, Y(.585), -.62)); [box(n, pl, (.04, .57, .04), (13.64 + sx * .13, Y(.285), -.62 + sz * .13)) for sx in (-1, 1) for sz in (-1, 1)]; [box(n, pl, (.26, .04, .02), (13.64, Y(.2), -.62 + s * .13)) for s in (-1, 1)]
funnel(n, kr, (13.58, -.61), .085, .095, .6, .86, .003, .06, .068); box(n, M('canvas', 'meal', 0xe6d9b8, 0, 1), (.165, .004, .11), (13.58, Y(.76), -.61)); box(n, gn, (.1, .08, .002), (13.58, Y(.71), -.543))
# a sack of wheat, 45 x 30 x 14 cm, its middle at 0 and its tied mouth at +z; the scoop, his grip at 0 and its bowl at +z
n = 'tool__wheatsack'; nu, nv = 9, 12; V_ = []; UV = []
for j in range(nv + 1):
    t = j / nv * 2 - 1; e = (1 - abs(t) ** 5) ** .5
    for i in range(nu * 2):
        a = i / (nu * 2) * math.tau; c, q_ = math.cos(a), math.sin(a); sg = lambda v, p_: math.copysign(abs(v) ** p_, v); w = .15 * (.72 + .28 * e) * sg(c, .55); V_.append((w * (.62 if t > .93 else 1), .07 * e * sg(q_, .8) * (1 + .05 * math.sin(i * 2.3 + j)), t * .225)); UV.append((i / nu * .4, t * .3))
F = [[j * nu * 2 + i, j * nu * 2 + (i + 1) % (nu * 2), (j + 1) * nu * 2 + (i + 1) % (nu * 2), (j + 1) * nu * 2 + i] for j in range(nv) for i in range(nu * 2)]
add(n, sack, V_, F, [[UV[k] for k in f] for f in F], True)
n = 'tool__scoop'; pipe(n, ash_, [(0, 0, -.05), (0, 0, .08)], .012, 8); A_ = [i / 8 * math.pi + math.pi for i in range(9)]
for z0, z1, r0, r1 in ((.08, .1, .012, .045), (.1, .25, .045, .042)):
    q_ = [(math.cos(a) * r_, math.sin(a) * r_, z) for z, r_ in ((z0, r0), (z1, r1)) for a in A_]; F = [[i, i + 1, i + 10, i + 9] for i in range(8)]; F = F + [f[::-1] for f in F]; add(n, zn, q_, F, [[(0, 0), (0, .05), (.1, .05), (.1, 0)]] * 16)
save('mill')
