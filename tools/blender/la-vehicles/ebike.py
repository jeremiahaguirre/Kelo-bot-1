# The electric bicycle in Pacific Motors' showroom (js/lamotors.js). blender -b --python tools/blender/la-vehicles/ebike.py  ->  assets/models/la-vehicles/ebike.glb
#
# A city e-bike of the common mid-motor kind (1.80 m, wheels 0.675 m across at x +-0.556, bars 1.05 m up; shapes est. from pictures): a thick down tube with
# the battery let into it, the motor at the cranks, a suspension fork, 28 spokes a wheel, mudguards on their stays, a rack, a belt in its guard, disc brakes, a
# lamp and a display, swept bars with grips, levers and bell, a wide saddle, pedals, and the stand it stands on.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
F, S, B, TY = 'BikePaint', 'BikeSteel', 'BikeDark', 'BikeTyre'
colour(F, 0x0ea5e9, .55, .26); colour(S, 0xcbd5e1, .82, .24); colour(B, 0x16191f, .1, .6); colour(TY, 0x17181a, 0, .9)
V = Vector; v3 = lambda p, z=0: (p[0], p[1], z); SAME.update({'steel': 'BikeSteel', 'chrome': 'BikeSteel'}); body = start(); R, WX = .3375, .556
rear, front, bb = V((-WX, R)), V((WX, R)), V((-.105, .300)); hb, ht = V((.355, .640)), V((.312, .800)); ax = (ht-hb).normalized(); st = V((-.255, .700)); su = (st-bb).normalized()
tube = lambda a, c, r, m=F, seg=10, r1=None, z=0, z1=None: cyl(v3(a, z), v3(c, z if z1 is None else z1), r, m, r1, seg)
def along(a, b, sec, m, b_=.004):
    """A box-like tube from a to b in the bike's plane: sec: [(how high over the line, half width)] at both ends."""
    d = (b-a).normalized(); n = V((-d.y, d.x)); loft([[v3(p + n*h, z) for h, z in ((s[0], -s[1]*.7), (s[0], s[1]*.7), (s[0]*.5, s[1]), (-s[0]*.5, s[1]), (-s[0], s[1]*.7), (-s[0], -s[1]*.7), (-s[0]*.5, -s[1]), (s[0]*.5, -s[1]))] for p, s in ((a, sec[0]), (b, sec[1]))], m, b=0)
# the frame: down tube with the battery's lid, seat tube, low top tube, head, stays
along(bb + V((.02, .02)), hb + ax*.030, ((.044, .036), (.036, .030)), F)
d = (hb-bb).normalized(); n = V((-d.y, d.x)); p, q = bb + d*.085, bb + d*.44; along(p + n*.012, q + n*.012, ((.035, .029), (.029, .026)), B); 
with at(*v3((p+q)/2, .0265), rz=math.degrees(math.atan2(d.y, d.x))): text('KELO-E', .026, 'decal_white', .003)
with at(*v3((p+q)/2, -.0265), rz=math.degrees(math.atan2(d.y, d.x))), at(ry=180): text('KELO-E', .026, 'decal_white', .003)
tube(bb, st, .0185); tube(st - su*.055, ht - ax*.045, .0175); tube(hb - ax*.012, ht + ax*.006, .0245, seg=12)
for e in (hb - ax*.012, ht + ax*.006): tube(e - ax*.005, e + ax*.005, .028, B, 12)
for s in both():
    rail([v3(bb + V((-.03, -.005)), .030), v3(bb.lerp(rear, .35), .046), v3(bb.lerp(rear, .75), .066), v3(rear, .066)], .0105, F, .05, 7); rail([v3(st - su*.045, .012), v3((st - su*.045).lerp(rear, .15), .040), v3((st - su*.045).lerp(rear, .6), .062), v3(rear, .066)], .0085, F, .05, 7)
    prism([(rear.x-.022, R-.022), (rear.x+.022, R-.022), (rear.x+.034, R+.010), (rear.x+.006, R+.032), (rear.x-.018, R+.022)], .061, .070, F, b=0); lathe([(.011, .068), (.011, .080), (0, .082)], S, x=rear.x, y=R, seg=8, cap=False)
    # the fork: crown, stanchions, lowers, dropouts
    c = hb - ax*.038; fr = front - V((.012, 0)); tube(c, c.lerp(fr, .42), .0135, S, 10, z=.060); tube(c.lerp(fr, .34), front, .0185, B, 10, .0165, z=.060); lathe([(.012, .072), (.012, .086), (0, .088)], S, x=front.x, y=R, seg=8, cap=False)
c = hb - ax*.038; box(c.x-.024, c.x+.024, c.y-.018, c.y+.022, -.076, .076, B, .010); tube(c, hb, .020, B)
# the wheels: tyre, rim, spokes from flange to rim, hubs, discs, valves
for x, hub in ((rear.x, .030), (front.x, .022)):
    lathe([(R-.022, -.012), (R-.016, -.021), (R-.005, -.015), (R, -.005), (R, .005), (R-.005, .015), (R-.016, .021), (R-.022, .012)], TY, x=x, y=R, seg=36, cap=False)
    lathe([(R-.020, .013), (R-.034, .012), (R-.042, .005), (R-.042, -.005), (R-.034, -.012), (R-.020, -.013)], S, x=x, y=R, seg=36, cap=False)
    lathe([(.009, -.062), (.013, -.050), (hub, -.034), (hub, -.028), (hub*.7, -.020), (hub*.7, .020), (hub, .028), (hub, .034), (.013, .050), (.009, .062)], B, x=x, y=R, seg=12, cap=False)
    for i in range(28):
        s = 1 if i % 2 else -1; a = 2*math.pi*i/28; b = a + (.5 if (i//2) % 2 else -.5); cyl((x + hub*.92*math.cos(b), R + hub*.92*math.sin(b), s*.031), (x + (R-.040)*math.cos(a), R + (R-.040)*math.sin(a), s*.003), .0013, 'bit_steel', seg=3, cap=False)
    lathe([(.040, -.0480), (.080, -.0480), (.080, -.0462), (.040, -.0462)], S, x=x, y=R, seg=20, ring=True)
    for i in range(5):
        a = 2*math.pi*i/5; plate([(x + r*math.cos(a+t), R + r*math.sin(a+t), -.0471) for r, t in ((.012, -.4), (.044, -.12), (.044, .12), (.012, .4))], .002, B)
    box(x+.040, x+.088, R+.038, R+.082, -.062, -.036, B, .006) if x < 0 else box(x-.088, x-.040, R+.030, R+.078, -.062, -.036, B, .006)
    tube(V((x, R-.043)), V((x, R-.075)), .003, B, 5)
    # mudguard and its stays
    n = 16; a0, a1 = (-20, 168) if x < 0 else (62, 205); T0 = [math.radians(a0 + (a1-a0)*i/n) for i in range(n+1)]
    loft([[(x + r*math.cos(t), R + r*math.sin(t), z) for r, z in ((R+.013, -.027), (R+.021, -.015), (R+.021, .015), (R+.013, .027), (R+.0175, .013), (R+.0175, -.013))] for t in T0], B)
    for t in ((152,) if x < 0 else (190,)):
        for s in (1, -1): t_ = math.radians(t); cyl((x, R, s*.074), (x + (R+.014)*math.cos(t_), R + (R+.014)*math.sin(t_), s*.025), .0028, S, seg=5)
tube(V((rear.x+.36, R+.012)), V((bb.x-.030, bb.y+.030)), .006, B); box(front.x-.045, front.x+.0, R+.352, R+.366, -.012, .012, B, 0); tube(V((front.x-.06, R+.352)), c + V((.008, -.005)), .006, B)
box(rear.x+.055, rear.x+.075, R+.342, R+.372, -.010, .010, B, 0); 
# the motor, cranks, belt and guard, pedals
lathe([(.0, -.046), (.055, -.046), (.066, -.036), (.066, .030), (.055, .040), (0, .040)], B, x=bb.x, y=bb.y, seg=20, cap=False); prism([(bb.x-.02, bb.y+.06), (bb.x+.075, bb.y+.062), (bb.x+.085, bb.y-.01), (bb.x+.03, bb.y-.060)], -.040, .036, B, b=.008)
cyl((bb.x, bb.y, -.082), (bb.x, bb.y, .082), .011, S); belt(.054, .010, [(bb.x, bb.y, .062), (rear.x, R, .036)], t=.004, m='rubber'); lathe([(.030, .050), (.058, .050), (.058, .058), (.030, .058)], S, x=bb.x, y=bb.y, seg=24, ring=True); lathe([(.0, .058), (.034, .058)], S, x=rear.x, y=R, seg=16, cap=False)
for i in range(5): a = 2*math.pi*i/5; plate([(bb.x + r*math.cos(a+t), bb.y + r*math.sin(a+t), .054) for r, t in ((.012, -.5), (.034, -.2), (.034, .2), (.012, .5))], .005, S)
rail([(bb.x+.082, bb.y-.01, .068), (bb.x+.055, bb.y+.066, .068), (bb.x-.05, bb.y+.078, .068), (rear.x+.02, R+.052, .068)], .005, B, .04, 5); cyl((bb.x-.05, bb.y+.078, .068), (bb.x-.05, bb.y+.078, .030), .004, B, seg=5)
for k, z in ((1, .078), (-1, -.078)):
    p = bb + V((.105*k, -.128*k)); s = 1 if z > 0 else -1; d = (p-bb).normalized(); o = V((-d.y, d.x)); loft([[(e.x, e.y, z-.007), (e.x, e.y, z+.007), (w.x, w.y, z+.007), (w.x, w.y, z-.007)] for e, w in ((a - o*h, a + o*h) for a, h in ((bb - d*.014, .010), (bb, .016), (bb + d*.04, .011), (p, .011), (p + d*.012, .007)))], B)
    cyl((p.x, p.y, z), (p.x, p.y, s*.182), .006, S); box(p.x-.046, p.x+.046, p.y-.010, p.y+.010, s*.142-.044, s*.142+.044, B, .006); box(p.x-.036, p.x+.036, p.y-.0115, p.y+.0115, s*.142-.032, s*.142+.032, 'rubber', 0); box(p.x-.0475, p.x+.0475, p.y-.005, p.y+.005, s*.142-.022, s*.142+.022, 'lamp_amber', 0)
# post, saddle on its rails, the rack on its legs with the rear lamp; the stand
sp = st + su*.150; tube(st - su*.01, sp, .0145, S); tube(st - su*.012, st + su*.014, .0225, B, 10); box(sp.x-.026, sp.x+.026, sp.y-.012, sp.y+.016, -.024, .024, B, .005); SY = sp.y + .078
for s in both(): rail([(sp.x-.10, SY-.034, .045), (sp.x-.06, SY-.062, .022), (sp.x+.06, SY-.062, .022), (sp.x+.13, SY-.028, .010)], .0036, S, .02, 5)
RG = []
for x, w, h, e in ((-.140, .060, -.006, .022), (-.125, .088, .004, .040), (-.08, .100, .006, .046), (-.02, .080, .0, .044), (.05, .042, -.004, .036), (.11, .026, -.004, .030), (.145, .018, -.010, .020)): y = SY + h; RG.append([(sp.x+x, y-e, -w*.8), (sp.x+x, y-e, w*.8), (sp.x+x, y-.016, w), (sp.x+x, y-.004, w*.8), (sp.x+x, y, w*.35), (sp.x+x, y-.004, 0), (sp.x+x, y, -w*.35), (sp.x+x, y-.004, -w*.8), (sp.x+x, y-.016, -w)])
loft(RG, B)
RY = .722; rail([(-.36, RY, .058), (-.80, RY, .058), (-.80, RY, -.058), (-.36, RY, -.058)], .0065, B, .03, 6); 
for x in (-.42, -.54, -.66, -.76): cyl((x, RY, -.058), (x, RY, .058), .005, B, seg=5)
for s in both(): cyl((-.62, RY, .058), (rear.x, R+.02, .076), .0062, B, seg=6); cyl((-.36, RY, .058), (st.x-.010, st.y-.030, .014), .0055, B, seg=6)
box(-.822, -.800, RY-.022, RY+.022, -.045, .045, B, .004); box(-.827, -.820, RY-.016, RY+.016, -.038, .038, 'lamp_red', 0)
cyl((rear.x+.075, R-.012, .062), (rear.x+.115, .006, .175), .0075, B, seg=7); cyl((rear.x+.075, R-.012, .046), (rear.x+.075, R-.012, .074), .013, B, seg=8); box(rear.x+.095, rear.x+.145, 0, .012, .163, .191, 'rubber', .003)
# stem, bars, grips, levers, bell, display, the lamp, hoses
b0 = ht + ax*.075; b1 = V((.330, 1.005)); tube(ht, b0 + ax*.012, .0175, B, 12); tube(b0, b1, .0165, B, 10); cyl((b1.x, b1.y, -.026), (b1.x, b1.y, .026), .021, B, seg=12)
for s in both():
    rail([(b1.x, b1.y, 0), (b1.x, b1.y, .06), (b1.x-.015, b1.y+.030, .13), (b1.x-.075, b1.y+.030, .305)], .0115, B, .05, 8); e0, e1 = V((b1.x-.040, b1.y+.030, .203)), V((b1.x-.077, b1.y+.030, .311)); cyl(tuple(e0), tuple(e1), .0168, 'rubber', seg=10, b=.004)
    box(b1.x-.030, b1.x+.010, b1.y+.010, b1.y+.034, .150, .186, B, .005); rail([(b1.x+.002, b1.y+.022, .168), (b1.x+.018, b1.y+.014, .188), (b1.x-.020, b1.y+.006, .290)], .0055, S, .02, 6); hose([(b1.x+.008, b1.y+.018, .152), (b1.x+.070, b1.y+.0, .10), (b1.x+.060, b1.y-.12, .045), (hb.x+.030, hb.y+.01, .030)], .003, n=3)
box(b1.x-.020, b1.x+.032, b1.y+.016, b1.y+.034, -.042, .042, B, .006); 
with at(b1.x+.004, b1.y+.034, 0, rz=0): flat([(-.018, .0008, -.034), (-.018, .0008, .034), (.024, .0008, .034), (.024, .0008, -.034)], 'screen')
lathe([(.019, 0), (.018, .012), (.010, .021), (0, .023)], S, 'y', b1.x-.006, b1.y+.036, -.105, 12, cap=False); cyl((b1.x, b1.y+.018, -.112), (b1.x, b1.y+.026, -.098), .014, B, seg=8)
lx = hb.x + .052; tube(V((hb.x+.01, hb.y+.03)), V((lx, hb.y+.052)), .007, B, 6); lathe([(.0, -.03), (.022, -.024), (.031, 0), (.031, .010)], B, 'x', lx+.012, hb.y+.055, 0, 14, cap=False); lathe([(.031, .010), (.022, .014), (0, .016)], 'lamp_white', 'x', lx+.012, hb.y+.055, 0, 14, cap=False)
hose([(hb.x+.026, hb.y+.01, -.030), (hb.x+.075, hb.y-.12, -.066), (front.x-.060, R+.085, -.066)], .003, n=3)
end('ebike')
