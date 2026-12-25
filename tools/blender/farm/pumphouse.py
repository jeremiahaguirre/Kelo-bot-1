# The well's pump house (3 x 3 m on its pad, walls 2.3 m, a gable roof), its outside and its inside. After real ones: a 6 in. casing 0.4 m out of the floor with a bolted well cap, a 300 L
# diaphragm tank 0.61 m across and 1.25 m high, tank tee with switch, gauge, relief valve and drain, 1 1/4 in. pipe in foam sleeves, a close-coupled booster pump, a disc filter between
# two gauges, four quarter-turn valves with solenoids under them for the drip, one a plot, breaker box, pump control box, drip timer, a 250 W heat lamp on a thermostat (sizes est. from data sheets).
# blender -b --python tools/blender/farm/pumphouse.py   Levers, needle, door: nodes of their own (js/farmpump.js turns them). Metres, floor at FY; the door in the south wall (+z).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
reset()
clad = M('paintedwood', 'clad', 0x8a6a48, 0, .8); trim = M('paintedwood', 'white', 0xe9e5da, 0, .6); lining = M('paint', 'lining', 0xd9dad3, 0, .6); roofm = M('galvanised', 'roof', 0x5e6a72, .6, .5); slab = M('concrete', 'slab', 0x9a9a94, 0, .9)
blue = M('paint', 'tank', 0x2f6fa5, .1, .4); green = M('paint', 'pump', 0x2e6b4a, .2, .45); grey = M('paint', 'box', 0xa9adae, .3, .5); red = M('paint', 'lever', 0xb5281f, .1, .4); copper = M('copper', 'pipe', 0xb87333, .9, .35); brass = M('brass', 'valve', 0xb08a45, .9, .35)
steel = M('steel', 'dark', 0x5b6064, .8, .45); zinc = M('galvanised', 'zinc', 0xb4babd, .8, .4); foam = M('rubber', 'foam', 0x26282a, 0, .9); black = M('plastic', 'black', 0x1d1e20, 0, .5); white = M('plastic', 'white', 0xe8e8e2, 0, .4); pvc = M('plastic', 'blue', 0x2c5f9e, 0, .4)
pine = M('pine', 'shelf', 0xc9a470, 0, .8); glass = M('own', 'pane', 0xbcd0d6, 0, .1); bulb = M('own', 'lens', 0xff5a3a, 0, .4); face = M('own', 'dial', 0xf4f2ea, 0, .5); screen = M('own', 'screen', 0x9fc7a0, 0, .3); hosem = M('rubber', 'hose', 0x3c7a3f, 0, .6)
F = lambda y: FY + y
FIXED.update({'fit__pipes': [(-1.12, .56, -1.40, -1.14)], 'fit__foam': [], 'fit__clips': [], 'fit__strips': [], 'fit__conduit': [], 'fit__tape': [], 'walls__batten': [], 'walls__trim': [], 'walls__trimin': [], 'walls__sash': [], 'fit__marks': []})   # (what lies along the back wall as one strip; a cable round two walls is no box over the room)
W, H, T = 1.5, 2.3, .10; I = W - T   # half a wall's length, its height, its thickness; the room's half width
DOOR, WIN = (-.45, .45, 0, 2.0), (-.25, .25, 1.32, 1.82)
def rects(a0, a1, b0, b1, h):
    if not h: return [(a0, a1, b0, b1)]
    return [r for r in ((a0, h[0], b0, b1), (h[1], a1, b0, b1), (h[0], h[1], b0, h[2]), (h[0], h[1], h[3], b1)) if r[1] - r[0] > .001 and r[3] - r[2] > .001]
box('frame__slab', slab, (3.0, FY - .001, 3.0), (0, (FY - .001) / 2, 0))
# --- walls: lining inside, boards and battens outside; the reveals of door and window
def wall(node, along, side, a0, a1, h):
    P = (lambda a, y, d: (a, F(y), side * d)) if along == 'x' else (lambda a, y, d: (side * d, F(y), a)); Z = (lambda l, h_, d: (l, h_, d)) if along == 'x' else (lambda l, h_, d: (d, h_, l))
    for x0, x1, y0, y1 in rects(a0, a1, 0, H, h): box(node, clad, Z(x1 - x0, y1 - y0, T - .012), P((x0 + x1) / 2, (y0 + y1) / 2, W - (T - .012) / 2)); box(node, lining, Z(x1 - x0, y1 - y0, .012), P((x0 + x1) / 2, (y0 + y1) / 2, I + .006))
    n = round((a1 - a0) / .3)
    for i in range(n + 1):
        s = a0 + (a1 - a0) * i / n
        for y0, y1 in ([(0, H)] if not h or not h[0] - .1 < s < h[1] + .1 else [q for q in ((0, h[2] - .08), (h[3] + .08, H)) if q[1] - q[0] > .1]): box('walls__batten', clad, Z(.045, y1 - y0, .018), P(s, (y0 + y1) / 2, W + .009))
    if h:
        low = h[2] > .1
        for s in (h[0] - .035, h[1] + .035): box('walls__trim', trim, Z(.07, h[3] - h[2] + (.14 if low else .07), .024), P(s, (h[2] + h[3]) / 2 + (0 if low else .035), W + .012)); box('walls__trimin', trim, Z(.07, h[3] - h[2] + (.14 if low else .07), .014), P(s, (h[2] + h[3]) / 2 + (0 if low else .035), I - .007))
        for y in [h[3] + .035] + ([h[2] - .035] if low else []): box('walls__trim', trim, Z(h[1] - h[0], .07, .024), P((h[0] + h[1]) / 2, y, W + .012)); box('walls__trimin', trim, Z(h[1] - h[0], .07, .014), P((h[0] + h[1]) / 2, y, I - .007))
wall('walls__c_south', 'x', 1, -W, W, DOOR); wall('walls__c_north', 'x', -1, -W, W, None); wall('walls__c_west', 'z', -1, -I, I, None); wall('walls__c_east', 'z', 1, -I, I, WIN)
for x in (-1, 1):
    for z in (-1, 1): box('walls__trim', trim, (.09, H, .09), (x * W, F(H / 2), z * W))
for a in (-.235, 0, .235): box('walls__sash', trim, (.03, .5, .03), (W - .05, F(1.57), a))
for y in (1.335, 1.57, 1.805): box('walls__sash', trim, (.03, .03, .5), (W - .05, F(y), 0))
box('walls__pane', glass, (.004, .48, .48), (W - .05, F(1.57), 0)); box('walls__sash', trim, (.09, .025, .6), (W + .02, F(1.275), 0))
# --- ceiling, gables, ribbed roof with its overhang
rise = 1.5 * math.tan(.45); top = lambda z: F(H) + rise * (1 - abs(z) / W)
box('fit__ceiling', lining, (2 * I, .012, 2 * I), (0, F(H - .006), 0))
for a in (-.6, .6):   # (strips over the joints of the lining's sheets, a skirting round the floor)
    for n, z in ((0, -1), (1, 1)): box('fit__strips', lining, (.05, H - .012, .006), (a, F((H - .012) / 2), z * (I - .003)))
    for x in (-1, 1): box('fit__strips', lining, (.006, H - .012, .05), (x * (I - .003), F((H - .012) / 2), a * (1 if x < 0 else .62)))
    box('fit__strips', lining, (.05, .006, 2 * I), (a, F(H - .015), 0))
for q in (((2 * I, .09, .012), (0, F(.045), -I + .006)), ((.012, .09, 2 * I), (-I + .006, F(.045), 0)), ((.012, .09, 2 * I), (I - .006, F(.045), 0)), ((.88, .09, .012), (-.96, F(.045), I - .006)), ((.88, .09, .012), (.96, F(.045), I - .006))): box('fit__strips', grey, *q)
for s in (-1, 1): q = [(s * (W - .02), F(H), -W), (s * (W - .02), F(H), W), (s * (W - .02), F(H) + rise, 0)]; add('roof__gable', clad, q, [[0, 2, 1] if s > 0 else [0, 1, 2]], [[(q[k][1], q[k][2]) for k in ([0, 2, 1] if s > 0 else [0, 1, 2])]]); [box('roof__gable', clad, (.018, max(.05, rise * (1 - abs(z) / W)), .045), (s * (W - .012), F(H) + max(.05, rise * (1 - abs(z) / W)) / 2, z)) for z in (-1.2, -.9, -.6, -.3, 0, .3, .6, .9, 1.2)]
prof = []
for i in range(17): x = -1.8 + i * 3.6 / 16; prof += [(x - .02, 0), (x - .012, .02), (x + .012, .02), (x + .02, 0)]
ze = W + .3
for s in (-1, 1):
    V = [(x, top(z) + .05 + h, z) for x, h in prof for z in (0, s * ze)]; fs = [[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] if s > 0 else [i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1] for i in range(len(prof) - 1)]
    add('roof__steel', roofm, V, fs, [[(V[k][0], V[k][2]) for k in f] for f in fs]); add('roof__steel', zinc, [(x, y - .003, z) for x, y, z in V], [f[::-1] for f in fs], [[(V[k][0], V[k][2]) for k in f[::-1]] for f in fs])
    box('roof__fascia', trim, (3.6, .12, .02), (0, top(ze) + .0, s * (ze - .01)))
    for x in (-1.79, 1.79): beam('roof__fascia', trim, (x, top(0) - .01, 0), (x, top(ze) - .01, s * ze), .02, .12)
    for x in (-1.75, 1.75): beam('roof__fascia', trim, (x * .93, top(ze) - .02, s * ze), (x * .93, F(H) - .02, s * W), .04, .05)
box('roof__ridge', roofm, (3.6, .02, .22), (0, top(0) + .075, 0))
# --- the door, hung on its west jamb (line x = -.45), and the lamp over it
dn = 'door__main'
for i in range(5): box(dn, clad, (.176, 1.96, .03), (-.354 + i * .177, F(1.0), W - .03))
for y in (.25, 1.7): box(dn, trim, (.86, .11, .022), (0, F(y), W - .004)); box(dn, steel, (.36, .035, .006), (-.26, F(y), W + .01))
beam(dn, trim, (-.38, F(.32), W - .004), (.38, F(1.63), W - .004), .11, .022, (0, 0, 1))
for z0, z1 in ((W + .008, W + .06), (W - .045, W - .1)): pipe(dn, steel, [(.37, F(.95), z0), (.37, F(.95), z1), (.37, F(1.1), z1), (.37, F(1.1), z0)], .008, 6)
box('walls__lamp', zinc, (.1, .1, .03), (0, F(2.16), W + .02)); pipe('walls__lamp', zinc, [(0, F(2.18), W + .03), (0, F(2.22), W + .16), (0, F(2.17), W + .2)], .01, 6, .03); lathe('walls__lamp', zinc, [(.09, 0), (.06, .05), (.02, .07), (0, .07)], (0, F(2.11), W + .2), 14)
# --- the well: casing, cap with its bolts, conduit and drop pipe; everything else stands on or hangs from something
def flange(x, z, r=.06, y=0): lathe('fit__pipes', steel, [(r, 0), (r, .008), (0, .008)], (x, F(y), z), 14)
def clip(x, y, z=-1.4, to=-1.3): box('fit__clips', zinc, (.03, .05, .006), (x, F(y), z + .003)); box('fit__clips', zinc, (.02, .012, abs(to - z)), (x, F(y), (z + to) / 2))
wx, wz = -1.02, -.92
lathe('fit__casing', zinc, [(.084, 0), (.084, .38)], (wx, F(0), wz), 24); lathe('fit__casing', blue, [(.112, .37), (.112, .395), (.105, .42), (.05, .44), (0, .44)], (wx, F(0), wz), 24); lathe('fit__casing', steel, [(.112, .37), (0, .37)][::-1], (wx, F(0), wz), 24)
for i in range(6): a = i * math.tau / 6; lathe('fit__casing', steel, [(.009, 0), (.009, .014), (0, .014)], (wx + .092 * math.cos(a), F(.41), wz + .092 * math.sin(a)), 6)
pipe('fit__pipes', zinc, [(wx + .05, F(.42), wz + .05), (wx + .05, F(.60), wz + .05), (-1.375, F(.60), wz + .05), (-1.375, F(1.15), wz + .05), (-1.375, F(1.15), -.02)], .011, 8, .05)
SY, SZ = .62, -1.30   # the supply line along the back wall in its foam
pipe('fit__pipes', copper, [(wx, F(.43), wz), (wx, F(SY), wz), (wx, F(SY), SZ), (-.80, F(SY), SZ)], .018, 10, .05); pipe('fit__pipes', copper, [(-.70, F(SY), SZ), (.46, F(SY), SZ)], .018, 10)
lathe('fit__valves', brass, [(.024, 0), (.024, .02), (.033, .03), (.033, .07), (.024, .08), (.024, .10)], (-.80, F(SY), SZ), 12, 'x')   # check valve
pipe('fit__foam', foam, [(-.66, F(SY), SZ), (-.36, F(SY), SZ)], .036, 12); pipe('fit__foam', foam, [(-.24, F(SY), SZ), (.36, F(SY), SZ)], .036, 12); pipe('fit__foam', foam, [(wx, F(SY), wz - .09), (wx, F(SY), SZ + .08)], .036, 12)
for i in range(9): torus('fit__tape', white, (-.2 + i * .065, F(SY), SZ), .0375, .003, 'x', 12, 4)
clip(-.9, SY, to=SZ - .018); clip(.40, SY, to=SZ - .018)
# --- the tank on its ring in the corner, the tank tee: gauge, pressure switch, relief valve, drain
tx, tz = .98, -.98
lathe('fit__tank', black, [(.25, 0), (.27, .01), (.27, .07), (.24, .08), (0, .08)], (tx, F(0), tz), 28); lathe('fit__tank', blue, [(.0, .07), (.20, .08), (.285, .13), (.305, .20), (.305, .66), (.308, .665), (.308, .675), (.305, .68), (.305, 1.12), (.285, 1.19), (.20, 1.24), (.05, 1.255), (0, 1.255)], (tx, F(0), tz), 32); lathe('fit__tank', brass, [(.012, 0), (.012, .03), (0, .03)], (tx, F(1.25), tz), 8)
box('fit__label', white, (.16, .20, .002), (tx - .306 * math.sin(.6), F(.92), tz + .306 * math.cos(.6)), (0, -.6, 0)); box('fit__label', blue, (.14, .05, .002), (tx - .3072 * math.sin(.6), F(.98), tz + .3072 * math.cos(.6)), (0, -.6, 0))
pipe('fit__pipes', copper, [(.46, F(SY), SZ), (.53, F(SY), SZ), (.53, F(.13), SZ), (.53, F(.13), tz), (.76, F(.13), tz)], .018, 10, .05); lathe('fit__valves', brass, [(.028, 0), (.028, .10)], (.42, F(SY), SZ), 12, 'x')
pipe('fit__pipes', brass, [(.47, F(SY), SZ), (.47, F(.80), SZ)], .010, 8)
GX, GY, GZ = .47, .88, -1.285
lathe('fit__gauge', steel, [(0, 0), (.055, 0), (.055, .03), (.050, .032), (.050, .026)], (GX, F(GY), GZ - .02), 24, 'z'); lathe('fit__dial', face, [(.050, 0), (0, 0)], (GX, F(GY), GZ + .0065), 24, 'z')
for i in range(11): a = math.radians(225 - 27 * i); r0 = .036 if i % 5 else .030; beam('fit__marks', black, (GX + r0 * math.cos(a), F(GY + r0 * math.sin(a)), GZ + .0075), (GX + .045 * math.cos(a), F(GY + .045 * math.sin(a)), GZ + .0075), .0025, .001, (0, 0, 1))
beam('door__needle', red, (GX, F(GY - .008), GZ + .0095), (GX, F(GY + .038), GZ + .0095), .003, .0015, (0, 0, 1)); lathe('door__needle', black, [(.006, 0), (.006, .003), (0, .003)], (GX, F(GY), GZ + .0085), 10, 'z')
box('fit__switch', grey, (.075, .085, .07), (.33, F(.755), SZ + .02)); pipe('fit__pipes', brass, [(.33, F(SY), SZ), (.33, F(.715), SZ)], .008, 8); pipe('fit__conduit', zinc, [(.33, F(.795), SZ), (.33, F(1.62), SZ - .07), (-1.375, F(1.62), SZ - .07), (-1.375, F(1.62), -.10)], .009, 8, .05)
pipe('fit__valves', brass, [(.53, F(.36), SZ), (.53, F(.36), SZ + .07)], .011, 8); lathe('fit__valves', brass, [(.016, 0), (.016, .05), (.010, .06), (0, .06)], (.53, F(.36), SZ + .07), 10); pipe('fit__pipes', copper, [(.53, F(.355), SZ + .075), (.53, F(.05), SZ + .075)], .009, 8)   # relief valve and its drip pipe
# --- the booster pump on its block: motor with fins, fan cowl, volute, feet
px, py, pz = -.42, .27, -1.05
box('fit__block', slab, (.50, .13, .24), (px + .02, F(.065), pz)); lathe('fit__pump', green, [(0, 0), (.055, 0), (.075, .015), (.078, .05), (.078, .06)], (px - .22, F(py), pz), 20, 'x'); lathe('fit__pump', green, [(.066, .06), (.066, .24), (.05, .25)], (px - .22, F(py), pz), 20, 'x')
for i in range(16): a = i * math.tau / 16; beam('fit__pump', green, (px - .155, F(py) + .07 * math.sin(a), pz + .07 * math.cos(a)), (px + .015, F(py) + .07 * math.sin(a), pz + .07 * math.cos(a)), .004, .014, (0, math.sin(a), math.cos(a)))
lathe('fit__pump', steel, [(.05, .25), (.09, .26), (.10, .27), (.10, .33), (.09, .345), (.035, .35), (.035, .40), (0, .40)], (px - .22, F(py), pz), 22, 'x'); box('fit__pump', green, (.10, .06, .07), (px - .07, F(py + .095), pz)); box('fit__pump', steel, (.16, .02, .13), (px - .07, F(.14), pz)); box('fit__pump', steel, (.05, .10, .10), (px - .07, F(.18), pz)); box('fit__pump', steel, (.05, .06, .10), (px + .09, F(.155), pz))
pipe('fit__pipes', copper, [(-.19, F(SY), SZ), (-.19, F(SY), -1.17), (-.19, F(py), -1.17), (-.19, F(py), pz), (px + .17, F(py), pz)], .016, 10, .04); pipe('fit__conduit', black, [(px - .07, F(py + .12), pz), (px - .07, F(.50), pz - .02), (px - .07, F(.50), SZ - .07), (px - .07, F(1.62), SZ - .07)], .007, 6, .05)
# --- up to the disc filter between its two gauges, and the header with the four valves of the drip
HY, HZ = 1.32, -1.20; fx = -.62
pipe('fit__pipes', copper, [(px + .08, F(py + .09), pz), (px + .08, F(.46), pz), (px + .08, F(.46), HZ), (px + .08, F(.80), HZ), (fx, F(.80), HZ), (fx, F(.90), HZ)], .016, 10, .04)
lathe('fit__filter', pvc, [(.03, 0), (.035, .02), (.072, .04), (.075, .06), (.075, .10), (.066, .11), (.066, .30), (.05, .33), (0, .335)], (fx, F(.88), HZ), 24); lathe('fit__filter', black, [(.080, .10), (.080, .125), (.070, .13)], (fx, F(.88), HZ), 24); lathe('fit__filter', black, [(.080, .09), (.080, .10)], (fx, F(.88), HZ), 24)
pipe('fit__pipes', copper, [(fx + .06, F(1.12), HZ), (-.46, F(1.12), HZ), (-.46, F(HY), HZ), (.44, F(HY), HZ)], .016, 10, .04); lathe('fit__pipes', copper, [(.019, 0), (.019, .02), (0, .02)], (.44, F(HY), HZ), 10, 'x')
for x, y in ((fx + .02, .80), (-.34, HY)): pipe('fit__valves', brass, [(x + .06, F(y), HZ), (x + .06, F(y + .07), HZ)], .006, 6); lathe('fit__gauge', steel, [(0, 0), (.032, 0), (.032, .02), (.028, .021), (.028, .017)], (x + .06, F(y + .10), HZ - .01), 18, 'z'); lathe('fit__dial', face, [(.028, 0), (0, 0)], (x + .06, F(y + .10), HZ + .0075), 18, 'z'); beam('fit__marks', black, (x + .06, F(y + .10), HZ + .009), (x + .07, F(y + .12), HZ + .009), .002, .001, (0, 0, 1))
clip(-.40, HY, to=HZ - .016); clip(.42, HY, to=HZ - .016); clip(fx, 1.0, to=HZ - .066)
VX, VY, VZ = (-.28, -.10, .08, .26), 1.14, -1.20   # one valve a plot
for i, x in enumerate(VX):
    pipe('fit__pipes', copper, [(x, F(HY), HZ), (x, F(VY + .035), HZ)], .012, 10); lathe('fit__valves', brass, [(.017, -.045), (.022, -.04), (.022, -.02), (.026, -.015), (.026, .015), (.022, .02), (.022, .04), (.017, .045)], (x, F(VY), VZ), 14); pipe('fit__valves', brass, [(x, F(VY), VZ + .02), (x, F(VY), VZ + .052)], .008, 8)
    # (its lever: along the pipe is open; it turns about z at x, VY)
    n = 'door__lever%d' % i; box(n, red, (.022, .125, .006), (x, F(VY - .05), VZ + .056)); box(n, red, (.022, .02, .02), (x, F(VY - .108), VZ + .062)); lathe(n, steel, [(.010, 0), (.010, .008), (0, .008)], (x, F(VY), VZ + .059), 6, 'z')
    pipe('fit__pipes', black, [(x, F(VY - .035), HZ), (x, F(.90), HZ)], .012, 10); lathe('fit__solenoid', black, [(.028, 0), (.034, .01), (.034, .05), (.022, .06), (.022, .10)], (x, F(.80), HZ), 16); lathe('fit__solenoid', black, [(.020, 0), (.020, .055), (0, .055)], (x, F(.83), HZ + .025), 12, 'z')
    pipe('fit__pipes', black, [(x, F(.82), HZ), (x, F(0), HZ)], .012, 10); flange(x, HZ, .03); lathe('fit__tag', brass, [(.017, 0), (.017, .002), (0, .002)], (x + .035, F(VY + .10), VZ + .013), 14, 'z'); pipe('fit__conduit', black, [(x + .02, F(.85), HZ + .03), (x + .05, F(1.0), SZ + .02), (x + .05, F(1.50), SZ - .08), (-1.38, F(1.50), SZ - .08), (-1.385, F(1.50), -.50)], .003, 4, .04)
# --- on the west wall: breaker box, the pump's control box, the drip's timer; conduit up to the ceiling
B = -I
box('fit__panel', grey, (.085, .46, .32), (B + .0425, F(1.40), .12)); box('fit__panel', grey, (.008, .42, .28), (B + .089, F(1.40), .12)); box('fit__panel', black, (.004, .20, .09), (B + .0945, F(1.42), .12)); [box('fit__panel', steel, (.006, .014, .035), (B + .098, F(1.35 + k * .024), .12 + s * .021)) for k in range(7) for s in (-1, 1)]; box('fit__panel', steel, (.012, .05, .012), (B + .098, F(1.40), .235))
box('fit__panel', grey, (.075, .24, .16), (B + .0375, F(1.32), -.18)); box('fit__panel', red, (.012, .022, .022), (B + .08, F(1.38), -.18)); box('fit__panel', white, (.003, .05, .10), (B + .0765, F(1.30), -.18))
box('fit__timer', white, (.055, .20, .24), (B + .0275, F(1.42), -.52)); box('fit__screen', screen, (.003, .055, .11), (B + .0565, F(1.465), -.52)); [box('fit__timer', black, (.006, .016, .024), (B + .057, F(1.395), -.60 + k * .04)) for k in range(5)]; lathe('fit__timer', black, [(.018, 0), (.018, .014), (0, .014)], (B + .055, F(1.355), -.52), 14, 'x', True, rotm((0, 0, -math.pi / 2)))
pipe('fit__conduit', zinc, [(B + .03, F(1.63), .12), (B + .03, F(H - .01), .12)], .013, 8); pipe('fit__conduit', zinc, [(B + .03, F(1.44), -.10), (B + .03, F(1.50), -.04)], .009, 8)
# --- the heat lamp on its chain, guard and reflector; its thermostat on the back wall; the room's own socket
lx, lz = -.72, -.92
for i in range(10): torus('fit__chain', zinc, (lx, F(H - .02 - i * .032), lz), .013, .0025, 'x' if i % 2 else 'z', 8, 4)
lathe('fit__heat', zinc, [(.125, 0), (.122, .012), (.075, .10), (.035, .13), (.03, .20), (0, .20)], (lx, F(1.79), lz), 22); lathe('fit__heat', zinc, [(.03, .128), (.073, .098), (.119, .010)], (lx, F(1.79), lz), 22); lathe('fit__bulb', bulb, [(0, .0), (.035, .008), (.052, .03), (.045, .07), (.018, .11)], (lx, F(1.79), lz), 18)
for i in range(4): a = i * math.pi / 4; pipe('fit__heat', zinc, [(lx + .123 * math.cos(a), F(1.792), lz + .123 * math.sin(a)), (lx + .06 * math.cos(a), F(1.75), lz + .06 * math.sin(a)), (lx - .06 * math.cos(a), F(1.75), lz - .06 * math.sin(a)), (lx - .123 * math.cos(a), F(1.792), lz - .123 * math.sin(a))], .0025, 5)
pipe('fit__conduit', black, [(lx + .015, F(1.98), lz), (lx + .05, F(H - .06), lz - .1), (lx + .05, F(H - .03), -1.385), (-1.0, F(H - .03), -1.385), (-1.0, F(1.86), -1.385)], .005, 6, .04); box('fit__timer', white, (.08, .12, .04), (-1.0, F(1.80), -1.38)); lathe('fit__timer', black, [(.02, 0), (.02, .012), (0, .012)], (-1.0, F(1.82), -1.36), 14, 'z')
# --- east wall and south corners: a shelf with spares, the hose on its hook, a pipe wrench, a bucket; the floor's drain
box('fit__shelf', pine, (.24, .022, .70), (I - .12, F(1.42), .85))
for z in (.58, 1.12): box('fit__shelf', steel, (.20, .02, .025), (I - .10, F(1.40), z)); beam('fit__shelf', steel, (I - .01, F(1.25), z), (I - .18, F(1.395), z), .02, .006)
lathe('fit__spares', pvc, [(.05, 0), (.05, .13), (0, .13)], (I - .12, F(1.432), .62), 16); lathe('fit__spares', white, [(.045, 0), (.045, .10), (.03, .12), (.03, .14), (0, .14)], (I - .11, F(1.432), .76), 14); box('fit__spares', white, (.14, .09, .18), (I - .12, F(1.477), .94))
for k in range(3): pipe('fit__spares', copper, [(I - .20 + k * .05, F(1.448), 1.07), (I - .20 + k * .05, F(1.448), 1.16)], .015, 8)
for k in range(5): torus('fit__hose', hosem, (I - .035 - .012 * (k % 2) * 2, F(.95 - k * .006), .85), .17 + .008 * k, .011, 'x', 30, 6)
box('fit__hook', steel, (.09, .02, .06), (I - .045, F(1.115), .85)); box('fit__hook', steel, (.008, .10, .06), (I - .004, F(1.09), .85))
box('fit__wrench', red, (.012, .34, .03), (I - .012, F(1.05), .44)); box('fit__wrench', steel, (.02, .07, .055), (I - .013, F(1.245), .45)); pipe('fit__wrench', steel, [(I, F(1.215), .435), (I - .04, F(1.215), .435)], .004, 5)
lathe('fit__bucket', zinc, [(0, .012), (.10, .012), (.10, 0), (.14, .27), (.146, .275), (.138, .27), (.099, .014)], (1.14, F(0), 1.12), 22); pipe('fit__bucket', zinc, [(1.14, F(.262), .982), (1.05, F(.30), 1.05), (1.03, F(.31), 1.12), (1.05, F(.30), 1.19), (1.14, F(.262), 1.258)], .003, 5)
lathe('fit__drain', steel, [(.07, 0), (.07, .003), (0, .003)], (.15, F(0), .1), 20); [box('fit__drain', black, (.10, .0015, .008), (.15, F(.0036), .1 + k * .02)) for k in range(-2, 3)]
save('pumphouse')
