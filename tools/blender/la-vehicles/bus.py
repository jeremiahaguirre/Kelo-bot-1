# The city bus (js/lamotors.js laBusModel). blender -b --python tools/blender/la-vehicles/bus.py  ->  assets/models/la-vehicles/city-bus.glb
#
# A New Flyer Xcelsior 40 ft (12.19 m, 2.59 m wide, 3.19 m to the roof's edge, floor 0.36 m up, tyres 1.0 m; wheels at x 3.594 and -2.844 as laBusModel
# has them, 0.28 m off the ground). The look is est. from pictures: one dark band of windows with their frames and opening tops, two glass doors on the
# right with their leaves and rubbers, a raked windscreen in two panes with wipers, the sign box over it, bumpers, a bike rack, panels with their joints and
# flaps, the engine's louvres at the back, mirrors on long arms, roof hatches, the cooling unit and the battery fairing on the roof.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
P, ST = 'BusPaint', 'BusStripe'
colour(P, 0xf8fafc, .2, .35); colour(ST, 0x1d4ed8, .25, .32); colour('BusHVAC', 0xcfd6de, .35, .45); colour('BusSign', 0xffd266, 0, .3); colour('BusHead', 0xfff8e6, 0, .2); colour('BusTail', 0xd81c1c, 0, .3)
L, HW, FX, RX, R, SILL, TOP = 6.095, 1.295, 3.594, -2.844, .50, .32, 2.96
letters_apart(); body = start()
D1, D2 = (5.70, 4.50), (.23, -1.00)      # the doors, on the right
win = [4.36, 2.86, 1.36, -.14, -1.64, -3.14, -4.64]      # where the windows meet
xs = [5.86, -5.80] + [x + d for a, b in (D1, D2) for x, d in ((a, 0), (a, -.05), ((a+b)/2, .028), ((a+b)/2, -.028), (b, .05), (b, 0))] + [x + d for x in win for d in (.03, -.03)] + [1.2, -4.0]
st = outline([(L, 0), (L-.004, .62), (L-.03, 1.02), (5.985, 1.22)], xs, (FX, RX), R, .075, SILL, HW, [(-6.0, 1.24), (-6.075, 1.10), (-L, .62), (-L, 0)], 10)
crest = lambda x, z: TOP
inset = lambda y, x: .10*max(0, (y-2.70)/.26)**2 + .035*max(0, (y-1.55)/1.4) + (.16*max(0, (y-1.40)/1.5) if x > 5.9 else 0)
def kind(x, y, z):
    s = SIDE[0]
    if RAW[0] > 5.99:      # the front: windscreen in black, the sign over it
        if 1.47 < y < 2.88 and z < 1.24: return G if 1.53 < y < 2.42 else T
        return ST if 1.12 < y < 1.36 else P
    if x < -5.9: return G if 1.95 < y < 2.62 and z < 1.0 else ST if 1.12 < y < 1.36 else P
    if s > 0:
        for a, b in (D1, D2):
            if b < x < a and y < 2.60:
                if y < .38: return T
                return G if .47 < y < 2.50 and b+.05 < x < a-.05 and abs(x-(a+b)/2) > .028 else T
    if 1.62 < y < 2.62 and -5.6 < x < 5.75:
        if 1.67 < y < 2.57 and not any(abs(x-w) < .03 for w in win) and not (2.20 < y < 2.225): return G
        return T
    if 1.12 < y < 1.36: return ST
    if 1.385 < y < 1.395: return D
    return P
Y = [.38, .47, 1.12, 1.36, 1.385, 1.395, 1.47, 1.53, 1.62, 1.67, 1.95, 2.20, 2.225, 2.42, 2.50, 2.57, 2.60, 2.62, 2.70, 2.78, 2.84, 2.88, 2.92, 2.945]
E = skin(st, Y, crest, inset, kind, .30)
deck(E, .13, (0, .45, .75, .92, 1), lambda x, f: P, full=1.0)
box(-5.9, 5.8, .28, .42, -.90, .90, D, 0)
for s in both(): box(-5.7, 5.6, .40, 1.2, .82, .90, D, 0)
for x in (FX, RX): cyl((x, R, -.96), (x, R, .96), .07, D, seg=8)      # the axles' ends, in the hubs
# the front: the sign, wipers, lamps, bumper, the folded rack for bicycles, the plate
with wall(5.935, 2.66, 0, 'x'): box(-.80, .80, -.125, .125, -.06, .020, T, .01); quad(-.74, .74, -.095, .095, .022, 'BusSign'); text('33  OCEAN PARK', .125, 'decal_black', .024)
with wall(6.008, 1.98, 0, 'x'): box(-.012, .012, -.46, .46, -.03, .055, T, 0)
for s in both():
    look_sweep([Vector((6.074, 1.50, .55)), Vector((6.080, 1.62, .30)), Vector((6.030, 2.10, .16))], .010, T, 4)
    with wall(6.055, .78, .98, 'x'): box(-.20, .17, -.10, .10, -.10, .030, T, .012); [lathe([(.070, .024), (.070, .036), (.055, .040), (0, .040)], 'BusHead', x=x, y=0, seg=12, cap=False) for x in (-.095, .075)]
    with wall(6.055, .60, .98, 'x'): box(-.17, .15, -.035, .035, -.08, .020, 'lamp_amber', 0)
    # the bumpers, round the corners
    band([(L+.05, 0), (L+.048, .62), (6.110, 1.02), (6.035, 1.235), (5.86, 1.325)], .30, .56, 0, T, .10); band([(-5.86, 1.325), (-6.04, 1.255), (-6.118, 1.10), (-L-.048, .62), (-L-.05, 0)], .30, .56, 0, T, .10)
    # mirrors on their arms
    rail([(5.72, 2.80, 1.14), (6.20, 2.76, 1.36), (6.24, 2.55, 1.40)], .017, T, .08, 6); box(6.19, 6.29, 2.02, 2.56, 1.29, 1.50, T, .025); flat([(6.188, y, z) for y, z in ((2.06, 1.32), (2.06, 1.47), (2.52, 1.47), (2.52, 1.32))], S)
    # flaps along the skirt, marker lamps, the tail lamps
    for x, w in ((2.2, .8), (.9, .9), (-1.75, .75), (-4.4, .9), (-5.35, .7)):
        if s < 0 or x not in (.9,) and not (x == 2.2 and s > 0 and False):
            with wall(x, .74, HW): door(w, .56, P, gap=.010, t=.004, hinge=0, latch=False, b=0)
    for x in (5.3, .6, -5.5):
        with wall(x, 2.80, HW-.05): box(-.05, .05, -.018, .018, -.02, .012, 'lamp_amber', 0)
    # the tail lamps on two black panels: red, red; brake and turn, reversing
    Q = [(-6.045, 1.156), (-6.075, 1.10), (-6.086, .885)]
    band(Q, 1.425, 1.885, .010, T); band(Q, .600, 1.095, .010, T)
    for y, m, q in ((1.765, 'BusTail', .085), (1.545, 'BusTail', .085), (1.010, 'BusTail', .070), (.850, 'lamp_amber', .070), (.690, 'lamp_white', .070)):
        with at(-6.089 + .035*max(0, (y-1.55)/1.4), y, .985, ry=-87): lathe([(q, -.02), (q, .014), (q*.8, .022), (0, .026)], m, seg=16, cap=False)
plate_on(L+.051, .43, 'x', 'KELO 33', th=.38); plate_on(-L-.051, .43, '-x', 'KELO 33', th=.38)
rail([(6.02, .62, -.62), (6.24, .62, -.62), (6.24, 1.16, -.62), (6.24, 1.16, .62), (6.24, .62, .62), (6.02, .62, .62)], .018, S, .05, 6)
for z in (-.30, 0, .30): cyl((6.24, .62, z), (6.24, 1.15, z), .011, S)
cyl((6.24, .62, -.62), (6.24, .62, .62), .016, S)
# the back: the engine's door with its louvres, a lamp high up
with wall(-L, 1.03, 0, '-x'): door(1.70, .80, P, gap=.012, t=.006, hinge=0, latch=False, b=0)
with wall(-L-.006, 1.05, 0, '-x'): louvre(1.30, .50, 9, T)
with wall(-6.030, 2.76, 0, '-x'): box(-.20, .20, -.025, .025, -.06, .014, 'BusTail', 0)
# the doors: a bar across each leaf; the fleet number, the line of the floor
for a, b in (D1, D2):
    for x in (a-.32, b+.32): rail([(x+.11, 1.02, HW-.02), (x+.11, 1.02, HW+.030), (x-.11, 1.02, HW+.030), (x-.11, 1.02, HW-.02)], .010, S, .02, 5, 1)
for s in both():
    with wall(-5.0, 1.49, HW): text('1033', .12, 'decal_blue', .003)
    with wall(2.05, 1.49, HW): text('KELO TRANSIT', .12, 'decal_blue', .003)
# the roof: the cooling unit, the fairing of the batteries, two hatches
loft([[(-2.2+a*1.15, 3.00, b*.80) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))], [(-2.2+a*1.15, 3.32, b*.80) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))], [(-2.2+a*1.05, 3.40, b*.70) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]], 'BusHVAC')
for x in (-2.75, -1.65):
    with wall(x, 3.40, 0, 'y'): lathe([(.32, -.01), (.32, .025), (.29, .025), (.29, .004), (0, .004)], T, seg=18, cap=False); [box(-.29, .29, -.008, .008, .010, .020, S, 0)]; box(-.008, .008, -.29, .29, .010, .020, S, 0)
for s in both():
    with wall(-2.2, 3.17, .80): louvre(1.7, .20, 5, 'BusHVAC')
loft([[(a, 3.00, b) for a, b in ((4.1, .85), (.7, .85), (.7, -.85), (4.1, -.85))], [(a, 3.24, b) for a, b in ((3.75, .80), (.8, .80), (.8, -.80), (3.75, -.80))]], P)
for x in (4.9, -4.5): box(x-.36, x+.36, 3.05, 3.125, -.36, .36, P, .02)
with on(empty('Wheel', (FX, R, 1.075))): 
    lathe([(.290, -.145), (.31, -.156), (.46, -.150), (.495, -.115), (.50, -.05), (.50, .05), (.495, .115), (.46, .150), (.31, .156), (.290, .145)], 'CarTyre', seg=28, cap=False)
    for z in (-.05, .05): lathe([(.501, z-.008), (.4985, z), (.501, z+.008)], D, seg=28, cap=False)
    lathe([(.300, .150), (.291, .156), (.275, .150), (.262, .06), (.20, .045), (.155, .055), (.155, .110), (.13, .125), (0, .127)], 'CarRim', seg=22, cap=False); ring(.125, 8, .013, S, .125, .012); lathe([(0, -.12), (.285, -.12), (.292, -.146)], D, seg=16, cap=False)
    for i in range(8):
        with at(.228*math.cos(i*math.pi/4), .228*math.sin(i*math.pi/4), .0535): flat([(.022*math.cos(a*math.pi/3), .022*math.sin(a*math.pi/3), .002) for a in range(6)], D)
end('city-bus')
