# The barn's stalls (js/farmdata.js FARM_BUILDINGS.stalls), fitted into barn.glb's frame: open feed alley in the middle,
# cow alleys either side, six free stalls a side with their heads to the wall, a cross-over with a waterer, a calving pen
# west and a calf pen east. After dairy free-stall barns: stall 1.25 x 2.5 m on a 200 mm curb, neck rail 1.7 m from the
# curb, headlock panels of five on a 380 mm feed curb (an Angus's brisket is 0.43 to 0.51 m up there), rails 60 mm, loops 48 mm, tube gates 12 ft.
# blender -b --python tools/blender/farm/stalls.py  ->  assets/models/farm/stalls.glb
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *
reset()
Y = lambda y: FY + y
galv = M('galvanised', 'galv', 0xb9c0c4, .8, .45); conc = M('concrete', 'curb', 0xb0aea6); grooved = M('concrete', 'alley', 0x8d8a82); mat_ = M('rubber', 'mat', 0x222427); straw = M('straw', 'straw', 0xdcb964); feed = M('straw', 'feed', 0x877c4e)
plate = M('castiron', 'plate', 0x3b3f43, .6, .6); poly = M('plastic', 'trough', 0xd9a625); ball = M('plastic', 'ball', 0x2c5c94); wood = M('pine', 'board', 0xa58458); water = M('own', 'water', 0x8fb0bb, 0, .05); liner = M('plastic', 'liner', 0x9da19d); brist = M('plastic', 'brush', 0x2f7a4a); lime = M('plastic', 'mineral', 0xc75a3a)
NX, CX, WX = 2.55, 6.2, 8.72       # feed line, stall curb, wall
# frame: posts, loops and rails. walls: curbs, mats, headlocks. roof: gates and pens. fit: water, feed, bedding
P, C, G, F = 'frame__stalls', 'walls__stalls', 'roof__stalls', 'fit__stalls'
def clamp(x, y, z): box(P, plate, (.09, .09, .09), (x, Y(y), z))
def foot(x, z, y=0, n=P): box(n, plate, (.16, .012, .16), (x, Y(y + .006), z)); [bolt(n, galv, (x + a, Y(y + .012), z + b), 'y', .012) for a in (-.055, .055) for b in (-.055, .055)]
def gate(n, hinge, along, w=3.4, y0=.25, bars=6, h=1.25):
    """a tube gate 1.25 m high: hinge (x, z), along a unit vector"""
    hx, hz = hinge; ax, az = along; p = lambda t, y: (hx + ax * t, Y(y), hz + az * t)
    pipe(n, galv, [p(.06, y0), p(.06, y0 + h - .1), p(w, y0 + h - .1), p(w, y0), p(.06, y0)], .024, 8, .1)
    for k in range(1, bars - 1): y = y0 + (h - .1) * (k / (bars - 1)) ** 1.15; pipe(n, galv, [p(.06, y), p(w, y)], .017, 7, caps=False)
    pipe(n, galv, [p(w * .5, y0), p(w * .5, y0 + h - .1)], .017, 7, caps=False)
    for y in (y0 + .12, y0 + h - .28): pipe(n, plate, [p(-.02, y), p(.06, y)], .012, 6); lathe(n, plate, [(.0, -.05), (.03, -.05), (.03, .05), (0, .05)], p(.06, Y(y) - FY), 8)
    pipe(n, plate, [p(w - .18, y0 + h - .3), p(w + .1, y0 + h - .3)], .009, 6); box(n, plate, (.07, .07, .07), p(w - .02, y0 + h - .3))
    for k in range(9): torus(n, plate, p(w + .01, y0 + h - .42 - k * .032), .016, .003, 'x' if k % 2 else 'z', 8, 4)   # its chain
def tank(s, z, L):
    """an open water tank against the wall, L long: outside 8.05 to 8.67 m out, walls 35 mm, a rolled lip"""
    x = lambda v: s * v; box(F, conc, (.72, .12, L + .2), (x(8.36), Y(.06), z))
    for a, b in ((8.0675, .035), (8.6525, .035)): box(F, poly, (b, .5, L), (x(a), Y(.37), z))
    for q in (-1, 1): box(F, poly, (.55, .5, .035), (x(8.36), Y(.37), z + q * (L / 2 - .0175)))
    box(F, poly, (.55, .3, L - .07), (x(8.36), Y(.27), z)); box(F, water, (.55, .012, L - .07), (x(8.36), Y(.584), z))
    pipe(F, poly, [(x(8.0675), Y(.612), z - L / 2 + .0175), (x(8.0675), Y(.612), z + L / 2 - .0175), (x(8.6525), Y(.612), z + L / 2 - .0175), (x(8.6525), Y(.612), z - L / 2 + .0175), (x(8.0675), Y(.612), z - L / 2 + .0175)], .02, 8)
    box(F, plate, (.16, .1, .14), (x(8.58), Y(.63), z + L / 2 - .13)); box(F, plate, (.012, .2, .3), (x(8.046), Y(.36), z))
Z0 = 11.25; SW = 1.25
for s in (-1, 1):
    # floors: the cow alley, scraped and grooved for grip, and the curb along the stalls
    box(C, grooved, (CX - NX - .1, .012, 11.25), (s * (NX + CX) / 2, Y(.006), 5.6))
    for k in range(40): box(C, conc, (.012, .004, 11.2), (s * (NX + .2 + k * .0875), Y(.0125), 5.6))
    box(C, conc, (.18, .22, 7.5), (s * (CX + .09), Y(.11), Z0 - 3.75)); box(C, conc, (WX - CX - .18, .16, 7.5), (s * (CX + .18 + WX) / 2, Y(.08), Z0 - 3.75))
    for k in range(7):  # the loops
        z = Z0 - k * SW; x = lambda v: s * v
        if k in (0, 6): z += -.06 if k == 0 else .06
        pipe(P, galv, [(x(8.5), Y(.16), z), (x(8.5), Y(1.72), z)], .03, 8); foot(x(8.5), z, .16)
        pipe(P, galv, [(x(8.5), Y(1.22), z), (x(6.72), Y(1.22), z), (x(6.55), Y(.62), z), (x(7.4), Y(.52), z), (x(8.5), Y(.62), z)], .024, 8, .22)
        for y in (1.22, .62): clamp(x(8.5), y, z)
        clamp(x(7.95), 1.22, z); pipe(P, galv, [(x(7.95), Y(1.2), z), (x(7.95), Y(1.72), z)], .024, 8); clamp(x(7.95), 1.72, z)   # the riser it is set by
    pipe(P, galv, [(s * 7.95, Y(1.72), Z0), (s * 7.95, Y(1.72), Z0 - 7.5)], .03, 8)                        # neck rail, 1.43 m over the bed: over a standing Angus's withers (1.33)
    pipe(P, galv, [(s * 8.5, Y(1.68), Z0), (s * 8.5, Y(1.68), Z0 - 7.5)], .024, 8)
    for k in range(6):  # mats 4 x 6 ft, a brisket board, bedding; the number over each stall's head
        z = Z0 - (k + .5) * SW
        box(C, mat_, (1.83, .025, 1.2), (s * (CX + .2 + .915), Y(.173), z)); [box(C, mat_, (.02, .006, 1.16), (s * (CX + .3 + j * .19), Y(.188), z)) for j in range(10)]
        litter(F, straw, *sorted((s * (CX + .24), s * 8.35)), z - .56, z + .56, Y(.186), .07, .16, k + (s > 0) * 10, 34)
        box(F, wood, (.02, .16, .24), (s * 8.84, Y(1.32) + .1, z))
    beam(C, wood, (s * 8.2, Y(.24), Z0 - .05), (s * 8.2, Y(.24), Z0 - 7.45), .05, .15)
    # the feed line: curb, liner on the alley side, headlocks or a neck rail
    for bay in range(3):
        a, b = Z0 - bay * 3.75 - .1, Z0 - (bay + 1) * 3.75 + .1; zc = (a + b) / 2; L = a - b
        box(C, conc, (.15, .38, L), (s * NX, Y(.19), zc)); box(F, liner, (.72, .01, L + .2), (s * (NX - .46), Y(.005), zc))
        litter(F, feed, *sorted((s * (NX - .085), s * (NX - .56))), b + .05, a - .05, Y(.011), .30, .12, bay + 40 + s, 40); litter(F, feed, *sorted((s * (NX - .44), s * (NX - .80))), b + .05, a - .05, Y(.0108), .13, .12, bay + 50 + s, 30)   # heaped to where her mouth is, 0.34 m up
        if bay == 2 or (bay == 1 and s > 0):
            pipe(C, galv, [(s * NX, Y(1.48), b), (s * NX, Y(1.48), a)], .03, 8); [box(C, plate, (.1, .1, .06), (s * NX, Y(1.48), q)) for q in (a - .02, b + .02)]
            continue
        for y in (.43, 1.45): pipe(C, galv, [(s * NX, Y(y), b), (s * NX, Y(y), a)], .024, 8); [box(C, plate, (.09, .09, .05), (s * NX, Y(y), q)) for q in (a - .02, b + .02)]
        w = L / 5
        for k in range(5):  # a neck opening, open: a fixed bar and the pivot bar swung out at the top (0.47 m clear below, 0.62 above: an Angus's neck is 0.36 to 0.40 thick, her head 0.50 over the laid-back ears), its latch and rubber stop
            z = b + (k + .5) * w
            pipe(C, galv, [(s * NX, Y(.43), z - .25), (s * NX, Y(1.45), z - .25)], .015, 7, caps=False)
            pipe(C, galv, [(s * (NX + .03), Y(.43), z + .25), (s * (NX + .03), Y(1.45), z + .40)], .015, 7); box(C, plate, (.05, .06, .05), (s * (NX + .03), Y(.95), z + .345))
            box(C, plate, (.05, .05, .13), (s * NX, Y(1.5), z + .25)); lathe(C, mat_, [(0, -.02), (.02, -.02), (.02, .02), (0, .02)], (s * NX, Y(1.5), z - .25), 8, 'z')
    # the gate into the cow alley stands open, hung on a post at the stalls' south corner
    pipe(G, galv, [(s * CX, Y(0), Z0 + .1), (s * CX, Y(1.75), Z0 + .1)], .045, 10); foot(s * CX, Z0 + .1, 0, G); gate(G, (s * CX, Z0 + .13), (0, 1), 3.3)
    # the cross-over: an open tank on its pad by the wall (its lip 0.625 m up, the water 0.59), its riser and float box; a mineral tub
    wz = 1.9
    tank(s, wz, 1.3); pipe(F, galv, [(s * 8.62, Y(.68), wz + .52), (s * 8.8, Y(.68), wz + .52), (s * 8.8, Y(3.0), wz + .52)], .014, 7, .05); [box(F, plate, (.05, .02, .06), (s * 8.82, Y(y), wz + .52)) for y in (.9, 1.8, 2.7)]
    lathe(F, lime, [(0, .0), (.25, 0), (.29, .3), (.31, .3), (.31, .32), (.27, .32), (.25, .12), (0, .12)], (s * 7.2, Y(0), 3.2), 18); box(F, conc, (.24, .14, .24), (s * 7.2, Y(.18), 3.2), (0, .4, 0))
# a swinging cow brush on the west cross-over's post
pipe(F, galv, [(-NX - .1, Y(1.9), .15), (-NX - .5, Y(1.9), .15)], .03, 8); box(F, plate, (.02, .3, .16), (-NX - .11, Y(1.9), .15)); lathe(F, plate, [(0, 0), (.09, 0), (.09, .28), (0, .28)], (-NX - .5, Y(1.75), .15), 14); pipe(F, galv, [(-NX - .5, Y(1.75), .15), (-NX - .5, Y(.85), .15)], .02, 7)
lathe(F, brist, [(0, 0), (.07, 0), (.07, .86), (0, .86)], (-NX - .5, Y(.86), .15), 12)
for k in range(24):
    for a in range(22):
        t = a * math.tau / 22 + k * .14; c = (-NX - .5, Y(.88 + k * .036), .15); beam(F, brist, c, (c[0] + math.cos(t) * .2, c[1], c[2] + math.sin(t) * .2), .011, .013)
# pens: calving pen west z 0..-7.5, calf pen east 0..-3.75; pipe rails between the posts, a gate to the alley, deep straw
def rails(a, b, ys=(.3, .55, .8, 1.05, 1.35)):
    for y in ys: pipe(G, galv, [(a[0], Y(y), a[1]), (b[0], Y(y), b[1])], .021, 7)
    L = math.dist(a, b); n = max(1, round(L / 2.1))
    for i in range(n + 1): x, z = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n; pipe(G, galv, [(x, Y(0), z), (x, Y(1.42), z)], .03, 8); foot(x, z, 0, G)
for s, z1 in ((-1, -7.5), (1, -3.75)):
    rails((s * 2.72, -.12), (s * 8.68, -.12)); rails((s * 2.72, z1), (s * 8.68, z1))
    gate('door__pen%d' % (s > 0), (s * NX, -.12), (0, -1), 3.4)
    if z1 < -4: rails((s * NX, -3.95), (s * NX, z1 + .2))
    litter(F, straw, *sorted((s * 2.85, s * 8.6)), z1 + .15, -.3, Y(.002), .16, .22, 70 + s, 420 if s < 0 else 240)
    wz = -1.0   # the calving pen has a tank of its own, the calves a cast water bowl with its paddle on the wall post; a hay rack beside it
    if s < 0: tank(s, wz, .8); pipe(F, galv, [(s * 8.62, Y(.68), wz + .27), (s * 8.78, Y(.68), wz + .27), (s * 8.78, Y(3.0), wz + .27)], .011, 6, .04)
    else: lathe(F, plate, [(.0, -.1), (.07, -.09), (.12, 0), (.13, .02), (.115, .02), (.06, -.07), (0, -.08)], (s * 8.55, Y(.75), wz), 16); lathe(F, water, [(0, 0), (.105, 0)][::-1], (s * 8.55, Y(.74), wz), 14); box(F, plate, (.05, .01, .1), (s * 8.62, Y(.752), wz)); box(F, plate, (.2, .16, .1), (s * 8.75, Y(.74), wz)); pipe(F, galv, [(s * 8.78, Y(.8), wz), (s * 8.78, Y(3.0), wz)], .011, 6)
    rz = -2.6; [pipe(F, galv, [(s * 8.8, Y(1.0), rz + k * .1), (s * 8.42, Y(1.7), rz + k * .1)], .006, 5) for k in range(-6, 7)]
    for q in ((8.8, 1.0), (8.42, 1.7), (8.8, 1.7)): pipe(F, galv, [(s * q[0], Y(q[1]), rz - .62), (s * q[0], Y(q[1]), rz + .62)], .012, 6)
    for q in (-.62, .62): pipe(F, galv, [(s * 8.42, Y(1.7), rz + q), (s * 8.8, Y(1.7), rz + q)], .012, 6)
    for q in (-.55, .55): box(F, plate, (.08, .05, .04), (s * 8.83, Y(1.0), rz + q)); box(F, plate, (.08, .05, .04), (s * 8.83, Y(1.7), rz + q))   # screwed to the wall boards' girts
    box(F, feed, (.17, .56, 1.12), (s * 8.7, Y(1.38), rz), (0, 0, s * .2))   # the hay in it, stalks sticking out
    for k in range(120):
        z = rz + R.uniform(-.55, .55); t = R.random() * .95; x = 8.78 - .3 * t * R.random(); beam(F, feed, (s * x, Y(1.1 + .55 * t), z), (s * (x - R.uniform(-.05, .14)), Y(1.1 + .55 * t + R.uniform(-.1, .05)), z + R.uniform(-.12, .12)), .006, .004)
save('stalls')
