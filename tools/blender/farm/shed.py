# The machine shed (30 x 16 m, 6.0 m at the eaves, 7.6 m at the ridge over its slab), its outside and its steel frame, after real farm steel buildings: tapered rafters and
# columns of I sections (frames stand at the doors' jambs, none in a doorway), Z purlins and girts, rod bracing, ribbed 29-gauge sheet at 30 cm, white-faced blanket insulation
# behind it, two 6.0 x 5.0 m overhead doors of five sections on tracks with a spring shaft and an opener, a 1.0 m man door between them, windows between the girts. Sizes est. where
# no sheet is named. Then shed_in.py: what stands in the hall, the workshop corner and the two mills. blender -b --python tools/blender/farm/shed.py
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from inkit import *  # noqa: F401,F403
from inkit import _F, _buf
reset()
green = M('own', 'sheet', 0xa9bcad, .1, .55); trim = M('own', 'trim', 0x627c6c, .15, .5); roofm = M('own', 'roof', 0x93989c, .3, .5)   # ('own' colours come out of the game darker than they read here: its table takes them as they are on screen)
liner = M('plastic', 'liner', 0xdfe0da, 0, .7); tape = M('plastic', 'tape', 0xc6c8c2, 0, .6); red = M('paint', 'primer', 0x7c4436, 0, .7); grey = M('paint', 'greysteel', 0x8e979b, 0, .6)
white = M('paint', 'door', 0xe1e2dc, 0, .5); zinc = M('galvanised', 'zinc', 0xb4babd, .8, .4); steel = M('steel', 'dark', 0x55595c, .8, .45); black = M('rubber', 'seal', 0x202224, 0, .8)
glass = M('own', 'glass', 0xbfd4dc, 0, .08, alpha=.28); conc = M('stone', 'ramp', 0xc9c5bb, 0, .9); lens = M('own', 'lens', 0xfff0cf, 0, .4)
W, D, H, RY, DW, DH = 15.0, 8.0, 6.0, 7.6, 3.0, 5.0; Y = lambda y: FY + y
SL = (RY - H) / D; under = lambda z: H + (D - abs(z)) * SL    # the roof sheet's underside at z
FR = (-14.8, -10.72, -4.28, 0, 4.28, 10.72, 14.8); DOORS = (-7.5, 7.5); MAN = (1.6, 2.6, 2.15)
def rects(a0, a1, b0, b1, holes):
    """a wall's plan of rectangles round its openings (a: along it, b: up)"""
    A = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    for x0, x1 in zip(A, A[1:]):
        y = b0
        for h in sorted([h for h in holes if h[0] <= x0 and h[1] >= x1], key=lambda h: h[2]):
            if h[2] > y + .001: yield x0, x1, y, h[2]
            y = h[3]
        if b1 > y + .001: yield x0, x1, y, b1
def ibeam(n, m, a, b, h, w, up=(0, 1, 0), t=.014):
    """an I section h high, w wide from a to b"""
    a, b, u = Vector(a), Vector(b), Vector(up); d = (b - a).normalized(); s = d.cross(u).normalized(); u = s.cross(d)
    beam(n, m, a, b, t, h - 2 * t, u)
    for k in (-1, 1): beam(n, m, a + u * (k * (h / 2 - t / 2)), b + u * (k * (h / 2 - t / 2)), w, t, u)
# --- the frames: base plate and bolts, column, haunch, rafter, ridge plates
for i, x in enumerate(FR):
    f = 'frame__a_bent%d' % i
    for s in (-1, 1):
        zc = s * 7.66; ibeam(f, red, (x, Y(.02), zc), (x, Y(5.62), zc), .3, .18, (0, 0, 1)); box(f, red, (.26, .02, .42), (x, Y(.01), zc))
        for dx in (-.09, .09):
            for dz in (-.17, .17): bolt(f, zinc, (x + dx, Y(.02), zc + dz), 'y', .02); pipe(f, zinc, [(x + dx, Y(.02), zc + dz), (x + dx, Y(.07), zc + dz)], .009, 6)
        a, b = (x, Y(under(7.66) - .36), s * 7.72), (x, Y(under(0) - .33), 0); ibeam(f, red, a, b, .3, .18)
        # the haunch, a web plate and its flange under the rafter's thick end
        q = [(x + e, Y(yy), s * zz) for e in (-.006, .006) for yy, zz in ((4.75, 7.5), (5.55, 7.5), (under(6.3) - .5, 6.3))]; F = [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]]
        F = F if s > 0 else [g[::-1] for g in F]; add(f, red, q, F, [[(q[k][2], q[k][1]) for k in g] for g in F]); beam(f, red, (x, Y(4.75), s * 7.5), (x, Y(under(6.3) - .5), s * 6.3), .18, .012)
        box(f, red, (.18, .34, .016), (x, Y(under(0) - .33), s * .012))
        for dy in (-.12, 0, .12):
            for dx in (-.06, .06): bolt(f, zinc, (x + dx, Y(under(0) - .33 + dy), s * .02), 'z', .014)
# --- girts and eave struts, purlins, rod bracing
WY0, WY1 = 2.5, 3.5; WIN = [('b', -12.76, 1.5), ('b', -7.5, 1.8), ('b', 7.5, 1.8), ('b', 2.14, 1.8), ('e', -3.6, 1.8), ('e', 2.6, 1.8), ('w', 0, 1.8)]
for k, y in enumerate((1.2, 2.4, 3.6, 4.8, 5.86)):
    for j, (a, b) in enumerate(zip(FR, FR[1:])):
        for s in (-1, 1):
            if s > 0 and any(a < d < b for d in DOORS) and y < 5.5: continue
            if s > 0 and a < 2.1 < b and y < 2.3: segs = ((a, MAN[0] - .1), (MAN[1] + .1, b))
            else: segs = ((a, b),)
            for p, q in segs: box('frame__b_girt%d%d' % (k, j), grey, (q - p, .06, .16), ((p + q) / 2, Y(y), s * 7.9))
    for s in (-1, 1): box('frame__b_girt%d_end' % k, grey, (.16, .06, 15.6), (s * 14.9 - s * .0, Y(y), 0))
for s in (-1, 1):
    for z in (-5.2, -2.6, 2.6, 5.2): ibeam('frame__b_endpost', red, (s * 14.72, Y(0), z), (s * 14.72, Y(under(z) - .52), z), .2, .12, (1, 0, 0))
for s in (-1, 1):
    for k in range(6):
        z = s * (.45 + k * 1.42); y = under(z) - .1; n = 'frame__c_purlin%d%d' % (s > 0, k); box(n, grey, (29.7, .17, .012), (0, Y(y), z)); box(n, grey, (29.7, .012, .06), (0, Y(y - .085), z + s * .03)); box(n, grey, (29.7, .012, .06), (0, Y(y + .08), z - s * .03))
def rod(a, b): pipe('frame__d_rods', zinc, [a, b], .01, 6); [lathe('frame__d_rods', zinc, [(.018, -.09), (.018, .09)], Vector(a).lerp(Vector(b), t), 8, 'y') for t in (.5,)]
for x0, x1 in ((-14.7, -10.8), (10.8, 14.7)):
    rod((x0, Y(.35), -7.72), (x1, Y(5.4), -7.72)); rod((x1, Y(.35), -7.70), (x0, Y(5.4), -7.70))
    for s in (-1, 1): rod((x0, Y(under(7.2) - .3), s * 7.2), (x1, Y(under(.3) - .3), s * .3)); rod((x1, Y(under(7.2) - .33), s * 7.2), (x0, Y(under(.3) - .33), s * .3))
# --- the walls: sheet, its ribs, the white-faced blanket behind, windows
def sheetwall(node, side, a0, a1, y0, y1, slope=False):
    """one rectangle of sheet. side: 'b' back, 'f' front (along x), 'e' / 'w' ends (along z)"""
    m, h, l = (a0 + a1) / 2, y1 - y0, a1 - a0
    for mat_, t, off in ((green, .012, .0), (liner, .02, -.03)):
        p, sz = {'b': ((m, Y((y0 + y1) / 2), -D - off), (l, h, t)), 'f': ((m, Y((y0 + y1) / 2), D + off), (l, h, t)), 'e': ((W + off, Y((y0 + y1) / 2), m), (t, h, l)), 'w': ((-W - off, Y((y0 + y1) / 2), m), (t, h, l))}[side]
        box(node, mat_, sz, p)
def ribs(node, side, a0, a1, y0, y1, up=None):
    n = round((a1 - a0) / .3)
    for i in range(n + 1):
        a = min(a1 - .03, max(a0 + .03, a0 + i * .3)); t = y1 if up is None else up(a); 
        if t - y0 < .05: continue
        p, sz = {'b': ((a, Y((y0 + t) / 2), -D - .016), (.05, t - y0, .022)), 'f': ((a, Y((y0 + t) / 2), D + .016), (.05, t - y0, .022)), 'e': ((W + .016, Y((y0 + t) / 2), a), (.022, t - y0, .05)), 'w': ((-W - .016, Y((y0 + t) / 2), a), (.022, t - y0, .05))}[side]; box(node, green, sz, p)
def wall(node, side, a0, a1, y1, holes):
    for r_ in rects(a0, a1, -.12, y1, holes): sheetwall(node, side, *r_); ribs(node, side, *r_)
def window(side, c, w):
    n = 'walls__e_windows'; s = {'b': -1, 'e': 1, 'w': -1}[side]; P = (lambda a, y, o: (a, Y(y), s * (D + o))) if side == 'b' else (lambda a, y, o: (s * (W + o), Y(y), a)); S = (lambda a, y, o: (a, y, o)) if side == 'b' else (lambda a, y, o: (o, y, a))
    for y in (WY0, WY1): box(n, white, S(w + .1, .06, .12), P(c, y, -.02)); 
    for a in (c - w / 2, c, c + w / 2): box(n, white, S(.05, WY1 - WY0, .1), P(a, (WY0 + WY1) / 2, -.02))
    box(n, glass, S(w - .05, WY1 - WY0 - .06, .006), P(c, (WY0 + WY1) / 2, -.01)); box(n, trim, S(w + .24, .035, .09), P(c, WY1 + .06, .04)); box(n, trim, S(w + .2, .03, .07), P(c, WY0 - .05, .035))
for q in WIN: window(*q)
hole = lambda side: [(c - w / 2, c + w / 2, WY0, WY1) for q, c, w in WIN if q == side]
wall('walls__c_back', 'b', -W, W, H, hole('b')); wall('walls__c_west', 'w', -D, D, H, hole('w')); wall('walls__c_east', 'e', -D, D, H, hole('e'))
wall('walls__c_front', 'f', -W, W, H + .0, [(d - DW, d + DW, -.12, DH) for d in DOORS] + [(MAN[0], MAN[1], -.12, MAN[2])])
for s, side in ((-1, 'w'), (1, 'e')):   # the gables
    n = 'walls__d_gable' + side
    for m_, x0, x1 in ((green, W - .006, W + .006), (liner, W - .04, W - .02)):
        v = [(s * x, Y(yy), z) for x in (x0, x1) for yy, z in ((H, -D), (H, D), (RY, 0))]; F = [[0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]]; F = F if s < 0 else [f[::-1] for f in F]
        F = [f[::-1] for f in F]; add(n, m_, v, F, [[(v[k][2], v[k][1]) for k in f] for f in F])
    ribs(n, side, -D, D, H, RY, lambda z: under(z) - .01)
    for k in range(9): box(n, trim, (.02, .025, .5), (s * (W + .02), Y(6.35 + k * .06), 0))   # a louvred vent up in it
    box(n, trim, (.03, .62, .6), (s * (W + .006), Y(6.59), 0))
for i in range(19): box('walls__c_tape', tape, (.075, 5.7, .002), (-13.5 + i * 1.5, Y(2.95), -D + .0412)) if not any(q == 'b' and abs(c + 13.5 - i * 1.5) < w / 2 + .1 for q, c, w in WIN) else None
for s in (-1, 1): [box('walls__c_tape', tape, (.002, 5.7, .075), (s * (W - .0412), Y(2.95), -6 + i * 1.5)) for i in range(9) if not any(q == ('e' if s > 0 else 'w') and abs(c + 6 - i * 1.5) < w / 2 + .1 for q, c, w in WIN)]
for sx in (-1, 1):
    for sz in (-1, 1): box('walls__f_trim', trim, (.16, H + .1, .012), (sx * (W - .05), Y(H / 2 - .06), sz * (D + .032))); box('walls__f_trim', trim, (.012, H + .1, .16), (sx * (W + .032), Y(H / 2 - .06), sz * (D - .05)))
box('walls__f_trim', trim, (30.05, .14, .03), (0, Y(-.02), -D - .03)); [box('walls__f_trim', trim, (.03, .14, 16.05), (s * (W + .03), Y(-.02), 0)) for s in (-1, 1)]
# --- the overhead doors: jambs, header, track, spring shaft and drums, opener; the five sections move (js/farmshed.js)
for k, d in enumerate(DOORS):
    n = 'walls__g_door%d' % k; q = 'dr' + 'we'[k]
    for s in (-1, 1):
        box(n, trim, (.14, DH + .1, .16), (d + s * (DW + .04), Y(DH / 2 - .05), D - .02)); box(n, trim, (.2, DH + .14, .012), (d + s * (DW + .1), Y(DH / 2 - .04), D + .064)); box(n, black, (.05, DH, .012), (d + s * (DW - .035), Y(DH / 2), D + .05))
        x = d + s * (DW + .02); R_ = .3; arc = [(x, Y(DH + math.sin(a) * R_), 7.76 - R_ + math.cos(a) * R_) for a in [i / 6 * math.pi / 2 for i in range(7)]]
        T = [(x, Y(.05), 7.76)] + arc + [(x, Y(DH + R_), 2.05)]
        for o in (-.028, .028): Q_ = [(p[0], p[1] - (o if i > 6 else 0), p[2] + (o if i < 2 else 0)) if i < 2 or i > 6 else (p[0], p[1] + o * math.sin((i - 1) / 6 * math.pi / 2), p[2] + o * math.cos((i - 1) / 6 * math.pi / 2)) for i, p in enumerate(T)]; [pipe('frame__e_track%d' % k, zinc, q_, .006, 4) for q_ in (Q_[:2], Q_[1:])]   # (up and over in two: as one its bounds stood across the hall)
        for z in (2.1, 4.9): pipe('frame__e_track%d' % k, zinc, [(x + s * .03, Y(DH + R_ + .03), z), (x + s * .03, Y(under(z) - .19), z)], .012, 6)
        for y in (.6, 1.9, 3.2, 4.5): box('frame__e_track%d' % k, zinc, (.07, .05, .1), (x + s * .045, Y(y), 7.82))
        lathe('frame__e_track%d' % k, zinc, [(.05, -.05), (.09, -.045), (.09, .045), (.05, .05)], (d + s * (DW - .1), Y(5.52), 7.62), 12, 'x'); box('frame__e_track%d' % k, steel, (.02, .2, .2), (d + s * (DW + .06), Y(5.52), 7.7))
    box(n, trim, (2 * DW + .5, .22, .012), (d, Y(DH + .06), D + .064)); box(n, black, (2 * DW, .012, .05), (d, Y(DH + .0), D + .035))
    pipe('frame__e_track%d' % k, steel, [(d - DW - .1, Y(5.52), 7.62), (d + DW + .1, Y(5.52), 7.62)], .015, 8)
    for s in (-1, 1): lathe('frame__e_track%d' % k, steel, [(.055, -.7), (.055, .7)], (d + s * 1.0, Y(5.52), 7.62), 12, 'x'); [torus('frame__e_track%d' % k, black, (d + s * 1.0 - .66 + i * .12, Y(5.52), 7.62), .056, .006, 'x', 12, 4) for i in range(12)]
    box('frame__e_track%d' % k, steel, (.02, .22, .2), (d, Y(5.52), 7.7)); o = d + DW + .42; box('frame__e_track%d' % k, grey, (.3, .4, .26), (o, Y(5.35), 7.66)); pipe('frame__e_track%d' % k, steel, [(d + DW + .05, Y(5.52), 7.62), (o, Y(5.52), 7.62)], .012, 6)
    for i in range(5):   # one section: 1.0 m, 5 cm thick, two pressed fields long, stiles and hinges inside; the third with four panes
        p = 'door__%s%d' % ('we'[k], i); y = i + .5; z = 7.8; holes = [(d - 2.5 + j * 1.3, d - 1.6 + j * 1.3, y - .22, y + .22) for j in range(4)] if i == 2 else []
        for a, b, y0, y1 in rects(d - DW + .015, d + DW - .015, y - .492, y + .492, holes): box(p, white, (b - a, y1 - y0, .05), ((a + b) / 2, Y((y0 + y1) / 2), z))
        for a, b, y0, y1 in holes: box(p, glass, (b - a, y1 - y0, .008), ((a + b) / 2, Y(y), z + .01)); [box(p, trim, (b - a + .06, .03, .062), ((a + b) / 2, Y(v), z)) for v in (y0, y1)]; [box(p, trim, (.03, y1 - y0, .062), (v, Y(y), z)) for v in (a, b)]
        if i != 2: [box(p, white, (5.8, .025, .012), (d, Y(y + v), z + .03)) for v in (-.3, -.1, .1, .3)]
        for v in (-2.9, -1.45, 0, 1.45, 2.9): box(p, zinc, (.07, .98, .012), (d + v, Y(y), z - .031)); 
        if i < 4: box(p, white, (5.94, .05, .012), (d, Y(i + 1.0), z - .02))   # (the lip over the joint: daylight stood in it)
        if i < 4: [box(p, zinc, (.06, .12, .02), (d + v, Y(i + .985), z - .042)) for v in (-2.9, -1.45, 0, 1.45, 2.9)]
        for s in (-1, 1): lathe(p, zinc, [(0, -.01), (.024, -.01), (.024, .01), (0, .01)], (d + s * (DW + .02), Y(y - .44), 7.76), 10, 'x'); pipe(p, zinc, [(d + s * (DW - .1), Y(y - .44), 7.76), (d + s * (DW + .02), Y(y - .44), 7.76)], .006, 5)
        if i == 0: box(p, black, (5.96, .03, .045), (d, Y(-.0), z)); box(p, steel, (.22, .035, .03), (d, Y(.35), z + .045)); [box(p, steel, (.03, .035, .045), (d + s * .1, Y(.35), z + .03)) for s in (-1, 1)]
# --- the man door: frame, leaf with a small pane and a lever, stoop; a lamp over it
n = 'walls__h_mandoor'
for x in MAN[:2]: box(n, trim, (.06, MAN[2], .15), (x, Y(MAN[2] / 2), D - .01))
box(n, trim, (1.06, .06, .15), (2.1, Y(MAN[2] + .0), D - .01)); box(n, zinc, (.94, .015, .15), (2.1, Y(.004), D - .01)); box(n, trim, (1.3, .03, .5), (2.1, Y(2.5), D + .26), (.12, 0, 0)); [beam(n, trim, (2.1 + s * .6, Y(2.2), D + .03), (2.1 + s * .6, Y(2.45), D + .42), .02, .02) for s in (-1, 1)]
box(n, trim, (.12, .2, .06), (2.95, Y(2.15), D + .055)); box(n, lens, (.09, .11, .05), (2.95, Y(2.09), D + .1)); box(n, white, (.28, .2, .012), (3.0, Y(1.55), D + .034))
p = 'door__man'
for a, b, y0, y1 in rects(1.635, 2.565, .012, 2.115, [(2.0, 2.4, 1.35, 1.85)]): box(p, white, (b - a, y1 - y0, .045), ((a + b) / 2, Y((y0 + y1) / 2), D - .03))
box(p, glass, (.4, .5, .008), (2.2, Y(1.6), D - .03)); [box(p, trim, (.44, .025, .055), (2.2, Y(v), D - .03)) for v in (1.35, 1.85)]; [box(p, trim, (.025, .5, .055), (v, Y(1.6), D - .03)) for v in (2.0, 2.4)]
for s in (-1, 1): lathe(p, zinc, [(0, 0), (.028, 0), (.028, .008), (0, .008)], (2.49, Y(1.02), D - .03 + s * .023 - (.008 if s < 0 else 0)), 12, 'z'); pipe(p, zinc, [(2.49, Y(1.02), D - .03 + s * .02), (2.49, Y(1.02), D - .03 + s * .065), (2.37, Y(1.02), D - .03 + s * .065)], .009, 8, .015)
box(p, zinc, (.8, .2, .003), (2.1, Y(.13), D - .006)); [box(p, zinc, (.02, .1, .02), (1.632, Y(v), D - .058)) for v in (.25, 1.05, 1.9)]
# --- the roof: ribbed steel on the purlins, the blanket under it, ridge cap, eave gutters and spouts
C, S_ = math.cos(math.atan(SL)), math.sin(math.atan(SL)); LEN = (D + .45) / C
for s in (-1, 1):
    r = 'roof__slope%d' % (s > 0); q = Matrix(((1, 0, 0), (0, C, s * S_), (0, -s * S_, C))); mid = lambda up, z=(D + .45) / 2: Vector((0, Y(RY - z * SL + up / C), s * z)); q = Matrix.Rotation(s * math.atan(SL), 3, 'X')
    keep = R.getstate(); box('fit__shade', M('own', 'shade', 0x000000), (30.3, .001, LEN - .02), mid(-.002), mtx=q); R.setstate(keep)
    box(r, roofm, (30.5, .012, LEN), mid(.008), mtx=q); box(r, liner, (29.96, .02, (D - .04) / C), mid(-.03, (D - .04) / 2), mtx=q)
    for i in range(102): box(r, roofm, (.045, .026, LEN), mid(.026) + Vector((-15.15 + i * .3, 0, 0)), mtx=q)
    box('roof__y_eave', trim, (30.5, .2, .02), (0, Y(H - .19), s * (D + .42))); g = 'roof__y_eave'; box(g, zinc, (30.4, .012, .12), (0, Y(H - .27), s * (D + .5))); box(g, zinc, (30.4, .11, .012), (0, Y(H - .22), s * (D + .56)))
    for x in (-14.7, 14.7): pipe(g, zinc, [(x, Y(H - .27), s * (D + .5)), (x, Y(H - .45), s * (D + .3)), (x, Y(H - .7), s * (D + .09)), (x, Y(.12), s * (D + .09)), (x, Y(.0), s * (D + .3))], .045, 8, .1); [box(g, zinc, (.13, .03, .07), (x, Y(v), s * (D + .06))) for v in (1.5, 3.6)]
    for x in (-15.25, 15.25): beam('roof__y_rake', trim, (x, Y(H - (.45) * SL - .05), s * (D + .45)), (x, Y(RY - .05), 0), .03, .2)
    beam('roof__z_ridge', roofm, (-15.27, Y(RY + .03), s * .15), (15.27, Y(RY + .03), s * .15), .36, .012, (0, C, s * S_))
for x in (-7.5, 0, 7.5):
    lathe('roof__z_vent', zinc, [(.17, -.05), (.17, .3), (.24, .36), (.3, .5), (.27, .62), (.12, .74), (0, .77)], (x, Y(RY + .02), 0), 14); [beam('roof__z_vent', trim, (x + math.cos(a) * .27, Y(RY + .4), math.sin(a) * .27), (x + math.cos(a + .3) * .27, Y(RY + .63), math.sin(a + .3) * .27), .012, .05) for a in [i / 12 * math.tau for i in range(12)]]
# --- the slab: sawn joints; the ramps before the doors; lines, wheel marks and oil as thin films on it
fl = M('stone', 'floor', 0xc3b7a2, 0, .85); saw = M('paint', 'saw', 0x77746d, 0, .95)
for i in range(6):
    for k in range(4): box('fit__floor', fl, (4.93, .08, 3.98), (-12.35 + i * 4.94, Y(-.04), -5.97 + k * 3.98))
for i in range(5): box('fit__floor', saw, (.008, .004, 15.9), (-9.88 + i * 4.94, Y(-.0012), 0))
for k in range(3): box('fit__floor', saw, (29.6, .004, .008), (0, Y(-.0012), -3.98 + k * 3.98))
for d, w in ((-7.5, 3.15), (7.5, 3.15), (2.1, .75)):
    A = [(d + sx * w, y, z) for sx in (-1, 1) for y, z in ((FY + .004, D - .12), (.004, D + 1.15), (-.35, D + 1.15), (-.35, D - .12))]; F = [[0, 1, 5, 4], [1, 2, 6, 5], [3, 2, 1, 0], [4, 5, 6, 7]]
    add('fit__ramp', conc, A, F, [[(A[i][0], A[i][2]) if k < 2 else (A[i][2], A[i][1]) for i in f] for k, f in enumerate(F)])
# --- its shadow (js/farminside.js farmInSplit): plain boxes within the sheets
keep_ = R.getstate(); q = 'fit__shade'; dark = M('own', 'shade', 0x000000)
for side in 'bewf':
    holes = hole(side) if side != 'f' else [(d - DW, d + DW, -.12, DH) for d in DOORS] + [(MAN[0], MAN[1], -.12, MAN[2])]
    for a, b, y0, y1 in rects(-W if side in 'bf' else -D, W if side in 'bf' else D, -.12, H, holes):
        m, y, l, h = (a + b) / 2, Y((y0 + y1) / 2), b - a, y1 - y0; box(q, dark, (l, h, .006) if side in 'bf' else (.006, h, l), {'b': (m, y, -D + .012), 'f': (m, y, D - .012), 'e': (W - .012, y, m), 'w': (-W + .012, y, m)}[side])
# (the gables, or the sun came in over the wall and lay across the workshop; the doors' own ones 35 cm wider, or it came in beside them)
for s in (-1, 1): q_ = [(s * (W - .012 - e), Y(yy), z) for e in (0, .006) for yy, z in ((H - .02, -D), (H - .02, D), (RY, 0))]; add(q, dark, q_, [f[::k] for f in ([0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]) for k in (1, -1)], [[(0, 0)] * len(f) for f in ([0, 1, 2], [5, 4, 3], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]) for k in (1, -1)])
for k, d in enumerate(DOORS): box('door__%s0' % 'we'[k], dark, (2 * DW + .7, .985, .006), (d, Y(.5), D - .2)); [box('door__%s%d' % ('we'[k], i), dark, (2 * DW + .7, 1.03, .006), (d, Y(i + .5), D - .2)) for i in range(1, 5)]
box(q, dark, (30.3, .006, .3), (0, Y(RY - .03), 0)); [box(q, dark, (30.0, .12, .006), (0, Y(H - .0), s * (D - .012))) for s in (-1, 1)]
# (the doors' own faces are its outside: of the paint only the frame's is not)
R.setstate(keep_); outside(rays=500, extra=12, never=('pine', 'paint.primer', 'paint.greysteel', 'paint.saw', 'stone.floor'))
# (the outer sheets' faces that nobody sees from outside lie behind the white lining, 3 cm: from across the hall they came through it as dark dashes)
for q_ in [k for k in _buf if k[1] in ('own.sheet~i', 'own.roof~i', 'own.glass~i') and k[0].startswith(('walls__', 'roof__', 'door__'))]: print('dropped', q_, len(_buf.pop(q_)['f']))
save('shed')
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shed_in.py')).read())
