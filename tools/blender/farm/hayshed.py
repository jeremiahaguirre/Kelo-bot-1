# The hay shed (16 x 8 m, 5.2 m to its eaves). After real open pole barns for hay: twelve 6 x 6 in treated poles on footings, a doubled carrier beam along each side with knee braces, nine
# Fink trusses of 8 m, purlins, ribbed steel on them, a gravel pad with sloped edges that keeps the lowest bales dry, a boarded corner at the east end for the tools. Round bales 4 x 5 ft:
# 1.2 m wide, 1.5 m across, about 450 kg. Sizes est. where no data sheet was at hand.
# blender -b --python tools/blender/farm/hayshed.py . x east, y up, z to its front.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
from inkit import _buf
reset()
pole = wood = M('pine', 'frame', 0xb0925f, 0, .8); board = wood; roofm = M('galvanised', 'roof', 0x5e6a72, .55, .5); galv = M('galvanised', 'galv', 0xb4babd, .8, .42)
trim = roofm; gravel = M('gravel', 'pad', 0x9d978a, 0, .95); dark = M('steel', 'dark', 0x3f4448, .8, .45); steel = galv; red = M('paint', 'red', 0xb3261e, 0, .4)
black = dark; ash = wood; paper = M('kraft', 'paper', 0xece7d8, 0, .9); lens = M('own', 'lens', 0xfff4e0, 0, .4); face = paper
hay = M('straw', 'hay', 0xbcab74, 0, 1); wrap = M('straw', 'wrap', 0xcdc092, 0, .95); net = wrap; loose = hay
W, D, H, SL = 8.0, 4.0, 5.2, .3; F = lambda y: FY + y; top = lambda z: F(H) + .24 + (D - abs(z)) * SL; rnd = random.Random(8)
# --- the pad: gravel, its edges sloped to the ground
P, Q = (W + .3, D + .3), (W + .85, D + .85); V = [(sx * P[0], FY, sz * P[1]) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(sx * Q[0], -.02, sz * Q[1]) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
fs = [[0, 3, 2, 1]] + [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)]; add('frame__pad', gravel, V, fs, [[(V[k][0], V[k][2]) for k in f] for f in fs])
# --- poles with their collars of concrete, carriers, knee braces, bolts
XS = [-8 + 3.2 * i + (.09 if i == 0 else -.09 if i == 5 else 0) for i in range(6)]
# (in the order it is built, js/farmmodels.js shows the pieces one after the other: nothing hangs in the air before what holds it)
SX = [(s, i, x) for s in (-1, 1) for i, x in enumerate(XS)]
for s, i, x in SX: box('frame__foot', gravel, (.34, .05, .34), (x, F(.015), s * 3.93))
for s, i, x in SX: box('frame__pole%d%d' % (s > 0, i), pole, (.14, H, .14), (x, F(H / 2), s * 3.93))
for s in (-1, 1):
    for d in (-.09, .09): box('frame__carrier', wood, (16.3, .235, .04), (0, F(H + .02), s * 3.93 + d))
    for x in (-4.9, 0, 4.9): box('frame__carrier', wood, (.5, .2, .035), (x, F(H + .02), s * 3.93 + s * .13))
for s, i, x in SX:
    for d in (-1, 1):
        if abs(x + d * .8) < 8: beam('frame__brace', wood, (x + d * .07, F(H - .95), s * 3.93), (x + d * .85, F(H - .12), s * 3.93), .09, .04)
for s, i, x in SX:
    for y in (H - .06, H + .1): bolt('frame__bolts', galv, (x, F(y), s * 4.045) if s > 0 else (x, F(y), -4.06), 'z', .02)
# --- nine Fink trusses with their nail plates, the bracing along their lower chords
for i in range(9):
    x = -7.95 + i * 15.9 / 8; n = 'frame__truss%d' % i; y0 = F(H) + .19
    box(n, wood, (.04, .1, 8.0), (x, y0, 0)); [beam(n, wood, (x, top(4.45) - .06, s * 4.45), (x, top(0) - .06, 0), .04, .1) for s in (-1, 1)]
    for s in (-1, 1):
        a, b, c = (x, y0, s * 1.33), (x, top(s * 2.0) - .1, s * 2.0), (x, top(0) - .1, 0); beam(n, wood, a, b, .036, .07); beam(n, wood, a, c, .036, .07)
for i in range(9):
    x = -7.95 + i * 15.9 / 8; y0 = F(H) + .19
    for s in (-1, 1):
        for p in ((x, y0, s * 1.33), (x, top(s * 2.0) - .1, s * 2.0), (x, y0 + .03, s * 3.8)): [box('frame__plates', galv, (.002, .13, .17), (x + d * .021, p[1], p[2])) for d in (-1, 1)]
    [box('frame__plates', galv, (.002, .16, .2), (x + d * .021, top(0) - .12, 0)) for d in (-1, 1)]
for z in (-1.33, 1.33): box('frame__runner', wood, (15.9, .04, .09), (0, F(H) + .26, z))
for x0, x1 in ((-7.95, -5.96), (5.96, 7.95)):
    for s in (-1, 1): beam('frame__runner', wood, (x0, F(H) + .13, s * 3.8), (x1, F(H) + .13, s * 1.4), .09, .03)
# --- purlins, ribbed steel, ridge cap, trims; steel in the gables
for s in (-1, 1):
    for k in range(7): z = s * (.12 + k * .71); box('roof__purlin', wood, (16.7, .04, .09), (0, top(z) + .02, z), (s * math.atan(SL), 0, 0))
    n = 68; V = []; fs = []
    for i in range(n + 1):
        x = -8.4 + 16.8 * i / n
        for a, h in ((x - .03, 0), (x - .015, .03), (x + .015, .03), (x + .03, 0)): a = max(-8.4, min(8.4, a)); V += [(a, top(4.6) + .06 + h, s * 4.6), (a, top(0) + .06 + h, 0)]
    for i in range(len(V) // 2 - 1): f = [i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1]; fs.append(f if s > 0 else f[::-1])
    uv = [[(V[k][0], V[k][2]) for k in f] for f in fs]; add('roof__steel', roofm, V, fs, uv); add('roof__under', galv, [(x, y - .008, z) for x, y, z in V], [f[::-1] for f in fs], [q[::-1] for q in uv])
    box('roof__trim', trim, (16.84, .12, .02), (0, top(4.6) + .02, s * 4.61))
    for x in (-8.41, 8.41): beam('roof__trim', trim, (x, top(4.6) + .04, s * 4.61), (x, top(0) + .04, 0), .02, .14)
beam('roof__cap', roofm, (-8.42, top(0) + .1, 0), (8.42, top(0) + .1, 0), .36, .02)
for x in (-1, 1):
    X = x * 8.06; V = [(X, F(H) + .1, -4.0), (X, F(H) + .1, 4.0), (X, top(4) - .02, 4.0), (X, top(0) - .02, 0), (X, top(4) - .02, -4.0)]; f = [0, 1, 2, 3, 4]; U = [(v[2], v[1]) for v in V]
    add('walls__gable', roofm, V, [f if x < 0 else f[::-1]], [U if x < 0 else U[::-1]]); add('walls__gablein', galv, [(X - x * .01, b, c) for a, b, c in V], [f[::-1] if x < 0 else f], [U[::-1] if x < 0 else U])
    for i in range(33): z = -4 + i * .25; h = top(z) - .04 - F(H) - .1; box('walls__gable', roofm, (.022, h, .035), (X + x * .008, F(H) + .1 + h / 2, z))
# --- boards low along the back, the boarded corner at the east end
for k in range(3): [box('walls__back', board, (x1 - x0 - .01, .2, .035), ((x0 + x1) / 2, F(.32 + k * .27), -4.03 + rnd.uniform(-.002, .002))) for x0, x1 in zip([-8.05, -4.8, -1.6, 1.6, 4.8], [-4.8, -1.6, 1.6, 4.8, 8.05])]
EX = 7.98
for k in range(11): box('walls__c_corner', board, (.03, .19, 4.2), (EX + rnd.uniform(-.002, .002), F(.2 + k * .2), -1.87))
for z in (-1.9, .18): box('walls__cornerpost', pole, (.1, 2.35, .1), (EX - .06, F(1.17), z))
# --- tools: rail with hooks, a hay knife and a broom that stay, the board with the bale list, extinguisher, first lamp, its switch, conduit
RX = EX - .035; box('fit__rail', wood, (.03, .1, 1.35), (RX, F(1.2), -1.05))
for z in (-1.6, -1.3, -1.0, -.7): pipe('fit__hooks', dark, [(RX - .015, F(1.22), z - .03), (RX - .06, F(1.22), z - .03), (RX - .075, F(1.25), z - .03)], .005, 6, .01); pipe('fit__hooks', dark, [(RX - .015, F(1.22), z + .03), (RX - .06, F(1.22), z + .03), (RX - .075, F(1.25), z + .03)], .005, 6, .01)
box('fit__knife', steel, (.004, .5, .1), (RX - .05, F(1.05), -1.6)); [box('fit__knife', steel, (.004, .04, .03), (RX - .05, F(.84 + k * .1), -1.54)) for k in range(5)]; pipe('fit__knife', ash, [(RX - .05, F(1.3), -1.6), (RX - .05, F(1.5), -1.6)], .014, 8)
pipe('fit__broom', ash, [(RX - .05, F(.22), -.7), (RX - .05, F(1.6), -.7)], .0125, 8); box('fit__broom', ash, (.05, .05, .3), (RX - .05, F(.2), -.7)); [box('fit__broom', loose, (.045, .16, .02), (RX - .05, F(.1), -.83 + i * .029)) for i in range(10)]
box('fit__board', board, (.015, .44, .36), (RX - .005, F(1.3), -.35)); box('fit__board', paper, (.003, .32, .26), (RX - .015, F(1.28), -.35)); box('fit__board', steel, (.012, .03, .1), (RX - .018, F(1.46), -.35)); [box('fit__board', black, (.001, .003, .2), (RX - .0175, F(1.4 - i * .022), -.35)) for i in range(11)]
lathe('fit__ext', red, [(0, 0), (.065, 0), (.07, .02), (.07, .38), (.05, .44), (.02, .46), (.02, .5), (0, .5)], (RX - .09, F(.62), .09), 16); pipe('fit__ext', black, [(RX - .09, F(1.1), .09), (RX - .16, F(1.08), .09), (RX - .165, F(.8), .09)], .01, 7, .04); box('fit__ext', dark, (.02, .06, .04), (RX - .09, F(1.13), .09)); box('fit__ext', dark, (.03, .04, .16), (RX - .01, F(.9), .09))
for x, z in ((-4.0, 1.6), (4.0, 1.6)):
    pipe('fit__lamps', dark, [(x, F(H) + .1, z), (x, F(H - .22), z)], .008, 6); lathe('fit__lamps', dark, [(0, .16), (.05, .16), (.06, .1), (.2, 0), (.21, 0), (.07, .12), (0, .13)], (x, F(H - .38), z), 20); lathe('fit__lens', lens, [(0, -.01), (.16, 0), (.16, .015), (0, .02)], (x, F(H - .37), z), 18)
pipe('fit__conduit', galv, [(RX - .02, F(1.15), .13), (RX - .02, F(2.3), .13), (7.9, F(H) + .08, .13), (7.9, F(H) + .08, 1.6), (-4.0, F(H) + .08, 1.6)], .011, 6, .05); box('fit__switch', galv, (.05, .11, .07), (RX - .02, F(1.1), .13)); box('fit__switch', black, (.012, .025, .012), (RX - .05, F(1.11), .13))
q = random.Random(9)   # (stalks lying about: thick where he forks, thin along the stack)
for k in range(560):
    x, z = (6.8 + q.gauss(0, .45), -1.75 + q.gauss(0, .3)) if k < 260 else (q.uniform(-7.6, 5.7), q.gauss(.45, .5)); t = q.random() * math.tau; l = q.uniform(.07, .2); y = FY + .004 + (q.random() * .03 if k < 260 else 0)
    if abs(x) < 7.8 and abs(z) < 3.8: beam('fit__litter', loose, (x, y, z), (x + math.cos(t) * l, y + q.uniform(0, .012), z + math.sin(t) * l), .007, .003)
# --- what the game places: a round bale in its net (its middle at 0, its ends to z), one opened, a tuft, a heap, the fork, the probe
def round_bale(n, seed, open_=False):
    q = random.Random(seed); R0, L, N = .75, 1.2, 22
    side = [(-L / 2 + .03, R0 - .035), (-L / 2 + .09, R0 - .004), (-.2, R0), (.2, R0), (L / 2 - .09, R0 - .004), (L / 2 - .03, R0 - .035)]
    lathe(n, hay if open_ else wrap, [(r, z) for z, r in side], (0, 0, 0), N, 'z')
    for s in (-1, 1): e = [(0, .0), (.1, .012), (.2, -.006), (.32, .012), (.44, -.004), (.56, .012), (.66, -.002), (R0 - .035, -.03)]; p = [(r, s * (L / 2 + d)) for r, d in e]; lathe(n, hay if open_ else wrap, p[::-1] if s > 0 else p, (0, 0, 0), N, 'z')
round_bale('tool__round', 3); round_bale('tool__open', 4, True)
q = random.Random(12)
for _ in range(120): a = q.random() * math.tau; r = .74 + q.uniform(-.01, .02); z = q.uniform(-.58, .58); b = a + q.uniform(-.25, .25); l = q.uniform(.05, .16); beam('tool__open', loose, (math.cos(a) * r, math.sin(a) * r, z), (math.cos(b) * (r + l * .5), math.sin(b) * (r + l * .5), z + q.uniform(-.08, .08)), .006, .003)
def tuft(n, rx, ry, rz, blades, seed):
    q = random.Random(seed); lathe(n, loose, [(0, -ry * .5), (rx * .7, -ry * .4), (rx, 0), (rx * .75, ry * .5), (rx * .3, ry * .8), (0, ry * .9)], (0, ry * .5, 0), 11)
    for _ in range(blades): a = q.random() * math.tau; r = rx * q.uniform(.4, .95); y = ry * q.uniform(.2, 1.2); l = q.uniform(.08, .2); beam(n, loose, (math.cos(a) * r, y, math.sin(a) * r), (math.cos(a + .4) * (r + l), y + q.uniform(-.06, .09), math.sin(a + .4) * (r + l)), .006, .003)
tuft('tool__tuft', .17, .13, .17, 50, 5)
def lump(n, R, H, seed, stalks):
    """a forkful let go: an uneven mound that runs out flat, matted over with stalks lying every way, the outer ones on the floor, some standing off. The game lays several into and onto each other (js/farmhay.js farmHayPile)"""
    q = random.Random(seed); K, M = 6, 15; w = [q.uniform(0, math.tau) for _ in range(5)]
    edge = lambda a: R * (1 + .13 * math.sin(2 * a + w[0]) + .10 * math.sin(3 * a + w[1]) + .06 * math.sin(7 * a + w[2]))
    def up(x, z): a = math.atan2(z, x); r = min(1, math.hypot(x, z) / edge(a)); return H * (1 - r * r) ** 1.15 * (1 + .16 * math.sin(9 * x / R + w[3]) * math.cos(8 * z / R + w[4]))
    V = [(0, up(0, 0), 0)]
    for k in range(1, K + 1):
        for j in range(M): a = (j + .5 * (k % 2)) / M * math.tau; r = edge(a) * k / K; x, z = math.cos(a) * r, math.sin(a) * r; V.append((x, up(x, z) * q.uniform(.86, 1.14) if k < K else -.004, z))
    at = lambda k, j: 1 + (k - 1) * M + j % M; F = [[0, at(1, j + 1), at(1, j)] for j in range(M)]
    for k in range(1, K):
        for j in range(M): F += ([[at(k, j), at(k, j + 1), at(k + 1, j)], [at(k, j + 1), at(k + 1, j + 1), at(k + 1, j)]] if k % 2 == 0 else [[at(k, j), at(k + 1, j + 1), at(k + 1, j)], [at(k, j), at(k, j + 1), at(k + 1, j + 1)]])
    add(n, hay, V, F, [[(V[i][0], V[i][2]) for i in f] for f in F], True)
    for i in range(stalks):
        a, r = q.random() * math.tau, math.sqrt(q.random()) * 1.12; x, z = math.cos(a) * r * edge(a), math.sin(a) * r * edge(a); t, l = q.random() * math.tau, q.uniform(.07, .2); dx, dz = math.cos(t) * l / 2, math.sin(t) * l / 2
        lift = q.uniform(.02, .10) if q.random() < .22 else 0; p0 = Vector((x - dx, max(.003, up(x - dx, z - dz) + .004), z - dz)); p1 = Vector((x + dx, max(.003, up(x + dx, z + dz) + .005) + lift, z + dz)); m = (p0 + p1) / 2; m.y = max(m.y, up(m.x, m.z) + .006)
        for A, B in ((p0, m), (m, p1)):   # (a stalk in two pieces with a bend, three sides each, no ends)
            d = (B - A).normalized(); s = d.cross(Vector((0, 1, 0))).normalized() * .0032; u = s.cross(d).normalized() * .0045; c = [-s, s, u]; W = [A + o for o in c] + [B + o for o in c]; g = [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]
            if (W[1] - W[0]).cross(W[3] - W[0]).dot(u) > 0: g = [f[::-1] for f in g]
            e = q.random(); add(n, hay, W, g, [[(e, 0), (e + .006, 0), (e + .006, .1), (e, .1)]] * 3, True)
lump('tool__heap', .33, .2, 6, 230)
# (the fork: the ends of its tines at 0, its handle back along +z; the probe: its tip at 0, its grip back along +z)
for x in (-.09, -.03, .03, .09): pipe('tool__fork', steel, [(x, .02, 0), (x, 0, .12), (x * .9, .005, .28), (0, .02, .34)], .004, 6, .03)
pipe('tool__fork', steel, [(0, .02, .33), (0, .03, .5)], .011, 8); pipe('tool__fork', ash, [(0, .03, .45), (0, .03, 1.62)], .0145, 10)
pipe('tool__probe', steel, [(0, 0, .02), (0, 0, .6)], .005, 8); lathe('tool__probe', steel, [(0, -.02), (.005, .02), (0, .02)], (0, 0, 0), 8, 'z'); pipe('tool__probe', black, [(-.12, 0, .62), (.12, 0, .62)], .014, 10); lathe('tool__probe', dark, [(0, 0), (.04, 0), (.04, .03), (0, .03)], (0, .05, .6), 18, 'z'); lathe('tool__probe', face, [(0, 0), (.035, 0), (.035, .003), (0, .003)], (0, .05, .63), 18, 'z'); box('tool__probe', dark, (.003, .028, .001), (.004, .058, .634), (0, 0, .6))
save('hayshed')
