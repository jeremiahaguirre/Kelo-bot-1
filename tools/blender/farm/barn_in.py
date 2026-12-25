# What is fitted inside the big barn (run by barn.py, which has the sizes): ladder, lamps and wiring, tools, hay and straw.
steel = M('steel', 'tool', 0xa8b0bb, .9, .35); ash = M('oak', 'handle', 0xb98d57); straw = M('straw', 'straw', 0xdcb964); hay = M('straw', 'hay', 0x958858); twine = M('rope', 'twine', 0xd8702a)
black = M('rubber', 'black', 0x1d1f22); grey = M('paint', 'grey', 0x8d9499, .2, .5); lens = M('own', 'lens', 0xfff3da, 0, .6, emit=0xffe2b0, emit_strength=0.0); alu = M('aluminium' if False else 'galvanised', 'conduit', 0xc4cacd, .8, .4)
redp = M('paint', 'red', 0xb3261e); green = M('paint', 'green', 0x3f6b45); blue = M('plastic', 'blue', 0x2c5c94); whitep = M('plastic', 'white', 0xe9e7df); rope = M('rope', 'manila', 0xc2a470); kraft = M('kraft', 'sack', 0xc9ab7c); yellow = M('plastic', 'yellow', 0xe0a92a)
i_ = 'fit__in'
# ladder to the loft, against its south edge between the rails, 2.7..3.5, by the middle post (at 4.5 it stood in the mouth of the cow alley: they walked through it)
# (its rails part above the deck, 0.66 m clear, as a walk-through ladder's do: he steps off between them)
RX = lambda y: 11.98 - .58 * y / (LOFT + 1.05)
for x, k in ((2.84, -1), (3.36, 1)):
    beam(i_, timber, (x, Y(0), RX(0)), (x, Y(3.24), RX(3.24)), .045, .1, (0, 0, 1)); beam(i_, timber, (x, Y(3.2), RX(3.2)), (x + k * .1, Y(3.5), RX(3.5)), .045, .1, (0, 0, 1))
    beam(i_, timber, (x + k * .1, Y(3.47), RX(3.47)), (x + k * .1, Y(LOFT + 1.05), 11.4), .045, .1, (0, 0, 1))
for k in range(1, 12): t = k * .29 / (LOFT + 1.05); pipe(i_, ash, [(2.83, Y(k * .29), 11.98 - .58 * t), (3.37, Y(k * .29), 11.98 - .58 * t)], .019, 8)

def lamp(x, y, z, drop=0):  # a vapour-tight barn lamp: cast cap, glass jar, wire guard; hangs under y
    if drop: pipe(i_, alu, [(x, y, z), (x, y - drop, z)], .011, 6)
    y -= drop
    lathe(i_, grey, [(.03, .0), (.045, -.03), (.075, -.05), (.08, -.11), (.0, -.11)][::-1], (x, y, z), 14)
    lathe(i_, grey, [(.19, -.135), (.075, -.085), (.075, -.08), (.195, -.132)], (x, y, z), 20)     # its shade
    lathe(i_, lens, [(0, -.26), (.035, -.255), (.055, -.23), (.06, -.18), (.06, -.11)], (x, y, z), 12)
    for a in range(4):
        c, s = math.cos(a * math.pi / 2 + .4), math.sin(a * math.pi / 2 + .4)
        pipe(i_, plate, [(x + c * .078, y - .11, z + s * .078), (x + c * .078, y - .23, z + s * .078), (x, y - .285, z)], .003, 4, .04)
    torus(i_, plate, (x, y - .19, z), .078, .003, 'y', 14, 4)
NAVE = [BENTS[1], BENTS[3], BENTS[5], BENTS[7]]; SIDE = [9.375, 5.625, 1.875, -3.75, -9.375]
for z in NAVE: lamp(0, Y(H - .29), z, .05)
for s in (-1, 1):
    for z in SIDE: lamp(s * 4.3, Y(LOFT - .27), round(z / .6) * .6 - .2, 0)   # under a joist
# conduit: from the panel up the south gable's post, along the loft beam, over to each lamp, saddles every 1.2 m
P = (NX + .62, 1.5)
for s in (-1, 1):
    y = Y(LOFT - .24); x = s * (NX + .09)
    pipe(i_, alu, [(x, y, -14.5), (x, y, 14.75)], .0105, 6)
    for k in range(24): box(i_, alu, (.012, .035, .02), (x, y, -14.3 + 1.25 * k))
    for z in SIDE:
        zz = round(z / .6) * .6 - .2
        box(i_, alu, (.07, .1, .07), (x, y, zz)); pipe(i_, alu, [(x, y, zz), (s * 4.3, y, zz)], .0105, 6); box(i_, alu, (.09, .03, .09), (s * 4.3, y + .005, zz))
    pipe(i_, alu, [(x, y, 14.75), (x, y, 14.88), (x, Y(1.6), 14.88)], .0105, 6, .05)
for z in NAVE:  # up the post and along the tie beam to the middle
    pipe(i_, alu, [(NX + .09, Y(LOFT - .24), z + .12), (NX + .09, Y(H - .45), z + .12), (.02, Y(H - .45), z + .12)], .0105, 6, .06); box(i_, alu, (.09, .09, .06), (0, Y(H - .45), z + .1))
box(i_, grey, (.36, .6, .11), (NX + .5, Y(1.6), 14.88)); box(i_, grey, (.33, .57, .008), (NX + .5, Y(1.6), 14.82)); box(i_, plate, (.02, .07, .02), (NX + .64, Y(1.6), 14.81))   # the panel
pipe(i_, alu, [(NX + .09, Y(1.6), 14.88), (NX + .33, Y(1.6), 14.88)], .0105, 6)
for s, x in ((1, NX + .09), (-1, -NX - .09)):  # switch boxes and a covered outlet by each side of the door
    box(i_, alu, (.075, .115, .05), (x, Y(1.25), 14.87)); box(i_, whitep, (.07, .11, .006), (x, Y(1.25), 14.842)); box(i_, whitep, (.012, .03, .016), (x, Y(1.26), 14.834), (.3, 0, 0))
    pipe(i_, alu, [(x, Y(1.6), 14.88), (x, Y(1.3), 14.88)], .0105, 6)
box(i_, deck, (1.6, 1.5, .02), (NX + .98, Y(1.55), 14.905))   # the board they are on
# fire extinguisher and a first-aid box
lathe(i_, redp, [(.0, 0), (.075, .0), (.08, .02), (.08, .4), (.05, .46), (.022, .48), (.022, .5), (0, .5)], (NX + .95, Y(.95), 14.79), 16); box(i_, plate, (.05, .05, .1), (NX + .95, Y(1.47), 14.77)); pipe(i_, black, [(NX + .97, Y(1.46), 14.74), (NX + 1.06, Y(1.42), 14.72), (NX + 1.06, Y(1.1), 14.74)], .011, 6, .06); box(i_, plate, (.12, .03, .2), (NX + .95, Y(1.2), 14.83))
box(i_, whitep, (.32, .24, .12), (NX + 1.45, Y(1.6), 14.84)); box(i_, redp, (.12, .035, .004), (NX + 1.45, Y(1.6), 14.778)); box(i_, redp, (.035, .12, .004), (NX + 1.45, Y(1.6), 14.778))
# --- the tool wall: south gable west of the door, a rail with pegs, everything hangs on two of them or on its hook
TZ = 14.86
beam(i_, timber, (-8.55, Y(1.72), TZ + .02), (-3.3, Y(1.72), TZ + .02), .03, .12)
for x in (-8.4, -6.7, -4.9, -3.4): box(i_, timber, (.09, 1.4, .025), (x, Y(1.6), TZ + .037))   # cleats over the wall's girts, the rail on them
def peg(x):
    for d in (-.035, .035): pipe(i_, ash, [(x + d, Y(1.72), TZ + .01), (x + d, Y(1.735), TZ - .11)], .009, 6)
def handle(x, y0, y1): pipe(i_, ash, [(x, Y(y0), TZ - .06), (x, Y(y1), TZ - .06)], .0165, 8)
# (the hay fork and the scraper he works with are things of their own, below: js/farmbarnwork.js hangs them on their pegs at x -3.7 and -4.35)
for x, kind in ((-3.7, ''), (-4.35, ''), (-4.95, 'manure'), (-5.35, 'scoop'), (-5.82, 'broom'), (-6.35, 'spade')):
    peg(x); z = TZ - .06
    if not kind: continue
    if kind == 'manure':  # heads up, tines standing: hung by the shoulders
        n, w = 6, .24; handle(x, .3, 1.66)
        pipe(i_, steel, [(x - w / 2, Y(1.8), z), (x + w / 2, Y(1.8), z)], .007, 6); pipe(i_, steel, [(x, Y(1.62), z), (x, Y(1.8), z)], .011, 6)
        for k in range(n): xx = x - w / 2 + w * k / (n - 1); pipe(i_, steel, [(xx, Y(1.8), z), (xx, Y(1.93), z - .025), (xx, Y(2.12), z + .01)], .0045, 5, .06)
        lathe(i_, steel, [(.018, 1.52), (.02, 1.68), (.012, 1.7)], (x, Y(0), z), 8)
    else:
        w = {'scoop': .34, 'broom': .45, 'spade': .19}[kind]; handle(x, .62, 1.72 if kind in ('scoop', 'spade') else 1.95)
        if kind in ('scoop', 'spade'):
            pipe(i_, ash, [(x - .055, Y(1.83), z), (x + .055, Y(1.83), z)], .014, 6); [pipe(i_, steel, [(x, Y(1.7), z), (x + d, Y(1.83), z)], .007, 5) for d in (-.055, .055)]
            for k in range(5): a = (k - 2) / 2; box(i_, steel, (w / 5 + .004, .42 if kind == 'scoop' else .3, .003), (x + a * w * .4, Y(.42 if kind == 'scoop' else .5), z - .05 * a * a - .01), (.06, a * .5, 0))
            lathe(i_, steel, [(.019, .6), (.021, .85)], (x, Y(0), z), 8)
        elif kind == 'broom':
            box(i_, ash, (w, .05, .07), (x, Y(.6), z - .01))
            for k in range(22): box(i_, green, (.013, .1, .05), (x - w / 2 + .02 + k * (w - .04) / 21, Y(.53), z - .01), (R.uniform(-.06, .06), 0, R.uniform(-.06, .06)))
for x, r_ in ((-7.0, .15), (-7.45, .12)):  # coiled lead ropes, a halter, a hose on its hanger
    pipe(i_, plate, [(x, Y(1.72), TZ), (x, Y(1.72), TZ - .1), (x, Y(1.76), TZ - .12)], .006, 5, .02)
    for k in range(4): torus(i_, rope, (x + R.uniform(-.01, .01), Y(1.73 - r_), TZ - .03 - k * .016), r_ + R.uniform(-.012, .012), .008, 'z', 20, 5)
    lathe(i_, plate, [(0, -.004), (.012, -.004), (.012, .06), (0, .06)], (x + .02, Y(1.72 - 2 * r_ - .06), TZ - .06), 6)
lathe(i_, redp, [(.13, -.1), (.16, -.1), (.13, -.08), (.13, .08), (.16, .1), (.13, .1)], (-8.1, Y(1.6), TZ - .06), 18, 'z')
for k in range(6): torus(i_, green, (-8.1, Y(1.6), TZ - .13 + k * .026), .148 + (k % 2) * .012, .0115, 'z', 22, 6)
pipe(i_, green, [(-7.94, Y(1.6), TZ - .06), (-7.93, Y(1.1), TZ - .07), (-7.9, Y(.75), TZ - .1)], .0115, 6, .1); lathe(i_, plate, [(.014, -.12), (.018, -.1), (.013, 0)], (-7.9, Y(.75), TZ - .1), 8)
# wheelbarrow under the tools, buckets, a barrel of lime, mineral blocks, feed sacks on a pallet
bx, bz = -7.55, 13.1
for sx in (-1, 1): pipe(i_, ash, [(bx + sx * .3, Y(.52), bz + .85), (bx + sx * .24, Y(.4), bz), (bx + sx * .06, Y(.2), bz - .72)], .02, 7); pipe(i_, plate, [(bx + sx * .27, Y(.43), bz + .25), (bx + sx * .29, Y(.014), bz + .32), (bx + sx * .27, Y(.014), bz + .05), (bx + sx * .24, Y(.4), bz - .08)], .012, 6, .05)
lathe(i_, black, [(.12, -.04), (.17, -.045), (.2, -.02), (.2, .02), (.17, .045), (.12, .04)], (bx, Y(.2), bz - .72), 18, 'x'); lathe(i_, plate, [(0, -.05), (.12, -.02), (.12, .02), (0, .05)], (bx, Y(.2), bz - .72), 12, 'x'); pipe(i_, steel, [(bx - .08, Y(.2), bz - .72), (bx + .08, Y(.2), bz - .72)], .009, 6)
for a, b, w0, w1 in (((.44, .52), (.74, .62), .22, .33), ((.44, -.42), (.74, -.72), .2, .33)):  # tray: ends
    pass
def quad(m, p, two=True):
    add(i_, m, p, [[0, 1, 2, 3]] + ([[3, 2, 1, 0]] if two else []), [[(0, 0), (.6, 0), (.6, .4), (0, .4)]] * (2 if two else 1))
lo = [(bx - .2, Y(.43), bz - .38), (bx + .2, Y(.43), bz - .38), (bx + .23, Y(.45), bz + .42), (bx - .23, Y(.45), bz + .42)]; hi = [(bx - .31, Y(.72), bz - .64), (bx + .31, Y(.72), bz - .64), (bx + .34, Y(.72), bz + .56), (bx - .34, Y(.72), bz + .56)]
quad(green, lo); [quad(green, [lo[k], lo[(k + 1) % 4], hi[(k + 1) % 4], hi[k]]) for k in range(4)]; pipe(i_, green, hi + [hi[0]], .009, 6, .06)
litter(i_, straw, bx - .27, bx + .27, bz - .5, bz + .46, Y(.6), .13, .13, 5, 24)
def bucket(x, z, m, y=0):
    lathe(i_, m, [(0, .006), (.1, .006), (.145, .3), (.15, .3), (.15, .312), (.14, .312), (.096, .02), (0, .02)], (x, Y(y), z), 18); pipe(i_, plate, [(x - .147, Y(y + .29), z), (x - .13, Y(y + .2), z + .12), (x, Y(y + .16), z + .165), (x + .13, Y(y + .2), z + .12), (x + .147, Y(y + .29), z)], .003, 5, .06)
bucket(-6.55, 14.5, black); bucket(-6.2, 14.45, blue); bucket(-6.35, 14.1, galv)
px, pz = 7.6, 13.4  # pallet
for k in range(6): box(i_, raw, (1.0, .02, .12), (px, Y(.12), pz - .5 + k * .2))
for x in (-.45, 0, .45): box(i_, raw2, (.09, .1, 1.12), (px + x, Y(.06), pz))
for l in range(5):
    for k in range(2):
        a = R.uniform(-.05, .05); V = []
        cx, cz = px + (-.24 if k == 0 else .24), pz + R.uniform(-.03, .03)
        for sx in (0, 1): lathe(i_, kraft, [(.0, -.4), (.05, -.405), (.075, -.36), (.082, 0), (.075, .36), (.05, .405), (0, .4)], (cx - .11 + sx * .22, Y(.193 + l * .128), cz), 10, 'z', True, rotm((math.pi / 2, 0, 0)) @ Matrix.Diagonal((1.55, 1, .8)))
lathe(i_, blue, [(0, 0), (.27, 0), (.29, .05), (.28, .3), (.295, .32), (.28, .34), (.28, .62), (.29, .86), (.27, .9), (0, .9)], (6.55, Y(0), 14.45), 22); torus(i_, plate, (6.55, Y(.87), 14.45), .285, .012, 'y', 22, 5)
for k in range(3): box(i_, (redp, whitep, blue)[k], (.22, .24, .22), (5.85, Y(.12), 14.6 - k * .27), (0, .1 * k, 0))
# --- one bale of hay and one of straw: the game lays out as many as he has (js/farminside.js FARM_BALES), in the loft and on these pallets in the north bay
for n, m in (('stock__hay', hay), ('stock__straw', straw)): bale(n, m, twine, (0, .18, 0))
for n, m in (('tool__flake_hay', hay), ('tool__flake_straw', straw)): flake(n, m, (0, .18, 0))
def tuft(n, m):   # a forkful: a round heap closed underneath, stalks hanging over all its edges
    r = random.Random(5); N = 14; rings = [(0, -.05), (.13, -.045), (.23, 0), (.22, .07), (.13, .15), (0, .19)]
    V = [(math.cos(k / N * math.tau) * a * (1 + .16 * math.sin(k * 2.3 + i)), y + .02 * math.sin(k * 1.9 + i * 2), math.sin(k / N * math.tau) * a * .92 * (1 + .14 * math.cos(k * 1.7 + i))) for i, (a, y) in enumerate(rings) for k in range(N)]
    F = [[i * N + k, (i + 1) * N + k, (i + 1) * N + (k + 1) % N, i * N + (k + 1) % N] for i in range(len(rings) - 1) for k in range(N)]
    add(n, m, V, F, [[(V[j][0], V[j][2] + V[j][1]) for j in f] for f in F], True)
    for _ in range(120):
        t = r.random() * math.tau; a = r.uniform(.08, .23); y = r.uniform(-.03, .15) * (1.25 - a * 3); l = r.uniform(.09, .24); d = t + r.uniform(-.9, .9)
        beam(n, m, (math.cos(t) * a, y, math.sin(t) * a), (math.cos(t) * a + math.cos(d) * l, y + r.uniform(-.55, .35) * l, math.sin(t) * a + math.sin(d) * l), .0055, .0035)
# his tools: the business end at 0, the shaft up its y, the hollow to +z; a forkful of straw and one of hay to go on the tines
f_ = 'tool__fork'; pipe(f_, ash, [(0, .46, 0), (0, 1.82, 0)], .0165, 10)
# (four tines 30 cm long, 7 cm apart, bowed as a hay fork's are: out from the ferrule in two shoulders, hollow to +z, drawn to points)
lathe(f_, steel, [(.013, .39), (.021, .42), (.019, .62)], (0, 0, 0), 10)
for s_, w_, h_ in ((-1, .105, .335), (1, .105, .335), (-1, .035, .355), (1, .035, .355)):
    P_ = [(0, .43, 0), (s_ * w_ * .55, .40, .002), (s_ * w_, h_, .008), (s_ * w_, .22, .034), (s_ * w_, .10, .03), (s_ * w_, 0, 0)]
    pipe(f_, steel, P_[:4], .0062, 6, .03); pipe(f_, steel, P_[3:5], .0056, 6); pipe(f_, steel, P_[4:], .0042, 6)
f_ = 'tool__scraper'; pipe(f_, ash, [(0, .13, 0), (0, 1.55, 0)], .0165, 10); box(f_, black, (.6, .13, .012), (0, .065, .02)); box(f_, plate, (.58, .05, .02), (0, .125, .02)); [pipe(f_, plate, [(d, .135, .02), (0, .36, 0)], .007, 5) for d in (-.15, .15)]
for n, m in (('tool__straw', straw), ('tool__hay', hay)): tuft(n, m)
for k in range(6): box(i_, raw, (3.7, .02, .12), (-6.9, Y(.12), -14.3 + k * .74)); 
for x in (-8.5, -7.4, -6.3, -5.3): box(i_, raw2, (.09, .1, 4.0), (x, Y(.06), -12.45))
litter(i_, straw, -5.3, -3.6, -14.3, -10.2, Y(.002), .05, .25, 9, 90)
# --- the loft: a loose heap of hay by the gap it goes down through, a fork standing in it
for x0, x1 in ((-5.4, -2.7), (4.7, 6.6)): litter(i_, hay, x0, x1, -1.1, 1.7, Y(LOFT + .002), .55 if x0 < 0 else .3, .24, int(x1 * 10), 160)
pipe(i_, ash, [(-4.0, Y(LOFT + .45), .1), (-4.35, Y(LOFT + 1.65), .35)], .0165, 8); [pipe(i_, steel, [(-4.0 + d, Y(LOFT + .47), .1), (-3.92 + d, Y(LOFT + .15), .02)], .005, 5) for d in (-.08, 0, .08)]
# --- the hay track under the ridge with its trolley, fork and rope, as every hay barn had
box(i_, plate, (.09, .1, 29.4), (0, Y(RY - .47), 0))
for z in BENTS: box(i_, plate, (.05, .24, .05), (0, Y(RY - .36), z))
# (the trolley and its fork move, js/farmbarnwork.js farmHoist: each about its own middle, the trolley under the rail at 0, the fork's sheave at 0; at rest at z 13.2)
tz = 13.2; t_ = 'tool__trolley'
box(t_, plate, (.16, .2, .5), (0, 0, 0)); [lathe(t_, plate, [(0, -.02), (.05, -.02), (.05, .02), (0, .02)], (sx * .07, .1, dz), 10, 'x') for sx in (-1, 1) for dz in (-.17, .17)]
pipe('tool__rope', rope, [(0, 0, 0), (0, -1, 0)], .012, 6); lathe('tool__hayfork', ash, [(.02, -.09), (.07, -.07), (.075, 0), (.07, .07), (.02, .09)], (0, -.05, 0), 12, 'x')
for s in (-1, 1): pipe('tool__hayfork', steel, [(s * .03, -.13, 0), (s * .3, -.2, 0), (s * .34, -.8, 0), (s * .24, -.93, 0)], .012, 6, .12)
pipe(i_, rope, [(0, Y(RY - .6), tz - .25), (0, Y(RY - .75), -12), (1.6, Y(LOFT + 1.2), -14.5), (2.257, Y(1.8), -14.7044)], .012, 6, .3); pipe(i_, rope, [(2.257, Y(1.8), -14.7044), (2.5, Y(.8), -14.78)], .012, 6); pipe(i_, plate, [(2.42, Y(.7), -14.82), (2.58, Y(.9), -14.82)], .014, 6)
save('barn_in')
