# Kelo-1 - the glass studio's hot shop, the Workshop's floor 3 (CC0, own work; shapes est. from how studio equipment is built, no badges): the pot
# furnace, the glory hole, the clamshell annealer, the marver, the gaffer's bench, the pipe warmer, the tool rack, the bins, the safety board, the fume hood. Metres at their real size, the origin their
# spot on the floor. The working parts rest where js/glassstudio.js has them (glassFurnaceModel ... pipeWarmerModel).
#   blender -b -P tools/blender/workshop/machines/glass.py [key ...]
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import machinelib as ml
from machinelib import *

def cave(x0, x1, y0, y1, z0, z1, mat, leave=('z1',)):
    """The inside of a box, seen from within; leave: the sides that are open."""
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; bm = bmesh.new(); V = [bm.verts.new(p) for p in v]; mid = Vector(((x0+x1)/2, (y0+y1)/2, (z0+z1)/2))
    for n, q in (('x0', (0, 1, 3, 2)), ('x1', (4, 6, 7, 5)), ('y0', (0, 4, 5, 1)), ('y1', (2, 3, 7, 6)), ('z0', (0, 2, 6, 4)), ('z1', (1, 5, 7, 3))):
        if n in leave: continue
        f = bm.faces.new([V[i] for i in q]); f.normal_update()
        if f.normal.dot(mid - f.calc_center_median()) < 0: f.normal_flip()
    ml._put(bm, mat, False)
def bore(y, z0, z1, r, mat, seg=32, back=True):
    """The inside of a drum along z, seen from its open end at z1; its back wall at z0."""
    bm = bmesh.new(); A, B = [[bm.verts.new((r*math.cos(2*math.pi*s/seg), y + r*math.sin(2*math.pi*s/seg), z)) for s in range(seg)] for z in (z0, z1)]
    for s in range(seg): bm.faces.new((A[s], B[s], B[(s+1) % seg], A[(s+1) % seg])).normal_update()
    for f in list(bm.faces):
        c = f.calc_center_median()
        if f.normal.dot(Vector((-c.x, y - c.y, 0))) < 0: f.normal_flip()
    if back:
        f = bm.faces.new(A); f.normal_update()
        if f.normal.z < 0: f.normal_flip()
    ml._put(bm, mat, False)
def ring(x, y, z, r, R, d, mat, seg=32, fine=False):
    """A flat ring round an axis along z, from z to z + d."""
    bm = bmesh.new(); rows = [[bm.verts.new((x + a*math.cos(2*math.pi*s/seg), y + a*math.sin(2*math.pi*s/seg), z + b)) for s in range(seg)] for a, b in ((r, 0), (R, 0), (R, d), (r, d))]
    for i in range(4):
        for s in range(seg): bm.faces.new((rows[i][s], rows[i][(s+1) % seg], rows[(i+1) % 4][(s+1) % seg], rows[(i+1) % 4][s]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ml._put(bm, mat, fine)
def angle(p0, p1, u, v, w=.045, t=.005, mat='castIron'):
    """Angle iron from p0 to p1, its two legs along u and v (unit axes)."""
    a, b, u, v = Vector(p0), Vector(p1), Vector(u), Vector(v); o = [(0, 0), (w, 0), (w, t), (t, t), (t, w), (0, w)]; bm = bmesh.new()
    A, B = [[bm.verts.new(q + u*s + v*r) for s, r in o] for q in (a, b)]; bm.faces.new(A); bm.faces.new(B)
    for i in range(6): bm.faces.new((A[i], A[(i+1) % 6], B[(i+1) % 6], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ml._put(bm, mat, False)
def sq(p0, p1, w, mat='castIron', bev=.003):
    """Square tube, along one axis."""
    lo = [min(a, b) - (w/2 if a == b else 0) for a, b in zip(p0, p1)]; hi = [max(a, b) + (w/2 if a == b else 0) for a, b in zip(p0, p1)]
    box(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], mat, bev, fine=False)
def burner(x, y, z, out):
    """A forced-air gas burner on a wall that looks to -z: flange, mixer, the air's elbow to its blower, the spark plug. out: how far back it reaches."""
    cyl((x, y, z+.004), (x, y, z-.012), .075, 'castIron', seg=20)
    for i in range(4): a = math.pi/4 + i*math.pi/2; cyl((x+.06*math.cos(a), y+.06*math.sin(a), z-.010), (x+.06*math.cos(a), y+.06*math.sin(a), z-.020), .008, 'steel', seg=6)
    cyl((x, y, z-.010), (x, y, z-out), .038, 'castIron', seg=16, fine=False); cyl((x+.030, y+.045, z+.002), (x+.048, y+.075, z-.045), .006, 'white', seg=8, fine=False); cyl((x+.046, y+.072, z-.040), (x+.052, y+.082, z-.055), .009, 'black', seg=8, fine=False)
def blower(x, y, z, r=.085, w=.06):
    """A small squirrel-cage blower, its scroll in the plane of x and y, its motor to one side along x."""
    cyl((x, y, z-w/2), (x, y, z+w/2), r, 'blue', seg=24, bev=.004); cyl((x, y, z+w/2-.002), (x, y, z+w/2+.006), r*.5, 'black', seg=16)

# --- the pot furnace: a steel shell round firebrick, the port with its door on an air cylinder, the gas train and the controls ---------------------------
def glassfurnace():
    W, D, T = .70, .585, 1.50; px, y0, y1 = .19, .87, 1.21
    # the frame: angle iron at the corners, bands round it, on four plates
    for sx in (-1, 1):
        for sz in (-1, 1):
            angle((sx*(W+.022), 0, sz*(D+.022)), (sx*(W+.022), T+.03, sz*(D+.022)), (-sx, 0, 0), (0, 0, -sz), .06, .006); cbox(sx*(W-.01), .005, sz*(D-.01), .12, .010, .12, 'castIron', .002)
    for y in (.13, .74, 1.44):
        for sz in (-1, 1): sq((-W-.018, y, sz*(D+.016)), (W+.018, y, sz*(D+.016)), .034) if (sz < 0 or y != .74) else [sq((a, y, D+.016), (b, y, D+.016), .034) for a, b in ((-W-.018, W+.018),)]
        for sx in (-1, 1): sq((sx*(W+.016), y, -D-.018), (sx*(W+.016), y, D+.018), .034)
    # the shell: sheet panels in the frame, the front one cut out round the port
    for sx in (-1, 1):
        for k in (-1, 1): box(min(sx*(W-.02), sx*W), max(sx*(W-.02), sx*W), .10, T, min(k*.003, k*D), max(k*.003, k*D), 'wcGrey', .003)
        for y in (.30, .55, .95, 1.25):
            for z in (-.42, -.14, .14, .42): cyl((sx*(W-.002), y, z), (sx*(W+.004), y, z), .007, 'steel', seg=6)
    box(-W+.01, W-.01, .10, T, -D, -D+.02, 'wcGrey', .003); box(-W+.01, W-.01, .10, .13, -D+.01, D-.01, 'castIron', 0)
    F = [(-W+.01, -.31, .10, T), (.31, W-.01, .10, T), (-.312, .312, .10, .72), (-.312, .312, 1.36, T)]
    for a, b, c, d in F: box(a, b, c, d, D-.02, D, 'wcGrey', .003)
    # the port: a frame of firebrick blocks, a deep mouth, the glow of the pot behind it
    zf = D+.012
    for a, b, c, d in ((-.31, -px, .72, 1.36), (px, .31, .72, 1.36), (-px, px, .72, y0), (-px, px, y1, 1.36)): box(a, b, c, d, .40, zf, 'fireclay', .006)
    for y in (.93, 1.15):
        for s in (-1, 1): box(min(s*px*1.01, s*.305), max(s*px*1.01, s*.305), y-.002, y+.002, zf-.004, zf+.0006, 'dark', 0, fine=True)
    with part('inside'): cave(-.32, .32, .80, 1.30, -.30, .40, 'glow'); lathe([(.204, 0), (0, .001)], 0, .155, 'glow', .943, 28, False)
    # the pot's rim and the glass in it, dark against the glow: the pipe's head dips where js has it (y 0.985, z 0.27)
    box(-px, px, .795, .872, .38, .46, 'fireclay', .004); lathe([(.215, -.12), (.235, .0), (.235, .085), (.205, .085), (.200, .050)], 0, .155, 'powder', .865, 28)
    box(-.05, .05, .76, .80, -.30, .41, 'fireclay', 0); box(-.12, .12, .795, .872, .05, .26, 'fireclay', 0)                                            # (what the pot stands on)
    box(-.36, .36, .690, .722, D-.004, D+.075, 'castIron', .004); box(-.30, .30, .716, .730, D+.004, D+.066, 'fireclay', .003)      # the sill
    for s in (-1, 1): prism([(D-.002, .56), (D+.004, .56), (D+.070, .694), (D-.002, .694)], s*.28-.004, s*.28+.004, 'castIron', 'x', 0)
    # the door in its two rails, on the rod of an air cylinder that hangs from a bridge over it
    for s in (-1, 1):
        angle((s*.312, .72, D+.105), (s*.312, 1.88, D+.105), (-s, 0, 0), (0, 0, -1), .034, .005)
        for y in (.74, 1.38): cbox(s*.300, y, D+.045, .026, .05, .116, 'castIron', .002)
        sq((s*.300, T-.02, D+.040), (s*.300, 1.90, D+.040), .036)                                                       # the posts that carry the bridge
    sq((-.330, 1.90, D+.055), (.330, 1.90, D+.055), .05); cbox(0, 1.90, D+.060, .12, .062, .062, 'castIron', .004)
    cyl((0, 1.925, D+.080), (0, 2.47, D+.080), .026, 'aluAnod', seg=20, fine=False)
    for y in (1.935, 2.46): cbox(0, y, D+.080, .062, .036, .062, 'black', .004)
    for s in (-1, 1): cyl((s*.024, 1.94, D+.080+.024), (s*.024, 2.46, D+.080+.024), .004, 'steel', seg=6, fine=False)
    tube([(.030, 2.46, D+.080), (.09, 2.46, D+.075), (.13, 2.30, D+.05), (.13, 2.0, D+.045), (.20, 1.86, D+.03), (.295, 1.80, D+.022), (.325, 1.70, D+.022), (.40, 1.56, D+.004), (.44, 1.46, D+.036), (.45, 1.33, D+.03)], .005, 'cable', 6, .05, fine=False)
    with part('door'):
        box(-.27, .27, .80, 1.30, D+.068, D+.092, 'steel', .004); box(-.23, .23, .83, 1.27, D+.026, D+.069, 'fireclay', .006)
        for s in (-1, 1):
            box(min(s*.262, s*.300), max(s*.262, s*.300), .82, 1.28, D+.076, D+.084, 'steel', .002)
            for y in (.86, 1.24): cyl((s*.20, y, D+.090), (s*.20, y, D+.100), .012, 'castIron', seg=6, fine=False)
        for y in (.95, 1.15): box(-.255, .255, y-.018, y+.018, D+.090, D+.100, 'castIron', .003)
        cbox(0, 1.292, D+.080, .07, .05, .030, 'castIron', .003); cyl((0, 1.30, D+.080), (0, 1.95, D+.080), .008, 'chrome', seg=12, fine=False)
        cyl((0, 1.045, D+.090), (0, 1.045, D+.108), .030, 'castIron', seg=18); cyl((0, 1.045, D+.106), (0, 1.045, D+.1085), .020, 'amberGlass', seg=16, fine=False)    # the peep hole
    # the top: an insulated lid, the flue with its draught hood
    box(-W-.03, W+.03, T, T+.05, -D-.03, D+.012, 'steel', .008, 2); box(-W+.06, W-.06, T+.045, T+.11, -D+.05, D-.06, 'satinSteel', .02, 2)
    for x in (-.36, .36): tube([(x, T+.10, -.05), (x, T+.15, -.05), (x, T+.15, .05), (x, T+.10, .05)], .009, 'castIron', 8, .03, fine=False)
    cyl((0, T+.10, -.05), (0, T+.32, -.05), .17, 'duct', .125, 28); cyl((0, T+.31, -.05), (0, 2.60, -.05), .12, 'duct', seg=28)
    for y in (T+.33, 2.30): cyl((0, y-.012, -.05), (0, y+.012, -.05), .127, 'steel', seg=28)
    cyl((-.30, T+.09, -.25), (-.30, T+.19, -.25), .010, 'steel', seg=10, fine=False); cbox(-.30, T+.20, -.25, .06, .05, .05, 'castIron', .008, 2)            # the thermocouple and its cable
    tube([(-.32, T+.20, -.25), (-.46, T+.20, -.24), (-.60, T+.12, -.20), (-W-.012, T+.055, -.15), (-W-.036, T, -.10), (-W-.036, 1.40, .10), (-W-.030, 1.33, .30)], .006, 'yellow', 6, .05, fine=False)
    # the back: burner, blower, the gas train down to the floor
    burner(.40, .98, -D, .06); cyl((.40, .98, -D-.05), (.40, .90, -D-.05), .034, 'castIron', seg=16, fine=False); blower(.40, .80, -D-.062, .105, .11); cyl((.29, .80, -D-.062), (.17, .80, -D-.062), .052, 'dark', seg=20, bev=.006)
    cbox(.40, .69, -D-.030, .12, .02, .10, 'castIron', .002)
    tube([(.42, .98, -D-.045), (.50, .98, -D-.055), (.56, .94, -D-.055), (.56, .86, -D-.055)], .015, 'yellow', 10, .03, fine=False); cyl((.56, .88, -D-.055), (.56, .02, -D-.055), .015, 'yellow', seg=12, fine=False)
    for y, m, w in ((.72, 'blue', .075), (.56, 'blue', .075), (.40, 'red', .055)): cbox(.56, y, -D-.055, .055, .07, .055, 'castIron', .006); cbox(.56, y+.052, -D-.055, w*.8, .05, .055, m, .006)
    cyl((.56, .27, -D-.055), (.56, .29, -D-.055), .055, 'castIron', seg=20); lathe([(.054, 0), (.050, .02), (.025, .03)], .56, -D-.055, 'castIron', .288, 20); cyl((.56, 0, -D-.055), (.56, .02, -D-.055), .035, 'castIron', seg=16)
    cbox(.56, .15, -D-.030, .05, .03, .05, 'castIron', .002)
    # the control cabinet at the front, left of the port, in his sight
    cx = -.51; box(cx-.155, cx+.155, 1.02, 1.42, D-.004, D+.10, 'lightGrey', .010, 2); box(cx-.140, cx+.140, 1.035, 1.405, D+.098, D+.106, 'lightGrey', .004)
    box(cx-.115, cx+.115, 1.285, 1.375, D+.104, D+.1095, 'black', .003)
    for i, m in enumerate(('green', 'red', 'black')): button(cx-.075+i*.05, 1.235, D+.106, m, .010)
    keyswitch(cx+.09, 1.235, D+.106); estop(cx+.085, 1.135, D+.104, .016); gauge(cx-.065, 1.125, D+.118, .036); label('hot', cx+.005, 1.10, D+.1068, .06, .06); label('text', cx+.005, 1.165, D+.1068, .07, .045)
    for y in (1.10, 1.34): hinge(cx-.150, y, D+.108, .05)
    tube([(cx, 1.025, D+.04), (cx, .94, D+.035), (cx-.03, .80, D+.036), (cx-.03, .60, D+.022), (cx-.03, .30, D+.022), (cx-.03, .13, D+.022)], .011, 'cable', 8, .05, fine=False)
    label('hot', .50, 1.20, D+.0012, .12, .12); label('gas', .50, 1.05, D+.0012, .10, .10); label('plate', .50, .55, D+.0012, .15, .10); louvre(0, .40, D+.004, .50, .16, 6, 'z', 'wcGrey')

# --- the glory hole: a drum lined with refractory on a welded stand, open to the front -------------------------------------------------------------------
def gloryhole():
    Y = 1.05
    for s in (-1, 1):
        for z in (-.22, .30): sq((s*.33, .012, z), (s*.33, .74, z), .05); cbox(s*.33, .006, z, .11, .012, .11, 'castIron', .002)
        for y in (.16, .72): sq((s*.33, y, -.22), (s*.33, y, .30), .04)
        prism([(s*.355, .72), (s*.355, .80), (s*.30, .885), (s*.215, .72)], -.23, .31, 'castIron', 'z', .003)                 # the saddle the drum lies in
    for z in (-.22, .30): sq((-.33, .16, z), (.33, .16, z), .04); sq((-.33, .72, z), (.33, .72, z), .04)
    for s in (-1, 1): cyl((s*.32, .18, -.245), (-s*.32, .70, -.245), .008, 'castIron', seg=8, fine=False)
    cyl((0, Y, -.40), (0, Y, .49), .405, 'satinSteel', seg=48, cap=False)
    for z in (-.38, -.10, .20, .46): ring(0, Y, z-.016, .400, .418, .032, 'castIron', 48)
    for z in (-.10, .20): cbox(.425, Y+.02, z, .035, .07, .026, 'castIron', .003); cyl((.43, Y-.03, z), (.43, Y+.075, z), .005, 'steel', seg=8, fine=False)     # the bands' clamps
    ring(0, Y, -.408, .0, .404, .012, 'steel', 48); ring(0, Y, .478, .285, .404, .020, 'steel', 48)
    # the mouth: a ring of cast refractory in four pieces, the bore glowing behind it
    ring(0, Y, .455, .192, .300, .072, 'powder', 40); ring(0, Y, .30, .190, .300, .156, 'fireclay', 40)
    for a in (45, 135, 225, 315):
        with at(0, Y, .5268, rz=a): box(.190, .300, -.0015, .0015, -.003, .0006, 'dark', 0, fine=True)
    for a in range(0, 360, 45):
        c, s = math.cos(math.radians(a+22.5)), math.sin(math.radians(a+22.5)); cyl((.345*c, Y+.345*s, .496), (.345*c, Y+.345*s, .506), .010, 'steel', seg=6, fine=False)
        cbox(.308*c, Y+.308*s, .503, .034, .034, .012, 'castIron', .002)
    with part('mouth'): bore(Y, -.30, .40, .215, 'glow', 36)
    # burner, blower and gas at the back
    burner(0, Y, -.408, .055)
    cyl((0, Y, -.452), (0, .90, -.452), .030, 'castIron', seg=16, fine=False); blower(0, .80, -.448, .095, .085); cyl((.09, .80, -.448), (.19, .80, -.448), .045, 'dark', seg=20, bev=.005); box(-.05, .05, .695, .715, -.49, -.22, 'castIron', .002)
    tube([(-.02, Y, -.452), (-.10, Y, -.46), (-.20, Y-.03, -.46), (-.24, .92, -.46)], .013, 'yellow', 10, .03, fine=False); cyl((-.24, .94, -.46), (-.24, .012, -.46), .013, 'yellow', seg=12, fine=False)
    for y, m in ((.80, 'blue'), (.62, 'red')): cbox(-.24, y, -.46, .05, .06, .05, 'castIron', .005); cbox(-.24, y+.045, -.46, .05, .045, .05, m, .005)
    cyl((-.24, 0, -.46), (-.24, .014, -.46), .03, 'castIron', seg=16); box(-.265, -.215, .15, .17, -.48, -.21, 'castIron', .002)
    # the control box on its leg, right of the drum's foot, and the heat shield for his hand on the left
    box(.215, .395, .36, .60, .322, .400, 'lightGrey', .008, 2); box(.225, .385, .37, .59, .398, .405, 'lightGrey', .003); box(.250, .360, .53, .575, .403, .4075, 'black', .002); button(.27, .485, .405, 'green', .009); button(.31, .485, .405, 'red', .009); keyswitch(.35, .485, .405); label('hot', .275, .42, .4056, .05, .05); label('gas', .335, .42, .4056, .05, .05)
    tube([(.33, .365, .36), (.33, .28, .35), (.345, .20, .33), (.335, .165, .10), (.33, .165, -.20), (.25, .18, -.23), (.16, .40, -.25), (.15, .70, -.30), (.15, .762, -.44)], .008, 'cable', 8, .05, fine=False)
    label('plate', 0, .72, .3208, .13, .036)

# --- the annealer: a clamshell kiln, its shelf at table height, the deep lid on gas springs -------------------------------------------------------------
def annealer():
    W, D, S = .80, .45, .8875
    for sx in (-1, 1):
        for sz in (-1, 1): foot(sx*(W-.08), sz*(D-.08), .115, .032)
    box(-W, W, .10, .62, -D+.01, D-.01, 'lightGrey', .010, 2)
    grid(-W+.015, W-.015, .125, .605, D-.006, (.333, .70), (), 'lightGrey', .006, .014)
    box(-W, W, .62, .858, -D, D, 'satinSteel', .008, 2); box(-W+.002, W-.002, .612, .624, -D+.004, D-.004, 'dark', 0)
    # the floor of the chamber: soft brick round the glowing middle, a kiln shelf on posts
    for a, b, c, d in ((-W+.002, W-.002, .30, D-.002), (-W+.002, W-.002, -D+.002, -.30), (-W+.002, -.64, -.30, .30), (.64, W-.002, -.30, .30)): box(a, b, .85, .8855, c, d, 'fireclay', .003)
    with part('inside'):
        cave(-.64, .64, .862, .880, -.30, .30, 'glow', ('y1',))
    for x in (-.50, 0, .50):
        for z in (-.2, .2): cyl((x, .861, z), (x, .873, z), .018, 'powder', seg=12, fine=False)
    for a, b in ((-.60, -.205), (-.197, .197), (.205, .60)): box(a, b, .8725, S, -.26, .26, 'powder', .003)
    for x in (-.52, .52): cyl((x, .90, -D-.010), (x+.09, .90, -D-.010), .012, 'steel', seg=12, fine=False); cbox(x+.045, .862, -D-.006, .08, .06, .012, 'steel', .002, fine=False)
    with part('lid'):
        # (its back slopes, so it clears the wall behind as it swings up)
        out = [(-D, .884), (D, .884), (D, 1.20), (D-.04, 1.24), (-D+.16, 1.24), (-D, 1.00)]; inn = [(-D+.055, .884), (D-.055, .884), (D-.055, 1.185), (-D+.18, 1.185), (-D+.055, .985)]
        for s in (-1, 1): prism(out, s*W, s*(W-.05), 'offWhite', 'x', .004)
        prism([(D-.055, .884), (D, .884), (D, 1.20), (D-.04, 1.24), (-D+.16, 1.24), (-D, 1.00), (-D, .884), (-D+.055, .884), (-D+.055, .985), (-D+.18, 1.185), (D-.055, 1.185)], -W+.049, W-.049, 'offWhite', 'x', .003)
        for s in (-1, 1): box(min(s*(W-.052), s*(W-.075)), max(s*(W-.052), s*(W-.075)), .886, 1.186, -D+.18, D-.055, 'fireclay', 0)
        box(-W+.06, W-.06, .886, 1.186, D-.066, D-.054, 'fireclay', 0); prism([(-D+.054, .886), (-D+.066, .886), (-D+.066, .982), (-D+.185, 1.186), (-D+.17, 1.186), (-D+.054, .986)], -W+.06, W-.06, 'fireclay', 'x', 0)
        for i in range(5):                                                                   # the elements in their grooves in the roof
            z = -.20 + i*.11; box(-W+.075, W-.075, 1.168, 1.187, z-.030, z+.030, 'fireclay', .002); cyl((-W+.08, 1.168, z), (W-.08, 1.168, z), .007, 'copper', seg=8, fine=False)
        box(-W-.004, W+.004, .882, .905, D-.02, D+.004, 'steel', .003)
        for s in (-1, 1): cbox(s*.24, .95, D+.012, .030, .040, .030, 'castIron', .004)
        cyl((-.29, .95, D+.030), (.29, .95, D+.030), .013, 'wood', seg=14, fine=False)
        for s in (-1, 1): cyl((s*.29, .95, D+.030), (s*.31, .95, D+.030), .015, 'steel', seg=14, fine=False)
        for x in (-.475, .565): cbox(x, .915, -D-.003, .08, .045, .010, 'steel', .002, fine=False); cyl((x-.035, .90, -D-.010), (x+.035, .90, -D-.010), .014, 'steel', seg=12, fine=False)
        cyl((-.55, 1.23, .05), (-.55, 1.275, .05), .030, 'fireclay', seg=16, fine=False)               # the vent's plug
        for x in (-.30, .30): cbox(x, 1.035, D+.0005, .10, .012, .004, 'dark', .001)
        label('hot', -.60, 1.04, D+.0012, .10, .10); label('hand', .60, 1.04, D+.0012, .10, .10)
    # the controls: a door in the front, the programmer (its reading is the machine's own), the switch
    x, z = .55, D+.001; box(x-.165, x+.165, .42, .71, z-.004, z+.026, 'dark', .008, 2)
    button(x-.05, .575, z+.026, 'green', .010); button(x, .575, z+.026, 'black', .010); button(x+.05, .575, z+.026, 'black', .010); estop(x+.10, .49, z+.024, .015); keyswitch(x-.10, .49, z+.026); label('volt', x, .49, z+.0268, .055, .055)
    louvre(-.38, .36, D+.001, .50, .15, 6, 'z', 'lightGrey'); handle(-.10, .36, D, .12, 'y', .03, .007, 'steel'); label('plate', .19, .30, D+.0014, .14, .09)
    for y in (.20, .52): hinge(.265, y, D+.006, .06)
    tube([(.62, .425, z+.010), (.64, .33, z+.012), (.66, .20, z+.010), (.66, .13, D-.01), (.66, .108, D-.10)], .009, 'cable', 8, .04, fine=False)

# --- the marver: a ground steel slab on a welded stand, optic moulds and wet paper on its shelf ------------------------------------------------------------
def marver():
    W, D = .60, .30
    box(-W, W, .845, .88, -D, D, 'groundSteel', .004, 2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            sq((sx*.51, .035, sz*.22), (sx*.51, .80, sz*.22), .05); cyl((sx*.51, 0, sz*.22), (sx*.51, .012, sz*.22), .04, 'castIron', seg=18); cyl((sx*.51, .010, sz*.22), (sx*.51, .05, sz*.22), .011, 'steel', seg=8, fine=False); cyl((sx*.51, .022, sz*.22), (sx*.51, .034, sz*.22), .020, 'steel', seg=6, fine=False)
            prism([(sx*.49, .80), (sx*.40, .80), (sx*.49, .70)], sz*.22-.004, sz*.22+.004, 'castIron', 'z', 0)
    for s in (-1, 1):
        sq((-.535, .82, s*.22), (.535, .82, s*.22), .05); sq((s*.51, .82, -.22), (s*.51, .82, .22), .05); sq((-.51, .24, s*.22), (.51, .24, s*.22), .035); sq((s*.51, .24, -.22), (s*.51, .24, .22), .035)
    box(-.52, .52, .2575, .264, -.235, .235, 'steel', .001)
    def optic(x, z, r, h, n):                                                          # a ribbed optic mould: a bronze cup with its ribs outside, on a wooden foot
        cyl((x, .262, z), (x, .288, z), r*1.5, 'wood', seg=20, bev=.004); lathe([(r*.80, 0), (r, h), (r*.78, h), (r*.55, .02)], x, z, 'brass', .287, 24)
        for i in range(n): a = 2*math.pi*i/n; cyl((x+r*.80*math.cos(a), .288, z+r*.80*math.sin(a)), (x+r*math.cos(a), .286+h, z+r*math.sin(a)), r*.09, 'brass', seg=6, fine=False)
    optic(-.32, .04, .065, .15, 12); optic(-.12, -.06, .050, .12, 10)
    for i in range(3): box(.12, .42, .263+i*.012, .276+i*.012, -.10+i*.006, .12-i*.004, 'paper', .004, fine=False)                                # the newspaper pads
    lathe([(.075, 0), (.085, .16), (.081, .16), (.072, .008)], .30, -.165, 'steel', .263, 24); cyl((.30, .39, -.165), (.30, .395, -.165), .080, 'resin', seg=24)
    label('hot', 0, .823, .2456, .040, .040)

# --- the gaffer's bench: the seat between two long arms, the tool shelf at his right hand, the shield --------------------------------------------------------
def glassbench():
    # the arms: flat bar on square tube, a stop at each end
    for z in (-.30, .30):
        sq((-.78, .705, z), (.78, .705, z), .05); box(-.80, .80, .729, .750, z-.034, z+.034, 'satinSteel', .003)
        for x in (-.793, .793): cbox(x, .765, z, .012, .045, .066, 'castIron', .002)
        for x in (-.66, .72): sq((x, .010, z), (x, .69, z), .045); cbox(x, .005, z, .09, .010, .075, 'castIron', .002)
        sq((-.66, .30, z), (.72, .30, z), .035)
        prism([(.70, .50), (.70, .54), (.53, .685), (.49, .685)], z-.012, z+.012, 'castIron', 'z', 0)
    for x in (-.66, .72): sq((x, .30, -.30), (x, .30, .30), .035)
    # the seat: three thick planks on two bearers, worn round at the edges
    for x in (-.42, .02): sq((x, .525, -.30), (x, .525, .30), .035); [sq((x, .53, s*.30), (x, .70, s*.30), .035) for s in (-1, 1)]
    for i in range(3): box(-.45, .05, .541, .60, -.225+i*.152, -.079+i*.152, 'wood', .010, 2)
    for x in (-.42, .02):
        for i in range(3): cyl((x, .598, -.152+i*.152), (x, .6015, -.152+i*.152), .010, 'steel', seg=10)
    # the tool shelf: a board on a bracket, the tools he does not carry (jacks, paddle and block have their rack)
    box(-.94, -.47, .565, .59, -.16, .16, 'bench', .005, 2); [sq((-.93, .548, s*.12), (-.44, .548, s*.12), .034) for s in (-1, 1)]; sq((-.66, .548, -.30), (-.66, .548, .30), .034)
    for s in (-1, 1): box(-.94, -.47, .588, .605, s*.152-.007, s*.152+.007, 'bench', .002)
    def shears(x, z, ry):
        with at(x, .5935, z, ry=ry):
            for s in (-1, 1):
                with at(0, 0, 0, ry=s*7): box(-.005, .13, 0, .006, -.012, .012, 'steel', .001, fine=False); tube([(0, .003, 0), (-.05, .004, s*.014), (-.11, .004, s*.030), (-.15, .004, s*.020), (-.15, .004, -s*.004), (-.10, .004, -s*.006), (-.05, .004, s*.002)], .005, 'castIron', 6, .02, fine=False)
            cyl((0, -.003, 0), (0, .012, 0), .009, 'brass', seg=12, fine=False)
    shears(-.70, .085, 8); shears(-.69, -.10, -6)
    for s in (-1, 1):                                                                 # tweezers
        with at(-.70, .594, 0, ry=s*3): box(-.13, .12, -.005, .003, s*.004-.004+s*.004, s*.004+.004+s*.004, 'steel', .001, fine=False)
    cbox(-.832, .594, 0, .014, .012, .030, 'steel', .002, fine=False)
    lathe([(.040, 0), (.044, .022), (.036, .040), (.018, .046)], -.885, -.085, 'wax', .589, 20); lathe([(.045, 0), (.050, .075), (.047, .075), (.042, .006)], -.885, .085, 'steel', .589, 22); cyl((-.885, .650, .085), (-.885, .653, .085), .046, 'resin', seg=20)
    box(-.585, -.49, .589, .600, -.06, .06, 'paper', .003, fine=False)
    # the shield at the hot end: two sheets with air between, on its own foot
    for z in (-.24, .24): sq((.925, .30, z), (.925, 1.17, z), .030); sq((.72, .30, z), (.925, .30, z), .035); sq((.925, .010, z), (.925, .30, z), .030); cbox(.920, .005, z, .06, .010, .07, 'castIron', .002)
    box(.940, .950, .33, 1.20, -.325, .325, 'alu', .003); box(.902, .910, .36, 1.18, -.310, .310, 'alu', .003); [cyl((.905, y, z), (.945, y, z), .008, 'steel', seg=8, fine=False) for y in (.42, 1.12) for z in (-.24, .24)]
    box(.900, .952, 1.176, 1.20, -.325, .325, 'alu', .004)

# --- the pipe warmer: an insulated trough over a ribbon burner, the pipes' heads in it, their ends on a notched rail --------------------------------------
def pipewarmer():
    W, z0, z1 = .25, -.65, -.05
    for sx in (-1, 1):
        for sz in (z0+.04, z1-.04): sq((sx*(W-.025), .012, sz), (sx*(W-.025), .40, sz), .04); cbox(sx*(W-.025), .006, sz, .08, .012, .08, 'castIron', .002)
        sq((sx*(W-.025), .12, z0+.04), (sx*(W-.025), .12, .60), .035); sq((sx*(W-.025), .012, .60), (sx*(W-.025), .745, .60), .035); cbox(sx*(W-.025), .006, .60, .08, .012, .08, 'castIron', .002)
        box(min(sx*W, sx*(W-.05)), max(sx*W, sx*(W-.05)), .38, .755, z0, z1, 'anthracite', .008, 2)
        box(min(sx*(W-.004), sx*(W-.062)), max(sx*(W-.004), sx*(W-.062)), .75, .772, z0+.004, z1-.004, 'fireclay', .003)
    box(-W, W, .38, .42, z0, z1, 'anthracite', .006); box(-W+.04, W-.04, .40, .755, z0, z0+.05, 'anthracite', .006); box(-W+.04, W-.04, .40, .755, z1-.05, z1, 'anthracite', .006)
    # soft brick at both ends, notched for four pipes (their undersides 0.79 up)
    for a, b in ((z0+.004, z0+.062), (z1-.062, z1-.004)):
        box(-W+.055, W-.055, .70, .7895, a, b, 'fireclay', .002)
        for x in (-.2, -.1, 0, .1, .2): cbox(x*.96, .797, (a+b)/2, .030, .020, b-a, 'fireclay', .003)
    with part('burner'): cave(-W+.064, W-.064, .66, .765, z0+.064, z1-.064, 'glow', ('y1',))
    for x in (-.09, 0, .09): cyl((x, .690, z0+.055), (x, .690, z1-.055), .014, 'castIron', seg=12, fine=False)
    # the rail in front, the pipes' ends on it (the first two are the blowpipe and the punty he works with: js/glassstudio.js)
    box(-W, W, .738, .765, .582, .618, 'castIron', .003)
    for x in (-.2, -.1, 0, .1, .2): prism([(x-.030, .762), (x+.030, .762), (x+.012, .802), (x-.012, .802)], .594, .606, 'steel', 'z', 0)
    for x in (-.15, -.05, .05, .15): cbox(x, .7755, .600, .046, .0275, .010, 'steel', 0, fine=False)
    for x, r in ((.05, .0095), (.15, .0075)):
        cyl((x, .80, -.57), (x, .80, .65), r, 'steel', seg=12, fine=False); cyl((x, .80, -.572), (x, .80, -.53), r*1.5, 'castIron', seg=12, fine=False); cyl((x, .80, .36), (x, .80, .55), .016, 'wood', seg=12, fine=False); cyl((x, .80, .64), (x, .80, .652), r*1.35, 'brass', seg=12, fine=False)
        cyl((x, .787, z1-.03), (x, .791, z1-.03), .012, 'fireclay', seg=8, fine=False)
    # gas in at the front, its valve, the pilot's peep hole
    cyl((.12, .56, z1-.004), (.12, .56, z1+.05), .012, 'yellow', seg=10, fine=False); cbox(.12, .56, z1+.035, .034, .034, .034, 'brass', .004); cyl((.12, .575, z1+.035), (.12, .600, z1+.035), .008, 'steel', seg=8, fine=False); cbox(.135, .602, z1+.035, .07, .010, .016, 'red', .003, fine=False)
    tube([(.12, .56, z1+.05), (.12, .555, z1+.085), (.12, .50, z1+.10), (.13, .30, z1+.10), (.18, .15, z1+.09), (.215, .13, z1+.08)], .010, 'yellow', 8, .04, fine=False)
    louvre(-.07, .52, z1+.001, .22, .11, 5); label('hot', -.17, .68, z1+.0012, .08, .08); label('gas', .19, .68, z1+.0012, .07, .07); ring(0, .67, z1-.002, .011, .022, .010, 'steel', 18)

# --- the tool rack: a pegboard on two posts, the tools on their hooks, the block bucket on its stool -------------------------------------------------------
def glasstools():
    for s in (-1, 1): sq((s*.48, .010, -.18), (s*.48, 1.30, -.18), .04); box(min(s*.44, s*.52), max(s*.44, s*.52), 0, .012, -.20, -.02, 'castIron', .002); prism([(-.165, .012), (-.04, .012), (-.165, .15)], s*.48-.004, s*.48+.004, 'castIron', 'x', 0)
    sq((-.48, .24, -.18), (.48, .24, -.18), .03); box(-.50, .50, .30, 1.20, -.162, -.144, 'mdf', .002)
    frame(-.50, .50, .30, 1.20, -.164, -.138, .022, 'bench', .002)
    for x in range(-4, 5):
        for y in range(4, 12): cbox(x*.10, y*.10+.005, -.1440, .007, .007, .0012, 'dark', 0, fine=True)
    for i in range(6):                                                                    # a hook to each tool (the first two carry the jacks and the paddle he works with)
        x = -.4 + i*.16; tube([(x, 1.012, -.146), (x, 1.008, -.09), (x, 1.004, -.055), (x, 1.020, -.046)], .004, 'steel', 6, .02, fine=False); cbox(x, 1.012, -.142, .022, .030, .005, 'steel', .001, fine=False)
    def bows(x, blade, spread, w):                                                       # shears hung by their bows
        for s in (-1, 1):
            tube([(x+s*.004, .84, -.085), (x+s*spread, .90, -.085), (x+s*spread*1.1, .96, -.085), (x+s*.012, 1.006, -.085), (x, .985, -.085), (x+s*.006, .90, -.085), (x+s*.002, .84, -.085)], .005, 'castIron', 6, .02, fine=False)
            with at(x, .84, -.085, rz=s*4): prism([(-w, .02), (w, .02), (w*.5, -blade), (0, -blade)], s*.003-.003, s*.003+.003, 'steel', 'z', 0)
        cyl((x, .84, -.094), (x, .84, -.076), .010, 'brass', seg=12, fine=False)
    bows(-.08, .15, .030, .013); bows(.24, .10, .036, .022)
    for s in (-1, 1): prism([(.08+s*.003, 1.0), (.08+s*.010, .98), (.08+s*.016, .74), (.08+s*.003, .66), (.08+s*.001, .67), (.08+s*.010, .76)], -.092, -.080, 'steel', 'z', 0)      # tweezers, their bend up
    cyl((.08, 1.0, -.092), (.08, 1.0, -.080), .012, 'steel', seg=14, fine=False); cbox(.08, 1.004, -.070, .010, .006, .04, 'steel', .001, fine=False)
    # the hand torch, its hose down to the cylinder's tap by the post
    cyl((.40, .80, -.085), (.40, .93, -.085), .017, 'brass', seg=16, fine=False); cyl((.40, .93, -.085), (.40, .985, -.085), .006, 'brass', seg=8, fine=False); tube([(.40, .98, -.085), (.40, 1.01, -.080), (.40, 1.03, -.060), (.40, 1.028, -.04)], .006, 'copper', 8, .02, fine=False); cyl((.40, 1.030, -.045), (.40, 1.018, -.015), .013, 'castIron', seg=14, fine=False)
    cyl((.382, .90, -.085), (.366, .90, -.085), .010, 'red', seg=12, fine=False); tube([(.40, .805, -.085), (.40, .70, -.09), (.43, .55, -.10), (.44, .40, -.12), (.46, .26, -.15)], .007, 'red', 8, .04, fine=False)
    # the shelf with the wet newspaper
    box(.11, .49, 1.085, 1.100, -.15, .09, 'steel', .003); [prism([(-.145, 1.086), (.07, 1.086), (-.145, .99)], x-.003, x+.003, 'castIron', 'x', 0) for x in (.13, .47)]
    for i in range(4): box(.155+i*.005, .445-i*.004, 1.099+i*.018, 1.118+i*.018, -.11+i*.004, .070-i*.003, 'paper', .005, fine=False)
    # the bucket on its stool: a galvanised pail, the blocks in the water
    for sx in (-1, 1):
        for sz in (-1, 1): sq((.3+sx*.13, 0, .05+sz*.13), (.3+sx*.13, .39, .05+sz*.13), .026)
        sq((.3+sx*.13, .12, -.08), (.3+sx*.13, .12, .18), .020)
    sq((.17, .12, .05), (.43, .12, .05), .020); box(.14, .46, .385, .405, -.11, .21, 'steel', .004)
    lathe([(.135, 0), (.140, .012), (.172, .335), (.180, .345), (.180, .355), (.166, .350), (.134, .015), (0, .014)], .3, .05, 'duct', .404, 32)
    for y, r in ((.10, .152), (.22, .163)): lathe([(r-.004, -.006), (r+.004, 0), (r-.004, .006)], .3, .05, 'duct', .404+y, 32)
    cyl((.3, .720, .05), (.3, .728, .05), .168, 'resin', seg=32)
    for s in (-1, 1): cbox(.3+s*.180, .735, .05, .012, .040, .030, 'castIron', .003)
    tube([(.483, .735, .05), (.470, .72, .12), (.40, .70, .215), (.30, .69, .236), (.20, .70, .215), (.130, .72, .12), (.117, .735, .05)], .004, 'steel', 6, .03, fine=False)
    cyl((.205, .425, .10), (.225, .90, .125), .011, 'wood', seg=10, fine=False); lathe([(.030, 0), (.038, .05), (.030, .055), (.020, .02)], .206, .10, 'bench', .419, 16)

# --- the bins: three on one low trolley: cullet, frit, colour rod ------------------------------------------------------------------------------------------
def glassbins():
    import random; R = random.Random(5)
    box(-.80, .80, .085, .105, -.215, .215, 'castIron', .003)
    for x in (-.70, .70):
        for z in (-.15, .15): caster(x, z, .030, z > 0, top=.088)
    for i, (m, chips) in enumerate((('glass', None), ('red', 1), ('blue', 2))):
        x = -.55 + i*.55; X0, X1 = x-.25, x+.25
        for a, b, c, d in ((X0, X0+.012, -.21, .21), (X1-.012, X1, -.21, .21), (X0+.01, X1-.01, -.21, -.198), (X0+.01, X1-.01, .198, .21)): box(a, b, .10, .50, c, d, 'lightGrey', .004)
        box(X0+.01, X1-.01, .10, .115, -.20, .20, 'lightGrey', 0); frame(X0-.004, X1+.004, .488, .506, .204, .220, .008, 'aluAnod', .002)
        for a, b, c, d in ((X0-.006, X0+.016, -.216, .216), (X1-.016, X1+.006, -.216, .216), (X0, X1, -.216, -.194)): box(a, b, .492, .508, c, d, 'aluAnod', .003)
        for s in (-1, 1): box(x+s*.12-.004, x+s*.12+.004, .13, .24, .209, .213, 'dark', .001)
        handle(x, .19, .210, .16, 'x', .030, .006, 'black')
        # the lid stands open against the back, the wall behind it
        cyl((X0+.03, .505, -.212), (X1-.03, .505, -.212), .007, 'steel', seg=10, fine=False); box(X0+.004, X1-.004, .505, .665, -.224, -.212, 'lightGrey', .004); box(x-.06, x+.06, .640, .662, -.214, -.200, 'dark', .003)
        if i == 2:                                                                         # the colour rods stand in tubes, sorted
            box(X0+.012, X1-.012, .40, .412, -.198, .198, 'dark', 0)
            for a in range(6):
                for b in range(5):
                    p = (x-.19+a*.076, -.15+b*.075); c = ('blue', 'red', 'green', 'yellow', 'orange', 'teal')[a]; h = .52 + R.random()*.10
                    cyl((p[0], .41, p[1]), (p[0]+R.uniform(-.012, .012), h, p[1]+R.uniform(-.010, .010)), .011, c, seg=8, fine=False)
        else:
            box(X0+.012, X1-.012, .40, .415, -.198, .198, m if chips else 'powder', 0)
            for q in range(70 if i == 0 else 46):                                            # broken glass; the frit in open jars
                if i == 1: break
                px, pz = R.uniform(X0+.045, X1-.045), R.uniform(-.165, .165); t = R.uniform(.018, .040)
                with at(px, .416+R.uniform(0, .010), pz, rx=R.uniform(-60, 60), ry=R.uniform(0, 180), rz=R.uniform(-50, 50)): prism([(-t, -t*.6), (t*.9, -t*.4), (t*.3, t)], -t*.35, t*.35, ('resin', 'glass', 'resin', 'teal')[q % 4], 'z', 0, fine=False)
            if i == 1:
                for a in range(4):
                    for b in range(3):
                        c = ('red', 'orange', 'yellow', 'green', 'teal', 'blue', 'white', 'navy', 'red', 'copper', 'green', 'orange')[a*3+b]; px, pz = x-.165+a*.11, -.12+b*.12
                        cyl((px, .413, pz), (px, .490, pz), .044, c, seg=16); lathe([(.046, 0), (.048, .012), (.048, .100), (.045, .104), (.045, .012)], px, pz, 'glass', .412, 16)

# --- the safety board: extinguisher, gas meter, what he puts on, first aid, on one steel board on two posts by the wall --------------------------------------
def glasssafety():
    B = -.070
    for x in (-.44, .50): sq((x, .008, -.085), (x, 1.44, -.085), .016); cbox(x, .004, -.045, .08, .008, .09, 'castIron', .002)
    box(-.50, .56, .42, 1.42, -.078, B, 'lightGrey', .003); frame(-.50, .56, .42, 1.42, -.079, B+.006, .014, 'aluAnod', .002)
    # the extinguisher in its bracket
    for y in (.50, .72): cbox(-.32, y, B+.012, .06, .03, .028, 'castIron', .003); ringy(-.32, y, .012, .073, .078, .018, 'castIron')
    lathe([(.060, 0), (.070, .010), (.072, .04), (.072, .40), (.060, .44), (.030, .465), (.020, .47), (.020, .485)], -.32, .012, 'red', .40, 28)
    cyl((-.32, .880, .012), (-.32, .915, .012), .018, 'brass', seg=14, fine=False); prism([(-.345, .905), (-.215, .925), (-.215, .937), (-.345, .925)], .002, .022, 'black', 'z', .002); prism([(-.345, .925), (-.205, .968), (-.205, .980), (-.345, .945)], .002, .022, 'black', 'z', .002); cyl((-.300, .935, .012), (-.300, .915, .012), .006, 'yellow', seg=8, fine=False)
    gauge(-.345, .902, .038, .014); tube([(-.338, .892, .012), (-.40, .885, .030), (-.415, .78, .045), (-.405, .62, .055), (-.396, .54, .050)], .009, 'rubber', 8, .03, fine=False); cyl((-.397, .56, .051), (-.394, .47, .046), .013, 'black', .018, 12, fine=False); quad(-.32, .66, .0845, .07, .10, 'label:text')
    # the gas: up out of the floor, the shut-off, the regulator, the meter
    gx = .10; cyl((gx-.07, 0, .005), (gx-.07, 1.06, .005), .016, 'yellow', seg=12, fine=False); cyl((gx-.07, .0, .005), (gx-.07, .016, .005), .035, 'castIron', seg=16)
    cbox(gx-.07, .60, .005, .050, .055, .050, 'brass', .006); cyl((gx-.07, .60, .028), (gx-.07, .60, .046), .008, 'steel', seg=8, fine=False); cbox(gx-.03, .60, .046, .11, .018, .008, 'red', .003, fine=False)
    cbox(gx-.07, .80, .005, .06, .05, .05, 'castIron', .006); cyl((gx-.07, .80, .028), (gx-.07, .80, .052), .046, 'aluAnod', seg=24, bev=.004); cyl((gx-.07, .80, .050), (gx-.07, .80, .072), .018, 'aluAnod', seg=14)
    for y in (.48, .70, .92): cbox(gx-.07, y, -.035, .044, .020, .075, 'steel', .002)
    for s in (-1, 1): cyl((gx+s*.07, 1.035, .005), (gx+s*.07, 1.085, .005), .024, 'castIron', seg=14)
    cyl((gx+.07, 1.05, .005), (gx+.07, .98, .005), .016, 'yellow', seg=12, fine=False); tube([(gx+.07, .985, .005), (gx+.075, .955, -.005), (gx+.115, .945, -.015), (.50, .945, -.020), (.535, .97, -.020), (.538, 1.05, -.020), (.538, 1.40, -.020)], .014, 'yellow', 10, .03, fine=False); cbox(.538, 1.30, -.045, .044, .020, .055, 'steel', .002)
    box(gx-.125, gx+.125, 1.075, 1.36, -.066, .050, 'white', .020, 3); box(gx-.090, gx+.090, 1.235, 1.325, .046, .054, 'black', .004)
    for i in range(6): box(gx-.066+i*.022, gx-.047+i*.022, 1.272, 1.306, .053, .0552, 'white' if i < 4 else 'red', 0, fine=False)
    gauge(gx-.045, 1.165, .058, .034); label('gas', gx+.050, 1.165, .0506, .065, .065); label('plate', gx, 1.105, .0506, .10, .035)
    # the glasses on their peg
    for x in (.33,): cyl((x, 1.315, B-.004), (x, 1.325, .010), .007, 'steel', seg=8, fine=False); cyl((x, 1.325, .006), (x, 1.326, .012), .012, 'steel', seg=12, fine=False)
    for s in (-1, 1):                                                                    # didymium glasses, their rose panes, hung by the bridge
        ring(.33+s*.032, 1.290, -.012, .021, .026, .006, 'black', 20); cyl((.33+s*.032, 1.290, -.010), (.33+s*.032, 1.290, -.007), .0225, 'amberGlass', seg=20, fine=False); tube([(.33+s*.058, 1.294, -.008), (.33+s*.060, 1.290, -.040), (.33+s*.055, 1.270, -.066)], .003, 'black', 6, .02, fine=False)
    tube([(.33-.012, 1.300, -.009), (.33, 1.312, -.009), (.33+.012, 1.300, -.009)], .004, 'black', 6, .01, fine=False)
    # his long aramid gloves, the pair he wears at the furnace (assets/models/items/heat-gloves.glb), each by its loop, limp from its own weight: a left and a right, thumbs apart, the one with its fingers fallen further forward
    for x in (-.365, -.165): cyl((x, 1.362, B-.004), (x, 1.366, .004), .0045, 'steel', seg=10, fine=False); cyl((x, 1.366, .003), (x, 1.380, .009), .0045, 'steel', seg=10, fine=False); ball(x, 1.381, .009, .0062, 'steel', fine=False); cyl((x, 1.362, B), (x, 1.362, B+.003), .013, 'steel', seg=16, fine=False)
    hung(1, -.365, 1.334, -.026, True, .50, -4, .007, .6); hung(-1, -.165, 1.330, -.028, True, .22, 5, .009, 2.1)
    # first aid
    box(.30, .52, .55, .73, B-.002, .010, 'green', .012, 2); box(.298, .522, .637, .643, B, .0115, 'dark', 0); cbox(.41, .643, .012, .05, .022, .010, 'steel', .002, fine=False); cbox(.41, .690, .0105, .060, .018, .002, 'white', 0, fine=False); cbox(.41, .690, .0105, .018, .060, .002, 'white', 0, fine=False)
def hung(side, x, y, z, palm, curl, lean, slack, seed):
    """One glove of the pair he wears, by a loop of webbing at the middle of its hem (x, y, z): curl: how far its fingers have fallen (rad), lean: degrees out of
    the plumb, slack: how deep the folds of the empty cuff are."""
    import json, struct
    b = open(os.path.join(ml.HERE, '..', '..', '..', '..', 'assets', 'models', 'items', 'heat-gloves.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+n]); D = b[28+n:]
    def read(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3}[a['type']]; f, w = {5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}[a['componentType']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        q = struct.unpack_from('<%d%s' % (a['count']*c, f), D, o); return [q[k:k+c] for k in range(0, len(q), c)] if c > 1 else q
    L0, L1, X0 = .182, -.103, .126/1.6; mid = .015; turn = 1 if palm else -1
    def fall(p, inner=0, out=0):
        u, w, v = p[0] - side*X0, p[1] - mid, (L0 - p[2])/(L0 - L1); c = max(0, 1 - v/.62)                      # across, thick, 0 at the hem to 1 at the fingertips; c: how much cuff
        half = .0735 - .034*min(1, v/.62); k = max(-1, min(1, u/half)); d = v*(L0 - L1)
        fold = slack*c**.7*(math.cos(k*math.pi*1.1 + seed) + .3*math.sin(k*math.pi*2.0 + seed*2.3)) + .0035*math.sin(v*34 + seed + k*1.3)*max(0, 1 - abs(v - .60)/.16)
        d += .024*c**1.5*k*k*(1 + .35*math.sin(seed)*k); u *= 1 - .30*c**1.3; w = w*(.62 if c else .80) + (out - inner)*(1 if w > 0 else -1) + fold; u *= 1 + out*12
        # each finger by itself from where they part (they fan out), then all of the hand toward the palm, the more the nearer the tip
        gap = .0106 + .12*max(0, d - .222); near = (abs(u) - gap)/.0052; w *= 1 - .93*math.exp(-near*near)*max(0, min(1, (d - .216)/.020))      # (the crease between two fingers, from the knuckles down)
        if d > .222 and abs(u) < .045: u += math.copysign(.0034*min(1, (d - .222)/.025), abs(u) - gap)*(1 if u > 0 else -1)*max(0, 1 - abs(near)/3)
        q = max(0, d - .250); f = 0 if abs(u) < .0106 + .12*max(0, d - .234) else math.copysign(1, u)
        if q and abs(u) < .045: a = (.10 + .75*(.5 + .5*math.sin(seed*1.7 + f*2.1)))*min(1, q/.022)*curl**.5; w, d = w*math.cos(a) - q*math.sin(a/2), d - q + q*math.cos(a/2) - w*math.sin(a)
        r = max(0, d - .150); a = curl*min(1, r/.13)
        if r: w, d = w*math.cos(a) - r*math.sin(a/2), d - r + r*math.cos(a/2) - w*math.sin(a)
        u += .010*math.sin(seed)*max(0, (d - .10)/.18)**2
        l = math.radians(lean)*min(1, d/.20); u, d = u*math.cos(l) + d*math.sin(l), d*math.cos(l) - u*math.sin(l)*.6
        return (x + u*turn, y - d, z - w*turn)
    for node in J['nodes']:
        if 'mesh' not in node: continue
        for q in J['meshes'][node['mesh']]['primitives']:
            P = read(q['attributes']['POSITION']); I = read(q['indices']); kind = J['materials'][q['material']]['name']
            for inner in ((0, .0022) if kind == 'cuff' else (0,)):
                bm = bmesh.new(); V = {}
                for t in range(0, len(I), 3):
                    T = [P[i] for i in I[t:t+3]]
                    if (sum(p[0] for p in T) > 0) != (side > 0): continue
                    if kind == 'hide':                                                       # (open between the fingers)
                        S = [abs(p[0] - side*X0) - .0106 - .12*(L0 - p[2] - .222) for p in T]
                        if min(L0 - p[2] for p in T) > .2375 and min(S) < .0004 and max(S) > -.0004: continue
                    f = [V.setdefault(tuple(round(a, 5) for a in p), None) or V.__setitem__(tuple(round(a, 5) for a in p), bm.verts.new(fall(p, inner, .0014 if kind == 'welt' else 0))) or V[tuple(round(a, 5) for a in p)] for p in T]
                    if len(set(f)) == 3 and not bm.faces.get(f): bm.faces.new(f if not inner else f[::-1])
                ml._put(bm, 'webbing' if kind == 'welt' else 'aramid', False)
    top = y + .0375; tube([(x-.010, y-.016, z-.008), (x-.009, y+.012, z-.004), (x-.005, top-.004, z+.002), (x, top, z+.004), (x+.005, top-.004, z+.002), (x+.009, y+.012, z-.004), (x+.010, y-.016, z-.008)], .0032, 'webbing', 8, .008, fine=False)

def ringy(x, y, z, r, R, h, mat, seg=28):
    """A band round an upright cylinder."""
    lathe([(r, -h/2), (R, -h/2), (R, h/2), (r, h/2), (r, -h/2)], x, z, mat, y, seg, False)

# --- the hood over the hot end: a folded canopy, its filters and lights, the duct up through the roof; it hangs from four rods -------------------------------
def fumehood():
    X, Z0, Z1 = 1.30, -.70, .90
    box(-X, X, 2.60, 2.78, Z1-.012, Z1, 'alu', .003); box(-X, X, 2.60, 2.78, Z0, Z0+.012, 'alu', .003); [box(min(s*X, s*(X-.012)), max(s*X, s*(X-.012)), 2.60, 2.78, Z0, Z1, 'alu', .003) for s in (-1, 1)]
    bm = bmesh.new(); A = [bm.verts.new(p) for p in ((-X, 2.775, Z0), (X, 2.775, Z0), (X, 2.775, Z1), (-X, 2.775, Z1))]; B = [bm.verts.new(p) for p in ((-.34, 3.12, -.62), (.34, 3.12, -.62), (.34, 3.12, .02), (-.34, 3.12, .02))]
    for i in range(4): bm.faces.new((A[i], A[(i+1) % 4], B[(i+1) % 4], B[i]))
    bm.faces.new(A); bm.faces.new(B); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ml._put(bm, 'alu', False)
    for a, b, c, d in ((-X-.012, X+.012, Z1-.004, Z1+.014), (-X-.012, X+.012, Z0-.014, Z0+.004), (-X-.012, -X+.004, Z0, Z1), (X-.004, X+.012, Z0, Z1)): box(a, b, 2.592, 2.622, c, d, 'steel', .004)
    box(-X+.01, X-.01, 2.70, 2.712, Z0+.01, Z1-.01, 'castIron', 0)
    for i in range(4):                                                                     # baffle filters in their rails
        x = -.93 + i*.62; box(x-.295, x+.295, 2.672, 2.702, -.45, .45, 'steel', .004)
        for q in range(9): box(x-.262+q*.0655-.018, x-.262+q*.0655+.018, 2.660, 2.674, -.42, .42, 'aluAnod', 0, fine=False)
    for s in (-1, 1): box(-X+.02, X-.02, 2.655, 2.70, s*.475-.012, s*.475+.012, 'steel', .002)
    for s in (-1, 1): box(s*.80-.27, s*.80+.27, 2.645, 2.704, .62, .78, 'steel', .005); box(s*.80-.25, s*.80+.25, 2.640, 2.647, .635, .765, 'lampAmber', .002)
    box(-.30, .30, 3.10, 4.00, -.60, 0, 'duct', .006)
    for y in (3.13, 3.56, 3.985): box(-.325, .325, y-.015, y+.015, -.625, .025, 'steel', .003)
    for y in (3.35, 3.77):
        for z in (0,): prism([(-.28, y-.18), (.28, y-.18), (0, y)], z-.002, z+.004, 'duct', 'z', 0)
    for sx in (-1, 1):
        for sz in (Z0+.10, Z1-.10): cbox(sx*(X-.06), 2.79, sz, .05, .04, .05, 'castIron', .003); cyl((sx*(X-.06), 2.80, sz), (sx*(X-.06), 4.00, sz), .006, 'steel', seg=8, fine=False)
    for s in (-1, 1): box(s*(X-.06)-.02 if s > 0 else -X+.04, X-.04 if s > 0 else -X+.08, 2.760, 2.778, Z0+.01, Z1-.01, 'castIron', .002)

ALL = dict(glassfurnace=glassfurnace, gloryhole=gloryhole, annealer=annealer, marver=marver, glassbench=glassbench, pipewarmer=pipewarmer, glasstools=glasstools, glassbins=glassbins, glasssafety=glasssafety, fumehood=fumehood)
ask = [a for a in sys.argv if a in ALL] or list(ALL)
for k in ask: ml._parts.clear(); ALL[k](); ml.save(k)
