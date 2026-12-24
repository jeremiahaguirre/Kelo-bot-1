# The electric kick scooter in Pacific Motors' showroom (js/lamotors.js). blender -b --python tools/blender/la-vehicles/escooter.py -> assets/models/la-vehicles/escooter.glb
#
# A commuter kick scooter of the common folding kind (1.15 m long, 1.17 m high, wheels 0.262 m across at x +-0.38, deck 0.17 m up; shapes est. from
# pictures): the deck is the battery's box with a grooved rubber mat, the neck with its folding hinge and lever, the round steering tube, bars with grips, brake
# lever, bell and display, lamp, mudguards with the red lamp, a hub motor in the front wheel, a disc at the back, the stand it leans on.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
P, S, B, TY = 'ScooterPaint', 'ScooterSteel', 'ScooterDark', 'ScooterTyre'
colour(P, 0xf59e0b, .45, .3); colour(S, 0xcbd5e1, .8, .26); colour(B, 0x16191f, .1, .6); colour(TY, 0x17181a, 0, .9); colour('ScooterHead', 0xfff8e6, 0, .2)
SAME.update({'steel': 'ScooterSteel', 'chrome': 'ScooterSteel'}); body = start(); R, WX = .131, .38; A = math.radians(97.5); ax = Vector((math.cos(A), math.sin(A))); f0 = Vector((WX, R)); at_ = lambda h: f0 + ax*((h-R)/ax.y)
# wheels
for x in (WX, -WX):
    lathe([(R-.040, -.020), (R-.030, -.027), (R-.010, -.024), (R, -.010), (R, .010), (R-.010, .024), (R-.030, .027), (R-.040, .020)], TY, x=x, y=R, seg=28, cap=False)
    lathe([(R-.036, .022), (R-.044, .024), (R-.052, .014), (R-.052, -.014), (R-.044, -.024), (R-.036, -.022)], S, x=x, y=R, seg=24, cap=False)
    if x > 0: lathe([(0, -.030), (.030, -.030), (.060, -.024), (R-.048, -.018), (R-.048, .018), (.060, .024), (.030, .030), (0, .030)], B, x=x, y=R, seg=22, cap=False); [lathe([(.004, .024), (.004, .0285), (0, .029)], S, x=x+.046*math.cos(k*math.pi/3), y=R+.046*math.sin(k*math.pi/3), seg=6, cap=False) for k in range(6)]
    else:
        lathe([(.012, -.036), (.022, -.028), (.022, .028), (.012, .036)], B, x=x, y=R, seg=12)
        for i in range(6):
            with at(x, R, 0, rz=60*i): prism([(.018, -.010), (R-.050, -.007), (R-.050, .007), (.018, .010)], -.010, .010, B, b=0)
        lathe([(.026, -.0300), (.052, -.0300), (.052, -.0284), (.018, -.0284)], S, x=x, y=R, seg=18, cap=False); box(x+.018, x+.056, R+.022, R+.052, -.040, -.020, B, .004)
    cyl((x, R, -.052), (x, R, .052), .006, S)
# the deck: a box with rounded sides, its mat with grooves, edge strips, the charging flap
DK = [(-.030, .070), (-.030, -.070), (-.018, -.084), (.018, -.084), (.026, -.076), (.026, .076), (.018, .084), (-.018, .084)]
loft([[(x, .155 + y*k, z*k) for y, z in DK] for x, k in ((-.262, .80), (-.250, 1), (.250, 1), (.268, .82))], P, b=0)
box(-.240, .240, .180, .1845, -.066, .066, 'rubber', 0)
for i in range(9): z = -.054 + i*.0135; box(-.232, .232, .184, .1865, z-.0035, z+.0035, 'rubber', 0)
for s in both():
    box(-.24, .24, .149, .161, .083, .0862, B, 0); box(-.20, -.17, .150, .160, .086, .0872, 'lamp_amber', 0)
    # the rear fork, the axle nuts
    prism([(-.245, .172), (-.245, .134), (-.36, R-.016), (-.400, R-.014), (-.400, R+.014), (-.36, R+.020)], .040, .048, B, b=0); lathe([(.011, .046), (.011, .058), (0, .060)], S, x=-WX, y=R, seg=6, cap=False); box(-.262, -.235, .134, .172, .036, .066, B, 0)
    # the front fork
    p, q = at_(.29), f0; loft([[(e.x+a, e.y, z) for a, z in ((-w, .038), (w, .038), (w, .047), (-w, .047))] for e, w in ((p, .020), (p.lerp(q, .5), .016), (Vector((q.x, q.y-.014)), .013))], B); lathe([(.011, .044), (.011, .056), (0, .058)], S, x=WX, y=R, seg=6, cap=False)
box(.255, .27, .120, .19, -.055, .055, P, 0)
p = at_(.29); box(p.x-.026, p.x+.026, p.y-.016, p.y+.016, -.050, .050, B, .006)
# mudguards; the red lamp; the strut
for x, a0, a1, m in ((-WX, 35, 176, B), (WX, 20, 118, B)):
    n = 10; T_ = [math.radians(a0 + (a1-a0)*i/n) for i in range(n+1)]; loft([[(x + r*math.cos(t), R + r*math.sin(t), z) for r, z in ((R+.008, -.034), (R+.015, -.022), (R+.015, .022), (R+.008, .034), (R+.0115, .021), (R+.0115, -.021))] for t in T_], m)
box(-.285, -.245, .184, .232, -.024, .024, B, .005); box(-.530, -.510, .150, .182, -.020, .020, B, .003); box(-.5335, -.528, .154, .178, -.016, .016, 'lamp_red', 0); box(WX+.02, WX+.045, R+.135, R+.150, -.012, .012, B, 0)
# the neck: from the deck up to the head, the hinge with its lever; the steering tube, the hook
h0, h1 = at_(.300), at_(.420)
loft([[(x + a, y, z*w) for a, z in ((0, -1), (0, 1), (d, 1), (d, -1))] for x, y, w, d in ((.225, .165, .052, .060), (.262, .235, .036, .064), (h0.x-.038, .325, .030, .062), (h1.x-.034, .400, .028, .058))], P, b=.004)
cyl((h0.x, h0.y, 0), (h1.x, h1.y, 0), .029, P, seg=14); cyl((h1.x-.030, h1.y-.022, -.040), (h1.x-.030, h1.y-.022, .040), .009, S, seg=8); rail([(h1.x-.030, h1.y-.022, .040), (h1.x-.045, h1.y-.06, .042), (h1.x-.045, h1.y-.115, .036)], .006, B, .02, 6)
t0, t1 = at_(.415), at_(1.105); cyl((t0.x, t0.y, 0), (t0.x + ax.x*.030, t0.y + ax.y*.030, 0), .0265, B, seg=14); cyl((t0.x, t0.y, 0), (t1.x, t1.y, 0), .0205, P, seg=14); e = at_(.95); cyl((e.x, e.y, 0), (e.x + ax.x*.018, e.y + ax.y*.018, 0), .0225, B, seg=12); rail([(e.x-.020, e.y, 0), (e.x-.044, e.y+.004, 0), (e.x-.050, e.y+.030, 0)], .005, S, .012, 5)
# bars, grips, the display in the stem's head, the brake lever, the thumb throttle, the bell, the lamp, the cable
H = at_(1.115); box(H.x-.030, H.x+.034, H.y-.024, H.y+.022, -.045, .045, B, .010); flat([(H.x-.022, H.y+.0225, -.032), (H.x-.022, H.y+.0225, .032), (H.x+.022, H.y+.0225, .032), (H.x+.022, H.y+.0225, -.032)], 'screen')
cyl((H.x, H.y, -.215), (H.x, H.y, .215), .0125, B, seg=10)
for s in both(): lathe([(.0125, .108), (.0168, .110), (.0168, .214), (.0185, .216), (.0185, .223), (0, .225)], 'rubber', x=H.x, y=H.y, seg=10, cap=False)
box(H.x-.004, H.x+.026, H.y-.014, H.y+.012, -.098, -.070, B, .004); rail([(H.x+.018, H.y-.004, -.084), (H.x+.042, H.y-.012, -.10), (H.x+.046, H.y-.016, -.185)], .0052, S, .02, 6)
box(H.x-.026, H.x-.008, H.y-.022, H.y-.004, .078, .104, 'decal_red', 0); cyl((H.x, H.y, .076), (H.x, H.y, .100), .0165, B, seg=10); lathe([(.016, 0), (.015, .010), (.008, .017), (0, .018)], S, 'y', H.x+.002, H.y+.012, -.058, 10, cap=False)
L = at_(1.02); box(L.x+.012, L.x+.040, L.y-.018, L.y+.018, -.020, .020, B, .005); lathe([(.0155, .0395), (.012, .043), (0, .044)], 'ScooterHead', 'x', L.x, L.y, 0, 12, cap=False)
hose([(H.x+.020, H.y-.012, -.076), (H.x+.060, H.y-.09, -.040), (at_(.86).x+.034, .86, -.012), (at_(.70).x+.022, .70, -.006)], .003, 'rubber', n=3); hose([(at_(.60).x+.0225, .60, 0), (at_(.45).x+.030, .45, -.004), (.30, .30, -.040), (.255, .165, -.050)], .003, 'rubber', n=3); cyl((at_(.70).x+.0215, .70, -.006), (at_(.60).x+.0225, .60, 0), .003, 'rubber', seg=5)
# the stand, down
cyl((-.15, .128, .050), (-.185, .008, .125), .0065, B, seg=7); box(-.172, -.128, .118, .132, .032, .070, B, .003); cyl((-.180, .0065, .122), (-.192, .0065, .132), .0065, 'rubber', seg=6)
end('escooter')
