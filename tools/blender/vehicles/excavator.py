# The 8 t excavator (js/heavymodels.js hvExcavatorModel, which the game uses as excavatorModel).
# blender -b --python tools/blender/vehicles/excavator.py  ->  assets/models/vehicles/excavator.glb
#
# Sizes (metres; 1.6 units a metre). The drawn model is already in metres (HV_U), an 8 t class
# excavator, and every pivot here is its own: the house on the slew ring at 0.73 m (cab roof 2.54 m, Kubota
# KX080-4; seat cushion 0.55 m over the house floor so adult Kelo fits under the 1.65 m cab top); the boom foot at
# (1.05, 0.62, 0.22) on the house (rest angle 0.75 rad), the stick on the boom tip at (3.12, -0.48)
# (-1.55 rad), the bucket on the stick at (1.74, -0.02) (0.35 rad); the drive sprockets at x -1.15,
# radius 0.31; the cab door hinged at (-0.43, 0, -1.13) on the house. Tracks 0.45 m wide on a 1.75 m
# gauge, 2.2 m over the tracks (Kubota KX080-4: width 2.2 m, track 450 mm), 2.3 m blade. The hydraulic rams stay the drawn ones (they re-aim
# every frame between the parts).
# What it is made of (looks: look.py; shapes est. from the maker's pictures): the tracks' shoes on their links with rollers and toothed sprockets, the
# backfill blade (its edge on the ground), the slew bearing with its bolts, the round counterweight, hood, tank and tool box round the cab, the swing
# post, a boom and stick of welded plate with their hoses, lugs where the drawn rams hang, the bucket with its ears, cutters and teeth.
# The driver's place (KX080-4, est. from the operator's manual pictures): a pilot joystick at the front of each armrest console, two travel levers with
# their pedals ahead of the seat, the boom-swing pedal right of them, the blade lever and throttle dial on the right console, the red lock lever left.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

colour('paint_yellow', 0xf2a900, .12, .38); colour('paint_yellow_cap', 0xf5b20c, .12, .35); colour('track', 0x3b3a39, .55, .6)
body = begin(); glass(0x9fb8cc, .30)
Y, YC, D, B, S, I = 'paint_yellow', 'paint_yellow_cap', 'frame_dark', 'black', 'steel', 'console_grey'
deg = math.radians; TZ = .875

# --- Undercarriage
for s in both():
    crawler(TZ, .45, [(1.15, .33, .285), (-1.15, .33, .285)], .154, None, t=.030, grouser=.020, m='track', gap=.06, chain=.36)
    lathe([(.10, TZ-.11), (.24, TZ-.11), (.257, TZ-.08), (.257, TZ+.08), (.24, TZ+.11), (.18, TZ+.11), (.16, TZ+.07), (.09, TZ+.06), (.09, TZ+.13), (0, TZ+.135)], D, x=1.15, y=.33, seg=16, cap=False)
    prism([(-.86, .25), (.88, .25), (.96, .31), (.96, .42), (.84, .47), (-.70, .50), (-.86, .44)], TZ-.13, TZ+.13, D, b=.015)
    for z in (TZ-.155, TZ+.125): prism([(.80, .27), (1.18, .29), (1.20, .37), (.80, .41)], z, z+.03, D, b=0)
    for i in range(4): x = -.66 + i*.44; lathe([(.095, TZ-.10), (.095, TZ+.10), (.05, TZ+.115), (.05, TZ+.16), (0, TZ+.16)], S, x=x, y=.165, seg=8); box(x-.04, x+.04, .13, .30, TZ+.125, TZ+.15, D, 0)
    lathe([(.055, TZ-.09), (.055, TZ+.09), (0, TZ+.095)], S, x=0, y=.535, seg=8); box(-.03, .03, .40, .52, TZ-.13, TZ-.10, D, 0)
    with wall(.10, .37, TZ+.13): bolts([(-.5, .05), (-.2, .05), (.2, .05), (.5, .05)], .012); info(.16, .06)
    lathe([(.20, .60), (.20, .74), (.16, .77), (.16, .80)], D, x=-1.15, y=.33, seg=16); box(-1.28, -.74, .24, .42, .62, .68, D, .01); box(-.92, -.74, .27, .42, .62, .80, D, 0)      # the travel motor and its plate on the frame
    loft([[(.62, .28, .50), (.62, .54, .50), (-.62, .54, .50), (-.62, .28, .50)], [(.80, .27, .76), (.80, .45, .76), (-.80, .45, .76), (-.80, .27, .76)]], D, b=.012)
    # the backfill blade's arms on their pins
    loft([[(x, y-.055, z-.05), (x, y-.055, z+.05), (x, y+.055, z+.05), (x, y+.055, z-.05)] for x, y, z in ((.60, .40, .56), (1.25, .32, .56), (1.86, .27, .56))], Y); cyl((.70, .39, .48), (.70, .39, .64), .045, S, seg=10)
prism([(.70, -.55), (.78, -.40), (.78, .40), (.70, .55), (-.70, .55), (-.78, .40), (-.78, -.40), (-.70, -.55)], .28, .56, D, 'y', .015)
box(.62, .88, .54, .66, -.10, -.06, D, 0); box(.62, .88, .54, .66, .06, .10, D, 0); box(.60, .90, .50, .56, -.12, .12, D, 0)      # the lug of its lift ram (drawn from 0.75, 0.6 to 1.8, 0.35)
lathe([(.72, .55), (.72, .59), (.79, .60), (.79, .655), (.74, .66), (.74, .735)], D, 'y', seg=28)
for i in range(16): a = 2*math.pi*i/16; cyl((.765*math.cos(a), .65, .765*math.sin(a)), (.765*math.cos(a), .672, .765*math.sin(a)), .014, S, seg=5, cap=True)
arc_ = lambda cx, cy, r, a0, a1, n: [(cx+r*math.cos(deg(a0+(a1-a0)*i/n)), cy+r*math.sin(deg(a0+(a1-a0)*i/n))) for i in range(n+1)]
prism(arc_(2.25, .285, .40, 140, 222, 8) + arc_(2.25, .285, .425, 222, 140, 8), -1.13, 1.13, Y, b=0)
box(1.79, 1.86, .33, .39, -1.10, 1.10, Y, 0); box(1.80, 1.87, .13, .19, -1.10, 1.10, Y, 0); prism([(1.935, .54), (1.965, .565), (1.91, .575), (1.90, .55)], -1.13, 1.13, Y, b=0); prism([(1.90, .06), (1.92, .06), (1.99, -.012), (1.965, -.015)], -1.15, 1.15, D, b=0)
for z in (-1.14, -.56, 0, .56, 1.14): prism([(1.93, .56), (1.82, .42), (1.80, .16), (1.93, .02), (1.86, .20), (1.86, .38)], z-.010, z+.010, Y, b=0)
for z in (-.08, .08): prism([(1.72, .29), (1.86, .26), (1.86, .44), (1.78, .42), (1.72, .39)], z-.014, z+.014, D, b=0)
cyl((1.80, .35, -.11), (1.80, .35, .11), .028, S)
with wall(1.79, .36, .56, '-x'): stripes(.8, .055, 8)
with wall(1.79, .36, -.56, '-x'): stripes(.8, .055, 8)
for nm, z in (('wheel_SL', -TZ), ('wheel_SR', TZ)):
    with on(empty(nm, (-1.15, .33, z))), at(mirror=z < 0):
        n, q = 13, []
        for k in range(n):
            for f, r in ((-.30, .225), (-.12, .272), (.12, .272), (.30, .225)): a = 2*math.pi*(k+f)/n; q.append((r*math.cos(a), r*math.sin(a)))
        prism(q, -.035, .035, D, b=0); lathe([(.17, .03), (.17, .085), (.14, .10), (.075, .105), (.07, .135), (0, .14)], S, seg=16, cap=False); ring(.12, 8, .010, D, .10, .010)

# --- The house on its bearing: deck, counterweight, covers, hood, tank with steps and rail, the swing post
house = empty('house', (0, .73, 0))
x0, x1, z0, z1, y0, y1, ft = -.48, .98, -1.12, -.14, .2, 1.65, .06; cz = (z0+z1)/2; px = lambda y: x1 + ft*(1 - (y-y0)/(y1-y0))
with on(house):
    prism([(1.15, -.98), (1.06, -1.10), (-.90, -1.10), (-1.22, -.70), (-1.34, -.35), (-1.38, 0), (-1.34, .35), (-1.22, .70), (-.90, 1.10), (1.06, 1.10), (1.15, .98)], .0, .15, D, 'y', .012)
    cw = arc_(0, 0, 1.45, 132, 228, 12); inn = lambda k: [(x*k, z*k) for x, z in cw]
    rows = [(.10, .955), (.16, .985), (.22, 1.0), (.74, 1.0), (.84, .985), (.885, .95)]
    loft([[(x, y, -z) for x, z in inn(k)] + [(-.70, y, 1.08*k), (-.70, y, -1.08*k)] for y, k in rows], Y)
    for z in (-.80, .80):      # tail lamps set in the corners
        a = math.asin(z/1.45); 
        with at(-1.45*math.cos(a), .66, z, ry=math.degrees(a)), wall(0, 0, 0, '-x'): box(-.075, .075, -.045, .045, -.03, .012, B, 0); box(-.06, .06, -.03, .03, .010, .022, 'lamp_red', 0)
    with wall(-1.452, .60, .0, '-x'): box(-.30, .30, -.09, .09, -.05, .004, B, 0); text('KELO 1', .10, 'decal_yellow', .0055)
    with wall(-1.442, .30, 0, '-x'): stripes(.62, .08, 8)
    for z in (-.35, .35): lathe([(.05, 0), (.05, .02), (.035, .03), (0, .03)], D, 'y', -1.05, .88, z, 10, cap=False)
    prism([(-.72, .14), (-.46, .14), (-.46, .84), (-.52, .88), (-.72, .88)], -1.08, .12, Y, b=.012)
    # the hood over the engine: doors, vents, the cap, the stack
    q = [(.10, .15), (.10, .80), (.14, .87), (1.0, .87), (1.075, .80), (1.10, .70), (1.10, .15)]; prism(q, -1.02, -.13, Y, 'x', .012)
    with at(-.575, .868, .56), wall(0, 0, 0, 'y'): door(.72, .72, YC, hinge=-1, latch=False, t=.022); louvre(.44, .5, 7, D)
    with wall(-.575, .46, 1.10): door(.72, .44, Y, hinge=-1)
    with wall(-.61, .48, 1.112): louvre(.48, .28, 6, D)
    with wall(-.61, .285, 1.1145): text('8T', .07)
    _r = 'exhaust_steel'; cyl((-.30, .86, .93), (-.30, 1.10, .93), .05, S, seg=12); look_sweep([Vector((-.30, 1.08, .93)), Vector((-.30, 1.20, .93)), Vector((-.33, 1.25, .93)), Vector((-.39, 1.28, .93))], .036, _r, 10); cyl((-.38, 1.274, .93), (-.396, 1.282, .93), .031, B)
    # tank and tool box on the right, a step to climb over them, the rail
    prism([(.54, .15), (.54, .76), (.58, .81), (1.03, .81), (1.09, .75), (1.09, .15)], -.08, .97, Y, 'x', .012)
    box(-.135, -.075, .15, .82, .56, 1.08, B, 0)
    # (its front half is the hydraulic tank, where the real one of this size has it, est.: no manual to be had: its level gauge and filler on the side, within his reach from the ground)
    hyd_tank('z', (.82, .42, 1.09), (.58, .50, 1.075), house)
    with wall(.18, .48, 1.09): door(.40, .46, Y, hinge=-1)
    with wall(.18, .60, 1.1045): sign(.10)
    with wall(.18, .46, 1.1045): info(.14, .08)
    with wall(.97, .52, .82, 'x'): door(.36, .40, Y, hinge=1, latch=True)
    for i in range(6): box(.02+i*.14, .11+i*.14, .808, .816, .60, 1.02, S, 0)
    lathe([(.055, 0), (.055, .03), (.045, .045), (0, .045)], S, 'y', .86, .81, .66, 12, cap=False)
    rail([(.10, .78, 1.045), (.10, 1.18, 1.045), (.92, 1.18, 1.045), (.92, .78, 1.045)], .016, B, .07); cyl((.10, .98, 1.045), (.92, .98, 1.045), .011, B)
    rail([(.92, 1.18, 1.045), (.985, 1.10, 1.02), (.985, .84, 1.02), (.94, .78, 1.02)], .012, B, .04)
    # the swing post the boom stands in: two cheeks on the deck, the pins, the hoses that go up to the boom
    for z in (-.02, .40):
        prism([(.55, .14), (1.17, .14), (1.21, .24), (1.21, .66), (1.15, .76), (.98, .76), (.80, .58), (.55, .40)], z, z+.04, Y, b=.006)
    box(.58, .78, .14, .36, .02, .40, Y, .01); cyl((1.05, .28, -.03), (1.05, .28, .45), .045, S, seg=10); cyl((1.05, .62, -.045), (1.05, .62, .465), .060, S, seg=12)
    # the cab: floor, skirt, posts, glass, roof, lamps, wiper, mirror, grab bar
    box(x0-.02, x1+.04, y0-.07, y0, z0-.01, z1+.01, D, .01); box(x0+.05, x1-.04, y0-.002, y0+.006, z0+.06, z1-.06, 'rubber', 0)
    for z in (z0+.04, z1-.04):
        prism([(px(y0)-.035, y0-.01), (px(y0)+.035, y0-.01), (px(y1)+.035, y1+.02), (px(y1)-.035, y1+.02)], z-.034, z+.034, B, b=.010); box(x0-.02, x0+.05, y0-.01, y1+.02, z-.034, z+.034, B, .010); box(x0, x1, y1-.05, y1+.01, z-.022, z+.022, B, 0); box(x0, x1+.05, y0-.005, y0+.05, z-.022, z+.022, B, 0)
    xq = .80; box(xq-.022, xq+.022, y0, y1, z0+.016, z0+.056, B, 0); prism([(xq+.02, y0+.04), (px(y0+.04)-.03, y0+.04), (px(y1-.04)-.03, y1-.04), (xq+.02, y1-.04)], z0+.032, z0+.038, 'glass', b=0)
    prism([(x0+.04, y0+.04), (px(y0+.04)-.03, y0+.04), (px(y1-.04)-.03, y1-.04), (x0+.04, y1-.04)], z1-.038, z1-.032, 'glass', b=0); box(.26, .30, y0, y1, z1-.056, z1-.016, B, 0)
    for a, b in ((y0+.04, 1.02), (1.05, y1-.04)): prism([(px(a)-.003, a), (px(a)+.003, a), (px(b)+.003, b), (px(b)-.003, b)], z0+.07, z1-.07, 'glass', b=0)
    for y in (y0+.02, 1.035, y1-.025): prism([(px(y)-.02, y-.024), (px(y)+.02, y-.024), (px(y)+.02, y+.024), (px(y)-.02, y+.024)], z0+.06, z1-.06, B, b=0)
    box(x0-.018, x0+.03, y0, .925, z0+.06, z1-.06, Y, 0); box(x0+.03, x0+.04, y0+.02, .92, z0+.07, z1-.07, I, 0); box(x0+.003, x0+.009, .92, y1-.04, z0+.06, z1-.06, 'glass', 0); box(x0-.015, x0+.035, .905, .95, z0+.06, z1-.06, B, 0); box(x0-.015, x0+.035, y1-.05, y1, z0+.06, z1-.06, B, 0)
    RO = lambda k, y: [(x0-.07+k, y, z0-.055+k), (x1+.15-k, y, z0-.055+k), (x1+.15-k, y, z1+.055-k), (x0-.07+k, y, z1+.055-k)]
    loft([RO(.03, y1), RO(0, y1+.02), RO(0, y1+.075), RO(.05, y1+.105), RO(.13, y1+.108), RO(.15, y1+.145), RO(.22, y1+.16)], YC); box(x0+.03, x1-.03, y1-.014, y1+.002, z0+.06, z1-.06, I, 0)
    for z in (z0+.16, z1-.16):
        with wall(x1+.15, y1+.05, z, 'x'): lamp(.15, .075, .045)
    with wall(x0-.07, y1+.05, z1-.18, '-x'): lamp(.15, .075, .04)
    lathe([(.05, 0), (.05, .03), (.042, .04)], B, 'y', x0+.12, y1+.135, z1-.16, 12); lathe([(.042, .035), (.042, .09), (.03, .12), (0, .125)], 'lamp_amber', 'y', x0+.12, y1+.135, z1-.16, 12, cap=False)
    cyl((px(1.05), 1.05, cz+.18), (px(1.05)+.035, 1.05, cz+.18), .018, B); rail([(px(1.05)+.026, 1.05, cz+.18), (px(1.38)+.022, 1.38, cz-.02)], .006, B); rail([(px(1.18)+.012, 1.18, cz-.10), (px(1.56)+.012, 1.56, cz+.06)], .007, 'rubber')
    mirror([(px(1.45), 1.45, z0+.04), (1.03, 1.45, z0-.05), (1.03, 1.28, z0-.11)], .13, .24)
    rail([(px(.45), .45, z0+.03), (px(.45), .45, z0-.06), (px(1.25), 1.25, z0-.06), (px(1.25), 1.25, z0+.03)], .015, S, .05)

    # --- The driver's place
    sx, sy, sz = .04, .55, cz; HX, HY = sx-.09, sy+.1
    seat(sx, sy, sz, 'seat', base=y0-sy, back=.62)
    for s in (-1, 1):
        z = sz + s*.37
        # (the left one lifts up with its joystick, about its back end, to let him in: js/kelo-cab.js KELO_CAB_FOLD)
        cn = empty('ctl_console_L', (sx-.12, sy, z), parent=house) if s < 0 else None
        with (on(cn) if cn else at(0, 0, 0)), (at(-(sx-.12), -sy, -z) if cn else at(0, 0, 0)), tag('console'): prism([(sx-.16, sy-.13), (sx+.26, sy-.13), (sx+.35, sy-.03), (sx+.35, sy+.17), (sx+.20, sy+.19), (sx-.16, sy+.19)], z-.075, z+.075, I, b=.016)
        with (on(cn) if cn else at(0, 0, 0)), (at(-(sx-.12), -sy, -z) if cn else at(0, 0, 0)): box(sx-.17, sx+.12, sy+.185, sy+.235, z-.058, z+.058, 'seat_passenger', .016)
        box(sx-.04, sx+.18, y0, sy-.12, z-.055, z+.055, D, 0)
        if cn: cl = cn
    def joy(m='bit_black'):
        lathe([(.038, -.012), (.032, .010), (.020, .018), (.024, .028), (.013, .042)], 'bit_black', 'y', seg=9, cap=False); cyl((0, -.03, 0), (0, .11, 0), .009, 'bit_steel', seg=6)
        prism([(-.021, .095), (.020, .095), (.026, .145), (.032, .178), (.008, .198), (-.022, .190), (-.027, .15)], -.019, .019, m, b=.007); box(0, .014, .191, .204, -.009, .009, 'lever_yellow', 0)
    for s, nm in ((-1, 'L'), (1, 'R')):
        j = empty('ctl_joy_'+nm, (sx+.27, sy+.19, sz+s*.37), parent=house) if s > 0 else empty('ctl_joy_'+nm, (.39, .19, 0), parent=cl)
        with on(j): joy()
        empty('mark_joy_%s_grip' % nm, (0, .15, 0), parent=j)
    prism([(.68, y0), (.78, y0), (.76, y0+.22), (.73, y0+.24), (.67, y0+.24)], sz-.17, sz+.17, I, b=.012)
    for dz, nm in ((-.1, 'L'), (.1, 'R')):
        box(.605, .72, y0+.19, y0+.30, sz+dz-.014, sz+dz+.014, D, 0)      # (the bracket on the console that it turns in)
        t = empty('ctl_travel_'+nm, (.62, y0+.3, sz+dz), parent=house)
        with on(t):
            lathe([(.030, -.012), (.024, .012), (.010, .035)], 'bit_black', 'y', seg=8, cap=False); cyl((0, -.02, 0), (-.06, .36, 0), .010, 'bit_steel', seg=6); box(-.085, -.045, .355, .45, -.019, .019, 'bit_black', .008)
            with at(-.1, -.17, 0, rz=20): box(-.10, .10, -.012, .012, -.04, .04, 'rubber', 0); [box(-.08+k*.045, -.065+k*.045, .012, .017, -.035, .035, 'rubber', 0) for k in range(4)]
            cyl((-.03, -.15, 0), (.0, 0, 0), .014, 'bit_steel', seg=6)
        empty('mark_travel_%s_grip' % nm, (-.065, .4, 0), parent=t); empty('mark_pedal_travel_'+nm, (-.12, -.15, 0), parent=t)
    sp = empty('ctl_swing', (.66, y0+.02, sz+.24), parent=house, rz=.35)
    with on(sp): box(-.18, 0, .003, .028, -.04, .04, 'rubber', 0); [box(-.16+k*.045, -.145+k*.045, .027, .032, -.035, .035, 'rubber', 0) for k in range(4)]; box(-.03, .02, -.035, .010, -.03, .03, D, 0)
    empty('mark_pedal_swing', (-.09, .035, 0), parent=sp)
    bl = empty('ctl_blade', (sx+.3, sy+.19, sz+.47), parent=house)
    with tag('console'): prism([(sx+.18, sy+.06), (sx+.36, sy+.06), (sx+.36, sy+.17), (sx+.33, sy+.185), (sx+.18, sy+.185)], sz+.43, sz+.495, I, b=.004)
    with on(bl): cyl((0, -.02, 0), (0, .13, 0), .008, 'bit_steel', seg=6); ball(0, .14, 0, .022, 'bit_black', 8)
    empty('mark_blade_grip', (0, .14, 0), parent=bl)
    with on(empty('ctl_throttle', (sx+.19, sy+.19, sz+.43), parent=house)): lathe([(.026, -.012), (.026, .012), (.020, .020), (0, .021)], 'bit_steel', 'y', seg=10, cap=False); box(-.003, .003, .020, .024, 0, .020, 'knob_red', 0)
    lk = empty('ctl_lock', (sx+.05, sy+.19, sz-.46), parent=house, rz=-.3)
    with on(lk): box(-.02, .02, -.03, .02, -.008, .030, 'bit_black', 0); cyl((0, 0, 0), (.12, .02, 0), .009, 'bit_steel', seg=6); box(.11, .175, .004, .036, -.016, .016, 'knob_red', .006)
    empty('mark_lock_grip', (.14, .02, 0), parent=lk)
    with at(x1-.09, 1.05, z1-.14, ry=35): box(-.016, .016, -.075, .075, -.095, .095, B, .006); box(-.0185, -.0165, -.06, .06, -.08, .08, 'screen', 0)
    box(x1-.09, x1+.0, 1.02, 1.08, z1-.10, z1-.05, B, 0)
    empty('mark_hpoint', (HX, HY, sz), parent=house); empty('mark_eye', (HX+.07, HY+.72, sz), parent=house); empty('mark_floor_heel', (HX+.5, y0, sz), parent=house); empty('mark_grab_L', (px(.85), .85, z0-.06), parent=house)

# --- The door on the cab's back post
dr = empty('door', (x0+.05, 0, z0-.01), parent=house); dl = 1.20; HA = y0 + 1.45*.45
with on(dr):
    for a, b, c, d in ((0, .045, y0+.02, y1-.02), (dl-.045, dl, y0+.02, y1-.02), (.04, dl-.04, y1-.065, y1-.02), (.04, dl-.04, y0+.02, y0+.075), (.04, dl-.04, .70, .74)): box(a, b, c, d, -.015, .015, B, .005)
    for c, d in ((y0+.07, .705), (.735, y1-.06)): box(.04, dl-.04, c, d, -.003, .003, 'glass', 0)
    rail([(.10, HA, -.010), (.10, HA, -.055), (dl-.10, HA, -.055), (dl-.10, HA, -.010)], .010, S, .02); box(.04, dl-.04, HA-.016, HA+.016, -.011, .011, B, 0)
    box(dl-.13, dl-.03, .755, .805, -.026, -.013, B, 0); box(dl-.12, dl-.06, .772, .79, -.040, -.024, S, 0); box(dl-.13, dl-.03, .755, .795, .011, .036, B, 0)
    rail([(dl-.075, .35, .0), (dl-.075, .35, -.05), (dl-.075, .64, -.05), (dl-.075, .64, .0)], .010, S, .02)      # the low pull at its free edge, worked from the ground (js/cabdoors.js)
    rail([(.20, HA, .0), (.20, HA, .055), (dl-.14, HA, .055), (dl-.14, HA, .0)], .010, B, .02)      # and the one inside, his hand slides along it as he draws it shut
    for y in (.45, 1.42): cyl((.0, y-.05, .010), (.0, y+.05, .010), .015, S, seg=8)
empty('mark_door_L', (.18, HA, -.06), parent=dr)

# --- Boom, stick and bucket, each on its own pin (the drawn pivots and rest angles; the rams are drawn from lug to lug)
def plates(V, w, fl, m=Y):
    """A welded beam along the points (x, y, half height): its web w wide, a flange fl wide over it and under it."""
    up, dn = [], []
    for i, (x, y, h) in enumerate(V):
        a, b = V[max(0, i-1)], V[min(len(V)-1, i+1)]; t = Vector((b[0]-a[0], b[1]-a[1])).normalized(); up.append((x-t.y*h, y+t.x*h)); dn.append((x+t.y*h, y-t.x*h))
    loft([[(*u, -w/2), (*u, w/2), (*d, w/2), (*d, -w/2)] for u, d in zip(up, dn)], m)
    for L, O in ((up, dn), (dn, up)): loft([[(*p, -fl/2), (*p, fl/2), (*(Vector(p)+(Vector(p)-Vector(o)).normalized()*.014)[:], fl/2), (*(Vector(p)+(Vector(p)-Vector(o)).normalized()*.014)[:], -fl/2)] for p, o in zip(L, O)], m)
pin = lambda x, y, r, w: (cyl((x, y, -w/2), (x, y, w/2), r, D, seg=12), cyl((x, y, -w/2-.016), (x, y, w/2+.016), r*.55, S, seg=8))
boom = empty('boom', (1.05, .62, .22), parent=house, rz=.75)
with on(boom):
    plates([(-.10, 0, .12), (.10, .03, .15), (.5, .10, .165), (1.0, .17, .175), (1.5, .185, .175), (1.9, .12, .165), (2.3, -.03, .15), (2.85, -.33, .125), (3.05, -.445, .105)], .22, .27)
    pin(0, 0, .13, .34); pin(1.6, .48, .055, .22)
    for z in (-.105, .105):
        prism([(1.40, .33), (1.80, .30), (1.68, .54), (1.54, .56)], z-.012, z+.012, Y, b=0); prism([(.86, .02), (1.30, .02), (1.18, -.20), (1.02, -.21)], z-.012, z+.012, Y, b=0)
        prism([(2.92, -.27), (3.08, -.32), (3.22, -.42), (3.23, -.54), (3.12, -.60), (2.98, -.54), (2.84, -.44)], z*1.42-.014, z*1.42+.014, Y, b=0)
    pin(1.1, -.16, .055, .24); pin(3.12, -.48, .085, .34)
    for s in both():
        with at(.72, .135, .11, rz=9.5): text('KELO 1', .13); 
        with wall(2.15, .03, .11): sign(.09)
        hose([(.02, .20, .10), (.5, .285, .10), (1.0, .365, .10), (1.36, .385, .12), (1.62, .36, .135), (1.95, .29, .135), (2.35, .135, .135), (2.90, -.17, .135), (3.10, -.24, .16), (3.26, -.42, .15)], .012, n=2)
        for x, y in ((.5, .285), (1.0, .365), (2.35, .13)): box(x-.03, x+.03, y-.035, y+.012, .07, .135, D, 0)
    with wall(1.28, .10, .115): lamp(.10, .13, .05)
stick = empty('stick', (3.12, -.48, 0), parent=boom, rz=-1.55)
with on(stick):
    plates([(-.12, .02, .125), (.10, .0, .13), (.5, .0, .118), (1.2, -.01, .092), (1.70, -.018, .066)], .17, .21)
    lathe([(.066, -.13), (.066, .13)], Y, x=1.74, y=-.02, seg=14); pin(1.74, -.02, .040, .27); pin(0, 0, .07, .24); pin(-.34, .10, .045, .20)
    for z in (-.088, .088): prism([(-.40, .06), (-.39, .14), (-.30, .16), (-.06, .155), (-.02, -.10), (-.14, -.11)], z-.013, z+.013, Y, b=0); prism([(-.10, .10), (.24, .10), (.12, .25), (0, .26)], z-.012, z+.012, Y, b=0)
    pin(.05, .20, .045, .21)
    for s in both(): hose([(-.02, .13, .112), (.25, .135, .112), (.42, .12, .10), (.62, .105, .07)], .011, n=2)
    with wall(.75, .0, .085): info(.14, .07)
bucket = empty('bucket', (1.74, -.02, 0), parent=stick, rz=.35)
with on(bucket):
    prism(arc_(.22, -.32, .40, 105, 326, 13) + arc_(.22, -.32, .422, 326, 105, 13), -.30, .30, D, b=0)
    lx, ly = .22+.41*math.cos(deg(326)), -.32+.41*math.sin(deg(326)); t = Vector((-math.sin(deg(326)), math.cos(deg(326)))); n_ = Vector((math.cos(deg(326)), math.sin(deg(326)))); P_ = lambda a, b: tuple((Vector((lx, ly)) + t*a + n_*b)[:])
    for s in both():
        prism(arc_(.22, -.32, .418, 105, 326, 13) + [P_(.10, 0), (.30, .02)], .285, .310, Y, b=0); prism([P_(-.10, .03), P_(.10, .03), P_(.12, -.02), P_(.06, -.12), P_(-.02, -.10)], .305, .328, D, b=0)
        for a in (170, 230, 285): x, y = arc_(.22, -.32, .425, a, a, 1)[0]; cb(x, y, .20, .05, .05, .20, D, 0)
        prism([(-.055, -.06), (-.06, .02), (.02, .160), (.10, .155), (.17, .06), (.26, .05), (.20, -.03)], .135, .160, Y, b=0); lathe([(.055, .13), (.055, .175)], D, x=0, y=0, seg=12)
    box(.03, .26, .035, .075, -.16, .16, Y, 0); pin(.06, .115, .028, .32); cyl((0, 0, -.18), (0, 0, .18), .030, S, seg=10)
    loft([[(*P_(a, b), z) for a, b in ((-.05, -.018), (.075, -.006), (.075, .006), (-.05, .018))] for z in (-.30, .30)], D)
    for i in range(5): z = -.25 + i*.125; loft([[(*P_(a, b), z+d) for b, d in ((-h, -w), (h, -w), (h, w), (-h, w))] for a, h, w in ((-.01, .028, .030), (.08, .026, .028), (.20, .005, .018))], S)

empty('seat', (.04, .73 + .55 - .3/1.6, -.63)); empty('mark_step_1', (.50, .63, -1.10))      # (the track's edge beside the doorway: from its front end he went in through the windscreen, BUG-541)
apart('seat and console', 'seat', 'console')
finish('excavator')
