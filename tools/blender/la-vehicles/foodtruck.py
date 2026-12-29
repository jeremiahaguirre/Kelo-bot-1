# The food truck (js/lamotors.js laFoodTruckModel). blender -b --python tools/blender/la-vehicles/foodtruck.py  ->  assets/models/la-vehicles/food-truck.glb
#
# A 20 ft step van with a kitchen body (6.1 m, 2.4 m wide, 3.2 m high, wheels 0.8 m at x 2.0625 and -1.625, 0.26 m off the ground). The look is est. from
# pictures: the kitchen's box with rolled corners and rivets, a real opening on its left with the lit kitchen in it (hood, shelves, bottles, a griddle), the
# counter on its brackets, a striped awning on two struts, the menu board; the cab with its short nose, a two-piece windscreen, a sliding door; on the roof
# the exhaust with its cowl, the cooling unit and a vent; at the back a door, two gas bottles in their cage, the step.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
P, W, ST, GL = 'TruckPaint', 'TruckCab', 'TruckSteel', 'ServingGlow'
colour(P, 0xea580c, .25, .38); colour(W, 0xf1f5f9, .2, .38); colour(ST, 0xcbd5e1, .8, .3); colour(GL, 0xffdf99, 0, .3); colour('TruckHead', 0xfff8e6, 0, .2)
colour('decal_paper', 0xf7f3e6, 0, .7); colour('bit_red', 0xb91c1c, 0, .4); colour('bit_yellow', 0xeab308, 0, .4); colour('bit_glass', 0xa7d3c0, 0, .3)
HW, TOP, SILL = 1.20, 3.10, .46
SAME['TruckSteel'] = S
CL = 'TruckCloth'; colour(CL, 0xea580c, 0, .9); colour('decal_cloth', 0xf3f1ea, 0, .9)      # (the awning is cloth: as painted metal it threw the sun back)
body = start(); X0, X1, Y0, Y1 = -2.10, .10, 1.56, 2.50      # the opening (left)
q = [1.08, X1+.03, X1, X0, X0-.03, .72, -2.85]
st = outline([(1.08, 0), (1.08, 1.10)], q[1:] + [1.05], (-1.625,), .40, .070, SILL, HW, [(-2.98, HW-.025), (-3.03, 1.12), (-3.04, .60), (-3.04, 0)], 9)
def kind(x, y, z):
    if SIDE[0] < 0 and X0-.03 < x < X1+.03 and Y0-.03 < y < Y1+.03 and z > 1.0:
        return None if X0 < x < X1 and Y0 < y < Y1 else ST
    return W if .98 < y < 1.06 and z > 1.0 else P
E = skin(st, [.98, 1.06, Y0-.03, Y0, Y1, Y1+.03, 2.98], lambda x, z: TOP, lambda y, x: .06*max(0, (y-2.98)/.12)**2, kind, .22)
deck(E, .06, (0, .5, .85, 1), lambda x, f: W, full=1.0)
for s in both():
    for x in (.90, .40, -2.45, -2.80):
        with wall(x, 2.0, HW): bolts([(0, -.90+i*.225) for i in range(9)], .008, P, .004)
# the kitchen behind the opening
box(X0-.02, X1+.02, Y0-.55, Y1+.10, -.44, -.42, GL, 0); box(X0-.02, X1+.02, 2.50, 2.53, -1.19, -.42, ST, 0); box(X0-.02, X1+.02, Y0-.03, Y0, -1.19, -.42, ST, 0)
for x in (X0-.02, X1): box(x, x+.02, Y0, Y1, -1.19, -.42, ST, 0)
loft([[(x, 2.50, z) for x, z in ((-1.6, -.45), (-.4, -.45), (-.4, -.95), (-1.6, -.95))], [(x, 2.22, z) for x, z in ((-1.7, -.45), (-.3, -.45), (-.3, -1.02), (-1.7, -1.02))]], ST)
box(-1.55, -.45, Y0, Y0+.16, -.95, -.50, T, .01); box(-1.50, -.50, Y0+.155, Y0+.168, -.92, -.53, ST, 0)
box(X0+.04, -1.70, 2.02, 2.04, -.72, -.44, ST, 0); box(-.28, X1-.04, 2.02, 2.04, -.72, -.44, ST, 0)
for i, x in enumerate((-2.02, -1.92, -1.82, -.20, -.10, 0)): cyl((x, 2.04, -.58), (x, 2.17, -.58), .032, ('bit_red', 'bit_yellow', 'bit_glass')[i % 3], seg=7); cyl((x, 2.17, -.58), (x, 2.23, -.58), .013, 'bit_black', seg=5)
box(X0+.25, X1-.25, 2.465, 2.495, -1.16, -1.09, 'TruckHead', 0)   # the lamp over the hatch, inside its edge: js/lamotors.js LA_TRUCK_LAMP
# the counter, its brackets, napkins and sauces; the awning in stripes on its struts; the menu
box(X0-.10, X1+.10, Y0-.055, Y0-.005, -1.56, -1.17, ST, .008)
for x in (X0+.1, -1.0, X1-.1): prism([(-1.19, Y0-.055), (-1.50, Y0-.055), (-1.19, Y0-.33)], x-.012, x+.012, ST, 'x', b=0)
box(-1.95, -1.80, Y0-.005, Y0+.09, -1.46, -1.34, T, .006); box(-1.93, -1.82, Y0+.085, Y0+.10, -1.45, -1.35, 'decal_white', 0)
for x, m in ((-.25, 'bit_red'), (-.16, 'bit_yellow')): lathe([(.028, -.006), (.030, .11), (.012, .135), (.005, .17), (0, .17)], m, 'y', x, Y0, -1.42, 7, cap=False)
N = 11; aw = lambda k, v: (X0-.12 + k*(X1-X0+.24)/N, 2.625 - .40*v - .03*math.sin(v*3.1), -1.195 - .92*v)
for k in range(N):
    for a, b in ((0, .5), (.5, 1)):
        c = [aw(k, a), aw(k, b), aw(k+1, b), aw(k+1, a)]; m = 'decal_cloth' if k % 2 else CL; plate(c, .010, m)
    a, b = aw(k, 1), aw(k+1, 1); plate([a, (a[0], a[1]-.11, a[2]-.004), ((a[0]+b[0])/2, a[1]-.145, a[2]-.004), (b[0], b[1]-.11, b[2]-.004), b], .008, 'decal_cloth' if k % 2 else CL)
for x in (X0-.09, X1+.09): cyl((x, 1.95, -1.19), (x, 2.235, -2.09), .011, ST); cyl((x, 2.615, -1.19), (x, 2.215, -2.10), .012, ST)
cyl((X0-.12, 2.222, -2.105), (X1+.12, 2.222, -2.105), .014, ST)
with wall(.52, 2.02, -HW, '-z'):
    box(-.26, .26, -.42, .42, -.004, .022, T, .006); quad(-.225, .225, -.385, .385, .0235, 'decal_paper')
    for i in range(6): y = .20 - i*.105; quad(-.19, .02 + .03*(i % 3), y-.014, y+.014, .0250, 'decal_black'); quad(.12, .19, y-.014, y+.014, .0250, 'decal_red')
    quad(-.13, .13, .29, .335, .0250, 'decal_red')
# the cab: a short nose, doors with their windows, the windscreen in two panes
C = outline([(3.02, 0), (3.012, .70), (2.96, .98), (2.86, 1.10)], [2.78, 2.62, 2.54, 1.50, 1.42, 1.10], (2.0625,), .40, .070, SILL, 1.155, [(1.06, 1.155), (1.06, 0)], 9)
lean = lambda y: .42*max(0, (y-1.45)/1.05)
def ck(x, y, z):
    if x > 2.88: return G if 1.52 < y < 2.36 and z < 1.0 else T if 1.47 < y < 2.41 else W
    if 1.50 < x < 2.54 and 1.56 < y < 2.34: return G
    if 1.42 < x < 2.62 and 1.50 < y < 2.40: return T
    return W
def ins(y, x): return (lean(y) if x > 2.80 else lean(y)*max(0, (x-2.3)/.5)*.0) + .03*max(0, (y-2.4)/.2)
def cabskin():
    G0 = []; Yc = [1.10, 1.20, 1.47, 1.52, 1.56, 2.34, 2.36, 2.40, 2.41, 2.58]
    for x, z, lo, nx, nz in C:
        row = [(x-.22*nx, lo, max(0, z-.22*nz))]
        for y in [lo] + [max(lo, v) for v in Yc]: w = max(0, min(1, (x-1.45)/1.4)); row.append((x - lean(y)*w, y, z - .03*max(0, (y-1.5))))
        G0.append(row)
    # (what a piece is goes by where it stands before the front leans back)
    k = lambda i, j: D if j == 0 else ck((C[i][0]+C[i+1][0])/2, sum(v[1] for v in (G0[i][j], G0[i+1][j], G0[i][j+1], G0[i+1][j+1]))/4, (C[i][1]+C[i+1][1])/2)
    for s in both(): cells(G0, k, lambda q: (1.3 if q.x + lean(q.y) > 2.75 else 0, .03, max(.05, q.z)))
    return [r[-1] for r in G0]
deck(cabskin(), .05, (0, .5, .85, 1), lambda x, f: W, full=1.0)
with wall(2.845, 1.92, 0, 'x'), at(rx=-21.8): box(-.018, .018, -.50, .46, -.03, .022, T, 0)
for z0 in (.12, -.86): look_sweep([Vector((3.020, 1.45, z0+.12)), Vector((2.984, 1.56, z0+.35)), Vector((2.80, 2.02, z0+.60))], .009, T, 4)
with wall(3.018, .98, 0, 'x'):
    box(-.60, .60, -.17, .17, -.03, .012, ST, .01); [box(-.56, .56, -.125+i*.05-.016, -.125+i*.05+.016, .008, .020, T, 0) for i in range(6)]
for s in both():
    with wall(2.995, .98, .80, 'x'): lathe([(.115, -.05), (.115, .018), (.098, .026)], ST, seg=16, cap=False); lathe([(.099, .020), (.06, .034), (0, .038)], 'TruckHead', seg=14, cap=False)
    with wall(2.99, .77, .80, 'x'): box(-.09, .09, -.024, .024, -.03, .016, 'lamp_amber', 0)
    # tail lamps in their black housing: red, amber, white
    with wall(-3.034, 1.17, 1.035, '-x'):
        box(-.075, .075, -.225, .225, -.03, .012, T, .006)
        for y0, y1, m in ((.005, .205, 'lamp_red'), (-.095, -.005, 'lamp_amber'), (-.205, -.105, 'lamp_white')): box(-.058, .058, y0, y1, 0, .024, m, .004)
    door_mirror(2.66, 1.74, 1.150, T, .15, .30, plain=True); handle(1.62, 1.36, 1.153, T, .15)
    with wall(2.02, .985, 1.155): quad(-.60, -.592, -.0, .50, .002, D); quad(.52, .528, 0, .50, .002, D)
    box(1.20, 2.90, .30, .46, .70, .78, D, 0); box(-2.95, 1.0, .30, .62, .70, .78, D, 0); box(-.95, .95, .36, .50, .80, 1.16, T, .015)
box(-3.0, 2.95, .26, .44, -.62, .62, D, 0); box(2.94, 3.08, .40, .60, -1.20, 1.20, T, .02); plate_on(3.081, .50, 'x', 'KELO 5')
for x in (2.0625, -1.625): cyl((x, .40, -.93), (x, .40, .93), .05, D, seg=8)
for c in (2.0625, -1.625):      # the wheel wells: roof, inner walls, ends
    box(c-.50, c+.50, .905, .925, -1.12, 1.12, D, 0); [box(c-.50, c+.50, .42, .92, a, b, D, 0) for a, b in ((.70, .72), (-.72, -.70))]; [box(x-.01, x+.01, .48, .91, -1.03, 1.03, D, 0) for x in (c-.495, c+.495)]
# the back: the door, the gas bottles in their cage, the step
with wall(-3.04, 1.62, .28, '-x'): door(.78, 1.95, W, hinge=1, t=.012); 
with wall(-3.052, 2.10, .28, '-x'): box(-.22, .22, -.20, .20, -.002, .010, T, .004); quad(-.18, .18, -.16, .16, .0115, G)
box(-3.25, -3.0, .42, .47, -1.05, .95, ST, .008)
for z in (-.42, -.74): lathe([(.085, 0), (.108, .03), (.108, .44), (.085, .52), (.045, .545), (.045, .60), (0, .60)], 'decal_white', 'y', -3.145, .468, z, 12, cap=False)
for y in (.62, .86): rail([(-3.03, y, -.25), (-3.265, y, -.25), (-3.265, y, -.91), (-3.03, y, -.91)], .010, T, .03, 5, 1)
with at(z=.90): plate_on(-3.041, .74, '-x', 'KELO 5')
# the roof: the exhaust with its cowl over the griddle, the cooling unit, a vent
box(-1.32, -.68, 3.10, 3.24, -.34, .34, ST, .012); lathe([(.20, 0), (.20, .12), (.27, .13), (.27, .15), (.12, .20), (0, .20)], ST, 'y', -1.0, 3.235, 0, 16, cap=False)
box(-2.60, -1.86, 3.10, 3.36, -.36, .36, W, .03)
with wall(-2.23, 3.36, 0, 'y'): lathe([(.26, -.01), (.26, .018), (.235, .018), (.235, .003), (0, .003)], T, seg=16, cap=False)
for s in both():
    with wall(-2.23, 3.235, .36): louvre(.56, .14, 4, W)
box(.30, .66, 3.12, 3.22, -.18, .18, ST, .02)
with on(empty('Wheel', (2.0625, .40, 1.0125))): 
    lathe([(.232, -.115), (.25, -.125), (.37, -.120), (.396, -.09), (.40, -.04), (.40, .04), (.396, .09), (.37, .120), (.25, .125), (.232, .115)], 'CarTyre', seg=26, cap=False)
    for z in (-.04, .04): lathe([(.401, z-.007), (.3985, z), (.401, z+.007)], D, seg=26, cap=False)
    lathe([(.242, .119), (.233, .125), (.215, .118), (.205, .04), (.16, .03), (.115, .04), (.115, .085), (.09, .095), (0, .097)], 'CarRim', seg=20, cap=False); ring(.10, 6, .012, S, .092, .012); lathe([(0, -.09), (.226, -.09), (.234, -.116)], D, seg=14, cap=False)
    for i in range(6):
        with at(.180*math.cos(i*math.pi/3), .180*math.sin(i*math.pi/3), .0365): flat([(.020*math.cos(a*math.pi/3), .020*math.sin(a*math.pi/3), .002) for a in range(6)], D)
end('food-truck')
