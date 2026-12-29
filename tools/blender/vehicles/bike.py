# The bicycle (js/gearmodels.js bicycleModel): a hybrid bike.
# blender -b --python tools/blender/vehicles/bike.py  ->  assets/models/vehicles/bike.glb
#
# A Trek FX 2 Disc, size M (Trek's geometry chart; bikeinsights.com): 700x35c wheels 0.692 m across, 1.06 m
# wheelbase (1.0625 here), chainstays 450 mm, bottom bracket 281 mm up, stack 557 mm, reach 397 mm, head tube
# 130 mm at 71.5 degrees, 170 mm cranks; bars 0.94 m up, 0.62 m wide. Sized to him (his hip joints are 0.65 m up): the seat tube is
# 375 mm (a small's; the M's is 445) and the saddle 0.745 m up, as low as it goes: at the M's 0.94 m his feet hung 24 cm over the pedals.
# The drawn model (js/gearmodels.js BIKE_GEO) is the same. The wheel pivots (x +-0.531, y 0.346)
# and the seat are the drawn model's. Controls: the handlebar turns on the head tube's top (ctl_handlebar, with the
# brake levers and the grips' anchors on it); the cranks and pedals turn on the bottom bracket (ctl_cranks).
# What it is made of (looks: look.py; est. from Trek's pictures): welded tubes with the stays run into the seat tube, a fork with its crown, dropouts,
# disc brakes with their calipers and hoses, 32 spokes a wheel to the hub's flanges, a chain round chainring and cassette with the derailleur, a shaped
# saddle in its clamp, pedals on their axles, a bottle in its cage, reflectors on brackets, the stand folded up beside the chainstay. The chainring turns with the cranks.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

U = 1.6; body = begin()
colour('frame_teal', 0x0d9488, .4, .35); colour('alu', 0xcbd5e1, .85, .3); colour('saddle', 0x1b1d22, 0, .6); colour('steel', 0x6b7076, .8, .4)
SAME.pop('alu'); T, A, S, B = 'frame_teal', 'alu', 'steel', 'black'
V = Vector; v3 = lambda p, z=0: V((p[0], p[1], z)); R = .346; WX = .85/U
rear, front = V((-WX, R)), V((WX, R)); bb = V((rear.x + math.sqrt(.45**2 - .065**2), R - .065)); top = V((bb.x + .397, bb.y + .557)); ha = math.radians(71.5); ax = V((-math.cos(ha), math.sin(ha))); low = top - ax*.13
SY = .745; su = (V((-.33/U, 1.42/U)) - bb).normalized(); sTop = bb + su*.375; sad = bb + su*((SY - .05 - bb.y)/su.y); CR = .17

# --- The frame: tubes welded together, the stays into the seat tube and round the wheel, their bridges, the dropouts
tube = lambda a, c, r, m=T, seg=10, r1=None: cyl(tuple(v3(a)), tuple(v3(c)), r, m, r1, seg)
tube(sTop - su*.018, top - ax*.030, .0165); tube(low + ax*.030, bb, .021); tube(bb, sTop, .0170); tube(low, top, .0225, seg=12)
for p in (low, top): tube(p - ax*.005, p + ax*.005, .0265, B, 12)
tube(sTop - su*.012, sTop + su*.012, .0215, A, 12); cyl((bb.x, bb.y, -.036), (bb.x, bb.y, .036), .0235, T, seg=12)
for s in (1, -1):
    dz = s*.062; rail([tuple(v3(bb, s*.020)), tuple(v3(bb.lerp(rear, .30), s*.036)), tuple(v3(bb.lerp(rear, .62), s*.056)), tuple(v3(rear, dz))], .0095, T, .06, 7)
    p = sTop - su*.035; rail([tuple(v3(p, s*.008)), tuple(v3(p.lerp(rear, .12), s*.036)), tuple(v3(p.lerp(rear, .5), s*.054)), tuple(v3(rear, dz))], .0080, T, .05, 7)
    prism([(rear.x-.020, R-.022), (rear.x+.020, R-.022), (rear.x+.034, R+.004), (rear.x+.004, R+.030), (rear.x-.016, R+.018)], dz-.004, dz+.004, T, b=0); cyl((rear.x, R, dz-.004*s), (rear.x, R, dz+.012*s), .010, S, seg=8)
    # the fork: crown, blades that lean out and down to the front axle
    cr = low - ax*.022; rail([tuple(v3(cr, s*.004)), tuple(v3(cr, s*.046)), tuple(v3(cr.lerp(front, .45) + V((-.006, 0)), s*.054)), tuple(v3(front, s*.058))], .0125, T, .03, 8); cyl((front.x, R, s*.052), (front.x, R, s*.070), .010, S, seg=8); cyl((front.x, R, s*.052), (front.x, R, s*.063), .018, T, seg=10)
tube(low, low - ax*.030, .020); q = (sTop - su*.035).lerp(rear, .25); cyl((q.x, q.y, -.045), (q.x, q.y, .045), .007, T, seg=6)
with at((low.x+bb.x)/2+.0, (low.y+bb.y)/2, .0224, rz=math.degrees(math.atan2(low.y-bb.y, low.x-bb.x))): text('KELO', .016, 'decal_white', .0004)
with at((low.x+bb.x)/2+.0, (low.y+bb.y)/2, -.0224, rz=math.degrees(math.atan2(low.y-bb.y, low.x-bb.x))), at(ry=180, rz=0): text('KELO', .016, 'decal_white', .0004)

# --- The handlebar turns on the head tube's top: spacers, stem, bar, grips, levers with their clamps, the bell, the hoses' upper ends
hb = empty('ctl_handlebar', (top.x, top.y, 0)); BX, BY = .6/U - top.x, 1.5/U - top.y; c = ax*.068
with on(hb):
    cyl((0, 0, 0), (ax.x*.050, ax.y*.050, 0), .0190, B, seg=12); cyl((ax.x*.048, ax.y*.048, 0), (ax.x*.090, ax.y*.090, 0), .0200, A, seg=12); cyl((c.x, c.y, 0), (BX, BY, 0), .0155, A, seg=10); cyl((BX, BY, -.024), (BX, BY, .024), .0205, A, seg=12)
    cyl((BX, BY, -.31), (BX, BY, .31), .0125, B, seg=10)
    for s in both():
        lathe([(.0125, .222), (.0165, .224), (.0165, .312), (.0185, .314), (.0185, .322), (.010, .325), (0, .325)], 'rubber', x=BX, y=BY, seg=10, cap=False)
        cyl((BX, BY, .184), (BX, BY, .202), .0185, B, seg=10); box(BX+.004, BX+.034, BY-.018, BY+.004, .168, .200, B, .004)
        rail([(BX+.026, BY-.008, .192), (BX+.052, BY-.016, .206), (BX+.060, BY-.024, .25), (BX+.056, BY-.026, .275)], .0058, A, .02, 6)
        box(BX-.012, BX+.020, BY-.034, BY-.012, .150, .182, B, .004)
    lathe([(.020, 0), (.020, .008), (.013, .020), (0, .024)], A, 'y', BX-.004, BY+.012, -.115, 12, cap=False); cyl((BX, BY, -.125), (BX, BY, -.105), .0155, B, seg=8)
    for s, z1 in ((1, .010), (-1, -.010)): hose([(BX+.030, BY-.008, s*.168), (BX+.075, BY-.020, s*.10), (BX+.060, BY-.080, s*.03), (.032, -.075, z1)], .0030, n=3)
for s, side in ((-1, 'L'), (1, 'R')): empty('mark_grip_'+side, (BX, BY, s*.28), parent=hb); empty('mark_brake_'+side, (BX+.05, BY-.02, s*.24), parent=hb)
hose([tuple(v3(top - ax*.075, .028)), tuple(v3(low + ax*.01, .026)), tuple(v3(low.lerp(bb, .5), .019)), tuple(v3(bb, .030)), tuple(v3(bb.lerp(rear, .5), .058)), (rear.x-.01, R-.03, .064)], .0030, n=3)
hose([tuple(v3(top - ax*.075, -.026)), tuple(v3(low, -.024)), (low.x+.05, low.y-.09, -.060), (front.x-.035, R+.085, -.064)], .0030, n=3)

# --- Seatpost, the saddle on its rails and clamp, the red reflector on its bracket
# (ctl_seatpost: post, saddle and reflector are one piece that slides up out of the seat tube, along its own line, for the repair stand's clamp: js/bikestand.js.
# Down, 0.15 m of it are inside)
post = empty('ctl_seatpost', (sTop.x, sTop.y, 0))
with on(post), at(-sTop.x, -sTop.y):
    e = sad - su*.012; tube(sTop - su*.150, e, .0135, A); cyl((e.x, e.y, -.020), (e.x, e.y, .020), .016, A, seg=10)
    for s in both(): rail([(sad.x-.115, SY-.030, .030), (sad.x-.07, SY-.050, .021), (sad.x+.05, SY-.050, .021), (sad.x+.13, SY-.022, .008)], .0036, S, .02, 5)
    box(e.x-.022, e.x+.022, e.y+.004, SY-.044, -.026, .026, A, .004)
    RG = []
    for x, w, h, d in ((-.150, .040, .000, .018), (-.140, .062, .003, .028), (-.10, .075, .002, .034), (-.05, .066, -.003, .034), (.0, .042, -.004, .032), (.06, .025, -.002, .030), (.12, .019, .0, .028), (.150, .015, -.002, .022), (.160, .008, -.008, .012)):
        y = SY + h - .0; RG.append([(sad.x+x, y-(d if abs(u) < .99 else d*.9), w*u) for u in (-1, 0, 1)] + [(sad.x+x, y-.012, w*1.0)] + [(sad.x+x, y-.003, w*.80), (sad.x+x, y, w*.35), (sad.x+x, y-.002, 0), (sad.x+x, y, -w*.35), (sad.x+x, y-.003, -w*.80)] + [(sad.x+x, y-.012, -w*1.0)])
    loft(RG, 'saddle')
    r_ = V((e.x-.045, e.y-.012)); box(r_.x-.012, e.x, r_.y+.006, r_.y+.014, -.006, .006, B, 0); box(r_.x-.040, r_.x-.010, r_.y-.006, r_.y+.006, -.007, .007, B, 0); box(r_.x-.048, r_.x-.038, r_.y-.022, r_.y+.022, -.026, .026, B, .003); box(r_.x-.051, r_.x-.047, r_.y-.018, r_.y+.018, -.022, .022, 'lamp_red', 0)

# --- The drive: cranks with the chainring, pedals on their axles; the chain, cassette, derailleur
c1, c2 = V((.6*CR, -.8*CR)), V((-.6*CR, .8*CR)); ck = empty('ctl_cranks', (bb.x, bb.y, 0))
with on(ck):
    cyl((0, 0, -.074), (0, 0, .074), .0115, S, seg=10); n = 26
    prism([(r*math.cos(2*math.pi*(k+f)/n), r*math.sin(2*math.pi*(k+f)/n)) for k in range(n) for f, r in ((-.25, .083), (0, .090), (.25, .083))], .0455, .0485, S, b=0)
    lathe([(.052, .0440), (.052, .0500), (.0, .0500)], B, seg=16, cap=False); lathe([(.024, .048), (.024, .066), (0, .066)], A, seg=12, cap=False)
    for i in range(5): a = 2*math.pi*i/5; plate([(.016*math.cos(a-.6), .016*math.sin(a-.6), .053), (.074*math.cos(a-.09), .074*math.sin(a-.09), .051), (.074*math.cos(a+.09), .074*math.sin(a+.09), .051), (.016*math.cos(a+.6), .016*math.sin(a+.6), .053)], .005, B)
    for p, z in ((c1, .070), (c2, -.070)):
        s = 1 if z > 0 else -1; d = p.normalized(); o = V((-d.y, d.x)); loft([[(q.x, q.y, z-.006), (q.x, q.y, z+.006), (w.x, w.y, z+.006), (w.x, w.y, z-.006)] for q, w in ((a - o*h, a + o*h) for a, h in ((-d*.016, .010), (V((0, 0)), .017), (d*.03, .0125), (p*.9, .0100), (p, .013), (p + d*.013, .008)))], A)
        cyl((p.x, p.y, z), (p.x, p.y, s*.175), .006, S, seg=8); cyl((p.x, p.y, s*.088), (p.x, p.y, s*.172), .0100, B, seg=8)
        for x0 in (-.050, .040): box(p.x+x0, p.x+x0+.010, p.y-.011, p.y+.011, s*.130-.045, s*.130+.045, B, .003)
        for z0 in (s*.130-.045, s*.130+.036): box(p.x-.045, p.x+.045, p.y-.008, p.y+.0105, z0, z0+.009, B, 0)
        for x0 in (-.0515, .0505): box(p.x+x0-.0008, p.x+x0+.0008, p.y-.007, p.y+.007, s*.130-.022, s*.130+.022, 'lamp_amber', 0)
empty('mark_pedal_R', (c1.x, c1.y + .011, .13), parent=ck); empty('mark_pedal_L', (c2.x, c2.y + .011, -.13), parent=ck)
cog = V((rear.x+.012, R-.070)); belt(.047, .0070, [(bb.x, bb.y, .0850), (rear.x, R, .034), ], t=.0070, m='chain')
for r, z in ((.050, .030), (.044, .036), (.038, .042), (.032, .047)): lathe([(.018, z-.0012), (r, z-.0012), (r, z+.0012), (.018, z+.0012)], S, x=rear.x, y=R, seg=18, ring=True)
cyl((rear.x, R, .026), (rear.x, R, .058), .0185, S, seg=12)
prism([(rear.x-.004, R-.010), (rear.x+.012, R-.014), (cog.x+.022, cog.y+.026), (cog.x+.004, cog.y+.020)], .050, .066, B, b=.003); prism([(cog.x+.024, cog.y+.026), (cog.x+.002, cog.y+.022), (cog.x-.004, cog.y-.052), (cog.x+.014, cog.y-.056)], .038, .056, B, b=.003)
for y in (cog.y+.010, cog.y-.044): lathe([(.019, .0445), (.019, .0495), (0, .0495)], S, x=cog.x+.008, y=y, seg=10)
# --- Brakes, bottle, stand
prism([(front.x-.060, R+.050), (front.x-.030, R+.045), (front.x-.030, R+.095), (front.x-.055, R+.095)], -.064, -.038, B, b=.004); prism([(rear.x+.020, R+.040), (rear.x+.062, R+.022), (rear.x+.070, R+.046), (rear.x+.030, R+.066)], -.064, -.038, B, b=.004)
m = low.lerp(bb, .52); dt = (low - bb).normalized(); nn = V((-dt.y, dt.x)); f = lambda a, b: m + dt*a + nn*b; k = .021 + .040
cyl(tuple(v3(f(-.075, k))), tuple(v3(f(.085, k))), .0365, 'bit_steel', seg=14, b=.006); cyl(tuple(v3(f(.083, k))), tuple(v3(f(.108, k))), .024, 'bit_black', seg=12); cyl(tuple(v3(f(.106, k))), tuple(v3(f(.122, k))), .011, 'bit_black', seg=8)
for a in (-.055, .035): cyl(tuple(v3(f(a-.004, k))), tuple(v3(f(a+.004, k))), .0385, B, seg=14)
loft([[tuple(v3(f(a, .018), z)) for a, z in ((-.082, -.008), (.05, -.008), (.05, .008), (-.082, .008))], [tuple(v3(f(a, .030), z)) for a, z in ((-.082, -.008), (.05, -.008), (.05, .008), (-.082, .008))]], B); cyl(tuple(v3(f(-.081, k))), tuple(v3(f(-.074, k))), .030, B, seg=12); loft([[tuple(v3(f(-.082, h), z)) for z in (-.008, .008)] + [tuple(v3(f(-.074, h), z)) for z in (.008, -.008)] for h in (.018, k)], B)
w = bb.lerp(rear, .22); box(w.x-.016, w.x+.016, w.y-.016, w.y+.014, -.052, -.022, B, .003); rail([(w.x, w.y-.008, -.050), (w.x-.01, w.y-.012, -.074), (w.x-.27, w.y+.030, -.082), (w.x-.285, w.y+.030, -.090)], .0065, A, .02, 6)

# --- The wheels: tyre with its tread, rim, hub and flanges, spokes crossing to them, the brake disc left, a valve and a reflector
for nm, x in (('wheel_F', WX), ('wheel_R', -WX)):
    with on(empty(nm, (x, R, 0))):
        r = R - .0175; lathe([(r + .0175*math.cos(a), .0175*math.sin(a)) for a in [math.radians(d) for d in (-150, -100, -60, -25, 0, 25, 60, 100, 150)]], 'tyre', seg=44, ring=True)
        lathe([(R-.034, -.0125), (R-.030, -.0125), (R-.030, .0125), (R-.034, .0125), (R-.052, .0060), (R-.052, -.0060)], B, seg=44, ring=True)
        lathe([(.008, -.052), (.012, -.050), (.012, -.040), (.024, -.038), (.024, -.034), (.013, -.030), (.013, .022), (.022, .025), (.022, .029), (.010, .031), (.008, .052)], A, seg=12)
        for i in range(32):
            a = 2*math.pi*i/32; z = .027 if i % 2 else -.036; b = a + (.95 if i % 4 < 2 else -.95); cyl((.021*math.cos(b), .021*math.sin(b), z), ((R-.050)*math.cos(a), (R-.050)*math.sin(a), z*.08), .0013, S, seg=3, cap=False)
        lathe([(.080, -.0420), (.080, -.0400), (.064, -.0400), (.064, -.0420)], S, seg=32, ring=True)
        for i in range(6): a = math.pi*i/3; plate([(.018*math.cos(a), .018*math.sin(a), -.041), (.068*math.cos(a+.32), .068*math.sin(a+.32), -.041), (.068*math.cos(a+.46), .068*math.sin(a+.46), -.041), (.020*math.cos(a+.7), .020*math.sin(a+.7), -.041)], .0018, S)
        cyl((0, -(R-.052), 0), (0, -(R-.094), 0), .003, 'bit_black', seg=5); box(.150, .215, -.012, .012, -.013, .013, 'lamp_amber', .003)

SADDLE = SY; empty('seat', (sad.x, SY-.3/U, 0)); empty('mark_hpoint', (sad.x, SADDLE+.0625, 0)); empty('mark_eye', (sad.x+.3, SADDLE+.6, 0))
finish('bike')
