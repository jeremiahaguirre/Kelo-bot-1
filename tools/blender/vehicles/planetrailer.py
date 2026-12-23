# The trailer his airplane travels on with its wings off (PLANE-1; js/planetrailer.js draws its moving parts).
# blender -b --python tools/blender/vehicles/planetrailer.py  ->  assets/models/vehicles/planetrailer.glb
#
# After the open deck-over trailers light aircraft and gliders are moved on. Read: 195/50R13C trailer tyres are 525 mm high; a wing of the
# Kitfox class weighs under 40 kg, the body with its engine about 200. The rest est. from pictures: a 7.0 x 2.4 m boarded deck over two
# rubber-sprung axles, an A-frame 1.6 m long, 2.55 m over all. At the front a headboard with a built-in 12 V winch (rope through a hawse),
# its battery in the box on the A-frame; at the back a full-width ramp (a tail-dragger's third wheel runs in the middle); at the sides four
# posts that swing in over the deck once the body is on it: a padded cradle each for the wing's leading edge, a pad higher up for its underside.
#
# Origin: the middle of the deck, on the ground; metres, x forward. The airplane stands on it with its own origin at PLANE_X (js: PLANE_TRAILER.at).
# Nodes: wheel_*, ramp (its hinge; drawn level, along -x), rack_L1 L2 R1 R2 (drawn swung in, turned about their posts), roll_* on them (the straps, rolled up), winch_drum, winch_hook,
# jack (drawn down), toolbox_lid, chock_1..4, strap_gear_L R, strap_tail, strap_wing_L1 L2 R1 R2; mark_* where things take hold.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import look

D, HW, XF, XR = .64, 1.24, 3.5, -3.5          # deck top, half width, its ends
PLANE_X, AXLES, WR, WW, WZ = .47, (.04, -.64), .2625, .195, .98
ROLL_Y = (.42, .98)          # the pegs on the posts, over the deck
RACKS, POST_Z, CRADLE, WING_Z = (1.62, -1.55), 1.13, .66, (.485, .64)      # posts; the leading edge over the deck; the wing's top and underside
colour('floorboards', 0x6b5540, 0, .8); colour('paint_galv', 0x8d949b, .55, .5); colour('load_tape', 0xd9541e, 0, .8); colour('seat_pad', 0x20242a, 0, .9); colour('rim', 0xb9bdc2, .6, .4)
SAME.pop('alu', None)
G = 'paint_galv'
_box = look.box
def box(x0, x1, y0, y1, z0, z1, m, b=.008, seg=1):
    '''(only what is thicker than 3 cm gets a rounded edge: thinner, nobody sees it)'''
    _box(x0, x1, y0, y1, z0, z1, m, b if min(abs(x1-x0), abs(y1-y0), abs(z1-z0)) > .03 else 0, seg)
_hose = look.hose
def hose(pts, r, m='rubber', seg=4, n=2): _hose(pts, r, m, seg, n)
body = begin()
def text(t, h, m='decal_black', z=.003):
    '''look.py text(), its curves drawn in three steps instead of one: an O is an O.'''
    c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.size = h * 1.38; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 3; c.fill_mode = 'FRONT'; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.dissolve_limit(bm, angle_limit=.05, verts=bm.verts, edges=bm.edges)
    for v in bm.verts: v.co.z = z
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); put(bm, m)

# --- the frame: two main rails, cross members, the edge channel, the boards
for s in (-1, 1):
    a, b = sorted((s*.69, s*.75)); box(XR+.05, XF-.02, .44, .56, a, b, G, .006)
    a, b = sorted((s*1.215, s*HW)); box(XR, XF, .52, D, a, b, G, .004); a, b = sorted((s*1.17, s*1.22)); box(XR, XF, .52, .528, a, b, G, 0); box(XR, XF, .614, .622, a, b, G, 0)
    a, b = sorted((s*1.264, s*1.275)); box(XR+.02, XF-.02, .56, .605, a, b, G, .003)           # the rub rail on its stake pockets
    for i in range(7): x = -3.2 + i*1.06; a, b = sorted((s*(HW-.003), s*1.268)); box(x-.035, x+.035, .55, .62, a, b, G, 0)
    for i in range(7): x = -3.02 + i*.99; a = s*1.2755; [flat([(x+u, .567, a), (x+u+.1, .567, a), (x+u+.1, .598, a), (x+u, .598, a)][::s], m) for u, m in ((0, 'decal_red'), (.1, 'decal_white'))]
for i in range(14): x = -3.25 + i*.5; box(x-.02, x+.02, .558, .6225, -1.218, 1.218, G, .003)
box(XR, XR+.06, .44, .615, -HW, HW, G, .005); box(XF-.06, XF, .44, D, -HW, HW, G, .005)
n, w = 14, 2.43/14
for i in range(n): z = -1.215 + i*w; box(XR+.012, XF-.012 - .05, .622, D, z+.002, z+w-.002, 'floorboards', .003)
for x in (-3.25, -1.25, .75, 2.75):
    with wall(x, D, 0, 'y'): [quad(-.009, .009, u-.009, u+.009, .0015, 'bit_steel') for u in [-1.215 + (i+.5)*w for i in range(n)]]
for s in (-1, 1): box(XR+.05, 2.7, D-.002, D+.004, s*.85-.12, s*.85+.12, 'alu', .001)   # runners under his airplane's wheels
box(XR+.05, 1.0, D-.002, D+.004, -.09, .09, 'alu', .001)

def tyre_on(r, w, rr, side, nuts, seg):
    '''A trailer tyre: ribs round it and no blocks (it only rolls), on a pressed steel rim.'''
    k, h = r - rr, w/2; g = lambda z: [(r - .001, z - .006), (r - .009, z - .004), (r - .009, z + .004), (r - .001, z + .006)]
    lathe([(rr*.985, -h*.80), (rr + k*.18, -h*.93), (rr + k*.5, -h), (r - k*.22, -h*.97), (r - k*.05, -h*.84), (r - .001, -h*.70)] + g(-h*.36) + g(0) + g(h*.36) + [(r - .001, h*.70), (r - k*.05, h*.84), (r - k*.22, h*.97), (rr + k*.5, h), (rr + k*.18, h*.93), (rr*.985, h*.80)], 'tyre', seg=seg, ring=True)
    with at(mirror=side < 0):
        f = h*.35; lathe([(rr*.985, -h*.80), (rr*.93, -h*.7), (rr*.9, f*.2), (rr*.86, f-.01), (rr*.62, f), (rr*.46, f+.03), (0, f+.032)], 'rim', seg=seg, cap=False); lathe([(rr*.9, f*.2), (rr*.92, h*.7), (rr*1.035, h*.84), (rr*1.045, h*.89), (rr*.985, h*.9), (rr*.955, h*.74), (rr*.87, f*.4)], 'rim', seg=seg, cap=False)
        if nuts: lathe([(rr*.30, f+.028), (rr*.27, f+.075), (rr*.2, f+.09), (0, f+.09)], 'steel', seg=12); ring(rr*.385, nuts, .010, 'steel', f+.03, .02)
        for i in range(8): a = 2*math.pi*(i+.5)/8; q = [(rr*.74*math.cos(a) + rr*.075*math.cos(b*math.pi/4), rr*.74*math.sin(a) + rr*.075*math.sin(b*math.pi/4), f+.0015) for b in range(8)]; flat(q, 'bit_black')
# --- axles: a rubber-sprung beam under the rails, trailing arms, drums
for x in AXLES:
    box(x+.13, x+.19, .34, .40, -.83, .83, G, .005)
    for s in (-1, 1):
        a, b = sorted((s*.68, s*.76)); box(x+.10, x+.22, .395, .445, a, b, G, .004)
        with at(z=0): prism([(x+.20, .40), (x+.20, .33), (x+.02, .225), (x-.035, .24), (x-.03, .30), (x+.10, .40)], *sorted((s*.80, s*.835)), G, b=.004)
        cyl((x, WR, s*.82), (x, WR, s*.905), .10, 'iron', seg=12); cyl((x, WR, s*.90), (x, WR, s*(WZ+.01)), .03, 'steel')
    
hose([(-.31, .37, .5), (0, .50, .45), (1.8, .53, .35), (3.3, .53, .28), (3.44, .50, .28)], .009)          # the brakes' cable
for s in (-1, 1): box(-1.262, -1.254, .12, .565, s*WZ-.13, s*WZ+.13, 'rubber', .002); box(-1.27, -1.246, .52, .565, s*WZ-.14, s*WZ+.14, 'steel', .002)
for name, x, s in (('FL', AXLES[0], -1), ('FR', AXLES[0], 1), ('RL', AXLES[1], -1), ('RR', AXLES[1], 1)):
    with on(empty('wheel_' + name, (x, WR, s*WZ))): tyre_on(WR, WW, .168, s, 5, 24)

# --- the A-frame, its coupler, chains, plug, jockey wheel
TIP = 4.86
for s in (-1, 1):
    p = [(3.30, s*.70), (3.30, s*.75), (3.46, s*.75), (TIP, s*.09), (TIP, s*.02), (3.44, s*.69)]; prism(p[::s], .44, .52, G, 'y', .005)
prism([(TIP-.36, -.24), (TIP-.36, .24), (TIP+.02, .06), (TIP+.02, -.06)], .518, .528, G, 'y', .003)
box(TIP-.30, TIP+.12, .44, .52, -.035, .035, G, .005)                                             # the draw tube
C0 = 5.10                                                                                         # the ball's middle, .4625 high
loft([[(x, y0, -h), (x, y1, -h), (x, y1, h), (x, y0, h)] for x, y0, y1, h in ((TIP+.02, .435, .53, .045), (TIP+.12, .435, .535, .048), (C0-.05, .455, .53, .052), (C0+.03, .455, .525, .048), (C0+.075, .465, .50, .03))], 'iron', b=.01)
lathe([(.036, .425), (.046, .43), (.046, .47), (.036, .47)], 'iron', 'y', C0, 0, 0, 16, ring=True)
rail([(TIP+.06, .53, 0), (TIP+.09, .565, 0), (TIP-.06, .60, 0)], .010, 'knob_red'); cyl((TIP+.06, .53, -.05), (TIP+.06, .53, .05), .012, 'steel')
for s in (-1, 1):
    P = [Vector((TIP-.06, .435, s*.07)).lerp(Vector((TIP+.16, .435, s*.10)), k/6) - Vector((0, .13*math.sin(math.pi*k/6), 0)) for k in range(7)]
    for k in range(6): d = (P[k+1]-P[k]).normalized(); q = P[k].lerp(P[k+1], .5); u = Vector((0, 0, 1)) if k % 2 else d.cross(Vector((0, 0, 1))); look_sweep([q + d*.026*math.cos(t*math.pi/3)*1.25 + u*.013*math.sin(t*math.pi/3) for t in (0, 1, 2, 3, 4, 5, 6)], .0042, 'steel', 3)
    box(TIP-.09, TIP-.03, .425, .443, s*.035-.012 if s > 0 else -.085, .085 if s > 0 else -.023, 'iron', .003); hose([tuple(P[6]), (TIP+.17, .45, s*.085), (TIP+.12, .49, s*.05)], .005, 'steel')
hose([(3.44, .50, .28), (3.8, .49, .50), (4.4, .535, .26), (TIP-.1, .545, .10), (TIP+.02, .60, .10), (TIP-.02, .66, .06), (TIP-.10, .62, .03), (TIP-.08, .53, .03)], .009); cyl((TIP-.12, .528, .03), (TIP-.04, .56, .03), .022, 'black')
JX, JZ = 4.38, .40
box(JX-.05, JX+.05, .45, .55, .27, JZ-.02, G, .004); cyl((JX, .36, JZ), (JX, .80, JZ), .030, G, seg=14); cyl((JX, .44, JZ), (JX, .56, JZ), .037, 'iron', seg=14); cyl((JX, .50, JZ+.03), (JX, .50, JZ+.08), .008, 'steel'); cyl((JX, .50, JZ+.075), (JX+.05, .50, JZ+.085), .007, 'steel')
with on(empty('jack', (JX, .50, JZ))):
    cyl((0, -.33, 0), (0, .30, 0), .023, 'steel', seg=10); cyl((0, .29, 0), (0, .335, 0), .014, 'steel'); rail([(0, .325, 0), (.12, .325, 0), (.12, .40, 0)], .008, 'steel', .02); cyl((.12, .37, 0), (.12, .43, 0), .014, 'black')
    for s in (-1, 1): box(-.028, .028, -.44, -.32, s*.045-.004, s*.045+.004, 'steel', .003)
    box(-.03, .03, -.335, -.322, -.049, .049, 'steel', .002); cyl((0, -.42, -.056), (0, -.42, .056), .009, 'steel'); lathe([(.030, -.036), (.076, -.036), (.080, -.026), (.080, .026), (.076, .036), (.030, .036)], 'rubber', 'z', 0, -.42, 0, 14); cyl((0, -.42, -.0385), (0, -.42, .0385), .034, 'steel', seg=12)

# --- the box on the A-frame: battery, straps, chocks
for x in (3.72, 4.02): h = .75 - (x - 3.46)/1.4*.66 + .01; box(x-.02, x+.02, .515, .545, -h, h, G, .003)
BX0, BX1, BY, BH, BZ = 3.62, 4.12, .543, .34, .38
for x0, x1, z0, z1 in ((BX0, BX0+.012, -BZ, BZ), (BX1-.012, BX1, -BZ, BZ), (BX0, BX1, -BZ, -BZ+.012), (BX0, BX1, BZ-.012, BZ)): box(x0, x1, BY, BY+BH, z0, z1, 'alu', .002)
box(BX0, BX1, BY, BY+.012, -BZ, BZ, 'alu', 0); box(BX0+.04, BX0+.22, BY+.011, BY+.20, .08, .34, 'black', .008); [cyl((BX0+.13, BY+.198, z), (BX0+.13, BY+.216, z), .009, 'steel') for z in (.13, .29)]
with wall(BX1, BY+.17, 0, 'x'): sign(.07)
with wall(BX1, BY+.17, .24, 'x'): info(.13, .08)
with on(empty('toolbox_lid', (BX0-.004, BY+BH, 0))):
    box(0, BX1-BX0+.02, .002, .022, -BZ-.012, BZ+.012, 'alu', .004); box(BX1-BX0+.006, BX1-BX0+.02, -.035, .004, -BZ-.012, BZ+.012, 'alu', .002)
    for s in (-1, 1): box(0, BX1-BX0+.01, -.02, .004, *sorted((s*(BZ+.002), s*(BZ+.012))), 'alu', 0); cyl((0, .002, s*.22-.05), (0, .002, s*.22+.05), .008, 'steel', seg=6)
    box(BX1-BX0+.016, BX1-BX0+.032, -.07, .0, -.03, .03, 'black', .004)

# --- the headboard with the winch, its spare wheel, a holder for the winch's remote
HX = XF-.03
for z in (-1.12, -.42, .42, 1.12): box(HX-.025, HX+.025, D-.12, 1.10, z-.025, z+.025, G, .004)
box(HX-.025, HX+.025, 1.09, 1.14, -1.145, 1.145, G, .004); box(HX-.02, HX+.02, .84, .88, -1.12, 1.12, G, .003)
for s in (-1, 1): prism([(HX-.02, D+.002), (HX-.30, D+.002), (HX-.02, .95)], s*1.12-.006, s*1.12+.006, G, b=.002)
for z0, z1 in ((-1.095, -.445), (-.395, .395), (.445, 1.095)):
    k = round((z1-z0)/.14); [cyl((HX, .875, z0+(i+.5)*(z1-z0)/k), (HX, 1.095, z0+(i+.5)*(z1-z0)/k), .005, 'steel', seg=3, cap=False) for i in range(k)]; [cyl((HX+.004, y, z0-.01), (HX+.004, y, z1+.01), .005, 'steel', seg=3, cap=False) for y in (.95, 1.02)]
with wall(HX+.025, 1.005, 0, 'x'): quad(-.36, .36, -.075, .075, .002, 'decal_white'); text('KELO AIR', .085, 'decal_red', .0035)
with wall(HX-.026, 1.115, 0, '-x'): info(.12, .035)
WX, WY = 3.10, D+.115
box(WX-.10, WX+.36, D-.002, D+.010, -.33, .33, 'steel', .003); box(WX-.115, WX-.10, D+.005, D+.18, -.20, .20, 'steel', .003)      # the plate, turned up at the back for the hawse
for u in (-.27, .27):
    for x in (WX-.07, WX+.30):
        with wall(x, D+.010, -u, 'y'): bolts([(0, 0)], .013, 'steel', .009)
for s in (-1, 1): box(WX-.075, WX+.075, D+.009, WY+.075, *sorted((s*.125, s*.16)), 'black', .008); cyl((WX-.055, WY+.06, -.13), (WX-.055, WY+.06, .13), .009, 'steel'); cyl((WX+.055, WY+.06, -.13), (WX+.055, WY+.06, .13), .009, 'steel')
cyl((WX, WY, -.155), (WX, WY, -.31), .058, 'black', seg=16, b=.006); [lathe([(.057, -.18-.022*k), (.062, -.183-.022*k), (.062, -.190-.022*k), (.057, -.193-.022*k)], 'black', 'z', WX, WY, 0, 18, cap=False) for k in range(1)]
cyl((WX, WY, .155), (WX, WY, .275), .070, 'black', seg=16, b=.008); cyl((WX, WY, .27), (WX, WY, .285), .052, 'steel', seg=16)
with wall(WX, WY, .285, 'z'): ring(.038, 6, .006, 'steel', 0, .004)
cyl((WX, WY+.065, .215), (WX, WY+.10, .215), .012, 'steel'); box(WX-.045, WX+.012, WY+.096, WY+.108, .203, .227, 'knob_red', .004)      # the clutch: free spool or in gear
box(WX-.06, WX+.06, WY+.07, WY+.135, -.16, .165, 'black', .012)
with wall(WX-.06, WY+.103, 0, '-x'): quad(-.10, .10, -.018, .018, .002, 'decal_white'); quad(-.07, .07, -.005, .005, .0035, 'decal_black')
for s in (-1, 1): hose([(WX+.055, WY+.10, s*.05), (WX+.17, WY+.06, s*.05), (HX-.10, D+.05, s*.05), (HX, D+.10, s*.06), (3.63, D+.10, s*.06+.12)], .010, 'knob_red' if s > 0 else 'rubber')
for z0, z1, y0, y1 in ((-.135, .135, WY-.050, WY-.026), (-.135, .135, WY+.026, WY+.050), (-.135, -.105, WY-.03, WY+.03), (.105, .135, WY-.03, WY+.03)): box(WX-.135, WX-.112, y0, y1, z0, z1, 'alu', .008)
with on(empty('winch_drum', (WX, WY, 0))):
    cyl((0, 0, -.13), (0, 0, .13), .030, 'steel', seg=16)
    for s in (-1, 1): cyl((0, 0, s*.112), (0, 0, s*.122), .062, 'steel', seg=20)
    lathe([(.030, -.112)] + [(.039 if k % 2 else .043, -.110 + k*.01375) for k in range(17)] + [(.030, .112)], 'load_tape', 'z', seg=12, cap=False)
HK = WX-.135-.06
with on(empty('winch_hook', (HK, WY, 0))):
    cyl((.030, 0, 0), (.165, 0, 0), .008, 'load_tape')      # the rope's end: the rest is drawn from the hawse to here (js/planetrailer.js)
    lathe([(.010, -.012), (.018, -.008), (.018, .008), (.010, .012)], 'steel', 'z', .018, 0, 0, 12, ring=True)
    rail([(.010, 0, 0), (-.035, .0, 0), (-.075, .022, 0), (-.115, .012, 0), (-.125, -.020, 0), (-.098, -.042, 0), (-.066, -.034, 0)], .0085, 'iron', .02, 8); rail([(-.038, -.004, 0), (-.050, -.022, 0), (-.068, -.036, 0)], .0035, 'steel', .01, 5)
    flat([(-.03, .0, .004), (-.03, .0, -.004), (-.015, -.13, -.02), (-.015, -.13, .02)], 'decal_red'); flat([(-.03, .0, -.004), (-.03, .0, .004), (-.015, -.13, .02), (-.015, -.13, -.02)], 'decal_red')
box(HX-.055, HX-.018, .86, .98, .50, .57, 'black', .004); box(HX-.050, HX-.030, .90, 1.03, .513, .557, 'lever_yellow', .006)
with wall(HX-.050, .985, .535, '-x'): quad(-.008, .008, .008, .024, .002, 'bit_green'); quad(-.008, .008, -.022, -.006, .002, 'decal_red')
SX, SY = 3.32, D+.27
with on(empty('ctl_spare', (SX, SY, -.78), ry=math.radians(-90))): tyre_on(WR, WW, .168, 1, 0, 24)      # (in the road wheels' own frame: tyre and rim are theirs, kept in the file once)
cyl((SX-.06, SY, -.78), (HX, SY, -.78), .014, 'steel'); box(HX-.022, HX-.008, SY-.05, SY+.05, -.98, -.56, G, .002); box(HX-.02, HX+.02, SY-.02, SY+.02, -1.12, -.42, G, .003); box(SX-.052, SX-.035, SY-.05, SY+.05, -.83, -.73, 'steel', .003); cyl((SX-.075, SY, -.78), (SX-.05, SY, -.78), .024, 'steel', seg=6)

# --- rear: hinge eyes for the ramp, its latch posts, lamps, plate
RY = .600
for z in (-1.0, -.5, 0, .5, 1.0): box(XR-.020, XR+.01, RY-.024, RY+.014, z-.05, z+.05, G, .004)
for s in (-1, 1):
    box(XR+.005, XR+.055, .60, 1.00, *sorted((s*1.185, s*1.235)), G, .004); cyl((XR+.03, .96, s*1.16), (XR+.03, .96, s*1.27), .009, 'steel'); lathe([(.007, -.004), (.022, -.004), (.022, .004), (.007, .004)], 'knob_red', 'z', XR+.03, .96, s*1.27, 12, ring=True)
    with wall(XR, .515, s*1.03, '-x'):
        box(-.16, .16, -.045, .045, -.004, .028, 'black', .006); box(-.15, -.05, -.036, .036, .02, .036, 'lamp_red', .004); box(-.045, .045, -.036, .036, .02, .036, 'lamp_red', .004); box(.05, .15, -.036, .036, .02, .036, 'lamp_amber', .004)
    with wall(XR, .515, s*.72, '-x'): flat([(-.05, -.04, .003), (.05, -.04, .003), (0, .045, .003)], 'decal_red')
    for x, m in ((3.35, 'lamp_white'), (1.1, 'lamp_amber'), (-1.6, 'lamp_amber'), (-3.3, 'lamp_red')):
        with wall(x, .545, s*HW, 'z' if s > 0 else '-z'): box(-.035, .035, -.014, .014, -.004, .018, 'black', .003); box(-.03, .03, -.010, .010, .012, .026, m, .003)
with wall(XR, .515, 0, '-x'): box(-.17, .17, -.05, .055, -.004, .006, 'black', .003); quad(-.152, .152, -.038, .038, .0075, 'decal_white'); text('KELO 1', .052, 'decal_black', .009); [box(u-.02, u+.02, .055, .072, -.004, .03, 'black', .003) for u in (-.09, .09)]

# --- the ramp: drawn level along -x from its hinge
RL = 2.05
with on(empty('ramp', (XR-.035, RY, 0))):
    cyl((0, 0, -1.16), (0, 0, 1.16), .011, 'steel', seg=8)
    for z in (-.75, -.25, .25, .75): cyl((0, 0, z-.17), (0, 0, z+.17), .019, G, seg=10); box(-.05, .0, -.016, .016, z-.17, z+.17, G, .003)
    for s in (-1, 1): box(-RL+.10, -.03, -.02, .03, *sorted((s*1.11, s*1.155)), G, .004)
    for i in range(9): x = -.055 - i*(RL-.22)/8; box(x-.02, x+.02, -.018, .020, -1.12, 1.12, G, .003)
    prism([(-RL+.13, .022), (-RL+.13, -.018), (-RL, -.022), (-RL, -.014)], -1.155, 1.155, G, b=.002)
    for z, h in ((-.85, .17), (.85, .17), (0, .13)):                                                # the runners his airplane's three wheels take: open mesh with bars
        for a in (z-h, z+h-.012): box(-RL+.12, -.03, .018, .034, a, a+.012, G, 0)
        k = 22
        for i in range(k): x = -.06 - i*(RL-.22)/(k-1); prism([(x-.007, .0215), (x+.007, .0215), (x, .0335)], z-h, z+h, 'steel', b=0) if k == 0 else [flat([(x-c*w_, y, z-h), (x-c*w_, y, z+h), (x+c*w_, y, z+h), (x+c*w_, y, z-h)], 'alu') for c, y, w_ in ((1, .034, .010), (-1, .026, .010))]
    for s in (-1, 1):
        for x0, x1 in ((-.06, -1.0), (-1.0, -1.9)): cyl((x0, -.004, s*.55), (x1, -.004, s*.32), .008, 'steel', seg=4, cap=False)
    for s in (1,): rail([(-1.72, .0, s*1.15), (-1.72, .0, s*1.19), (-1.52, .0, s*1.19), (-1.52, .0, s*1.15)], .008, 'steel', .02)

# --- the wing posts: drawn swung in. The wing stands on its leading edge between the body and them
for n_, s in (('L', -1), ('R', 1)):
    for i, x in enumerate(RACKS):
        for y0, y1, r in ((.50, D+.10, .036),): cyl((x, y0, s*POST_Z), (x, y1, s*POST_Z), r, G, seg=16)
        box(x-.06, x+.06, D-.002, D+.008, *sorted((s*(POST_Z-.075), s*(HW-.03))), G, .003); box(x-.03, x+.03, .53, .56, *sorted((s*(POST_Z-.01), s*1.218)), G, .002)
        with on(empty('rack_%s%d' % (n_, i + 1), (x, D, s*POST_Z))):
            K = CRADLE - .035; U = 1.40; inb = lambda z: s*(z - POST_Z)              # (z: metres from the trailer's middle, on this side)
            Y = 'paint_yellow'
            cyl((0, -.05, 0), (0, U+.05, 0), .026, Y, seg=14); lathe([(.026, .098), (.040, .10), (.040, .125), (.026, .127)], Y, 'y', seg=16, cap=False); cyl((0, U+.05, 0), (0, U+.058, 0), .029, 'black', seg=14)
            cyl((-.055, .115, 0), (.055, .115, 0), .007, 'steel'); lathe([(.005, -.003), (.018, -.003), (.018, .003), (.005, .003)], 'knob_red', 'x', .057, .115, 0, 10, ring=True)
            box(-.02, .02, K-.05, K-.01, *sorted((inb(.43), 0)), Y, .004); box(-.018, .018, U-.02, U+.02, *sorted((inb(.70), 0)), Y, .004)
            plate([(0, K-.03, inb(1.10)), (0, K-.03, inb(.80)), (0, K-.32, inb(1.105))], .008, Y); plate([(0, U-.01, inb(1.10)), (0, U-.01, inb(.88)), (0, U-.22, inb(1.105))], .008, Y)
            # the cradle: a steel trough lined with thick padding, the leading edge's shape cut into it
            zc = (WING_Z[0] + WING_Z[1])/2
            for a, b in ((.425, .44), (.685, .70)): box(-.09, .09, K-.012, K+.13, *sorted((inb(a), inb(b))), Y, .003)
            box(-.09, .09, K-.012, K, *sorted((inb(.425), inb(.70))), Y, .003)
            P = [(.439, K-.001), (.439, K+.15), (.465, K+.155), (.49, K+.085), (zc-.03, K+.045), (zc, K+.035), (zc+.03, K+.045), (.635, K+.085), (.660, K+.155), (.686, K+.15), (.686, K-.001)]
            prism([(inb(z), y) for z, y in P], -.085, .085, 'seat_pad', 'x', .004)
            # the pad for the underside
            box(-.10, .10, U-.10, U+.10, *sorted((inb(.700), inb(.712))), Y, .004); box(-.095, .095, U-.095, U+.095, *sorted((inb(.648), inb(.701))), 'seat_pad', .012)
            [box(.085, .136, K+.06, K+.075, *sorted((inb(a), inb(b))), Y, 0) for a, b in ((.425, .44), (.685, .70))]          # the ears the wing's strap hooks on
            for y in ROLL_Y: cyl((-.02, y, 0), (-.082, y, 0), .008, Y, seg=6); cyl((-.080, y, 0), (-.080, y + .022, 0), .006, Y, seg=5)      # the pegs a rolled up strap hangs on
            box(.018, .030, .55, .75, -.012, .012, 'black', .003); rail([(.02, .57, 0), (.055, .57, 0), (.055, .73, 0), (.02, .73, 0)], .007, 'black', .02)
# --- what ties him down: straps (shown once they are on; until then they hang rolled up on the posts: roll_*), rings in the deck, chocks
def ring_at(x, z, turn=0):
    with at(x, D, z, ry=turn): box(-.045, .045, -.001, .005, -.03, .03, 'steel', .002); rail([(-.03, .006, -.012), (-.03, .008, .035), (.03, .008, .035), (.03, .006, -.012)], .0065, 'steel', .02, 3, 1); box(-.036, .036, .003, .013, -.018, -.004, 'steel', .002)
GX, GZ, GR = PLANE_X + .55, .85, .19
RING_X = (GX-.42, GX+.40)
for s in (-1, 1):
    for x in RING_X: ring_at(x, s*GZ + s*.0, 90)
    ring_at(PLANE_X-3.42, s*.42, 0 if s > 0 else 180)
    ring_at(2.55, s*1.10, 0)
def band(P, side, w=.036, t=.0035, m='load_tape'):
    """A webbing band through the points P, w wide along `side`."""
    side = Vector(side).normalized() * w / 2; P = [Vector(p) for p in P]; R = []
    for i, p in enumerate(P):
        d = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized(); u = d.cross(side).normalized() * t / 2; R.append([p-side-u, p+side-u, p+side+u, p-side+u])
    loft(R, m)
def ratchet(p, d, side):
    """A ratchet buckle lying on the band at p, along d."""
    d, side = Vector(d).normalized(), Vector(side).normalized(); u = d.cross(side).normalized(); u = u if u.y > 0 else -u; p = Vector(p)
    q = lambda a, b, c: tuple(p + d*a + side*b + u*c)
    for b in (-.026, .026): plate([q(-.05, b, -.002), q(.05, b, -.002), q(.055, b, .020), q(0, b, .034), q(-.05, b, .018)], .004, 'steel')
    for a, c, r in ((-.036, .008, .006), (.0, .018, .010), (.036, .008, .006)): cyl(q(a, -.028, c), q(a, .028, c), r, 'steel', seg=5)
    plate([q(.0, -.022, .030), q(.0, .022, .030), q(.105, .022, .040), q(.105, -.022, .040)], .006, 'black')
def roll(name, post, y):
    '''A strap rolled up on its peg, its buckle on the outside of the roll, its end hanging down.'''
    with on(empty(name, (-.052, y, 0), parent=bpy.data.objects['rack_' + post])):
        a, b = -.018, .018; lathe([(.012, a), (.034, a), (.036, a + .003), (.038, a), (.058, a), (.058, b), (.038, b), (.036, b - .003), (.034, b), (.012, b)], 'load_tape', 'x', 0, 0, 0, 16, ring=True)
        band([(0, .02, .0585), (0, -.03, .0595), (0, -.09, .054), (0, -.15, .056), (0, -.20, .050)], (1, 0, 0), t=.003)
        ratchet((0, -.055, -.028), (0, -.45, 1), (1, 0, 0))
for n_ in ('L1', 'L2', 'R1', 'R2'): roll('roll_wing_' + n_, n_, ROLL_Y[1])
for n_, p in (('gear_L', 'L1'), ('gear_R', 'R1'), ('tail', 'R2')): roll('roll_' + n_, p, ROLL_Y[0])
for n_, s in (('L', -1), ('R', 1)):
    with on(empty('strap_gear_' + n_, (GX, D, s*GZ))):      # over the tyre, fore and aft down to its rings
        r = GR + .003; c = Vector((0, GR, 0)); a0, a1 = (Vector((RING_X[0]-GX, .035, 0)), Vector((RING_X[1]-GX, .035, 0)))
        def tang(p, sgn):
            v = p - c; L = math.hypot(v.x, v.y); b = math.atan2(v.y, v.x); return b + sgn*math.acos(r/L)
        t0, t1 = tang(a0, -1) % (2*math.pi), tang(a1, 1) % (2*math.pi); t1 = t1 if t1 < t0 else t1 - 2*math.pi
        arc = [c + Vector((r*math.cos(t0 + (t1-t0)*k/14), r*math.sin(t0 + (t1-t0)*k/14), 0)) for k in range(15)]
        band([a0, a0.lerp(arc[0], .5)] + arc + [arc[-1].lerp(a1, .5), a1], (0, 0, 1)); mid = a0.lerp(arc[0], .45); ratchet(mid + (arc[0]-a0).cross(Vector((0, 0, 1))).normalized()*(-.0), arc[0]-a0, (0, 0, 1))
        for a, k in ((a0, -1), (a1, 1)): rail([tuple(a + Vector((0, .002, -.02))), tuple(a + Vector((k*.018, -.012, 0))), tuple(a + Vector((k*.004, -.030, 0)))], .004, 'steel', .008); cyl(tuple(a + Vector((0, 0, -.022))), tuple(a + Vector((0, 0, .022))), .0045, 'steel', seg=4)
for n_, s in (('L', -1), ('R', 1)):       # over each wing: up its top, across the trailing edge, down its underside outside the folded struts
    for i, x in enumerate(RACKS):
        with on(empty('strap_wing_%s%d' % (n_, i + 1), (x + .117, D, s*POST_Z))):
            K = CRADLE - .035; P = [Vector((0, y, s*(z - POST_Z))) for z, y in ((.4325, K+.05), (.434, K+.16), (.472, K+.30), (.476, 1.6), (.50, 2.1), (.545, 2.325), (.575, 2.335), (.605, 2.29), (.70, 1.72), (.704, .80), (.6925, K+.16), (.6925, K+.05))]
            band(P, (1, 0, 0)); ratchet(P[8].lerp(P[9], .62), P[9]-P[8], (1, 0, 0))
            for p in (P[0], P[-1]): box(-.022, .022, K+.045, K+.08, p.z-.007, p.z+.007, 'steel', 0)
with on(empty('strap_tail', (PLANE_X-3.42, D, 0))):         # over the tail spring, side to side
    top = .245; P = [Vector((0, .035, -.40)), Vector((0, top-.03, -.06)), Vector((0, top, -.02)), Vector((0, top, .02)), Vector((0, top-.03, .06)), Vector((0, .035, .40))]
    band(P, (1, 0, 0)); ratchet(P[0].lerp(P[1], .45), P[1]-P[0], (1, 0, 0))
    for a, k in ((P[0], -1), (P[-1], 1)): cyl(tuple(a + Vector((-.022, 0, 0))), tuple(a + Vector((.022, 0, 0))), .0045, 'steel'); rail([tuple(a + Vector((-.02, .002, 0))), tuple(a + Vector((0, -.012, k*.018))), tuple(a + Vector((0, -.030, k*.004)))], .004, 'steel', .008)
for i, (x, s, k) in enumerate(((GX, -1, 1), (GX, -1, -1), (GX, 1, 1), (GX, 1, -1))):
    with on(empty('chock_%d' % (i + 1), (x + k*.165, D + .004, s*GZ))):
        f = lambda u, v: (k*u, v); prism([f(-.055, 0), f(.115, 0), f(.115, .02), f(.055, .105), f(.035, .105), f(.0, .045), f(-.04, .012)], -.055, .055, 'lever_yellow', b=.004); rail([(k*.10, .02, -.0), (k*.135, .035, 0), (k*.10, .05, 0)], .004, 'load_tape', .01)

# --- where things take hold (metres, the deck's frame)
empty('mark_coupler', (C0, .4625, 0)); empty('mark_hawse', (WX-.137, WY, 0)); empty('mark_plane', (PLANE_X, D, 0))
for n_, s in (('L', -1), ('R', 1)): empty('mark_wing_' + n_, ((RACKS[0] + RACKS[1])/2, D + CRADLE, s*(WING_Z[0] + WING_Z[1])/2))
empty('mark_remote', (HX-.045, .97, .535)); empty('mark_clutch', (WX-.02, WY+.105, .215)); empty('mark_jack_crank', (JX+.12, .90, JZ)); empty('mark_ramp_grip', (XR-.035-1.62, RY, 1.19)); empty('mark_box', (BX1, BY+BH, 0))
def once(path):
    """What is there more than once (the wheels of a side, the wing posts, the chocks) is kept in the file once."""
    import json, struct, hashlib
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); B = b[28+n:]; A, V = J['accessors'], J['bufferViews']; out, seen, views, accs, to = bytearray(), {}, [], [], {}
    for i, a in enumerate(A):
        v = V[a['bufferView']]; d = B[v['byteOffset']:v['byteOffset'] + v['byteLength']]; k = (hashlib.sha1(d).digest(), a['componentType'], a['type'], a['count'])
        if k not in seen:
            while len(out) % 4: out.append(0)
            views.append({**v, 'byteOffset': len(out)}); out.extend(d); accs.append({**a, 'bufferView': len(views) - 1, **({'min': [math.floor(q*1e4)/1e4 for q in a['min']], 'max': [math.ceil(q*1e4)/1e4 for q in a['max']]} if 'min' in a else {})}); seen[k] = len(accs) - 1
        to[i] = seen[k]
    for m in J['meshes']:
        for p in m['primitives']: p['attributes'] = {k: to[i] for k, i in p['attributes'].items()}; p['indices'] = to[p['indices']]
    first, mesh = {}, {}
    for i, m in enumerate(J['meshes']): mesh[i] = first.setdefault(json.dumps(m['primitives'], sort_keys=True), i)
    keep = sorted(set(mesh.values())); at = {i: k for k, i in enumerate(keep)}
    for d in J['nodes']:
        if 'mesh' in d: d['mesh'] = at[mesh[d['mesh']]]
    while len(out) % 4: out.append(0)
    J['meshes'] = [{k: q for k, q in J['meshes'][i].items() if k != 'name'} for i in keep]; J['accessors'], J['bufferViews'], J['buffers'] = accs, views, [{'byteLength': len(out)}]
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out))
    print('VKIT once %d meshes, %.0f KB' % (len(keep), os.path.getsize(path) / 1024))
    if os.path.getsize(path) >= 420*1024: raise SystemExit('VKIT TOO BIG')
try: finish('planetrailer', share=True)
except SystemExit as e: print(e)      # (weighed before what is there twice is put together)
once(os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/vehicles/planetrailer.glb')))
if os.environ.get('RENDER_DIR'): render(os.environ['RENDER_DIR'] + '/planetrailer.png', views=('front3q', 'side', 'rear3q'))
