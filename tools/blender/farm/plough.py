# A 6-bottom semi-mounted mouldboard plough (js/farmmodels.js farmImplementModel('plough')).  blender -b --python tools/blender/farm/plough.py -> assets/models/farm/plough.glb
# Real size: six bottoms of 0.45 m (18 in) = 2.70 m; 0.70 m under the beam; bottoms 0.66 m apart along it (est.: a real one 0.75 to 1.0, kept short for the yard's
# turning room); share angle 40 degrees; category 3 hitch. Shapes est. from pictures of semi-mounted ploughs; no maker's badge.
# Origin on the ground under the hitch pins, shares and stand on the ground (parked). Nodes: stand, pin_L, pin_R, pin_top, arm_wheel > wheel_land, cyl_barrel, cyl_rod.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from farmtoolkit import *
N, CUT, X0, DX, BY = 6, .45, -1.15, .66, .80
begin(); headstock()
zb = lambda x: .95 + (x - (X0-.25))*(-CUT/-DX)        # the beam's middle line over the legs
# --- The frame: front cross member from the headstock to the first bottom, the beam, two braces
rhs((-.22, .70, .50), (-1.05, BY, zb(-1.05)), .14, .12); rhs((-.95, BY, zb(-.95)), (-4.95, BY, zb(-4.95)), .16, .14, P, .014)
rhs((-.22, .70, -.50), (-2.75, BY, zb(-2.75)-.02), .12, .10); rhs((-.42, 1.02, 0), (-2.05, BY+.08, zb(-2.05)), .08, .08, P2); rhs((-.06, 1.24, 0), (-.46, 1.02, 0), .10, .05, P2)
for x in (-1.05, -2.75):
    with at(x, 0, zb(x)): box(-.16, .16, BY+.078, BY+.092, -.13, .13, P2, .004)
    with wall(x, BY+.092, zb(x), 'y'): bolts([(-.12, -.09), (.12, -.09), (-.12, .09), (.12, .09)], .014, S, .012)
with at(-1.9, BY, zb(-1.9), ry=-math.degrees(math.atan(CUT/DX))), wall(0, .0, .071): text('KELO', .085, 'decal_white')
# --- A bottom, its point at the origin: leg with trip bracket, frog, landside, shin, share, mouldboard, stay
def surf(u, v):
    s = u*.80; a = math.radians(40)
    return Vector((-.03 - .26*v**1.3 - s*math.cos(a) - .05*u*v, .045 + .43*v*(1 - .18*u*u) , s*math.sin(a) + .16*u*u*v*v - .055*math.sin(math.pi*v)*(1-.7*u) - .02*v))
def board():
    nu, nv = 9, 8; G = [[surf(i/nu, j/nv) for j in range(nv+1)] for i in range(nu+1)]
    def nrm(i, j):
        a = G[min(i+1, nu)][j]-G[max(i-1, 0)][j]; b = G[i][min(j+1, nv)]-G[i][max(j-1, 0)]; n = a.cross(b).normalized(); return n if n.dot(Vector((1, 0, .6))) > 0 else -n
    front = lambda q: (1, .2, .8); back = lambda q: (-1, -.2, -.8); B = [[G[i][j] - nrm(i, j)*.010 for j in range(nv+1)] for i in range(nu+1)]
    cells(G, lambda i, j: 'share_steel' if j < nv-1 and i < nu-1+(j < 5) else S, front)      # (scoured bright where the soil runs, dull along the top and at the wing); cells(B, lambda i, j: P2, back)
    edge = [(i, 0) for i in range(nu+1)] + [(nu, j) for j in range(1, nv+1)] + [(i, nv) for i in range(nu-1, -1, -1)] + [(0, j) for j in range(nv-1, 0, -1)]
    for (a, b), (c, d) in zip(edge, edge[1:]+edge[:1]): plate([G[a][b], G[c][d], B[c][d], B[a][b]], .001, 'share_steel')
    for u, v in ((.18, .30), (.45, .30), (.30, .62), (.62, .55), (.12, .72)):      # countersunk bolts
        q = surf(u, v); n = Vector((.64, .1, .77)); cyl(q - n*.004, q + n*.0025, .010, D, seg=8)
for i in range(N):
    x, z = X0 - i*DX, 1.35 - CUT*(i+1)
    with at(x, 0, z):
        board()
        loft([[(.0, .0, -.012), (-.06, .0, -.012), (-.06, .055, -.012), (-.02, .030, -.012)], [(-.52, .0, .405), (-.61, .0, .43), (-.62, .050, .43), (-.56, .052, .405)]], 'share_steel')      # the share, worn bright
        prism([(.035, .0), (.0, .045), (-.05, .06), (-.09, .0)], -.022, .004, 'share_steel', b=.004)                                                   # its point
        loft([[(-.015, .05, -.024), (-.06, .05, -.024), (-.06, .05, -.004), (-.015, .05, .002)], [(-.255, .46, -.044), (-.31, .46, -.044), (-.31, .46, -.020), (-.255, .46, -.014)]], S)   # the shin
        box(-.80, -.06, .0, .11, -.030, -.012, S, .004); box(-.80, -.62, -.004, .13, -.036, -.030, D, .003)                                                   # landside and heel
        prism([(-.10, .02), (-.42, .02), (-.44, .20), (-.34, .44), (-.24, .44), (-.18, .22)], -.012, .035, D, b=.004)                                       # the frog
        loft([[(-.19-k, y, -.010), (-.19-k-w, y, -.010), (-.19-k-w, y, .050), (-.19-k, y, .050)] for y, k, w in ((.28, .06, .13), (.50, .10, .11), (.66, .06, .11), (BY-.06, .0, .15))], P, b=.006)     # the leg
        for s in (-1, 1): box(-.40, -.12, BY-.13, BY+.115, .02+s*.095-.009, .02+s*.095+.009, P2, .004)
        with wall(-.26, BY, .125): bolts([(-.09, -.09), (.09, -.09), (-.09, .09), (.09, .09)], .014, S, .012)
        a = surf(.82, .55); cyl((-.34, .30, .03), tuple(a - Vector((.008, 0, .012))), .013, S, seg=8)                                                         # the stay behind the wing
        # the rolling coulter on its crank ahead of the point, running at the landside
        cyl((.10, .27, -.052), (.10, .27, .012), .030, D, seg=12); lathe([(.225, 0), (.20, .004), (.0, .005)], 'share_steel', x=.10, y=.27, z=-.022, seg=26, cap=False); lathe([(.225, 0), (.20, -.004), (.0, -.005)], 'share_steel', x=.10, y=.27, z=-.022, seg=26, cap=False)
        rail([(.10, .27, .010), (.10, .27, .035), (.03, .52, .035), (-.02, BY-.07, .035)], .019, P2, .05, 8); box(-.09, .045, BY-.10, BY-.055, -.01, .15, P2, .004)
        rhs((-.02, BY-.078, .06), (-.14, BY-.078, .06), .045, .10, P2, .003)
# --- The land wheel on its arm with the lift cylinder, on an outrigger to the unploughed side
AX, AZ, L, R = -3.15, -1.02, .85, .38; q = math.asin((BY-R)/L)
rhs((AX-.10, BY, zb(AX-.10)), (AX-.10, BY, AZ+.02), .12, .12); box(AX-.17, AX+.05, BY-.09, BY+.07, AZ-.0, AZ+.024, P2, .004); box(AX-.17, AX+.05, BY-.09, BY+.07, AZ+.096, AZ+.12, P2, .004)
for z in (AZ+.0, AZ+.10): prism([(AX-.16, BY+.05), (AX-.03, BY+.05), (AX+.02, BY+.40), (AX-.05, BY+.46), (AX-.11, BY+.40)], z, z+.018, P2, b=.003)
arm = empty('arm_wheel', (AX, BY, AZ+.06), rz=q)
with on(arm), same(steel=P2):
    rhs((.0, 0, 0), (-L, 0, 0), .10, .066, P2); cyl((0, 0, -.05), (0, 0, .05), .045, S, seg=12); prism([(-.38, .03), (-.54, .03), (-.49, .13), (-.43, .13)], -.02, .02, P2, b=.003); cyl((-L, 0, .03), (-L, 0, -.24), .028, S, seg=10)
wh = empty('wheel_land', (-L, 0, -.17), parent=arm)
with on(wh): ag_wheel(R, .20, .20, 14, 24, side=-1, nuts=5, dish=.2, hub='rim_cream', bar=.022, straight=True)
top = Vector((AX-.045, BY+.38, AZ+.06)); lug = Vector((AX, BY, AZ+.06)) + Vector((-.46*math.cos(q) + .10*math.sin(q)*1, -.46*math.sin(q)*1 + .10*math.cos(q), 0))
d = lug - top; long = d.length; ang = math.atan2(d.y, d.x)
with on(empty('cyl_barrel', tuple(top), rz=ang)): cyl((0, 0, 0), (.30, 0, 0), .040, D, seg=12); cyl((.30, 0, 0), (.325, 0, 0), .046, D, seg=12); cyl((0, 0, -.045), (0, 0, .045), .030, D, seg=10); [cyl((x, .04, 0), (x, .065, 0), .012, D, seg=8) for x in (.05, .27)]
with on(empty('cyl_rod', tuple(lug), rz=ang)): cyl((-.36, 0, 0), (0, 0, 0), .020, 'chrome', seg=10); cyl((0, 0, -.04), (0, 0, .04), .030, 'chrome', seg=10)
print('RAM', long)
# --- The hose pair along the frame to the cylinder, clips, reflectors, signs
for k in (0, 1): hose([(-.28, .84, -.25-.10*k+.10), (-.42, .82, -.34+.05*k), (-1.2, .835, -.30+.05*k+.10), (-2.2, .895, zb(-2.2)-.03-.05*k), (-3.0, .895, zb(-3.0)-.03-.05*k), (AX-.02, .95, AZ+.30), (AX-.045+.01, BY+.36-.22*k*0, AZ+.13)], .011, D, n=5)
for x in (-1.7, -2.5): box(x-.015, x+.015, BY+.078, BY+.115, zb(x)-.11, zb(x)+.03, S, 0)
xe = -4.95; rhs((xe+.02, BY, zb(xe)-.18), (xe+.02, BY, zb(xe)+.72), .05, .05, P2, .003); rear_marks(xe-.007, BY, zb(xe)-.10, zb(xe)+.62)
with wall(-.225, PIN_Y, .60, '-x'): pass
for x in (-1.45, -3.9):
    with at(x, BY, zb(x), ry=-math.degrees(math.atan(CUT/DX))), wall(0, 0, .0715): box(-.06, .06, -.025, .025, -.002, .008, 'bit_amber', 0)
with wall(-.16, PIN_Y+.33, .175, 'x'): sign(.07)
finish('plough', folder='farm')
