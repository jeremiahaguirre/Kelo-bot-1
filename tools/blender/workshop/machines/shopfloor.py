# Kelo-1 - five machines of the Workshop's floors 1 and 2 (CC0, own work; no maker's picture could be opened from here: shapes est. from how such
# machines are built, no badges): the support-removal waterjet, the welding robot's cell (DED), the paper printer (LOM), the metal band saw, the laser cutter.
# Metres at their real size, the origin their spot on the floor; at that size in the game but for the laser cutter (js/machinelooks.js ML_FIT).
# The working parts rest where js/machinemodels.js has them (waterjetBoothModel, dedCellModel, lomPrinterModel, bandsawModel, laserCutterModel).
#   blender -b -P tools/blender/workshop/machines/shopfloor.py [key ...]
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import machinelib as ml
from machinelib import *

def ring(x, y, z, r, R, d, mat, seg=28, ry=0):
    """A flat ring round an axis along z."""
    with at(x, y, z, ry=ry):
        bm = bmesh.new(); rows = [[bm.verts.new((a*math.cos(2*math.pi*s/seg), a*math.sin(2*math.pi*s/seg), b)) for s in range(seg)] for a, b in ((r, 0), (R, 0), (R, d), (r, d))]
        for i in range(4):
            for s in range(seg): bm.faces.new((rows[i][s], rows[i][(s+1) % seg], rows[(i+1) % 4][(s+1) % seg], rows[(i+1) % 4][s]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ml._put(bm, mat, False)

# --- the waterjet: a stainless cabinet, the pump below, gloves in the window -----------------------------------------------------------------------
def waterjet():
    W, D = .4, .3
    for sx in (-1, 1):
        for sz in (-1, 1): foot(sx*(W-.05), sz*(D-.05), .06, .026)
    box(-W, W, .05, .35, -D, D, 'lightGrey', .008, 2)
    grid(-W+.012, W-.012, .07, .335, D+.004, (.62,), (), 'lightGrey', .006, .012)
    louvre(-.145, .13, D+.010, .34, .08, 5); handle(.02, .26, D+.010, .09, 'y', .03, .007, 'steel')
    for y in (.12, .28): hinge(-W+.03, y, D+.014, .05)
    gauge(.17, .285, D+.022, .036); gauge(.29, .285, D+.022, .036); button(.17, .205, D+.010, 'green'); button(.225, .205, D+.010, 'red'); estop(.30, .20, D+.008, .017)
    label('text', .17, .125, D+.0108, .10, .08); label('glove', .27, .125, D+.0108, .05, .05); label('volt', .335, .125, D+.0108, .05, .05)
    LOW = -.25                                                                    # (lower than a grown man's: his shoulder is 1.04 m up)
    with at(0, LOW, 0):
      # the tub: its sloping floor, the chamber's grating at 0.86
      prism([(-W, .60), (W, .60), (W, .87), (-W, .87)], -D, -D+.012, 'steel', 'z', 0); prism([(-W, .60), (W, .60), (W, .87), (-W, .87)], D-.012, D, 'steel', 'z', 0)
      for s in (-1, 1): box(min(s*W, s*(W-.012)), max(s*W, s*(W-.012)), .60, .87, -D+.01, D-.01, 'steel', 0)
      box(-W, W, .59, .605, -D, D, 'steel', .002); box(-W-.006, W+.006, .862, .876, -D-.006, D+.006, 'steel', .003)
      box(-W+.012, W-.012, .80, .806, -D+.012, D-.012, 'castIron', 0)
      for i in range(15): box(-W+.03+i*.053, -W+.036+i*.053, .846, .862, -D+.012, D-.012, 'steel', 0, fine=False)
      for z in (-.18, 0, .18): box(-W+.012, W-.012, .848, .860, z-.003, z+.003, 'steel', 0, fine=False)
      # the window box
      for sx in (-1, 1):
          for sz in (-1, 1): cbox(sx*(W-.014), 1.10, sz*(D-.014), .028, .46, .028, 'steel', .003)
          box(min(sx*(W-.010), sx*(W-.004)), max(sx*(W-.010), sx*(W-.004)), .874, 1.33, -D+.026, D-.026, 'glass', 0)
      box(-W+.026, W-.026, .874, 1.33, -D+.002, -D+.012, 'steel', 0)
      for x in (-.2, .2): hinge(x, 1.342, -D-.012, .07); box(x-.02, x+.02, 1.29, 1.342, -D-.012, -D+.004, 'steel', .001)
      # hose from the pump up the back into the lid, the lance on its end
      tube([(.33, .55, -D+.01), (.33, .56, -D-.03), (.34, .9, -D-.035), (.32, 1.10, -D-.035), (.20, 1.22, -D-.05), (.04, 1.29, -D-.045), (0, 1.29, -D-.02), (0, 1.29, -D+.01)], .010, 'cable', 8, .04, fine=False)
      cyl((0, 1.29, -D-.012), (0, 1.29, -D+.02), .020, 'black', seg=16, fine=False); tube([(0, 1.29, -D+.01), (0, 1.29, -.10), (0, 1.305, -.03), (0, 1.300, 0), (0, 1.28, 0)], .009, 'steel', 8, .02, fine=False)
      with part('nozzle'):
          cyl((0, 1.19, 0), (0, 1.30, 0), .0065, 'steel', seg=10, fine=False); cyl((0, 1.245, 0), (0, 1.30, 0), .015, 'black', seg=14, fine=False); cyl((0, 1.165, 0), (0, 1.195, 0), .010, 'brass', .012, 12, fine=False); cyl((0, 1.156, 0), (0, 1.167, 0), .005, 'steel', seg=8, fine=False); box(-.004, .022, 1.262, 1.268, -.006, .006, 'red', .001, fine=False)
      with part('doorLeaf'):                                                         # the hood: lid and front pane in one, on hinges along the back edge
        box(-W-.01, W+.01, 1.330, 1.36, -D-.01, D+.012, 'lightGrey', .008, 2); box(-.24, .24, 1.318, 1.331, -.22, -.17, 'offWhite', .003); box(-.25, .25, 1.322, 1.331, -.23, -.16, 'dark', .002)
        box(-W+.002, W-.002, .884, 1.332, D+.0005, D+.0065, 'glass', 0); box(-W+.002, W-.002, .880, .904, D-.0005, D+.012, 'steel', .003)
        for s in (-1, 1): box(min(s*(W-.002), s*(W-.024)), max(s*(W-.002), s*(W-.024)), .884, 1.332, D-.0003, D+.010, 'steel', .003)
        handle(0, .893, D+.010, .16, 'x', .03, .007, 'black')
        for s in (-1, 1):                                                            # the ports in the front pane, the long gloves hanging in
            ring(s*.18, 1.025, D+.001, .052, .078, .034, 'steel'); ring(s*.18, 1.025, D+.024, .050, .060, .014, 'black')
            with part('gloves'), at(s*.18, 1.025, D+.004): cyl((0, 0, .01), (0, -.03, -.10), .056, 'rubber', .048, 18); cyl((0, -.03, -.10), (s*-.02, -.13, -.17), .048, 'rubber', .038, 16); ball(s*-.02, -.145, -.18, .042, 'rubber', 1.1, 12)
            for q in range(6): cyl((s*.18+.069*math.cos(q*math.pi/3), 1.025+.069*math.sin(q*math.pi/3), D+.033), (s*.18+.069*math.cos(q*math.pi/3), 1.025+.069*math.sin(q*math.pi/3), D+.038), .0045, 'black', seg=6)
    # the foot switch on its cable
    prism([(.33, 0), (.47, 0), (.47, .014), (.35, .030), (.33, .030)], .10, .24, 'black', 'x', .003); cyl((.105, .026, .36), (.235, .026, .36), .008, 'steel', seg=10, fine=False)
    with part('pedal'): prism([(.350, .032), (.468, .030), (.468, .038), (.350, .042)], .112, .228, 'yellow', 'x', .002)
    tube([(.17, .02, .34), (.17, .012, .30), (.20, .03, .27), (.24, .10, .285)], .006, 'cable', fine=False)

def rail(x0, x1, y0, y1, z0, z1, mat='black'):
    """A thin bar whose ends lie in another part: its four long sides only."""
    d = (x1-x0, y1-y0, z1-z0); k = d.index(max(d)); i, j = [q for q in (0, 1, 2) if q != k]; lo, hi = (x0, y0, z0), (x1, y1, z1)
    bm = bmesh.new(); V = []
    for e in (lo[k], hi[k]):
        for a, b in ((lo[i], lo[j]), (hi[i], lo[j]), (hi[i], hi[j]), (lo[i], hi[j])):
            p = [0, 0, 0]; p[k] = e; p[i] = a; p[j] = b; V.append(bm.verts.new(p))
    for s in range(4): bm.faces.new((V[s], V[(s+1) % 4], V[4+(s+1) % 4], V[4+s]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    c = Vector(((x0+x1)/2, (y0+y1)/2, (z0+z1)/2))
    for f in bm.faces:
        if (f.calc_center_median() - c).dot(f.normal) < 0: f.normal_flip()
    ml._put(bm, mat, False)

# --- the welding robot's cell ----------------------------------------------------------------------------------------------------------------------
def ded():
    F = .95
    for (x, z) in ((-F, -F), (F, -F), (-F, F), (F, F), (0, -F), (-F, 0), (F, 0)):
        box(x-.03, x+.03, 0, 1.62, z-.03, z+.03, 'yellow', .004); box(x-.075, x+.075, 0, .010, z-(.075 if z > .9 else .055), z+(.032 if z > .9 else .055), 'dark', .002)
        for sx in (-1, 1): cyl((x+sx*.055, .008, z), (x+sx*.055, .022, z), .009, 'steel', seg=6, fine=False)
        cbox(x, 1.622, z, .062, .008, .062, 'black', .002)
    def panel(a, b, z, side):                                                      # a mesh panel between two posts
        def bar(u0, u1, y0, y1, t):
            if side: rail(z-t, z+t, y0, y1, u0, u1)
            else: rail(u0, u1, y0, y1, z-t, z+t)
        for u in (a, b-.02): bar(u, u+.02, .12, 1.58, .010)
        for y in (.12, 1.56): bar(a, b, y, y+.02, .010)
        n = round((b-a)/.058)
        for i in range(1, n): bar(a+(b-a)*i/n-.0016, a+(b-a)*i/n+.0016, .125, 1.575, .002)
        for i in range(1, 9): bar(a+.005, b-.005, .12+i*.162, .1235+i*.162, .0035)
    for a, b in ((-F+.03, -.03), (.03, F-.03)): panel(a, b, -F, False); panel(a, b, -F, True); panel(a, b, F, True)
    for s in (-1, 1):                                                               # the light curtain at the open front
        box(s*.905-.022, s*.905+.022, .02, 1.42, F-.052, F-.008, 'yellow', .004); box(min(s*.8825, s*.8845), max(s*.8825, s*.8845), .10, 1.36, F-.042, F-.018, 'black', 0); box(min(s*.8815, s*.8828), max(s*.8815, s*.8828), .12, 1.34, F-.033, F-.027, 'lampRed', 0, fine=False)
    quad(0, .003, .86, 1.76, .07, 'label:strip', 'y')
    label('hot', -.95, 1.42, F+.0312, .055, .055); label('volt', .95, 1.42, F+.0312, .055, .055)
    # the positioner: a cradle that tilts, the turntable on it
    box(.10, .60, 0, .03, 0, .40, 'dark', .004); 
    for s in (-1, 1): prism([(.06, .03), (.34, .03), (.27, .40), (.13, .40)], .35+s*.245-.03, .35+s*.245+.03, 'orange', 'x', .008, 2); cyl((.35+s*.205, .36, .2), (.35+s*.285, .36, .2), .055, 'dark', seg=24, bev=.004)
    box(.35-.215, .35+.215, .325, .385, .10, .30, 'orange', .010, 2); cyl((.35, .38, .2), (.35, .47, .2), .16, 'orange', .13, 32, bev=.004); cyl((.35, .47, .2), (.35, .502, .2), .10, 'dark', seg=28)
    cbox(.35, .27, .2, .13, .11, .13, 'black', .010, 2); tube([(.35, .22, .14), (.35, .10, .06), (.30, .035, -.02), (.10, .02, -.12)], .010, 'cable', fine=False)
    with part('table'):
        cyl((.35, .50, .2), (.35, .54, .2), .26, 'millIron', seg=48, bev=.003)
        for i in range(4):
            with at(.35, 0, .2, ry=45*i): box(-.25, .25, .5396, .5404, -.006, .006, 'dark', 0, fine=False)
        cyl((.35, .53, .2), (.35, .5408, .2), .03, 'dark', seg=20, fine=False)
    # the robot: base, turret, upper arm, forearm, hand with the torch
    bx, bz = -.4, -.35
    box(bx-.22, bx+.22, 0, .03, bz-.22, bz+.22, 'dark', .004); 
    for sx in (-1, 1):
        for sz in (-1, 1): cyl((bx+sx*.18, .028, bz+sz*.18), (bx+sx*.18, .045, bz+sz*.18), .014, 'steel', seg=6, fine=False)
    lathe([(.17, 0), (.17, .05), (.145, .08), (.14, .19), (.155, .21), (.155, .245)], bx, bz, 'orange', .03, 32); box(bx-.23, bx-.12, .05, .16, bz-.07, bz+.07, 'black', .006, 2)
    with part('turret'):
        lathe([(.15, 0), (.15, .03), (.12, .07), (.11, .16)], bx, bz, 'orange', .245, 32)
        for s in (-1, 1): prism([(bx-.10, .30), (bx+.10, .30), (bx+.075, .47), (bx+.03, .52), (bx-.03, .52), (bx-.075, .47)], bz+s*.085-.022, bz+s*.085+.022, 'orange', 'z', .008, 2)
        cyl((bx, .44, bz-.107), (bx, .44, bz-.19), .062, 'black', .055, 24, bev=.004); cyl((bx-.09, .33, bz), (bx-.09, .45, bz), .05, 'black', .045, 20, bev=.004)
        cyl((bx, .44, bz+.105), (bx, .44, bz+.118), .06, 'dark', seg=28)
    with part('shoulder'):
        cyl((bx, .44, bz-.062), (bx, .44, bz+.062), .088, 'orange', seg=32, bev=.006)
        prism([(bx-.07, .46), (bx+.07, .46), (bx+.052, 1.03), (bx-.052, 1.03)], bz-.045, bz+.045, 'orange', 'z', .014, 3); prism([(bx-.035, .56), (bx+.035, .56), (bx+.024, .94), (bx-.024, .94)], bz+.040, bz+.0475, 'dark', 'z', .004)
        tube([(bx-.05, .40, bz-.06), (bx-.095, .55, bz-.055), (bx-.085, .80, bz-.05), (bx-.07, 1.00, bz-.06)], .018, 'cable', 8, .03, ribs=.020, fine=False)
        for y in (.62, .86): cbox(bx-.07, y, bz-.045, .06, .025, .05, 'black', .004)
    with part('elbow'):
        cyl((bx, 1.06, bz-.075), (bx, 1.06, bz+.075), .078, 'orange', seg=30, bev=.006); cyl((bx, 1.06, bz-.073), (bx, 1.06, bz-.15), .048, 'black', .043, 22, bev=.004)
        box(bx-.115, bx+.05, 1.01, 1.11, bz-.045, bz+.045, 'orange', .016, 3); cyl((bx-.17, 1.06, bz), (bx-.11, 1.06, bz), .036, 'black', seg=20, bev=.004)
        cyl((bx+.04, 1.06, bz), (bx+.44, 1.06, bz), .052, 'orange', .040, 28); cyl((bx+.15, 1.06, bz), (bx+.165, 1.06, bz), .053, 'dark', seg=28)
        for s in (-1, 1): box(bx+.41, bx+.545, 1.022, 1.098, bz+s*.044-.010, bz+s*.044+.010, 'orange', .008, 2)
        tube([(bx-.06, 1.13, bz-.05), (bx+.10, 1.165, bz-.03), (bx+.30, 1.15, bz-.01), (bx+.44, 1.13, bz)], .015, 'cable', 8, .03, ribs=.018, fine=False); cbox(bx+.02, 1.125, bz-.03, .05, .04, .05, 'black', .004); cbox(bx+.36, 1.12, bz, .03, .06, .05, 'black', .004)
    with part('wrist'):
        wx = bx+.5; cyl((wx, 1.06, bz-.036), (wx, 1.06, bz+.036), .036, 'dark', seg=24, bev=.003); cyl((wx, 1.03, bz), (wx, .99, bz), .032, 'aluAnod', seg=24, fine=False)
        tube([(bx+.44, 1.13, bz), (bx+.50, 1.14, bz), (bx+.545, 1.10, bz), (bx+.545, 1.00, bz), (bx+.515, .97, bz)], .012, 'cable', 8, .02, fine=False)
    with part('torch'):
        cyl((wx, .995, bz), (wx, .955, bz), .036, 'black', seg=24, bev=.003); cbox(wx, .945, bz, .075, .035, .05, 'aluAnod', .004)
        cyl((wx, .93, bz), (wx, .86, bz), .018, 'black', seg=18, fine=False); cyl((wx, .862, bz), (wx, .80, bz), .015, 'copper', .012, 20, fine=False); cyl((wx, .81, bz), (wx, .785, bz), .004, 'brass', seg=8, fine=False)
        cbox(wx+.045, .905, bz, .03, .06, .035, 'dark', .003); cyl((wx+.045, .876, bz), (wx+.045, .872, bz), .010, 'glass', seg=14, fine=False)
    # wire feeder with its reel, the gas bottle chained to the post
    box(-.80, -.50, .06, .34, .43, .68, 'blue', .010, 2); 
    for x in (-.76, -.54):
        for z in (.47, .64): caster(x, z, .024, False, top=.064)
    louvre(-.65, .16, .682, .20, .09, 6); box(-.76, -.60, .25, .32, .679, .683, 'black', .001); button(-.55, .285, .683, 'green', .009); cyl((-.65, .33, .56), (-.65, .345, .56), .02, 'black', fine=False)
    for z in (.515, .605): prism([(-.68, .335), (-.62, .335), (-.635, .47), (-.665, .47)], z-.004, z+.004, 'dark', 'z', .001)
    cyl((-.65, .455, .50), (-.65, .455, .62), .012, 'steel', seg=12, fine=False); cyl((-.65, .455, .525), (-.65, .455, .595), .095, 'copper', seg=36); 
    for z in (.520, .598): cyl((-.65, .455, z-.003), (-.65, .455, z+.003), .125, 'black', seg=36)
    tube([(-.58, .30, .43), (-.52, .33, .30), (-.50, .22, .0), (-.52, .16, -.22), (-.585, .12, -.33)], .015, 'cable', 10, .03, fine=False)
    bottle(-.78, .82, 'argon', .085, 1.12, .012); box(-.90, -.70, 0, .014, .72, .92, 'dark', .003); gauge(-.745, 1.21, .845, .026); cyl((-.78, 1.165, .82), (-.735, 1.195, .835), .010, 'brass', fine=False)
    box(-.93, -.78, .76, .785, .735, .745, 'steel', 0, fine=False); box(-.93, -.86, .76, .785, .80, .81, 'steel', 0, fine=False); tube([(-.74, 1.19, .82), (-.70, 1.10, .76), (-.68, .7, .70), (-.68, .30, .682)], .007, 'rubber', fine=False)
    # the controller beside the cell, its door to the front (its cable under the fence to the robot's base); the panel at the front post
    cx, cz = 1.225, .60                                                            # (its middle across, its front)
    box(cx-.175, cx+.175, .06, 1.10, cz-.50, cz, 'lightGrey', .010, 2); box(cx-.165, cx+.165, 0, .065, cz-.49, cz-.01, 'dark', .004); box(cx-.155, cx+.155, .10, 1.06, cz-.002, cz+.007, 'lightGrey', .004); louvre(cx, .24, cz+.007, .20, .16, 8); handle(cx+.12, .62, cz+.007, .12, 'y', .03, .007, 'black')
    for i, m in enumerate(('green', 'red', 'yellow')): button(cx-.11+i*.05, .96, cz+.007, m, .010)
    label('volt', cx+.09, .95, cz+.0074, .07, .07)
    for y in (.2, .95): hinge(cx-.145, y, cz+.009, .06)
    tube([(cx-.165, .045, .22), (1.00, .03, .10), (.80, .025, -.18), (.2, .025, -.38), (-.15, .035, -.35), (-.22, .05, -.35)], .022, 'cable', 10, .05, fine=False)
    box(.78, .82, 0, 1.12, .950, .980, 'dark', .003); box(.72, .88, 0, .010, .88, .985, 'dark', .002)
    with at(.8, 1.22, .985, rx=-12): screen(.17, .12, .012, .03)
    with at(.8, 1.07, .985): box(-.04, .04, -.05, .05, -.012, .002, 'dark', .003); estop(0, 0, 0, .017)
    tower(.95, 1.622, -.95, 1.90)

# --- the paper printer on its cabinet -------------------------------------------------------------------------------------------------------------
def lom():
    H = .60                                                                       # (its cabinet lower than a grown man's: his shoulder is 1.04 m up)
    for sx in (-1, 1):
        for sz in (-1, 1): caster(sx*.40, sz*.27, .035, sz > 0, top=.088)
    box(-.45, .45, .085, H-.02, -.325, .325, 'anthracite', .010, 2); box(-.455, .455, H-.022, H+.004, -.33, .33, 'dark', .005)
    for s, a, b in ((-1, -.44, -.004), (1, .004, .44)):
        box(a, b, .10, .405, .322, .334, 'anthracite', .005); handle(s*-.05*-1, .32, .334, .10, 'y', .028, .006, 'steel')
        for y in (.15, .35): hinge(a+.012 if s < 0 else b-.055, y, .336, .05)
    box(-.44, .44, .418, .565, .322, .334, 'anthracite', .005); handle(0, .49, .334, .22, 'x', .028, .006, 'steel'); label('text', .33, .50, .3345, .12, .08)
    # the machine: its bed box, the glass hood on a frame, the lid
    box(-.35, .35, H+.012, H+.29, -.25, .25, 'offWhite', .016, 3); box(-.345, .345, H, H+.014, -.245, .245, 'dark', .004)
    for (a, b, c, d) in ((-.35, .35, .215, .25), (-.35, .35, -.25, -.215), (-.35, -.30, -.216, .216), (.30, .35, -.216, .216)): box(a, b, H+.285, H+.326, c, d, 'offWhite', .005)
    box(-.302, .302, H+.284, H+.320, -.218, .218, 'dark', .001)                         # the build plate's well
    for sx in (-1, 1):
        for sz in (-1, 1): cbox(sx*.337, H+.435, sz*.237, .022, .23, .022, 'offWhite', .003)
        box(min(sx*.340, sx*.345), max(sx*.340, sx*.345), H+.324, H+.55, -.228, .228, 'glass', 0)
    box(-.327, .327, H+.324, H+.55, -.245, -.240, 'glass', 0)
    with part('doorLeaf'):                                                         # the hood: lid and front pane in one, on hinges at the back
        box(-.36, .36, H+.550, H+.585, -.26, .26, 'offWhite', .010, 3); box(-.324, .324, H+.332, H+.552, .240, .245, 'glass', 0)
        box(-.324, .324, H+.3275, H+.350, .236, .250, 'offWhite', .003); handle(0, H+.339, .250, .20, 'x', .025, .006, 'black')
    for x in (-.25, .25): hinge(x, H+.555, -.262, .05); box(x-.018, x+.018, H+.50, H+.555, -.262, -.246, 'offWhite', .001)
    grid(-.335, .02, H+.05, H+.24, .2505, (), (), 'offWhite', .006, .008); louvre(-.16, H+.145, .2545, .26, .10, 7)
    with at(.22, H+.20, .2525): screen(.14, .09, .010, .010)
    button(.13, H+.075, .250, 'green'); button(.18, H+.075, .250, 'red'); keyswitch(.30, H+.075, .250); label('hand', .24, H+.075, .2506, .05, .05)
    # rails, and what runs on them
    for z in (-.222, .222): box(-.33, .33, H+.472, H+.488, z-.008, z+.008, 'groundSteel', .001, fine=False)
    with part('gantry'):
        box(-.022, .022, H+.482, H+.510, -.225, .225, 'dark', .003); box(-.026, -.020, H+.486, H+.500, -.20, .20, 'groundSteel', .001, fine=False)
        for z in (-.215, .215): cbox(0, H+.490, z, .07, .026, .026, 'black', .003)
    with part('knife'):
        cbox(0, H+.468, 0, .055, .062, .05, 'orange', .006, 2); cyl((0, H+.44, 0), (0, H+.405, 0), .008, 'steel', seg=12, fine=False); cyl((0, H+.406, 0), (0, H+.382, 0), .005, 'groundSteel', .0012, 8, fine=False); cbox(.012, H+.505, .0, .03, .02, .03, 'black', .003)
    with part('sheet'): box(-.25, .25, H+.3195, H+.3235, -.18, .18, 'paper', 0)
    # the paper on its reel at the left, over a guide roller into the slot
    for z in (-.265, .265): prism([(-.47, H+.30), (-.34, H+.30), (-.34, H+.36), (-.40, H+.455), (-.44, H+.455), (-.47, H+.40)], z-.006, z+.006, 'dark', 'z', .003)
    for z in (-.262, .262): box(-.36, -.335, H+.29, H+.33, min(z, z*.93), max(z, z*.93), 'dark', .001, fine=False)
    cyl((-.42, H+.42, -.275), (-.42, H+.42, .275), .010, 'steel', seg=12, fine=False)
    with part('roll'):
        cyl((-.42, H+.42, -.245), (-.42, H+.42, .245), .070, 'paper', seg=36, bev=.001)
        for z in (-.2475, .2475): cyl((-.42, H+.42, z-.004), (-.42, H+.42, z+.004), .022, 'mdf', seg=20, fine=False); ring(-.42, H+.42, z-.0008 if z < 0 else z-.0012, .040, .042, .002, 'mdf', 32); ring(-.42, H+.42, z-.0008 if z < 0 else z-.0012, .056, .058, .002, 'mdf', 32)
    box(-.405, -.30, H+.3495, H+.3505, -.18, .18, 'paper', 0); cyl((-.365, H+.341, -.262), (-.365, H+.341, .262), .009, 'steel', seg=12, fine=False)

# --- the metal band saw -----------------------------------------------------------------------------------------------------------------------------
def bandsaw():
    # the stand: folded legs, a tray for the swarf, two wheels to roll it
    for sx in (-1, 1):
        for sz in (-1, 1): prism([(sx*.41, .012), (sx*.35, .012), (sx*.33, .56), (sx*.40, .56)], sz*.17-.018, sz*.17+.018, 'dark', 'z', .003); cbox(sx*.38, .006, sz*.17, .08, .012, .06, 'rubber', .002)
        box(sx*.375-.015, sx*.375+.015, .16, .20, -.16, .16, 'dark', .002)
    box(-.37, .37, .165, .18, -.165, .165, 'dark', .002); frame_tray(-.37, .37, .178, .215, -.165, .165)
    box(-.42, .42, .54, .60, -.19, .19, 'blue', .008, 2); box(-.40, .42, .598, .632, -.175, .175, 'castIron', .004)
    for z0, z1 in ((-.175, .034), (.066, .175)): box(-.36, .43, .630, .650, z0, z1, 'millIron', .003)            # the bed, the blade's slot in it
    # the vice: a fixed jaw, the one that slides, its screw and hand wheel
    for z0, z1 in ((-.125, .034), (.066, .125)):
        box(-.085, -.028, .648, .745, z0, z1, 'castIron', .005); box(-.0285, -.0245, .665, .74, z0+.003, z1-.003, 'steel', 0, fine=False)
        box(.155, .205, .648, .745, z0, z1, 'castIron', .005); box(.1515, .1555, .665, .74, z0+.003, z1-.003, 'steel', 0, fine=False)
    for x in (-.0725, .19): box(x-.012, x+.012, .648, .668, .03, .07, 'castIron', 0)
    cyl((.20, .69, -.05), (.44, .69, -.05), .010, 'steel', seg=12, fine=False); box(.395, .425, .645, .715, -.085, -.015, 'castIron', .004)
    ring(.452, .69, -.05, .052, .062, .012, 'black', 28, 90); cyl((.44, .69, -.05), (.468, .69, -.05), .014, 'black', seg=16, fine=False)
    for q in range(3):
        a = q*2.094; cyl((.458, .69, -.05), (.458, .69+.055*math.cos(a), -.05+.055*math.sin(a)), .005, 'black', fine=False)
    cyl((.458, .742, -.05), (.495, .742, -.05), .008, 'black', seg=12, fine=False)
    # hinge at the back left, the feed cylinder, the switches
    for z in (-.115, .0): prism([(-.42, .60), (-.29, .60), (-.32, .745), (-.38, .745)], z-.010, z+.010, 'blue', 'z', .004)
    cyl((-.35, .72, -.13), (-.35, .72, .015), .012, 'steel', seg=14, fine=False)
    box(.24, .40, .37, .60, .150, .197, 'plasticDark', .006); button(.29, .55, .197, 'green'); button(.35, .55, .197, 'red'); estop(.32, .45, .195, .018); tube([(.32, .37, .17), (.32, .28, .16), (.28, .19, .12)], .006, 'cable', fine=False)
    for x in (.25, .39): box(x-.01, x+.01, .535, .59, .145, .165, 'dark', .001)
    label('hand', -.30, .57, .1905, .045, .045); label('glove', -.24, .57, .1905, .045, .045); label('text', .02, .57, .1905, .12, .04)
    cyl((-.12, .60, -.155), (-.12, .70, -.155), .020, 'black', seg=16, fine=False); cyl((-.12, .69, -.155), (-.12, .745, -.155), .008, 'groundSteel', seg=10, fine=False)
    with part('arm'):
        # the bow: a cast frame, a wheel case at each end, the back over the blade
        for x in (-.28, .40): cyl((x, .77, .012), (x, .77, .062), .125, 'blue', seg=40, bev=.008); cyl((x, .77, .060), (x, .77, .068), .112, 'blue', seg=40, bev=.003); cyl((x, .77, .066), (x, .77, .076), .018, 'black', seg=16, fine=False)
        box(-.26, .38, .815, .890, -.055, .040, 'blue', .014, 3); prism([(-.36, .74), (-.30, .70), (-.22, .83), (-.22, .885), (-.30, .885)], -.09, .02, 'blue', 'z', .008, 2)
        cyl((-.35, .72, -.10), (-.35, .72, -.015), .034, 'blue', seg=20, bev=.003)
        for x in (-.10, .25): box(x-.014, x+.014, .715, .83, .010, .030, 'castIron', .003); box(x-.018, x+.018, .672, .722, .012, .034, 'steel', .002, fine=False); cyl((x, .69, .030), (x, .69, .046), .011, 'steel', seg=12, fine=False)
        cyl((-.28, .80, -.05), (-.28, .80, -.21), .062, 'dark', seg=26, bev=.005); cyl((-.28, .80, -.21), (-.28, .80, -.225), .055, 'black', seg=26); box(-.34, -.20, .72, .86, -.07, .02, 'blue', .010, 2)
        for i in range(6): cyl((-.28, .80, -.08-i*.02), (-.28, .80, -.086-i*.02), .0645, 'dark', seg=26, fine=False)
        cyl((.43, .82, .02), (.52, .82, .02), .008, 'steel', fine=False); cyl((.505, .82, .02), (.525, .82, .02), .024, 'black', seg=10, bev=.003, fine=False)
        tube([(.10, .885, -.02), (.10, .935, -.02), (.24, .935, -.02), (.24, .885, -.02)], .009, 'black', fine=False)
        prism([(-.155, .84), (-.115, .84), (-.105, .735), (-.135, .735)], -.165, -.145, 'dark', 'z', .003); box(-.15, -.11, .825, .86, -.16, -.05, 'blue', .003)
        label('text', .08, .852, .0408, .12, .045); label('hand', .33, .853, .0408, .04, .04)
    with part('blade'):
        box(-.28, .40, .643, .656, .0492, .0508, 'steel', 0, fine=False); box(-.28, .40, .884, .897, .0492, .0508, 'steel', 0, fine=False)
        for i in range(48): prism([(-.27+i*.014, .6432), (-.263+i*.014, .6432), (-.2665+i*.014, .6395)], .0494, .0506, 'steel', 'z', 0, fine=True)
def frame_tray(x0, x1, y0, y1, z0, z1):
    for z in (z0, z1-.003): box(x0, x1, y0-.004, y1, z, z+.003, 'dark', 0, fine=False)
    for x in (x0, x1-.003): box(x, x+.003, y0-.004, y1, z0, z1, 'dark', 0, fine=False)

# --- the laser cutter --------------------------------------------------------------------------------------------------------------------------------
def laser():
    W, D = .55, .375
    for sx in (-1, 1):
        for sz in (-1, 1): caster(sx*(W-.07), sz*(D-.07), .038, sz > 0, top=.10)
    box(-W, W, .095, .69, -D, D, 'anthracite', .012, 2)
    # the well: walls up to the rim at 0.87, the honeycomb bed at 0.8
    for (a, b, c, d) in ((-W, W, D-.075, D), (-W, W, -D, -D+.06), (-W, -W+.09, -D+.055, D-.07), (W-.09, W, -D+.055, D-.07)): box(a, b, .685, .87, c, d, 'lightGrey', .010, 2)
    box(-W+.08, W-.08, .685, .75, -D+.05, D-.065, 'dark', 0); box(-W+.09, W-.09, .748, .786, -D+.06, D-.075, 'castIron', 0)
    for i in range(38): box(-W+.1+i*.0243, -W+.1016+i*.0243, .784, .80, -D+.062, D-.077, 'aluAnod', 0, fine=False)
    for i in range(12): box(-W+.092, W-.092, .784, .7995, -D+.075+i*.052, -D+.0766+i*.052, 'aluAnod', 0, fine=False)
    for (a, b, c, d) in ((-.462, .462, .292, .302), (-.462, .462, -.317, -.307), (-.462, -.450, -.31, .295), (.450, .462, -.31, .295)): box(a, b, .782, .803, c, d, 'blackAnod', .001)
    # front: doors, screen, key, stop
    grid(-W+.015, W-.015, .115, .67, D+.004, (.62,), (), 'anthracite', .006, .012); handle(-.02, .56, D+.010, .16, 'x', .028, .007, 'steel'); handle(.40, .56, D+.010, .12, 'x', .028, .007, 'steel'); louvre(-.2, .24, D+.010, .42, .12, 7)
    for x in (-W+.03, .14):
        for y in (.2, .6): hinge(x if x < 0 else .147, y, D+.013, .05)
    with at(.40, .775, D+.001): screen(.11, .07, .010, .006)
    with at(-.40, .775, D-.002): estop(0, 0, 0, .017)
    keyswitch(-.31, .775, D); button(-.25, .775, D, 'green', .010); label('laser', .14, .775, D+.0006, .07, .07); label('hot', .22, .775, D+.0006, .07, .07); label('text', -.10, .775, D+.0006, .16, .07)
    louvre(W, .35, 0, .36, .24, 9, 'x'); louvre(-W, .35, 0, .36, .24, 9, '-x')
    # its rails and what runs on them
    for z in (-.285, .270): box(-W+.09, W-.09, .826, .840, z-.007, z+.007, 'groundSteel', .001, fine=False)
    with part('gantry'):
        box(-.024, .024, .838, .866, -.295, .280, 'aluAnod', .003); box(.024, .028, .846, .858, -.27, .255, 'groundSteel', 0, fine=False)
        for z in (-.285, .270): cbox(0, .846, z, .075, .022, .03, 'black', .003)
    with part('head'):
        cbox(.043, .848, 0, .032, .052, .055, 'black', .004); cyl((.043, .826, 0), (.043, .806, 0), .012, 'aluAnod', .005, 16, fine=False); cbox(.043, .878, 0, .026, .012, .036, 'aluAnod', .002); tube([(.043, .835, .026), (.05, .825, .034), (.047, .812, .012)], .003, 'blue', 6, .01, fine=False)
    # the hood: a frame round an amber window, its front sloping, on two gas struts
    with part('lid'):
        prism([(-.365, .874), (.368, .874), (.368, .905), (.30, 1.0), (-.365, 1.0)], -W+.005, -W+.035, 'lightGrey', 'x', .006, 2); prism([(-.365, .874), (.368, .874), (.368, .905), (.30, 1.0), (-.365, 1.0)], W-.035, W-.005, 'lightGrey', 'x', .006, 2)
        box(-W+.03, W-.03, .874, 1.0, -.365, -.34, 'lightGrey', .004); box(-W+.03, W-.03, .874, .905, .345, .368, 'lightGrey', .004); box(-W+.03, W-.03, .976, 1.0, -.345, -.24, 'lightGrey', .004); box(-W+.03, W-.03, .976, .9995, .235, .298, 'lightGrey', .003)
        box(-W+.03, W-.03, .984, .990, -.245, .24, 'amberGlass', 0); prism([(.350, .900), (.356, .904), (.296, .986), (.288, .982)], -W+.03, W-.03, 'amberGlass', 'x', 0)
        for x in (-.18, .18): box(x-.008, x+.008, .980, .9985, -.245, .24, 'lightGrey', .002)
        handle(0, .888, .368, .34, 'x', .032, .008, 'black'); label('laser', -.44, .9998 + .0004, .267, .05, .05, 'y'); label('hand', .44, 1.0002, .267, .05, .05, 'y')
    for x in (-.35, .35): cyl((x-.05, .872, -.372), (x+.05, .872, -.372), .010, 'steel', seg=12, fine=False)
    # the air out at the back, up to the roof
    cyl((.3, .5, -.37), (.3, .5, -.43), .078, 'duct', seg=26); tube([(.3, .5, -.42), (.3, .52, -.55), (.3, .68, -.62), (.3, .95, -.625), (.3, 1.6, -.625)], .070, 'duct', 22, .03, ribs=.03, fine=False); cyl((.3, .5, -.424), (.3, .5, -.434), .083, 'steel', seg=26, fine=False)

ALL = dict(waterjet=waterjet, ded=ded, lom=lom, bandsaw=bandsaw, laser=laser)
for key in ([a for a in sys.argv if a in ALL] or ALL): ml._parts.clear(); ALL[key](); save(key)
