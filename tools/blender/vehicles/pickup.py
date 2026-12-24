# Kelo-1's pickup truck (js/trips.js pickupTruckModel): a compact regular-cab pickup at real size.
# blender -b --python tools/blender/vehicles/pickup.py  ->  assets/models/vehicles/pickup.glb
#
# Sizes (metres; the game draws 1.6 units a metre). 1995 Toyota regular-cab short-bed pickup (Edmunds spec page): length 4.43 m (174.4 in), width
# 1.69 m (66.5 in), height 1.54 m (60.8 in), wheelbase 2.62 m (103 in). Here: wheelbase 2.62 m (wheel pivots x +1.431 / -1.1875, PICKUP_DIM in
# js/trips.js), track 1.425 m, tyres 0.725 m across, 4.43 m bumper to bumper, 1.69 m wide (2.10 m over the mirrors), the hitch ball at x -2.41 m.
# Roof 1.64 m (10 cm over the Toyota) and seat cushion 0.55 m up, so adult Kelo (head about 1.03 m over the cushion) fits under it.
# What it is made of (looks: look.py; shapes est. from pictures): pressed panels with their joints (hood, wings, doors, a bed of its own behind a gap),
# rolled arches over dark wheel wells, windows in rubber, grille, lamps, chrome bumpers; underneath the frame, axles, springs, drive shaft, exhaust.
# The driver's place (left, est. from pictures): a bench seat, a 15 in wheel, clutch, brake and accelerator, a floor gear lever, the pull-out
# parking brake under the dash's left.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from truckkit import *

body = begin(); glass(0x9fb8cc, .32)
U = 1.6
FX, RX, WZ, WR = 2.29/U, -1.9/U, 1.14/U, .58/U      # wheel pivots and radius (PICKUP_DIM, js/trips.js)
HW, FB, RB, AY = .845, 2.20, -2.225, .37
XC, XW, BX0, BX1, ROOF, BELT = -.30, 1.00, -.335, -2.15, 1.64, 1.0
AR = .405      # the arches
P, B, S, D, C = 'paint_blue', 'trim_black', 'steel', 'frame_dark', 'chrome'
colour('paint_blue', 0x1d4ed8, .3, .32); colour('trim_black', 0x15171c, 0, .7); colour('bedliner', 0x2b2f36, 0, .95); colour('seat_cloth', 0x3b3f46, 0, .9); colour('door_trim', 0x30343a, 0, .8); colour('rim', 0xb8c0ca, .85, .3); colour('plate', 0xf3f4f6, 0, .5)
SAME['plate'] = 'bit_plate'; colour('bit_plate', 0xf3f4f6, 0, .5); SAME['black'] = B
zb = lambda y: HW - .036*((y-.70)/.33)**2                       # the body's side bulges out at the middle
zg = lambda y: .815 - .115*(y-BELT)/.6                          # the windows lean in
up = lambda q: (0, q.y-.62, q.z)
def arch(cx, x0, x1, more=()):
    """Stations along a panel with a wheel arch: (x, its lower edge)."""
    n = 10; A = [(cx + AR*math.cos(math.pi*(1-i/n)), WR + AR*math.sin(math.pi*i/n)) for i in range(n+1)]; return [(x, AY) for x in x0] + [(x, max(AY, y)) for x, y in A] + [(x, AY) for x in x1]

# --- The front: wings and hood in one skin with the joint between them
F = arch(FX, (XW+.004, XW+.012), (1.90, 1.98, 2.05, 2.10)); crest = lambda x: .985 - .075*((x-1)/1.1)**1.5 - (.035 if x > 2.09 else 0)
for s in both():
    G = []
    for x, y0 in F:
        c = crest(x); t = .030*max(0, (x-1.86)/.24)**2; e = lambda y: zb(y) - t
        G.append([(x, y0+(c-.03-y0)*k, e(y0+(c-.03-y0)*k)) for k in (0, .3, .6, .85, 1)] + [(x, c-.008, e(c)-.006), (x, c, e(c)-.030), (x, c+.002, .738), (x, c-.012, .734), (x, c-.012, .731), (x, c+.004, .727), (x, c+.016, .55), (x, c+.024, .30), (x, c+.026, 0)])
    cells(G, lambda i, j: B if j in (7, 8, 9) else P, up)
    # the pressed line along the hood, washer jets, the cowl's grille under the wipers
    look_sweep([Vector((x, crest(x)+.0145, .50 + .04*(2.1-x))) for x in (1.10, 1.4, 1.7, 2.0)], .009, P, 6); box(1.13, 1.15, crest(1.1)+.012, crest(1.1)+.026, .28, .31, B, 0)
box(.955, 1.012, .955, .992, -.775, .775, B, .004)
for i in range(16): z = -.7+i*.0933; box(.965, 1.0, .991, .997, z-.030, z+.030, D, 0)
# the front: lamps in their chrome frame, grille bars, the corner lamps, the badge, the apron
box(2.075, 2.115, .52, .895, -.80, .80, P, .012); box(2.08, 2.12, .38, .54, -.76, .76, B, .010)
box(2.112, 2.128, .635, .865, -.795, .795, B, .004)
for s in both():
    with wall(2.128, .752, .625, 'x'):
        box(-.135, .135, -.088, .088, -.004, .022, C, .006); box(-.120, .120, -.074, .074, .018, .028, 'lamp_white', .008)
        for i in range(4): quad(-.112+i*.056+.026, -.112+i*.056+.029, -.066, .066, .0292, 'bit_steel')
    box(2.055, 2.128, .665, .840, .775, .822, 'lamp_amber', .010)
    with wall(2.115, .590, .55, 'x'): box(-.10, .10, -.026, .026, -.004, .012, 'lamp_amber', .004)
    rail([(2.02, .33, .40), (2.17, .33, .40), (2.17, .36, .40), (2.10, .37, .40)], .012, S, .03)
for i in range(5): box(2.124, 2.142, .655+i*.043, .667+i*.043, -.485, .485, C if i in (0, 4) else 'paint_grey', 0)
for z in (-.485, .485): box(2.124, 2.142, .655, .839, z-.007, z+.007, C, 0)
for i in range(9): z = -.4+i*.1; box(2.123, 2.134, .66, .835, z-.004, z+.004, 'paint_grey', 0)
with wall(2.140, .745, 0, 'x'): lathe([(.0, -.006), (.045, -.006), (.045, .006), (.038, .010), (0, .012)], C, seg=16, cap=False)
def bumper(sec, m): loft([[(x + dx, y, z) for dx, y in q] for z, x, q in sec], m, b=0)
q = [(-.07, .40), (-.012, .40), (.0, .43), (.0, .52), (-.012, .55), (-.07, .55)]
bumper([(z, x, q) for z, x in ((-.862, 2.03), (-.845, 2.10), (-.78, 2.155), (-.60, 2.185), (0, 2.20), (.60, 2.185), (.78, 2.155), (.845, 2.10), (.862, 2.03))], C)
for s in both():
    box(1.90, 2.05, .405, .545, .835, .862, B, .008); box(1.98, 2.12, .44, .50, .38, .44, D, 0)
    with wall(2.193, .475, .42, 'x'): box(-.075, .075, -.028, .028, -.012, .004, B, 0)
with wall(2.20, .475, 0, 'x'): box(-.155, .155, -.058, .058, -.004, .006, 'bit_plate', 0); text('KELO 1', .06, 'decal_black', .0075)

# --- The doors, sills and the post behind them; the cab's back below the window. The driver's door is a part of its own, hinged at its front edge.
X = [-.300, -.240, -.232, .3, .985, .993, XW+.004]; Yr = [AY+.0, AY+.05, AY+.058, .55, .70, .85, .955, .985]; HINGE = (.985, .800)      # (the door's hinge line, x and out)
skin = lambda i: [(X[i], y, zb(y)) for y in Yr] + [(X[i], BELT, .820), (X[i], BELT+.004, .79)]
def door_leaf():
    """One door, its outside to +z: skin, window in its rubber, trim, handles, mirror."""
    cells([[p for p in skin(i)[2:]] for i in (2, 3, 4)], lambda i, j: P, up)
    cells([[(x, AY+.062, .785), (x, .60, .785), (x, .985, .785)] for x in (-.226, .975)], lambda i, j: 'door_trim', lambda q: (0, 0, -1))
    for x in (-.229, .980): box(x-.004, x+.004, AY+.062, .985, .786, .803, P, 0)                    # (its edges, between skin and trim)
    box(-.226, .975, AY+.058, AY+.064, .786, .803, P, 0)
    with wall(-.09, .915, zb(.915)): box(-.075, .075, -.026, .026, -.004, .004, B, .004); box(-.066, .066, -.006, .018, .002, .020, C, .006)
    with wall(-.09, .860, zb(.86)): lathe([(.011, -.003), (.011, .005), (0, .006)], C, seg=8, cap=False)
    box(-.215, .97, .628, .662, zb(.645)-.004, zb(.645)+.009, B, .004)
    # inside: armrest, winder, handle
    box(.05, .40, .755, .805, .715, .787, 'door_trim', .012); box(.44, .56, .74, .76, .765, .787, B, .003); cyl((.55, .70, .787), (.55, .70, .755), .016, C); rail([(.55, .70, .762), (.49, .73, .757), (.49, .73, .735)], .007, C, .01)
    W = [(.925, BELT), (.475, 1.552), (-.215, 1.552), (-.225, BELT)]; plate([(x, y, zg(y)-.022) for x, y in W], .006, 'glass')
    look_sweep([Vector((x, y, zg(y)-.012)) for x, y in W + W[:1]], .011, 'rubber', 5); cyl((.66, BELT, zg(BELT)-.02), (.66, 1.32, zg(1.32)-.02), .010, 'rubber', seg=5)
    # the mirror on its foot
    box(.78, .90, 1.015, 1.06, .80, .83, B, .010); cyl((.84, 1.04, .82), (.82, 1.10, .955), .016, B)
    loft([[(x, 1.14 + .085*k*a, .955 + b*.10) for a, b in ((-1, -.75), (-.8, -.95), (.8, -.95), (1, -.75), (1, .75), (.8, .92), (-.8, .92), (-1, .75))] for x, k in ((.80, 1), (.845, .97), (.875, .72))], B)
    with wall(.7995, 1.14, .955, '-x'): box(-.082, .082, -.070, .070, -.002, .002, 'mirror', 0)
for s in both():
    # round the door: the post's strip behind it, the sill's edge under it, the joint before it
    cells([skin(0), skin(1), skin(2)], lambda i, j: B if i == 1 else P, up); cells([skin(4), skin(5), skin(6)], lambda i, j: B if i == 0 else P, up)
    cells([skin(i)[:3] for i in (2, 3, 4)], lambda i, j: B if j == 1 else P, up)
    box(-.300, -.232, AY+.05, .985, .74, .786, D, 0); box(.985, XW+.004, AY+.05, .985, .74, .786, D, 0)      # the frame it shuts against
    box(XC+.02, XW+.01, AY-.015, AY+.05, .70, zb(AY)-.004, D, 0)                                   # the sill
    for x0, x1 in ((1.745, 2.02), (-.875, BX0-.02), (BX1+.02, -1.495)): box(x0, x1, .628, .662, zb(.645)-.004, zb(.645)+.009 - (.012 if x0 > 1.7 else 0), B, .004)
    # the posts and the roof's edge, the drip rail
    f = lambda x0, x1, y: [(x0, y, zg(y)-.052), (x1, y, zg(y)-.052), (x1, y, zg(y)), (x0, y, zg(y))]
    loft([f(.925, 1.005, .985), f(.700, .778, 1.27), f(.452, .530, 1.59)], P); loft([f(-.300, -.215, .985), f(-.300, -.200, 1.59)], P)
    loft([[(x, 1.548, zg(1.548)-.05), (x, 1.605, zg(1.605)-.05), (x, 1.605, zg(1.605)), (x, 1.548, zg(1.548))] for x in (-.29, .505)], P)
    look_sweep([Vector((x, y, zg(y)+.004)) for x, y in ((.985, 1.01), (.745, 1.31), (.505, 1.600), (-.29, 1.600), (-.302, 1.02))], .007, B, 5)
door_leaf()
with on(empty('door', (HINGE[0], 0, -HINGE[1]))):
    with at(-HINGE[0], 0, HINGE[1], mirror=True): door_leaf()
box(XC-.005, XC+.035, AY, 1.09, -.795, .795, P, .010); f = lambda y0, y1, z0, z1, m=P: prism([(z0(y0), y0), (z1(y0), y0), (z1(y1), y1), (z0(y1), y1)], XC-.005, XC+.035, m, 'x', 0)
f(1.46, 1.60, lambda y: -zg(y)+.004, lambda y: zg(y)-.004)
for s in both(): f(1.08, 1.47, lambda y: .60, lambda y: zg(y)-.004)
box(XC+.008, XC+.014, 1.08, 1.47, -.61, .61, 'glass', 0); look_sweep([Vector((XC-.006, y, z)) for y, z in ((1.085, -.605), (1.465, -.605), (1.465, .605), (1.085, .605), (1.085, -.605))], .010, 'rubber', 5)
with wall(XC-.005, 1.53, 0, '-x'): box(-.11, .11, -.022, .022, -.003, .012, 'lamp_red', .004)
# roof, windscreen, wipers
cells([[(x, 1.600 + h*(1-(abs(z)/.70)**2.6), z) for z in (-.70, -.66, -.58, -.40, -.15, .15, .40, .58, .66, .70)] for x, h in ((-.312, .0), (-.290, .022), (-.18, .036), (.10, .040), (.35, .034), (.49, .016), (.532, -.008))], lambda i, j: P, lambda q: (0, 1, 0))
box(-.28, .47, 1.560, 1.582, -.665, .665, 'console_grey', 0)
WS = [(.985, .985, -.765), (.985, .985, .765), (.500, 1.592, .650), (.500, 1.592, -.650)]; plate(WS, .006, 'glass'); look_sweep([Vector((x+.006, y+.004, z)) for x, y, z in WS + WS[:1]], .012, 'rubber', 5)
for z in (-.50, .16): cyl((1.0, .985, z), (1.0, 1.02, z), .014, B); rail([(1.0, 1.015, z), (.893, 1.122, z+.32)], .006, B); cyl((.965, 1.030, z+.06), (.855, 1.168, z+.44), .006, 'rubber')
rail([(1.10, .955, .70), (1.10, 1.02, .70), (1.02, 1.62, .705)], .003, B, .01, 4); ball(1.10, .985, .70, .014, B, 6)

# --- The bed: its own box behind a gap; sides with a rolled rail, ribbed floor, wheel tubs, the tailgate with its handle
K = arch(RX, (BX1, BX1+.05), (-.60, BX0-.008, BX0))
for s in both():
    G = [[(x, y0+(.95-y0)*k, zb(y0+(.95-y0)*k)) for k in (0, .3, .6, .85, 1)] + [(x, .985, .820), (x, 1.0, .800), (x, 1.0, .758), (x, .985, .745), (x, .60, .745)] for x, y0 in K]
    cells(G, lambda i, j: 'bedliner' if 5 < j < 7 or j == 8 else P, up)
    n = 8; T = [(RX + .40*math.cos(math.pi*(1-i/n)), .58 + .235*math.sin(math.pi*i/n)**.6) for i in range(n+1)]; prism(T, .52, .75, 'bedliner', b=.0)
    for x in (-.55, -1.95): box(x-.03, x+.03, .955, .990, .735, .750, D, 0); rail([(x-.02, .93, .750), (x-.02, .93, .715), (x+.02, .93, .715), (x+.02, .93, .750)], .006, S, .01, 5, 1)
    for x in (BX1-.0005,):
        with wall(x, .815, .775, '-x'):
            box(-.052, .052, -.135, .135, -.008, .010, B, .004); box(-.044, .044, .035, .125, .006, .020, 'lamp_red', .006); box(-.044, .044, -.045, .031, .006, .020, 'lamp_amber', .006); box(-.044, .044, -.125, -.049, .006, .020, 'lamp_white', .006)
    box(BX1-.004, BX1+.03, AY, .985, .745, .812, P, .006)
    # wheel wells, dark, and the rolled edges of the arches
    for cx, z0 in ((FX, .46), (RX, .46)):
        A = [(cx + (AR+.004)*math.cos(math.pi*i/12), WR + (AR+.004)*math.sin(math.pi*i/12)) for i in range(13)]
        cells([[(x, y, z0), (x, y, zb(max(y, .40))-.004)] for x, y in A], lambda i, j: B, lambda q, cx=cx: (cx-q.x, WR-q.y, 0))
        E = [(cx + math.cos(math.pi*i/16), WR + math.sin(math.pi*i/16), math.cos(math.pi*i/16), math.sin(math.pi*i/16)) for i in range(17)]
        loft([[(cx + (AR+dr)*c, WR + (AR+dr)*q, zb(WR + AR*q) + dz) for dr, dz in ((-.004, -.02), (-.004, .012), (.018, .012), (.040, -.004), (.040, -.02))] for _, _, c, q in E], P)
    box(FX-AR-.012, FX-AR+.002, .20, AY+.02, .64, .81, 'rubber', 0); box(RX-AR-.004, RX-AR+.010, .18, AY+.03, .62, .80, 'rubber', 0)      # mudflaps
box(BX1+.02, BX0, .555, .600, -.75, .75, 'bedliner', 0)
for i in range(9): z = -.44+i*.11; box(BX1+.05, BX0-.04, .598, .609, z-.022, z+.022, 'bedliner', 0)
box(BX0-.035, BX0, AY+.08, .985, -.752, .752, P, .006); box(BX0-.045, BX0+.004, .985, 1.003, -.76, .76, 'bedliner', .006)
box(BX1, BX1+.045, .575, .975, -.738, .738, P, .008); box(BX1-.002, BX1+.05, .972, .996, -.735, .735, 'bedliner', .006)
with wall(BX1, .765, 0, '-x'):
    for u0, u1, v0, v1 in ((-.62, .62, .075, .090), (-.62, .62, -.125, -.110), (-.62, -.605, -.11, .075), (.605, .62, -.11, .075)): box(u0, u1, v0, v1, -.004, .007, P, 0)
    box(-.10, .10, .115, .185, -.003, .004, B, .003); box(-.085, .085, .150, .178, .002, .018, C, .005); text('KELO 1', .10, 'decal_white', .003)
with at(mirror=True):
    with wall(-.62, .82, zb(.82)): quad(-.082, .082, -.070, .070, .0028, 'decal_black'); box(-.077, .077, -.065, .065, -.004, .0045, P, .001)
# the step bumper, plate, hitch
q = [(.075, .435), (.0, .435), (.0, .56), (.02, .575), (.075, .575)]
bumper([(z, x, q) for z, x in ((-.855, RB+.06), (-.80, RB+.012), (-.60, RB), (.60, RB), (.80, RB+.012), (.855, RB+.06))], C); box(RB+.012, RB+.07, .573, .582, -.62, .62, 'rubber', 0)
for z in (-.42, .42): box(RB+.06, BX1+.12, .40, .50, z-.03, z+.03, D, 0)
with wall(RB, .503, 0, '-x'): box(-.155, .155, -.056, .056, -.004, .006, 'bit_plate', 0); text('KELO 1', .06, 'decal_black', .0075)
HB = -3.86/U
box(RB-.13, RB+.30, .350, .425, -.0375, .0375, D, .006); box(HB-.035, RB-.10, .368, .408, -.030, .030, S, .006); cyl((HB, .40, 0), (HB, .445, 0), .014, C); ball(HB, .4625, 0, .028, C, 12); box(RB+.10, RB+.17, .33, .40, -.45, .45, D, .006)
empty('hitch', (HB, .4625, 0))

# --- Underneath: frame, axles on their springs, engine and gearbox, drive shaft, exhaust, tank, the spare wheel
for s in both():
    box(-2.13, 2.06, .265, .375, .385, .455, D, 0); leaf_z = .50
    for i in range(3): k = .56 - i*.14; box(RX-k, RX+k, .262-.012*i, .273-.012*i, leaf_z-.03, leaf_z+.03, S, 0)
    for x in (RX-.55, RX+.55): box(x-.03, x+.03, .25, .37, .44, .53, D, 0)
    box(RX-.05, RX+.05, .235, WR+.02, leaf_z-.04, leaf_z+.04, D, 0); cyl((RX+.10, .33, .56), (RX+.22, .62, .50), .024, B)
    plate([(FX-.20, .27, .42), (FX+.20, .27, .42), (FX+.04, .25, .64), (FX-.04, .25, .64)], .03, D); plate([(FX-.12, .47, .43), (FX+.12, .47, .43), (FX+.03, .46, .62), (FX-.03, .46, .62)], .024, D); box(FX-.14, FX+.14, .36, .50, .36, .46, D, 0)
    box(FX-.035, FX+.035, .235, .475, .60, .65, S, .006); cyl((FX, WR, .60), (FX, WR, .705), .045, S); lathe([(.12, .615), (.12, .635), (.03, .645)], S, x=FX, y=WR, seg=16)
    box(-.25, .95, .345, .388, .44, .72, D, 0)
for x in (-1.95, -.72, .45, FX+.36): box(x-.04, x+.04, .275, .365, -.40, .40, D, 0)
cyl((RX, WR, -.70), (RX, WR, .70), .042, D); ball(RX, WR, 0, .125, D, 10); box(FX-.35, FX+.35, .30, .62, -.24, .24, D, .03); lathe([(.17, FX-.33), (.12, FX-.62), (.09, FX-1.02), (.04, FX-1.06)], D, 'x', 0, .36, 0, 12); cyl((FX-1.05, .36, 0), (RX+.10, WR, 0), .035, S)
look_sweep([Vector(p) for p in ((FX-.2, .31, -.27), (.7, .235, -.27), (.2, .235, -.27), (-.6, .235, -.24), (-1.0, .24, -.24), (RX-.02, .235, -.22), (RX-.30, .30, -.30), (-1.75, .25, -.56), (-2.08, .27, -.62))], .024, 'exhaust_steel', 8); lathe([(.024, -.25), (.075, -.23), (.075, .25), (.024, .27)], 'exhaust_steel', 'x', -.30, .237, -.25, 14)
box(-.65, .25, .225, .345, .12, .39, B, .03); lathe([(.10, .395), (.10, .455), (.30, .45), (.335, .42), (.335, .36), (.30, .33), (.10, .33)], B, 'y', -1.72, -.075, 0, 18); lathe([(0, .40), (.10, .40)], S, 'y', -1.72, -.075, 0, 10, cap=False); cyl((-1.72, .32, 0), (-1.72, .56, 0), .012, S)

# --- Inside: floor, tunnel, bench, dash with its cluster, vents, radio and glove box, the controls
FLOOR, CUSH = .41, .55
HX, HY, HZ = .25 - .1, CUSH + .1, -.5/U
box(XC+.03, XW-.03, FLOOR-.03, FLOOR, -.79, .79, 'rubber', 0); box(XW-.045, XW+.0, FLOOR-.03, .97, -.79, .79, D, 0); plate([(.90, FLOOR-.005, -.78), (.90, FLOOR-.005, .78), (.965, .56, .78), (.965, .56, -.78)], .012, 'rubber')
prism([(-.12+.02, FLOOR-.002), (.14, FLOOR-.002), (.10, FLOOR+.10), (-.06, FLOOR+.10)], .36, .955, 'rubber', 'x', .02)
with tag('seat'):
    box(.05, .52, FLOOR+.035, CUSH-.012, -.68, .68, 'seat_cloth', .03, 2)
    for z0, z1 in ((-.67, -.10), (-.09, .67)):
        box(.06, .50, CUSH-.05, CUSH, z0, z1, 'seat_cloth', .022, 2)
        with at(.10, CUSH-.02, 0, rz=8): box(-.13, -.01, .0, .56, z0, z1, 'seat_cloth', .035, 2); [box(-.02, .004, .06, .50, a, b, 'seat_cloth', .012) for a, b in ((z0+.05, (z0+z1)/2-.01), ((z0+z1)/2+.01, z1-.05))]
box(.08, .48, FLOOR-.004, FLOOR+.045, -.62, .62, D, 0)
for z in (-.52, -.12, .52): box(.095, .125, CUSH-.004, CUSH+.05, z-.012, z+.012, 'knob_red' if z == -.12 else 'bit_black', 0)
q = [(.975, .955), (.80, .985), (.70, .965), (.665, .92), (.69, .84), (.80, .78), (.975, .77)]
with tag('dash'):
    prism(q, -.78, .78, 'console_grey', b=.012)
    prism([(.70, .955), (.665, .965), (.655, 1.05), (.685, 1.085), (.84, 1.06), (.92, .97)], HZ-.21, HZ+.21, 'console_grey', b=.012)
with at(.6585, 1.012, HZ, rz=-6), wall(0, 0, 0, '-x'):
    box(-.18, .18, -.040, .048, -.004, .003, B, 0)
    for u, r in ((-.085, .036), (.085, .036), (0, .022), (-.145, .018), (.145, .018)):
        lathe([(r, .002), (r, .005), (r*.86, .006)], 'bit_steel', x=u, y=.004, seg=12, cap=False); flat([(u-.003, .0, .0065), (u+.003, .0, .0065), (u-r*.5+.002, r*.6+.004, .0065), (u-r*.5-.002, r*.6+.002, .0065)], 'decal_red')
with at(.678, .88, 0, rz=17), wall(0, 0, 0, '-x'):
    box(-.09, .09, -.012, .036, -.006, .006, B, .003); quad(-.05, .05, .002, .026, .0065, 'screen'); [lathe([(.012, .004), (.011, .018), (0, .018)], 'bit_black', x=u, y=.012, seg=8, cap=False) for u in (-.074, .074)]
    for v in (-.032,): [box(u-.014, u+.014, v-.009, v+.009, -.002, .010, 'bit_black', 0) for u in (-.06, -.02, .02, .06)]
with at(.668, .93, 0, rz=-12):
    for z in (-.66, .02, .66):
        with wall(-.004, .012, z, '-x'): box(-.062, .062, -.022, .022, -.008, .004, B, 0); [quad(-.055, .055, v-.003, v+.003, .0055, 'bit_steel') for v in (-.011, 0, .011)]
with at(.685, .865, .46, rz=17), wall(0, 0, 0, '-x'): box(-.15, .15, -.045, .035, -.006, .004, 'console_grey', .004); box(-.03, .03, .012, .026, .002, .012, 'bit_black', 0)
A = math.radians(30); SWX, SWY, R_ = HX + .45, HY + .43, .19
sw = empty('ctl_steering', (SWX, SWY, HZ), rz=-A)
with on(sw): steering(R_, .015, spokes=(90, 210, 330), column=.06); lathe([(.046, .05), (.046, .20), (.03, .24), (0, .24)], B, 'x', seg=12); cyl((.09, -.02, -.02), (.05, .03, -.15), .007, 'bit_black'); cyl((.09, -.02, .02), (.05, .03, .15), .007, 'bit_black')
for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_' + nm, (0, R_*math.sin(math.radians(a)), R_*math.cos(math.radians(a))), parent=sw)
for nm, z, w in (('clutch', HZ-.14, .07), ('brake', HZ, .08), ('throttle', HZ+.15, .05)):
    e = empty('ctl_pedal_' + nm, (.92, .84, z))
    with on(e):
        cyl((.0, .0, -.02), (0, 0, .02), .014, S); rail([(0, 0, 0), (.0, -.16, 0), (-.03, -.33, 0)], .009, S, .06, 5)
        with at(-.04, -.34, 0, rz=20): box(-.006, .012, -.042, .042, -w/2, w/2, 'rubber', .005); [box(-.010, -.004, -.03+i*.02-.004, -.03+i*.02+.004, -w*.42, w*.42, 'rubber', 0) for i in range(4)]
    empty('mark_pedal_' + nm, (-.04, -.34, 0), parent=e)
    box(.905, .96, .845, .875, z-.024, z+.024, D, 0)
sh = empty('ctl_shift', (.55, FLOOR+.1, 0))
with on(sh): lathe([(.055, -.012), (.050, .012), (.030, .045), (.012, .075)], 'rubber', 'y', seg=10, cap=False); rail([(0, .0, 0), (-.01, .16, 0), (-.06, .32, 0)], .009, S, .1, 6); ball(-.06, .34, 0, .026, 'bit_black', 10, 1.15)
empty('mark_shift_grip', (-.06, .34, 0), parent=sh)
pb = empty('ctl_parkbrake', (.77, .82, HZ-.25))
with on(pb): cyl((-.02, 0, 0), (.06, .0, 0), .008, S); box(-.045, -.015, -.012, .012, -.05, .05, 'bit_black', .006)
empty('mark_parkbrake_grip', (-.03, 0, 0), parent=pb)
cyl((.462, 1.566, 0), (.472, 1.525, 0), .007, B); box(.462, .482, 1.480, 1.540, -.105, .105, B, .008); box(.459, .463, 1.486, 1.534, -.097, .097, 'mirror', 0)
for z in (-.34, .34): box(.36, .475, 1.546, 1.560, z-.19, z+.19, 'console_grey', .004)
rail([(.845, 1.13, -(zg(1.13)-.04)), (.80, 1.17, -(HW-.13)), (.64, 1.38, -(HW-.13)), (.635, 1.41, -(zg(1.41)-.03))], .012, B, .03)
empty('mark_hpoint', (HX, HY, HZ)); empty('mark_eye', (HX+.07, HY+.72, HZ)); empty('mark_floor_heel', (HX+.55, FLOOR, HZ)); empty('mark_grab_L', (.72, 1.275, -(HW-.13))); empty('mark_door_L', (XC+.22, .92, -(HW+.03)))
for nm, x, z in (('wheel_FL', FX, -WZ), ('wheel_FR', FX, WZ), ('wheel_RL', RX, -WZ), ('wheel_RR', RX, WZ)):
    with on(empty(nm, (x, WR, z))), at(mirror=z < 0): tyre_ring(WR, .205, .205, 24, bars=28); rim_face(.205, .205, 0, False, 20, 6, 'rim', 8)
empty('seat', (.4/U, (.88 - .3)/U, -.5/U))
apart('wheel and dash', 'wheel', 'dash'); apart('wheel and seat', 'wheel', 'seat'); apart('dash and seat', 'dash', 'seat')
finish('pickup', share=True)
