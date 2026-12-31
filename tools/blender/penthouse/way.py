# The way up through the penthouse's core, after sheet A-401 ("emergency staircase", "fire suppression monitors"): the lift's shaft and
# the stair's own room on the upper floor, a dogleg stair up to the roof, the drum under the helipad as a room.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/way.py   (LOOK=<dir>: pictures)
# Original work, CC0. Sizes: .claude/plans/la-penthouse-upstairs.md. Nodes: core (upper floor), drum (roof), door_core (its leaf, turns about its east edge)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
C, D = 'core', 'drum'
import real, furn
from real import glow
_slab, _turned = slab, turned
def slab(P, x0, x1, y0, y1, z0, z1, k, **o):
    """What stands in the drum has eased edges, walls and floors stay sharp."""
    if P != D or k in ('plaster', 'screed', 'concrete') or min(x1 - x0, y1 - y0, z1 - z0) < .014: return _slab(P, x0, x1, y0, y1, z0, z1, k, **o)
    was = furn.S; furn.S = P
    try: return real.rbox(x0, x1, y0, y1, z0, z1, k, .006, 2)
    finally: furn.S = was
def turned(P, prof, x, z, k, n=20): return _turned(P, prof, x, z, k, max(n, 36))
F2, F3, CE = 3.8, 7.9, 7.2                                       # upper floor, roof, the ceiling between them
# --- the lift's shaft and the stair's room on the upper floor ---
LX0, LX1, LZ0, LZ1 = 18.4, 20.55, 11.35, 13.35                   # outside of the shaft
X0, X1, Z0, Z1 = 20.55, 23.25, 8.55, 13.65                       # inside of the stair's room
W, DX0, DX1 = .12, 22.1, 23.1                                    # its walls, its door
solid(C, [(LX0, LX1, F2, CE, LZ0, LZ1), (X0 - W, X1 + W, F2, CE, Z0 - W, Z1 + W)], 'plaster',
      [(LX0 + .12, LX1, F2 - 1, CE + 1, LZ0 + .12, LZ1 - .12), (X0, X1, F2 - 1, CE + 1, Z0, Z1), (19.0, 19.96, F2 - 1, F2 + 2.2, LZ1 - 1, LZ1 + 1), (DX0, DX1, F2 - 1, F2 + 2.17, Z1 - 1, Z1 + 1)])   # (one body)
for x in (19.0, 19.92): slab(C, x, x + .04, F2, F2 + 2.2, LZ1 - .14, LZ1 + .03, 'bronze')
slab(C, 19.0, 19.96, F2 + 2.16, F2 + 2.2, LZ1 - .14, LZ1 + .03, 'bronze')
for i in (0, 1): slab(C, 19.045 + i * .436, 19.475 + i * .436, F2, F2 + 2.16, LZ1 - .08, LZ1 - .05, 'steel')
slab(C, 20.12, 20.2, F2 + 1.0, F2 + 1.18, LZ1, LZ1 + .012, 'steel'); cyl(C, .014, F2 + 1.06, F2 + 1.075, 20.16, LZ1 + .012, 'black', 10)
for x in (DX0, DX1 - .04): slab(C, x, x + .04, F2, F2 + 2.17, Z1 - .02, Z1 + W + .02, 'walnut')
slab(C, DX0, DX1, F2 + 2.13, F2 + 2.17, Z1 - .02, Z1 + W + .02, 'walnut')
slab(C, 22.45, 22.75, F2 + 2.26, F2 + 2.38, Z1 + W, Z1 + W + .03, 'padlight')
# (glass where the spiral stair arrives: the landing's open edges, js/lapenthouseway.js walks between them)
def pane(P, a, b, y=F2, h=1.08):
    (ax, az), (bx, bz) = a, b; t = math.hypot(bx - ax, bz - az); ux, uz = (bz - az) / t * .006, -(bx - ax) / t * .006; V = [(x + k * ux, yy, z + k * uz) for yy in (y + .02, y + h) for x, z in (a, b) for k in (-1, 1)]
    mesh(P, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'glass'); tube(P, [(ax, y + h + .02, az), (bx, y + h + .02, bz)], .021, 'steel', 8); tube(P, [(ax, y + .05, az), (bx, y + .05, bz)], .025, 'steel', 6)
pane(C, (12.05, 10.4), (12.12, 11.3)); pane(C, (12.12, 11.3), (12.27, 12.15)); pane(C, (13.6, 11.55), (14.2, 11.03))
L = 'door_core'
slab(L, DX0 + .045, DX1 - .045, F2 + .01, F2 + 2.125, Z1 + .06, Z1 + .105, 'walnut')
def lever(P, x, y, z, s, side):
    """A lever handle on both faces of a leaf 45 mm thick whose middle is at z; s: which way the lever points along x."""
    for q in (-1, 1):
        f = z + q * .0225; slab(P, x - .02, x + .02, y - .08, y + .08, *sorted((f, f + q * .008)), side); kb.cyl(P, .009, .05, x, y + .03, f + q * .03, M(side), verts=10, axis='z')
        slab(P, *sorted((x - s * .01, x + s * .13)), y + .021, y + .039, *sorted((f + q * .046, f + q * .062)), side)
lever(L, DX0 + .11, F2 + 1.02, Z1 + .0825, 1, 'bronze')
# --- the stair: 24 risers of 0.171, treads 0.27, flights 1.1 m wide; up along the east side, half landing at the north, back along the west side ---
RISE, GO, N = (F3 + .02 - F2) / 24, .27, 11
def flight(P, x0, x1, z, s, y0, k='concrete'):
    """12 risers from y0 at z, walking along s (z+ or z-): one body, its underside smooth."""
    prof = [(z, y0)]
    for i in range(N): prof += [(z + s * GO * i, y0 + RISE * (i + 1)), (z + s * GO * (i + 1), y0 + RISE * (i + 1))]
    e = z + s * GO * N; prof += [(e, y0 + RISE * 12 - .34), (z + s * .3, y0)]
    n = len(prof); V = [(x, y, q) for x in (x0, x1) for q, y in prof]
    # (each step's end face on its own: the whole profile as one face folds)
    F_ = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    for o in (0, n):
        low = lambda q: max(y0, y0 + (RISE * 12 - .34) * max(0, (s * (q - z) - .3)) / (GO * N - .3))
        for i in range(N): a, b = z + s * GO * i, z + s * GO * (i + 1); m = len(V); V += [((x0, x1)[o > 0], y, q) for q, y in ((a, low(a)), (a, y0 + RISE * (i + 1)), (b, y0 + RISE * (i + 1)), (b, low(b)))]; F_.append((m, m + 1, m + 2, m + 3))
    mesh(P, V, F_, k)
    for i in range(N): slab(P, x0 + .04, x1 - .04, y0 + RISE * (i + 1), y0 + RISE * (i + 1) + .003, *sorted((z + s * (GO * i + .012), z + s * (GO * i + .05))), 'black')   # a dark strip on every nosing
HX, HY2 = 22.1, F2 + RISE * 12                                   # the east flight's inner edge; the half landing
FZ = 12.57
flight(C, HX, X1, FZ, -1, F2); flight(C, X0, X0 + 1.1, FZ - GO * N, 1, HY2)
slab(C, X0, X1, HY2 - .3, HY2, Z0, FZ - GO * N, 'concrete')
def handrail(P, x, z0, z1, y0, y1, posts=True, h=.9, ends=True):
    """A round rail along a flight, h over its nosings, on its own posts or on brackets in the wall."""
    d = .25 * (1 if z1 > z0 else -1); y0 += h; y1 += h
    tube(P, [(x, y0, z0 - d), (x, y0, z0), (x, y1, z1), (x, y1, z1 + d)], .021, 'steel', 10)
    for i in range(5):
        t = i / 4; z, y = z0 + (z1 - z0) * t, y0 + (y1 - y0) * t
        if posts: cyl(P, .014, y - h, y - .01, x, z, 'steel', 8)
    if posts:
        for q in (.3, .6): tube(P, [(x, y0 - q, z0), (x, y1 - q, z1)], .008, 'steel', 6)
handrail(C, HX - .06, FZ, FZ - GO * N, F2 + RISE, HY2); handrail(C, X0 + 1.16, FZ - GO * N, FZ, HY2 + RISE, F3 + .02)
tube(C, [(HX - .06, HY2 + .9, FZ - GO * N - .25), ((HX + X0 + 1.1) / 2, HY2 + .98, FZ - GO * N - .28), (X0 + 1.16, HY2 + RISE + .9, FZ - GO * N - .25)], .021, 'steel', 10)
for x, s, a, b, y0, y1 in ((X1 - .07, -1, FZ, FZ - GO * N, F2 + RISE, HY2), (X0 + .07, 1, FZ - GO * N, FZ, HY2 + RISE, F3 + .02)):
    handrail(C, x, a, b, y0, y1, posts=False)
    for i in range(4): t = (i + .5) / 4; z, y = a + (b - a) * t, y0 + (y1 - y0) * t + .87; slab(C, *sorted((x, X1 if s < 0 else X0)), y - .02, y, z - .01, z + .01, 'steel')
for z in (8.75, 12.9):                                           # lamps on its walls
    slab(C, X1 - .05, X1, F2 + 2.35, F2 + 2.6, z - .13, z + .13, 'black'); slab(C, X1 - .07, X1 - .05, F2 + 2.37, F2 + 2.58, z - .11, z + .11, 'opal'); glow(X1 - .16, F2 + 2.47, z, 26, .10)
# --- the drum: its floor over the roof's opening (x 18.5 to 23.4, z 8.4 to 13.7), the stair's hole left free ---
MX, MZ, R = 21.3, 9.4, 4.6
# (3 cm over the opening's edges and 1 mm lower than the ceiling round it: edge to edge, the day came through)
for a, b, c, d in ((18.47, 20.55, 8.37, LZ0), (X0, 23.43, FZ, 13.73), (X1, 23.43, 8.37, FZ), (18.47, X1, 8.37, Z0), (18.47, X0, LZ1, 13.73)): _slab(D, a, b, CE - .001, F3, c, d, 'plaster')   # (each a body of its own: in one body two sides that look the same way share a place in the light picture)
def cut(o, x0, x1, z0, z1, y0, y1):
    q = slab(D, x0, x1, y0, y1, z0, z1, 'concrete'); m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = q
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='c'); kb._parts[D].remove(q); bpy.data.objects.remove(q)
fl = cyl(D, R + .02, F3, F3 + .02, MX, MZ, 'screed', 64); cut(fl, X0, X1, Z0, FZ, 7, 9)
slab(D, 20.8, 21.8, F3, F3 + .02, 13.95, 14.36, 'screed')
for a in ((LX0, LX0 + .15, LZ0 + .15, LZ1 - .15), (LX1 - .15, LX1, LZ0 + .15, LZ1 - .15), (LX0, LX1, LZ0, LZ0 + .15), (LX0, LX1, LZ1 - .15, LZ1), (LX0, LX1, LZ0, LZ1)): slab(D, a[0], a[1], F3 + (2.1 if a == (LX0, LX1, LZ0, LZ1) else 0), F3 + (2.25 if a == (LX0, LX1, LZ0, LZ1) else 2.1), a[2], a[3], 'plaster')   # the lift's head
slab(D, LX0 - .03, LX1 + .03, F3 + 2.25, F3 + 2.29, LZ0 - .03, LZ1 + .03, 'zinc')
slab(D, 19.0, 19.8, F3 + .3, F3 + 1.9, LZ0 - .03, LZ0, 'zinc'); slab(D, 19.68, 19.72, F3 + 1.0, F3 + 1.16, LZ0 - .07, LZ0 - .03, 'black')   # its machine's hatch
def guard(P, pts, y, h=1.1):
    for (ax, az), (bx, bz) in zip(pts, pts[1:]):
        n = max(1, round(math.hypot(bx - ax, bz - az) / .12))
        for i in range(n + 1): t = i / n; big = i % 9 == 0 or i == n; cyl(P, .016 if big else .006, y, y + h, ax + (bx - ax) * t, az + (bz - az) * t, 'steel', 8 if big else 5)
    tube(P, [(x, y + h, z) for x, z in pts], .021, 'steel', 10); tube(P, [(x, y + .08, z) for x, z in pts], .01, 'steel', 6)
guard(D, [(X0 - .04, FZ), (X0 - .04, Z0 - .04), (X1 + .04, Z0 - .04), (X1 + .04, FZ + .04), (X0 + 1.16, FZ + .04)], F3 + .02)
# what stands in it, each on the round wall, facing the middle: angle 0 = east, 90 = south
Y = F3 + .02
def wall(a, r=R): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); return MX + c * r, Y, MZ + s * r, math.atan2(-c, -s)
def on(a, back=0): return Put(*wall(a, R - back))
for i, a in enumerate((-46, -36.5, -27)):                        # the switchboard: three cabinets, the helipad's lamps, the lift, the roof's plant
    with on(a, .2):
        slab(D, -.36, .36, 0, 2.0, -.17, .19, 'potgrey'); slab(D, -.34, .34, .1, 1.97, .19, .205, 'zinc'); slab(D, -.36, .36, 0, .08, -.17, .2, 'black'); slab(D, .26, .285, .95, 1.15, .205, .23, 'black')
        slab(D, -.24, .1, 1.45, 1.75, .205, .212, 'black')
        for k in range(6): cyl_ = kb.cyl(D, .014, .014, -.2 + k * .052, 1.35, .212, M(('padlight', 'padlight', 'padred', 'padlight', 'brass', 'padlight')[(k + i) % 6]), verts=10, axis='z')
        for k in range(5): slab(D, -.2 + k * .06, -.17 + k * .06, 1.52, 1.68, .212, .222, 'steel')
        if i == 1: slab(D, -.1, .1, 1.0, 1.17, .205, .208, 'padyellow')
        for x in (-.2, .2): cyl(D, .03, 2.0, 2.8, x, -.08, 'steel', 8)
for i, a in enumerate((19, 25.2, 31.4, 37.6)):                   # four lockers, the fire crew's things behind their doors; the bench before them
    with on(a, .26):
        slab(D, -.235, .235, .08, 1.9, -.22, .23, 'zinc'); slab(D, -.22, .22, 0, .08, -.2, .2, 'black'); slab(D, -.222, .222, .1, 1.88, .23, .246, 'spandrel'); slab(D, .15, .17, .95, 1.1, .246, .268, 'steel')
        for k in range(4): slab(D, -.12, .12, 1.6 + k * .05, 1.615 + k * .05, .246, .25, 'black')
        slab(D, -.06, .06, 1.44, 1.52, .246, .249, 'ivory')
with on(28.3, .95):
    for k in range(3): slab(D, -.75, .75, .42, .46, -.18 + k * .125, -.07 + k * .125, 'tread')
    for x in (-.55, .55): slab(D, x - .02, x + .02, 0, .42, -.16, .16, 'steel')
for i in range(5):                                               # fire suppression: five foam bottles in their rack, a manifold over them, the pump and its motor
    with on(158 + i * 6.2, .24):
        turned(D, ((.13, 0), (.14, .03), (.14, 1.28), (.12, 1.38), (.05, 1.45), (.035, 1.5)), 0, 0, 'padred', 18); cyl(D, .04, 1.5, 1.6, 0, 0, 'brass', 10); slab(D, -.15, .15, .9, .94, -.16, .15, 'steel'); slab(D, -.07, .07, .62, .8, .137, .145, 'ivory'); tube(D, [(0, 1.6, 0), (0, 1.75, 0), (0, 1.8, -.06)], .014, 'steel', 8)
tube(D, [tuple(p for p in (wall(154 + i * 3.3, R - .3)[0], Y + 1.8, wall(154 + i * 3.3, R - .3)[2])) for i in range(11)], .04, 'padred', 10)
q = wall(187, R - .3); tube(D, [(q[0], Y + 1.8, q[2]), (q[0], Y + 2.9, q[2])], .04, 'padred', 10)
with on(204, .62):
    slab(D, -.55, .55, 0, .12, -.3, .3, 'black'); kb.cyl(D, .19, .5, -.22, .4, 0, M('padred'), verts=20, axis='x'); kb.cyl(D, .2, .03, .05, .4, 0, M('steel'), verts=20, axis='x'); turned(D, ((.13, .12), (.16, .2), (.16, .55), (.1, .62), (.1, .8), (.13, .82)), .32, 0, 'padred', 18)
    for k in range(9): a = k * math.tau / 9; slab(D, -.46, .0, .4 + math.sin(a) * .19 - .008, .4 + math.sin(a) * .19 + .008, math.cos(a) * .195 - .008, math.cos(a) * .195 + .008, 'padred')
    kb.cyl(D, .06, .05, .32, .45, .18, M('ivory'), verts=16, axis='z'); tube(D, [(.32, .82, 0), (.32, 1.8, 0), (.32, 1.8, -.4)], .04, 'padred', 10)
with on(228, .2):                                                # a hose reel
    slab(D, -.38, .38, .75, 1.55, -.18, -.02, 'padred'); kb.cyl(D, .3, .1, 0, 1.15, .05, M('black'), verts=24, axis='z'); kb.cyl(D, .33, .015, 0, 1.15, .11, M('padred'), verts=24, axis='z'); kb.cyl(D, .05, .03, 0, 1.15, .125, M('steel'), verts=12, axis='z')
with on(120, .16): turned(D, ((.08, .35), (.085, .37), (.085, .82), (.05, .9), (.02, .95)), 0, 0, 'padred', 16); slab(D, -.03, .03, .95, 1.0, -.03, .08, 'black'); slab(D, -.1, .1, .5, .56, -.13, -.05, 'steel')
with on(262, .3): slab(D, -.6, .6, .74, .78, -.28, .28, 'tread'); slab(D, -.56, .56, .1, .14, -.24, .24, 'steel'); [slab(D, a * .56 - .02, a * .56 + .02, 0, .74, b * .24 - .02, b * .24 + .02, 'steel') for a in (-1, 1) for b in (-1, 1)]; slab(D, -.4, -.05, .78, 1.02, -.2, .05, 'padyellow'); slab(D, .1, .45, .78, .83, -.15, .1, 'booktan'); slab(D, -.45, .45, 1.35, 1.95, -.29, -.27, 'ivory')   # a table with the pad's log, chocks in their box, the plan of the pad over it
for a in (45, 135, 225, 315):                                    # lamps under the pad
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); cyl(D, .16, 10.79, 10.85, MX + c * 2.9, MZ + s * 2.9, 'black', 20); cyl(D, .135, 10.775, 10.79, MX + c * 2.9, MZ + s * 2.9, 'opal', 20); glow(MX + c * 2.9, 10.68, MZ + s * 2.9, 34, .12)
# its own skin on the round wall and under the pad, lit with it (shell.py's ring is the outside's), and a floating ring of light over the middle
_A = math.degrees(.55 / 4.75); furn.S = D
for a0, a1, y0 in ((90 + _A, 270, F3), (270, 450 - _A, F3), (90 - _A, 90 + _A, F3 + 2.15)):   # (sheets: a ring made as a body has two faces for every direction, and they shared one place in the light picture)
    n = 40; P_ = [[(MX + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * 4.597, y, MZ + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * 4.597) for y in (y0, (y0 + 11.1) / 2, 11.1)] for i in range(n + 1)]; o = real.grid(P_, 'plaster'); f = o.data.polygons[0]; o.data.flip_normals() if f.normal.dot(f.center - real.Vector(kb._g2b(MX, f.center.z, MZ))) > 0 else None
cyl(D, 4.59, 10.849, 10.86, MX, MZ, 'concrete', 60)
furn.S = D; real.ringlight(MX, 10.38, MZ - 1.6, 1.25, .10, .4, 10.849, 110); real.ringlight(MX, 10.22, MZ - 1.6, .80, -.12, 1.7, 10.849, 70)
# a line of light under the two inner rails of the stair
for x, z0, z1, y0, y1 in ((HX - .06, FZ, FZ - GO * N, F2 + RISE, HY2), (X0 + 1.16, FZ - GO * N, FZ, HY2 + RISE, F3 + .02)):
    bar(C, (x, y0 + .872, z0), (x, y1 + .872, z1), .010, 'striplight'); [glow(x, y0 + .80 + (y1 - y0) * (i + .5) / 9, z0 + (z1 - z0) * (i + .5) / 9, 2.2, .05) for i in range(9)]
out('way', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; z = (900, 640)
    look(d + '/way-a.png', (30, 14, 19), (21.5, 7, 11), 34, size=z); look(d + '/way-b.png', (22.6, 5.5, 13.3), (22.0, 6.2, 9), 18, size=z); look(d + '/way-c.png', (21.3, 9.6, 13.6), (21.0, 8.8, 8), 16, size=z)
