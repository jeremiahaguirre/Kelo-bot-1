# Kelo-1 — tools/blender/workshop/weld_cart.py
# The Welding Studio's MIG/TIG welder on its cart, at real size (CC0, own work). Metres, x right, y up, z toward him.
#   PYTHONPATH=<numpy<2 for Blender's Python> blender -b --python tools/blender/workshop/weld_cart.py   -> assets/models/workshop/weld-cart.glb
# The machine: a multi-process one of the Lincoln Power MIG 215 MPi class (MIG, stick, DC TIG): case 0.279 wide, 0.590 deep,
# 0.380 high (11 x 23.2 x 15 in, maker's figures from web search text; the sheet itself was not opened). Its shape, the
# cart (shelf, tray, bottle ledge, 0.10 m casters in front, 0.20 m wheels behind, push handle) and every mark are est.
# Moving parts: door (hinged at its front edge), knob_0, knob_1. mark_* are where he puts things and connects them
# (the same numbers as WELD_CART_MARKS in js/weldstudio.js; tests/weld-cart.test.js compares the two).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
U = 1.6
W, D, H = .279, .590, .380
SHELF, FRONT = .209, .147          # the shelf's top; the case's front plane
TOP, BACK = SHELF + H, FRONT - D
reset()
blue = mat('shop_blue', (.10, .25, .55), .1, .5); dark = mat('shop_dark', (.10, .11, .12), .2, .55); black = mat('black_plastic', (.05, .05, .06), 0, .5)
steel = mat('steel', (.70, .72, .74), .9, .35); rubber = mat('rubber', (.05, .05, .05), 0, .85); brass = mat('brass', (.75, .58, .25), .95, .35)
grey = mat('shop_grey', (.45, .47, .50), .2, .5); screen = mat('screen', (.05, .25, .35), 0, .3); chrome = mat('chrome', (.85, .86, .88), 1, .25)
n = [0]
def nm():
    n[0] += 1; return 's%d' % n[0]
def b(x0, x1, y0, y1, z0, z1, m, p=None, bev=.003): return box(nm(), (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, m, p, min(bev, (x1-x0)/4, (y1-y0)/4, (z1-z0)/4))
def t(a, c, r, m, p=None, seg=16, r1=None): return tube(nm(), a, c, r, r1, m, p, seg)

# --- The cart
L0, L1, CW = BACK - .20, FRONT + .015, .150      # back and front ends, half width
b(-CW, CW, SHELF-.018, SHELF, BACK-.02, L1, dark)                                # the shelf the machine stands on
b(-CW, CW, .100, .112, BACK-.02, L1, dark)                                       # the lower tray
for s in (-1, 1):
    b(*sorted((s*CW, s*(CW-.012))), .112, .130, BACK-.02, L1, dark)              # its lip
    b(*sorted((s*CW, s*(CW-.020))), .100, SHELF-.018, L1-.02, L1, dark)
    b(*sorted((s*CW, s*(CW-.020))), .100, SHELF-.018, BACK-.02, BACK, dark)
b(-CW, CW, .058, .070, L0, BACK-.02, dark)                                       # the bottle's ledge
b(-CW, CW, .070, .100, BACK-.026, BACK-.020, dark)
# casters in front, wheels on an axle behind
for s in (-1, 1):
    t((s*.115, .05, .09), (s*.145, .05, .09), .05, rubber, seg=24); t((s*.112, .05, .09), (s*.148, .05, .09), .02, steel)
    t((s*.13, .098, .09), (s*.13, .102, .09), .03, steel)
    for e in (.110, .150): b(s*e-.0015, s*e+.0015, .045, .100, .075, .105, steel, None, 0)
    t((s*.152, .10, L0+.03), (s*.190, .10, L0+.03), .10, rubber, seg=32); t((s*.150, .10, L0+.03), (s*.193, .10, L0+.03), .06, grey, seg=24)
t((-.196, .10, L0+.03), (.196, .10, L0+.03), .009, steel)
# the push handle and the bottle's back rest with its chain hooks
hx, hz, hy = .115, L0-.004, .78
for s in (-1, 1): t((s*hx, .062, hz), (s*hx, hy, hz), .011, dark)
t((-hx-.03, hy, hz), (hx+.03, hy, hz), .014, rubber)
b(-hx, hx, .50, .53, hz+.006, hz+.012, dark)
for s in (-1, 1): t((s*.095, .515, hz+.012), (s*.095, .515, hz+.030), .004, steel, seg=8)

# --- The machine
# (the wire compartment is a real one: open to his side, closed by the door)
DZ0, DZ1, IN = FRONT-.247, BACK+.018, .020
b(-W/2, IN, SHELF+.012, TOP, BACK, FRONT-.012, blue, None, .012)
b(IN-.004, W/2, TOP-.026, TOP, BACK, FRONT-.012, blue); b(IN-.004, W/2, SHELF+.012, SHELF+.030, BACK, FRONT-.012, blue)
b(IN-.004, W/2, SHELF+.026, TOP-.022, BACK, DZ1+.002, blue); b(IN-.004, W/2, SHELF+.026, TOP-.022, DZ0-.002, FRONT-.012, blue)
b(IN-.002, IN+.002, SHELF+.030, TOP-.026, DZ1, DZ0, black, None, 0)
for s in (-1, 1):
    for z in (FRONT-.06, BACK+.06): b(s*.10-.018, s*.10+.018, SHELF, SHELF+.014, z-.018, z+.018, rubber)
b(-W/2+.004, W/2-.004, SHELF+.016, TOP-.004, FRONT-.014, FRONT-.002, black, None, .006)   # the front panel
b(.015, .115, TOP-.078, TOP-.022, FRONT-.003, FRONT, screen, None, 0)                     # the display
b(-W/2+.03, W/2-.03, TOP-.098, TOP-.094, FRONT-.003, FRONT-.001, grey, None, 0)
KN = [(-.081, .525), (-.030, .525)]
for i, (x, y) in enumerate(KN):
    k = empty('knob_%d' % i, x, y, FRONT)
    t((x, y, FRONT-.003), (x, y, FRONT+.016), .017, grey, k, 20); b(x-.0015, x+.0015, y+.003, y+.016, FRONT+.0155, FRONT+.017, black, k, 0)
SOCK = {'gun': (-.080, .4125), 'work': (.080, .4125)}
t((*SOCK['gun'], FRONT-.004), (*SOCK['gun'], FRONT+.012), .021, brass, seg=20); t((*SOCK['gun'], FRONT+.011), (*SOCK['gun'], FRONT+.013), .010, black)
t((*SOCK['work'], FRONT-.004), (*SOCK['work'], FRONT+.010), .017, black, seg=20); t((*SOCK['work'], FRONT+.009), (*SOCK['work'], FRONT+.0115), .006, brass)
t((0, .4125, FRONT-.004), (0, .4125, FRONT+.010), .017, black, seg=20)
for k in range(6): b(-.10, .10, .262+k*.014, .267+k*.014, FRONT-.003, FRONT-.0005, dark, None, 0)   # the air grille
# the carrying handle folded down on top (his gloves lie before it), the back: fan grille, switch, gas inlet, mains lead
for s in (-1, 1): b(s*.055-.008, s*.055+.008, TOP-.002, TOP+.020, BACK+.09, BACK+.12, black)
t((-.063, TOP+.016, BACK+.105), (.063, TOP+.016, BACK+.105), .010, black)
for k in range(7): b(-.085, .085, .270+k*.022, .278+k*.022, BACK-.002, BACK+.002, dark, None, 0)
b(-.105, -.080, TOP-.075, TOP-.035, BACK-.008, BACK+.002, black)
GAS = (.110, .5375)
t((*GAS, BACK+.004), (*GAS, BACK-.022), .0075, brass, r1=.006); t((*GAS, BACK), (*GAS, BACK-.008), .012, brass, seg=6)
t((-.10, .245, BACK+.002), (-.10, .245, BACK-.02), .010, black)
# the side: louvres on the closed one; on the other the wire compartment (seen with its door open), its spindle and drive rolls
for k in range(6): b(-W/2-.0015, -W/2+.002, .30+k*.02, .307+k*.02, BACK+.08, BACK+.26, dark, None, 0)
SP = (.082, .420, -.3125)
t((IN, SP[1], SP[2]), (W/2-.012, SP[1], SP[2]), .012, steel); t((IN, SP[1], SP[2]), (IN+.012, SP[1], SP[2]), .030, black)
b(IN, IN+.050, .385, .470, SP[2]+.115, SP[2]+.185, grey)
for y in (.445, .410): t((IN+.049, y, SP[2]+.150), (IN+.062, y, SP[2]+.150), .015, brass)
d = empty('door', W/2+.002, SHELF+H/2, DZ0)
b(W/2+.006, W/2+.012, SHELF+.028, TOP-.024, DZ1, DZ0, blue, d, .002)
b(W/2+.0118, W/2+.018, SHELF+H/2-.02, SHELF+H/2+.02, DZ1+.014, DZ1+.028, black, d)
for y in (SHELF+.07, TOP-.07): t((W/2+.006, y-.02, DZ0), (W/2+.006, y+.02, DZ0), .005, steel, None, 10)
# the hooks for the hood and the gun, on a strip screwed to the closed side
b(-W/2-.004, -W/2, .47, .588, .045, .080, dark); b(-W/2-.004, -W/2, .47, .555, -.092, -.058, dark)
for (y, z) in ((.575, .0625), (.5375, -.075)):
    t((-W/2, y, z), (-W/2-.050, y, z), .005, steel, None, 8); t((-W/2-.048, y, z), (-W/2-.050, y+.012, z), .005, steel, None, 8)
# the regulator's hook, on the side of the back rest where he stands
t((hx, .735, hz), (.160, .735, hz), .004, steel, None, 8); t((.158, .735, hz), (.160, .752, hz), .004, steel, None, 8)

# --- Where he puts and connects things (the game's units / 1.6)
MARKS = {'gunSocket': (*SOCK['gun'], .1625), 'workSocket': (*SOCK['work'], .1625), 'gasInlet': (*GAS, BACK-.022), 'bottle': (.0375, .070, BACK-.112),
         'spool': (SP[0], SP[1], SP[2]), 'hoodHook': (-.184, .5625, .0625), 'gunHook': (-.184, .525, -.075), 'regulatorHook': (.140, .735, hz),
         'clampRest': (.060, .134, .075), 'glovesRest': (0, .59375, 0), 'knobs': (-.0555, .525, .16875)}
for k, p in MARKS.items(): empty('mark_' + k, *p)

groups = {}
for o in bpy.context.scene.objects:
    if o.type == 'MESH': groups.setdefault((o.parent.name if o.parent else '', o.data.materials[0].name), []).append(o)
for objs in groups.values():
    if len(objs) < 2: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
export('weld-cart')
