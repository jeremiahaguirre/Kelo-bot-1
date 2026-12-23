# What the Los Angeles vehicles share (CC0, own work), on tools/blender/vehicles/look.py (its detail kit). A body is one skin that runs round the car:
# from the middle of the nose, round the corner, along the right side with its wheel arches, round the tail to the middle, and the same turned over for
# the left. What a piece of the skin is (paint, a dark joint, glass, a lamp) goes by where it lies: kind(x, y, z).
# Names js/lamotors.js binds by: CarPaint and the like (the car's own colour), HeadLamp, BrakeLamp; the parts Wheel (its face to +z, round its own
# middle), Sig_L and Sig_R (the amber indicators, shown while they blink).
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'vehicles'))
from look import *
import look
FOLDER = 'la-vehicles'
P, T, G, S, D = 'CarPaint', 'CarTrim', 'CarGlass', 'CarChrome', 'CarDark'
colour(P, 0xb91c1c, .55, .28); colour(T, 0x15171b, .1, .55); colour(G, 0x34444f, .75, .05); colour(S, 0xc9d0d6, .85, .22); colour(D, 0x0c0d0f, 0, .9)
colour('CarTyre', 0x17181a, 0, .9); colour('CarRim', 0xb4bac2, .8, .3); colour('HeadLamp', 0xfff8e6, 0, .2); colour('BrakeLamp', 0xd81c1c, 0, .3); colour('SigLamp', 0xffa31a, 0, .3)
colour('bedliner', 0x181a1e, 0, .95); colour('decal_plate', 0xf3f4f6, 0, .5); colour('decal_red', 0xb91c1c, 0, .4); colour('decal_blue', 0x1d4ed8, 0, .5)

RAW = [0, 0]      # where the piece kind() is asked for lies on the outline itself (x, z), before inset()
SIDE = [1]      # which side skin() draws now, for a kind() that is not the same on both (doors, a serving window)
def start(name='Body'):
    b = begin(); b.name = name; return b
def side(xs, axles, R, clear, sill, n=8):
    """The stations along a side from front to back: [(x, how low the skin reaches there)], half round over every wheel."""
    a = R + clear; out = [(x, sill) for x in xs if all(abs(x - c) > a + .004 for c in axles)]
    for c in axles: out += [(c + a + .002, sill), (c - a - .002, sill)] + [(c + a*math.cos(math.pi*i/n), max(sill, R + a*math.sin(math.pi*i/n))) for i in range(n + 1)]
    return sorted(out, key=lambda q: -q[0])
def skin(st, Y, crest, inset, kind, ret=.24, m_in=D, roll=()):
    """st: stations [(x, z, low, nx, nz)] round the right half (nx, nz: which way is outside); Y: heights where something changes; crest(x, z): the top edge;
    inset(y, x): how far the skin lies inside the outline there; ret: how far it turns in at the lower edge (the wheel wells). A height may be a function of x
    (a lamp that climbs as it goes back); roll: rows this far below the top edge, where the side turns over into the lid."""
    G0 = []
    for x, z, lo, nx, nz in st:
        c = crest(x, z); f = lambda y: (x - nx*inset(y, x), y, max(0, z - nz*inset(y, x))); p = f(lo)
        G0.append([(p[0] - nx*ret, lo, max(0, p[2] - nz*ret))] + [f(min(c, max(lo, y))) for y in [lo] + [min(y(x) if callable(y) else y, c - (roll[0] if roll else 0)) for y in Y] + [c - r for r in roll] + [c]])
    lo_hi = [(q[1][1], q[-1][1]) for q in G0]
    def k(i, j):
        q = [G0[i][j], G0[i+1][j], G0[i][j+1], G0[i+1][j+1]]; m = [sum(v[a] for v in q)/4 for a in range(3)]
        RAW[:] = (st[i][0]+st[i+1][0])/2, (st[i][1]+st[i+1][1])/2
        return m_in if j == 0 else kind(*m)
    def out(q): # away from the car's middle line, seen from inside it
        mx, lx = (st[0][0] + st[-1][0])/2, (st[0][0] - st[-1][0])/2; e = max(0, abs(q.x-mx) - (lx - .5)) / .5; return (math.copysign(e, q.x-mx)*1.2, .02, max(.05, q.z))
    for s in both(): SIDE[0] = s; cells(G0, k, out)
    return [q[-1] for q in G0]
def deck(E, crown, fr, kind, full=.6, up=(0, 1, 0)):
    """A lid over the edge E [(x, y, z)] (front to back, right half): hood, roof, boot; crown: how much higher its middle is."""
    mx, lx = (E[0][0]+E[-1][0])/2, max(.1, (E[0][0]-E[-1][0])/2)      # (its ends may stand nearly upright: outside is away from the middle there)
    for s in both(): SIDE[0] = s; cells([[(x, y + crown*min(1, z/full)*(1 - f*f), z*f) for f in fr] for x, y, z in E], lambda i, j: kind((E[i][0]+E[i+1][0])/2, (fr[j]+fr[j+1])/2), lambda q: (up[0] + .3*((q.x-mx)/lx)**3, up[1], up[2]))
def house(B, H, lv, kind):
    """Windows and pillars between the lower edge B and the upper H [(x, y, z)] (as many points, front middle to back middle); kind(i, k): which piece, how high (0 to 1)."""
    g = [[tuple(b[a] + (h[a]-b[a])*k for a in range(3)) for k in lv] for b, h in zip(B, H)]; mx = (B[0][0] + B[-1][0])/2; lx = (B[0][0] - B[-1][0])/2
    for s in both(): SIDE[0] = s; cells(g, lambda i, j: kind(i, (lv[j]+lv[j+1])/2), lambda q: ((q.x-mx)/lx*1.4 if abs(q.x-mx) > lx*.62 else 0, .15, max(.02, q.z)))
def car_wheel(R, w, rr, spokes=5, seg=26, m='CarRim', twin=True, plain=False):
    """Round the part's origin, its face to +z: a tyre with its shoulders and one groove, a cast rim with spokes over the brake disc."""
    h = w/2; sh = min(.03, w*.13)
    lathe([(rr-.012, -h+.012), (rr+.02, -h), (R-sh, -h+.004), (R-.006, -h+sh)] + ([(R, 0)] if plain else [(R, -.012), (R-.012, -.010), (R-.012, .010), (R, .012)]) + [(R-.006, h-sh), (R-sh, h-.004), (rr+.02, h), (rr-.012, h-.012)], 'CarTyre', seg=seg, cap=False)
    lathe([(rr+.006, h-.010), (rr+.002, h-.002), (rr-.016, h-.004), (rr-.030, h-.05), (rr-.034, -h+.03)], m, seg=seg, cap=False)
    lathe([(rr-.034, h-.115), (rr*.30, h-.105), (0, h-.105)], D, seg=max(10, seg//2), cap=False)
    if not plain: lathe([(rr*.80, h-.112), (rr*.80, h-.098), (rr*.42, h-.098)], 'CarChrome', seg=16, cap=False)
    lathe([(rr*.0, -h+.05), (rr-.03, -h+.05)], D, seg=max(10, seg//2), cap=False)      # its back
    for i in range(spokes):
        with at(rz=360*i/spokes + 90):
            for a in ((-.13, .13) if twin else (0,)):
                q = lambda r, hw, z: [(r, r*a - hw, z), (r, r*a + hw, z)]; u, v = rr*.18, rr-.022; W0, W1 = (.020, .015) if twin else (.040, .030)
                L = [q(u, W0, h-.030), q((u+v)/2, (W0+W1)/2, h-.018), q(v, W1, h-.012)]
                for (a0, b0), (a1, b1) in zip(L, L[1:]):
                    flat([a0, a1, b1, b0], m)
                    for p0, p1 in ((a1, a0), (b0, b1)): flat([p0, p1, (p1[0], p1[1], p1[2]-.035), (p0[0], p0[1], p0[2]-.035)], m)
    lathe([(rr*.24, h-.085), (rr*.24, h-.030), (rr*.20, h-.022), (rr*.11, h-.020), (rr*.10, h-.014), (0, h-.013)], m, seg=12, cap=False)
    if not plain: ring(rr*.165, 5, .008, 'CarChrome', h-.024, .010)
def plate_on(x, y, face, t='KELO 9', w=.305, h=.152, m=T, th=.46):
    """A number plate in its holder, all of it in front of the panel, whose foremost point behind the plate is x."""
    with wall(x, y, 0, face): box(-w/2-.010, w/2+.010, -h/2-.010, h/2+.010, -.030, .006, m, 0); box(-w/2, w/2, -h/2, h/2, .004, .010, 'decal_plate', 0); text(t, h*th, 'decal_blue', .0115)
def band(P, y0, y1, off, m, t=.02):
    """A strip round a corner of the body: the outline's points [(x, z)], front to back on the right side; it stands `off` out of the skin and reaches t into it."""
    R = []
    for i, (x, z) in enumerate(P):
        a, b = P[max(0, i-1)], P[min(len(P)-1, i+1)]; n = Vector((b[1]-a[1], a[0]-b[0])).normalized(); u = lambda d, y: (x + n.x*d, y, z + n.y*d); R.append([u(off, y0), u(off, y1), u(-t, y1), u(-t, y0)])
    loft(R, m)
def seals(Q, w=.013, m=T, a=P, g=G):
    """The rubber between a post and its glass: the points of house() with a narrow piece more wherever paint meets glass. Point: (x, z, x above, z above, what follows)."""
    out = []
    for i, q in enumerate(Q):
        n = Q[i+1] if i+1 < len(Q) else None; pre = Q[i-1][4] if i else None
        def to(k): l = math.hypot(n[0]-q[0], n[1]-q[1]); f = min(.4, w/l); f = f if k else 1-f; return tuple(q[c]+(n[c]-q[c])*f for c in range(4))
        if q[4] == g and pre == a: out += [(*q[:4], m), (*to(1), g)]
        else: out.append(q)
        if q[4] == g and n and n[4] == a: out.append((*to(0), m))
    return out
def door_mirror(x, y, z, m=P, w=.20, h=.13, plain=False):
    """On a sail in the window's front corner, x y z its foot on the door: the arm grows out of it into the shell; the glass looks back."""
    if not plain: loft([[(x+.095, y-.028, z-.030), (x+.095, y-.028, z+.010), (x-.075, y-.028, z+.012), (x-.075, y-.028, z-.030)], [(x+.012, y+.050, z-.075), (x+.012, y+.050, z-.018), (x-.075, y+.095, z-.042), (x-.075, y+.095, z-.085)]], T)
    e = lambda cx, cy, cz, a, b: [(cx + a*math.cos(t), cy + b*math.sin(t), cz) for t in (math.pi*2*k/8 for k in range(8))]
    loft([e(x+.012, y-.002, z-.035, .045, .026), e(x+.016, y+.004, z+.045, .036, .020), e(x+.012, y+.020, z+.085, .038, .026)], T)
    Z = z + .045 + w*.5; Y = y + h*.32
    loft([[(x+.085, Y-.012+a*h*.24, Z+b*w*.30) for a, b in OCT], [(x+.062, Y-.005+a*h*.40, Z+b*w*.43) for a, b in OCT], [(x+.020, Y+a*h*.5, Z+b*w*.5) for a, b in OCT], [(x-.040, Y+a*h*.5, Z+b*w*.5) for a, b in OCT]], m)
    flat([(x-.0415, Y+a*h*.42, Z+b*w*.43) for a, b in OCT], S)
OCT = [(-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6)]
def handle(x, y, z, m=P, l=.17):
    with wall(x, y, z): box(-l/2, l/2, -.013, .013, .006, .022, m, .004); box(-l/2-.01, -l/2+.02, -.016, .016, -.006, .010, m, 0); box(l/2-.02, l/2+.01, -.016, .016, -.006, .010, m, 0); quad(-l*.3, l*.3, -.024, .012, .0015, T)
os.environ.setdefault('UNDER', '-0.5')      # (scripts/vehicle-budget.mjs: what only shows from under the road is not drawn)
def end(name):
    # (the two halves of a skin and the lids on it are one surface: their shared points made one, or a line shows down the car's middle)
    for (p, m), bm in look._bm.items():
        if m in WELD: bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts], dist=2e-5)
    finish(name, folder=FOLDER)
WELD = {P, G}
# (thirty-six of them drive and stand about the town: whatever is neither paint, glass, bright metal nor a lamp is one mesh a part, coloured at its corners)
look.COLOURED['rest'] = .6
look.INTO.append((re.compile('^(decal_|knob_|lever_|lamp_|bit_|screen|CarTrim|CarDark|CarTyre|SigNone|bedliner|rubber|black|frame_dark|BusHVAC|BusTail|CarrierDark|CarrierStripe|BikeDark|BikeTyre|ScooterDark|ScooterTyre)'), 'rest'))
SAME.update({'steel': S, 'chrome': S, 'CarRim': S, 'mirror': S})
def letters_apart():
    """Signs in a mesh of their own (`bits`, 3 mm off their wall), for a vehicle there are few of."""
    look.INTO.insert(0, (re.compile('^decal_'), 'bits'))
def outline(front, xs, axles, R, clear, sill, hw, back, n=8, lo_front=None, lo_back=None):
    """The stations of skin(): front and back corners [(x, z)] from and to the middle, between them a side with its wheel arches."""
    st = [(x, z, lo_front or sill) for x, z in front] + [(x, hw(x) if callable(hw) else hw, y) for x, y in side(xs, axles, R, clear, sill, n)] + [(x, z, lo_back or sill) for x, z in back]; out = []
    for i, (x, z, lo) in enumerate(st):
        a, b = st[max(0, i-1)], st[min(len(st)-1, i+1)]; dx, dz = b[0]-a[0], b[1]-a[1]
        nx, nz = (1, 0) if i == 0 else (-1, 0) if i == len(st)-1 else (0, 1) if len(front) <= i < len(st)-len(back) else (dz, -dx); l = math.hypot(nx, nz); out.append((x, z, lo, nx/l, nz/l))
    return out
def route(part):
    """Everything that is not the car's own colour goes to another part (a car park's cars are drawn in two pieces: paint, and all the rest)."""
    was = look.put
    def put(bm, name, uv=False):
        if name == P or look._part[-1].name != 'Body': return was(bm, name, uv)
        look._part.append(part)
        try: was(bm, name, uv)
        finally: look._part.pop()
    look.put = put
