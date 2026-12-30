# The penthouse's great room on Jeremiah's sheet A-401: chimney wall, piano, both seating groups, curtains, paintings, dining table for 14
# under the library, bookcases on both levels, the spiral stair, the kitchen with its island, the wine room.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/salon.py   (LOOK=<dir>: pictures)
# Original work, CC0. Real sizes (est. from common furniture): sofa 2.6 x 0.95, seat 0.44; dining table 4.9 x 1.2 x 0.75; concert-size
# grand 2.1 x 1.5; counter 0.92; bar stool 0.68. Metres in the P-frame (plib.py). Nodes: salon (level 1), stair, library (level 2)
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
from mathutils import Matrix, Vector
from furn import *
from real import *
import real
S, R, L = 'salon', 'stair', 'library'
# --- the chimney's wall: book-matched marble 2.6 m wide, 7.2 m high, the fire in it, the hearth before it ---
CX, F0 = 4.55, .3
def stone(x0, x1, y0, y1, z0, z1, r=.003): rbox(x0, x1, y0, y1, z0, z1, 'viola', r)
for a, b in ((CX - 1.3, CX - .0008), (CX + .0008, CX + 1.3)): stone(a, b, 1.62, 4.38, F0, .72); stone(a, b, 4.3816, 7.199, F0, .72)
stone(CX - 1.3, CX - .72, .0, 1.6184, F0, .72); stone(CX + .72, CX + 1.3, 0, 1.6184, F0, .72); stone(CX - .72, CX + .72, 0, .42, F0, .72); stone(CX - .72, CX + .72, 1.3, 1.6184, .6, .72)
slab(S, CX - .72, CX + .72, .42, 1.62, F0, F0 + .04, 'firebrick'); slab(S, CX - .72, CX + .72, .42, .45, F0, .72, 'firebrick')
for a in (-1, 1): slab(S, *sorted((CX + a * .72, CX + a * .69)), .45, 1.32, F0 + .04, .7, 'firebrick')
for a, b, c, d in ((-.72, .72, 1.268, 1.30), (-.72, -.69, .42, 1.268), (.69, .72, .42, 1.268)): rbox(CX + a, CX + b, c, d, .69, .735, 'black', .002)   # (a steel frame round the opening)
for a, b, c, d, e in ((-1.5, -.8, .3, 1.4988, .84), (.8, 1.5, .3, 1.4988, .84), (-.7992, .7992, 1.3, 1.4988, .84)): stone(CX + a, CX + b, c, d, .72, e)
stone(CX - 1.6, CX + 1.6, 1.5, 1.56, .72, .95, .005); stone(CX - 1.7, CX + 1.7, 0, .3, .72, 1.4, .006)
lava(S, CX - .6, CX + .6, .4, .66, .45, 150); tube(S, [(CX - .52, .53, .53), (CX + .52, .53, .53)], .011, 'steel', 8)   # (its gas flames: js/lapenthouselook.js)
prop('ceramic_vase_01', CX - 1.28, 1.56, .84, .4, .8, 380); prop('ceramic_vase_04', CX - 1.02, 1.56, .86, 1.2, .62, 380); prop('brass_vase_02', CX + 1.2, 1.56, .84, 2.2, .62, 900, k='brass'); y = pile(CX + .85, 1.56, .84, 1.62, (29, 11, 7), .17, .24); ball(CX + .85, y + .045, .84, .045, 'arabescato')
# --- curtains at the tall windows and by the piers, on bronze rails under the ceiling ---
for i, (a, b) in enumerate(((.34, .87), (2.62, 3.16), (5.96, 6.5), (8.2, 8.95))): drapes('x', .47, a, b, .012, 7.06, seed=i)
for i, (a, b) in enumerate(((.62, 1.25), (12.32, 12.98), (14.0, 14.62), (20.62, 21.3))): drapes('z', .30, a, b, .012, 7.06, 'sheer', seed=9 + i)
rail_curtain('x', .47, .3, 3.2, 7.1); rail_curtain('x', .47, 5.92, 9.05, 7.1); rail_curtain('z', .30, .55, 13.02, 7.1); rail_curtain('z', .30, 13.96, 21.36, 7.1)
# --- the grand piano by the great window: its keys to the south ---
grand(1.75, 3.5, math.radians(12))
# --- the hearth's seating: two sofas, two cognac chairs, the low table ---
carpet(2.7, 7.6, 3.1, 8.3, 'rug', 'rugline', 1); sofa(6.95, 4.9, math.radians(-90), 2.6, ((-.85, 'rustpillow'), (.8, 'sagepillow')), throw='rustwool', seed=0, sat=(1, 2)); sofa(5.0, 7.75, math.pi, 2.6, ((.8, 'linenpillow'), (-.82, 'rustpillow', -7)), seed=3, sat=(0,)); club(3.0, 4.7, math.radians(80), seed=1); club(3.05, 6.1, math.radians(97), seed=2)
lowtable(5.0, 5.4, 0, 1.5, 1.0, .4); y = pile(4.62, .4, 5.52, .35, (18, 33, 2)); prop('potted_plant_04', 4.62, y, 5.5, .5, .55, 340); prop('wooden_bowl_01', 5.3, .4, 5.25, .7, 1.0, 380); prop('ceramic_vase_03', 5.42, .4, 5.72, 1.0, .62, 380)
turnedr(((.001, 0), (.15, 0), (.165, .01), (.13, .2), (.17, .43), (.2, .45), (.2, .468), (.001, .47)), 3.35, 7.55, 'bronze', 40); prop('ceramic_vase_04', 3.33, .47, 7.55, .3, .55, 380)
turnedr(((.001, 0), (.17, .0), (.2, .04), (.215, .22), (.21, .40), (.19, .46), (.12, .485), (.001, .49)), 7.3, 7.0, 'boucle', 40)
tree(2.55, 1.12, 1.75, .6, .21, 2600, 'd'); tree(6.68, 1.12, 1.35, 2.2, .19, 1900, 'c'); ringlamp(9.4, 0, 1.15, 1.7, .26, .6)
# --- the glazed corner: two sofas side by side to the north, the long one to the east, two round chairs, the square table, a rug ---
carpet(2.0, 8.6, 14.6, 20.4, 'rugleaf', 'rugline', 2); sofa(3.7, 14.9, 0, 2.6, ((-.8, 'rustpillow'), (0.05, 'linenpillow'), (.85, 'rustpillow')), seed=1, sat=(2,)); sofa(7.0, 14.9, 0, 2.6, ((-.6, 'rustpillow'), (.85, 'sagepillow')), seed=4, sat=(0, 1)); sofa(8.35, 18.0, math.radians(-90), 3.0, ((-1.05, 'linenpillow'), (1.0, 'rustpillow')), throw='sagewool', seed=2, sat=(1, 2))
lowtable(5.0, 17.3, 0, 1.35, 1.35, .42); y = pile(4.7, .42, 17.55, 1.2, (12, 40, 61, 5)); prop('wooden_bowl_01', 5.32, .42, 17.5, 2.0, 1.05, 380); prop('ceramic_vase_03', 5.2, .42, 17.0, .2, .8, 340); prop('ceramic_vase_04', 5.33, .42, 16.93, .2, .6, 380)
rbox(5.12, 5.58, .46, .5, 14.57, 15.03, 'walnut', .005); rbox(5.33, 5.37, .03, .46, 14.78, 14.82, 'black', .002); rbox(5.18, 5.52, 0, .03, 14.63, 14.97, 'black', .003)
ringlamp(5.35, .5, 14.8, .56, .15, .15, 12)
def tubchair(x, z, w, k='sage'):
    """A round chair all of one shell, bouclé, its seat a loose round cushion."""
    with Put(x, 0, z, math.radians(w)):
        P = []
        for i in range(44):
            a = math.tau * i / 44; f = .5 - .5 * math.sin(a); h = .41 + .36 * f ** 1.1; col = []
            for r, y in ((.02, .07), (.27, .07), (.315, .10), (.36, .22), (.392, .36), (.402, h - .05), (.392, h - .014), (.365, h), (.338, h - .014), (.326, h - .05), (.31, .34), (.27, .30), (.001, .295)): col.append((math.cos(a) * r, min(y, h), math.sin(a) * r * 1.0))
            P.append(col)
        grid(P, k, True); C = []
        for i in range(36):
            a = math.tau * i / 36; C.append([(math.cos(a) * r, y - .012 * math.exp(-(r / .16) ** 2), math.sin(a) * r) for r, y in ((.001, .30), (.27, .305), (.30, .33), (.307, .37), (.297, .42), (.262, .452), (.16, .462), (.001, .455))])
        grid(C, k, True); turnedr(((.001, 0), (.25, 0), (.25, .07), (.001, .072)), 0, 0, 'walnut', 36)
tubchair(2.75, 17.2, 90); tubchair(3.1, 18.8, 60)
# --- dining for 14 under the library ---
DX, DZ = 12.3, 4.75
dining(DX, DZ)
for i in range(6): z = DZ - 2.0 + i * .8; q = math.sin(i * 5.1) * 2.2; diner(DX - .78 - .02 * (i % 3), z, math.radians(90 + q), seed=i); diner(DX + .78 + .015 * (i % 2), z, math.radians(-90 - q), seed=i + 1)
diner(DX, DZ - 2.68, 0, seed=2); diner(DX, DZ + 2.68, math.pi, seed=4)
prop('ceramic_vase_01', DX + .02, .75, DZ + .1, .6, .9, 420); prop('ceramic_vase_03', DX - .12, .75, DZ + .42, .3, .8, 340); prop('wooden_bowl_01', DX + .05, .75, DZ - .75, 1.5, 1.25, 420)
ribbon_light(DX, DZ, 1.92, 3.4)
# --- bookcases on both levels, facing the salon ---
library(S, 0, 3.36, .75, 8.55, seed=3); library(L, 3.8, 3.36, .75, 6.6, seed=8); library(L, 3.8, 3.36, 8.4, 9.3, seed=12)
# --- the north wall inside: plaster behind the paintings, both levels, three paintings, each under its own small lamp ---
slab(S, 10.6, 14.93, 0, 3.4, .2, .3, 'plaster'); slab(L, 10.6, 14.93, 3.8, 7.2, .2, .3, 'plaster')
def canvasart(P, x, y, w, h, k):
    """Stretched canvas in a thin walnut tray frame."""
    furn.S = P
    for a in ((x - w / 2, x - w / 2 + .012, y - h / 2, y + h / 2), (x + w / 2 - .012, x + w / 2, y - h / 2, y + h / 2), (x - w / 2 + .012, x + w / 2 - .012, y - h / 2, y - h / 2 + .012), (x - w / 2 + .012, x + w / 2 - .012, y + h / 2 - .012, y + h / 2)): rbox(a[0], a[1], a[2], a[3], .30, .345, 'walnut', .002)
    slab(P, x - w / 2 + .012, x + w / 2 - .012, y - h / 2 + .012, y + h / 2 - .012, .30, .312, 'black'); rbox(x - w / 2 + .018, x + w / 2 - .018, y - h / 2 + .018, y + h / 2 - .018, .312, .336, 'canvas', .002); furn.canvas(x - w / 2 + .02, x + w / 2 - .02, y - h / 2 + .02, y + h / 2 - .02, .3365, k); kb._parts[P][-1]['laid'] = 1
    _t = real._tubeg([(x, y + h / 2 + .03, .30), (x, y + h / 2 + .10, .33), (x, y + h / 2 + .10, .46)], .006, 'brass', 8); kb.cyl(P, .013, .34, x, y + h / 2 + .095, .47, M('brass'), verts=14, axis='x'); slab(P, x - .15, x + .15, y + h / 2 + .0805, y + h / 2 + .083, .463, .477, 'bulb'); furn.S = S
canvasart(S, 11.4, 1.75, 1.05, 1.5, 'art1'); canvasart(S, 13.4, 1.75, 1.05, 1.5, 'art2'); canvasart(L, 11.7, 5.55, 1.3, 1.5, 'art3')
# --- the library's corner on the mezzanine: two chairs to read in, a low table, a lamp, a tree ---
floor(L, 3.8)
@stands
def corner():
    furn.S = L; carpet(10.5, 13.3, 1.7, 5.1, 'rug', 'rugline', 5); club(11.5, 3.4, math.radians(-90), seed=3); club(11.5, 1.95, math.radians(-72), seed=4); ringlamp(12.35, 0, 2.62, 1.6, .22, 1.2)
    turnedr(((.001, 0), (.14, 0), (.15, .01), (.02, .03), (.016, .44), (.03, .46), (.2, .47), (.205, .48), (.2, .49), (.001, .49)), 11.75, 2.7, 'bronze', 36); lowtable(12.6, 4.5, 0, .7, .7, .45); pile(12.6, .45, 4.5, .4, (1, 24, 9)); tree(10.62, .95, 1.5, 1.1, .2, 1900, 'c')
corner(); floor(S)
# --- the library's floor edge and its glass; the stair ---
def edge(z0, z1): slab(L, 9.86, 10.02, 3.36, 3.86, z0, z1, 'plaster')
edge(.3, 10.4)
def glassx(x, z0, z1, y=3.8): n = max(1, round((z1 - z0) / 1.4)); w = (z1 - z0) / n; [slab(L, x - .008, x + .008, y + .02, y + 1.08, z0 + i * w + .01, z0 + (i + 1) * w - .01, 'glass') for i in range(n)]; slab(L, x - .025, x + .025, y + 1.08, y + 1.12, z0, z1, 'steel'); slab(L, x - .03, x + .03, y, y + .1, z0, z1, 'steel')
def glassz(z, x0, x1, y=3.8): n = max(1, round((x1 - x0) / 1.4)); w = (x1 - x0) / n; [slab(L, x0 + i * w + .01, x0 + (i + 1) * w - .01, y + .02, y + 1.08, z - .008, z + .008, 'glass') for i in range(n)]; slab(L, x0, x1, y + 1.08, y + 1.12, z - .025, z + .025, 'steel'); slab(L, x0, x1, y, y + .1, z - .03, z + .03, 'steel')
glassx(10.02, .35, 10.38); glassz(10.38, 10.02, 12.05); glassx(14.2, 13.4, 16.4)
# 22 risers of 0.1727, 300 degrees round (11.8, 12.4), inner edge 0.55, outer 1.9; it arrives at the library's floor on the east side
SX, SZ, RI, RO, N, H = 11.8, 12.4, .55, 1.9, 22, 3.8
A1 = -25; TURN = 300                                             # degrees where the last tread ends (0 = +x, 90 = +z); it winds up anticlockwise seen from above
def at(a, r, y): c = math.radians(a); return (SX + math.cos(c) * r, y, SZ + math.sin(c) * r)
step = TURN / (N - 1)
def ang(i): return A1 + TURN - i * step                          # i treads up from the foot
for i in range(N - 1):
    y = (i + 1) * H / N; V, F = [], []; m = 4
    for t in range(m + 1):
        a = ang(i) - step * 1.06 * t / m
        for r in (RI, RO): V += [at(a, r, y - .055), at(a, r, y)]
    for t in range(m): p = t * 4; F += [(p, p + 4, p + 6, p + 2), (p + 1, p + 3, p + 7, p + 5), (p, p + 1, p + 5, p + 4), (p + 2, p + 6, p + 7, p + 3)]
    o = mesh(R, V, F + [(0, 2, 3, 1), (m * 4, m * 4 + 1, m * 4 + 3, m * 4 + 2)], 'tread'); q = o.modifiers.new('b', 'BEVEL'); q.width = .006; q.segments = 1; q.limit_method = 'ANGLE'; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); o.select_set(False)
    a = math.radians(ang(i) - step / 2); o.data.transform(Matrix.Rotation(a, 4, 'Z')); uv0(o, i); o.data.transform(Matrix.Rotation(-a, 4, 'Z'))   # (grain out along the tread)
def wind(r, y1, q, k, n=110):
    real._tubeg([at(A1 + TURN - TURN * i / n, r, H * (i / n * (N - 1) + .5) / N + y1) for i in range(n + 1)], q, k, 10)
def ribbon(r, w, y0, y1, k, a0=0, a1=1, n=60):
    """A band winding up with the stair at radius r: from y0 to y1 over its own line."""
    V, F = [], []
    for i in range(n + 1):
        t = a0 + (a1 - a0) * i / n; a = A1 + TURN - TURN * t; y = H * (t * (N - 1) + .5) / N
        for rr in (r, r + w): V += [at(a, rr, y + y0), at(a, rr, y + y1)]
    for i in range(n): p = i * 4; F += [(p, p + 4, p + 6, p + 2), (p + 1, p + 3, p + 7, p + 5), (p, p + 1, p + 5, p + 4), (p + 2, p + 6, p + 7, p + 3)]
    mesh(R, V, F + [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)], k)
for r, w in ((RO, .05), (RI - .05, .05)): ribbon(r, w, -.3, .16, 'plaster', n=96); ribbon(r + .018, .012, .16, 1.02, 'glass', n=96); wind(r + w / 2, 1.04, .021, 'steel')
# (the landing between the stair's head and the library's floor)
a = A1; P0, P1 = at(a, RI - .05, 3.8), at(a, RO + .05, 3.8); V = [(P0[0], 3.5, P0[2]), (P1[0], 3.5, P1[2]), (14.25, 3.5, 11.0), (14.25, 3.5, 10.36), (12.05, 3.5, 10.36)]; # (oak like the floor it joins, its top 1 mm under it: at one height the two tore into each other)
for y0, y1, k in ((3.5, 3.775, 'plaster'), (3.775, 3.799, 'oakfront')): mesh(L, [(x, y, z) for y in (y0, y1) for x, _, z in V], [(0, 1, 2, 3, 4), (5, 6, 7, 8, 9)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)], k)
glassx(14.2, 11.05, 13.4)
# --- the kitchen: the island with four stools, the run behind it, tall units, the wall to the scullery ---
slab(S, 10.6, 10.76, 0, 3.4, 16.4, 16.6, 'plaster')
slab(S, 12.2, 13.35, 0, .1, 17.35, 20.65, 'black'); slab(S, 12.15, 13.4, .1, .87, 17.3, 20.7, 'walnut'); rbox(11.8, 13.45, .87, .93, 17.2, 20.8, 'arabescato', .005, 2); rbox(11.8, 13.45, 0, .8695, 20.74, 20.8, 'arabescato', .003)
slab(S, 12.75, 13.3, .93, .938, 18.6, 19.5, 'black')
P = []   # (fluted walnut: half rounds of 24 mm)
for i in range(136 * 4 + 1): q = i / 4 % 1 * 2 - 1; P.append([(12.152 - .011 * math.sqrt(max(0, 1 - q * q * .98)), y, 17.32 + i / 4 * .0247) for y in (.105, .866)])
grid(P, 'walnut')
def barstool(x, z, yaw, k='cognac', seed=0):
    """Seat 0.66: a leather shell on a blackened steel frame with a brass foot bar."""
    with Put(x, 0, z, yaw):
        for a in (-1, 1):
            for b in (-1, 1): taper((a * .21, 0, b * .2), (a * .155, .62, b * .15), .02, .022, 'black', .002)
        Q = lambda y: (.21 - .055 * y / .62, .2 - .05 * y / .62); q = Q(.23); real._tubeg([(-q[0], .23, q[1]), (q[0], .23, q[1])], .011, 'brass', 10); [real._tubeg([(a * q[0], .23, -q[1]), (a * q[0], .23, q[1])], .008, 'black', 8) for a in (-1, 1)]
        rbox(-.16, .16, .615, .635, -.155, .155, 'black', .003); cushion((0, .665, .005), .42, .40, .07, k, 90, seed=seed, side=.035, fill=4, piping=k, res=.045, dent=(0, 0, .13, .01), soft=2); P = []
        for i in range(19):
            a = math.radians(200 + i * 140 / 18); e = math.sin(math.pi * i / 18) ** .6; P.append([(math.cos(a) * (.205 + .03 * v + .0), .66 + v * (.10 + .16 * e), math.sin(a) * (.195 + .035 * v)) for v in [j / 6 for j in range(7)]])
        grid(P, k, thick=.026)
for i in range(4): barstool(11.55, 17.75 + i * .82, math.radians(90 + (0, 4, -3, 1)[i]), seed=i)
KX = 15.0                                                        # the run's front; its back wall at 15.65
slab(S, 15.65, 15.8, 0, 3.4, 16.5, 21.0, 'plaster'); slab(S, KX + .06, 15.65, 0, .1, 17.9, 21.0, 'black'); slab(S, KX, 15.65, .1, .88, 17.9, 21.0, 'oakfront'); rbox(KX - .03, 15.65, .88, .92, 17.9, 21.0, 'arabescato', .004, 2); slab(S, 15.63, 15.65, .92, 1.5, 17.9, 21.0, 'arabescato')
for i in range(5): rbox(KX - .02, KX, .12, .86, 17.912 + i * .62, 18.529 + i * .62, 'oakfront', .002); slab(S, KX - .045, KX - .02, .78, .8, 18.0 + i * .62, 18.42 + i * .62, 'bronze'); rbox(15.28, 15.3, 1.505, 2.515, 17.912 + i * .62, 18.529 + i * .62, 'oakfront', .002)
slab(S, 15.3, 15.65, 1.5, 2.52, 17.9, 21.0, 'oakfront'); slab(S, 15.35, 15.6, 1.485, 1.5, 17.95, 20.95, 'downlight')
slab(S, KX + .08, KX + .56, .92, .927, 18.4, 19.2, 'black'); slab(S, KX + .12, KX + .5, .915, .922, 19.9, 20.5, 'steel'); tube(S, [(15.55, .92, 20.2), (15.55, 1.2, 20.2), (15.45, 1.27, 20.2), (15.32, 1.2, 20.2)], .012, 'bronze', 8)
slab(S, KX, 15.65, 0, 2.52, 16.55, 17.9, 'steel')               # the big fridge: two doors
for z in (16.56, 17.23): rbox(KX - .03, KX, .12, 2.5, z, z + .66, 'steel', .004, 2)
for z in (17.17, 17.28): slab(S, KX - .07, KX - .03, .9, 1.9, z - .012, z + .012, 'black')
slab(S, 15.2, 15.5, .92, 1.3, 17.98, 18.3, 'steel'); slab(S, 15.19, 15.2, 1.08, 1.26, 18.0, 18.28, 'black'); cyl(S, .02, 1.02, 1.08, 15.12, 18.14, 'steel', 8); slab(S, 15.1, 15.22, 1.07, 1.1, 18.11, 18.17, 'steel')   # espresso: its cup goes under the spout
for i, (k, q) in enumerate((('arabescato', .07), ('ivory', .06), ('booktan', .065))): cyl(S, q, .92, 1.1 + i * .03, 15.5, 19.35 + i * .17, k, 14)
for z in (17.9, 19.0, 20.1): halo(12.6, z, 1.9 + .06 * math.sin(z * 3), 3.4)
prop('wooden_bowl_01', 12.4, .93, 20.1, .4, 1.15, 420); [ball(12.4 + a, .965 + b, 20.1 + c, .036, k, 14) for a, b, c, k in ((-.04, 0, .03, 'lemon'), (.04, .002, .02, 'lemon'), (0, .004, -.05, 'lime'), (.0, .04, .005, 'lemon'))]; rbox(12.0, 12.34, .93, .95, 17.6, 18.1, 'walnut', .005); pile(12.15, .95, 17.85, .1, (31,), .16, .22)
# --- the wine room: glass on two sides, racks to the ceiling, bottles lying ---
WX0, WX1, WZ0, WZ1 = 19.6, 23.2, 18.4, 21.65
for a, b in ((WZ0, 19.4), (20.3, WZ1)): slab(S, WX0 - .01, WX0 + .01, .05, 3.35, a, b, 'glass')
slab(S, WX0 - .01, WX0 + .01, 2.2, 3.35, 19.4, 20.3, 'glass'); slab(S, WX0, WX1, .05, 3.35, WZ0 - .01, WZ0 + .01, 'glass')
for y in (0, 3.35): slab(S, WX0 - .03, WX0 + .03, y, y + .05, WZ0, WZ1, 'black'); slab(S, WX0, WX1, y, y + .05, WZ0 - .03, WZ0 + .03, 'black')
for z in (WZ0, 19.4, 20.3, WZ1 - .03): slab(S, WX0 - .025, WX0 + .025, 0, 3.4, z - .02, z + .02, 'black')
slab(S, WX1, WX1 + .1, 0, 3.4, WZ0, WZ1, 'plaster')
for i in range(8): slab(S, WX1 - .36, WX1, 0, 3.1, WZ0 + .1 + i * .42, WZ0 + .13 + i * .42, 'walnut')
for r in range(11): slab(S, WX1 - .36, WX1, .1 + r * .28, .115 + r * .28, WZ0 + .1, WZ0 + 3.07, 'walnut')
for i in range(7):
    for r in range(10):
        for k in range(3):
            if (i * 5 + r * 3 + k) % 6: kb.cyl(S, .038, .22, WX1 - .16, .155 + r * .28, WZ0 + .2 + i * .42 + k * .11, M('bottle'), verts=8, axis='x'); kb.cyl(S, .014, .09, WX1 - .31, .155 + r * .28, WZ0 + .2 + i * .42 + k * .11, M('bookred' if k else 'bronze'), verts=6, axis='x')
table(21.0, 20.0, 0, .9, .6, .92, 'walnut', 'bronze')
# --- its light: two chandeliers of floating rings in the void, rods of light down the stair, a line under every tread, two loops of light in the ceiling ---
orbit(5.0, 5.7, 4.75, 7.2); orbit(5.2, 17.4, 4.7, 7.2, .92, 1.7)
cascade(SX, SZ, 1.35, 6.75, 7.2)
for i in range(N - 1):
    y = (i + 1) * H / N - .0585; c = ang(i) - step * .1; furn.S = R; P = [[at(c - j * .9, r, y) for r in (RI + .12, RO - .12)] for j in (0, 1)]; o = grid(P, 'led'); o.data.flip_normals() if o.data.polygons[0].normal.z > 0 else None; furn.S = S
    glow(*at(c, 1.2, y - .03), 2.2, .1)
lightline('roof', .95, 9.1, 1.5, 11.3, 7.2); lightline('roof', .95, 9.1, 12.7, 20.9, 7.2)
if os.environ.get('RAW'): import json; json.dump(GLOWS, open(os.path.join(os.environ['RAW'], 'glows.json'), 'w'))
out('salon', smooth=38, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; z = (1100, 760)
    look(d + '/sal-a.png', (-7, 9, 21), (7, .8, 7.5), 30, size=z); look(d + '/sal-b.png', (1.2, 1.9, 19.5), (12, 2.6, 9), 22, size=z); look(d + '/sal-c.png', (9.0, 2.3, 13.6), (15, 1.0, 19), 24, size=z)
