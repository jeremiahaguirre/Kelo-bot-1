# A 6-bottom REVERSIBLE mouldboard plough (js/farmmodels.js farmImplementModel('plough')).  blender -b --python tools/blender/farm/plough.py -> assets/models/farm/plough.glb
# Real size: six bottoms of 0.45 m (18 in) = 2.70 m; 0.78 m under the beam; bottoms 0.66 m apart along it (est.: a real one 0.75 to 1.0, kept short for the yard's
# turning room); share angle 40 degrees; category 3 hitch. A second set, mirrored, stands over the beam; at the headland the beam is swung in behind the tractor, rolled
# over by the cylinder on the headstock and swung out again, so that the soil always falls the same way (est. from pictures of reversible ploughs; no maker's badge).
# Origin on the ground under the hitch pins, shares and stand on the ground (parked, the set that throws to the right down). Nodes: stand, pin_L, pin_R, pin_top,
# roll (about x) > arm_in (about y) > beam (about y) > arm_wheel > wheel_land, coulter_R, coulter_L; roll > cyl_in, cyl_in_rod, rod_in; cyl_barrel, cyl_rod: the roll cylinder.
# js/farmhitch.js FARM_ROLLS has the same places: change both.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmtoolkit import *
N, CUT, X0, DX, AY = 6, .45, -1.15, .66, .85
HX, AX_, LUG, HEAD = -.50, -1.74, (-.36, -.17), (-.62, -.21)      # the arm's pivot, its other end on the beam (x), the guide rod's lug (from there) and its place on the head
colour('share_dark', 0x4b4e52, .75, .45); colour('board_worn', 0x8d9298, .8, .42); colour('screen_print', 0xe9eef2, 0, .5)
begin(); headstock()
zb = lambda x: .95 + (x - (X0-.25))*(-CUT/-DX)        # the beam's middle line over the legs
AZ_ = zb(AX_); ARM = math.hypot(AX_-HX, AZ_); T34 = -math.degrees(math.atan(CUT/DX))
# --- On the headstock: the bearing of the roll shaft, its gussets, the bracket of the roll cylinder
cyl((-.20, AY, 0), (-.385, AY, 0), .115, P, seg=20); [cyl((x, AY, 0), (x+.02, AY, 0), .135, P2, seg=20) for x in (-.225, -.385)]
for s in both(): prism([(-.16, PIN_Y-.05), (-.36, AY-.09), (-.36, AY+.06), (-.13, PIN_Y+.52)], .075, .092, P2, b=.003); rhs((-.22, PIN_Y, .42), (-.34, AY-.02, .11), .09, .06, P2)
for s in both(): prism([(-.06, PIN_Y+MAST-.10), (-.10, PIN_Y+MAST-.02), (-.41, AY+.50), (-.45, AY+.46), (-.44, AY+.40), (-.12, PIN_Y+MAST-.24)], .045, .060, P, b=.003)
cyl((-.425, AY+.45, -.075), (-.425, AY+.45, .075), .018, S, seg=10)
with on(empty('cyl_barrel', (-.425, AY+.45, 0), rz=0)): cyl((0, .035, 0), (0, -.235, 0), .036, D, seg=14); cyl((0, -.235, 0), (0, -.255, 0), .042, D, seg=14); cyl((0, 0, -.042), (0, 0, .042), .028, D, seg=10); [cyl((.034, y, 0), (.058, y, 0), .011, S, seg=8) for y in (-.03, -.21)]
with on(empty('cyl_rod', (-.425, AY, -.17))): cyl((0, 0, 0), (0, .25, 0), .018, 'chrome', seg=10); cyl((-.022, 0, 0), (.022, 0, 0), .032, 'chrome', seg=12)
# --- What rolls: the head with its crank, the arm, the guide rod and the swing cylinder
roll = empty('roll', (HX, AY, 0))
with on(roll):
    cyl((.065, 0, 0), (.115, 0, 0), .075, S, seg=16); prism([(-.20, -.06), (-.10, -.12), (.10, -.12), (.10, .12), (-.10, .12), (-.20, .06)], .035, .062, P2, axis='x', b=.004); cyl((.10, 0, -.17), (.045, 0, -.17), .019, S, seg=10)
    rhs((.05, 0, 0), (-.06, 0, 0), .15, .19, P); 
    for y in (-.085, .085): box(-.17, .02, y-.010, y+.010, -.27, .085, P2, .004)
    cyl((0, -.115, 0), (0, .115, 0), .040, S, seg=14)
    for y in (-.135, .135): cyl((HEAD[0]-HX, min(y, 0), HEAD[1]), (HEAD[0]-HX, max(y, 0), HEAD[1]), .017, S, seg=10)
arm = empty('arm_in', (0, 0, 0), parent=roll)
a0 = math.degrees(math.atan2(AZ_, HX-AX_))
with on(arm), at(ry=a0):      # (drawn back along -x, turned to where it points at work)
    for y in (-.092, .092): prism([(.07, -.065), (.07, .065), (-.35, .055), (-ARM-.07, .075), (-ARM-.07, -.075), (-.35, -.055)], y-.011, y+.011, P, axis='y', b=.003)
    box(-ARM*.52, -.16, -.081, .081, -.045, .045, P, .006); cyl((-ARM, -.12, 0), (-ARM, .12, 0), .036, S, seg=14)
    for y in (-.125, .125): cyl((-.78, min(y, 0), -.085), (-.78, max(y, 0), -.085), .015, S, seg=8); 
    box(-.83, -.73, -.10, .10, -.11, -.05, P2, .004)
with on(empty('cyl_in', (HEAD[0]-HX, .128, HEAD[1]), parent=roll)): cyl((0, 0, 0), (-.42, 0, 0), .026, D, seg=12); cyl((-.42, 0, 0), (-.435, 0, 0), .031, D, seg=12); cyl((0, -.03, 0), (0, .03, 0), .028, D, seg=10)
with on(empty('cyl_in_rod', (0, .128, 0), parent=roll)): cyl((0, 0, 0), (.40, 0, 0), .013, 'chrome', seg=8); cyl((0, -.025, 0), (0, .025, 0), .024, 'chrome', seg=10)
rl = math.hypot(AX_+LUG[0]-HEAD[0], AZ_+LUG[1]-HEAD[1])
with on(empty('rod_in', (HEAD[0]-HX, -.128, HEAD[1]), parent=roll)): cyl((-.05, 0, 0), (-rl+.05, 0, 0), .019, P2, seg=10); [cyl((x, -.022, 0), (x, .022, 0), .034, S, seg=12) for x in (0, -rl)]; cyl((-.20, 0, 0), (-.26, 0, 0), .028, S, seg=6)
print('GUIDE', rl)
# --- The beam: its own frame at the arm's end; X(x), Z(z): places of the parked plough in it
beam = empty('beam', (AX_-HX, 0, AZ_), parent=arm); X = lambda x: x-AX_; Z = lambda z: z-AZ_
def surf(u, v):
    """The board: straight lines at 40 degrees to the furrow low down, 48 at the top, hollow under them, and wrung over the furrow at its end. u along, v up."""
    s = u*.88; h = .035 + .13*max(0, u-.62)**1.4*(1-v) + v*(.43 + .11*math.sin(math.pi*min(1, u*1.15)) - .13*u*u); a = math.radians(40 + 7*v)
    d = .115*(1-u*.75)*(1-(1-v)**2) + .075*math.sin(math.pi*v**.8)*(.45+.55*u) - .19*u**2.1*v**1.6 - .05*u*u      # back from the soil: the lift at the shin, the hollow, the twist over
    return Vector((-.03 - s*math.cos(a) - d*math.sin(a), h, s*math.sin(a) - d*math.cos(a)))
def board():
    nu, nv = 11, 8; G = [[surf(i/nu, j/nv) for j in range(nv+1)] for i in range(nu+1)]
    def nrm(i, j):
        a = G[min(i+1, nu)][j]-G[max(i-1, 0)][j]; b = G[i][min(j+1, nv)]-G[i][max(j-1, 0)]; n = a.cross(b).normalized(); return n if n.dot(Vector((.64, 0, .77))) > 0 else -n
    front = lambda q: (1, .1, 1.2); back = lambda q: (-1, -.1, -1.2); B = [[G[i][j] - nrm(i, j)*.009 for j in range(nv+1)] for i in range(nu+1)]
    # polished where the slice slides, dark at the shin, dull and earthy along the top where nothing runs
    kind = lambda i, j: 'share_dark' if i < 2 and j < 6 else 'soil_worn' if j == nv-1 and (i < 3 or i > 8) else 'board_worn' if j >= nv-1 or i < 2 or (i > 9 and j < 2) else 'share_steel'
    cells(G, kind, front); cells(B, lambda i, j: 'soil_worn' if j < 3 else P2, back)
    edge = [(i, 0) for i in range(nu+1)] + [(nu, j) for j in range(1, nv+1)] + [(i, nv) for i in range(nu-1, -1, -1)] + [(0, j) for j in range(nv-1, 0, -1)]
    c = sum((G[a][b] for a, b in edge), Vector())/len(edge); cells([[G[a][b], B[a][b]] for a, b in edge+edge[:1]], lambda i, j: 'board_worn', lambda q: tuple(q - c))
    for i, j in ((2, 2), (5, 2), (3, 5), (7, 5), (2, 7)):      # countersunk bolts
        q = G[i][j]; n = nrm(i, j); cyl(q - n*.004, q + n*.002, .010, 'share_dark', seg=8)
def bottom(last):
    """One bottom, its point at the origin: share, board, shin, landside, frog, leg in its bracket, stay, and what runs ahead of it."""
    board(); w = surf(.79, 0)
    loft([[(.0, .0, -.012), (-.07, .0, -.012), (-.09, .062, -.018), (-.035, .050, -.012)], [(w.x-.02, .0, w.z+.055), (w.x-.11, .0, w.z+.07), (w.x-.085, .055, w.z+.03), (w.x-.035, .055, w.z+.03)]], 'share_dark')      # the share, dark from the ground it cuts
    prism([(.05, .0), (.005, .045), (-.06, .065), (-.10, .0)], -.024, .004, 'share_steel', b=.004)                                                   # its point, bright
    box(-.80, -.06, .0, .11, -.032, -.014, 'board_worn', .004); box(-.80, -.62, -.004, .13, -.038, -.032, 'share_dark', .003)                                      # landside and heel
    prism([(-.12, .02), (-.44, .02), (-.46, .20), (-.36, .44), (-.29, .44), (-.21, .22)], -.012, .032, 'soil_worn', b=.004)                             # the frog
    loft([[(-.19-k, y, -.010), (-.19-k-w_, y, -.010), (-.19-k-w_, y, .045), (-.19-k, y, .045)] for y, k, w_ in ((.24, .09, .12), (.42, .12, .11))], 'board_worn', b=.005)      # the leg, its paint gone where stubble rubs
    loft([[(-.19-k, y, -.010), (-.19-k-w_, y, -.010), (-.19-k-w_, y, .045), (-.19-k, y, .045)] for y, k, w_ in ((.42, .12, .11), (.60, .07, .11), (AY-.055, .0, .15))], P, b=.006)
    a = surf(.80, .62); b = surf(.80, .5); n = Vector((-.6, 0, -.78))*.030; cyl((-.37, .30, .03), tuple(a + n), .013, S, seg=8); # the stay behind the wing
    if not last:      # the skimmer: a small board on a stem, it lays trash and sod in the furrow
        rail([(.02, BY_, .035), (.12, .50, .035), (.12, .24, .035)], .019, P2, .05, 8); box(-.02, .06, BY_-.03, BY_+.03, -.0, .15, P2, .004)
        G = [[Vector((.175 - u*.20 - .035*v*(1-u) , .15 + v*(.17-.03*u), -.012 + u*.17 + .035*u*v - .02*math.sin(math.pi*v))) for v in (0, .33, .67, 1)] for u in (0, .33, .67, 1)]
        cells(G, lambda i, j: 'share_steel' if j < 2 else 'board_worn', lambda q: (1, .1, 1.2)); cells([[q - Vector((.006, 0, .005)) for q in r] for r in G], lambda i, j: P2, lambda q: (-1, 0, -1)); box(.10, .14, .18, .28, .0, .045, 'board_worn', .003)
BY_ = AY-.10
def coulter(name, sy):
    """The disc coulter of the last bottom, on its own node: it turns as it rolls."""
    x, z = X(X0-(N-1)*DX)+.15, Z(1.35-CUT*N)-.022
    with on(empty(name, (x, sy*(.27-AY), z), parent=beam)):
        for k in (.004, -.004): lathe([(.25, 0), (.215, k), (.0, k*1.2)], 'share_steel', seg=30, cap=False)
        cyl((0, 0, -.03), (0, 0, .03), .036, D, seg=12); [cyl((.10*math.cos(q), .10*math.sin(q), -.008), (.10*math.cos(q), .10*math.sin(q), .008), .012, 'share_dark', seg=8) for q in (.5, 1.75, 3.0, 4.3, 5.55)]
with on(beam):
    rhs((X(-.98), 0, Z(zb(-.98))), (X(-4.80), 0, Z(zb(-4.80))), .16, .13, P, .014)
    for x in (-.98, -4.80): cyl((X(x), -.085, Z(zb(x))), (X(x), .085, Z(zb(x))), .05, P2, seg=10)
    for y in (-.128, .128): prism([(-.05, .03), (.06, .03), (LUG[0]+.05, LUG[1]-.03), (LUG[0]-.04, LUG[1]-.03), (-.42, .10-.27)], y-.0, y+.012*(1 if y > 0 else -1), P2, axis='y', b=0) if y < 0 else None
    cyl((LUG[0], -.155, LUG[1]), (LUG[0], -.075, LUG[1]), .016, S, seg=10); box(LUG[0]-.05, LUG[0]+.05, -.085, .0, LUG[1]-.04, LUG[1]+.12, P2, .004)
    for i in range(N):
        x, z = X0 - i*DX, 1.35 - CUT*(i+1)
        for s in (1, -1):
            with at(X(x), 0, Z(z), rx=180 if s < 0 else 0, mirror=False), (at(mirror=True) if s < 0 else at()), at(0, -AY, 0): bottom(i == N-1)
            if i == N-1:
                with at(X(x), 0, Z(z), rx=180 if s < 0 else 0), (at(mirror=True) if s < 0 else at()), at(0, -AY, 0): rail([(.15, .27, .012), (.15, .27, .045), (.10, .52, .045), (.03, BY_, .045)], .019, P2, .05, 8); box(-.03, .07, BY_-.03, BY_+.03, .0, .15, P2, .004)
        # the bracket both legs sit in, its shear bolts
        for s in (-1, 1): box(X(x)-.40, X(x)-.12, -.155, .155, Z(z)+.0175+s*.092-.009, Z(z)+.0175+s*.092+.009, P2, .004)
        for y in (-.105, .105):
            with wall(X(x)-.26, y, Z(z)+.119): bolts([(-.09, 0), (.09, 0)], .014, S, .012)
    for x, s, r in ((-2.40, 1, 0), (-2.40, -1, 180)):      # the name, upright whichever set is down
        with at(X(x), 0, Z(zb(x)), ry=T34+(180 if s < 0 else 0)), wall(0, .0, .066), at(rz=r): text('KELO', .075, 'decal_white')
    for x in (-3.06, -4.38):
        for y in (-.05, .05):
            with at(X(x), y, Z(zb(x)), ry=T34), wall(0, 0, .0665): box(-.05, .05, -.018, .018, -.002, .007, 'bit_amber', 0)
    coulter('coulter_R', 1); coulter('coulter_L', -1)
    # --- The land wheel swings through to the other side as the plough rolls: arm, stop quadrant with its two screws
    WX, WZ, L, R = -3.15, -1.02, .85, .38; q = math.asin((AY-R)/L)
    rhs((X(WX-.10), 0, Z(zb(WX-.10))), (X(WX-.10), 0, Z(WZ+.02)), .12, .12)
    for z in (WZ+.0, WZ+.098): prism([(X(WX)-.17, -.10), (X(WX)+.03, -.10), (X(WX)+.06, 0), (X(WX)+.03, .10), (X(WX)-.17, .10)], Z(z), Z(z)+.022, P2, b=.003)
    for y in (-1, 1): cyl((X(WX)-.13, y*.09, Z(WZ)+.06), (X(WX)-.13, y*.30, Z(WZ)+.06), .012, S, seg=8); cyl((X(WX)-.13, y*.30, Z(WZ)+.06), (X(WX)-.13, y*.33, Z(WZ)+.06), .024, D, seg=6); box(X(WX)-.16, X(WX)-.10, y*.13-.025, y*.13+.025, Z(WZ)+.02, Z(WZ)+.10, P2, .004)
    cyl((X(WX), 0, Z(WZ)-.02), (X(WX), 0, Z(WZ)+.14), .03, S, seg=12)
    # hoses along the beam, reflectors on the last bracket
    hose([(-.10, .10, -.03), (.05, .125, .06), (.0, .10, .10)], .009, D, n=4)
    xe = -4.72; rhs((X(xe), 0, Z(zb(xe))), (X(xe), 0, Z(zb(xe)+.42)), .045, .045, P2, .003); rear_marks(X(xe)-.03, 0, Z(zb(xe)+.08), Z(zb(xe)+.42))
wa = empty('arm_wheel', (X(WX), 0, Z(WZ+.06)), rz=q, parent=beam)
with on(wa), same(steel=P2): rhs((.0, 0, 0), (-L, 0, 0), .10, .066, P2); cyl((0, 0, -.036), (0, 0, .036), .058, S, seg=14); cyl((-L, 0, .03), (-L, 0, -.24), .028, S, seg=10)
wh = empty('wheel_land', (-L, 0, -.17), parent=wa)
with on(wh): ag_wheel(R, .20, .20, 14, 24, side=-1, nuts=5, dish=.2, hub='rim_cream', bar=.022, straight=True)
# --- The hose pair from the holder's sockets to the roll shaft
for k in (0, 1): hose([(-.28, .84, -.25-.10*k+.10), (-.36, .90, -.24+.05*k), (-.40, 1.02, -.16+.05*k), (-.42, AY+.40-.18*k, -.06+.04*k)], .011, D, n=5)
with wall(-.16, PIN_Y+.33, .175, 'x'): sign(.07)
finish('plough', folder='farm')
