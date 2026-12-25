# What the road trucks share (CC0, own work), on look.py: truck wheels (steer, drive and the inner one of a pair), a day cab with its doors, glass and
# roof, and the driver's place inside with the controls and marks js/kelo-cab.js reads. Every truck has its own hood, chassis, cab shape and dress.
# K: a truck's own sizes in metres: X0, X1 back of the cab and firewall, ZW half width, FL floor, BELT the bottom of the windows, ROOF the roof's
# underside, S how far the windscreen leans back, HX, HY, HZ the H-point, paint.
from types import SimpleNamespace
from look import *

def tyre_ring(r, w, rr, seg, groove=False, bars=0, z=0, plain=False):
    """One tyre: sidewalls, shoulders, its tread cut by a groove or by bars; closed inside, where the rim covers it."""
    k, h = r - rr, w/2; R = r - (.014 if bars else 0)
    lathe([(rr, -h*.86), (r-k*.45, -h), (R, -h*.80), (R, h*.80), (r-k*.45, h), (rr, h*.86)] if plain is True else [(rr, -h*.95), (R, -h*.84), (R, h*.84), (rr, h*.95)] if plain else [(rr, -h*.86), (r-k*.45, -h), (R, -h*.78)] + ([(R, -.10*h), (R-.015, -.05*h), (R-.015, .05*h), (R, .10*h)] if groove else []) + [(R, h*.78), (r-k*.45, h), (rr, h*.86)], 'tyre', z=z, seg=seg, ring=True)
    for i in range(bars):
        a = 2*math.pi*i/bars; d = math.pi/bars*.60; f = lambda q, t, u: (q*math.cos(a+t), q*math.sin(a+t), z + u*h); A = [f(r-.018, -d, -.82), f(r, -d*.85, -.76), f(r, d*.85, -.76), f(r-.018, d, -.82)]; B = [f(r-.018, d*.6, .82), f(r, d*.75, .76), f(r, d*2.45, .76), f(r-.018, d*2.6, .82)]
        for u in range(3): flat([A[u], A[u+1], B[u+1], B[u]], 'tyre')
def rim_face(r, w, z=0, drive=False, seg=20, nuts=8, m='alu', holes=8):
    """The outside of a disc wheel: a steer wheel's middle stands out, a drive wheel's lies deep in the rim and its hub comes out of it. Closed at the back."""
    h = w/2; f = h*(-.15 if drive else .45); hub = h*.95 if drive else f + .075
    lathe([(0, -h*.6), (r*.95, -h*.6), (r*1.03, h*.80), (r*.97, h*.88), (r*.90, h*.5), (r*.86, f), (r*.36, f + (.0 if drive else .035))] + ([(r*.28, f+.01), (r*.24, hub), (0, hub)] if drive else [(r*.26, hub), (0, hub+.012)]), m, z=z, seg=seg, cap=False)
    slope = 0 if drive else .035/(r*.5)
    for i in range(holes): a = 2*math.pi*(i+.5)/holes; c, s = math.cos(a), math.sin(a); R = r*.725; q = r*.075; e = f + slope*(r*.86-R+q) + .003; flat([(R*c + q*math.cos(b), R*s + q*math.sin(b), z + e) for b in (2*math.pi*k/6 for k in range(6))], 'bit_black')
    ring(r*.46, nuts, .017, 'bit_steel', z + f + slope*r*.40, .028)
def steer_wheel(r=.52, w=.30, rr=None, m='alu', side=1, seg=22):
    with at(mirror=side < 0): rr = rr or r*.57; tyre_ring(r, w, rr, 20, groove=True); rim_face(rr, w, seg=15, m=m)
def dual(r=.52, w=.27, gap=.32, rr=None, m='alu', side=1, seg=16, bars=16, nuts=6, holes=8, plain=True, inner=None):
    """Two tyres side by side about the part's middle; its face to `side`."""
    with at(mirror=side < 0):
        rr = rr or r*.57; tyre_ring(r, w, rr, seg, bars=bars, z=gap/2, plain=plain); rim_face(rr, w, gap/2, True, min(seg, 14) if nuts else 10, nuts, m, holes); tyre_ring(r - .006, w, rr, inner or max(10, seg-5), z=-gap/2, plain='inner'); flat([(rr*1.01*math.cos(-math.pi/5*i), rr*1.01*math.sin(-math.pi/5*i), -gap/2-w*.40) for i in range(10)], 'frame_dark')

def door_side(K, handle='chrome'):
    """One door, its outside to +z at K.ZW, in the cab's own x and y: panel, window frame with its glass, mirror-black seal, handle low on it
    (worked from the ground, as on a real high cab), inside trim, a pull at the sill .77 m from the hinge (js/cabdoors.js has both marks; HANDLE, PULL: a truck's own x for them)."""
    xa, xb, z, t, top = K.X0 + .11, K.X1 - .035, K.ZW, .05, K.ROOF - .02; q = lambda y: xb - K.S*(y - K.BELT)/(K.ROOF - K.BELT)
    prism([(xa, K.FL-.07), (xb-.03, K.FL-.07), (xb, K.FL+.02), (xb, K.BELT), (xa, K.BELT)], z-t, z, K.paint, b=.012)
    prism([(xa+.05, K.BELT-.20), (xb-.05, K.BELT-.20), (xb-.05, K.BELT-.155), (xa+.05, K.BELT-.155)], z-.003, z+.007, K.paint, b=0)      # the pressed line
    box(xa, xa+.055, K.BELT-.01, top, z-t, z-.004, K.paint, 0); prism([(xa, top-.055), (q(top-.055), top-.055), (q(top), top), (xa, top)], z-t, z-.004, K.paint, b=0)
    prism([(xb-.055, K.BELT-.01), (xb, K.BELT-.01), (q(top), top), (q(top)-.055, top)], z-t, z-.004, K.paint, b=0)
    G = [(xa+.04, K.BELT-.01), (xb-.04, K.BELT-.01), (q(top)-.04, top-.04), (xa+.04, top-.04)]; prism(G, z-.030, z-.024, 'glass', b=0)
    box(xa+.05, xb-.05, K.BELT-.004, K.BELT+.012, z-.034, z-.002, 'black', 0)
    low = getattr(K, 'SKIRT', 0)      # (a high cab's door comes down over the top step, its handle on that part)
    if low: box(xa, xb-.03, K.FL-low, K.FL-.05, z-.002, z+.018, K.paint, .006); box(xa+.03, xb-.06, K.FL-low-.012, K.FL-low+.006, z, z+.016, 'black', 0); z += .018
    with wall(getattr(K, 'HANDLE', xa+.14), K.FL-(low-.06 if low else .02), z): box(-.07, .07, -.028, .028, -.002, .006, 'black', 0); box(-.06, .055, -.004, .018, .004, .026, handle, .006)
    z = K.ZW
    box(xa+.02, xb-.03, K.FL+.02, K.BELT-.03, z-t-.012, z-t+.004, 'console_grey', .006); box(xa+.12, xb-.35, K.BELT-.30, K.BELT-.25, z-t-.06, z-t, 'black', .012)
    r = getattr(K, 'PULL', K.DX - .77); y = K.BELT + .10; w = z-t-.10; cyl((r-.24, y, w), (r+.24, y, w), .013, 'black', seg=6); [rail([(x, K.BELT-.05, z-t-.004), (x, K.BELT-.05, w), (x, y, w)], .011, 'black', .03, 5) for x in (r-.23, r+.23)]      # the pull along the sill, his hand slides along it from the step to the seat
    for y in (K.FL+.10, K.BELT-.12): cyl((xb+.012, y-.045, z-.012), (xb+.012, y+.045, z-.012), .012, 'steel', seg=6); box(xb-.02, xb+.035, y-.02, y+.02, z-.030, z-.012, 'steel', 0)
def cab(K, split=False, visor=None, lamps=True, back=(.42, .55)):
    """Floor, walls, right door, pillars, windscreen, roof. The left door is a part of its own: door_node()."""
    X0, X1, ZW, FL, BELT, ROOF, S, P = K.X0, K.X1, K.ZW, K.FL, K.BELT, K.ROOF, K.S, K.paint
    box(X0, X1+.02, FL-.09, FL-.012, -ZW+.06, ZW-.06, 'frame_dark', 0); box(X0+.03, X1-.03, FL-.013, FL, -ZW+.055, ZW-.055, 'rubber', 0)
    wb, wt = ROOF - .16 - back[0], ROOF - .16; wz = back[1]
    box(X0-.03, X0+.035, FL-.09, wb, -ZW+.012, ZW-.012, P, .012); box(X0-.03, X0+.035, wt, ROOF+.02, -ZW+.012, ZW-.012, P, 0)
    for s in both(): box(X0-.03, X0+.035, wb-.01, wt+.01, wz, ZW-.012, P, 0)
    box(X0-.004, X0+.004, wb-.01, wt+.01, -wz-.01, wz+.01, 'glass', 0)
    for y0, y1, z0, z1 in ((wb-.012, wb+.016, -wz, wz), (wt-.016, wt+.012, -wz, wz), (wb, wt, -wz-.012, -wz+.016), (wb, wt, wz-.016, wz+.012)): box(X0-.038, X0-.028, y0, y1, z0, z1, 'black', 0)
    for s in both():
        box(X0-.01, X0+.102, FL-.09, ROOF+.01, ZW-.065, ZW-.001, P, 0); box(X0+.09, X1+.0, FL-.115, FL-.078, ZW-.10, ZW-.004, P, 0)      # corner post, sill
        prism([(X1-.028, BELT-.02), (X1+.045, BELT-.02), (X1-S+.045, ROOF+.01), (X1-S-.028, ROOF+.01)], ZW-.075, ZW-.004, P, b=.008)
        box(X1-.028, X1+.04, FL-.10, BELT, ZW-.09, ZW-.004, P, 0)
        prism([(X0+.10, ROOF-.012), (X1-S, ROOF-.012), (X1-S, ROOF+.02), (X0+.10, ROOF+.02)], ZW-.075, ZW-.004, P, b=0)
    box(X1-.02, X1+.035, FL-.09, BELT+.02, -ZW+.08, ZW-.08, P, 0); prism([(X1-.03, BELT-.01), (X1+.16, BELT-.05), (X1+.15, BELT-.09), (X1-.03, BELT-.09)], -ZW+.10, ZW-.10, 'black', b=0)      # firewall, cowl grille
    a = math.atan2(S, ROOF - BELT); H = math.hypot(S, ROOF - BELT)
    with at(X1+.022, BELT, 0, rz=math.degrees(a)):
        box(-.004, .004, -.005, H, -ZW+.06, ZW-.06, 'glass', 0)
        for y0, y1, z0, z1 in ((-.01, .022, -ZW+.07, ZW-.07), (H-.03, H+.01, -ZW+.07, ZW-.07), (0, H, -ZW+.07, -ZW+.095), (0, H, ZW-.095, ZW-.07)): box(.002, .010, y0, y1, z0, z1, 'black', 0)
        if split: box(-.012, .012, 0, H, -.018, .018, 'black', 0)
        for z in (-.55, .28): cyl((.012, .0, z), (.016, .42, z+.32), .007, 'black', seg=4); plate([(.014, .24, z+.18), (.014, .25, z+.165), (.014, .59, z+.465), (.014, .58, z+.48)], .008, 'black')
    r0, r1 = X0 - .05, X1 - S + .07; P = getattr(K, 'cap', P)
    loft([[(r0+i, ROOF+h, -ZW-.004+i*.7), (r1-i, ROOF+h, -ZW-.004+i*.7), (r1-i, ROOF+h, ZW+.004-i*.7), (r0+i, ROOF+h, ZW+.004-i*.7)] for i, h in ((.02, .0), (.0, .015), (.0, .06), (.035, .10), (.22, .135))], P)
    box(X0+.03, X1-S-.02, ROOF-.022, ROOF+.004, -ZW+.07, ZW-.07, 'console_grey', 0)
    if visor:
        prism([(X1-S+.03, ROOF+.05), (X1-S+.06, ROOF+.07), (X1-S+.27, ROOF-.08), (X1-S+.25, ROOF-.095)], -ZW+.02, ZW-.02, visor, b=0)
        for z in (-.9, 0, .9): box(X1-S+.02, X1-S+.09, ROOF+.03, ROOF+.06, z-.02, z+.02, 'black', 0)
    if lamps:
        for i in (-2, -1, 0, 1, 2): lathe([(.0, .06), (.028, .04), (.036, -.02)], 'lamp_amber', 'x', r1-.075, ROOF+.105, i*.24 if abs(i) < 2 else i*.44, 6, cap=False)
def door_node(K):
    e = empty('door', (K.DX, 0, -K.ZW))
    with on(e):
        with at(-K.DX, 0, K.ZW, mirror=True): door_side(K)
    return e
def flat_disc(y, z, r, m, x=0, n=12): flat([(x, y + r*math.sin(2*math.pi*k/n), z + r*math.cos(2*math.pi*k/n)) for k in range(n)], m)

def inside(K, R=.255, shift='pad', hoist=None, header=True):
    """The driver's place: two seats, dash, gauges, column, pedals and the marks for his hands and feet, about the H-point (SAE J1100 style, est.)."""
    X1, FL, BELT, HX, HY, HZ, ZW = K.X1, K.FL, K.BELT, K.HX, K.HY, K.HZ, K.ZW; cush = HY - .1; sx = getattr(K, 'SX', HX + .07); pad = getattr(K, 'pad', .08)
    seat(sx, cush, HZ, 'seat', base=FL - cush); seat(sx, cush, -HZ, 'seat_passenger', belt=False); box(sx-.2, sx+.2, FL-.005, cush-.10, -HZ-.18, -HZ+.18, 'black', 0)
    box(sx-.35, sx-.25, cush+.48, cush+.74, HZ-.14, HZ+.14, 'seat', .03); box(sx-.35, sx-.25, cush+.48, cush+.74, -HZ-.14, -HZ+.14, 'seat_passenger', .03)
    D = [(X1-.01, BELT+.02), (X1-.24, BELT+.075), (X1-.33, BELT+.05), (X1-.35, BELT-.02), (X1-.28, BELT-.20), (X1-.01, BELT-.24)]
    with tag('dash'): prism(D, -ZW+.085, ZW-.085, 'console_grey', b=.010)
    with at(X1-.30, BELT+.115, HZ, rz=-20):      # the gauges under their hood, looking at him
        with tag('dash'): prism([(-.015, -.13), (-.015, .12), (-.05, .145), (.03, .15), (.13, .08), (.13, -.13)], -.33, .33, 'black', b=.008)
        with wall(-.016, 0, 0, '-x'):
            for u, v, r in ((-.17, .01, .085), (.17, .01, .085), (0, .035, .055)):
                P = lambda q, n=10: [(u + q*math.cos(2*math.pi*k/n), v + q*math.sin(2*math.pi*k/n), .003) for k in range(n)]
                flat(P(r), 'bit_steel'); flat([(x, y, .0045) for x, y, _ in P(r*.90)], 'decal_black'); quad(u-r*.6, u+r*.1, v-.003, v+.003, .006, 'decal_red')
                for k in range(5): a = math.radians(-30 + 60*k); flat([(u+r*.8*math.cos(a)-.003, v+r*.8*math.sin(a)-.003, .006), (u+r*.8*math.cos(a)+.003, v+r*.8*math.sin(a)-.003, .006), (u+r*.8*math.cos(a)+.003, v+r*.8*math.sin(a)+.003, .006), (u+r*.8*math.cos(a)-.003, v+r*.8*math.sin(a)+.003, .006)], 'decal_white')
    n = math.degrees(math.atan2(.18, .07))
    with at(X1-.315, BELT-.11, 0, rz=21):       # the sloped face right of the wheel: switches, radio, vents
        with wall(0, 0, 0, '-x'):
            for i in range(8): box(-.02+i*.036, .006+i*.036, .02, .062, -.002, .010, 'bit_black' if i not in (2, 6) else 'knob_red', 0)
            box(-.02, .16, -.065, -.005, -.002, .010, 'bit_black', 0); quad(-.0, .11, -.05, -.02, .011, 'screen')
            for u in (-.42-.15, .42+.15+.1): louvre(.20, .08, 3, 'black')if u == 0 else None
    for z in (.42, .86):
        with at(X1-.341, BELT+.012, z, rz=5):
            with wall(0, 0, 0, '-x'): quad(-.09, .09, -.028, .028, .002, 'decal_black'); [quad(-.09, .09, v-.004, v+.004, .006, 'bit_steel') for v in (-.014, .0, .014)]
    A = math.radians(50); WX, WY = HX + .515, HY + .40
    sw = empty('ctl_steering', (WX, WY, HZ), rz=-A)
    with on(sw): steering(R, .017, column=.10, seg=17); cyl((.09, 0, 0), (.36 if X1 - HX < 1.1 else (X1-.28-WX)/math.cos(A), 0, 0), .034, "black", seg=10)
    for nm, a in (('grip_L', 150), ('grip_R', 30)): empty('mark_' + nm, (0, R*math.sin(math.radians(a)), R*math.cos(math.radians(a))), parent=sw)
    br = empty('ctl_brake', (getattr(K, 'BRX', min(HX+.95, X1-.09)), HY-.07, HZ-.05))
    with on(br): cyl((0, .10, 0), (-pad, -.34, 0), .013, 'steel'); box(-pad-.025, -pad-.005, -.42, -.31, -.06, .06, 'rubber', .006)
    empty('mark_pedal_brake', (-pad-.03, -.36, 0), parent=br)
    th = empty('ctl_throttle', (getattr(K, 'TX', HX+.79), FL+.02, HZ+.17), rz=.6)
    with on(th): box(-.02, .25, .005, .028, -.045, .045, 'rubber', .006); box(-.03, .03, -.022, .01, -.035, .035, 'steel', 0)
    empty('mark_pedal_throttle', (.15, .05, 0), parent=th)
    pb = empty('ctl_parkbrake', (X1-.33, BELT-.005, HZ+.36))
    with on(pb): cyl((.03, 0, 0), (-.03, 0, 0), .008, 'bit_steel'); box(-.052, -.026, -.024, .024, -.024, .024, 'lever_yellow', .006)
    if shift == 'pad':
        box(X1-.36, X1-.31, BELT+.05, BELT+.16, HZ+.40, HZ+.52, 'black', .008); 
        with wall(X1-.36, BELT+.105, HZ+.46, '-x'): [quad(-.042, .042, -.040+i*.028, -.018+i*.028, .003, 'bit_steel') for i in range(3)]
    else:       # a long gear lever out of its boot
        lathe([(.075, 0), (.06, .03), (.035, .10), (.015, .16)], 'rubber', 'y', sx+.30, FL, -.05, 10, cap=False); rail([(sx+.30, FL+.10, -.05), (sx+.27, FL+.42, -.08), (sx+.20, FL+.62, -.12)], .012, 'steel', .1, 6); ball(sx+.20, FL+.64, -.12, .032, 'bit_black', 8, 1.2)
    if hoist:
        nm, x, y, z = hoist; box(x-.06, x+.06, FL-.005, y-.0, z-.05, z+.05, 'console_grey', .010); hv = empty('ctl_' + nm, (x, y, z))
        with on(hv): lever(.30, (0, 0), 'lever_yellow')
        empty('mark_%s_grip' % nm, (0, .32, 0), parent=hv)
    if header:  # the shelf over the windscreen with the radio, sun visors
        x = X1 - K.S; box(x-.26, x-.02, K.ROOF-.115, K.ROOF-.02, -.42, .42, 'console_grey', .012); box(x-.275, x-.25, K.ROOF-.10, K.ROOF-.04, -.12, .08, 'black', 0); hose([(x-.262, K.ROOF-.09, -.09), (x-.27, K.ROOF-.20, -.12), (x-.27, K.ROOF-.20, -.17), (x-.262, K.ROOF-.09, -.20)], .005, 'black', 4, 3)
        for z in (-.80, .80): box(x-.10, x-.08, K.ROOF-.17, K.ROOF-.018, z-.25, z+.25, 'console_grey', .005)
    empty('mark_hpoint', (HX, HY, HZ)); empty('mark_eye', (HX+.07, HY+.72, HZ)); empty('mark_floor_heel', (HX+.62, FL, HZ)); empty('seat', (sx, cush - .3/1.6, HZ))
def west_coast_mirror(K, y0=2.05, y1=2.75, z=1.50, x=None):
    """Two arms off the door post, a tall glass and a round one under it (right side; draw it in both())."""
    x = x or K.X1 + .10; rail([(K.X1+.0, y0, K.ZW-.02), (x, y0, z), (x, y1, z), (K.X1-.02, y1-.1, K.ZW-.02) if y1 - .1 < K.BELT + .3 else (K.X1-K.S*.6, y1, K.ZW-.03)], .013, 'chrome', .05, 5, 1)
    box(x-.045, x+.02, y0+.20, y1-.04, z-.09, z+.09, 'chrome', .012); quad_x = x-.047; box(quad_x-.002, quad_x+.004, y0+.215, y1-.055, z-.078, z+.078, 'mirror', 0); lathe([(.0, -.03), (.08, -.03), (.05, .02), (0, .02)], 'chrome', 'x', x, y0+.09, z, 10)
def tank(x0, x1, y, z, r, steps=(), m='alu', straps=2):
    """A round fuel tank along the frame with its straps and cap; steps: heights of treads bolted to its outside."""
    lathe([(0, x0), (r*.9, x0), (r, x0+.03), (r, x1-.03), (r*.9, x1), (0, x1)], m, 'x', 0, y, z, 16, cap=False); s = 1 if z > 0 else -1
    for i in range(straps): x = x0 + (x1-x0)*(.14 + .72*i/(straps-1)); lathe([(r+.006, x-.025), (r+.006, x+.025)], 'black', 'x', 0, y, z, 16, cap=False); box(x-.03, x+.03, y-.05, y+.20, min(s*.41, z), max(s*.41, z), 'frame_dark', 0)
    lathe([(.05, 0), (.05, .08), (0, .085)], 'chrome', 'y', x0+.10, y+r*.94, z+s*r*.12, 10)
def steps_on(x0, x1, z, hang, ys, d=.20):
    """Open treads between two hanger plates that reach in to `hang` (the tank or the frame) and up to the cab sill."""
    s = 1 if z > 0 else -1; o = z + s*d/2; m = 'steel'
    for x in (x0, x1): box(x-.008, x+.008, ys[0]-.05, ys[-1]+.02, min(hang, o), max(hang, o), 'frame_dark', 0)
    for y in ys:       # a tread of cross bars in a frame
        for e in (-d/2, d/2-.014): box(x0, x1, y-.035, y, z+e, z+e+.014, m, 0)
        for i in range(3): u = x0 + (x1-x0)*(i+.5)/3; box(u-.016, u+.016, y-.02, y-.001, z-d/2+.01, z+d/2-.01, m, 0)
def stack(x, z, y0, y1, r=.075, m='chrome', shield=(0, 0)):
    """A straight stack with a cut end; shield: from, to: the perforated guard."""
    s = 1 if z > 0 else -1; lathe([(r, y0), (r, y1-.03), (r*.8, y1-.10)], m, 'y', x, 0, z, 12, cap=False); lathe([(0, y1-.095), (r*.84, y1-.095)], 'black', 'y', x, 0, z, 12, cap=False)
    if shield[1]:
        a, b = shield; lathe([(r+.03, a), (r+.035, a+.01), (r+.035, b-.01), (r+.03, b), (r*.9, b)], m, 'y', x, 0, z, 12, cap=False)
        for i in range(3):
            y = a + .14 + (b-a-.28)*i/2
            for k in range(6): t = 2*math.pi*k/6; c, q = math.cos(t), math.sin(t); R = r+.0375; flat([(x+R*c - du*q, y+dv, z+R*q + du*c) for du, dv in ((-.012, -.035), (-.012, .035), (.012, .035), (.012, -.035))], 'decal_black')
def fender(cx, cy, r, a0, a1, z0, z1, m, t=.02, lip=.05, n=10):
    """A bent fender from angle a0 to a1 (0 ahead, 90 up) over a wheel, its outer edge turned down."""
    P = [(math.cos(math.radians(a0+(a1-a0)*i/n)), math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]; o = z1; i_ = z0
    loft([[(cx+(r-lip)*c, cy+(r-lip)*s, o), (cx+r*c*.985, cy+r*s*.985, o+.0), (cx+r*c, cy+r*s, o-.02 if o > i_ else o+.02), (cx+r*c, cy+r*s, i_), (cx+(r-t)*c, cy+(r-t)*s, i_), (cx+(r-t)*c, cy+(r-t)*s, o-.03 if o > i_ else o+.03)] for c, s in P], m)
def mudflap(x, z, w, y0, y1): box(x-.006, x+.006, y0, y1, z-w/2, z+w/2, 'rubber', 0); box(x-.016, x+.016, y1-.05, y1, z-w/2-.01, z+w/2+.01, 'steel', 0)
def axle_beam(x, y, w, diff=False):
    cyl((x, y, -w/2), (x, y, w/2), .065, 'frame_dark', seg=10)
    if diff: ball(x, y, 0, .20, 'frame_dark', 8); cyl((x, y, 0), (x+.33, y+.06, 0), .09, 'frame_dark', r1=.06, seg=10)
def leaf_springs(x, y, z, L=.95, n=3, m='steel'):
    for i in range(n): k = L*(1 - i*.24)/2; box(x-k, x+k, y-.018*i-.016, y-.018*i, z-.04, z+.04, m, 0)
    for u in (-L/2, L/2): box(x+u-.03, x+u+.03, y-.03, y+.19, z-.03, z+.03, 'frame_dark', 0)
    for u in (-.07, .07): box(x+u-.012, x+u+.012, y-.14, y+.02, z-.05, z+.05, 'steel', 0)
