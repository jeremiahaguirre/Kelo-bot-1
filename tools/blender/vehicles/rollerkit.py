# What the two rollers share (CC0, own work), on look.py: a smooth steel drum and the driver's station both have (Cat CS34 and CB2.7, est. from the
# maker's pictures; no dimensioned sheet): a suspension seat, a 15 in wheel on a narrow pedestal with its panel (his knees go either side of it), an
# armrest console on the right with the propel lever (vibration switch on its handle) and the throttle, the park-brake knob; no pedals (hydrostatic).
from look import *
Y, D, B, S = 'paint_yellow', 'frame_dark', 'black', 'steel'
colour('drum_steel', 0x9ca3af, .75, .35)

def drum(r, w, n=6, seg=44, end=.09, reach=.05):
    """The drum round its part's origin: a rolled shell with a chamfered lip, end plates set in, webs, the bearing housing that reaches `reach` outside."""
    h = w/2; t = .030
    lathe([(r-t, -h+end), (r-t, -h), (r-.008, -h), (r, -h+.008), (r, h-.008), (r-.008, h), (r-t, h), (r-t, h-end)], 'drum_steel', seg=seg)
    for s in both():
        for i in range(n):
            with at(rz=360*i/n): box(r*.34, r-t+.004, -.011, .011, h-end-.005, h-end+.045, 'drum_steel', 0)
        lathe([(r*.40, h-end-.004), (r*.40, h-end+.022), (r*.36, h-end+.03), (r*.36, h+.004), (r*.30, h+.012), (r*.20, h+.012), (r*.20, h+reach), (0, h+reach)], D, seg=18, cap=False)
        with at(z=h-end+.02): ring(r*.38, 8, .010, S, .0, .012)
        with at(z=h+.012): ring(r*.25, 6, .008, S, 0, .008)
        with at(r*.62*math.cos(.52), r*.62*math.sin(.52), h-end): lathe([(.035, -.002), (.035, .010), (.0, .012)], D, seg=8, cap=False)      # the oil plug

def station(SX, CUSH, FLOOR, arm, brake):
    """arm: the armrest console's middle z; brake: 'top' or 'face', where the park-brake knob sits. Leaves ctl_ and mark_ nodes as they were."""
    HX, HY = SX - .1, CUSH + .1; A = math.radians(55); R = .19; SWX, SWY = HX + .45, HY + .38; PX, PT = SWX + .33*math.cos(A), SWY - .33*math.sin(A) + .03
    seat(SX, CUSH, 0, 'seat', base=FLOOR-CUSH)
    with tag('console'):
        prism([(PX-.10, FLOOR), (PX+.11, FLOOR), (PX+.09, PT-.12), (PX-.10, PT-.12)], -.085, .085, 'console_grey', b=.014); box(PX-.13, PX+.14, FLOOR-.002, FLOOR+.03, -.11, .11, D, .008)
        prism([(PX-.15, PT-.12), (PX-.15, PT-.015), (PX-.135, PT), (PX+.06, PT+.035), (PX+.13, PT+.01), (PX+.11, PT-.14)], -.14, .14, 'console_grey', b=.012)
        # the armrest console: its foot on the floor beside the seat, the box on top, the pad
        box(SX-.24, SX-.02, FLOOR, CUSH+.03, arm-.055, arm+.055, 'console_grey', .012); prism([(SX-.30, CUSH+.02), (SX+.10, CUSH+.0), (SX+.27, CUSH+.06), (SX+.27, CUSH+.14), (SX-.30, CUSH+.14)], arm-.07, arm+.07, 'console_grey', b=.014)
    box(SX-.27, SX+.07, CUSH+.135, CUSH+.165, arm-.055, arm+.055, 'seat_passenger', .012)
    # on the panel: two gauges, a row of switches, the key
    with at(PX-.02, PT+.018, 0, rz=9.8):
        for z in (-.09, -.035): lathe([(.026, -.010), (.026, .006), (.022, .008)], S, 'y', z=z, seg=12, cap=False); lathe([(0, .0065), (.022, .0065)], 'screen', 'y', z=z, seg=10, cap=False)
        for i in range(3): box(-.012, .012, -.01, .012, .035+i*.034-.011, .035+i*.034+.011, ('lever_yellow', 'bit_black', 'knob_red')[i], 0)
    with wall(PX-.10, (PT+FLOOR)/2+.05, 0, '-x'): info(.09, .06)
    sw = empty('ctl_steering', (SWX + .05, SWY, 0), rz=-A)      # (drawn 5 cm out on its column: his belly was in the rim as he got up)
    with on(sw): steering(R, .016, column=.33); lathe([(.034, .16), (.034, .30)], B, 'x', seg=10)
    for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_' + nm, (0, R*math.sin(math.radians(a)), R*math.cos(math.radians(a))), parent=sw)
    pl = empty('ctl_propel', (SX+.2, CUSH+(.15 if arm > .34 else .14), arm))
    with on(pl):
        lathe([(.036, -.016), (.030, .010), (.020, .018), (.009, .034)], B, 'y', seg=8, cap=False); cyl((0, -.01, 0), (.006, .085, 0), .008, 'bit_steel')
        prism([(-.034, .080), (.050, .080), (.058, .105), (.044, .138), (-.030, .140), (-.042, .11)], -.024, .024, 'bit_black', b=.010); box(.024, .046, .134, .147, -.011, .011, 'lever_yellow', 0)
    empty('mark_propel_grip', (.01, .11, 0), parent=pl)
    with on(empty('ctl_throttle', (SX+.12, CUSH+(.15 if arm > .34 else .14), arm+.05))): box(-.022, .022, -.014, .014, -.014, .014, 'bit_black', .003); box(-.016, .002, .010, .021, -.010, .010, 'lever_yellow', 0)
    pb = empty('ctl_parkbrake', (PX-.114, PT, .09) if brake == 'top' else (PX-.1, PT-.25, .05))
    with on(pb), at(rz=0 if brake == 'top' else 90): lathe([(.012, -.012), (.012, .018), (.024, .020), (.024, .036), (.016, .042), (0, .042)], 'lever_yellow', 'y', seg=10)
    empty('mark_hpoint', (HX, HY, 0)); empty('mark_eye', (HX+.07, HY+.72, 0)); empty('mark_floor_heel', (HX+.5, FLOOR, 0))
    for nm, z in (('L', -.21), ('R', .21)): empty('mark_foot_' + nm, (HX+.56, FLOOR, z))
    empty('seat', (SX, CUSH - .3/1.6, 0))
    apart('steering wheel and seat', 'wheel', 'seat'); apart('seat and console', 'seat', 'console')
    return PX, PT
