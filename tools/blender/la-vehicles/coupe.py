# The Kuber: LA's ride-share coupe with its driver's seat and his (js/lalife.js laKuberCar).
# blender -b --python tools/blender/la-vehicles/coupe.py  ->  assets/models/la-vehicles/coupe.glb
#
# A two-door coupe (LA_CAR_SPECS.coupe / 1.6: 4.80 m, 1.92 m wide, 1.45 m high, wheels 0.69 m across at x +-1.3625, 0.13 m off the ground; the class of a
# Dodge Challenger, shape of its own). Hollow: floor, two bucket seats leaned back 36 degrees with the cushion's top at 0.375 m, where he sits (x -0.219,
# z +-0.425), a bench behind, dash, wheel, console, pedals, a lining 5 cm or more over his antenna. Door: the kerb side one, on its hinge at x 0.625, z 0.934,
# from x -0.65. The look is est. from pictures: a long hood with two vents, four round lamps in a black band, a bar of lamps at the back, a lip on the boot.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
HW, AX, R, SILL, DX0, DX1, DZ = .955, 1.3625, .34375, .18, -.656, .625, .934; GL, SG = 'KuberGlass', 'KuberSign'
colour(GL, 0x9fb7c9, .3, .05); colour(SG, 0x0284c7, 0, .3); colour('knob_seat', 0x474d57, 0, .8); colour('knob_seat2', 0x5b626d, 0, .8); colour('knob_stitch', 0x0ea5e9, 0, .6); colour('knob_mat', 0x14161a, 0, .95); colour('knob_lining', 0x8d9197, 0, .9)
body = start()
F = [(2.395, 0), (2.388, .40), (2.372, .60), (2.345, .76), (2.300, .845), (2.22, .908), (2.10, .942), (1.95, .955)]
B = [(-2.02, .955), (-2.17, .940), (-2.29, .895), (-2.355, .820), (-2.385, .700), (-2.392, .30), (-2.395, .285), (-2.400, 0)]
st = outline(F, [DX1, DX1-.005, DX0+.005, DX0, 1.80, -1.82, .05], (AX, -AX), R, .055, SILL, HW, B, 11, .20, .22)
hood = lambda x: max(0, (x-.8)/1.595)
crest = lambda x, z: .900 + .014*max(0, min(1, (-x-.8)/.8)) - .055*hood(x)**2 - .100*hood(x)**6 + (.018*((-x-2.2)/.2) if x < -2.2 else 0)
inset = lambda y, x: .045*max(0, (.34-y)/.16)**1.5 + .030*max(0, (y-.60)/.3)**2 + .045*max(0, (y-crest(x, 0)+.05)/.05)**2 + (.012 if .40 < y < .52 and abs(x) < 1.9 else 0)
isdoor = lambda x, y: SIDE[0] > 0 and DX0 < x < DX1 and y > .205
def kind(x, y, z):
    if isdoor(x, y): return None
    if x > 2.15:
        if .52 < y < .66 and RAW[0] > 2.32: return T
        if .53 < y < .65: return 'lamp_amber'
        if .27 < y < .40 and z < .74: return T
    elif x < -2.10:
        if .655 < y < .80: return T if y < .665 or y > .79 or RAW[1] < .29 else 'BrakeLamp'
        if y < .34 and z < .70: return T
    elif y > .205 and (DX1-.006 < x < DX1 or DX0 < x < DX0+.006) or .205 < y < .212 and DX0 < x < DX1: return D
    return P
Y = [.205, .212, .27, .34, .40, .42, .50, .52, .53, .65, .655, .665, .70, .79, .80]
E = skin(st, Y, crest, inset, kind, roll=(.05, .032, .014))
onto = lambda x: SIDE[0] > 0 and DX0 < x < DX1      # (the strip under the window goes with the door)
deck(E, .040, (0, .30, .60, .855, .867, 1), lambda x, f: None if onto(x) and f > .855 else D if .855 < f < .867 and (.95 < x < 2.30 or x < -1.70) else None if -1.60 < x < .78 and f < .86 else P)
# the house: windscreen, front post, the side glass (the door has its own), rear quarter glass, rear post, rear window
Q = seals([(.950, 0, .325, 0, GL), (.930, .32, .318, .25, GL), (.880, .60, .300, .45, GL), (.770, .785, .235, .585, P), (.640, .842, .170, .625, 'side'), (DX0, .850, -.600, .632, P), (-.715, .850, -.655, .632, GL), (-1.150, .825, -.885, .610, P), (-1.440, .755, -.985, .575, GL), (-1.590, .42, -1.060, .34, GL), (-1.620, 0, -1.075, 0, None)], g=GL)
H = [(q[2], 1.400 - .006*(q[1] < .5), q[3]) for q in Q]; B0 = [(q[0], .884 if q[0] > .8 else .898, q[1]) for q in Q]; lv = (0, .05, .94, 1)
def pane(i, k):
    m = Q[i][4]
    if m == 'side': return (T if k > .94 else None) if SIDE[0] > 0 else (T if k < .05 or k > .94 else GL)
    return P if m == P else T if k < .05 or k > .94 else m
house(B0, H, lv, pane); deck(H, .050, (0, .4, .75, 1), lambda x, f: P); deck([(x, y-.016, z-.012 if z else 0) for x, y, z in H], .048, (0, .5, 1), lambda x, f: 'knob_lining', up=(0, -4, 0))
# --- the door, in its own frame on the hinge: its skin out of the same outline, its card inside, its glass, the handle, the mirror
door_ = empty('Door', (DX1, 0, DZ))
with on(door_), at(-DX1, 0, -DZ):
    skin(st, Y, crest, inset, lambda x, y, z: P if isdoor(x, y) and DX0+.004 < x < DX1-.004 else None, m_in=None, roll=(.05, .032, .014))
    deck(E, .040, (0, .30, .60, .855, .867, 1), lambda x, f: P if onto(x) and f > .855 and DX0+.004 < x < DX1-.004 else None)
    i0 = next(i for i, q in enumerate(Q) if q[4] == 'side'); b0, b1, h0, h1 = Vector(B0[i0]), Vector(B0[i0+1]), Vector(H[i0]), Vector(H[i0+1]); n = 5
    a = lambda u, k: tuple((b0.lerp(b1, u)).lerp(h0.lerp(h1, u), k)); w = .012/1.28
    for u0, u1, k0, k1, m in ((w, 1-w, .05, .935, GL), (w, 1-w, -.04, .05, T), (0, w, 0, .935, T), (1-w, 1, 0, .935, T)): cells([[a(u0, k0), a(u0, k1)], [a(u1, k0), a(u1, k1)]], lambda i, j: m, lambda q: (0, .1, 1))
    box(DX0+.010, DX1-.012, .215, .845, .868, .886, T, .004); box(DX0+.012, DX1-.014, .832, .868, .845, .896, T, 0); box(-.30, .30, .520, .560, .800, .870, 'knob_seat2', .008); box(DX0+.06, .42, .260, .420, .845, .870, 'knob_seat', .008)
    for x in (DX0+.010, DX1-.018): box(x, x+.008, .215, .850, .868, .925, T, 0)
    handle(-.48, .77, HW - inset(.77, -.48)); door_mirror(.585, .930, .838)
# the left side's handle, mirror; glass seals are the house's
with at(mirror=True): handle(-.48, .77, HW - inset(.77, -.48)); door_mirror(.585, .930, .838)
# --- inside: floor with its mats, tunnel, dash with the instruments and vents, wheel on its column, pedals, console
box(-2.10, 2.10, .131, .160, -.62, .62, D, 0); box(-1.62, .86, .1595, .1625, -.86, .86, 'knob_mat', 0); box(-1.62, .86, .131, .160, -.88, .88, D, 0); box(DX0, DX1, .16, .20, .80, .90, D, 0); box(DX0, DX1, .16, .20, -.90, -.80, D, 0)
loft([[(x, y, z) for y, z in ((.16, -.115), (.16, .115), (h-.03, .100), (h, .08), (h, -.08), (h-.03, -.100))] for x, h in ((.80, .52), (.50, .44), (.30, .40), (-.55, .40), (-.62, .37))], T); box(-.02, .12, .398, .404, -.045, .045, 'screen', 0); cyl((.20, .40, 0), (.19, .48, 0), .008, S); ball(.19, .49, 0, .020, T, 8)
loft([[(x, y, z) for x, y in ((.92, .60), (.66, .60), (.60, .70), (.62, .82), (.72, .875), (.93, .885))] for z in (-.80, .80)], T)
box(.594, .606, .690, .800, -.17, .17, 'screen', 0)
for z in (-.72, .72, -.24, .24):
    with wall(.612, .775, z, '-x'): louvre(.11, .05, 3, T)
WX, WY, WZ = .3125, .7625, -.425
with at(.62, .82, WZ, rz=0): loft([[(x, y, z) for z, y in ((-.16, .0), (.16, .0), (.13, .07), (-.13, .07))] for x in (-.03, .12)], T)
with at(WX, WY, WZ, rz=-24): steering(.155, .0135, (0, 180, 270), .16, T, 24)
rail([(WX+.12, WY+.03, WZ), (.62, .74, WZ)], .024, T, .02, 8)
for z, w in ((-.50, .06), (-.38, .10), (.38, .10)): 
    if z < 0: box(.800, .815, .24, .34, z-w/2, z+w/2, S, .003); cyl((.812, .30, z), (.90, .56, z), .008, D)
loft([[(x, y, z) for x, y in ((.80, .16), (.92, .16), (.92, .60), (.86, .36))] for z in (-.80, .80)], D)
# --- the seats: cushion with its bolsters, the back along his (0.62 from upright) with shoulders and head rest, piping, rails under it
sx, top = -.21875, .375; o0 = Vector((sx-.225, top)); lean = [0]      # (his own seat leans 36 degrees, or his antenna meets the roof; the driver's 22)
def al(l, b): r = lean[0]; return o0.x - math.sin(r)*l - math.cos(r)*b, o0.y + math.cos(r)*l - math.sin(r)*b
for zc in (-.425, .425):
    lean[0] = .62 if zc > 0 else .38
    with at(0, 0, zc):
        box(-.440, .055, top-.100, top, -.200, .200, 'knob_seat', .022); box(-.47, .02, .185, top-.095, -.19, .19, T, .01); [box(-.50, .04, .1625, .187, z-.012, z+.012, S, 0) for z in (-.15, .15)]
        for s in both():
            loft([[(x, top+y, z) for y, z in ((-.09, .185), (.040*k, .200), (.052*k, .235), (.030*k, .272), (-.09, .272))] for x, k in ((.050, .5), (-.02, 1), (-.36, 1), (-.43, .8))], 'knob_seat2'); q0, q1 = [(x, top+.0525, .235) for x in (-.03, -.36)]; cyl(q0, q1, .004, 'knob_stitch', seg=5)
            loft([[(*al(l, b), z) for b, z in ((.02, w-.055), (-.050*k, w-.030), (-.056*k, w), (-.020*k, w+.025), (.085, w+.020))] for l, k, w in ((.04, .5, .245), (.14, 1, .250), (.46, 1, .250), (.60, .5, .215), (.66, .1, .180))], 'knob_seat2')
            cyl((*al(.14, -.0565), .249), (*al(.46, -.0565), .249), .004, 'knob_stitch', seg=5); pass
        loft([[(*al(l, b), z) for b, z in ((0, -w), (0, w), (.075, w+.02), (.105, w-.03), (.105, -w+.03), (.075, -w-.02))] for l, w in ((-.02, .19), (.10, .205), (.46, .205), (.60, .185), (.665, .14))], 'knob_seat')
        loft([[(*al(l, b), z) for b, z in ((0+q, -w), (0+q, w), (.080-q, w-.01), (.080-q, -w+.01))] for l, w, q in ((.655, .105, .012), (.680, .130, 0), (.845, .125, 0), (.870, .10, .014))], 'knob_seat')
        for i in range(3): p = al(.16+i*.12, -.0015); box(p[0]-.002, p[0]+.002, p[1]-.002, p[1]+.002, -.175, .175, T, 0)
# the bench behind, the shelf under the rear window, the wells inside, side cards
for zc in (-.29, .29):
    loft([[(x, y, zc-.27) for x, y in ((-.90, .27), (-.90, .37), (-.93, .40), (-1.20, .365), (-1.22, .27))], [(x, y, zc+.27) for x, y in ((-.90, .27), (-.90, .37), (-.93, .40), (-1.20, .365), (-1.22, .27))]], 'knob_seat')
    loft([[(x, y, zc+z) for x, y in ((-1.16, .35), (-1.35, .80), (-1.375, .855), (-1.45, .865), (-1.47, .80), (-1.30, .30))] for z in (-.27, .27)], 'knob_seat')
    for z in (-.10, .10): flat([(-1.158, .36, zc+z-.004), (-1.158, .36, zc+z+.004), (-1.347, .80, zc+z+.004), (-1.347, .80, zc+z-.004)], 'knob_stitch')
box(-.92, -.88, .16, .30, -.60, .60, 'knob_mat', 0); box(-1.50, -1.48, .16, .876, -.76, .76, 'knob_seat', 0); box(-1.33, -1.10, .27, .37, -.03, .03, 'knob_seat', 0)      # the wall to the boot
# the shelf under the rear window, from the bench to the glass, two speakers in it
loft([[(x, y, z) for z, x in ((-.72, -1.42), (.72, -1.42), (.74, -1.48), (.40, -1.60), (-.40, -1.60), (-.74, -1.48))] for y in (.872, .888)], 'knob_seat2')
for z in (-.42, .42):
    with wall(-1.50, .888, z, 'y'): lathe([(.062, -.004), (.062, .005), (.052, .005), (.050, .002), (0, .002)], T, seg=14, cap=False)
for s in both():
    box(-1.62, DX0+.004, .16, .87, .60 if s else .60, .635, T, 0); box(-1.62, DX0, .86, .892, .62, .87, T, 0); box(.63, .92, .16, .86, .84, .87, T, 0); box(DX0-.02, DX0, .16, .89, .62, .90, T, 0)
with at(mirror=True): box(DX0, DX1, .20, .86, .868, .886, T, 0); box(-.30, .30, .520, .560, .800, .870, 'knob_seat2', .008); box(DX0, DX1, .845, .885, .845, .90, T, 0)
# --- underneath: what closes the wheel wells, the axles
for x in (AX, -AX): cyl((x, R, -.71), (x, R, .71), .035, D, seg=8)
for s in both():
    for c in (AX, -AX): box(c-.44, c+.44, .16, .80, .60, .62, D, 0); [box(x-.008, x+.008, .20, .78, .60, .90, D, 0) for x in (c-.435, c+.435)]
box(.92, 2.10, .16, .80, -.02, .02, D, 0)
# --- nose and tail: round lamps in the band, bars in the intake, plates, the lip, pipes, vents in the hood
for s in both():
    for z, x in ((.52, 2.379), (.67, 2.361)):
        with wall(x, .590, z, 'x'): lathe([(.057, -.03), (.057, .010), (.050, .016)], S, seg=18, cap=False); lathe([(.051, .010), (.036, .018), (0, .021)], 'HeadLamp', seg=16, cap=False)
    with wall(2.374, .335, .54, 'x'): box(-.05, .05, -.026, .026, -.04, .012, 'lamp_white', 0)
    band([(-2.385, .70), (-2.392, .34)], .40, .428, .005, 'decal_red'); cyl((-2.25, .22, .52), (-2.412, .22, .52), .036, S, seg=12); cyl((-2.40, .22, .52), (-2.4135, .22, .52), .028, D, seg=10)
    with at(1.42, .868, .28, rz=-3): box(-.17, .17, -.012, .004, -.065, .065, T, .004); [box(-.14+i*.07, -.11+i*.07, .003, .008, -.055, .055, D, 0) for i in range(5)]
    with on(empty('Sig_' + ('R' if s > 0 else 'L'))): band([(2.300, .845), (2.22, .908), (2.10, .942)], .545, .635, .005, 'SigLamp'); band([(-2.17, .940), (-2.29, .895), (-2.355, .820)], .670, .785, .005, 'SigLamp')
for y in (.305, .335, .365): box(2.30, 2.376, y-.005, y+.005, -.52, .52, D, 0)
plate_on(2.397, .462, 'x', 'KUBER', th=.38); plate_on(-2.402, .560, '-x', 'KUBER', th=.38)
# --- the lit sign on the roof
box(-.40, -.16, 1.436, 1.452, -.30, .30, T, .004); box(-.43, -.13, 1.450, 1.590, -.32, .32, SG, .018)
for n in ('FREE', 'HIRED'):      # (one of the two is shown: js/lalife.js)
    with on(empty('Sign_' + n)):
        for f, x in (('x', -.1300), ('-x', -.4300)):
            with wall(x, 1.520, 0, f): text('KUBER ' + n, .068, 'decal_black', .0015)
with on(empty('Wheel', (AX, R, .792))): car_wheel(R, .24, .245, 5, twin=True)
end('coupe')
