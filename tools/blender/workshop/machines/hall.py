# Kelo-1 - two machines of the garage hall (CC0, own work; no maker's picture could be opened from here: shapes est. from how such machines are
# built, no badges): the front-loading spray cabinet he washes parts in, and the MIG welder on its cart.
# Their outer sizes are those of tools/blender/workshop/garage.py (the makers' figures are listed there); the working parts (door, basket, tip) turn
# about the points that file gives them. Metres, the origin their spot on the floor.
#   blender -b -P tools/blender/workshop/machines/hall.py [key ...]
import bmesh, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import machinelib as ml
from machinelib import *

def hoop(prof, x, z, mat, y=0, seg=24):
    """A ring turned from a closed outline [(radius, height)], open in the middle (lathe would lay a lid over its hole)."""
    bm = bmesh.new(); rows = [[bm.verts.new((x + r*math.cos(2*math.pi*s/seg), y + h, z + r*math.sin(2*math.pi*s/seg))) for s in range(seg)] for r, h in prof]
    for a, b in zip(rows, rows[1:] + rows[:1]):
        for s in range(seg): bm.faces.new((a[s], b[s], b[(s+1) % seg], a[(s+1) % seg]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ml._put(bm, mat, False)

# --- the spray cabinet: a hot tank below, the turntable over it, three spray pipes round the parts, a sealed door ------------------------------------------
def partswasher():
    X, F, B, T, Y0 = .559, .397, -.457, 1.676, .555          # half width, front, back, top, the wash room's floor
    # legs on plates, the tank between them with its sloped bottom
    for s in (-1, 1):
        for z in (F-.052, B+.052): box(min(s*(X-.075), s*(X-.012)), max(s*(X-.075), s*(X-.012)), 0, .235, z-.032, z+.032, 'dark', .004); cbox(s*(X-.045), .005, z, .10, .010, .09, 'steel', .002)
    prism([(B, .20), (B+.14, .12), (F-.10, .12), (F, .20), (F, .54), (B, .54)], -X, X, 'grey', 'x', .008, 2)
    # the wash room: outer sheets, inner sheets, a roof
    for s in (-1, 1): box(min(s*X, s*(X-.022)), max(s*X, s*(X-.022)), .54, T-.045, B, F-.016, 'grey', .006, 2); box(min(s*(X-.030), s*(X-.024)), max(s*(X-.030), s*(X-.024)), .56, T-.06, B+.03, F-.02, 'steel', 0)
    box(-X, X, .54, T-.045, B, B+.022, 'grey', .006, 2); box(-X+.024, X-.024, .56, T-.06, B+.024, B+.030, 'steel', 0)
    box(-X, X, T-.050, T-.020, B, F-.004, 'grey', .010, 2); box(-X+.024, X-.024, T-.062, T-.050, B+.024, F-.02, 'steel', 0)
    # the front's frame, its rubber seal
    for a, b, c, d in ((-X, X, .52, .575), (-X, X, T-.085, T-.020), (-X, -X+.050, .575, T-.085), (X-.050, X, .575, T-.085)): box(a, b, c, d, F-.018, F, 'grey', .005)
    for a, b, c, d in ((-X+.045, X-.045, .570, .584), (-X+.045, X-.045, T-.094, T-.080), (-X+.045, -X+.059, .580, T-.088), (X-.059, X-.045, .580, T-.088)): box(a, b, c, d, F-.004, F+.004, 'rubber', .003)
    # the floor over the tank: a perforated sheet round the drive
    box(-X+.03, X-.03, .540, .546, B+.03, F-.02, 'dark', 0)
    for i in range(11): box(-.50+i*.10-.036, -.50+i*.10+.036, .545, .551, B+.05, F-.04, 'steel', 0)
    cyl((0, .54, -.03), (0, .575, -.03), .085, 'castIron', seg=24)
    # the turntable: a hub, two rings, bars across, an upright rim, on its bearing
    with part('basket'):
        with at(0, 0, -.03):
            cyl((0, .57, 0), (0, .612, 0), .050, 'castIron', seg=20)
            for R, y in ((.374, .612), (.250, .612), (.374, .672), (.374, .735)): hoop([(R-.007, -.005), (R+.007, -.005), (R+.007, .005), (R-.007, .005)], 0, 0, 'steel', y, 36)
            for i in range(15):
                z = -.35 + i*.05; w = math.sqrt(max(0, .372**2 - z*z)); box(-w, w, .612, .620, z-.0055, z+.0055, 'steel', 0, fine=False)
            for i in range(4):
                a = math.pi*i/4; cyl((-.372*math.cos(a), .604, -.372*math.sin(a)), (.372*math.cos(a), .604, .372*math.sin(a)), .010, 'steel', seg=8, fine=False)
            for i in range(20):
                a = math.pi*i/10; cyl((.374*math.cos(a), .612, .374*math.sin(a)), (.374*math.cos(a), .735, .374*math.sin(a)), .004, 'steel', seg=6, fine=False)
            # what is in the wash: a cylinder head on its side, a bearing cap, a pulley
            box(-.20, .05, .620, .715, -.16, -.02, 'castIron', .010, 2)
            for i in range(4): cyl((-.165+i*.060, .714, -.09), (-.165+i*.060, .717, -.09), .022, 'dark', seg=18, fine=False)
            for i in range(5): cyl((-.185+i*.053, .713, -.035), (-.185+i*.053, .722, -.035), .006, 'steel', seg=6)
            hoop([(.030, 0), (.078, 0), (.080, .012), (.066, .020), (.066, .040), (.080, .048), (.078, .060), (.030, .060)], .16, .10, 'castIron', .620, 28)
            prism([(-.10, .620), (.0, .620), (.0, .650), (-.022, .678), (-.078, .678), (-.10, .650)], .12, .19, 'castIron', 'z', .006)
    # the spray pipes: up the left side, over the top, under the table, a nozzle every hand's breadth
    px, pz = -.470, -.03
    tube([(px, .545, pz), (px, .80, pz), (px, 1.40, pz), (px+.02, 1.545, pz), (px+.12, 1.575, pz), (.10, 1.575, pz)], .015, 'duct', 10, .08, fine=False); cyl((.09, 1.575, pz), (.125, 1.575, pz), .019, 'steel', seg=12)
    tube([(px, .575, pz), (px+.06, .572, pz), (-.10, .572, pz)], .011, 'duct', 8, .08, fine=False)
    for y in (.80, .96, 1.12, 1.28, 1.42): cyl((px+.008, y, pz), (px+.034, y, pz), .010, 'brass', .006, 10, fine=False)
    for x in (-.30, -.17, -.04, .09): cyl((x, 1.568, pz), (x, 1.540, pz), .010, 'brass', .006, 10, fine=False)
    for y in (.90, 1.36): cbox(px-.030, y, pz, .050, .022, .012, 'steel', .002)
    # the door: a folded pan, pressed cross, two strap hinges on the left, two clamps on the right, one long handle
    with part('door'):
        box(-X+.012, X-.012, .562, T-.072, F+.005, F+.030, 'blue', .010, 3); frame(-X+.012, X-.012, .562, T-.072, F+.026, F+.038, .030, 'blue', .005)
        for y in (.90, 1.27): box(-X+.055, X-.055, y-.022, y+.022, F+.028, F+.037, 'blue', .008, 2)
        for y in (.72, 1.45):
            box(-X+.004, -X+.30, y-.019, y+.019, F+.0365, F+.0425, 'steel', .003, fine=False); cyl((-X+.020, y-.050, F+.024), (-X+.020, y+.050, F+.024), .013, 'steel', seg=12, fine=False)
            for x in (.09, .17, .25): cyl((-X+x, y, F+.041), (-X+x, y, F+.047), .008, 'chrome', seg=6)
        handle(X-.080, 1.125, F+.034, .30, 'y', .026, .009, 'chrome')
        for y in (.76, 1.42): cbox(X-.060, y, F+.040, .060, .036, .010, 'steel', .003, fine=False)
        label('hot', -.10, 1.085, F+.0385 - .008, .085, .085); label('hand', .02, 1.085, F+.0385 - .008, .085, .085); label('glove', .14, 1.085, F+.0385 - .008, .085, .085)
    for y in (.72, 1.45): cyl((-X+.020, y-.075, F+.024), (-X+.020, y-.052, F+.024), .013, 'steel', seg=12, fine=False); cbox(-X+.020, y-.064, F+.008, .034, .024, .034, 'steel', .003, fine=False)
    for y in (.76, 1.42):                                                                    # the clamps' hooks on the frame
        cbox(X-.016, y, F+.012, .026, .044, .028, 'steel', .003, fine=False)
    # the switch box on the tank's front: timer, heat, start, stop, main switch
    box(.09, .47, .245, .500, F-.004, F+.034, 'lightGrey', .008, 2)
    cyl((.17, .420, F+.033), (.17, .420, F+.037), .036, 'steel', seg=28); cyl((.17, .420, F+.036), (.17, .420, F+.052), .020, 'black', .017, 18); cbox(.17, .430, F+.053, .004, .018, .003, 'white', 0, fine=False)
    for i in range(12):
        a = math.pi*2*i/12; cbox(.17+.047*math.sin(a), .420+.047*math.cos(a), F+.0345, .004, .008, .002, 'dark', 0, fine=False)
    gauge(.285, .420, F+.034, .038); button(.375, .440, F+.034, 'lampGreen'); button(.375, .400, F+.034, 'red')
    for i, m in enumerate(('lampGreen', 'lampAmber')): cyl((.425, .440-i*.040, F+.033), (.425, .440-i*.040, F+.042), .008, m, seg=12)
    label('plate', .175, .305, F+.0345, .11, .055); label('volt', .285, .305, F+.0345, .055, .055); keyswitch(.375, .310, F+.034)
    tube([(.28, .247, F+.012), (.28, .215, F+.010), (.24, .180, F-.040), (.15, .160, F-.06)], .008, 'cable', 8, .03, fine=False)
    # the tank's clean-out lid on four wing nuts, its drain cock, the level glass
    box(-.42, -.02, .235, .475, F-.002, F+.012, 'grey', .006); frame(-.435, -.005, .220, .490, F-.002, F+.003, .018, 'rubber', .001)
    for x in (-.39, -.05):
        for y in (.262, .448): cyl((x, y, F+.010), (x, y, F+.026), .006, 'steel', seg=8); cbox(x, y, F+.024, .034, .010, .006, 'steel', .002)
    handle(-.22, .355, F+.012, .13, 'x', .030, .006, 'steel')
    cyl((-.47, .205, F-.01), (-.47, .205, F+.030), .016, 'brass', seg=12, fine=False); cyl((-.47, .205, F+.026), (-.47, .160, F+.026), .013, 'brass', seg=12, fine=False); cbox(-.47, .223, F+.022, .050, .009, .012, 'red', .003, fine=False)
    for y in (.300, .480): cyl((-.485, y, F-.004), (-.485, y, F+.020), .010, 'brass', seg=10, fine=False)
    cyl((-.485, .300, F+.014), (-.485, .480, F+.014), .006, 'glass', seg=10, fine=False)
    # behind: the pump's hatch with its louvres, the seam's screws, the cable in; on its right the tank's cover plate
    box(-.40, .10, .245, .505, B-.004, B+.004, 'lightGrey', .003); louvre(-.15, .375, B-.0045, .34, .15, 7, '-z', 'dark')
    for x in (-.375, .075):
        for y in (.265, .485): cyl((x, y, B-.002), (x, y, B-.008), .008, 'steel', seg=6, fine=False)
    box(.25, .42, .30, .47, B-.006, B+.004, 'dark', .004); cyl((.335, .300, B+.010), (.335, .262, B+.010), .013, 'black', seg=12, fine=False); tube([(.335, .275, B+.010), (.335, .16, B+.02), (.38, .05, B+.03), (.48, .012, B+.06)], .010, 'cable', 8, .03, fine=False)
    for i in range(6): cyl((-.50+i*.20, 1.60, B+.002), (-.50+i*.20, 1.60, B-.003), .007, 'steel', seg=6, fine=False)
    box(X-.004, X+.004, .260, .500, -.33, .20, 'lightGrey', .003); louvre(X+.0045, .380, -.065, .30, .13, 6, 'x', 'dark'); label('volt', X+.0048, .460, .165, .046, .046, 'x')
    # the vent on the roof, and the pump's hump at the back below
    cyl((.30, T-.022, -.25), (.30, T-.004, -.25), .080, 'grey', seg=28); cyl((.30, T-.006, -.25), (.30, T, -.25), .070, 'dark', seg=28)
    for x in (-.40, .0, .40): cyl((x, T-.021, F-.04), (x, T-.014, F-.04), .008, 'steel', seg=6)

# --- the MIG welder on its cart: the power source, its spool door, the gun in its holder, the gas bottle chained on behind ----------------------------------
def hallmig():
    X, F, B, H = .2285, .513, -.513, .947
    # the cart: a tray on two big wheels behind, two casters before, the bottle's plate behind
    box(-.195, .195, .135, .150, B+.02, F-.03, 'dark', .003); frame(-.195, .195, .128, .175, F-.034, F-.028, .006, 'dark', .001)
    for s in (-1, 1): box(min(s*.195, s*.189), max(s*.195, s*.189), .135, .175, B+.02, F-.03, 'dark', .001)
    cyl((-X+.006, .127, -.355), (X-.006, .127, -.355), .010, 'steel', seg=10, fine=False)
    for s in (-1, 1):
        x0, x1 = s*(X-.042), s*(X-.004); cyl((x0, .127, -.355), (x1, .127, -.355), .127, 'rubber', seg=32, bev=.010); cyl((x0-s*.002, .127, -.355), (x1+s*.002, .127, -.355), .080, 'grey', seg=24); cyl((x1, .127, -.355), (x1+s*.004, .127, -.355), .016, 'steel', seg=10, fine=False)
        cbox(s*.150, .125, -.355, .012, .030, .06, 'dark', .002, fine=False); caster(s*.150, .415, .048, False, top=.128); cbox(s*.150, .132, .415, .06, .010, .07, 'steel', .002)
    # the power source: a steel case, dark base and front, louvres, the wire drive behind its door on his left
    y0, y1, z0, z1 = .150, .800, -.165, .470; w = .172
    box(-w, w, y0, y0+.055, z0, z1, 'black', .008, 2); box(-w, w, y0+.050, y1, z0+.004, z1-.022, 'red', .016, 3); box(-w-.003, w+.003, y0+.004, y1-.012, z1-.028, z1, 'black', .010, 2); box(-w-.003, w+.003, y0+.004, y1-.012, z0-.004, z0+.012, 'black', .008, 2)
    louvre(w+.001, .360, .10, .30, .16, 7, 'x', 'dark'); louvre(-w-.001, .300, .02, .20, .10, 5, '-x', 'dark'); louvre(0, .36, z0-.005, .24, .22, 8, '-z', 'dark')
    box(-w-.005, -w+.002, .400, .770, -.10, .40, 'red', .003); frame_x = -w-.004
    for z in (-.02, .32): cbox(frame_x-.003, .420, z, .006, .020, .050, 'black', .002, fine=False)
    cbox(frame_x-.004, .740, .15, .010, .026, .060, 'black', .003, fine=False)
    # the front: a hooded panel, the reading, two knobs, a switch; the gun's socket, the earth's, the gas's
    with at(0, .660, z1, rx=-8):
        box(-.145, .145, -.095, .095, -.016, .010, 'lightGrey', .006); quad(0, .045, .0106, .13, .060, 'hmi'); frame(-.072, .072, .010, .080, .008, .013, .006, 'black', .002)
        for x in (-.085, .085):
            cyl((x, -.040, .009), (x, -.040, .013), .031, 'dark', seg=24); cyl((x, -.040, .012), (x, -.040, .030), .021, 'black', .018, 18); cbox(x, -.027, .031, .003, .014, .002, 'white', 0, fine=False)
        cbox(0, -.042, .013, .022, .034, .010, 'black', .003, fine=False); cyl((0, -.072, .010), (0, -.072, .014), .005, 'lampGreen', seg=10)
    box(-.150, .150, .748, .772, z1-.010, z1+.030, 'black', .006, 2)
    label('volt', -.105, .515, z1+.0008, .046, .046); label('mask', -.050, .515, z1+.0008, .046, .046); label('glove', .005, .515, z1+.0008, .046, .046); label('plate', .085, .515, z1+.0008, .070, .040)
    for x, m in ((-.095, 'brass'), (.085, 'brass')): cyl((x, .400, z1-.004), (x, .400, z1+.010), .032, 'dark', seg=20); cyl((x, .400, z1+.008), (x, .400, z1+.030), .019, m, seg=16, fine=False)
    cyl((.0, .310, z1-.004), (.0, .310, z1+.016), .010, 'brass', seg=8, fine=False)
    # the handles before and behind, the tray for his things on the top
    for s in (-1, 1): tube([(s*.150, .785, .415), (s*.150, .860, .435), (s*.148, .925, .452), (s*.140, H-.011, .452)], .010, 'steel', 8, .03, fine=False)
    cyl((-.142, H-.011, .452), (.142, H-.011, .452), .011, 'rubber', seg=12, fine=False)
    box(-.150, .150, .798, .804, -.13, .30, 'black', .002); frame_z = [(-.150, .150, -.130, -.124), (-.150, .150, .294, .300), (-.150, -.144, -.130, .300), (.144, .150, -.130, .300)]
    for a, b, c, d in frame_z: box(a, b, .800, .822, c, d, 'black', .001)
    cyl((-.07, .804, .12), (-.07, .846, .12), .032, 'yellow', seg=20, fine=False); cyl((-.07, .845, .12), (-.07, .850, .12), .034, 'dark', seg=20, fine=False)     # nozzle dip
    prism([(.02, .804), (.10, .804), (.10, .816), (.02, .816)], -.06, .16, 'blue', 'z', .003)                                                                  # a wire brush
    for i in range(6): box(.030+i*.011, .036+i*.011, .815, .832, -.055, .045, 'brass', 0, fine=False)
    # the bottle on its plate, chained to the cart's post, its regulator and hose
    bz = -.340; lathe([(.088, 0), (.095, .015), (.095, .560), (.084, .610), (.050, .650), (.028, .662), (.028, .685)], 0, bz, 'argon', .150, 28)
    cyl((0, .830, bz), (0, .885, bz), .015, 'brass', seg=12, fine=False); cyl((0, .880, bz), (0, .900, bz), .026, 'black', seg=14, fine=False); cyl((-.01, .858, bz), (.075, .858, bz), .011, 'brass', seg=10, fine=False)
    cbox(.070, .858, bz, .042, .040, .040, 'brass', .006, fine=False)
    with at(.070, .858, bz+.022): gauge(0, .030, 0, .024)
    gauge(.094, .858, bz, .022, 'x'); tube([(.070, .840, bz), (.075, .780, bz+.01), (.105, .640, -.215), (.100, .420, -.200), (.080, .340, z0-.002)], .006, 'rubber', 8, .03, fine=False)
    for s in (-1, 1): cyl((s*.155, .148, -.215), (s*.155, .740, -.215), .010, 'dark', seg=10, fine=False)
    cyl((-.155, .735, -.215), (.155, .735, -.215), .010, 'dark', seg=10, fine=False); cyl((-.155, .560, -.215), (.155, .560, -.215), .010, 'dark', seg=10, fine=False)
    tube([(-.155, .560, -.220), (-.120, .555, -.360), (-.060, .552, -.440), (0, .551, -.4405), (.060, .552, -.440), (.120, .555, -.360), (.155, .560, -.220)], .005, 'steel', 6, .02, fine=False)
    # the gun hangs in its holder on the right, its nozzle up where the arc is lit (tip), its lead coiled on the hook below
    cbox(w+.014, .600, .100, .030, .050, .040, 'black', .004); hoop([(.016, -.016), (.022, -.016), (.022, .016), (.016, .016)], .200, .100, 'black', .628, 18)
    tube([(.200, .628, .096), (.200, .585, .112), (.202, .520, .150), (.204, .450, .175)], .014, 'black', 10, .02, fine=False); cbox(.200, .545, .118, .010, .034, .010, 'red', .003, fine=False)
    tube([(.204, .455, .173), (.206, .380, .190), (.206, .270, .150), (.206, .215, .060), (.206, .270, -.040), (.206, .400, -.070), (.206, .500, -.020), (.208, .470, .060), (.206, .330, .230), (.200, .290, .380), (.150, .330, .495), (.100, .392, .500), (.085, .400, .496)], .011, 'rubber', 8, .025, fine=False)
    cbox(w+.012, .512, -.010, .026, .020, .030, 'black', .003); cbox(w+.036, .518, -.010, .026, .010, .030, 'black', .003, fine=False)
    # the earth lead round its hook on the left, the clamp hung on the front rail
    tube([(-.095, .400, .498), (-.150, .360, .500), (-.200, .300, .420), (-.206, .240, .250), (-.206, .300, .110), (-.206, .390, .060), (-.206, .330, -.010), (-.200, .240, .100)], .010, 'rubber', 8, .025, fine=False)
    cbox(-w-.016, .398, .062, .036, .012, .030, 'black', .003, fine=False); prism([(.085, .225), (.105, .262), (.180, .250), (.180, .215)], -.212, -.188, 'copper', 'x', .004)

ALL = dict(partswasher=partswasher, hallmig=hallmig)
ask = [a for a in sys.argv if a in ALL] or list(ALL)
for k in ask: ml._parts.clear(); ALL[k](); ml.save(k)
