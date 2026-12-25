# The milk house (8 x 8 m, 3.4 m to its eaves, a gable roof), its outside and its inside. After real small robot dairies: a single milking box about 2.8 x 1.05 m with an arm
# that comes in from the side under her, cows straight through (in at the front, out at the back), a wall between them and the milk room; a closed 1000 L cooled bulk tank
# 1.2 m across and 2.1 m long, a 100 L batch pasteurizer, a four-spout filler, a double wash sink, 1 L glass bottles 8.6 x 24 cm. Sizes est. where no sheet was at hand.
# blender -b --python tools/blender/farm/milkhouse.py . x east, y up, z to its front. The cows' lane runs along x = 3; his door is in the front at x = -1.2.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
from inkit import _buf
reset()
siding = M('paintedwood', 'white', 0xe6e4dc, 0, .6); trim = M('paintedwood', 'trim', 0x3a4148, 0, .55); stud = M('pine', 'stud', 0xc9a470, 0, .8); roofm = M('galvanised', 'roof', 0x4d555b, .55, .5)
under = M('plywood', 'under', 0xc6a273, 0, .8); pvc = M('plastic', 'pvc', 0xeceeec, 0, .38); slab = M('concrete', 'slab', 0xaaa79c, 0, .62); mat_ = M('rubber', 'mat', 0x23262a, 0, .9)
inox = M('machined', 'inox', 0xcfd5d8, .92, .26); inoxb = M('steel', 'brushed', 0xb9c0c4, .9, .36); zinc = M('galvanised', 'zinc', 0xaeb6ba, .85, .4); dark = M('steel', 'dark', 0x4a4f53, .8, .45)
black = M('plastic', 'black', 0x1c1e21, 0, .45); grey = M('plastic', 'grey', 0x8f979c, 0, .4); red = M('plastic', 'red', 0xb3261e, 0, .4); blue = M('plastic', 'blue', 0x1f5a9c, 0, .4); white = M('paint', 'white', 0xe9ecec, 0, .35)
hose = M('rubber', 'hose', 0x2b2d30, 0, .7); hoser = M('rubber', 'hosered', 0x8e2a22, 0, .6); ash = M('oak', 'handle', 0xb98d56, 0, .6); copper = M('brass', 'copper', 0xb8714a, .95, .3); brass = M('brass', 'valve', 0xb08a45, .9, .35); gum = M('rubber', 'gum', 0x15171a, 0, .8)
bris = M('straw', 'bristle', 0xe7e4d6, 0, .9); feed = M('straw', 'pellets', 0x9a7b45, 0, 1); paper = M('kraft', 'paper', 0xece7d8, 0, .9)
glass = M('own', 'glass', 0xbcd0d6, 0, .08); pane = M('own', 'pane', 0xbcd0d6, 0, .1); lens = M('own', 'lens', 0xfff4e0, 0, .4); screen = M('own', 'screen', 0x16384a, 0, .25); milk = M('own', 'milk', 0xf6f3e8, 0, .3); shade = M('own', 'shade', 0x000000, 0, 1)
W, D, H, C, T = 4.0, 4.0, 3.4, 3.02, .15; F = lambda y: FY + y; SL = .35                 # half width, half depth, eaves, ceiling, walls' thickness, the roof's slope (rise a run)
top = lambda z: F(H) + (D - abs(z)) * SL
COW = (2.3, 3.7, 0, 2.2); MAN = (-1.76, -.64, 0, 2.1)
FRONT = [MAN, COW, (-3.35, -2.35, 1.2, 2.15)]; BACK = [COW, (-2.7, -1.5, 1.75, 2.35)]; WEST = [(-.35, .55, 1.3, 2.2), (1.4, 2.6, 1.3, 2.2)]; EAST = [(-2.4, -1.2, 1.6, 2.3), (1.2, 2.4, 1.6, 2.3)]
# (what is in his way, given by hand where parts lie so near each other that their bounds would close a doorway: the walls beside their openings, the wall inside, the reel, the screen)
def _wall(along, pos, holes): L = [(x0, x1) for x0, x1, a, b in rects(-4, 4, 0, .3, [h for h in holes if h[2] < .05])]; return [(x0, x1, pos - .09, pos + .09) if along == 'x' else (pos - .09, pos + .09, x0, x1) for x0, x1 in L]
def rects(a0, a1, b0, b1, holes):
    A = sorted({a0, a1, *[q for h in holes for q in h[:2] if a0 < q < a1]})
    for x0, x1 in zip(A, A[1:]):
        y = b0
        for h in sorted([h for h in holes if h[0] <= x0 and h[1] >= x1], key=lambda h: h[2]):
            if h[2] > y + .001: yield x0, x1, y, h[2]
            y = h[3]
        if b1 > y + .001: yield x0, x1, y, b1
def axes(along, pos, out):
    return ((lambda a, y, d=0: (a, y, pos + out * d)), (lambda l, h, d: (l, h, d))) if along == 'x' else ((lambda a, y, d=0: (pos + out * d, y, a)), (lambda l, h, d: (d, h, l)))
FIXED.update({'walls__c_front': _wall('x', 3.93, FRONT), 'walls__c_back': _wall('x', -3.93, BACK), 'walls__c_west': _wall('z', -3.93, []), 'walls__c_east': _wall('z', 3.93, []), 'fit__partition': [(.59, .71, -3.84, -.63), (.59, .71, .43, 3.84)], 'fit__reel': [(.33, .6, 2.58, 2.98)], 'fit__screen': [(.55, .6, .45, .85)]})
for q in ('front', 'back', 'west', 'east'): FIXED['walls__c_lin_' + q] = []; FIXED['frame__' + q] = []
FIXED.update({'fit__copper': [], 'walls__trim': [], 'walls__track': [], 'walls__lamp': [], 'fit__pane': [], 'roof__gutter': [(x - .05, x + .05, z - .08, z + .08) for x in (-3.94, 3.94) for z in (-4.12, 4.12)]})
# --- the slab, a ramp at each cow door, the grooved mat down their lane, the drain with its grating
box('frame__slab', slab, (8, FY, 8), (0, FY / 2, 0))
for z, s in ((D, 1), (-D, -1)):
    for x, w in ((3, 1.6), *(((-1.2, 1.3),) if s > 0 else ())): add('frame__slab', slab, [(x - w / 2, FY, z), (x + w / 2, FY, z), (x + w / 2, .004, z + s * .9), (x - w / 2, .004, z + s * .9), (x - w / 2, 0, z), (x + w / 2, 0, z)], [[0, 3, 2, 1] if s > 0 else [0, 1, 2, 3], [0, 4, 3] if s > 0 else [0, 3, 4], [1, 2, 5] if s > 0 else [1, 5, 2]], [[(0, 0), (0, .9), (w, .9), (w, 0)]] + [[(0, 0), (0, .15), (.9, 0)]] * 2)
box('fit__mat', mat_, (1.3, .012, 7.66), (3.08, F(.006), 0))
for i in range(38): box('fit__mat', mat_, (1.28, .006, .1), (3.08, F(.014), -3.72 + i * .2))
box('fit__drain', dark, (2.5, .004, .2), (-1.55, F(.002), .1)); 
for i in range(42): box('fit__drain', inoxb, (.022, .012, .2), (-2.77 + i * .0595, F(.008), .1))
for z in (0, .2): box('fit__drain', inoxb, (2.52, .014, .018), (-1.55, F(.008), z))
# --- frame: studs and plates (they show while it is built), then the outer boards, the inner white panels, the trim
def wall(name, along, pos, out, holes):
    P, S = axes(along, pos, out); n = 13; A = [-3.93 + 7.86 * i / n for i in range(n + 1)] + [q for h in holes for q in (h[0] - .025, h[1] + .025)]
    for a in A:
        y = .05
        for h in sorted([h for h in holes if h[0] - .001 < a < h[1] + .001], key=lambda h: h[2]):
            if h[2] - y > .1: box('frame__' + name, stud, S(.045, h[2] - y - .05, .1), P(a, F((y + h[2] - .05) / 2), -.07))
            y = h[3] + .05
        box('frame__' + name, stud, S(.045, H - .05 - y, .1), P(a, F((y + H - .05) / 2), -.07))
    for h in holes:
        for y in (h[2] - .025, h[3] + .025):
            if y > .06: box('frame__' + name, stud, S(h[1] - h[0], .05, .1), P((h[0] + h[1]) / 2, F(y), -.07))
    for x0, x1, _, _ in rects(-3.95, 3.95, 0, .04, [h for h in holes if h[2] < .05]): box('frame__' + name, stud, S(x1 - x0, .05, .1), P((x0 + x1) / 2, F(.025), -.07))
    box('frame__' + name, stud, S(7.9, .05, .1), P(0, F(H - .025), -.07))
    e = 4.0 if along == 'x' else 3.98
    n = 17   # lap siding, a board every 20 cm
    for i in range(n):
        y0, y1 = -.1 + i * (H + .1) / n, -.1 + (i + 1) * (H + .1) / n
        cut = sorted([h for h in holes if h[2] < y1 - .001 and h[3] > y0 + .001]); x = -e; run = []
        for h in cut:
            if h[2] > y0 + .02 or h[3] < y1 - .02:   # (beside, under and over an opening that ends within this board)
                run += [(x, h[0], y0, y1)]; run += [(h[0], h[1], y0, h[2])] if h[2] > y0 + .02 else []; run += [(h[0], h[1], h[3], y1)] if h[3] < y1 - .02 else []
            else: run.append((x, h[0], y0, y1))
            x = h[1]
        for x0, x1, a, b in run + [(x, e, y0, y1)]: box('walls__c_' + name, siding, S(x1 - x0, b - a + .02, .012), P((x0 + x1) / 2, F((a + b) / 2), .002), (-out * .075, 0, 0) if along == 'x' else (0, 0, out * .075))
    i0, i1 = (-3.85, 3.85)
    for x0, x1, a, b in rects(i0, i1, 0, C, holes): box('walls__c_lin_' + name, pvc, S(x1 - x0, b - a, .02), P((x0 + x1) / 2, F((a + b) / 2), -.14))
    for i in range(20):   # the panels' joints
        s = i0 + .2 + i * .385
        for x0, x1, a, b in rects(s, s + .012, .12, C, [(h[0] - .08, h[1] + .08, h[2] - .08, h[3] + .08) for h in holes]): box('walls__c_lin_' + name, pvc, S(.012, b - a, .006), P(s, F((a + b) / 2), -.153))
    for x0, x1, a, b in rects(i0, i1, 0, .1, holes): box('walls__c_lin_' + name, grey, S(x1 - x0, .1, .014), P((x0 + x1) / 2, F(.05), -.157))
    for h in holes:
        w = .09; door = h[2] < .05
        for s in (h[0] - w / 2, h[1] + w / 2): box('walls__trim', trim, S(w, h[3] - h[2] + (w if door else 2 * w), .03), P(s, F((h[2] + h[3]) / 2 + (w / 2 if door else 0)), .02))
        for y in [h[3] + w / 2] + ([] if door else [h[2] - w / 2]): box('walls__trim', trim, S(h[1] - h[0], w, .03), P((h[0] + h[1]) / 2, F(y), .02))
        for s in (h[0] + .008, h[1] - .008): box('walls__trim', white, S(.016, h[3] - h[2], .16), P(s, F((h[2] + h[3]) / 2), -.075))
        for y in [h[3] - .008] + ([] if door else [h[2] + .008]): box('walls__trim', white, S(h[1] - h[0], .016, .16), P((h[0] + h[1]) / 2, F(y), -.075))
        if not door:
            m, my = (h[0] + h[1]) / 2, (h[2] + h[3]) / 2
            for s in (h[0] + .035, m, h[1] - .035): box('walls__sash', white, S(.04, h[3] - h[2] - .03, .04), P(s, F(my), -.05))
            for y in (h[2] + .035, h[3] - .035): box('walls__sash', white, S(h[1] - h[0] - .03, .04, .04), P(m, F(y), -.05))
            box('walls__glass', glass, S(h[1] - h[0] - .06, h[3] - h[2] - .06, .005), P(m, F(my), -.05)); box('walls__sill', trim, S(h[1] - h[0] + .24, .03, .1), P(m, F(h[2] - .1), .05)); box('walls__sash', dark, S(.09, .02, .03), P(m + .1, F(h[2] + .05), -.085))
wall('front', 'x', D, 1, FRONT); wall('back', 'x', -D, -1, BACK); wall('west', 'z', -W, -1, WEST); wall('east', 'z', W, 1, EAST)
for x in (-W, W):
    for z in (-D, D): box('walls__trim', trim, (.12, H + .1, .12), (x * .996, F(H / 2 - .05), z * .996))
    s = 1 if x > 0 else -1   # the gables
    q = [(x, F(H) - .01, -D), (x, F(H) - .01, D), (x, top(0), 0)]; f = [0, 2, 1] if s > 0 else [0, 1, 2]; add('walls__gable', siding, q, [f], [[(q[i][1], q[i][2]) for i in f]])
    for i in range(1, 7):
        y = i * .2; w = D - y / SL; box('walls__gable', siding, (.012, .018, 2 * w), (x + s * .004, F(H) + y, 0))
    box('walls__vent', trim, (.03, .42, .42), (x + s * .012, F(H + .62), 0))
    for i in range(6): box('walls__vent', white, (.03, .012, .36), (x + s * .026, F(H + .47 + i * .06), 0), (0, 0, s * .5))
# --- ceiling, trusses, roof with its ribs, eaves
box('roof__ceiling', pvc, (7.7, .02, 7.7), (0, F(C + .01), 0))
for i in range(12): box('roof__ceiling', pvc, (.012, .005, 7.68), (-3.6 + i * .655, F(C - .002), 0))
for i in range(9):
    x = -3.9 + i * .975; box('roof__truss', stud, (.045, .1, 7.9), (x, F(H + .05), 0))
    for s in (-1, 1): beam('roof__truss', stud, (x, top(s * 4.35) + .03, s * 4.35), (x, top(0) + .03, 0), .045, .1)
    beam('roof__truss', stud, (x, F(H + .1), 0), (x, top(0), 0), .045, .08)
prof = []
for i in range(43): x = -4.3 + i * 8.6 / 42; prof += [(x - .022, 0), (x - .013, .022), (x + .013, .022), (x + .022, 0)]
for s in (-1, 1):
    zs = (0, s * 4.42); V = [(x, top(z) + .1 + h, z) for x, h in prof for z in zs]; n = len(prof); fs = [[i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2] for i in range(n - 1)]; fs = fs if s > 0 else [f[::-1] for f in fs]
    add('roof__steel', roofm, V, fs, [[(V[k][0], V[k][2]) for k in f] for f in fs]); add('roof__steel', under, [(x, y - .012, z) for x, y, z in V], [f[::-1] for f in fs], [[(V[k][0], V[k][2]) for k in f[::-1]] for f in fs])
    box('roof__fascia', trim, (8.62, .16, .024), (0, top(4.42) + .03, s * 4.42)); box('roof__soffit', white, (8.6, .012, .42), (0, top(4.42) - .045, s * 4.21))
    lathe('roof__gutter', white, [(0, 0), (.055, 0), (.055, 8.6), (0, 8.6)], (-4.3, top(4.42) + .02, s * 4.485), 10, 'x'); 
    for x in (-3.94, 3.94): pipe('roof__gutter', white, [(x, top(4.42) - .02, s * 4.485), (x, F(H - .2), s * 4.06), (x, .1, s * 4.06), (x, .06, s * 4.25)], .035, 8, .06)
    for x in (-4.3, 4.3): beam('roof__fascia', trim, (x, top(4.42) + .03, s * 4.42), (x, top(0) + .03, 0), .024, .16)
beam('roof__cap', roofm, (-4.31, top(0) + .125, 0), (4.31, top(0) + .125, 0), .34, .03); 
for x in (-1.8, 2.0): pipe('roof__flue', zinc, [(x, top(1.2) + .02, 1.2), (x, top(1.2) + .5, 1.2)], .06, 12); lathe('roof__flue', zinc, [(.11, 0), (.02, .07), (0, .07)], (x, top(1.2) + .53, 1.2), 14); [box('roof__flue', zinc, (.006, .06, .012), (x + .058 * math.cos(a), top(1.2) + .52, 1.2 + .058 * math.sin(a))) for a in (0, 2.1, 4.2)]
# --- the shade: plain boxes within the walls and the roof
for h, a, p in ((FRONT, 'x', D), (BACK, 'x', -D), (WEST, 'z', -W), (EAST, 'z', W)):
    P, S = axes(a, p, 1 if p > 0 else -1)
    for x0, x1, y0, y1 in rects(-3.9, 3.9, 0, H, h): box('fit__shade', shade, S(x1 - x0, y1 - y0, .05), P((x0 + x1) / 2, F((y0 + y1) / 2), -.07))
for s in (-1, 1): beam('fit__shade', shade, (0, top(4.3) + .05, s * 4.3), (0, top(0) + .05, 0), 8.4, .04)
for x in (-(W - .07), (W - .07)): q = [(x, F(H) - .02, -D), (x, F(H) - .02, D), (x, top(0) + .03, 0)]; add('fit__shade', shade, q, [[0, 1, 2], [2, 1, 0]], [[(q[i][1], q[i][2]) for i in f] for f in ([0, 1, 2], [2, 1, 0])])   # (the gables over the walls: the sun came in there, over the ceiling)
# --- doors: his, steel with a pane, hinged at x = -0.66; the cows', white insulated leaves on a track outside
box('door__man', pvc, (1.08, 2.06, .045), (-1.2, F(1.045), D - .04)); 
for a, b, w, h in ((-1.2, 2.0, 1.08, .1), (-1.2, .15, 1.08, .26), (-1.695, 1.1, .09, 1.95), (-.705, 1.1, .09, 1.95)): box('door__man', trim, (w, h, .05), (a, F(b), D - .04))
box('door__man', glass, (.5, .6, .052), (-1.2, F(1.55), D - .04)); 
for y in (1.235, 1.865): box('door__man', trim, (.56, .03, .058), (-1.2, F(y), D - .04))
for x in (-1.465, -.935): box('door__man', trim, (.03, .6, .058), (x, F(1.55), D - .04))
for s in (-1, 1): pipe('door__man', inoxb, [(-1.67, F(1.0), D - .04 + s * .02), (-1.67, F(1.0), D - .04 + s * .07), (-1.55, F(1.0), D - .04 + s * .07)], .01, 8, .02); box('door__man', inoxb, (.05, .16, .01), (-1.67, F(1.0), D - .04 + s * .029))
for y in (.3, 1.05, 1.8): pipe('walls__trim', dark, [(-.65, F(y - .05), D + .01), (-.65, F(y + .05), D + .0)], .01, 8)
for nm, s in (('cowin', 1), ('cowout', -1)):
    z = s * (D + .085); box('door__' + nm, pvc, (1.5, 2.24, .05), (3, F(1.15), z)); 
    for y in (.05, .8, 1.55, 2.24): box('door__' + nm, zinc, (1.5, .06, .062), (3, F(y), z))
    for x in (2.27, 3.73): box('door__' + nm, zinc, (.04, 2.24, .062), (x, F(1.15), z))
    box('door__' + nm, gum, (1.48, .05, .02), (3, F(.02), z)); pipe('door__' + nm, dark, [(2.4, F(.85), z + s * .03), (2.4, F(.85), z + s * .075), (2.4, F(1.15), z + s * .075), (2.4, F(1.15), z + s * .03)], .011, 8, .02)
    for x in (2.5, 3.5): box('door__' + nm, dark, (.05, .14, .012), (x, F(2.33), z)); lathe('door__' + nm, dark, [(0, 0), (.035, 0), (.035, .024), (0, .024)], (x, F(2.405), z - .012), 14, 'z')
    pipe('walls__track', zinc, [(.62, F(2.36), z), (3.85, F(2.36), z)], .012, 8)
    for x in (.68, 1.6, 2.5, 3.5, 3.8): box('walls__track', zinc, (.05, .12, .012), (x, F(2.42), s * (D + .02))); box('walls__track', zinc, (.05, .012, .09), (x, F(2.372) , s * (D + .06)))
    box('walls__track', trim, (3.3, .012, .17), (2.23, F(2.49), s * (D + .1))); box('walls__track', trim, (3.3, .1, .012), (2.23, F(2.45), s * (D + .18)))
    box('walls__track', black, (.24, .13, .09), (3.55, F(2.58), s * (D + .06)))   # the drive that slides it when her collar is read
lathe('walls__lamp', dark, [(0, 0), (.1, 0), (.12, .06), (0, .1)], (-1.2, F(2.42), D + .16), 14); pipe('walls__lamp', dark, [(-1.2, F(2.5), D + .02), (-1.2, F(2.56), D + .12), (-1.2, F(2.5), D + .16)], .012, 8, .03); lathe('walls__lamp', lens, [(0, -.03), (.05, -.02), (.06, 0)], (-1.2, F(2.42), D + .16), 12)
# --- the wall between the milk room and the robot's room, x 0.6 to 0.7: a doorway (its door stands slid open), a window onto the robot
IN = [(-.6, .4, 0, 2.1), (.9, 2.3, 1.05, 2.0)]
for x0, x1, a, b in rects(-3.84, 3.84, 0, C, IN): box('fit__partition', pvc, (.1, b - a, x1 - x0), (.65, F((a + b) / 2), (x0 + x1) / 2))
for h in IN:
    for z in (h[0] - .03, h[1] + .03): box('fit__partition', inoxb, (.12, h[3] - h[2] + .06, .06), (.65, F((h[2] + h[3]) / 2 + (.03 if h[2] < .1 else 0)), z))
    for y in [h[3] + .03] + ([h[2] - .03] if h[2] > .1 else []): box('fit__partition', inoxb, (.12, .06, h[1] - h[0]), (.65, F(y), (h[0] + h[1]) / 2))
box('fit__pane', pane, (.008, .93, 1.38), (.65, F(1.525), 1.6)); 
box('fit__slider', pvc, (.04, 2.12, 1.06), (.745, F(1.08), -1.16)); pipe('fit__slider', zinc, [(.76, F(2.22), -1.72), (.76, F(2.22), .5)], .014, 8); pipe('fit__slider', dark, [(.765, F(.95), -.72), (.8, F(.95), -.72), (.8, F(1.2), -.72), (.765, F(1.2), -.72)], .01, 8, .02)
for z in (-1.5, -.85): box('fit__slider', dark, (.012, .12, .05), (.76, F(2.17), z))
for z in (-1.68, -.6, .46): box('fit__slider', zinc, (.09, .03, .03), (.73, F(2.22), z))
# --- the milking box: posts and rails, solid splash low, the trough on its front gate, gates in and out
X0, X1, ZB, ZF = 2.42, 3.58, 2.62, -.32
for x in (X0, X1):
    for z in (3.75, ZB, 1.25 if x == X0 else 1.2, ZF, -2.0, -3.75):
        box('fit__box', zinc, (.07, 1.62 if ZF <= z <= ZB else 1.3, .07), (x, F((1.62 if ZF <= z <= ZB else 1.3) / 2), z)); box('fit__box', zinc, (.14, .01, .14), (x, F(.02), z))
        for q in (-.05, .05): bolt('fit__box', dark, (x + q, F(.025), z + .05), 'y', .009)
for x in (X0, X1):
    for a, b in (((3.75, ZB), (ZF, -2.0), (-2.0, -3.75)) if x == X0 else ((3.75, ZB), (-2.0, -3.75))):
        for y in (.45, .8, 1.22): pipe('fit__box', zinc, [(x, F(y), a), (x, F(y), b)], .024, 10)
for y in (.95, 1.25, 1.55): pipe('fit__box', inoxb, [(X0, F(y), ZB), (X0, F(y), ZF)], .024, 10)
for y in (.35, .65, .95, 1.25, 1.55): pipe('fit__box', inoxb, [(X1, F(y), ZB), (X1, F(y), ZF)], .024, 10)
box('fit__box', inoxb, (.01, .5, 1.3), (X0 + .03, F(.62), .38)); box('fit__box', inoxb, (.01, .5, .5), (X0 + .03, F(.62), 2.3))
for z in (ZB, ZF): box('fit__box', inoxb, (X1 - X0, .06, .06), (3, F(1.86), z)); [box('fit__box', inoxb, (.06, .28, .06), (x, F(1.74), z)) for x in (X0, X1)]
box('fit__box', grey, (.34, .1, .16), (3, F(1.9), ZF - .02)); box('fit__box', black, (.2, .02, .12), (3, F(1.84), ZF - .02))       # the collar reader
for nm, z, x, s in (('gatein', ZB + .05, X1 - .01, -1), ('gateout', ZF - .05, X1 - .01, -1)):     # each hung on its east post
    for y in (.4, .7, 1.0, 1.3): pipe('door__' + nm, inoxb, [(x - .05, F(y), z), (X0 + .08, F(y), z)], .02, 8)
    for q in (x - .05, X0 + .08): pipe('door__' + nm, inoxb, [(q, F(.36), z), (q, F(1.34), z)], .022, 8)
# (the trough, on the front gate: out of her way with it)
tz = ZF - .07; 
for q in ((.012, .34, .24, 2.74, tz - .13), (.012, .34, .24, 3.26, tz - .13), (.52, .34, .012, 3, tz - .25), (.52, .26, .012, 3, tz - .012)): box('door__gateout', inox, q[:3], (q[3], F(.84 if q[1] > .3 else .8), q[4]))
box('door__gateout', inox, (.52, .012, .25), (3, F(.675), tz - .13)); litter('door__gateout', feed, 2.76, 3.24, tz - .24, tz - .03, F(.68), .05, .07, 4, 0)
pipe('fit__feedpipe', white, [(3.0, F(C), -1.1), (3.0, F(2.0), -1.1), (3.0, F(1.9), -.72)], .05, 12, .06); lathe('fit__feedpipe', grey, [(.09, 0), (.12, .3), (.12, .5), (0, .5)], (3.0, F(2.2), -1.1), 16); box('fit__feedpipe', black, (.12, .14, .16), (3.14, F(2.4), -1.1))
# --- the robot: a cabinet beside the box, its rail, the arm that comes in under her (a part of its own), its screen, hoses, the jar the milk runs to
box('fit__robot', white, (.62, 1.75, .95), (1.84, F(.935), .42)); box('fit__robot', inoxb, (.64, .06, .97), (1.84, F(.06), .42)); box('fit__robot', inoxb, (.64, .03, .97), (1.84, F(1.825), .42))
for z in (.18, .66): box('fit__robot', pvc, (.012, 1.5, .44), (1.525, F(.96), z)); box('fit__robot', dark, (.02, .12, .02), (1.512, F(1.0), z + (.17 if z < .4 else -.17)))
box('fit__robot', red, (.63, .05, .955), (1.84, F(1.7), .42))
box('fit__screen', black, (.035, .3, .4), (.58, F(1.2), .65)); box('fit__screen', screen, (.004, .25, .35), (.561, F(1.205), .65)); lathe('fit__screen', red, [(0, 0), (.025, 0), (.025, .02), (0, .02)], (.58, F(.98), .65), 14, 'x', True, None); pipe('fit__screen', grey, [(.585, F(1.35), .8), (.585, F(C), .8)], .009, 6)
box('fit__robot', inoxb, (.5, .1, .12), (2.12, F(.62), 1.02)); box('fit__robot', dark, (.18, .5, .3), (2.03, F(.45), 1.06)); pipe('fit__robot', inox, [(1.95, F(.36), 1.2), (1.95, F(.36), 2.2)], .025, 10); 
for z in (1.25, 2.2): box('fit__robot', dark, (.1, .36, .06), (1.95, F(.19), z))
ax, ay, az = 2.0, .34, 1.78     # the arm, drawn back: its head at x 2.32; it slides 0.68 m in and up 0.1 (js/farmmilk.js)
box('door__arm', inoxb, (.16, .16, .2), (1.95, F(.36), az)); box('door__arm', white, (.5, .09, .11), (2.1, F(ay + .02), az)); box('door__arm', inoxb, (.2, .05, .24), (2.28, F(ay - .02), az)); box('door__arm', black, (.07, .07, .09), (2.33, F(ay + .07), az - .16)); box('door__arm', screen, (.004, .04, .06), (2.367, F(ay + .07), az - .16))
for dx, dz in ((-.055, -.06), (.055, -.06), (-.055, .06), (.055, .06)):
    lathe('door__arm', inox, [(0, 0), (.017, 0), (.02, .02), (.02, .11), (.015, .125)], (2.28 + dx, F(ay + .005), az + dz), 12); lathe('door__arm', gum, [(.021, 0), (.021, .02), (.011, .022)], (2.28 + dx, F(ay + .12), az + dz), 12)
    pipe('door__arm', hose, [(2.28 + dx, F(ay), az + dz), (2.28 + dx * .6, F(ay - .06), az + dz * .7), (2.1, F(ay - .07), az + dz * .5), (1.92, F(ay - .03), az + dz * .4)], .008, 6, .03)
lathe('fit__jar', pane, [(0, 0), (.09, .02), (.11, .08), (.11, .34), (.07, .42), (0, .43)], (1.84, F(.98), 1.12), 18); lathe('fit__jar', milk, [(0, .01), (.085, .025), (.1, .08), (.1, .2), (0, .2)], (1.84, F(.98), 1.12), 18)
box('fit__jar', inoxb, (.26, .03, .26), (1.84, F(.965), 1.12)); lathe('fit__jar', inoxb, [(0, 0), (.075, 0), (.075, .04), (0, .04)], (1.84, F(1.39), 1.12), 16); box('fit__jar', inoxb, (.04, .5, .04), (1.72, F(1.2), 1.02)); 
pipe('fit__jar', hose, [(1.84, F(.96), 1.12), (1.84, F(.8), 1.12), (1.93, F(.72), 1.12)], .014, 8, .03)
# milk line: from the jar up to the ceiling, over to the milk room, through the filter and the plate cooler, into the tank; the vacuum pump in the corner
pipe('fit__line', inox, [(1.84, F(1.43), 1.12), (1.84, F(2.72), 1.12), (.95, F(2.72), 1.12), (.95, F(2.72), -2.55), (-1.55, F(2.72), -2.55), (-1.55, F(1.52), -2.55)], .02, 10, .08)
for q in ((1.4, 1.12), (.95, .2), (.95, -1.6), (.1, -2.55), (-.9, -2.55)): pipe('fit__line', zinc, [(q[0], F(2.72), q[1]), (q[0], F(C), q[1])], .005, 6); torus('fit__line', zinc, (q[0], F(2.72), q[1]), .024, .004, 'z' if q[1] in (.2, -1.6) else 'x', 12, 4)
box('fit__pump', dark, (.5, .06, .7), (1.15, F(.05), -3.3)); lathe('fit__pump', blue, [(0, 0), (.14, 0), (.15, .02), (.15, .3), (0, .32)], (1.15, F(.26), -3.62), 18, 'z'); lathe('fit__pump', dark, [(0, 0), (.11, 0), (.12, .24), (0, .26)], (1.15, F(.24), -3.28), 16, 'z'); lathe('fit__pump', inoxb, [(0, 0), (.13, 0), (.13, .42), (0, .46)], (1.7, F(.02), -3.55), 18)
pipe('fit__copper', white, [(1.15, F(.36), -3.3), (1.15, F(2.6), -3.3), (1.3, F(2.6), -3.3), (1.3, F(2.6), .8), (1.7, F(2.6), .8), (1.7, F(1.83), .8)], .03, 10, .1); pipe('fit__pump', white, [(1.27, F(.36), -3.45), (1.7, F(.6), -3.55), (1.7, F(.46), -3.55)], .02, 8, .05)
for z in (-2.6, -1.0): box('fit__pump', zinc, (.02, .4, .03), (1.3, F(2.81), z))
# --- MILK ROOM. The bulk tank: a closed cylinder lying on four feet by the back wall
TX, TZ, TY = -2.35, -2.75, .92
lathe('fit__tank', inox, [(0, -1.06), (.3, -1.04), (.52, -.98), (.6, -.88), (.6, .88), (.52, .98), (.3, 1.04), (0, 1.06)], (TX, F(TY), TZ), 40, 'x')
for x in (-.84, .84): lathe('fit__tank', inoxb, [(.601, -.02), (.608, -.02), (.608, .02), (.601, .02)], (TX + x, F(TY), TZ), 40, 'x')
for x in (-.72, .72):
    for z in (-.38, .38): pipe('fit__tank', inoxb, [(TX + x, F(.03), TZ + z), (TX + x, F(.5), TZ + z)], .03, 10); lathe('fit__tank', black, [(0, 0), (.055, 0), (.045, .03), (0, .03)], (TX + x, F(0), TZ + z), 14)
    box('fit__tank', inoxb, (.08, .1, .9), (TX + x, F(.4), TZ))
lathe('fit__tank', inox, [(.22, 0), (.22, .1), (.24, .1), (.24, .13), (.1, .16), (0, .165)], (TX - .3, F(TY + .57), TZ), 24); pipe('fit__tank', inoxb, [(TX - .3, F(TY + .72), TZ - .06), (TX - .3, F(TY + .78), TZ - .06), (TX - .3, F(TY + .78), TZ + .06), (TX - .3, F(TY + .72), TZ + .06)], .009, 8, .015)
lathe('fit__tank', blue, [(0, 0), (.09, 0), (.1, .02), (.1, .2), (.06, .25), (0, .25)], (TX + .28, F(TY + .62), TZ), 18); lathe('fit__tank', inoxb, [(0, 0), (.07, 0), (.05, .05), (0, .05)], (TX + .28, F(TY + .58), TZ), 14)
lathe('fit__tank', inoxb, [(0, 0), (.045, 0), (.045, .06), (0, .06)], (-1.55, F(TY + .57), -2.55), 14)
pipe('fit__tank', inox, [(TX + .92, F(.5), TZ), (TX + 1.12, F(.36), TZ), (TX + 1.24, F(.36), TZ)], .03, 12, .04); lathe('fit__tank', inoxb, [(0, 0), (.05, 0), (.05, .06), (0, .06)], (TX + 1.17, F(.36), TZ), 16, 'x'); pipe('fit__tank', red, [(TX + 1.2, F(.4), TZ), (TX + 1.2, F(.47), TZ), (TX + 1.2, F(.47), TZ + .11)], .009, 8, .015); lathe('fit__tank', inoxb, [(0, 0), (.042, 0), (.042, .025), (0, .025)], (TX + 1.24, F(.36), TZ), 16, 'x')
box('fit__gauge', inoxb, (.34, .42, .1), (TX + .1, F(1.12), TZ + .63)); box('fit__gauge', white, (.3, .38, .012), (TX + .1, F(1.12), TZ + .685)); box('fit__gauge', screen, (.2, .1, .006), (TX + .1, F(1.22), TZ + .693)); 
for i, m in enumerate((grey, blue, red)): lathe('fit__gauge', m, [(0, 0), (.016, 0), (.014, .01), (0, .01)], (TX + .03 + i * .07, F(1.06), TZ + .69), 12, 'z')
pipe('fit__gauge', black, [(TX + .1, F(.92), TZ + .63), (TX + .1, F(.6), TZ + .6)], .008, 6)
# the cooling unit, its lines to the tank
box('fit__chiller', grey, (.8, .05, .5), (.08, F(.05), -3.5)); box('fit__chiller', dark, (.3, .3, .42), (.28, F(.24), -3.5)); lathe('fit__chiller', black, [(0, 0), (.13, 0), (.14, .05), (.14, .22), (.08, .28), (0, .28)], (-.12, F(.075), -3.5), 18)
for i in range(16): box('fit__chiller', zinc, (.28, .34, .003), (.28, F(.25), -3.3 + i * .008))
torus('fit__chiller', dark, (.28, F(.25), -3.165), .14, .006, 'z', 20, 5); torus('fit__chiller', dark, (.28, F(.25), -3.165), .08, .004, 'z', 16, 5); 
for a in (0, math.pi / 2): beam('fit__chiller', dark, (.28 - .14 * math.cos(a), F(.25 - .14 * math.sin(a)), -3.165), (.28 + .14 * math.cos(a), F(.25 + .14 * math.sin(a)), -3.165), .006, .006)
for i, (r, m) in enumerate(((.008, copper), (.016, black))): pipe('fit__chiller', m, [(-.12 + i * .05, F(.33), -3.5), (-.12 + i * .05, F(.62 + i * .06), -3.5), (-.12 + i * .05, F(.62 + i * .06), -3.76), (-1.5, F(.62 + i * .06), -3.76), (-1.62, F(.6 + i * .06), -3.27)], r, 8, .05)
# the wash unit for the tank, on the back wall: a box, two jugs of cleaner on a shelf
box('fit__cip', white, (.45, .55, .2), (-.75, F(1.5), -3.75)); box('fit__cip', screen, (.14, .07, .006), (-.82, F(1.65), -3.647)); lathe('fit__cip', grey, [(0, 0), (.035, 0), (.03, .02), (0, .02)], (-.65, F(1.62), -3.65), 14, 'z'); pipe('fit__cip', white, [(-.75, F(1.77), -3.75), (-.75, F(2.5), -3.75), (-2.65, F(2.5), -3.75), (-2.65, F(2.5), -2.75), (-2.65, F(1.63), -2.75)], .016, 8, .06)
box('fit__cip', inoxb, (.55, .02, .22), (-.75, F(.9), -3.74)); [beam('fit__cip', inoxb, (x, F(.89), -3.65), (x, F(.74), -3.84), .02, .02) for x in (-.95, -.55)]
for i, m in enumerate((blue, red)): box('fit__cip', white, (.18, .22, .13), (-.87 + i * .24, F(1.02), -3.74)); lathe('fit__cip', m, [(0, 0), (.028, 0), (.028, .035), (0, .035)], (-.82 + i * .24, F(1.13), -3.74), 12); box('fit__cip', m, (.1, .1, .004), (-.87 + i * .24, F(1.0), -3.673)); pipe('fit__cip', hose, [(-.82 + i * .24, F(1.16), -3.74), (-.82 + i * .24, F(1.23), -3.74)], .006, 6)
# --- the double sink on the wall to the robot: bowls 0.5 deep in z, a mixer tap, the pre-rinse, a rack over it
SX, SZ = .3, -2.05; RIM = .8
for z in (SZ - .36, SZ + .36):
    for q in ((.012, .26, .56, SX - .22, z), (.012, .26, .56, SX + .22, z), (.44, .26, .012, SX, z - .28), (.44, .26, .012, SX, z + .28)): box('fit__sink', inox, q[:3], (q[3], F(RIM - .13), q[4]))
    box('fit__sink', inox, (.44, .012, .56), (SX, F(RIM - .26), z)); lathe('fit__sink', dark, [(0, 0), (.035, 0), (.03, .006), (0, .006)], (SX, F(RIM - .254), z), 14); pipe('fit__sink', inoxb, [(SX, F(RIM - .26), z), (SX, F(.36), z), (SX + .16, F(.36), z), (SX + .16, F(.02), z)], .022, 8, .04)
for a in ((SX - .24, .05, 1.48, 0), (SX + .25, .07, 1.48, 0)): box('fit__sink', inox, (a[1], .02, a[2]), (a[0], F(RIM), SZ))
for z in (SZ - .69, SZ, SZ + .69): box('fit__sink', inox, (.5, .02, .1 if z != SZ else .16), (SX, F(RIM), z))
box('fit__sink', inox, (.014, .3, 1.48), (.585, F(RIM + .14), SZ))
for x in (SX - .22, SX + .22):
    for z in (SZ - .69, SZ + .69): pipe('fit__sink', inoxb, [(x, F(.03), z), (x, F(RIM - .01), z)], .019, 8); lathe('fit__sink', black, [(0, 0), (.028, 0), (.022, .03), (0, .03)], (x, F(0), z), 10)
for x in (SX - .22, SX + .22): pipe('fit__sink', inoxb, [(x, F(.22), SZ - .69), (x, F(.22), SZ + .69)], .012, 8)
pipe('fit__sink', inox, [(.56, F(1.0), SZ), (.5, F(1.0), SZ), (.5, F(1.22), SZ), (.3, F(1.22), SZ), (.3, F(1.12), SZ)], .012, 10, .05); [lathe('fit__sink', m, [(0, 0), (.022, 0), (.02, .02), (0, .02)], (.5, F(1.0), SZ + q), 12, 'z') for q, m in ((-.06, blue), (.04, red))]; box('fit__sink', inoxb, (.05, .05, .16), (.53, F(1.0), SZ))
box('fit__rack', inoxb, (.26, .012, 1.3), (.46, F(1.62), SZ)); [beam('fit__rack', inoxb, (.36, F(1.61), z), (.59, F(1.45), z), .012, .02) for z in (SZ - .55, SZ + .55)]
for i in range(4): lathe('fit__rack', inox, [(0, 0), (.08, 0), (.085, .02), (.085, .2), (.09, .205), (.08, .205), (.078, .015), (0, .012)], (.46, F(1.628), SZ - .48 + i * .24), 18)
lathe('fit__soap', blue, [(0, 0), (.035, 0), (.035, .12), (.012, .15), (0, .15)], (.55, F(RIM + .012), SZ + .62), 14)
# --- the pasteurizer: a jacketed vat on three legs, half its lid lifted off, its stirrer, thermometer and valve; the chart recorder on the wall
PX, PZ = -3.38, -1.0
lathe('fit__vat', inox, [(0, .36), (.2, .37), (.33, .43), (.35, .48), (.35, .9), (.36, .91), (.35, .925), (.31, .925), (.31, .5), (.2, .42), (0, .41)], (PX, F(0), PZ), 34)
for a in (.5, 2.6, 4.7): x, z = PX + .28 * math.cos(a), PZ + .28 * math.sin(a); pipe('fit__vat', inoxb, [(x, F(.02), z), (x, F(.46), z)], .02, 8); lathe('fit__vat', black, [(0, 0), (.03, 0), (.025, .025), (0, .025)], (x, F(0), z), 10)
lathe('fit__vat', milk, [(.31, 0), (0, 0)][::-1], (PX, F(.8), PZ), 28)
V = [(PX + r_ * math.cos(a), F(.932), PZ + r_ * math.sin(a)) for a in [math.pi / 2 + i * math.pi / 14 for i in range(15)] for r_ in (.35, 0)]; add('fit__vat', inox, V, [[i * 2, i * 2 + 1, i * 2 + 2] for i in range(14)], [[(0, 0), (.3, 0), (.3, .05)]] * 14)
beam('fit__vat', inoxb, (PX, F(.945), PZ - .36), (PX, F(.945), PZ + .36), .09, .025); lathe('fit__vat', blue, [(0, 0), (.06, 0), (.065, .02), (.065, .16), (.04, .2), (0, .2)], (PX, F(.958), PZ), 16); pipe('fit__vat', inoxb, [(PX, F(.94), PZ), (PX, F(.5), PZ)], .009, 8); box('fit__vat', inoxb, (.3, .05, .01), (PX, F(.52), PZ), (0, .6, 0))
pipe('fit__vat', inox, [(PX + .2, F(.42), PZ + .1), (PX + .36, F(.36), PZ + .18)], .022, 10); pipe('fit__vat', red, [(PX + .36, F(.38), PZ + .18), (PX + .36, F(.45), PZ + .18), (PX + .44, F(.45), PZ + .22)], .008, 8, .01)
pipe('fit__vat', inoxb, [(PX + .24, F(.93), PZ + .16), (PX + .24, F(1.1), PZ + .16)], .006, 6); lathe('fit__vat', white, [(0, 0), (.05, 0), (.05, .02), (0, .02)], (PX + .25, F(1.13), PZ + .16), 20, 'x'); torus('fit__vat', inoxb, (PX + .27, F(1.13), PZ + .16), .05, .006, 'x', 20, 5)
box('fit__chart', grey, (.1, .36, .32), (-3.79, F(1.5), PZ)); lathe('fit__chart', paper, [(0, 0), (.13, 0), (.13, .004), (0, .004)], (-3.74, F(1.52), PZ), 26, 'x'); beam('fit__chart', red, (-3.732, F(1.52), PZ), (-3.732, F(1.6), PZ + .07), .003, .004); pipe('fit__chart', black, [(-3.8, F(1.32), PZ), (-3.8, F(1.0), PZ), (-3.7, F(.7), PZ)], .008, 6, .05)
# --- the bench with the filler: four spouts from a bowl; a lever at its side
BZ0, BZ1, BX, BY = -.1, 2.75, -3.53, .72
box('fit__bench', inox, (.62, .03, BZ1 - BZ0), (BX, F(BY - .015), (BZ0 + BZ1) / 2)); box('fit__bench', inox, (.014, .14, BZ1 - BZ0), (-3.835, F(BY + .07), (BZ0 + BZ1) / 2)); box('fit__bench', inoxb, (.56, .02, BZ1 - BZ0 - .1), (BX, F(.24), (BZ0 + BZ1) / 2))
for x in (BX - .26, BX + .26):
    for z in (BZ0 + .06, (BZ0 + BZ1) / 2, BZ1 - .06): pipe('fit__bench', inoxb, [(x, F(.02), z), (x, F(BY - .03), z)], .02, 8); lathe('fit__bench', black, [(0, 0), (.03, 0), (.024, .03), (0, .03)], (x, F(0), z), 10)
FZ = .95    # the filler's middle; its spouts 0.1 apart along z, over x -3.36
for z in (FZ - .31, FZ + .31): box('fit__filler', inoxb, (.1, .62, .05), (-3.7, F(BY + .31), z))
box('fit__filler', inox, (.36, .2, .67), (-3.52, F(BY + .67), FZ)); box('fit__filler', inoxb, (.38, .015, .69), (-3.52, F(BY + .778), FZ))
for i in range(4): z = FZ + (i - 1.5) * .1; lathe('fit__filler', inox, [(0, 0), (.009, 0), (.009, .16), (.02, .16), (.02, .27), (0, .27)], (-3.36, F(BY + .32), z), 12); lathe('fit__filler', black, [(.028, 0), (.028, .03), (.012, .04)], (-3.36, F(BY + .35), z), 12)
pipe('door__lever', inoxb, [(-3.36, F(BY + .62), FZ + .36), (-3.22, F(BY + .4), FZ + .36)], .009, 8); lathe('door__lever', red, [(0, 0), (.018, .006), (.022, .022), (.018, .038), (0, .044)], (-3.22, F(BY + .37), FZ + .36), 14); lathe('fit__filler', inoxb, [(0, 0), (.025, 0), (.025, .05), (0, .05)], (-3.36, F(BY + .62), FZ + .33), 14, 'z')
pipe('fit__filler', inox, [(PX - .12, F(.42), PZ + .15), (-3.74, F(.36), PZ + .3), (-3.76, F(.36), FZ - .42), (-3.76, F(1.62), FZ - .42), (-3.6, F(1.62), FZ - .15), (-3.6, F(BY + .77), FZ - .15)], .014, 8, .07); lathe('fit__filler', inoxb, [(0, 0), (.06, 0), (.06, .16), (0, .16)], (-3.74, F(.28), PZ + .5), 16, 'z')
lathe('fit__caps', inoxb, [(0, 0), (.09, 0), (.1, .07), (.095, .07), (.085, .008), (0, .008)], (-3.74, F(BY), 1.5), 18)
for i in range(16): a = i * 2.4; r_ = .02 + .05 * (i % 4) / 3; lathe('fit__caps', blue, [(0, 0), (.019, 0), (.018, .008), (0, .008)], (-3.74 + r_ * math.cos(a), F(BY + .01 + (i // 6) * .012), 1.5 + r_ * math.sin(a)), 10)
# --- crates for eight bottles, two rows of four, 21 x 41 cm; the ones he fills are drawn by js/farmmilk.js. A bottle by itself (drawn many times)
def crate(node, x, y, z, m=blue):
    for s in (-1, 1):
        for h, t in ((.015, .03), (.13, .025), (.24, .03)): box(node, m, (.01, t, .41), (x + s * .1, y + h, z)); box(node, m, (.2, t, .01), (x, y + h, z + s * .2))
        for q in (-.195, -.1, 0, .1, .195): box(node, m, (.01, .25, .01), (x + s * .1, y + .127, z + q))
        for q in (-.045, .045): box(node, m, (.01, .25, .01), (x + q, y + .127, z + s * .2))
    for i in range(4): box(node, m, (.012, .006, .4), (x - .075 + i * .05, y + .003, z))
    for q in (-.1, 0, .1): box(node, m, (.2, .06, .004), (x, y + .045, z + q))
    box(node, m, (.004, .06, .4), (x, y + .045, z))
crate('tool__crate', 0, 0, 0)
for j, n in ((-3.62, 4), (-3.38, 3)):
    for i in range(n): crate('fit__crates', j, F(.045 + i * .256), 3.5)
box('fit__crates', ash, (.52, .02, .46), (-3.5, F(.034), 3.5)); [box('fit__crates', ash, (.52, .024, .06), (-3.5, F(.012), 3.5 + q)) for q in (-.19, .19)]
lathe('tool__bottle', pane, [(0, 0), (.04, 0), (.043, .008), (.043, .15), (.036, .18), (.021, .205), (.019, .225), (.022, .23), (.022, .238)], (0, 0, 0), 14); lathe('tool__milk', milk, [(0, .004), (.039, .005), (.04, .15), (.033, .178), (.018, .203), (0, .203)], (0, 0, 0), 12); lathe('tool__cap', blue, [(.0235, .226), (.0235, .241), (0, .242)], (0, 0, 0), 12)
# --- the hot-water tank, the hose on its reel, squeegee and brush on their rail, hand basin, towels, bin, charts, boots, switch and lamps
lathe('fit__boiler', white, [(0, .05), (.27, .05), (.28, .07), (.28, 1.48), (.27, 1.52), (.1, 1.55), (0, 1.55)], (.27, F(0), 3.5), 28); [box('fit__boiler', dark, (.05, .06, .05), (.27 + .18 * a, F(.03), 3.5 + .18 * b)) for a in (-1, 1) for b in (-1, 1)]; box('fit__boiler', grey, (.02, .16, .12), (-.012, F(.4), 3.5))
pipe('fit__copper', copper, [(.2, F(1.54), 3.5), (.2, F(2.55), 3.5), (.55, F(2.55), 3.5), (.55, F(2.55), SZ + .04), (.55, F(1.02), SZ + .04)], .011, 8, .05); pipe('fit__copper', copper, [(.34, F(1.54), 3.5), (.34, F(2.65), 3.5), (.55, F(2.65), 3.5), (.55, F(2.65), SZ - .06), (.55, F(1.02), SZ - .06)], .011, 8, .05); lathe('fit__boiler', brass, [(0, 0), (.02, 0), (.02, .06), (0, .06)], (.34, F(1.75), 3.5), 10)
for q in range(4): box('fit__boiler', brass, (.02, .13, .01), (.585, F(2.6), -1.4 + q * 1.3))
HZ = 2.78; box('fit__reel', dark, (.05, .3, .1), (.575, F(1.35), HZ)); lathe('fit__reel', red, [(0, 0), (.2, 0), (.2, .008), (0, .008)], (.36, F(1.35), HZ), 24, 'x'); lathe('fit__reel', red, [(0, 0), (.2, 0), (.2, .008), (0, .008)], (.54, F(1.35), HZ), 24, 'x')
for i in range(6): torus('fit__reel', hoser, (.382 + i * .028, F(1.35), HZ), .15, .013, 'x', 26, 7)
torus('fit__reel', hoser, (.41, F(1.35), HZ), .122, .013, 'x', 24, 6); pipe('fit__reel', hoser, [(.41, F(1.35), HZ - .15), (.41, F(.95), HZ - .16)], .012, 8); pipe('fit__reel', brass, [(.41, F(.95), HZ - .16), (.41, F(.8), HZ - .16)], .011, 8)
box('fit__rail', inoxb, (1.1, .06, .015), (-.05, F(1.25), 3.83))
for x in (-.45, -.1): pipe('fit__rail', inoxb, [(x - .03, F(1.25), 3.82), (x - .03, F(1.25), 3.74)], .006, 6); pipe('fit__rail', inoxb, [(x + .03, F(1.25), 3.82), (x + .03, F(1.25), 3.74)], .006, 6)
# (squeegee and scrubbing brush: each upright at the origin, 1.2 m long, the head along x)
box('tool__squeegee', inoxb, (.45, .035, .025), (0, .045, 0)); box('tool__squeegee', gum, (.45, .035, .006), (0, .0175, 0)); pipe('tool__squeegee', ash, [(0, .06, 0), (0, 1.2, 0)], .0125, 10); lathe('tool__squeegee', inoxb, [(.016, 0), (.016, .1), (.013, .1)], (0, .055, 0), 10)
box('fit__brush2', blue, (.3, .03, .07), (-.1, F(.075), 3.78)); box('fit__brush2', bris, (.29, .045, .06), (-.1, F(.04), 3.78)); pipe('fit__brush2', ash, [(-.1, F(.09), 3.78), (-.1, F(1.35), 3.78)], .0125, 10)
pipe('tool__hand', white, [(0, 0, 0), (0, 0, -.17)], .012, 8); box('tool__hand', white, (.055, .018, .09), (0, .0, -.21)); box('tool__hand', bris, (.05, .03, .085), (0, -.024, -.21))
box('fit__basin', white, (.4, .14, .3), (-2.05, F(.82), 3.7)); lathe('fit__basin', inoxb, [(0, 0), (.02, 0), (.02, .006), (0, .006)], (-2.05, F(.892), 3.68), 10); pipe('fit__basin', inoxb, [(-2.05, F(.89), 3.8), (-2.05, F(1.02), 3.8), (-2.05, F(1.02), 3.68)], .01, 8, .03); pipe('fit__basin', white, [(-2.05, F(.75), 3.72), (-2.05, F(.45), 3.72), (-2.05, F(.45), 3.85)], .018, 8, .03); box('fit__basin', white, (.26, .3, .12), (-2.05, F(1.45), 3.79)); box('fit__basin', paper, (.2, .06, .003), (-2.05, F(1.29), 3.74)); lathe('fit__basin', blue, [(0, 0), (.03, 0), (.03, .1), (.01, .12), (0, .12)], (-1.93, F(.892), 3.77), 12)
lathe('fit__bin', grey, [(0, 0), (.13, 0), (.15, .4), (.155, .4), (.14, .42), (0, .44)], (-2.55, F(0), 3.62), 18)
box('fit__board', white, (.012, .5, .7), (-3.838, F(1.62), 3.2)); box('fit__board', paper, (.004, .3, .21), (-3.829, F(1.65), 3.05)); box('fit__board', paper, (.004, .3, .21), (-3.829, F(1.65), 3.34)); [box('fit__board', dark, (.002, .006, .16), (-3.826, F(1.54 + i * .035), z)) for i in range(6) for z in (3.05, 3.34)]
box('fit__switch', white, (.08, .12, .02), (-.52, F(1.15), 3.83)); pipe('fit__switch', grey, [(-.52, F(1.21), 3.84), (-.52, F(C), 3.84)], .009, 6); box('fit__panel', grey, (.42, .6, .12), (1.6, F(1.45), 3.78)); box('fit__panel', white, (.38, .55, .01), (1.6, F(1.45), 3.716)); [pipe('fit__panel', grey, [(1.45 + i * .1, F(1.75), 3.78), (1.45 + i * .1, F(C), 3.78)], .011, 6) for i in range(4)]
for i, s in enumerate((-1, 1)): box('fit__boots', blue, (.1, .05, .27), (-2.95 + i * .13, F(.025), 3.62)); lathe('fit__boots', blue, [(0, 0), (.055, 0), (.06, .28), (.052, .28), (.05, .05), (0, .05)], (-2.95 + i * .13, F(.04), 3.69), 14)
for x, z, l in ((-1.7, -1.9, 1.3), (-1.7, 1.7, 1.3), (1.55, 0, 1.3), (3.0, -2.2, 1.2), (3.0, 2.1, 1.2)):
    box('fit__lamps', white, (l if x < 1 else .12, .07, .12 if x < 1 else l), (x, F(C - .037), z)); box('fit__lens', lens, (l - .06 if x < 1 else .1, .03, .1 if x < 1 else l - .06), (x, F(C - .085), z))
outside(skip=('fit__shade', *{n for n, _ in _buf if n.startswith('tool__')}))   # (what he holds is whole: the crates showed four bars of theirs)
save('milkhouse')
