# The town's pickup (js/lamotors.js laCarModel, pickup: true).
# blender -b --python tools/blender/la-vehicles/crewcab.py  ->  assets/models/la-vehicles/pickup.glb
#
# A Ford F-150 crew cab (5.9 m, 2.03 m wide, 1.96 m high, wheelbase 3.68 m, tyres 0.8 m; LA_CAR_SPECS.pickup / 1.6: wheels at x +-1.8375, 0.24 m off
# the ground). The look is est. from pictures: a tall nose with a wide barred grille between upright lamps, chrome bumpers, black arches, four doors,
# running boards, a bed of its own behind a gap, lined, with its wheel housings, a tailgate with its handle, frame rails underneath.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
L, HW, AX, R, SILL, RY = 2.95, 1.0, 1.8375, .40, .42, .90
XB = -.575      # the gap between cab and bed

letters_apart(); body = start()
F = [(2.885, 0), (2.880, .45), (2.870, .80), (2.840, .92), (2.76, .975)]; B = [(-2.85, .992), (-2.888, .958), (-2.898, .90), (-2.90, .826), (-2.90, .816), (-2.90, .800), (-2.90, .790), (-2.90, 0)]
J = (1.10, .20, -.50)
st = outline(F, [2.45, XB-.014, XB+.002, -2.5, .65, -.15] + [x + d for x in J for d in (0, -.010)], (AX, -AX), R, .070, SILL, HW, B, 9, .56, .56)
crest = lambda x, z: (1.135 if x > 1.05 else 1.165) - (.045*((x-1.6)/1.25)**2 if x > 1.6 else 0) if x > XB else 1.235
inset = lambda y, x: .030*max(0, (.55-y)/.13)**1.5 + .030*max(0, (y-.90)/.3)**2 + (.030*max(0, (y-crest(x, 0)+.05)/.05)**2 if x > XB else 0) + (.010 if .60 < y < .74 and abs(x) < 2.6 else 0)
def kind(x, y, z):
    if x > 2.7:
        if .68 < y < 1.00 and z > .70: return ('HeadLamp' if x > 2.82 else 'lamp_amber') if .70 < y < .985 and z > .72 else T
        if .66 < y < 1.01: return T
    elif x < -2.8:
        if .78 < y < 1.12 and z > .816: return T if y < .79 or y > 1.11 or z < .826 or .865 < y < .873 or .955 < y < .963 else 'lamp_white' if .873 < y < .955 else 'BrakeLamp'
        if .790 < z < .800 or y < .60: return D
    else:
        if XB-.013 < x < XB+.001: return D
        if y > .47 and (any(q-.011 < x < q+.001 for q in J) or y < .48 and -.50 < x < 1.10): return D
    return P
F_Y = [.47, .479, .60, .62, .66, .68, .70, .74, .78, .79, .865, .873, .955, .963, .985, 1.00, 1.01, 1.11, 1.12]
E = skin(st, F_Y, crest, inset, kind, .26, roll=(.05, .032, .014))
deck([e for e in E if e[0] > XB], .055, (0, .35, .62, .87, .879, 1), lambda x, f: D if .87 < f < .879 and 1.25 < x < 2.86 else P)
Q = [(1.50, 0, .99, 0, G), (1.45, .50, .96, .45, G), (1.33, .86, .89, .735, P), (1.20, .925, .83, .772, G), (.245, .935, .19, .790, T), (.135, .935, .10, .790, G), (-.40, .930, -.38, .785, P), (-.535, .915, -.475, .765, P), (-.555, .70, -.49, .60, G), (-.56, .40, -.495, .36, G), (-.56, 0, -.495, 0, None)]
Q = seals(Q)
H = [(q[2], 1.895 - .010*(q[0] > 1.4), q[3]) for i, q in enumerate(Q)]
house([(q[0], 1.115, q[1]) for q in Q], H, (0, .125, .93, 1), lambda i, k: P if Q[i][4] == P else T if k < .125 or k > .93 else Q[i][4])
deck(H, .062, (0, .4, .75, 1), lambda x, f: P)
# the ribs pressed in the roof, the third lamp
for z in (-.36, .36): box(-.30, .62, 1.936, 1.954, z-.03, z+.03, P, 0)
box(-.505, -.470, 1.905, 1.935, -.16, .16, 'BrakeLamp', 0)
# the bed: liner, walls, housings over the wheels, rails, the tailgate
box(-2.86, XB-.02, RY-.09, RY, -.90, .90, 'bedliner', 0)
for i in range(7): z = -.72 + i*.24; box(-2.82, XB-.08, RY-.002, RY+.012, z-.035, z+.035, 'bedliner', 0)
for s in both():
    box(-2.86, XB-.02, RY-.02, 1.225, .875, .90, 'bedliner', 0); box(-2.90, XB-.018, 1.222, 1.250, .872, .985, T, .008)
    prism([(-AX+.50, RY-.02), (-AX+.40, RY+.10), (-AX+.24, RY+.17), (-AX-.24, RY+.17), (-AX-.40, RY+.10), (-AX-.50, RY-.02)], .66, .89, 'bedliner', b=0)
box(XB-.05, XB-.016, RY-.02, 1.225, -.89, .89, 'bedliner', 0); box(-2.872, -2.835, RY-.02, 1.225, -.89, .89, 'bedliner', 0); box(-2.905, -2.835, 1.215, 1.240, -.90, .90, T, .006)
with wall(-2.880, 1.13, 0, '-x'): box(-.13, .13, -.035, .035, -.004, .010, T, .004)
with wall(-2.90, .90, 0, '-x'): text('KELO', .13, 'decal_black', .003)
with wall(-2.8988, .76, 0, '-x'): quad(-.70, .70, -.008, .008, .003, D)
# the grille, the bumpers, tow hooks, plates, fog lamps
with wall(2.878, .835, 0, 'x'):
    for y in (-.165, .165): box(-.70, .70, y-.018, y+.018, -.01, .030, S, .006)
    for x in (-.70, .70): box(x-.018, x+.018, -.165, .165, -.01, .026, S, .004)
    for y in (-.06, .06): box(-.69, .69, y-.026, y+.026, -.01, .022, S, .005)
    for i in range(12): x = -.63 + i*.1145; box(x-.006, x+.006, -.15, .15, -.01, .010, D, 0)
def bumper(sec, prof, m): loft([[(x + dx, y, z) for dx, y in prof] for x, z in sec], m, b=0)
q = [(-.10, .42), (-.03, .40), (0, .43), (.005, .55), (-.012, .625), (-.10, .635)]
bumper([(2.60, -1.012), (2.80, -1.005), (2.90, -.90), (2.945, -.55), (2.95, 0), (2.945, .55), (2.90, .90), (2.80, 1.005), (2.60, 1.012)], q, S)
bumper([(-2.62, -.99), (-2.76, -1.0), (-2.76, 1.0), (-2.62, .99)][1:3], [(-.01, .42), (-.17, .42), (-.19, .44), (-.19, .60), (-.17, .625), (-.01, .625)], S); box(-2.94, -2.78, .622, .632, -.42, .42, T, 0)
plate_on(2.956, .50, 'x', 'KELO 7'); plate_on(-2.951, .515, '-x', 'KELO 7')
for s in both():
    band([(2.948, .57), (2.924, .75)], .465, .565, .008, T); band([(2.945, .595), (2.927, .725)], .487, .543, .014, 'lamp_white')      # fog lamps
    rail([(2.62, .375, .43), (2.93, .375, .43), (2.93, .375, .51), (2.62, .375, .51)], .014, T, .03, 6, 2)      # tow hooks, bolted to the frame rails
    # black arches over the wheels
    for c in (AX, -AX):
        n = 12; a = [math.pi*i/n for i in range(n+1)]; loft([[(c + r*math.cos(t), max(SILL-.01, R + r*math.sin(t)), z) for r, z in ((.472, .93), (.472, HW+.022), (.520, HW+.018), (.535, HW-.03))] for t in a], T, closed=False, cap=False)
    for x in (.28, -.42): handle(x, .985, HW-.004, S, .20)
    door_mirror(1.12, 1.155, .925, T, .17, .24)
    box(-.48, 1.28, .30, .345, .86, 1.03, T, .010)
    for x in (-.30, .40, 1.05): box(x-.03, x+.03, .335, .47, .84, .90, D, 0)
    for i in range(3): z = .915 + i*.035; box(-.44, 1.24, .344, .350, z-.008, z+.008, 'bit_steel', 0)
    with on(empty('Sig_' + ('R' if s > 0 else 'L'))): band([(2.868, .81), (2.840, .92), (2.78, .961)], .705, .755, .006, 'SigLamp'); band([(-2.86, .983), (-2.888, .958), (-2.898, .90), (-2.90, .83)], 1.02, 1.09, .006, 'SigLamp')
    box(-2.80, 2.70, .30, .50, .42, .52, D, 0); box(-2.70, 2.60, .45, .88, .60, .66, D, 0)      # frame rails, the inner sides of the wheel wells
with wall(-2.35, 1.03, HW-.006): door(.17, .17, P, gap=.004, t=.004, hinge=0, latch=False, b=0)
box(-.55, 2.60, .40, .60, -.62, .62, D, 0); [cyl((x, R, -.79), (x, R, .79), .05, D, seg=8) for x in (AX, -AX)]; lathe([(0, -.13), (.10, -.09), (.14, 0), (.10, .09), (0, .13)], D, x=-AX, y=R, seg=10)
cyl((-2.30, .36, -.50), (-2.56, .34, -.62), .035, D, seg=8); cyl((-2.55, .34, -.62), (-2.88, .33, -.68), .035, S, seg=8); cyl((-2.87, .3303, -.678), (-2.882, .33, -.6803), .027, D, seg=8); box(-2.95, -2.70, .38, .45, -.04, .04, D, 0)
for z0, z1 in ((.10, .74), (-.60, .02)): look_sweep([Vector((1.46, 1.185, z1-.02)), Vector((1.405, 1.225, z0+.02)), Vector((1.395, 1.225, z0))], .008, T, 4)
with on(empty('Wheel', (AX, R, .853))): car_wheel(R, .235, .255, 6, twin=False)
end('pickup')
