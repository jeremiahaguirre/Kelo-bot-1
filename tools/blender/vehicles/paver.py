# The tracked asphalt paver (js/roadworks.js rwPaverModel, PAVER_DIM), a Cat AP555.
# blender -b --python tools/blender/vehicles/paver.py  ->  assets/models/vehicles/paver.glb
#
# Sizes (metres; 1.6 units a metre). Cat AP555 (dealer spec sheets: Peterson Cat, Hawthorne Cat, Foley): 5.9 m long
# paving, 3.2 m high, 2.59 m wide for transport, truck entry 0.567 m, 2.55 m basic screed. Shared with the drawn
# model (PAVER_DIM): the hopper (1.0-2.65 m, floor at the truck entry height), the tracks (2.6 m, est.), the tractor,
# the operator deck 1.55 m up (est.) with two seats (cushions 2.0 m) under the canopy (3.2 m), the auger (x -1.95)
# and the screed (x -2.45), its walkway at the back. The auger and the screed are their drawn parts' own nodes
# (the game turns the auger and floats the screed).
# The operator's station (est. from pictures): the left seat's console with a 14 in. steering wheel (ctl_steering),
# the propel lever (ctl_propel), the throttle dial (ctl_throttle) and the screed lift lever (ctl_screed); two steps
# behind the left track up to the deck, a grab handle on the canopy's rear post.
# What it is made of (looks: look.py; shapes est. from the maker's pictures): the hopper with its two slat conveyors, hinged wings and their rams,
# the push rollers on their beam; smooth belt tracks round a drive wheel, an idler and four road wheels; the hood with its doors, radiator grille and
# exhaust; the conveyor tunnel and chain case that carry the augers; the tow arms with the lift rams, the screed with its end gates, depth
# cranks and the crew's walkway (it rides on the screed).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

body = begin()
U = 1.6
FRONT, REAR, HW, ROOF = 2.75, -3.15, 1.275, 3.2
HX0, HX1, HY = 1.0, 2.65, 0.567
TX, TL, TH, TW, TZ = 0.05, 2.6, 0.62, 0.4, 0.95
DX0, DX1, DECK, CUSH, SX, SZ = -0.75, -1.95, 1.55, 2.0, -1.35, -0.75
AX, SCX = -1.95, -2.45
Y, D, B, S = 'paint_yellow', 'frame_dark', 'black', 'steel'

# --- The tracks: belt, drive wheel at the back, idler in front, road wheels in their bogies, the frame that holds them
for s in both():
    R0, R1 = TH/2 - .048, TH/2 - .075; xb, xf = TX - TL/2 + TH/2, TX + TL/2 - TH/2 + .02
    belt(TZ, TW, [(xb, R0+.048, R0), (xb+.42, .048+.125, .125), (xf-.42, .048+.125, .125), (xf, R1+.048, R1)], .035, 'track_rubber', .24, 'rubber')
    drumwheel(xb, R0+.048, TZ, R0, TW*.8, D, S, 1, 6); drumwheel(xf, R1+.048, TZ, R1, TW*.8, D, S, 1, 5)
    for i in range(4): drumwheel(xb + .47 + i*.34, .048+.125, TZ, .125, TW*.8, D, S, 1, 5)
    prism([(xb-.02, .30), (xb+.32, .40), (xf-.28, .40), (xf, .27), (xf-.05, .18), (xb+.2, .20)], TZ-.09, TZ+.02, D); box(xb-.05, xf+.02, .34, .46, .55, TZ-.05, D)
    for i in (0, 2): cx = xb + .64 + i*.34; prism([(cx-.21, .14), (cx+.21, .14), (cx+.08, .33), (cx-.08, .33)], TZ+.14, TZ+.175, D, b=.006)
    for i in range(4): cyl((xb+.47+i*.34, .173, TZ-.02), (xb+.47+i*.34, .173, TZ+.17), .03, S)
    prism([(xb+.38, .28), (xf-.4, .28), (xf-.4, .36), (xb+.38, .36)], TZ+.0, TZ+.17, D)

# --- The hopper: floor, two slat conveyors with their chains, the covered middle, the wings on their hinges, the front apron with its rubber lip
hx, hl = (HX0 + HX1)/2, HX1 - HX0
box(HX0, HX1, HY-.075, HY+.045, -1.25, 1.25, D, .01); box(HX0-.35, HX0+.01, HY-.07, HY+.045, -.6, .6, D, 0)
for s in both():
    box(HX0-.3, HX1-.12, HY+.044, HY+.052, .07, .58, 'wear_steel', 0)
    for i in range(10): x = HX0 - .22 + i*.176; box(x, x+.04, HY+.05, HY+.078, .10, .55, S, 0)
    for z in (.115, .535): box(HX0-.3, HX1-.13, HY+.05, HY+.066, z-.018, z+.018, 'chain', 0)
    # the slope from the conveyor out to the hinge, the hinge tube
    prism([(.60, HY+.045), (1.235, HY+.045), (1.235, HY+.10)], HX0+.02, HX1-.04, Y, 'x', 0); cyl((HX0+.02, HY+.05, 1.235), (HX1-.04, HY+.05, 1.235), .028, S)
    with at(hx, HY+.3, HW+.1, rx=math.degrees(.45)):
        box(-hl/2, hl/2, -.33, .34, -.03, -.008, Y, 0); box(-hl/2, hl/2, .30, .35, -.03, .03, Y, .008); box(-hl/2, hl/2, -.35, -.30, -.03, .022, Y, .006)
        for u in (-hl/2+.02, -hl/6, hl/6, hl/2-.02): box(u-.018, u+.018, -.32, .32, -.010, .028, Y, .004)
        with at(hl/2-.42, .02, -.007): stripes(.42, .16, 5)
        with at(-.28, .0, -.007): sign(.10)
        for u in (-.7, .0, .7): bolts([(u, .325)], .010, S, .034)
    ram((1.18, HY-.03, .62), (1.18, HY+.06, 1.26), .032, .6)
    # push roller in its fork on the beam
    cyl((FRONT-.11, .55, .60), (FRONT-.11, .55, .90), .11, D, seg=16); cyl((FRONT-.11, .55, .575), (FRONT-.11, .55, .925), .03, S)
    for z in (.585, .915): prism([(2.46, .47), (FRONT-.10, .505), (FRONT-.075, .55), (FRONT-.10, .595), (2.46, .60)], z-.010, z+.010, D, b=0)
box(2.42, 2.53, .455, .60, -1.12, 1.12, D, .012); cyl((2.47, .528, -.09), (2.47, .40, -.09), .05, S)
box(HX0-.3, HX1-.12, HY+.045, HY+.15, -.045, .045, Y, .02)
box(HX1-.012, HX1+.012, HY-.025, HY+.36, -1.25, 1.25, Y, 0); box(HX1-.03, HX1+.03, HY+.335, HY+.37, -1.25, 1.25, Y, .008); box(HX1-.004, HX1+.008, HY+.36, HY+.425, -1.23, 1.23, 'rubber', 0)
for z in (-1.2, -.62, 0, .62, 1.2): box(HX1+.010, HX1+.03, HY-.02, HY+.34, z-.02, z+.02, Y, .004)
with wall(HX1+.0125, HY+.17, -.9, 'x'): sign(.10)
with wall(HX1+.0125, HY+.17, .33, 'x'): info(.2, .11)

# --- The tractor: the chassis between the tracks, the hood with its doors, the radiator behind its screen, the tunnel the conveyors run through
W = 1.132
box(-.72, .97, .64, 1.02, -W, W, D, .015); box(-1.74, -.70, .46, 1.12, -.60, .60, D, .02); box(-.72, 1.0, .36, .66, -.62, .62, D, .01)
for s in both(): box(.955, .995, .60, 1.30, .60, W+.018, D, .006); box(.94, 1.0, 1.16, 1.30, -.0, .62, D, .006)
box(.93, .975, .66, 1.18, -.6, .6, B, 0)
for i in range(5): box(.965, .985, .82, 1.17, -.58+i*.235, -.58+i*.235+.2, 'rubber', 0)      # the rubber curtain
hood = [(-.752, 1.00), (-.752, 1.98), (-.70, 2.05), (.50, 2.05), (.62, 2.02), (.985, 1.62), (.99, 1.02)]
loft([[(x, y, z) for x, y in q] for z, q in ((-W, [(a, b if b < 1.9 else b-.045) for a, b in hood]), (-W+.06, hood), (W-.06, hood), (W, [(a, b if b < 1.9 else b-.045) for a, b in hood]))], Y)
for s in both():
    with wall(-.36, 1.51, W): door(.66, .80, Y); louvre(.42, .26, 6, D)
    with wall(.29, 1.51, W): door(.56, .80, Y); 
    with wall(.29, 1.66, W+.0145): text('KELO', .115)
    with wall(.29, 1.42, W+.0145): sign(.085)
    with wall(.29, 1.27, W+.0145): info(.16, .08)
    with wall(.79, 1.33, W): door(.30, .48, Y, hinge=0)
    with wall(-.0, .84, W): bolts([(-.6, .1), (-.6, -.1), (-.2, .1), (-.2, -.1), (.2, .1), (.2, -.1), (.7, .1), (.7, -.1)], .015)
# (the radiator screen lies in the slope of the hood)
with at(.8025, 1.82, 0, rz=-math.degrees(math.atan2(.40, .365))):
    with wall(0, 0, 0, 'y'): mesh_grille(.40, 1.5, 6, 12, B)
    for z in (-.8, .8): box(-.23, .23, -.004, .014, z-.03, z+.03, D, .004)
    for z in (-.95, .95):
        with at(-.02, .0, z, rz=0): box(-.05, .05, -.004, .05, -.09, .09, B, .010); box(.045, .055, .006, .042, -.075, .075, 'lamp_white', 0)
for z0, z1 in ((-.72, -.06), (.06, .56)):
    with wall(-.26, 2.05, (z0+z1)/2, 'y'): louvre(.52, (z1-z0), 8, D)
box(.16, .17, 2.049, 2.052, -W+.07, W-.07, B, 0)
rail([(.30, 2.045, -.30), (.30, 2.10, -.30), (.30, 2.10, .10), (.30, 2.045, .10)], .012, B, .03)
lathe([(.0, 0), (.055, 0), (.055, .035), (.045, .045), (0, .045)], B, 'y', .42, 2.045, -.72, 14)     # the filler cap
exhaust(.5, 2.045, .75, .90, .062, 'exhaust_steel'); 
box(-.754, -.748, 1.18, 1.72, -.36, .95, B, 0)
with wall(-.752, 1.45, .32, '-x'): louvre(1.1, .46, 9, D)

# --- The platform: chequer deck on its brackets, kick plates, rails, the canopy on four posts with its work lamps
dx, dl = (DX0 + DX1)/2, DX0 - DX1; PZ = HW - .1
box(DX1, DX0, DECK-.10, DECK-.006, -HW, HW, D, .008); box(DX1+.02, DX0-.01, DECK-.008, DECK, -HW+.02, HW-.02, S, 0)
for i in range(6):
    for j in range(12): x, z = DX1+.10+i*.19, -HW+.12+j*.21; a = .035 if (i+j) % 2 else -.03; flat([(x-.03, DECK+.0014, z-a-.006), (x-.03, DECK+.0014, z-a+.006), (x+.03, DECK+.0014, z+a+.006), (x+.03, DECK+.0014, z+a-.006)], 'bit_tread')
for x in (-1.62, -1.02):
    prism([(-HW+.03, DECK-.095), (HW-.03, DECK-.095), (HW-.03, DECK-.14), (.58, DECK-.46), (-.58, DECK-.46), (-HW+.03, DECK-.14)], x-.02, x+.02, D, 'x', .004)
for s in both():
    box(DX1+.02, DX0-.02, DECK-.004, DECK+.09, HW-.022, HW-.012, Y, 0) if s > 0 else (box(DX1+.02, -1.38, DECK-.004, DECK+.09, HW-.022, HW-.012, Y, 0), box(-.86, DX0-.02, DECK-.004, DECK+.09, HW-.022, HW-.012, Y, 0))
    for x in (DX0-.05, DX1+.05):
        box(x-.04, x+.04, DECK-.02, ROOF-.09, PZ-.04, PZ+.04, D, .012); box(x-.049, x+.049, DECK-.002, DECK+.014, PZ-.07, PZ+.07, D, 0)
    for h in (.95, .50): rail([(-1.38, DECK+h, PZ), (DX1+.05, DECK+h, PZ)] if s < 0 else [(DX0-.05, DECK+h, PZ), (DX1+.05, DECK+h, PZ)], .019, Y)
    if s < 0: rail([(-1.38, DECK+.95, PZ), (-1.38, DECK+.0, PZ)], .019, Y); hose([(-1.395, DECK+.9, PZ+.012), (-1.40, DECK+.6, PZ+.014), (-1.395, DECK+.35, PZ+.012)], .007, 'chain', 5, 4)
# (at the back of the deck a rail between the posts, above the screed)
rail([(DX1+.05, DECK+.95, -PZ+.02), (DX1+.05, DECK+.95, PZ-.02)], .019, Y); rail([(DX1+.05, DECK+.5, -PZ+.02), (DX1+.05, DECK+.5, PZ-.02)], .016, Y); cyl((DX1+.05, DECK, 0), (DX1+.05, DECK+.95, 0), .019, Y)
cx0, cx1 = dx - dl/2 - .2, dx + dl/2 + .2
loft([[(cx0+i, ROOF-.10+h, -HW+i), (cx1-i, ROOF-.10+h, -HW+i), (cx1-i, ROOF-.10+h, HW-i), (cx0+i, ROOF-.10+h, HW-i)] for i, h in ((.0, .0), (.0, .055), (.03, .085), (.16, .10))], Y)
for x in (cx0+.2, dx, cx1-.2): box(x-.03, x+.03, ROOF-.135, ROOF-.095, -HW+.03, HW-.03, D, .006)
for s in both():
    box(cx0+.03, cx1-.03, ROOF-.135, ROOF-.095, PZ-.03, PZ+.03, D, .006)
    with wall(cx1-.02, ROOF-.15, .82, 'x'): lamp(.17, .09, .05)
    with wall(cx0+.07, ROOF-.15, .82, '-x'): lamp(.17, .09, .05)
    box(cx1-.10, cx1-.02, ROOF-.15, ROOF-.10, .79, .85, B, .004); box(cx0+.05, cx0+.13, ROOF-.15, ROOF-.10, .79, .85, B, .004)
    mirror([(DX0-.05, 2.62, PZ+.02), (DX0+.07, 2.62, PZ+.045), (DX0+.07, 2.52, PZ+.045)], .11, .20)
extinguisher(DX1+.20, DECK+.0, 1.02); box(DX1+.12, DX1+.28, DECK+.18, DECK+.26, 1.08, 1.14, B, .004)
box(-1.08, -.78, DECK, DECK+.42, .35, 1.02, 'console_grey', .02)                      # the tool box by the other seat
with wall(-1.08, DECK+.22, .69, '-x'): door(.56, .3, 'console_grey', hinge=0)

# --- Two seats; the console in front of the left one with a recess for his knees, its panel, screen, levers
seat(SX, CUSH, SZ, 'seat', base=DECK-CUSH); seat(SX, CUSH, -SZ, 'seat_passenger', base=DECK-CUSH)
CX = SX + .55
with at(0, 0, SZ):
    with tag('console'):
        prism([(CX-.20, DECK+.60), (CX-.185, DECK+.71), (CX-.15, DECK+.75), (CX+.17, DECK+.75), (CX+.20, DECK+.70), (CX+.20, DECK+.58), (CX-.16, DECK+.58)], -.35, .35, 'console_grey', b=.012)
        prism([(CX+.08, DECK), (CX+.20, DECK), (CX+.20, DECK+.6), (CX+.02, DECK+.6)], -.33, .33, 'console_grey', b=.012)
    for i in range(6): box(CX+.038, CX+.062, DECK+.749, DECK+.762, -.212+i*.055, -.188+i*.055, ('knob_red', 'lever_yellow', 'bit_green', 'bit_black', 'bit_black', 'bit_black')[i], 0)
    with wall(CX+.05, DECK+.75, .17, 'y'): box(-.10, .10, -.06, .06, -.002, .004, 'screen', 0)
    for u in (-.06, 0, .06): lathe([(.024, 0), (.024, .008), (.019, .009)], S, 'y', CX+.05, DECK+.752, .17+u, 12); 
    lathe([(0, 0), (.026, 0), (.026, .012), (.03, .014), (.03, .034), (.02, .040), (0, .040)], 'knob_red', 'y', CX-.09, DECK+.749, -.02, 12)     # emergency stop
    box(CX-.225, CX-.20, DECK+.55, DECK+.69, -.28, -.08, B, .006); box(CX-.228, CX-.222, DECK+.563, DECK+.677, -.268, -.092, 'screen', 0); box(CX-.21, CX-.18, DECK+.60, DECK+.65, -.21, -.15, B, 0)
HXp, HYp = SX - .1, CUSH + .1
A = math.radians(50)
SWX, SWY, WRIM = HXp + .45, HYp + .38, .178
sw = empty('ctl_steering', (SWX, SWY, SZ), rz=-A)
with on(sw): steering(WRIM, .015, column=.2)
for nm, ang in (('grip_L', 150), ('grip_R', 30)): empty('mark_' + nm, (0, WRIM*math.sin(math.radians(ang)), WRIM*math.cos(math.radians(ang))), parent=sw)
for nm, z, col in (('propel', SZ + .27, B), ('screed', SZ - .27, 'lever_yellow')):
    lv = empty('ctl_' + nm, (CX - .05, DECK + .75, z))
    with on(lv): lever(.12, (-.03, 0), 'bit_black' if col == B else col)
    empty('mark_%s_grip' % nm, (-.03, .14, 0), parent=lv)
with on(empty('ctl_throttle', (CX - .12, DECK + .75, SZ + .15))): lathe([(0, -.002), (.036, -.002), (.036, .004), (.030, .006), (.028, .026), (0, .028)], 'bit_black', 'y', seg=12); box(-.03, 0, .026, .031, -.003, .003, 'decal_white', 0)

# --- Two open steps on their stringers, left side, up to the deck; the grab handle on the canopy's rear post
# (in front of the seat, where the way in is, and out from the deck's edge: under it he went up through the deck, BUG-541)
XS, Z = -1.12, -(HW + .08)
for y in (.45, .82, 1.19): step(XS, y, Z, .37, .20)
for x in (XS-.196, XS+.196): prism([(Z-.02, .41), (Z+.09, .41), (Z+.09, DECK-.02), (Z+.05, DECK-.02)], x-.006, x+.006, D, 'x', 0)
rail([(DX0-.05, DECK+.25, -(HW-.13)), (DX0-.10, DECK+.25, -(HW+.02)), (DX0-.10, DECK+1.15, -(HW+.02)), (DX0-.05, DECK+1.15, -(HW-.13))], .018, B, .05)

# --- The augers: two screws of opposite hand on one shaft, driven by the chain case in the middle
with on(empty('auger', (AX, .3, 0), rx=math.pi/2)):
    cyl((0, -HW+.01, 0), (0, HW-.01, 0), .042, S, seg=12)
    for s in (-1, 1):
        n = 30; P, L = .29, HW - .11; R = []
        for i in range(n+1):
            a = 2*math.pi*L/P*i/n; y = s*(.09 + L*i/n); c, q = math.cos(a), s*math.sin(a) * -1
            R.append([(.035*c, y-.010, .035*q), (.165*c, y-.007, .165*q), (.165*c, y+.007, .165*q), (.035*c, y+.010, .035*q)])
        loft(R, 'auger_steel')
        cyl((0, s*.07, 0), (0, s*.095, 0), .07, S)
prism([(AX-.065, .16), (AX+.075, .16), (AX+.10, .30), (AX+.26, .92), (AX+.02, .92), (AX-.065, .30)], -.065, .065, D, b=.012)
box(AX+.0, -1.70, .80, 1.02, -.16, .16, D, .012)
box(-1.73, -1.715, .52, .85, -.52, .52, 'wear_steel', 0)                                 # the deflector plate behind the conveyors

# --- The tow arms from their pins on the chassis back to the screed, the rams that lift it
for s in both():
    x0, y0, x1, y1 = -.52, .83, SCX + .25, .45
    prism([(x0+.12, y0+.035), (x0+.10, y0-.055), (x0-.5, y0-.18), (x1, y1-.07), (x1-.05, y1+.05), (x0-.6, y0-.055), (x0-.05, y0+.055)], 1.172, 1.222, Y, b=.008)
    cyl((x0+.03, y0-.005, 1.08), (x0+.03, y0-.005, 1.235), .034, S); box(x0-.04, x0+.10, y0-.08, y0+.07, W-.02, 1.172, D, .006)
    ram((-1.86, DECK-.13, 1.13), (-1.93, .545, 1.13), .036, .5); cyl((-1.93, .545, 1.10), (-1.93, .545, 1.19), .022, S)
    hose([(-1.84, 1.25, 1.09), (-1.80, .98, 1.02), (-1.72, .92, .8), (-1.66, 1.0, .58)], .012)

# --- The screed: plate, frame with its covers, end gates, depth cranks, the crew's boxes and the walkway
with on(empty('screed', (SCX, .28, 0))):
    box(-.325, .325, -.28, -.225, -HW, HW, S, .006); box(-.28, .28, -.235, -.05, -HW+.01, HW-.01, D, .01)
    prism([(-.30, -.08), (-.30, .16), (-.24, .222), (.16, .222), (.30, .06), (.30, -.08)], -HW, HW, Y, b=.012)
    for s in both():
        for z in (.34, .92):
            with wall(-.30, .04, z, '-x'): door(.50, .19, Y, hinge=0)
        with wall(-.02, .2225, .62, 'y'): door(.30, 1.0, Y, hinge=0, t=.006)
        # end gate with its shoe, spring rod and handle
        prism([(-.35, -.28), (.35, -.28), (.35, .20), (.27, .29), (-.27, .29), (-.35, .20)], HW, HW+.022, Y, b=.004); box(-.35, .35, -.28, -.245, HW-.005, HW+.04, 'wear_steel', .006)
        with wall(0, .06, HW+.0225): sign(.09)
        with wall(.2, .06, HW+.0225): bolts([(0, .08), (0, -.08), (-.40, .08), (-.40, -.08)], .014)
        # depth crank: a threaded post through its nut with a turning handle
        cyl((.12, .20, HW-.14), (.12, .52, HW-.14), .018, S); box(.08, .16, .21, .27, HW-.18, HW-.10, D, .006); rail([(.12, .51, HW-.14), (.03, .51, HW-.14), (.03, .58, HW-.14)], .011, B, .02, 6)
        # the crew's control box on its post
        cyl((-.16, .20, HW-.16), (-.16, .50, HW-.16), .016, B); 
        with at(-.16, .55, HW-.16, rz=25): box(-.05, .05, -.07, .07, -.11, .11, 'console_grey', .012); box(-.054, -.049, -.02, .05, -.09, .01, 'screen', 0); [cyl((-.049, -.045, -.08+i*.04), (-.060, -.045, -.08+i*.04), .010, ('knob_red', 'lever_yellow', 'bit_black', 'bit_black')[i], seg=8) for i in range(4)]
        # walkway brackets
        box(-.52, -.29, -.02, .235, HW-.30, HW-.275, D, .004)
    box(REAR-SCX, REAR-SCX+.40, .232, .272, -HW, HW, D, .006); box(REAR-SCX, REAR-SCX+.012, .232, .31, -HW, HW, Y, 0)
    for i in range(20): z = -HW+.07+i*.127; flat([(REAR-SCX+.03, .2735, z-.012), (REAR-SCX+.03, .2735, z+.012), (REAR-SCX+.38, .2735, z+.012), (REAR-SCX+.38, .2735, z-.012)], S)
    for z in (-.8, 0, .8):
        with wall(REAR-SCX, .272, z, '-x'): stripes(.3, .07, 5)

empty('seat', (SX, CUSH - .3 / U, SZ))
# anchors for his body: H-point, eyes, heels on the deck, the steps and the grab handle (left side)
empty('mark_hpoint', (HXp, HYp, SZ)); empty('mark_eye', (HXp + .07, HYp + .72, SZ)); empty('mark_floor_heel', (HXp + .5, DECK, SZ))
empty('mark_step_1', (XS, .45, Z)); empty('mark_step_2', (XS, .82, Z)); empty('mark_step_3', (XS, 1.19, Z)); empty('mark_grab_L', (DX0 - .10, DECK + .9, -(HW + .02)))
apart('steering wheel and console', 'wheel', 'console'); apart('steering wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console')
finish('paver')
