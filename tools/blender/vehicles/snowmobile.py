# The snowmobile (js/gearmodels.js snowmobileModel).
# blender -b --python tools/blender/vehicles/snowmobile.py  ->  assets/models/vehicles/snowmobile.glb
#
# Sizes (metres; 1.6 units a metre). Reference: Ski-Doo MXZ (BRP model pages, 2023-2026): length
# 2.925 m (129 in track), width 1.211 m, height 1.267 m, ski stance 1.09 m. This model: 2.93 m long,
# 1.21 m wide over the skis, 1.27 m to the top of the windshield, skis 1.09 m apart (centres).
# The drawn model has no moving parts. Its seat (cushion 0.69 m up) moved forward from x -0.375 to -0.2 m with the
# drawn model so the grips are within an adult's reach (0.52 m ahead of the hips, est.; the MXZ's rider triangle
# was not found in what was checked).
# How Kelo-1 mounts it (astride: step_1 on the left board, hpoint on the saddle, foot_L/R on the boards, the grips on
# the handlebar): tools/blender/vehicles/README.md, 'The snowmobile'.
# What it is made of (looks: look.py; shapes est. from pictures of the MXZ): skis with their rails and loops on spindles, double arms and coil shocks,
# the faceted hood with its two lamps, vents and side panels, the bent windshield, the lugged belt on its rails, wheels and drive, tunnel and boards,
# the stitched seat, grab rail, rack, snow flap and exhaust.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

colour('paint_red', 0xdc2626, .3, .3); colour('paint_white', 0xf1f1ee, .2, .35); colour('black', 0x111827, 0, .6); colour('alu', 0x94a3b8, .8, .3); colour('seat', 0x16181c, 0, .75); colour('shock_yellow', 0xeab308, 0, .4)
SAME.pop('alu', None); SAME['frame_dark'] = 'black'; SAME['rubber'] = 'track_rubber'; SAME.pop('track_rubber', None); SAME['steel'] = 'alu'; SAME['seat_passenger'] = 'black'
body = begin(); mat('windshield', 0xb8cfe0, metal=.1, rough=.05, alpha=.35)
R_, W, B, A = 'paint_red', 'paint_white', 'black', 'alu'; U = 1.6; SZ = 1.09/2

# --- Skis: a keeled blade bent up in front, its wear rail, the loop, the spindle in its mount, two arms and a coil shock a side
for s in both():
    T = [(.18, .012, .040), (.30, .010, .060), (.70, .010, .066), (1.08, .012, .066), (1.24, .050, .062), (1.36, .115, .052), (1.44, .205, .036)]
    loft([[(x, y, SZ-w), (x, y+.028, SZ-w), (x, y+.012, SZ-w*.45), (x, y+.012, SZ+w*.45), (x, y+.028, SZ+w), (x, y, SZ+w), (x, y-.006, SZ+w*.3), (x, y-.006, SZ-w*.3)] for x, y, w in T], B)
    look_sweep([Vector((x, y, SZ)) for x, y in ((.26, .012), (.60, .006), (1.05, .007), (1.20, .032))], .006, 'steel', 5)
    rail([(1.10, .035, SZ), (1.22, .16, SZ), (1.36, .25, SZ), (1.44, .215, SZ)], .013, R_, .06, 6)
    prism([(.60, .02), (.92, .02), (.84, .115), (.70, .115)], SZ-.028, SZ+.028, B, b=.008); cyl((.77, .085, SZ-.05), (.77, .085, SZ+.05), .012, A)
    k = lambda y: .78 - .10*(y-.08)/.34; cyl((k(.08), .08, SZ-.005), (k(.43), .43, SZ-.05), .024, A, seg=10); box(k(.24)-.03, k(.24)+.03, .18, .25, SZ-.05, SZ+.01, B, .008); box(k(.40)-.03, k(.40)+.03, .36, .43, SZ-.09, SZ-.02, B, .008)
    for x1 in (.44, .72): cyl((k(.40), .395, SZ-.06), (x1, .45, .24), .013, A, seg=6); cyl((k(.21), .215, SZ-.03), (x1+.02, .31, .20), .014, A, seg=6)
    p, q = Vector((.70, .25, SZ-.10)), Vector((.60, .62, .30)); cyl(p, p.lerp(q, .5), .022, B, seg=8); cyl(p.lerp(q, .45), q, .011, 'chrome', seg=6); cyl(p + Vector((0, 0, -.02)), Vector((.70, .238, SZ-.045)), .012, A, seg=6)
    H_ = [p.lerp(q, .18 + .68*i/30) for i in range(31)]; d = (q-p).normalized(); u = d.orthogonal().normalized(); v = d.cross(u)
    look_sweep([h + (u*math.cos(i*1.05) + v*math.sin(i*1.05))*.034 for i, h in enumerate(H_)], .0065, 'shock_yellow', 4)
    cyl((k(.36)-.02, .36, SZ-.07), (.52, .37, .20), .009, A, seg=6)

# --- The belt with its lugs round the drive, the rail wheels and the back wheel; rails, arms and shocks inside; tunnel, boards, flap
Wh = [(-1.22, .200, .150), (-.02, .092, .040), (.33, .345, .105)]
belt(0, .38, Wh, .015, 'track_rubber'); crawler(0, .37, [(x, y, r+.013) for x, y, r in Wh], .076, None, t=.036, grouser=0, m='track_rubber', gap=.55, chain=0)
for s in both():
    drumwheel(-1.22, .200, .13, .150, .035, B, A, 1, 6, 16); drumwheel(.33, .345, .10, .105, .04, B, A, 1, 5)
    prism([(-1.16, .062), (-.10, .062), (.03, .10), (.06, .15), (-.04, .125), (-1.18, .115)], .105, .130, A, b=.004)
    for x in (-.86, -.50, -.14): drumwheel(x, .118, .155, .062, .03, B, A, 1, 5)
    cyl((-.10, .12, .115), (.12, .40, .22), .014, A, seg=6); cyl((-.86, .12, .115), (-.58, .42, .22), .014, A, seg=6)
    # tunnel side, the board with its grip holes and edge, the toe hold
    box(-1.45, .40, .35, .545, .264, .280, A, 0); box(-1.45, .40, .345, .358, .264, .30, A, 0)
    prism([(-1.0, .275), (.30, .275), (.30, .300), (-1.0, .300)], .278, .500, A, b=0); prism([(-1.0, .27), (.32, .27), (.32, .325), (-1.0, .325)], .494, .515, B, b=.004); prism([(.10, .29), (.34, .29), (.34, .47), (.28, .47)], .30, .50, B, b=.008)
    box(-1.0, .40, .285, .36, .264, .282, A, 0)
    for i in range(9): x = -.94+i*.13; flat([(x-.035, .3015, .36), (x-.035, .3015, .45), (x+.035, .3015, .45), (x+.035, .3015, .36)], 'decal_black'); box(x-.05, x-.044, .299, .311, .33, .48, 'bit_steel', 0)
cyl((-1.22, .200, -.171), (-1.22, .200, .171), .018, A, seg=8); cyl((.33, .345, -.29), (.33, .345, .29), .020, A, seg=8); cyl((-.58, .42, -.27), (-.58, .42, .27), .014, A, seg=6); cyl((.12, .40, -.27), (.12, .40, .27), .014, A, seg=6); cyl((-.30, .12, 0), (-.05, .44, 0), .026, B, seg=8); cyl((-.32, .115, -.12), (-.32, .115, .12), .012, A, seg=6); cyl((-.86, .118, -.198), (-.86, .118, .198), .010, A, seg=6); cyl((-.50, .118, -.198), (-.50, .118, .198), .010, A, seg=6); cyl((-.14, .118, -.198), (-.14, .118, .198), .010, A, seg=6); cyl((-.05, .44, -.27), (-.05, .44, .27), .012, A, seg=6)
box(-1.45, .36, .535, .553, -.280, .280, B, 0); prism([(-1.45, .545), (-1.43, .545), (-1.462, .17), (-1.475, .17)], -.25, .25, 'track_rubber', b=0)
rail([(-1.36, .55, -.26), (-1.46, .56, -.30), (-1.465, .585, .0), (-1.46, .56, .30), (-1.36, .55, .26)], .016, B, .06, 8)
box(-1.455, -1.40, .555, .625, -.13, .13, B, .012)
with wall(-1.455, .592, 0, '-x'): box(-.115, .115, -.022, .022, -.003, .008, 'lamp_red', .004)

# --- The pan below, the hood in facets over it, white side panels with vents, lamps, the grille, the nose loop
pan = lambda x, y0, y1, w0, w1: [(x, y0, -w0), (x, y1, -w1), (x, y1, w1), (x, y0, w0)]
loft([pan(.05, .28, .50, .26, .29), pan(.50, .25, .50, .27, .34), pan(.95, .28, .50, .25, .30), pan(1.20, .40, .54, .13, .20)], B, b=.0)
hd = lambda x, yb, ym, yt, wb, wm, wt: [(x, yb, -wb), (x, ym, -wm), (x, yt-.03, -wt-.05), (x, yt, -wt*.6), (x, yt, wt*.6), (x, yt-.03, wt+.05), (x, ym, wm), (x, yb, wb)]
HD = [hd(.08, .46, .66, .84, .30, .335, .13), hd(.30, .45, .68, .955, .35, .400, .19), hd(.60, .45, .66, .965, .37, .425, .21), hd(.90, .46, .62, .875, .34, .385, .19), hd(1.10, .48, .60, .755, .25, .30, .15), hd(1.235, .52, .57, .635, .14, .17, .09)]
loft(HD, R_, b=.006)
def hp(x, j, o=0):      # a point on the hood: x along it, j the corner of its section (4: the crown's edge, 6: the widest, 7: the bottom)
    a, b = next((a, b) for a, b in zip(HD, HD[1:]) if x <= b[0][0] + 1e-9); t = (x - a[0][0])/(b[0][0] - a[0][0]); i = min(6, int(j)); u = j - i
    q = lambda R: Vector(R[i]).lerp(Vector(R[i+1]), u); p = q(a).lerp(q(b), t); d = Vector(b[i+1]).lerp(Vector(a[i+1]), 1-t) - Vector(b[i]).lerp(Vector(a[i]), 1-t); return p + Vector((0, -d.z, d.y)).normalized()*-o
def patch(xs, js, o, m):
    cells([[hp(x, js[0], -.004)] + [hp(x, j, o) for j in js] + [hp(x, js[-1], -.004)] for x in xs], lambda i, j: m, lambda q: (.2, q.y-.55, q.z)); cells([[hp(x, j, e) for e in (-.004, o)] for x in (xs[0],) for j in js], lambda i, j: m, lambda q: (-1, 0, 0)); cells([[hp(x, j, e) for e in (-.004, o)] for x in (xs[-1],) for j in js], lambda i, j: m, lambda q: (1, 0, 0))
for s in both():
    patch([.14, .30, .60, .90, .98], [6.04, 6.5, 6.98], .010, W); patch([.33, .60, .84], [5.12, 5.5, 5.86], .008, B); patch([.98, 1.10, 1.18], [4.15, 5.0, 5.75], .009, B); patch([1.005, 1.10, 1.155], [4.35, 5.0, 5.5], .016, 'lamp_white')
    q = hp(.36, 6.52)
    with at(q.x, q.y, q.z+.012, ry=-4.8, rx=13): louvre(.26, .075, 4, B)
    q = hp(.75, 6.50)
    with at(q.x, q.y, q.z+.013, ry=7.6, rx=14): text('KELO', .070, 'decal_black', .002)
    rail([(1.13, .47, .20), (1.27, .47, .17), (1.30, .50, .0)], .014, B, .06, 6)
with at(1.19, .595, 0, rz=28): 
    with wall(0, 0, 0, 'x'): box(-.10, .10, -.018, .018, -.01, .006, B, .003)
# the windshield bent round, on its base
Z_ = [-.33, -.27, -.18, -.06, .06, .18, .27, .33]; bw = lambda z: 1 - (abs(z)/.33)**2.4
cells([[(.50 + .20*bw(z) - (.33 + .02*bw(z))*t, .885 + .055*bw(z) + (.18 + .145*bw(z))*t, z*(1-.10*t)) for t in (0, .5, 1)] for z in Z_], lambda i, j: 'windshield', lambda q: (1, .5, q.z*2))
look_sweep([Vector((.50 + .20*bw(z), .885 + .055*bw(z), z)) for z in Z_], .012, B, 5); look_sweep([Vector((.50 + .20*bw(z) - .33 - .02*bw(z), .885 + .055*bw(z) + .18 + .145*bw(z), z*.9)) for z in Z_], .005, B, 4)
for s in both(): cyl((.50, .84, .28), (.505, .895, .325), .010, B, seg=6); cyl((.66, .93, .16), (.655, .955, .17), .010, B, seg=6)
# gauges on their pod, the tank's cap, the steering post, the tether
prism([(.24, .90), (.42, .92), (.46, 1.01), (.40, 1.065), (.30, 1.045)], -.105, .105, B, b=.012)
with at(.348, 1.058, 0, rz=11.3), wall(0, 0, 0, 'y'): box(-.085, .085, -.038, .038, -.004, .004, 'screen', .003); [quad(-.06+i*.045, -.06+i*.045+.02, -.012, .012, .005, 'decal_white') for i in range(3)]
cyl((.29, .84, 0), (.22, 1.01, 0), .024, A, seg=10); lathe([(.045, -.03), (.045, .02), (.036, .028), (0, .028)], B, 'y', .125, .83, 0, 12); lathe([(.016, 0), (.016, .025), (0, .028)], 'knob_red', 'y', .275, .965, .10, 8)
hb = empty('ctl_handlebar', (.22, 1.02, 0))
with on(hb):
    box(-.03, .03, -.035, .02, -.05, .05, A, .008); rail([(0, 0, -.375), (0, 0, -.16), (.0, .012, 0), (0, 0, .16), (0, 0, .375)], .012, A, .06, 8); lathe([(.030, -.07), (.030, .07)], B, 'z', 0, .012, 0, 10)
    for s in both():
        lathe([(.026, .265), (.019, .272), (.019, .285), (.021, .30), (.019, .315), (.021, .33), (.019, .345), (.021, .36), (.019, .375), (.025, .383), (0, .385)], 'track_rubber', seg=10, cap=False)
        loft([[(.085+dx, y, z) for dx, y in ((0, -.045), (.012, -.045), (.012, .055), (0, .055))] for z, dx0 in ((.24, 0), (.33, 0), (.42, 0))], B); rail([(0, .0, .235), (.05, .01, .24), (.088, .01, .27)], .008, B, .02, 5); cyl((.0, 0, .382), (.09, .0, .41), .007, B, seg=5)
    box(-.02, .025, -.02, .02, .215, .25, B, .006); rail([(.012, -.005, .235), (.04, -.010, .24), (.04, -.012, .285)], .007, B, .012, 5)
    box(-.02, .03, -.015, .035, -.25, -.205, B, .006); cyl((.015, .035, -.23), (.015, .06, -.23), .018, B, seg=8); rail([(.022, .015, -.235), (.045, .015, -.25), (.060, .0, -.34), (.058, -.002, -.375)], .006, A, .02, 5)
    hose([(.02, 0, -.21), (.08, -.05, -.12), (.06, -.10, -.03)], .005, B, 4, 3); hose([(.02, -.01, .21), (.08, -.06, .12), (.06, -.10, .03)], .005, B, 4, 3)
for nm, p in (('grip_L', (0, 0, -.33)), ('grip_R', (0, 0, .33)), ('throttle', (.04, -.01, .255)), ('brake', (.06, 0, -.34))): empty('mark_'+nm, p, parent=hb)

# --- The seat: a long stitched cushion, red skirt, the grab strap, the rack behind it; the exhaust under the hood's side
ss = lambda x, w, h, o=0: [(x, .575, -w), (x, h-.055, -w-.005), (x, h-.012, -w+.045), (x, h+o, -.05), (x, h+o, .05), (x, h-.012, w-.045), (x, h-.055, w+.005), (x, .575, w)]
loft([ss(-1.02, .18, .74), ss(-.96, .205, .775), ss(-.82, .215, .765), ss(-.66, .215, .705), ss(-.45, .21, .690), ss(-.10, .185, .690), ss(.06, .14, .725), ss(.10, .115, .765)], 'seat')
loft([[(x, .548, -w), (x, .60, -w), (x, .60, w), (x, .548, w)] for x, w in ((-1.06, .19), (-.90, .225), (-.40, .225), (.09, .16))], R_)
for x in (-.70, -.42, -.16): h = .706 if x == -.70 else .691; look_sweep([Vector((x, y, z)) for y, z in ((h-.05, -.205 if x < -.2 else -.19), (h-.008, -.165), (h, -.05), (h, .05), (h-.008, .165), (h-.05, .205 if x < -.2 else .19))], .0035, 'black', 4)
rail([(-1.0, .60, -.22), (-1.10, .70, -.24), (-1.36, .72, -.22), (-1.36, .72, .22), (-1.10, .70, .24), (-1.0, .60, .22)], .013, B, .06, 6)
for s in both(): cyl((-1.36, .72, .18), (-1.36, .55, .20), .011, B, seg=6); cyl((-1.12, .705, .235), (-1.12, .55, .235), .011, B, seg=6)
for z in (-.11, 0, .11): cyl((-1.10 if z else -1.05, .705 if z else .70, z), (-1.36, .72, z), .008, B, seg=5)
cyl((-1.10, .705, -.235), (-1.10, .705, .235), .010, B, seg=5)
SX, CUSH, BOARD = -.2, .69, .3125
empty('seat', (SX, CUSH-.3/U, 0)); empty('mark_hpoint', (SX-.1, CUSH+.1, 0)); empty('mark_eye', (SX-.03, CUSH+.82, 0))
for z, nm in ((-.4, 'L'), (.4, 'R')): empty('mark_foot_'+nm, (.05, BOARD, z))
empty('mark_step_1', (-.35, BOARD, -.40))
finish('snowmobile')
