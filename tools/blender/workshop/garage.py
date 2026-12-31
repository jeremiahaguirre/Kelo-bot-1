# Kelo-1 — tools/blender/workshop/garage.py
# The garage hall's machines at real size (CC0, own work), metres, x right, y up, z toward the operator. Moving parts
# are their own nodes (js/garage.js moves them); post_N are a lift's posts (walk circles), mark_stand where he stands.
#   blender -b -P tools/blender/workshop/garage.py -- [out_dir] [key ...]
# Sizes (W x D x H, m) from the makers' published figures, read in web-search extracts 2026-12-22 (the PDFs could not be
# opened from here); shapes and what is marked est. are ours:
#   lift2       BendPak XPR-10S: 3.683 wide setting, H 3.683, inside columns 3.010, rise 1.753, base plate 0.432 x 0.483
#   lift4       BendPak HDS-14: W 3.346, L 6.121, posts 2.338, runways 0.508 x 5.017, lowered 0.191, rise 1.778
#   tirechanger Coats RC-55A: 0.889 x 1.118 x 1.778, table 0.724 high
#   balancer    Coats 1600: 1.448 x 1.397 x 1.905 (shaft height 0.95 est.)
#   brakelathe  Ammco 4000 on its bench: 1.219 x 0.876, H 1.149, spindle 1.000
#   hoist       Pittsburgh 2 t (69514): L 1.575, W 1.041, H 1.499
#   press       Dake M-20: 0.864 x 0.660 x 1.905, opening 0.495, stroke 0.152
#   partswasher Ranger RS-500D spray cabinet: H 1.676, turntable 0.762 (1.118 x 0.914 taken as its body)
#   compressor  Ingersoll Rand 2475D5, 80 gal horizontal: 1.702 x 0.597 x 1.194
#   airtools    Shop Fox M1115 blast pot 0.381 x 0.699 x 0.902, GearWrench 3 t jack 0.739 x 0.343 (handle 1.092),
#               IR 2235TiMAX wrench 0.193 x 0.183, on a small shelf (est.)
#   bikestand   Park Tool PRS-3.3-2 class shop stand on its steel floor base: clamp 1.28 to 1.58 m up as published, its smaller sister's lower: set at
#               1.15 m here, to his shoulders (est.); jaws 0.070 wide for tubes 23 to 76 mm (published); base 68 lb published, taken as a 0.61 m
#               square plate of 10.6 mm steel (that weight); post and arm to the clamp est. Its clamp holds a bicycle by the seat post, 0.50 m off the post
#   hallmig     Lincoln Power MIG 260: 0.457 x 1.026 x 0.947; its gas bottle stands behind it on the cart (est.)
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def M(n):
    c = {'shop_blue': (.10,.25,.55), 'shop_red': (.70,.10,.08), 'shop_grey': (.45,.47,.50), 'shop_dark': (.10,.11,.12), 'steel': (.70,.72,.74),
         'chrome': (.85,.86,.88), 'cast_iron': (.25,.26,.27), 'rubber': (.05,.05,.05), 'shop_yellow': (.95,.70,.05), 'machined_iron': (.6,.62,.64),
         'black_plastic': (.05,.05,.06), 'screen': (.05,.25,.35), 'brass': (.75,.58,.25)}[n]
    metal = {'steel': .9, 'chrome': 1, 'cast_iron': .6, 'machined_iron': .85, 'brass': .95}.get(n, .1)
    return mat(n, c, metal, .35 if metal > .5 else .55)
_n = [0]
def nm(): _n[0] += 1; return 's%d' % _n[0]
def b(x0, x1, y0, y1, z0, z1, m, p=None, bev=0.004):
    return box(nm(), (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, M(m), p, min(bev, (x1-x0)/4, (y1-y0)/4, (z1-z0)/4))
def t(p0, p1, r, m, p=None, r1=None, seg=20): return tube(nm(), p0, p1, r, r1, M(m), p, seg)
def e(name, x, y, z, p=None): return empty(name, x, y, z, p)

def wheel(p, x, y, z, axis, r=0.34, w=0.225):
    """A 15-inch wheel with its tyre (0.68 x 0.225), its axle along axis, middle at x, y, z."""
    d = {'x': (1,0,0), 'y': (0,1,0), 'z': (0,0,1)}[axis]
    at = lambda k: (x+d[0]*k, y+d[1]*k, z+d[2]*k)
    t(at(-w/2+.02), at(w/2-.02), r, 'rubber', p, seg=36)
    for s in (-1, 1): t(at(s*(w/2-.02)), at(s*w/2), r, 'rubber', p, r1=r-.035, seg=36)
    t(at(-w/2-.002), at(w/2+.002), .19, 'machined_iron', p, seg=32)
    t(at(-w/2-.004), at(w/2+.004), .036, 'shop_dark', p)
    for k in range(5):
        a = 2*math.pi*k/5; u, v = .07*math.cos(a), .07*math.sin(a)
        o = {'x': (0,u,v), 'y': (u,0,v), 'z': (u,v,0)}[axis]
        q = lambda s: tuple(c+i for c, i in zip(at(s*(w/2+.008)), o))
        t(q(-1), q(1), .011, 'chrome', p, seg=8)

def lift2():
    H, IN, W = 3.683, 3.010, 3.683
    for i, s in enumerate((-1, 1)):
        p = e('post_%d' % i, s*(IN/2+.135), 0, 0)
        x0, x1 = sorted((s*IN/2, s*(IN/2+.27)))
        back = s*(IN/2+.27)
        b(min(back, back-s*.02), max(back, back-s*.02), .02, H-.12, -.17, .17, 'shop_blue', p)
        for z in (-1, 1): b(x0, x1, .02, H-.12, *sorted((z*.17, z*.15)), 'shop_blue', p)
        bx = sorted((s*(W/2), s*(W/2-.432)))
        b(bx[0], bx[1], 0, .02, -.2415, .2415, 'shop_blue', p)
        for z in (-.19, .19):
            for dx in (.05, .38): t((s*(W/2-dx), .02, z), (s*(W/2-dx), .05, z), .015, 'steel', p, seg=8)
        t((s*(IN/2+.12), .05, 0), (s*(IN/2+.12), 2.2, 0), .035, 'chrome', p)
        c = e('carriage_%d' % i, s*(IN/2+.1), .2, 0)
        b(*sorted((s*(IN/2-.03), s*(IN/2+.2))), .10, .75, -.145, .145, 'shop_dark', c)
        for z in (-1, 1): b(*sorted((s*(IN/2+.02), s*(IN/2+.16))), .14, .70, *sorted((z*.140, z*.152)), 'black_plastic', c)   # (its slides on the column)
        # (asymmetric, as the maker's: the posts by the front third of the car, so its doors open behind them, the pads under its frame's rails; short arms in front, long ones to the rear)
        for z, reach, along in ((-1, 1.036, -.05), (1, 1.036, 1.5)):
            root = (s*(IN/2-.05), .085, z*.11); tip = (s*(IN/2-reach), .085, along)
            t(root, tip, .045, 'shop_blue', c, seg=8)
            t((root[0], .04, root[2]), (root[0], .16, root[2]), .05, 'steel', c)
            t((tip[0], .06, tip[2]), (tip[0], .14, tip[2]), .035, 'steel', c); t((tip[0], .14, tip[2]), (tip[0], .16, tip[2]), .06, 'rubber', c)   # (screwed up over the arm)
    b(-W/2, W/2, H-.12, H, -.09, .09, 'shop_blue')
    b(W/2-.02-.27, W/2-.02, 1.25, 1.75, .17, .33, 'shop_grey')
    t((W/2-.16, 1.75, .25), (W/2-.16, 2.0, .25), .08, 'shop_dark')
    e('mark_stand', -1.55, 0, 1.0)

def lift4():
    W, L, H = 3.346, 6.121, 2.338
    zp = 5.017/2-.15
    for i, (sx, sz) in enumerate(((-1,-1),(1,-1),(-1,1),(1,1))):
        p = e('post_%d' % i, sx*(W/2-.1), 0, sz*zp)
        b(sx*(W/2-.1)-.075, sx*(W/2-.1)+.075, .012, H, sz*zp-.075, sz*zp+.075, 'shop_blue', p)
        b(sx*(W/2-.1)-.1, sx*(W/2-.1)+.1, 0, .012, sz*zp-.14, sz*zp+.14, 'shop_dark', p)
    # (runway_0 carries both runways and cross beams: they rise as one)
    r = e('runway_0', 0, .191, 0)
    for s in (-1, 1):
        xc = s*(.965/2+.254)
        b(xc-.254, xc+.254, .06, .191, -5.017/2, 5.017/2, 'shop_blue', r)
        for k in range(24): b(xc-.24, xc+.24, .191, .194, -2.4+k*.2, -2.38+k*.2, 'steel', r, 0)
        b(xc-.254, xc+.254, .191, .30, -5.017/2, -5.017/2+.03, 'shop_yellow', r)
        # the drive-on ramp, door side
        z0, z1 = 5.017/2, 5.017/2 + (L-5.017)
        n = 5
        for k in range(n):
            a0, a1 = z0+(z1-z0)*k/n, z0+(z1-z0)*(k+1)/n
            b(xc-.25, xc+.25, .012, .012+.165*(1-(k+.5)/n), a0, a1, 'steel', r, 0)
    for z in (-zp, zp): b(-W/2+.18, W/2-.18, .06, .16, z-.09, z+.09, 'shop_dark', r); [b(*sorted((s*(W/2-.21), s*(W/2-.174))), .05, .21, z-.10, z+.10, 'shop_dark', r) for s in (-1, 1)]   # (the shoes that ride on the posts)
    b(-W/2, -W/2+.03, 1.0, 1.4, zp-.2, zp+.1, 'shop_grey')
    e('mark_stand', -W/2-.42, 0, .4)

def tirechanger():
    W, D, H = .889, 1.118, 1.778
    b(-.3, .3, .0, .60, -.25, .40, 'shop_red', None, .02)
    b(-.42, .42, 0, .05, -D/2, .45, 'shop_dark')
    tt = e('turntable', 0, .66, .08)
    t((0,.60,.08), (0,.70,.08), .07, 'steel', tt)
    t((0,.70,.08), (0,.724,.08), .215, 'steel', tt, seg=36)
    for i in range(4):
        a = math.pi/4+i*math.pi/2; x, z = .235*math.cos(a), .08+.235*math.sin(a)
        j = e('jaw_%d' % i, .235*math.cos(a), .724, .235*math.sin(a)+.08, tt)
        b(x-.025, x+.025, .724, .765, z-.025, z+.025, 'cast_iron', j)
    w = e('wheel', 0, .765+.1125, .08, tt); wheel(w, 0, .765+.1125, .08, 'y')
    c = e('column', 0, .62, -.42)
    b(-.06, .06, .05, H, -.52, -.40, 'shop_grey', c)
    b(-.045, .045, 1.52, 1.61, -.42, .32, 'shop_grey', c)
    h = e('mountHead', .205, 1.12, .12, c)
    t((.205, 1.10, .12), (.205, 1.70, .12), .018, 'chrome', h)
    b(-.03, .23, 1.53, 1.60, .09, .15, 'shop_grey', c)
    b(.16, .25, 1.04, 1.10, .10, .17, 'chrome', h, .015)
    bk = e('breaker', .30, .33, .30)
    b(.30, .345, .30, .36, -.35, .32, 'shop_dark', bk); b(.345, .40, .20, .46, .26, .32, 'steel', bk)
    for y in (.18, .34, .50): b(.300, .315, y, y+.08, -.1, .2, 'rubber')
    sw = e('sideWheel', .315+.1125, .34, .02); wheel(sw, .315+.1125, .34, .02, 'x')
    for x in (-.2, -.07, .06): b(x, x+.09, .05, .08, .40, D/2, 'steel')
    b(-W/2, -.30, .55, .60, -.2, .3, 'shop_dark')
    t((-.2, 1.15, -.43), (-.2, 1.15, -.36), .06, 'shop_dark'); b(-.21, -.05, 1.13, 1.17, -.47, -.42, 'shop_grey')
    g = e('gauge', -.2, 1.15, -.355); b(-.203, -.197, 1.15, 1.195, -.362, -.353, 'shop_red', g, 0)
    e('mark_stand', 0, 0, .74)

def balancer():
    W, D, H = 1.448, 1.397, 1.905
    b(-.28, .34, 0, .82, -.45, .20, 'shop_grey', None, .03)
    b(-.30, .36, .82, .87, -.47, .24, 'shop_dark', None, .015)
    b(.0, .10, .87, 1.35, -.42, -.36, 'shop_grey'); b(-.20, .32, 1.35, H-.12, -.44, -.36, 'black_plastic'); b(-.17, .29, 1.38, H-.15, -.36, -.355, 'screen', None, 0)
    b(-.05, .15, H-.12, H, -.42, -.38, 'black_plastic')
    b(-.30, -.28, .80, 1.05, -.25, .15, 'shop_dark'); t((-.24,.95,-.05), (-.34,.95,-.05), .07, 'steel')
    sh = e('shaft', -.34, .95, -.05); t((-.34,.95,-.05), (-.66,.95,-.05), .02, 'chrome', sh); t((-.34,.95,-.05), (-.36,.95,-.05), .11, 'steel', sh)
    w = e('wheel', -.48, .95, -.05); wheel(w, -.48, .95, -.05, 'x')
    # the hood: a quarter guard over the wheel, hinged behind it
    hd = e('hood', -.48, 1.15, -.50)
    N = 7
    for k in range(N):
        a0, a1 = math.radians(20+k*20), math.radians(40+k*20)
        P = lambda a: (.95+.44*math.sin(a), -.05-.44*math.cos(a))
        y0, z0 = P(a0); y1, z1 = P(a1)
        m = box(nm(), 0, 0, 0, .40, .012, math.hypot(y1-y0, z1-z0)+.01, M('shop_blue'), None, .003)
        m.rotation_euler = (math.atan2(y1-y0, -(z1-z0)), 0, 0); m.location = B(-.48, (y0+y1)/2, (z0+z1)/2); set_parent(m, hd)
    b(-.50, -.46, 1.10, 1.18, -.56, -.46, 'steel', hd); b(-.50, -.28, .7, 1.15, -.53, -.47, 'shop_grey')
    for o in list(bpy.context.scene.objects):
        if o.parent is None: o.location.y -= .28   # (all but the base bars: the wheel in his reach, room behind for the open hood)
    b(-W/2, -W/2+.03, 0, .04, -D/2, .35, 'shop_dark'); b(-W/2, W/2, 0, .04, -D/2, -D/2+.05, 'shop_dark')
    b(W/2-.03, W/2, 0, .04, -D/2, .35, 'shop_dark'); b(-.05, .05, 0, .04, .2, D/2, 'shop_dark')
    e('mark_stand', -.48, 0, .88)

def brakelathe():
    W, D = 1.219, .876
    for x in (-1, 1):
        for z in (-1, 1): b(*sorted((x*(W/2), x*(W/2-.05))), 0, .66, *sorted((z*D/2, z*(D/2-.05))), 'shop_grey')
    b(-W/2, W/2, .66, .711, -D/2, D/2, 'shop_grey'); b(-W/2+.04, W/2-.04, .18, .20, -D/2+.04, D/2-.04, 'shop_grey')
    b(-.45, .05, .711, 1.10, -.28, .12, 'shop_red', None, .02); b(-.40, 0, 1.10, 1.149, -.2, .05, 'shop_dark', None, .01)
    a = e('arbor', .05, 1.0, -.05)
    t((.05,1.0,-.05), (.50,1.0,-.05), .0127, 'chrome', a); t((.12,1.0,-.05), (.17,1.0,-.05), .05, 'steel', a, r1=.03); t((.27,1.0,-.05), (.32,1.0,-.05), .03, 'steel', a, r1=.05)
    r = e('rotor', .22, 1.0, -.05, a)
    t((.21,1.0,-.05), (.235,1.0,-.05), .148, 'machined_iron', r, seg=36); t((.17,1.0,-.05), (.215,1.0,-.05), .08, 'cast_iron', r, seg=28)
    bt = e('bits', .22, 1.0, .10)
    b(.12, .33, .80, .84, .03, .22, 'cast_iron', bt)
    for s in (-1, 1): b(*sorted((.2225+s*.02, .2225+s*.045)), .84, 1.01, .09, .20, 'steel', bt); 
    b(.05, .42, .74, .80, .05, .2, 'cast_iron'); t((.35,.77,.2), (.35,.77,.30), .012, 'chrome'); t((.35,.77,.29), (.35,.77,.31), .06, 'shop_dark')
    e('mark_stand', .2, 0, D/2+.30)

def hoist():
    L, W, H = 1.575, 1.041, 1.499
    zb = -L/2
    b(-.30, .30, .10, .18, zb+.06, zb+.16, 'shop_red')
    for s in (-1, 1):
        t((s*.26, .13, zb+.14), (s*(W/2-.05), .13, L/2-.08), .035, 'shop_red', seg=8)
        for z, x in ((zb+.06, .30), (L/2-.06, W/2-.045)): t((s*x-.02, .05, z), (s*x+.02, .05, z), .05, 'cast_iron')
        t((s*.24, .16, zb+.12), (s*.04, 1.0, zb+.20), .016, 'shop_red', seg=8)
    b(-.04, .04, .14, 1.42, zb+.16, zb+.24, 'shop_red')
    bm = e('boom', 0, 1.44, zb+.2)
    b(-.04, .04, 1.40, 1.48, zb+.14, zb+.95, 'shop_red', bm); b(-.03, .03, 1.41, 1.47, zb+.95, zb+1.27, 'shop_dark', bm)
    b(-.05, .05, 1.36, H, zb+.15, zb+.25, 'shop_red')
    t((0, .55, zb+.27), (0, 1.38, zb+.62), .03, 'shop_dark', bm)
    b(-.03, .03, .50, .60, zb+.22, zb+.30, 'shop_red'); b(-.035, .035, 1.34, 1.42, zb+.585, zb+.655, 'shop_red', bm)   # (the ram's two ends)
    hk = e('hook', 0, 1.42, zb+1.24, bm)
    t((0,1.42,zb+1.24), (0,1.12,zb+1.24), .008, 'steel', hk, seg=8); t((0,1.12,zb+1.24), (0,1.05,zb+1.24), .022, 'cast_iron', hk)
    en = e('engine', 0, 1.0, zb+1.24, hk); z = zb+1.24
    b(-.20, .20, .52, .82, z-.27, z+.27, 'cast_iron', en, .02); b(-.13, .13, .40, .52, z-.25, z+.25, 'shop_dark', en, .02)
    for s in (-1, 1): b(*sorted((s*.08, s*.24)), .80, .92, z-.25, z+.25, 'cast_iron', en, .02); t((s*.12,.90,z), (0,1.06,z), .006, 'steel', en, seg=6)
    t((0,.56,z+.27), (0,.56,z+.32), .09, 'steel', en)
    e('mark_stand', 0, 0, zb-.35)

def press():
    W, D, H = .864, .660, 1.905
    for s in (-1, 1):
        x0, x1 = sorted((s*.2475, s*.3275))
        b(x0, x1, .05, H, -.05, .05, 'shop_yellow'); b(*sorted((s*(W/2), s*.22)), 0, .05, -.05, .05, 'shop_yellow'); b(x0, x1, 0, .06, -D/2, D/2, 'shop_yellow')
        for k in range(6): t((s*.2875, .45+k*.13, .05), (s*.2875, .45+k*.13, .052), .013, 'shop_dark', seg=10)
    for z in (-1, 1): b(-.33, .33, H-.13, H-.01, *sorted((z*.05, z*.07)), 'shop_yellow'); b(-.33, .33, .70, .82, *sorted((z*.05, z*.07)), 'shop_yellow')
    for s in (-1, 1): b(*sorted((s*.05, s*.17)), .82, .85, -.09, .09, 'steel')
    t((0,.85,0), (0,.95,0), .055, 'machined_iron')
    t((0,1.42,0), (0,H-.06,0), .06, 'shop_dark')
    r = e('ram', 0, 1.42, 0); t((0,1.10,0), (0,1.60,0), .03, 'chrome', r)
    # the hand pump on its column at a hand's height (its grip 1.12 m up: at 1.46 it was out of his reach), its hose up to the cylinder; the lever turns on its pin (js/garage.js garagePressWork)
    b(.32, .42, .76, .96, -.06, .06, 'shop_dark'); t((.38,.96,-.03), (.38,1.76,-.03), .009, 'shop_dark', seg=8); t((.38,1.76,-.03), (.05,1.76,-.02), .009, 'shop_dark', seg=8)
    v = e('lever', .38, .93, .05); t((.355,.93,.05), (.405,.93,.05), .016, 'steel', v, seg=12); t((.38,.93,.05), (.38,1.075,.263), .011, 'steel', v, seg=12); t((.38,1.045,.219), (.38,1.12,.325), .016, 'black_plastic', v, seg=14)
    t((.12,1.62,.075), (.12,1.62,.10), .05, 'shop_dark'); t((.03,1.62,0), (.12,1.62,.08), .012, 'brass', seg=8)
    e('mark_stand', 0, 0, D/2+.28)

def partswasher():
    W, D, H = 1.118, .914, 1.676
    F = D/2-.06
    b(-W/2, W/2, .12, .55, -D/2, F, 'shop_grey', None, .01)
    b(-W/2, W/2, H-.05, H, -D/2, F, 'shop_grey'); b(-W/2, W/2, .55, H-.05, -D/2, -D/2+.03, 'shop_grey')
    for s in (-1, 1):
        b(*sorted((s*W/2, s*(W/2-.05))), .55, H-.05, -D/2, F, 'shop_grey')
        for z in (-1, 1): b(*sorted((s*W/2, s*(W/2-.08))), 0, .12, *sorted((z*.40, z*.32)), 'shop_dark')
    k = e('basket', 0, .62, -.03); t((0,.54,-.03), (0,.61,-.03), .05, 'steel', k); t((0,.60,-.03), (0,.62,-.03), .381, 'steel', k, seg=36)
    for i in range(16):
        a = 2*math.pi*i/16; t((.375*math.cos(a), .62, -.03+.375*math.sin(a)), (.375*math.cos(a), .74, -.03+.375*math.sin(a)), .005, 'steel', k, seg=6)
    b(-.15, .02, .62, .78, -.15, .08, 'cast_iron', k); t((.15,.62,.05), (.15,.75,.05), .07, 'machined_iron', k)
    t((-.47,.54,-.03), (-.47,1.55,-.03), .015, 'steel')
    d = e('door', -W/2+.02, 1.1, F+.02)
    b(-W/2, W/2, .56, H-.05, F, F+.045, 'shop_blue', d, .01); b(W/2-.12, W/2-.09, 1.0, 1.25, F+.045, D/2, 'chrome', d)
    b(.1, .45, .25, .48, F, F+.03, 'black_plastic'); t((.2,.37,F+.03), (.2,.37,F+.05), .03, 'shop_red')
    e('mark_stand', .15, 0, D/2+.42)

def compressor():
    L, W, H = 1.702, .597, 1.194
    r = .255; yc = .10+r
    t((-L/2+.10,yc,0), (L/2-.10,yc,0), r, 'shop_grey', seg=36)
    for s in (-1, 1): t((s*(L/2-.10),yc,0), (s*L/2,yc,0), r, 'shop_grey', None, r1=.12, seg=36); [b(*sorted((s*.45, s*.55)), 0, .16, *sorted((z*W/2, z*(W/2-.06))), 'shop_grey') for z in (-1, 1)]; b(*sorted((s*.45, s*.55)), .10, .16, -W/2, W/2, 'shop_grey')
    top = yc+r
    b(-.55, .55, top-.02, top+.03, -.20, .20, 'shop_grey')
    t((-.42,top+.17,0), (.0,top+.17,0), .13, 'shop_dark'); b(-.34, -.08, top+.02, top+.07, -.10, .10, 'shop_dark')          # the motor
    b(.18, .48, top+.03, top+.28, -.12, .12, 'cast_iron')           # the pump
    for s in (-1, 1): t((.33, top+.24, s*.03), (.33, H-.02, s*.15), .065, 'cast_iron', seg=16)
    t((.33,H-.02,-.15), (.33,H,-.15), .07, 'steel'); t((.33,H-.02,.15), (.33,H,.15), .07, 'steel')
    f = e('fan', .10, top+.2, 0)
    for k in range(3): b(.09, .11, top+.2-.02, top+.2+.02, -.19, .19, 'steel', f) if k == 0 else b(.09, .11, top+.2-.19, top+.2+.19, -.02, .02, 'steel', f) if k == 1 else t((.095,top+.2,0), (.115,top+.2,0), .05, 'steel', f)
    b(.06, .14, top-.01, top+.38, .195, .205, 'shop_yellow'); b(.06, .14, top-.01, top+.38, -.205, -.195, 'shop_yellow')
    t((-.7,top-.02,.05), (-.7,top+.12,.05), .012, 'brass'); t((-.7,top+.15,.04), (-.7,top+.15,.07), .035, 'shop_dark')
    g = e('gauge', -.7, top+.15, .074); b(-.702, -.698, top+.15, top+.178, .072, .076, 'shop_red', g, 0)
    e('mark_stand', -.45, 0, W/2+.35)

def airtools():
    # the blast pot, the jack beside it, the wrench on a shelf post between them
    x = -.30
    p = e('pot', x, 0, 0)
    t((x,.20,0), (x,.68,0), .15, 'shop_red', p, seg=28); t((x,.68,0), (x,.76,0), .15, 'shop_red', p, r1=.05); t((x,.08,0), (x,.20,0), .03, 'shop_red', p, r1=.15)
    t((x,.76,0), (x,.80,0), .05, 'brass', p)
    for s in (-1, 1): t((x+s*.17,.1,-.10), (x+s*.19,.1,-.10), .10, 'rubber', p); t((x+s*.10,.3,-.10), (x+s*.13,.90,-.30), .012, 'steel', p, seg=8)
    t((x-.13,.89,-.30), (x+.13,.89,-.30), .013, 'steel', p, seg=8); t((x,.0,.13), (x,.25,.13), .012, 'steel', p, seg=8)
    t((x,.1,0), (x,.1,.349), .014, 'rubber', p, seg=8)
    j = e('jack', .28, 0, 0)
    for s in (-1, 1): b(*sorted((.28+s*.10, .28+s*.13)), .05, .14, -.35, .36, 'shop_blue', j); [t((.28+s*.1315,.04,z), (.28+s*.1715,.04,z), .04, 'cast_iron', j) for z in (-.30, .32)]
    b(.17, .39, .07, .12, -.35, -.10, 'shop_blue', j); t((.28,.10,.28), (.28,.133,.28), .05, 'steel', j); b(.17, .39, .085, .11, .25, .31, 'shop_blue', j)
    t((.28,.12,-.30), (.28,1.19,-.36), .016, 'steel', j, seg=10)
    b(-.06, .06, 0, .03, -.34, -.14, 'shop_dark'); b(-.03, .03, .03, .95, -.27, -.21, 'shop_dark'); b(-.10, .12, .95, .97, -.32, -.10, 'shop_grey')
    i = e('impact', .01, 1.06, -.2)
    t((.01,1.10,-.28), (.01,1.10,-.13), .036, 'shop_grey', i); t((.01,1.10,-.13), (.01,1.10,-.087), .014, 'chrome', i); t((.01,1.09,-.24), (.01,.97,-.25), .018, 'rubber', i)
    e('mark_stand', 0, 0, .75)

def hallmig():
    W, D, H = .457, 1.026, .947
    b(-W/2+.05, W/2-.05, .16, .80, -.12, D/2, 'shop_red', None, .02); b(-W/2+.07, W/2-.07, .19, .74, D/2, D/2+.0, 'black_plastic') if False else None
    b(-W/2+.08, W/2-.08, .55, .76, D/2-.004, D/2, 'black_plastic', None, 0)
    b(-W/2+.03, W/2-.03, .12, .16, -D/2, D/2, 'shop_dark')
    for s in (-1, 1):
        t((s*(W/2-.04),.127,-.30), (s*W/2,.127,-.30), .127, 'rubber'); t((s*.15,.05,.42), (s*.19,.05,.42), .05, 'rubber'); t((s*.15,.05,.42), (s*.15,.13,.42), .012, 'steel', seg=8)
        t((s*.14,.80,.30), (s*.14,H-.012,.40), .012, 'steel', seg=8)
    t((-.14,H-.012,.40), (.14,H-.012,.40), .012, 'steel', seg=8)
    t((0,.16,-.32), (0,.80,-.32), .09, 'shop_dark', seg=28); t((0,.80,-.32), (0,.86,-.32), .09, 'shop_dark', r1=.03); t((0,.86,-.32), (0,.92,-.32), .018, 'brass')
    b(.17, .21, .60, .72, .32, .36, 'black_plastic'); t((.20,.70,.35), (.215,.35,.30), .014, 'rubber', seg=8); t((.215,.35,.30), (.20,.62,.10), .014, 'rubber', seg=8)
    g = e('tip', .20, .66, .08); t((.20,.62,.10), (.20,.70,.04), .012, 'brass', g, seg=10)
    e('mark_stand', 0, 0, D/2+.42)

BIKE_CLAMP = (.50, 1.15)   # its middle: out from the post, up
def bikestand():
    X, Y = BIKE_CLAMP
    b(-.16, .45, .002, .0126, -.305, .305, 'shop_dark', None, .004)
    for x in (-.12, .41):
        for z in (-.265, .265): t((x, .0, z), (x, .003, z), .018, 'rubber', seg=12)
    t((0, .0126, 0), (0, .026, 0), .075, 'steel', seg=28)
    for a in range(4): u, v = .055*math.cos(math.pi*(a/2+.25)), .055*math.sin(math.pi*(a/2+.25)); t((u, .024, v), (u, .034, v), .0095, 'chrome', seg=6)
    t((0, .02, 0), (0, .78, 0), .0318, 'shop_blue', seg=28); t((0, .76, 0), (0, Y+.06, 0), .0254, 'chrome', seg=28); t((0, .75, 0), (0, .80, 0), .038, 'shop_dark', seg=28)
    t((0, .775, 0), (0, .775, .075), .007, 'steel', seg=10); t((0, .775, .070), (0, .775, .085), .022, 'black_plastic', seg=16)      # (the height's knob)
    t((0, Y-.045, 0), (0, Y+.045, 0), .036, 'shop_dark', seg=28); t((0, Y+.045, 0), (0, Y+.062, 0), .030, 'black_plastic', seg=24)
    t((0, Y, 0), (X-.115, Y, 0), .0222, 'chrome', seg=24)
    # the tray for the small parts, on the post's far side
    t((0, .955, 0), (0, .985, 0), .038, 'shop_dark', seg=24); b(-.07, -.03, .962, .978, -.012, .012, 'steel')
    b(-.33, -.06, .960, .964, -.13, .13, 'shop_grey')
    for z in (-.13, .13): b(-.33, -.06, .960, .985, *sorted((z, z*.97)), 'shop_grey')
    for x in (-.33, -.064): b(x, x+.004, .960, .985, -.13, .13, 'shop_grey')
    # the clamp's head turns on the arm to the seat post's own slope; one jaw fixed, the other on its screw, closed by the crank
    h = e('head', X, Y, 0)
    t((X-.125, Y, 0), (X-.085, Y, 0), .034, 'shop_dark', h, seg=24); b(X-.090, X-.045, Y-.032, Y+.032, -.052, .033, 'shop_blue', h, .006)
    b(X-.050, X+.028, Y-.030, Y+.030, -.052, -.034, 'shop_blue', h, .005); b(X-.028, X+.028, Y-.035, Y+.035, -.036, -.0137, 'rubber', h, .004)
    O = .045   # (the jaw stands open; js/bikestand.js closes it)
    j = e('jaw', X, Y, O, h)
    b(X-.084, X+.028, Y-.030, Y+.030, O+.034, O+.050, 'shop_blue', j, .005); b(X-.028, X+.028, Y-.035, Y+.035, O+.0137, O+.036, 'rubber', j, .004)
    t((X, Y, O+.048), (X, Y, O+.132), .0085, 'steel', j, seg=12)
    for y in (-.018, .018): t((X-.066, Y+y, .002), (X-.066, Y+y, O+.052), .006, 'chrome', j, seg=12)   # (its two guides, in the head's block)
    c = e('crank', X, Y, O+.115, j)
    t((X, Y, O+.100), (X, Y, O+.128), .016, 'shop_dark', c, seg=16); t((X, Y, O+.118), (X+.085, Y, O+.118), .0085, 'steel', c, seg=10); t((X+.080, Y, O+.112), (X+.080, Y, O+.175), .0135, 'black_plastic', c, seg=14)
    bpy.context.view_layer.update(); h.rotation_euler = (math.atan2(.1948, .9809), 0, 0)   # (the slope of the bicycle's seat post, its rear toward +z)
    e('mark_stand', X+1.10, 0, 0)

ALL = dict(bikestand=bikestand, lift2=lift2, lift4=lift4, tirechanger=tirechanger, balancer=balancer, brakelathe=brakelathe, hoist=hoist, press=press, partswasher=partswasher,
           compressor=compressor, airtools=airtools, hallmig=hallmig)

def join_static():
    """One mesh per parent and material: few draws."""
    groups = {}
    for o in bpy.context.scene.objects:
        if o.type == 'MESH': groups.setdefault((o.parent.name if o.parent else '', o.data.materials[0].name), []).append(o)
    for objs in groups.values():
        if len(objs) < 2: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()

want = [a for a in (sys.argv[sys.argv.index('--')+2:] if '--' in sys.argv else []) if a in ALL] or list(ALL)
for key in want:
    reset(); _n[0] = 0
    ALL[key]()
    bpy.context.view_layer.update()
    join_static()
    export('garage-' + key)
