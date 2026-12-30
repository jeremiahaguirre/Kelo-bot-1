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
wall('x', 16.46, 15.8, 17.46, [(16.2, 17.1)]); wall('z', 17.46, 16.52, 21.6, skirt=False); wall('x', 16.46, 20.2, 23.42, [(20.6, 21.5)]); wall('z', 20.26, 16.52, 18.34)
box(23.3, 23.54, 0, 3.4, 18.34, 21.7, 'plaster')
# --- the lift lobby: a stone field in the oak, a console, a long bench, pictures, light from slots by the lift ---
box(17.7, 21.3, .001, .008, 13.75, 16.2, 'arabescato'); [box(a, b, .008, .0095, c, d, 'viola') for a, b, c, d in ((17.8, 21.2, 13.85, 13.93), (17.8, 21.2, 16.02, 16.1), (17.8, 17.88, 13.93, 16.02), (21.12, 21.2, 13.93, 16.02))]
console(22.45, 13.45, 0, 1.5, .82); art(22.45, 13.43, 0, 1.1, 1.2, 'art3', 1.75); bench(18.9, 16.2, math.pi, 1.4) ; art(22.5, 16.39, math.pi, 1.2, 1.0, 'art6', 1.7)
plant(15.4, 16.05, 1.3); spots([(17.9, 14.4), (19.5, 14.4), (21.1, 14.4), (22.7, 14.6), (18.7, 15.7), (20.3, 15.7)])
# the hall west of the core, and the corridor north of it
art(18.33, 9.9, R(-90), 1.6, 1.1, 'art4', 1.65) ; solid(N_, [(18.325, 18.42, 0, 3.4, 8.36, 11.32), (18.325, 20.62, 0, 3.4, 8.36, 8.44), (18.325, 18.345, 0, 3.4, 11.32, 13.405), (18.325, 23.42, 0, 3.4, 13.385, 13.405)], 'plaster', [(19.031, 19.931, -1, 2.2, 13, 14), (21.54, 22.51, -1, 2.14, 13, 14)]);   # (one skin over the core's walls, which the game sets box by box)
console(18.33, 9.9, R(-90), 1.5)
runner(16.0, 17.3, 8.9, 13.3); club(15.55, 9.9, R(90)); club(15.55, 11.2, R(90)) ; stoolround(15.5, 10.55, .2, .5); art(15.06, 7.5, R(90), 1.1, 1.3, 'art5', 1.65); runner(19.2, 28.6, 7.25, 8.15)
bench(29.25, 7.7, R(-90), .9, 'linen'); art(27.0, 7.07, 0, 1.2, .9, 'art2'); art(24.5, 7.07, 0, 1.2, .9, 'art1'); art(21.7, 8.35, math.pi, 1.6, .9, 'art6'); spots([(16.6, 8.0), (16.6, 9.8), (16.6, 11.6), *[(19.0 + i * 1.8, 7.7) for i in range(6)]])
# --- the second bar: its counter with four stools, the run at the window, bottles on lit shelves, two chairs ---
flutes('z', 20.4, .32, 6.4, -1); box(16.3, 19.4, .1, 1.02, 3.0, 3.6, 'walnut'); box(16.35, 19.35, 0, .1, 3.05, 3.55, 'black'); box(16.2, 19.5, 1.02, 1.07, 2.9, 3.85, 'viola')
flutes('x', 3.6, 16.32, 19.38, 1, 1.0)
for i in range(4): stool(16.75 + i * .75, 4.15, math.pi)
for x in (16.9, 17.85, 18.8): pendant(x, 3.3)
box(15.1, 20.3, .1, .88, .34, .92, 'walnut'); box(15.1, 20.3, 0, .1, .36, .85, 'black'); box(15.08, 20.32, .88, .92, .32, .95, 'viola')
for i in range(8): box(15.12 + i * .647, 15.73 + i * .647, .12, .86, .92, .935, 'oakfront') if i not in (2, 5) else (box(15.12 + i * .647, 15.73 + i * .647, .12, .86, .92, .935, 'black'), box(15.17 + i * .647, 15.68 + i * .647, .17, .81, .935, .938, 'greyglass')); box(15.36 + i * .647, 15.5 + i * .647, .78, .795, .938, .955, 'bronze')
box(17.3, 17.8, .92, .926, .45, .8, 'steel'); tube(N_, [(17.55, .92, .4), (17.55, 1.2, .4), (17.55, 1.25, .46), (17.55, 1.2, .56)], .011, 'bronze', 8); [cyl(N_, r, .92, .92 + h, x, .6, k, 14) for x, r, h, k in ((16.2, .07, .22, 'steel'), (16.4, .05, .2, 'bronze'), (18.6, .09, .1, 'white'), (19.2, .08, .26, 'greyglass'))]
for r in range(3): box(20.12, 20.36, 1.25 + r * .42, 1.28 + r * .42, 1.3, 5.6, 'walnut'); box(20.14, 20.17, 1.235 + r * .42, 1.25 + r * .42, 1.35, 5.55, 'bulb')
for r in range(3):
    with Put(20.24, 0, 3.45, R(90)): bottles(-2.0, 2.0, 1.28 + r * .42, 0, 21)
box(19.95, 20.36, .1, .9, 1.3, 5.6, 'walnut'); box(19.92, 20.37, .9, .93, 1.27, 5.63, 'viola'); club(15.62, 5.85, R(90)); art(15.06, 3.2, R(90), 1.5, 1.1, 'art4', 1.7); plant(19.5, 6.0, 1.3)
spots([(16.0, 1.5), (17.9, 1.5), (19.6, 1.5), (16.0, 5.2), (19.4, 5.2)])
# --- the family lounge: two sofas round a table before the screen, a table for cards, a corner to read ---
flutes('z', 20.52, .9, 5.9, 1); box(20.57, 20.61, .95, 2.35, 2.15, 4.65, 'black'); box(20.61, 20.613, .98, 2.32, 2.18, 4.62, 'screentwo'); box(20.57, 21.0, .15, .5, 1.6, 5.2, 'walnut'); [box(21.0, 21.015, .17, .48, 1.62 + i * .9, 2.5 + i * .9, 'oakfront') for i in range(4)]
rug(21.6, 25.2, 1.4, 5.5, 'rugleaf'); sofa(24.75, 3.4, R(-90), 3.0, ((-1.0, 'moss'), (.95, 'rustpillow'))); sofa(23.4, 5.75, math.pi, 2.6, ((.8, 'linenpillow'),)); table(23.0, 3.3, 0, 1.1, 1.1, .4, 'viola'); [box(22.7, 22.98, .4 + i * .03, .425 + i * .03, 3.1, 3.4, k) for i, k in enumerate(('bookgreen', 'bookcream', 'bookred'))]; turned(N_, ((.1, .4), (.16, .43), (.17, .47), (.15, .47), (.001, .43)), 23.25, 3.5, 'bronze', 24)
turned(N_, ((.28, 0), (.3, .03), (.06, .08), (.05, .66), (.3, .7), (.55, .71), (.56, .74), (.001, .745)), 27.7, 2.4, 'walnut', 32)
for i in range(4): a = i * math.tau / 4 + .5; chair(N_, 27.7 + math.sin(a) * .86, 2.4 + math.cos(a) * .86, a + math.pi, 'moss')
for i in range(5): box(27.5 + i * .075, 27.56 + i * .075, .746, .748, 2.35, 2.44, 'white')
pendant(27.7, 2.4, 1.85); club(28.85, 5.4, R(-120)); lampstand(29.3, 4.6); stoolround(28.2, 6.1, .2, .5)
for r in range(2): box(24.9, 27.1, .05 + r * .4, .08 + r * .4, 6.6, 6.92, 'walnut'); [box(24.95 + i * .145, 25.07 + i * .145, .08 + r * .4, .08 + r * .4 + .22 + .03 * (i % 4), 6.66, 6.88, BOOK[(i * 3 + r) % 8]) for i in range(14)]
box(24.88, 27.12, .85, .88, 6.58, 6.93, 'walnut'); [box(x, x + .03, 0, .85, 6.6, 6.93, 'walnut') for x in (24.88, 27.09)]; vase(25.3, .88, 6.75, 'leafglass', .08, .26); turned(N_, ((.07, .88), (.09, .92), (.03, .97), (.06, 1.06), (.04, 1.14), (.001, 1.15)), 26.6, 6.75, 'bronze', 14); art(26.0, 6.93, math.pi, 1.5, 1.0, 'art3', 1.8)
plant(29.2, .95, 1.4); plant(21.0, .75, 1.2); [drape('x', .42, a, a + .6) for a in (20.62, 24.2, 28.95)]; drape('z', 29.5, .5, 1.0); drape('z', 29.5, 6.3, 6.85); spots([(21.6, 1.6), (24.6, 1.6), (21.6, 5.0), (24.8, 5.0), (27.6, 4.6), (28.8, 1.4)])
# --- the spa room: a sauna of cedar behind glass, a cold shower, two warm couches at the east glass, basins, towels ---
box(23.54, 29.7, .001, .012, 8.48, 15.39, 'castfloor'); box(23.42, 23.54, 0, 3.4, 8.42, 13.46, 'plaster')
AX0, AX1, AZ0, AZ1 = 23.56, 26.0, 10.3, 12.9
for x0, x1, z0, z1 in ((AX0, AX0 + .06, AZ0, AZ1), (AX0, AX1, AZ0, AZ0 + .06), (AX0, AX1, AZ1 - .06, AZ1)):
    for i in range(18): box(x0, x1, .02 + i * .13, .145 + i * .13, z0, z1, 'teakin')
    box(x0 + .015, x1 - .015, .02, 2.36, z0 + .015, z1 - .015, 'teakin')
box(AX0 - .0, AX1 + .04, 2.36, 2.44, AZ0 - .02, AZ1 + .02, 'teakin'); box(AX0, AX1, .012, .02, AZ0, AZ1, 'teakin')
for z0, z1 in ((AZ0 + .06, 11.15), (12.0, AZ1 - .06)): box(AX1 - .02, AX1 - .01, .02, 2.36, z0, z1, 'glass')
box(AX1 - .02, AX1 - .01, 2.1, 2.36, 11.15, 12.0, 'glass'); [box(AX1 - .04, AX1 + .01, .02, 2.36, z - .02, z + .02, 'teakin') for z in (11.13, 12.02)]
for y, d in ((.45, 1.25), (.9, .65)): [box(AX0 + .06 + i * .1, AX0 + .15 + i * .1, y - .03, y, AZ0 + .06, 12.0, 'teakin') for i in range(int(d / .1))]; box(AX0 + d - .02, AX0 + d + .02, .02, y - .03, AZ0 + .06, 12.0, 'teakin')
box(23.75, 24.35, .12, .72, 12.2, 12.78, 'black'); lava(N_, 23.8, 24.3, 12.25, 12.73, .72, 120); [box(23.72, 24.38, y, y + .04, 12.1, 12.13, 'teakin') for y in (.2, .45, .7)]; turned(N_, ((.11, .45), (.13, .62), (.12, .62), (.1, .47), (.001, .47)), 24.6, 10.62, 'teakin', 16); box(23.62, 23.66, 1.5, 1.7, 11.0, 11.2, 'bulb')
box(23.56, 23.575, .012, 2.4, 12.95, 14.1, 'arabescato'); showerhead(23.575, 13.45, R(90)); box(23.56, 24.7, .012, .02, 12.95, 14.05, 'arabescato')
basin(27.0, 15.38, math.pi, 1.3, 1); towels(25.6, 15.38, math.pi, .7); bench(25.3, 15.12, 0, .9, 'linen')
def crisp(o): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.split_edges(bm, edges=bm.edges[:]); bm.to_mesh(o.data); bm.free()
for z in (9.7, 11.7):                                                                       # the warm couches: stone, shaped to lie on, a rolled towel
    prof = [(29.2, .37), (28.8, .385), (27.95, .385), (27.8, .41), (27.42, .84), (27.34, .9)]; n = len(prof); V = [(x, y, q) for q in (z - .36, z + .36) for x, y in prof] + [(x, y - .12, q) for q in (z - .36, z + .36) for x, y in prof]
    crisp(mesh(N_, V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [(2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1) for i in range(n - 1)] + [(i, 2 * n + i, 2 * n + i + 1, i + 1) for i in range(n - 1)] + [(n + i, n + i + 1, 3 * n + i + 1, 3 * n + i) for i in range(n - 1)] + [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)], 'arabescato'))   # (each face with corners of its own, or the marble is drawn out in streaks on the back)
    box(27.9, 28.8, .012, .28, z - .28, z + .28, 'travertine'); kb.cyl(N_, .07, .5, 27.42, .93, z, M('linen'), verts=14, axis='z')
stoolround(27.3, 12.55, .2, .45, 'teakin'); [cyl(N_, .035, .45, .56, 27.3 + a * .08, 12.55, 'greyglass', 12) for a in (-1, 1)]; plant(29.2, 8.95, 1.4); plant(29.2, 13.2, 1.5); plant(26.3, 9.0, 1.1); shade('z', 29.6, 8.5, 15.3, 1.9); art(28.8, 15.39, math.pi, .8, 1.1, 'art4')
turned(N_, ((.45, .012), (.52, .1), (.55, .7), (.53, .85), (.49, .85), (.47, .2), (.001, .18)), 28.9, 14.2, 'teakin', 28); cyl(N_, .485, .7, .72, 28.9, 14.2, 'water', 28); [box(28.1, 28.35, .012, .2 + i * .2, 14.0 + 0 * i, 14.4, 'teakin') if i == 0 else None for i in range(1)]
spots([(24.6, 9.2), (26.8, 9.2), (28.6, 9.4), (27.2, 12.0), (25.0, 14.4), (27.4, 14.2)])
# --- the scullery behind the kitchen, and the wine room's hall in fluted walnut ---
box(15.8, 17.4, .001, .008, 16.52, 21.6, 'castfloor'); box(16.85, 17.4, .1, .88, 17.6, 21.5, 'oakfront'); box(16.9, 17.4, 0, .1, 17.6, 21.5, 'black'); box(16.82, 17.4, .88, .92, 17.58, 21.52, 'arabescato')
for i in range(6): (box(16.835, 16.85, .12, .86, 17.61 + i * .65, 18.25 + i * .65, 'steel' if i in (1, 4) else 'oakfront'), box(16.81, 16.835, .78, .795, 17.75 + i * .65, 18.1 + i * .65, 'bronze'))
box(16.95, 17.3, .915, .923, 19.0, 19.7, 'steel'); tube(N_, [(17.33, .92, 19.35), (17.33, 1.25, 19.35), (17.28, 1.3, 19.35), (17.15, 1.22, 19.35)], .012, 'steel', 8)
for r in range(3):
    box(17.1, 17.4, 1.45 + r * .4, 1.47 + r * .4, 17.6, 21.5, 'walnut')
    for i in range(12): z = 17.8 + i * .31; kind = (i + r) % 3; [cyl(N_, .11 - .0 * j, 1.47 + r * .4 + j * .018, 1.483 + r * .4 + j * .018, 17.25, z, 'white', 18) for j in range(6)] if kind == 0 else [cyl(N_, .036, 1.47 + r * .4, 1.58 + r * .4, 17.2 + a * .08, z + b * .06, 'greyglass', 10) for a in (0, 1) for b in (-1, 1)] if kind == 1 else turned(N_, ((.05, 1.47 + r * .4), (.11, 1.55 + r * .4), (.12, 1.6 + r * .4), (.105, 1.6 + r * .4), (.001, 1.49 + r * .4)), 17.25, z, 'white', 18)
box(15.82, 16.12, .1, 2.3, 18.4, 21.4, 'oakfront'); [box(16.12, 16.135, .12, 2.28, 18.42 + i * .6, 18.98 + i * .6, 'oakfront') for i in range(5)]; [box(16.135, 16.155, 1.0, 1.25, 18.9 + i * .6, 18.915 + i * .6, 'bronze') for i in range(5)]; turned(N_, ((.14, .008), (.16, .1), (.17, .5), (.15, .5), (.001, .05)), 16.0, 17.6, 'steel', 20); spots([(16.5, 17.4), (16.5, 19.0), (16.5, 20.6)])
flutes('z', 17.52, 16.52, 21.6, 1); runner(18.0, 19.0, 16.9, 21.3); art(17.57, 18.0, R(90), .9, 1.2, 'art5', 1.7); art(17.57, 20.4, R(90), .9, 1.2, 'art2', 1.7); spots([(18.5, 17.2), (18.5, 19.0), (18.5, 20.8)]); plant(18.0, 21.3, 1.2)
box(20.06, 20.2, 0, 3.4, 16.4, 18.38, 'plaster'); console(20.05, 17.4, R(-90), 1.1)
# --- the washroom ---
box(20.32, 23.42, .001, .012, 16.52, 18.28, 'castfloor'); box(20.32, 23.42, .012, 3.38, 18.27, 18.285, 'viola'); basin(21.6, 18.27, math.pi, 1.0, 1); toilet(23.41, 17.4, R(-90)); art(22.7, 18.26, math.pi, .6, .8, 'art1'); spots([(21.0, 17.4), (22.6, 17.4)]); towels(20.33, 17.9, R(90), .45)
# --- his study at the south-east corner: the desk to the glass, books, a globe, a model on a stand ---
with Put(23.54, 0, 20.6, math.pi): bookcase(N_, 0, 3.3, -2.9, 2.2, x=-.36)
rug(24.9, 28.9, 17.0, 21.4, 'rug'); desk(26.95, 19.2, R(-90), 2.1); chair(N_, 26.3, 19.2, R(90))
for z, a in ((18.4, -75), (20.1, -105)): club(28.5, z, R(a))
turned(N_, ((.2, 0), (.22, .03), (.04, .08), (.04, .42)), 25.2, 23.2, 'walnut', 18); globe(25.2, .72, 23.2); ring(N_, .26, .285, .71, .725, 25.2, 23.2, 'brass', n=32)
sofa(27.3, 23.65, math.pi, 2.6, ((-.8, 'rustpillow'), (.8, 'moss'))); lampstand(29.1, 23.9); plant(29.2, 16.1, 1.45); shelves(25.6, 15.52, 0, .8, 2.1); art(27.4, 15.52, 0, 1.5, 1.0, 'art6', 1.7)
drape('z', 29.5, 21.9, 22.5); drape('z', 29.5, 15.6, 16.0); drape('x', 24.35, 24.4, 24.9); drape('x', 24.35, 28.9, 29.4); spots([(25.4, 16.6), (28.0, 16.8), (25.4, 19.2), (28.2, 21.4), (25.6, 22.2)])
# --- the great room: a bronze on the low table, the sun's shades let down a little at the top of the glass ---
turned(N_, ((.07, .4), (.075, .415), (.02, .43)), 5.35, 5.2, 'walnut', 16); tube(N_, [(5.35 + math.sin(t * 2.2) * .07, .43 + t * .055, 5.2 + math.cos(t * 1.7) * .05) for t in range(8)], .021, 'bronze', 10)
turned(N_, ((.1, .42), (.11, .435), (.03, .45), (.028, .5)), 5.35, 17.55, 'walnut', 16); tube(N_, [(5.35 + math.cos(i * math.tau / 24) * .13, .64 + math.sin(i * math.tau / 24) * .14, 17.55 + math.sin(i * math.tau / 12) * .05) for i in range(25)], .024, 'brass', 10)
for a, b in ((.5, 5.1), (5.25, 11.15), (11.3, 13.0), (14.0, 21.3)): shade('z', .16, a, b, 6.2, 7.08)
shade('x', 21.74, .5, 9.1, 6.2, 7.08); shade('x', 21.74, 10.2, 20.3, 2.75, 3.3)
out('main', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/ma-a.png', (22.5, 26, 29), (22.3, 0, 12), 38, size=(1200, 900))
