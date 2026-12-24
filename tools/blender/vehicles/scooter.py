# Kelo's own stand-up electric scooter (js/gearmodels.js electricScooterModel).
# blender -b --python tools/blender/vehicles/scooter.py  ->  assets/models/vehicles/scooter.glb
#
# Sized to him, as the drawn one was (js/gearmodels.js, units / 1.6): wheels 0.256 m across at x -0.35 and 0.3625, the deck's mat 0.134 m up, bars 0.8625 m up
# at x 0.275, his hands 0.175 m off the middle. Parts the game moves: wheel_F, wheel_R, steerPivot (fork, stem, bars; turns about the steering line at x 0.325),
# kickstand; parts it lights: headlight, taillight, ledL, ledR. The look is est. from pictures of commuter scooters: a battery deck with its grooved mat, a
# folding neck with lever and clamp, a hub motor in front, a disc behind, mudguards, cable, bell, brake lever, thumb throttle, display.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import look, vkit
body = begin(); P, A, B, S = 'scooter_slate', 'alu', 'black', 'steel'
colour(P, 0x1e293b, .45, .36); colour('lever_blue', 0x38bdf8, 0, .3); colour('scooter_blue', 0x0ea5e9, .35, .38); C = 'scooter_blue'
for n, c in (('glow_red', 0xef4444), ('glow_white', 0xfef9c3), ('glow_blue', 0x0ea5e9)): vkit._mats[n] = mat(n, c, metal=0, rough=.3, emit=c, emit_strength=1)
U = 1.6; R = .205/U; XF, XR = .58/U, -.56/U; SX, SY = .52/U, .36/U; BX, BY = .44/U, 1.38/U; V = Vector
def tyre(motor):
    lathe([(R-.037, -.019), (R-.029, -.026), (R-.010, -.023), (R-.0005, -.010), (R-.0005, .010), (R-.010, .023), (R-.029, .026), (R-.037, .019)], 'tyre', seg=30, cap=False)
    for s in (1, -1): lathe([(R-.0002, s*.004), (R-.0025, s*.0055), (R-.0002, s*.007)], B, seg=30, cap=False)
    lathe([(R-.034, .021), (R-.041, .023), (R-.049, .013), (R-.049, -.013), (R-.041, -.023), (R-.034, -.021)], A, seg=26, cap=False)
    if motor:
        lathe([(0, -.029), (.028, -.029), (.058, -.023), (R-.046, -.017), (R-.046, .017), (.058, .023), (.028, .029), (0, .029)], B, seg=24, cap=False)
        for s in (1, -1):
            for k in range(6): a = k*math.pi/3; lathe([(.0038, s*.0225), (.0038, s*.0275), (0, s*.028)], S, x=.044*math.cos(a), y=.044*math.sin(a), seg=6, cap=False)
    else:
        lathe([(.011, -.034), (.021, -.027), (.021, .027), (.011, .034)], B, seg=12)
        for i in range(6):
            with at(rz=60*i): prism([(.017, -.0095), (R-.047, -.0065), (R-.047, .0065), (.017, .0095)], -.009, .009, B, b=0)
        lathe([(.025, .0285), (.050, .0285), (.050, .0300), (.018, .0300)], S, seg=20, cap=False)
    cyl((0, 0, -.046), (0, 0, .046), .0055, S)
def guard(x, a0, a1, y=R):
    n = 10; T_ = [math.radians(a0 + (a1-a0)*i/n) for i in range(n+1)]
    loft([[(x + r*math.cos(t), y + r*math.sin(t), z) for r, z in ((R+.007, -.033), (R+.014, -.022), (R+.014, .022), (R+.007, .033), (R+.0105, .021), (R+.0105, -.021))] for t in T_], P)
with on(empty('wheel_R', (XR, R, 0))): tyre(False)
with on(empty('wheel_F', (XF, R, 0))): tyre(True)
# --- the deck: a box with rounded sides, the mat's grooves, end caps, the charging flap, the rear fork with its caliper and mudguard
D0, D1, TOP = -.232, .262, .215/U; DK = [(-.024, .068), (-.024, -.068), (-.014, -.082), (.014, -.082), (.022, -.074), (.022, .074), (.014, .082), (-.014, .082)]; Y = TOP - .027
loft([[(x, Y + y*k, z*k) for y, z in DK] for x, k in ((D0, .80), (D0+.012, 1), (D1-.018, 1), (D1, .82))], P)
box(D0+.018, D1-.040, Y+.0215, TOP-.002, -.066, .066, 'rubber', 0)
for i in range(9): z = -.054 + i*.0135; box(D0+.024, D1-.046, TOP-.0025, TOP, z-.0035, z+.0035, 'rubber', 0)
for s in both():
    prism([(D0+.020, Y+.014), (D0+.020, Y-.016), (XR+.02, R-.015), (XR-.018, R-.013), (XR-.018, R+.013), (XR+.02, R+.018)], .038, .046, P, b=0); lathe([(.010, .044), (.010, .055), (0, .057)], S, x=XR, y=R, seg=6, cap=False)
    box(D0-.002, D0+.024, Y-.016, Y+.014, .034, .062, P, 0); box(D0+.05, D0+.08, Y-.005, Y+.005, .081, .0832, 'lamp_amber', 0)
box(XR-.012, XR+.030, R+.012, R+.040, .024, .040, B, .003)      # the caliper on the disc
guard(XR, 21, 172); box(-.219, -.194, Y+.012, .186, -.020, .020, P, .003); q = math.radians(168); box(XR + (R+.012)*math.cos(q) - .020, XR + (R+.012)*math.cos(q) + .003, R + (R+.012)*math.sin(q) - .016, R + (R+.012)*math.sin(q) + .018, -.026, .026, B, .003)
with on(empty('taillight', (-.71/U, .37/U, 0))): tx, ty = XR + (R+.012)*math.cos(q) - .020 + .71/U, R + (R+.012)*math.sin(q) - .37/U; box(tx-.005, tx+.003, ty-.011, ty+.013, -.021, .021, 'glow_red', .002)
for n, s in (('ledL', -1), ('ledR', 1)):
    with on(empty(n, (-.04/U, .165/U, s*.145/U))): z = s*(.0835 - .145/U); y = Y - .165/U; box(-.200, .210, y-.0045, y+.0045, z-.0025, z+.0015, 'glow_blue', 0)
# --- the neck: from the deck up to the head, its hinge with the lever; the head's tube on the steering line
ax = (V((BX, BY)) - V((SX, .40/U))).normalized(); L = lambda h: V((SX, .40/U)) + ax*((h - .40/U)/ax.y)
h0, h1 = L(.235), L(.330)
loft([[(x + a, y, z*w) for a, z in ((0, -1), (0, 1), (d, 1), (d, -1))] for x, y, w, d in ((.200, Y+.015, .048, .058), (.232, .175, .034, .056), (h0.x-.036, .248, .029, .052), (h1.x-.033, .318, .027, .050))], P, b=.004)
cyl((h0.x, h0.y, 0), (h1.x, h1.y, 0), .027, P, seg=14); cyl((h1.x-.028, h1.y-.022, -.038), (h1.x-.028, h1.y-.022, .038), .008, S, seg=8); rail([(h1.x-.028, h1.y-.022, .038), (h1.x-.044, h1.y-.055, .040), (h1.x-.044, h1.y-.10, .034)], .0055, C, .02, 6)
# --- what turns: fork, mudguard, stem with its clamp, bars, controls
turns = empty('steerPivot', (SX, SY, 0))
with on(turns), at(-SX, -SY):
    p, q = V((L(.225).x, .225)), V((XF, R))
    for s in both():
        loft([[(e.x+a, e.y, z) for a, z in ((-w, .036), (w, .036), (w, .044), (-w, .044))] for e, w in ((V((p.x, p.y+.008)), .018), (p.lerp(q, .5), .015), (V((q.x, q.y-.013)), .012))], P); lathe([(.010, .042), (.010, .053), (0, .055)], S, x=XF, y=R, seg=6, cap=False)
    box(p.x-.024, p.x+.024, p.y-.008, p.y+.022, -.046, .046, P, .006); guard(XF, 25, 118); box(XF-.022, XF+.004, R+R+.010, p.y+.002, -.012, .012, B, 0)
    t0, t1 = L(.318), L(BY-.004); cyl((t0.x, t0.y, 0), (t0.x+ax.x*.028, t0.y+ax.y*.028, 0), .0250, B, seg=14); cyl((h0.x, h0.y, 0), (t0.x, t0.y, 0), .019, A, seg=12); cyl((t0.x, t0.y, 0), (t1.x, t1.y, 0), .0185, A, seg=14)
    e = L(.375); box(e.x-.024, e.x+.024, e.y-.020, e.y+.020, -.024, .024, C, .007); cyl((e.x-.004, e.y, -.030), (e.x-.004, e.y, .030), .0055, S, seg=8)
    e = L(.70); cyl((e.x, e.y, 0), (e.x+ax.x*.016, e.y+ax.y*.016, 0), .0210, B, seg=12); rail([(e.x-.018, e.y+.006, 0), (e.x-.036, e.y+.010, 0), (e.x-.042, e.y+.028, 0)], .0038, S, .01, 5)
    # the bars: the head with the display, grips where his hands are, brake lever left, throttle right, the bell
    box(BX-.026, BX+.032, BY-.022, BY+.020, -.042, .042, B, .009); flat([(BX-.020, BY+.0205, -.030), (BX-.020, BY+.0205, .030), (BX+.020, BY+.0205, .030), (BX+.020, BY+.0205, -.030)], 'screen'); flat([(BX-.004, BY+.0215, -.012), (BX-.004, BY+.0215, .012), (BX+.012, BY+.0215, .012), (BX+.012, BY+.0215, -.012)], 'lever_blue')
    cyl((BX, BY, -.212), (BX, BY, .212), .0112, A, seg=10)
    for s in both():
        lathe([(.0112, .128), (.0158, .130), (.0162, .175), (.0158, .213), (.0176, .215), (.0176, .222), (0, .224)], 'rubber', x=BX, y=BY, seg=10, cap=False)
        for i in range(5): lathe([(.0160, -.003), (.0170, 0), (.0160, .003)], 'rubber', x=BX, y=BY, z=.142+i*.016, seg=10, cap=False)
    box(BX-.004, BX+.024, BY-.013, BY+.011, -.116, -.090, B, .004); rail([(BX+.017, BY-.004, -.102), (BX+.040, BY-.011, -.115), (BX+.044, BY-.015, -.190)], .0048, S, .02, 6)
    cyl((BX, BY, .092), (BX, BY, .114), .0150, B, seg=10); box(BX-.024, BX-.008, BY-.020, BY-.004, .094, .116, 'knob_red', 0); lathe([(.015, 0), (.014, .009), (.008, .015), (0, .016)], S, 'y', BX+.002, BY+.010, -.068, 10, cap=False)
    e = L(.94/U + .36/U); box(e.x+.012, e.x+.034, e.y-.018, e.y+.018, -.021, .021, B, .005)
    k = lambda h, o=.0195: (L(h).x+o, h); hose([(BX+.018, BY-.010, -.094), (BX+.058, BY-.085, -.045), (*k(.66, .030), -.014), (*k(.54, .0212), -.006)], .0028, 'rubber', n=3); hose([(*k(.54, .0212), -.006), (*k(.44, .0205), -.012), (*k(.335, .029), -.012), (*k(.29, .018), -.010)], .0028, 'rubber', n=3)
HX, HY = (.52-.01)/U, (.36+.94)/U; lx = L(HY); hl = empty('headlight', (HX-SX, HY-SY, 0), parent=turns)
with on(hl): lathe([(.0145, lx.x+.033-HX), (.0145, lx.x+.037-HX), (.010, lx.x+.040-HX), (0, lx.x+.041-HX)], 'glow_white', 'x', 0, 0, 0, 12, cap=False)
# --- the stand on its bracket
box(-.22/U-.022, -.22/U+.022, .083, Y-.020, .036, .078, P, .003)
with on(empty('kickstand', (-.22/U, .14/U, .14/U))): cyl((0, .004, -.030), (0, .004, .004), .0095, S, seg=8); cyl((0, 0, 0), (-.08/U, -.133/U, .06/U), .0062, S, seg=7); cyl((-.072/U, -.128/U, .054/U), (-.092/U, -.128/U, .070/U), .0072, 'rubber', seg=6)
finish('scooter')
