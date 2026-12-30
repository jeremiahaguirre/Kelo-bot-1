# Clemco Zero BNP 220P (pressure blast cabinet): 1.42 x 1.02 x 2.12 m, 2 cubic foot pressure vessel, the reclaimer on top of it, gloves of neoprene on
# cloth, foot pedal (Clemco). Vessel and reclaimer stand at the left behind; the slanted window's front, cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['beadblast']; CX0, CX1, B, F = -.415, .655, -.475, .290; cx = .1191; Y0, Y1 = 1.02, 1.86; P = [(-.0911, 1.348), (.3293, 1.348)]
# the legs with their feet and braces
for x in (CX0+.035, CX1-.035):
    for z in (B+.035, F-.035): box(x-.028, x+.028, .012, Y0+.02, z-.028, z+.028, 'dark', .004); box(x-.055, x+.055, 0, .014, z-.055, z+.055, 'dark', .003); cyl((x+.035*(1 if x < 0 else -1), .012, z), (x+.035*(1 if x < 0 else -1), .026, z), .009, 'steel', seg=6)
    box(x-.02, x+.02, .28, .32, B+.05, F-.05, 'dark', .003)
box(CX0+.05, CX1-.05, .28, .32, B+.015, B+.055, 'dark', .003)
# the cabinet: folded sheet with an open working space in it: floor grate, walls, the slanted front with the window
fz = lambda y: F - max(0, y-1.50)*.62   # (upright to 1.50, then leaning back)
prof = [(B, Y0), (F, Y0), (F, 1.50), (fz(1.80), 1.80), (fz(1.80)-.05, Y1), (B, Y1)]
for x0, x1 in ((CX0, CX0+.012), (CX1-.012, CX1)): prism(prof, x0, x1, 'wcGrey', 'x', 0)
box(CX0+.01, CX1-.01, Y0, Y1, B, B+.012, 'wcGrey', 0); box(CX0+.01, CX1-.01, Y1-.014, Y1, B, fz(1.80)-.045, 'wcGrey', .002); prism([(fz(1.80), 1.80), (fz(1.80)-.05, Y1), (fz(1.80)-.064, Y1-.006), (fz(1.80)-.014, 1.795)], CX0+.01, CX1-.01, 'wcGrey', 'x', 0)
# front plate with the two arm holes' rings in it; the window's frame above
box(CX0+.01, CX1-.01, Y0, 1.225, F-.012, F, 'wcGrey', 0); box(CX0+.01, CX1-.01, 1.465, 1.505, F-.012, F, 'wcGrey', 0)
for a, b in ((CX0+.01, P[0][0]-.12), (P[0][0]+.12, P[1][0]-.12), (P[1][0]+.12, CX1-.01)): box(a, b, 1.22, 1.47, F-.012, F, 'wcGrey', 0)
for px, py in P:
    for i in range(28):
        A0, A1 = (2*math.pi*k/28 for k in (i, i+1)); o = lambda A: (px+max(-.121, min(.121, .2*math.cos(A))), py+max(-.128, min(.122, .2*math.sin(A)))); e = lambda A, r: (px+r*math.cos(A), py+r*math.sin(A))
        prism([o(A0), o(A1), e(A1, .096), e(A0, .096)], F-.012, F-.0005, 'wcGrey', 'z', 0, fine=False); prism([e(A0, .118), e(A1, .118), e(A1, .092), e(A0, .092)], F-.004, F+.020, 'black', 'z', 0, fine=False)
    lathe_pts = [(px, py, F+.012), (px, py-.004, .22), (px+(cx-px)*.25, py-.035, .16), (px+(cx-px)*.45, py-.09, .09)]
    with part('gloves'): tube(lathe_pts, .090, 'rubber', 16, .03, .035, False); q = lathe_pts[-1]; ball(q[0], q[1]-.012, q[2]-.012, .075, 'rubber', .75, 14, False); [ball(q[0]+(i-1.5)*.034, q[1]-.045, q[2]-.062, .018, 'rubber', .9, 8, False) for i in range(4)]
def lean(y0, y1, x0, x1, o0, o1, mat, bev=0): prism([(fz(y0)+o0, y0), (fz(y1)+o0, y1), (fz(y1)+o1, y1), (fz(y0)+o1, y0)], x0, x1, mat, 'x', bev)
wx0, wx1, wy0, wy1 = cx-.33, cx+.33, 1.545, 1.765
lean(1.50, wy0, CX0+.01, CX1-.01, -.012, 0, 'wcGrey'); lean(wy1, 1.802, CX0+.01, CX1-.01, -.012, 0, 'wcGrey'); lean(wy0-.004, wy1+.004, CX0+.01, wx0, -.012, 0, 'wcGrey'); lean(wy0-.004, wy1+.004, wx1, CX1-.01, -.012, 0, 'wcGrey')
lean(wy0-.002, wy1+.002, wx0-.002, wx1+.002, -.008, -.002, 'glass')
lean(wy0-.022, wy0+.004, wx0-.024, wx1+.024, -.002, .012, 'black', .002); lean(wy1-.004, wy1+.020, wx0-.024, wx1+.024, -.002, .012, 'black', .002); lean(wy0, wy1, wx0-.024, wx0+.004, -.002, .012, 'black', .002); lean(wy0, wy1, wx1-.004, wx1+.024, -.002, .012, 'black', .002)
for x in (wx0-.012, cx-.11, cx+.11, wx1+.012):
    for y in (wy0-.010, wy1+.009): cyl((x, y, fz(y)+.008), (x, y+.004, fz(y)+.017), .0065, 'steel', seg=6)
# inside: the perforated work floor, the part's rest, the lamp under the roof
box(CX0+.012, CX1-.012, 1.045, 1.058, B+.012, F-.012, 'steel', .001)
for i in range(11): box(CX0+.06+i*.095, CX0+.075+i*.095, 1.056, 1.0595, B+.05, F-.05, 'dark', 0, fine=False)
box(cx-.13, cx+.13, 1.056, 1.1055, -.06, .175, 'rubber', .006)
box(cx-.30, cx+.30, Y1-.05, Y1-.012, -.10, .0, 'white', .004); box(cx-.27, cx+.27, Y1-.056, Y1-.048, -.085, -.015, 'lampAmber', .001)
box(cx-.30, cx+.30, Y1-.002, Y1+.03, -.12, .01, 'wcGrey', .006); louvre(cx, 1.62, B, .5, .16, 6, '-z')
# the gun on its hose
with part('nozzle'): cyl((.0665+.012, 1.335, M['nozzle']['at'][2]), (.158, 1.495, M['nozzle']['at'][2]), .013, 'steel', fine=False); cyl((.068, 1.322, M['nozzle']['at'][2]), (.084, 1.346, M['nozzle']['at'][2]), .009, 'castIron', seg=10, fine=False); cyl((.125, 1.434, M['nozzle']['at'][2]), (.166, 1.508, M['nozzle']['at'][2]), .020, 'black', seg=12, fine=False)
nz = M['nozzle']['at'][2]; tube([(.164, 1.504, nz), (.21, 1.57, nz-.02), (.24, 1.50, nz-.10), (.22, 1.30, nz-.20), (.12, 1.18, nz-.28), (-.05, 1.14, B+.05), (-.10, 1.14, B-.004)], .019, 'cable', 10, fine=False)
# the side doors: the whole right side opens, two hinges, two catches, its rubber seal; the same at the left, by the vessel
dz0, dz1 = B+.05, F-.05
for x, s in ((CX1, 1), (CX0, -1)):
    u = lambda a, b: (min(x+s*a, x+s*b), max(x+s*a, x+s*b))
    box(*u(-.002, .010), 1.075, 1.485, dz0+.008, dz1-.008, 'rubber', .002); box(*u(.008, .030), 1.07, 1.49, dz0, dz1, 'wcGrey', .008, 2)
    for y in (1.15, 1.41): cyl((x+s*.022, y-.04, dz0-.008), (x+s*.022, y+.04, dz0-.008), .010, 'steel', seg=10, fine=False); box(*u(-.002, .026), y-.03, y+.03, dz0-.034, dz0-.006, 'steel', .002); box(*u(.028, .034), y-.03, y+.03, dz0-.01, dz0+.05, 'steel', .002)
    for y in (1.15, 1.41): box(*u(-.002, .040), y-.016, y+.016, dz1-.02, dz1+.030, 'steel', .003); box(*u(.034, .048), y-.012, y+.05, dz1-.012, dz1+.004, 'black', .003)
# the hopper under the cabinet down to its foot, the suction hose to the reclaimer
hz = (B+F)/2
def funnel(y0, y1, a, b, m):
    p = lambda k, y: [(cx+sx*k[0], y, hz+sz*k[1]) for sx, sz in ((-1,-1),(1,-1),(1,1),(-1,1))]
    bm = bmesh.new(); A = [bm.verts.new(v) for v in p(a, y0)]; Bq = [bm.verts.new(v) for v in p(b, y1)]; bm.faces.new(A); bm.faces.new(Bq)
    for i in range(4): bm.faces.new((A[i], A[(i+1)%4], Bq[(i+1)%4], Bq[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); import machinelib; machinelib._put(bm, m, False)
funnel(.52, Y0+.004, (.07, .07), (.50, .36), 'wcGrey'); box(cx-.51, cx+.51, Y0-.018, Y0+.006, hz-.372, hz+.372, 'dark', .003)
cyl((cx, .44, hz), (cx, .53, hz), .075, 'dark', seg=20); cyl((cx, .43, hz), (cx, .445, hz), .085, 'steel', seg=20); cbox(cx+.09, .485, hz, .04, .03, .03, 'steel', .003)
VX, VZ = -.565, -.27
tube([(cx-.05, .47, hz), (cx-.18, .46, hz-.02), (-.27, .44, -.12), (-.38, .50, .02), (-.52, .95, .02), (-.565, 1.40, .0), (-.565, 1.62, -.06), (-.565, 1.64, -.14)], .042, 'plasticGrey', 14, .05, .03, False)
# the pressure vessel on its feet with gauge, valves and plate; the reclaimer's cyclone over it
for k in range(3): a = k*2.094+.5; box(VX+.11*math.cos(a)-.018, VX+.11*math.cos(a)+.018, 0, .30, VZ+.11*math.sin(a)-.018, VZ+.11*math.sin(a)+.018, 'dark', .003)
lathe([(.0, .17), (.05, .175), (.11, .23), (.140, .30), (.140, .72), (.11, .79), (.05, .83), (.0, .835)], VX, VZ, 'navy', 0, 32); lathe([(.1415, .40), (.1435, .405), (.1435, .425), (.1415, .43)], VX, VZ, 'steel', 0, 32)
cyl((VX, .09, VZ), (VX, .19, VZ), .028, 'steel', seg=12); cbox(VX, .12, VZ+.03, .05, .05, .07, 'brass', .005); tube([(VX, .10, VZ), (VX+.10, .07, VZ+.03), (-.28, .10, VZ), (-.15, .50, B+.03), (-.10, 1.0, B-.018), (-.10, 1.14, B-.004)], .017, 'cable', 10, fine=False)
gauge(VX, .62, VZ+.150, .040); label('gas', VX, .51, VZ+.1445, .075, .075)
cyl((VX, .83, VZ), (VX, .93, VZ), .055, 'steel', seg=20); lathe([(.05, 0), (.05, .01), (.138, .36), (.138, .92), (.144, .925), (.144, .945), (.0, .95)], VX, VZ, 'wcGrey', .92, 32)
cyl((VX, 1.86, VZ), (VX, 1.97, VZ), .062, 'alu', seg=24); tube([(VX, 1.95, VZ), (VX, 2.045, VZ), (VX+.04, 2.06, VZ-.02), (VX+.10, 2.06, VZ-.06), (VX+.16, 2.06, VZ-.12)], .058, 'alu', 16, .04, .03, False); box(-.44, -.05, 1.985, 2.12, B-.01, -.27, 'wcGrey', .010, 2); louvre(-.245, 2.05, -.27, .28, .08, 4); box(-.40, -.09, Y1-.004, 1.99, B+.03, -.30, 'dark', .004)
cyl((VX, 1.62, -.17), (VX, 1.62, -.10), .046, 'steel', seg=18); cbox(VX, 1.30, VZ+.138, .12, .15, .012, 'dark', .003); cbox(VX, 1.30, VZ+.148, .09, .02, .02, 'steel', .003); box(CX0-.16, CX0+.004, 1.52, 1.56, VZ-.02, VZ+.02, 'dark', .003); box(CX0-.05, CX0+.02, .28, .32, VZ-.05, VZ-.01, 'dark', .003)
# the panel at the right of the front: pressure, regulator, light switch; labels; the foot pedal and its hose
box(.485, .635, 1.075, 1.205, F-.002, F+.010, 'dark', .004); gauge(.525, 1.155, F+.022, .028); cyl((.595, 1.155, F+.008), (.595, 1.155, F+.040), .020, 'black', seg=14, bev=.003); button(.525, 1.10, F+.010, 'lampGreen'); button(.595, 1.10, F+.010, 'red')
label('name-bnp', -.20, 1.13, F+.0014, .30, .075); label('mask', .05, 1.13, F+.0014, .075, .075); label('glove', .14, 1.13, F+.0014, .075, .075); label('hand', .23, 1.13, F+.0014, .075, .075); label('plate', .56, 1.03+.38, F+.0014, .10, .065)
px = .30; box(px-.075, px+.075, 0, .018, .335, .505, 'dark', .004); prism([(.35, .018), (.35, .055), (.49, .034), (.49, .018)], px-.05, px+.05, 'black', 'x', .003); [box(px-.045, px+.045, .036+i*.0045, .044+i*.0045, .475-i*.03, .483-i*.03, 'rubber', 0, fine=True) for i in range(4)]
prism([(.335, .012), (.335, .09), (.35, .095), (.42, .105), (.425, .095), (.35, .08), (.348, .012)], px-.06, px+.06, 'yellow', 'x', .002)
tube([(px+.02, .02, .345), (px+.03, .03, .28), (.45, .02, .20), (.58, .05, .22), (CX1-.035, .30, F-.066), (CX1-.035, .90, F-.066), (CX1-.05, 1.03, F-.05)], .008, 'yellow', 8, fine=False)
save('beadblast')
