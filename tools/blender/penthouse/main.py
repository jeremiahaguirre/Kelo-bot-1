# The rest of the penthouse's main floor after sheet A-401 (level 1's plan): lift lobby, second bar, family lounge, spa room, scullery, the
# wine room's hall in fluted walnut, a guest's washroom, his study; shades and a sculpture in the great room.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/main.py   (LOOK=<dir>: a picture)
# Original work, CC0. Metres in the P-frame. Node: rooms. The lift's shaft (x 18.4 to 20.6, z 11.3 to 13.4) and the fire stair (x 20.6 to 23.4, z 8.4 to 13.4) are the game's own.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from furn import *
import furn
R = math.radians; N_ = 'rooms'
floor(N_, 0)
def box(x0, x1, y0, y1, z0, z1, k): slab(N_, x0, x1, y0, y1, z0, z1, k)
def drape(ax, at, a, b, k='curtain', top=3.34): curtain(N_, ax, at, a, b, .03, top, k)
def shade(ax, at, a, b, y, top=3.3): furn.side(ax, at, a, b, y, top, -.004, .004, 'sheer'); furn.side(ax, at, a, b, top - .02, top + .08, -.05, .05, 'white'); furn.side(ax, at, a, b, y - .02, y, -.012, .012, 'bronze')
def runner(x0, x1, z0, z1, k='rug'): box(x0, x1, .001, .01, z0, z1, k); [box(a, b, .0105, .012, c, d, 'tan') for a, b, c, d in ((x0 + .07, x1 - .07, z0 + .07, z0 + .1), (x0 + .07, x1 - .07, z1 - .1, z1 - .07), (x0 + .07, x0 + .1, z0 + .07, z1 - .07), (x1 - .1, x1 - .07, z0 + .07, z1 - .07))]
def pendant(x, z, y=1.9): cyl(N_, .005, y + .2, 3.4, x, z, 'bronze', 6); turned(N_, ((.02, y + .22), (.13, y + .12), (.16, y), (.15, y), (.12, y + .1), (.001, y + .19)), x, z, 'bronze', 20); cyl(N_, .045, y + .02, y + .09, x, z, 'bulb', 10)
def flutes(ax, at, a, b, s, h=3.38, k='walnut'):
    """Fluted walnut: half-round staves of 5 cm on a back board, standing out to the side s."""
    furn.side(ax, at, a, b, 0, h, *sorted((0, s * .02)), k); n = round((b - a) / .08); q = (b - a) / n
    for i in range(n): u = a + (i + .5) * q; furn.side(ax, at, u - q * .36, u + q * .36, .02, h - .02, *sorted((s * .02, s * .034)), k); furn.side(ax, at, u - q * .2, u + q * .2, .02, h - .02, *sorted((s * .034, s * .042)), k)
def stool(x, z, yaw, k='cognac'):
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            for b in (-1, 1): bar(N_, (a * .19, 0, b * .19), (a * .14, .64, b * .14), .022, 'black')
        for a in (-1, 1): slab(N_, -.17, .17, .22, .24, a * .17 - .01, a * .17 + .01, 'black')
        turned(N_, ((.16, .63), (.19, .65), (.195, .69), (.17, .71), (.001, .705)), 0, 0, k, 20)
def bottles(x0, x1, y, z, n):
    for i in range(n): x = x0 + (i + .5) * (x1 - x0) / n; h = .2 + .03 * (i % 3); cyl(N_, .034, y, y + h, x, z, ('bottle', 'greyglass', 'cognac', 'leafglass')[i % 4], 10); cyl(N_, .013, y + h, y + h + .09, x, z, 'black', 6)
LAND = (   # the continents, 15 degrees north-south (from +75), 10 east-west (from -180)
    '..#########..#######....#######..#..', '.###########..####..#################', '....########..#......################', '.....#######.......################.', '......#####........###.###########..', '.......####........#############....',
    '........###.......########.##.##....', '.........##.......########..#..##...', '..........####......#####......####.', '..........#####.....#####.......###.', '...........####.....####.......####.', '...........###.......##........#####', '...........##..................#..#.', '...........##.......................')
def globe(x, y, z, r=.24, n=48, m=24):
    """A globe with its lands in another colour, 7.5 degrees a field."""
    P_ = lambda i, j: (x + r * math.sin(math.pi * j / m) * math.cos(math.tau * i / n), y + r * math.cos(math.pi * j / m), z - r * math.sin(math.pi * j / m) * math.sin(math.tau * i / n)); F_ = {'globe': [], 'moss': []}
    for j in range(m):
        for i in range(n):
            row = int(((j + .5) * 180 / m - 15) / (150 / len(LAND))) if (j + .5) * 180 / m > 15 else -1; land = (j + .5) * 180 / m > 163 or 0 <= row < len(LAND) and LAND[row].ljust(36, '.')[int((i + .5) * 36 / n)] == '#'
            q = [P_(i, j), P_(i + 1, j), P_(i + 1, j + 1), P_(i, j + 1)]; F_['moss' if land else 'globe'].append(q[:1] + q[2:] if j == 0 else q[:3] if j == m - 1 else q)
    for k, fs in F_.items():
        V, I = {}, []
        for f in fs: I.append(tuple(V.setdefault(tuple(round(c, 5) for c in p), len(V)) for p in f))
        mesh(N_, list(V), I, k)
# --- walls ---
wall('z', 14.99, .3, 6.5); box(14.93, 15.05, 0, 3.4, 6.5, 8.55, 'plaster')
wall('x', 6.5, 14.93, 20.4, [(16.6, 18.6, 'open')]); wall('z', 20.46, .3, 7.06); wall('x', 7.0, 20.52, 29.7, [(21.2, 22.2)])
wall('x', 8.42, 23.4, 29.7, [(24.0, 25.0)]); wall('z', 23.48, 13.4, 18.34, [(14.2, 15.2), (15.52, 16.42)]); wall('x', 15.45, 23.54, 29.7)
wall('x', 16.46, 15.8, 17.46, [(16.2, 17.1)]); wall('z', 17.46, 16.52, 21.6, skirt=False); wall('x', 16.46, 18.6, 23.42, [(20.6, 21.5)]); wall('z', 20.26, 16.52, 18.34)
box(23.3, 23.54, 0, 3.4, 18.34, 21.7, 'plaster')
# --- the lift lobby: a stone field in the oak, a console, a long bench, pictures, light from slots by the lift ---
box(17.7, 21.3, .001, .008, 13.75, 16.2, 'arabescato'); [box(a, b, .008, .0095, c, d, 'viola') for a, b, c, d in ((17.8, 21.2, 13.85, 13.93), (17.8, 21.2, 16.02, 16.1), (17.8, 17.88, 13.93, 16.02), (21.12, 21.2, 13.93, 16.02))]
import real, linen, halls
from real import carpet, ringlamp, ringlight as ringlight_, rose, lightline, tree, glow, rbox
halls.console(19.6, 16.398, math.pi, 1.5, seed=2); tree(15.4, 16.0, 1.7, .9, .22, 2400, 'c'); tree(23.1, 13.72, 1.6, 2.1, .2, 1900, 'c')   # (the door to the fire stair, x 21.5 to 22.5, stays clear)
for a in ((21.54, 21.58, 0, 2.14), (22.47, 22.51, 0, 2.14), (21.58, 22.47, 2.10, 2.14)): rbox(a[0], a[1], a[2], a[3], 13.36, 13.42, 'walnut', .002)   # (a frame round the fire stair's door, which is the game's own)
for a, b in ((17.46, 17.50), (18.6, 18.64)): rbox(a, b, 0, 3.4, 16.385, 16.535, 'walnut', .003)   # (the mouth of the wine room's hall, open to the ceiling between two walnut jambs)
halls.firedoor()
with Put(0, 0, 13.406, 0): linen.picture(20.78, 1.7, .8, 1.1, 'art4')
with Put(0, 0, 16.399, math.pi): linen.picture(-22.5, 1.7, 1.2, 1.0, 'art6'); linen.picture(-19.6, 1.85, 1.5, 1.05, 'art3')
rose(19.9, 14.95, 3.4, .12); ringlight_(19.9, 2.72, 14.95, .62, .12, .5, 3.4, 40); ringlight_(19.9, 2.58, 14.95, .38, -.15, 1.8, 3.4, 24); lightline(N_, 18.0, 22.9, 13.95, 15.95, 3.4, .4, .04, 110)
# the hall west of the core, and the corridor north of it
solid(N_, [(18.325, 18.42, 0, 3.4, 8.36, 11.32), (18.325, 20.62, 0, 3.4, 8.36, 8.44), (18.325, 18.345, 0, 3.4, 11.32, 13.405), (18.325, 23.42, 0, 3.4, 13.385, 13.405)], 'plaster', [(19.031, 19.931, -1, 2.2, 13, 14), (21.54, 22.51, -1, 2.14, 13, 14)]);   # (one skin over the core's walls, which the game sets box by box)
halls.console(18.324, 9.9, R(-90), 1.6, seed=3)
with Put(18.324, 0, 9.9, R(-90)): linen.picture(0, 1.75, 1.6, 1.1, 'art4')
with Put(15.051, 0, 7.5, R(90)): linen.picture(0, 1.65, 1.1, 1.3, 'art5')
carpet(16.0, 17.4, 8.8, 13.3, 'rug', 'rugline', 4); carpet(19.2, 28.6, 7.24, 8.18, 'rug', 'rugline', 5); real.club(15.55, 9.85, R(82), seed=3); real.club(15.55, 11.3, R(98), seed=2); linen.sidetable(15.45, 10.57); real.pile(15.4, .5, 10.55, .3, (19, 41), .15, .21)
linen.bench(29.4, 7.7, R(-90), .9, 'linen', 6)
with Put(0, 0, 7.061, 0): linen.picture(27.0, 1.65, 1.2, .9, 'art2'); linen.picture(24.0, 1.65, 1.2, .9, 'art1')
with Put(0, 0, 8.359, math.pi): linen.picture(-21.7, 1.65, 1.6, .9, 'art6')
lightline(N_, 15.9, 17.9, 6.95, 13.0, 3.4, .5, .04, 200); lightline(N_, 19.0, 29.2, 7.4, 8.0, 3.4, .28, .04, 200)
# --- the second bar: its counter with four stools, the run at the window, a lit wall of bottles, a corner to sit ---
import suites as su
from real import pile, prop, turnedr, padded, rail_curtain
from linen import real_tube
furn.S = N_
def barroom():
    # the counter: a slab of Calacatta that falls to the floor at both ends, fluted walnut between, a line of light under its edge, a bronze rail for the feet
    for a, b in ((16.20, 16.26), (19.44, 19.50)): rbox(a, b, 0, 1.03, 2.90, 3.84, 'viola', .005, 2)
    rbox(16.20, 19.50, 1.03, 1.07, 2.90, 3.84, 'viola', .006, 2); rbox(16.262, 19.438, .10, 1.028, 3.02, 3.50, 'walnut', .003); rbox(16.27, 19.43, 0, .10, 3.08, 3.44, 'black', .002)
    with Put(17.85, 0, 3.50, 0): su.flutes(-1.585, 1.585, .11, 1.02, .014)
    slab(N_, 16.3, 19.4, 1.0245, 1.0285, 3.525, 3.535, 'striplight'); [glow(16.38 + i * .147, .98, 3.60, .55, .05) for i in range(21)]
    real_tube([(16.262, .20, 3.70), (19.438, .20, 3.70)], .016); [real_tube([(x, .20, 3.70), (x, .20, 3.515)], .009) for x in (16.9, 17.85, 18.8)]
    for i in range(4): barstool(16.72 + i * .753, 4.12, math.pi + (.12, -.08, .05, -.15)[i], seed=i)
    for x in (16.95, 17.85, 18.75): real.halo(x, 3.38, 2.0, 3.4, .22, 60)
    su.tumbler(16.55, 1.07, 3.35); su.tumbler(16.66, 1.07, 3.42); su.stem(19.1, 1.07, 3.4); su.stem(19.2, 1.07, 3.3); su.decanter(18.9, 1.07, 3.2); prop('wooden_bowl_01', 16.75, 1.07, 3.1, .3, 1.0, 420); [ball(16.75 + a, 1.105 + b, 3.1 + c, .034, k, 14) for a, b, c, k in ((-.04, 0, .03, 'lime'), (.04, .002, .02, 'lemon'), (0, .004, -.045, 'lemon'))]
    # the run at the window: walnut fronts, two cooled drawers of glass, a sink, the coffee machine
    rbox(15.08, 20.30, .10, .88, .34, .90, 'walnut', .003); rbox(15.10, 20.28, 0, .10, .36, .84, 'black', .002); rbox(15.06, 20.32, .88, .92, .32, .945, 'viola', .005, 2)
    for i in range(8):
        a = 15.085 + i * .652
        if i in (2, 5): rbox(a, a + .646, .112, .868, .90, .922, 'black', .003); slab(N_, a + .05, a + .596, .16, .80, .922, .9235, 'greyglass'); [rbox(a + .05, a + .596, y, y + .012, .9236, .926, 'walnut', .001) for y in (.30, .46, .62)]; real_tube([(a + .1, .835, .948), (a + .546, .835, .948)], .007)
        else: rbox(a, a + .646, .112, .868, .90, .918, 'walnut', .003); rbox(a + .2, a + .446, .845, .855, .918, .93, 'bronze', .002)
    rbox(17.30, 17.80, .915, .9214, .44, .80, 'black', .001); su.tap(17.55, .92, .40, .17, .34); espresso(18.9, .92, .60); su.pump(17.90, .92, .42)
    for i in range(3): cups(19.45 + i * .19, .92, .55)
    turnedr(((.001, .92), (.085, .92), (.10, .93), (.108, 1.10), (.112, 1.105), (.104, 1.105), (.095, .94), (.001, .935)), 16.05, .58, 'steel', 40); prop('ceramic_vase_03', 15.45, .92, .6, 1, .9, 520)
    # the wall of bottles on the east side
    su.sideboardbar(20.398, 3.55, R(-90), 4.3, 3, False, 9)
    # the corner
    real.club(15.68, 5.55, R(62), seed=11); linen.sidetable(16.33, 6.1); pile(16.3, .5, 6.08, .5, (5, 28), .15, .21); tree(19.95, 6.08, 1.7, .4, .2, 2400, 'c'); ringlamp(15.4, 0, 6.18, 1.6, .22, .9)
    with Put(15.051, 0, 0, R(90)): linen.picture(-3.15, 1.75, 1.6, 1.15, 'art4')
    furn.side('x', .30, 15.1, 20.3, 1.9, 3.30, -.003, .003, 'sheer'); rbox(15.06, 20.34, 3.29, 3.385, .26, .34, 'plaster', .006); rbox(15.1, 20.3, 1.882, 1.9, .292, .308, 'bronze', .004)
    lightline(N_, 15.7, 19.75, 1.2, 5.8, 3.4, .5, .04, 90)
def barstool(x, z, yaw, k='cognac', seed=0):
    """A stool to turn on: a bronze foot and stem, a leather seat 0.72 over the floor with a low back, a ring for the feet."""
    with Put(x, 0, z, yaw):
        turnedr(((.001, 0), (.205, 0), (.21, .006), (.205, .014), (.05, .024), (.024, .04), (.021, .10), (.021, .60), (.05, .625), (.05, .64), (.001, .64)), 0, 0, 'bronze', 40); P = [(math.cos(a) * .17, .25, math.sin(a) * .17) for a in [math.tau * i / 36 for i in range(37)]]; real_tube(P, .009); [real_tube([(math.cos(a) * .02, .25, math.sin(a) * .02), (math.cos(a) * .17, .25, math.sin(a) * .17)], .006, 'bronze', 7) for a in (.5, 2.6, 4.7)]
        real.cushion((0, .685, .0), .42, .40, .085, k, 90, seed=seed, side=.05, fill=4, piping=k, res=.045, dent=(0, 0, .14, .01), soft=1.8); G = []
        for i in range(15):
            a = math.pi * (1.06 + .88 * i / 14); G.append([(math.cos(a) * (.205 + .02 * j / 4), .69 + (.20 * j / 4) * (.55 + .45 * math.sin(math.pi * i / 14)), math.sin(a) * (.20 + .05 * j / 4)) for j in range(5)])
        o = real.grid(G, k, thick=.026)
def espresso(x, y, z):
    """A coffee machine of brushed steel with walnut handles, 0.42 wide."""
    rbox(x - .21, x + .21, y + .02, y + .10, z - .19, z + .19, 'steel', .012, 2); rbox(x - .21, x + .21, y + .28, y + .42, z - .19, z + .16, 'steel', .02, 3); rbox(x - .20, x + .20, y + .10, y + .28, z - .19, z - .05, 'steel', .006); rbox(x - .18, x + .18, y + .099, y + .104, z - .03, z + .17, 'black', .001); [rbox(x + a - .015, x + a + .015, y, y + .02, z + b - .015, z + b + .015, 'black', .003) for a in (-.17, .17) for b in (-.15, .15)]
    turnedr(((.001, y + .22), (.032, y + .22), (.034, y + .225), (.034, y + .28), (.001, y + .28)), x - .07, z + .07, 'steel', 28); real_tube([(x - .07, y + .235, z + .10), (x - .07, y + .228, z + .24)], .013, 'walnut', 12); real_tube([(x + .13, y + .28, z + .12), (x + .135, y + .20, z + .15), (x + .14, y + .13, z + .16)], .005, 'steel', 8); su.turnedax(((.001, .16), (.028, .16), (.028, .172), (.001, .174)), x + .02, y + .35, z, 'bedlinen', 'z', 24); su.turnedax(((.028, .16), (.032, .16), (.032, .176), (.028, .176)), x + .02, y + .35, z, 'brass', 'z', 24); [su.turnedax(((.001, .16), (.012, .16), (.012, .18), (.001, .182)), x + a, y + .35, z, 'walnut', 'z', 14) for a in (.09, .15)]
    [turnedr(((.001, y + .42), (.022, y + .42), (.036, y + .485), (.033, y + .485), (.020, y + .426), (.001, y + .425)), x + a, z + b, 'porcelain', 18) for a in (-.14, -.05, .04, .13) for b in (-.10, .0)]
from halls import cups
from real import ball
barroom()
# --- the family lounge: two sofas round low tables before the screen, a round table for cards, books under the long picture ---
def card(P, V, F, k):
    o = mesh(P, V, F, k); o.data.flip_normals() if o.data.polygons[0].normal.z < 0 else None
def family():
    with Put(20.523, 0, 3.4, R(90)): [rbox(-2.55 + i * .51 + .002, -2.55 + (i + 1) * .51 - .002, 0, 3.4, .0, .04, 'walnut', .003) for i in range(10)]
    rbox(20.60, 20.635, .98, 2.36, 2.16, 4.64, 'black', .004, 2); slab(N_, 20.6352, 20.637, .988, 2.352, 2.168, 4.632, 'screentwo'); [slab(N_, 20.566, 20.574, 1.02, 2.32, z - .01, z + .01, 'striplight') for z in (2.20, 4.60)]; [glow(20.63, 1.08 + i * .15, z, .8, .06) for i in range(9) for z in (2.10, 4.70)]
    rbox(20.565, 21.02, .16, .50, 1.55, 5.25, 'walnut', .004); rbox(20.55, 21.045, .50, .53, 1.53, 5.27, 'viola', .005, 2); [rbox(21.02, 21.036, .17, .49, 1.553 + i * .925, 1.547 + (i + 1) * .925, 'walnut', .003) for i in range(4)]; slab(N_, 20.98, 20.99, .1545, .1595, 1.6, 5.2, 'striplight'); [glow(20.95, .10, 1.65 + i * .152, .45, .05) for i in range(24)]
    pile(20.8, .53, 4.75, .1, (3, 38, 60), .22, .3); prop('ceramic_vase_03', 20.8, .53, 1.95, 1, 1.0, 520)
    carpet(21.55, 25.3, 1.35, 5.35, 'rugleaf', 'rugline', 61); real.sofa(24.75, 3.4, R(-90), 3.0, ((-1.0, 'sagepillow'), (.98, 'rustpillow'), (.62, 'linenpillow')), 'sagewool', seed=71); real.sofa(23.3, 5.85, math.pi, 2.4, ((.75, 'linenpillow'), (-.75, 'rustpillow')), None, 'linen', 77)
    su.nested(22.75, 3.25); pile(22.68, .42, 3.32, .4, (11, 54, 20), .22, .3); prop('wooden_bowl_01', 22.95, .42, 3.05, .4, 1.0, 420); su.candles(23.12, .33, 3.48)
    # the card table: walnut on a turned foot, four chairs, a game laid out
    x, z = 27.7, 2.45; turnedr(((.001, 0), (.30, 0), (.31, .008), (.30, .022), (.08, .04), (.045, .09), (.04, .40), (.05, .66), (.16, .706), (.001, .708)), x, z, 'bronze', 44); turnedr(((.001, .706), (.545, .706), (.575, .722), (.58, .738), (.572, .748), (.44, .75), (.001, .75)), x, z, 'walnut', 64); turnedr(((.001, .7505), (.43, .7505), (.43, .7518), (.001, .7518)), x, z, 'sage', 56)
    for i in range(4): a = i * math.tau / 4 + .5; real.diner(x + math.sin(a) * .80, z + math.cos(a) * .80, a + math.pi, 'cognac', i)
    rn = __import__('random').Random(5)
    for i in range(4):
        a = i * math.tau / 4 + .5
        for j in range(5): b = a + (j - 2) * .07; cx, cz = x + math.sin(b) * .33, z + math.cos(b) * .33; card(N_, [(cx + u * math.cos(b) * .031 + v * math.sin(b) * .044, .7522 + j * .0004, cz - u * math.sin(b) * .031 + v * math.cos(b) * .044) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], 'bedlinen')
    for j in range(6): rbox(x - .032, x + .032, .752 + j * .002, .7538 + j * .002, z - .045, z + .045, 'bookred', .0004)
    [turnedr(((.001, .752), (.019, .752), (.019, .752 + .004 * n), (.001, .752 + .004 * n)), x + a, z + b, k, 18) for a, b, n, k in ((.12, .05, 6, 'bookred'), (.16, .02, 4, 'bookblue'), (.13, -.03, 7, 'bedlinen'), (-.12, -.06, 5, 'black'))]; su.tumbler(x + .36, .75, z + .05); su.tumbler(x - .30, .75, z - .24)
    rose(x, z, 3.4, .11); ringlight_(x, 2.15, z, .42, .08, .3, 3.4, 60); ringlight_(x, 2.28, z, .26, -.14, 1.6, 3.4, 36)
    # the reading corner and the books under the picture
    real.club(28.9, 5.5, R(-125), seed=12); ringlamp(29.35, 0, 4.75, 1.6, .22, .3); linen.sidetable(28.35, 6.2); pile(28.32, .5, 6.18, .9, (44, 2), .15, .21)
    with Put(0, 0, 6.94, 0): lowbooks(24.85, 27.35)
    with Put(0, 0, 6.939, math.pi): linen.picture(-26.1, 1.85, 1.7, 1.05, 'art3')
    prop('ceramic_vase_01', 25.2, .92, 6.75, 0, .9, 420); prop('brass_vase_02', 27.0, .92, 6.75, 0, .75, 420, k='brass')
    tree(29.2, .95, 1.9, .3, .24, 2800, 'c'); tree(21.0, .85, 1.6, 1.3, .22, 2200, 'c')
    for a, b, q in ((21.5, 22.1, 41), (24.4, 25.0, 42), (28.3, 28.85, 43)): linen.drapes_in('x', .43, a, b, .015, 3.34, 1, seed=q)
    rail_curtain('x', .43, 20.6, 29.6, 3.355); linen.drapes_in('z', 29.52, 6.2, 6.85, .015, 3.34, -1, seed=44); rail_curtain('z', 29.52, .5, 6.9, 3.355); real.orbit(23.2, 3.4, 2.62, 3.4, .5, .9); lightline(N_, 21.1, 29.2, .95, 6.3, 3.4, .6, .04, 80)
def lowbooks(x0, x1, h=.92, deep=.36):
    """A long low case of walnut, its back to z 0, open to -z: two rows of books under a marble top."""
    import random as rr; rn = rr.Random(8); n = 3; q = (x1 - x0) / n; rbox(x0 - .01, x1 + .01, h - .035, h, -deep - .01, -.002, 'viola', .005, 2); rbox(x0, x1, .06, h - .035, -.02, -.002, 'walnut', .001); rbox(x0, x1, .06, .09, -deep, -.02, 'walnut', .003); rbox(x0 + .02, x1 - .02, 0, .06, -deep + .04, -.02, 'black', .002)
    [rbox(max(x0, x0 + i * q - .012), min(x1, x0 + i * q + .012), .09, h - .035, -deep, -.02, 'walnut', .003) for i in range(n + 1)]; rbox(x0 + .012, x1 - .012, .47, .492, -deep + .006, -.02, 'walnut', .002)
    for i in range(n):
        for y, g in ((.09, .38), (.492, .385)):
            B = ([], [], []); real.THINGS.clear(); real.shelf_of_books(B, 0, y, -(x0 + (i + 1) * q - .016), -(x0 + i * q + .016), g - .03, rn, .9)
            with Put(0, 0, -deep + .03, R(-90)): real.bookmesh(*B)['turned'] = 1
family()
# --- the spa room: a sauna of cedar behind glass, a shower, two warm couches at the east glass, a barrel of cold water ---
su.tiles(23.54, 29.72, 8.48, 15.39); box(23.42, 23.54, 0, 3.4, 8.42, 13.4, 'plaster')
def spa():
    X0, X1, Z0, Z1, T = 23.56, 26.0, 10.3, 12.9, 2.36; w = N_
    for x0, x1, z0, z1 in ((X0, X0 + .05, Z0, Z1), (X0 + .05, X1, Z0, Z0 + .05), (X0 + .05, X1, Z1 - .05, Z1)):   # (boards of cedar, upright: one body with its joints drawn as grooves, or each narrow board takes its light alone and is blotched)
        along = x1 - x0 > z1 - z0; a, b = (x0, x1) if along else (z0, z1); n = round((b - a) / .11); q = (b - a) / n; rbox(x0, x1, .0095, T, z0, z1, 'cedar', .003)
        for i in range(1, n):
            u = a + i * q
            for e in ((z0 - .0006, z0), (z1, z1 + .0006)) if along else ((x0 - .0006, x0), (x1, x1 + .0006)): slab(w, *((u - .0015, u + .0015, .03, T - .003, *e) if along else (*e, .03, T - .003, u - .0015, u + .0015)), 'bookred')
    rbox(X0, X1 + .03, T, T + .07, Z0 - .01, Z1 + .01, 'cedar', .004); n = 22; q = (Z1 - Z0) / n; [slab(w, X0 + .055, X1 - .03, T - .0006, T, Z0 + i * q - .0015, Z0 + i * q + .0015, 'bookred') for i in range(1, n)]
    rbox(X0 + .05, X1 - .04, .0095, .03, Z0 + .05, Z1 - .05, 'cedar', .003); n = 22; q = (X1 - X0 - .1) / n; [slab(w, X0 + .05 + i * q - .003, X0 + .05 + i * q + .003, .03, .0306, Z0 + .055, Z1 - .055, 'black') for i in range(1, n)]
    for z0, z1 in ((Z0 + .055, 11.12), (12.02, Z1 - .055)): slab(w, X1 - .02, X1 - .01, .03, T - .005, z0, z1, 'glass')
    slab(w, X1 - .02, X1 - .01, 2.1, T - .005, 11.12, 12.02, 'glass'); [rbox(X1 - .035, X1 + .005, .0095, T, z - .018, z + .018, 'cedar', .003) for z in (11.12, 12.02)]; rbox(X1 - .035, X1 + .005, 2.085, 2.115, 11.138, 12.002, 'cedar', .003)
    for y, d in ((.46, 1.28), (.92, .66)):
        m = int((d - .05) / .10); [rbox(X0 + .055 + i * .10, X0 + .055 + i * .10 + .088, y - .028, y, Z0 + .06, 12.02, 'cedar', .006, 2) for i in range(m)]; rbox(X0 + d - .06, X0 + d - .03, y - .10, y - .03, Z0 + .06, 12.02, 'cedar', .003); slab(w, X0 + d - .075, X0 + d - .065, y - .06, y - .05, Z0 + .1, 11.98, 'striplight'); [glow(X0 + d - .10, y - .12, Z0 + .15 + i * .16, .65, .06) for i in range(11)]
    [rbox(X0 + .052, X0 + .075, 1.12 + i * .12, 1.20 + i * .12, Z0 + .12, 11.96, 'cedar', .004) for i in range(4)]; slab(w, X0 + .052, X0 + .058, 1.62, 1.63, Z0 + .15, 11.93, 'striplight'); [glow(X0 + .10, 1.68, Z0 + .2 + i * .18, .5, .06) for i in range(10)]; slab(w, X0 + .3, X1 - .3, T - .007, T - .002, 11.55, 11.57, 'striplight'); [glow(X0 + .4 + i * .3, T - .10, 11.56, 9, .10) for i in range(6)]
    rbox(23.76, 24.34, .10, .70, 12.22, 12.78, 'black', .012, 2); [rbox(23.77, 24.33, .14 + i * .055, .16 + i * .055, 12.212, 12.224, 'steel', .003) for i in range(9)]; lava(w, 23.80, 24.30, 12.26, 12.74, .69, 150); [rbox(23.70, 24.40, y, y + .045, 12.08, 12.105, 'cedar', .005) for y in (.28, .54, .80)]; [rbox(x, x + .04, .03, .84, 12.105, 12.13, 'cedar', .004) for x in (23.72, 24.34)]
    turnedr(((.001, .46), (.115, .46), (.135, .66), (.123, .66), (.105, .48), (.001, .48)), 24.62, 10.66, 'cedar', 32); [turnedr(((r, y), (r + .003, y), (r + .003, y + .018), (r, y + .018)), 24.62, 10.66, 'brass', 32) for r, y in ((.1195, .49), (.1335, .62))];  real.taper((24.66, .50, 10.68), (24.86, .80, 10.74), .018, .022, 'cedar', .004); su.folded(24.2, .92, 11.0, 'towel', .30, .42, .05, 3); su.rolls(23.92, .92, 11.7, n=3)
    # the shower beside it, a pane before it
    su.wallslabs('z', 23.54, 12.92, 14.12, .0095, 3.39, 1, 1.2); su.showerwall(23.555, 13.5, R(90)); su.glasswall('x', 14.12, 23.56, 24.75); rbox(23.95, 24.0, .0095, .0115, 13.25, 13.75, 'bronze', .0005)
    su.vanity(27.0, 15.388, math.pi, 1.35, 1); su.towelrail(25.45, 15.388, math.pi, .6); su.niche(28.65, 15.388, math.pi, .8, 1.35)
    for j, z in enumerate((9.7, 11.7)): couch(z, j)
    # the cold plunge: a barrel of cedar staves with bronze hoops, a step
    x, z = 28.85, 14.25; n = 30
    for i in range(n):
        a, b = math.tau * i / n + .006, math.tau * (i + 1) / n - .006; P = [(r, y) for r, y in ((.52, .0095), (.555, .40), (.54, .84), (.495, .84), (.505, .40), (.48, .0095))]; V = [(x + math.cos(t) * r, y, z + math.sin(t) * r) for t in (a, b) for r, y in P]; mesh(w, V, [(q, (q + 1) % 6, (q + 1) % 6 + 6, q + 6) for q in range(6)] + [tuple(range(6)), tuple(range(6, 12))], 'cedar')
    for y, r in ((.14, .5345), (.44, .5565), (.72, .5475)): turnedr(((r, y), (r + .004, y), (r + .004, y + .03), (r, y + .03)), x, z, 'bronze', 60)
    turnedr(((.001, .10), (.49, .10)), x, z, 'cedar', 40); cyl(w, .497, .73, .74, x, z, 'water', 48); [rbox(28.05 + i * .16, 28.29, .0095 if i == 0 else .22, .20 + i * .20, 14.0, 14.5, 'cedar', .006) for i in range(2)]
    furn.stoolround(27.35, 12.7, .2, .45, 'tread'); su.pump(27.32, .45, 12.72); [su.tumbler(27.4 + a * .05, .45, 12.62 + a * .05) for a in (-1, 1)]; tree(29.2, 8.95, 1.9, .9, .24, 2800, 'c'); tree(26.4, 9.0, 1.5, 2.2, .2, 2000, 'c'); su.candles(29.35, .0095, 12.75)
    furn.side('z', 29.6, 8.6, 15.25, 2.0, 3.30, -.003, .003, 'sheer'); rbox(29.56, 29.64, 3.29, 3.385, 8.55, 15.3, 'plaster', .006); rbox(29.592, 29.608, 1.982, 2.0, 8.6, 15.25, 'bronze', .004); real.orbit(27.6, 13.4, 2.65, 3.4, .42, 2.0); lightline(N_, 26.35, 29.2, 9.0, 14.9, 3.4, .5, .04, 90)
def couch(z, j):
    """A warm couch of stone, bent to lie on, its foot at the glass: 1.9 long, a towel and a rolled one for the neck. The seat 0.385."""
    prof = real.smoothpts([(29.22, .355, 0), (29.0, .372, 0), (28.7, .384, 0), (28.3, .385, 0), (28.02, .385, 0), (27.86, .405, 0), (27.72, .50, 0), (27.55, .71, 0), (27.42, .86, 0), (27.36, .905, 0)], 26); n = len(prof); R_ = []
    for i, (x, y, _) in enumerate(prof):
        a, b = prof[max(0, i - 1)], prof[min(n - 1, i + 1)]; d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); nx, ny = (d.y, -d.x) if d.x < 0 else (-d.y, d.x); nx, ny = (nx, ny) if ny > 0 else (-nx, -ny); t = .085; e = min(1, .55 + .45 * min(i, n - 1 - i) / 2); row = []
        for u, v in ((-.36, -.5), (-.375, -.15), (-.372, .28), (-.34, .5), (0, .5), (.34, .5), (.372, .28), (.375, -.15), (.36, -.5), (0, -.5)): row.append((x + nx * (v - .5) * t * e, y + ny * (v - .5) * t * e, z + u))
        R_.append(row + [row[0]])
    c0 = [tuple(sum(p[k] for p in R_[0][:-1]) / 10 for k in range(3))] * 11; c1 = [tuple(sum(p[k] for p in R_[-1][:-1]) / 10 for k in range(3))] * 11; o = real.grid([c0] + R_ + [c1], 'arabescato'); s = o.data.polygons[(n // 2) * 10 + 4].normal.z
    if s < 0: o.data.flip_normals()
    rbox(28.0, 28.75, .0095, .30, z - .22, z + .22, 'arabescato', .02, 3); slab(N_, 27.96, 28.79, .012, .02, z - .235, z + .235, 'striplight'); [glow(x, .05, z + q * .30, .6, .06) for x in (28.0, 28.2, 28.4, 28.6, 28.75) for q in (-1, 1)]
    if j: su.folded(28.45, .3855, z, 'towel', .50, .42, .04, 5)
spa()
# --- the scullery behind the kitchen, and the wine room's hall ---
furn.S = N_; halls.scullery(); lightline(N_, 16.25, 16.75, 16.9, 21.3, 3.4, .22, .04, 260)
def winehall():
    with Put(17.52, 0, 19.06, R(90)): su.flutes(-2.54, 2.54, .0, 3.4, .034, q=.05, r=.016)
    carpet(17.95, 19.05, 16.95, 21.2, 'rug', 'rugline', 81)
    with Put(17.556, 0, 0, R(90)): linen.picture(-18.0, 1.7, .9, 1.2, 'art5'); linen.picture(-20.3, 1.7, .9, 1.2, 'art2')
    halls.console(20.058, 17.42, R(-90), 1.2, seed=5); tree(18.05, 21.25, 1.6, .2, .2, 2000, 'c'); lightline(N_, 17.95, 19.15, 16.95, 21.2, 3.4, .35, .04, 130)
    # a second rack, along the wall to the washroom, and a table to taste at
    winerack(20.28, 22.72, 18.42)
    with Put(23.198, 0, 20.02, R(-90)): winerack(-1.55, 1.55, 0)
    turnedr(((.001, 0), (.23, 0), (.235, .008), (.23, .018), (.05, .035), (.03, .08), (.028, .84), (.10, .872), (.001, .873)), 21.05, 20.35, 'bronze', 44); turnedr(((.001, .872), (.40, .872), (.425, .886), (.428, .896), (.42, .908), (.001, .91)), 21.05, 20.35, 'walnut', 56)
    su.bottle(21.18, .91, 20.42, 0); su.decanter(20.92, .91, 20.22); [su.stem(21.05 + a, .91, 20.35 + b) for a, b in ((-.05, .24), (.22, .12), (.12, -.20))]; prop('ceramic_vase_03', 21.0, .91, 20.42, 2, .4, 340)
    barstool(20.42, 20.75, R(125), seed=8); barstool(21.75, 20.85, R(-125), seed=9)
    real.halo(21.05, 20.35, 2.05, 3.4, .30, 70); lightline(N_, 20.1, 22.4, 18.95, 21.2, 3.4, .4, .04, 60)
def winerack(x0, x1, z, h=3.1, deep=.36):
    """Bottles lying in walnut, their necks to +z, a line of light under each shelf."""
    n = round((x1 - x0) / .42); q = (x1 - x0) / n; rbox(x0, x1, 0, h, z, z + .015, 'walnut', .001); [rbox(x0 + i * q - .012, x0 + i * q + .012, 0, h, z + .015, z + deep, 'walnut', .003) for i in range(n + 1)]
    for r in range(12):
        y = .10 + r * .28; y = min(y, h - .015); rbox(x0 + .012, x1 - .012, y, y + .015, z + .015, z + deep - .004, 'walnut', .002)
        if r and r % 2 == 0: slab(N_, x0 + .03, x1 - .03, y - .0045, y - .0005, z + deep - .03, z + deep - .022, 'striplight'); [glow(x0 + .1 + i * .2, y - .04, z + deep - .05, .5, .04) for i in range(int((x1 - x0) / .2))]
        if r == 11: break
        for i in range(n):
            for k in range(3):
                if (i * 5 + r * 3 + k) % 11: lyingbottle(x0 + (i + .5) * q + (k - 1) * .118, y + .054, z + .03, i + r + k)
            for k in range(2):   # (a second layer lying in the hollows of the first)
                if (i * 7 + r * 5 + k) % 4 and all((i * 5 + r * 3 + j) % 11 for j in (k, k + 1)): lyingbottle(x0 + (i + .5) * q + (k - .5) * .118, y + .102, z + .03, i * 3 + r + k)
def lyingbottle(x, y, z, i): c = ('bottle', 'bottle', 'glazedark', 'bottle', 'cognacglass')[i % 5]; su.turnedax(((.0375, .0), (.0375, .19), (.029, .218), (.0155, .24), (.0145, .29)), x, y, z, c, 'z', 9); su.turnedax(((.0165, .285), (.0165, .318), (.001, .32)), x, y, z, ('bookred', 'brass', 'black', 'bookcream')[i % 4], 'z', 8)
winehall()
box(20.06, 20.2, 0, 3.4, 16.52, 18.38, 'plaster')
# --- the washroom ---
def washroom():
    su.tiles(20.32, 23.42, 16.52, 18.28); su.wallslabs('x', 18.28, 20.32, 23.3, .0095, 3.39, -1, 1.5); su.vanity(21.55, 18.265, math.pi, 1.15, 1); su.wc(23.298, 17.4, R(-90)); su.towelrail(20.322, 17.75, R(90), .45); lightline(N_, 20.75, 23.0, 16.9, 17.9, 3.4, .3, .04, 90)
    with Put(0, 0, 16.521, 0): linen.picture(22.7, 1.65, .8, 1.0, 'art1')
washroom()
# --- his study at the south-east corner: the desk to the glass, books, a globe, a sofa under the sun ---
def study():
    with Put(23.9, 0, 20.0, math.pi): n0 = len(kb._parts[N_]); real.library(N_, 0, 3.392, -1.65, 1.62, x=0, deep=.36, seed=31); [o.__setitem__('turned', 1) for o in kb._parts[N_][n0:] if o.data.materials[0].name.startswith('ph:books')]
    carpet(24.85, 28.95, 17.0, 21.35, 'rug', 'rugline', 91); su.desk(26.95, 19.2, R(90), 2.1); real.diner(26.26, 19.2, R(90), 'cognac', 5)
    for z, a in ((18.45, -72), (20.1, -108)): real.club(28.6, z, R(a), seed=int(z))
    linen.sidetable(28.85, 19.28); pile(28.83, .5, 19.26, .3, (9, 71), .15, .21)
    x, z = 25.15, 23.35; turnedr(((.001, 0), (.21, 0), (.215, .01), (.20, .03), (.05, .055), (.03, .10), (.035, .25), (.055, .32), (.03, .38), (.028, .415), (.001, .42)), x, z, 'walnut', 40); globe(x, .72, z); P = [(x + math.sin(a) * .262, .72 + math.cos(a) * .262, z) for a in [math.pi * i / 24 for i in range(25)]]; real_tube(P, .008, 'brass', 8); turnedr(((.258, .705), (.292, .705), (.294, .71), (.292, .722), (.258, .722)), x, z, 'walnut', 60); [real.taper((x + math.cos(a) * .275, .705, z + math.sin(a) * .275), (x + math.cos(a) * .04, .36, z + math.sin(a) * .04), .014, .018, 'walnut') for a in (.8, 2.4, 3.9, 5.5)]
    real.sofa(27.4, 23.72, math.pi, 2.6, ((-.8, 'rustpillow'), (.8, 'sagepillow')), None, 'linen', 83); ringlamp(29.2, 0, 23.75, 1.6, .22, 2.4); tree(29.2, 16.15, 1.9, 1.7, .24, 2800, 'c')
    with Put(25.75, 0, 15.512, 0): linen.cabinet(.95, 2.3, seed=17); [rbox(*sorted((a * .462, a * .474)), .09, 2.28, .004, .33, 'walnut', .002) for a in (-1, 1)]
    with Put(0, 0, 15.512, 0): linen.picture(27.6, 1.8, 1.7, 1.1, 'art6')
    linen.drapes_in('z', 29.52, 21.9, 22.6, .015, 3.34, -1, seed=51); linen.drapes_in('z', 29.52, 16.7, 17.2, .015, 3.34, -1, seed=52); rail_curtain('z', 29.52, 15.6, 24.4, 3.355); linen.drapes_in('x', 24.36, 24.4, 24.95, .015, 3.34, -1, seed=53); linen.drapes_in('x', 24.36, 28.85, 29.4, .015, 3.34, -1, seed=54); rail_curtain('x', 24.36, 24.35, 29.5, 3.355)
    real.orbit(26.95, 19.25, 2.62, 3.4, .52, 1.6); lightline(N_, 24.5, 29.3, 16.1, 23.9, 3.4, .6, .04, 90)
study()
# --- the great room: the sun's shades let down a little at the top of the glass ---
for a, b in ((.5, 5.1), (5.25, 11.15), (11.3, 13.0), (14.0, 21.3)): shade('z', .16, a, b, 6.2, 7.08)
shade('x', 21.74, .5, 9.1, 6.2, 7.08); shade('x', 21.74, 10.2, 20.3, 2.75, 3.3)
out('main', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/ma-a.png', (22.5, 26, 29), (22.3, 0, 12), 38, size=(1200, 900))
