# Kelo-1 — tools/blender/workshop/machine_mover.py
# What a heavy machine is moved with inside the Workshop, at real size (CC0, own work). Metres, x right, y up, z toward him.
#   PYTHONPATH=<numpy<2 for Blender's Python> blender -b --python tools/blender/workshop/machine_mover.py   -> assets/models/workshop/machine-mover.glb
# Figures from web search text, the makers' own sheets were not opened:
#   skate    one of four: a 3 t plate that turns, 168 mm across, on three swivel casters, so the machine can be pushed any way (VEVOR 3 t: plate
#            and load); 110 mm high, 0.36 m across the casters: est.
#   toejack  5 t on the toe, the toe 27 mm off the floor at its lowest, 117 mm of stroke, 22.7 kg (Enerpac TJH5A); its outside is est.
#   tug      a walk-behind electric tug for 2,000 kg, 493 wide, 940 long, 1,272 high (MasterMover TOW200); its shape is est.
#   pallettruck  a hand pallet truck with short forks, for the three small machines, which stand 162 mm off the floor: forks 800 long, 520
#            across, 85 mm high at their lowest and 205 at their highest, the tiller's grip 1.2 m up (usual figures of the short-fork kind, est.)
# Moving parts: pt_lift (forks and frame, go up 120 mm), pt_steer (wheels, turn with the tiller), pt_tiller (tips, about x), skate_pad (turns), skate_caster_0..2 (swivel), jack_toe (goes up 117 mm), jack_lever (pumps, about x), tug_wheel_l/r (roll,
# about x), tug_tiller (tips, about x), tug_hook (its coupling, at the back: -z). mark_*: where hands and couplings go.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *
reset()
blue = mat('shop_blue', (.10, .25, .55), .1, .5); red = mat('stop_red', (.72, .10, .08), .1, .5); yellow = mat('shop_yellow', (.95, .70, .08), .1, .5)
dark = mat('shop_dark', (.10, .11, .12), .2, .55); grey = mat('shop_grey', (.45, .47, .50), .2, .5); black = mat('black_plastic', (.05, .05, .06), 0, .5)
steel = mat('steel', (.70, .72, .74), .9, .35); chrome = mat('chrome', (.85, .86, .88), 1, .25); rubber = mat('rubber', (.05, .05, .05), 0, .85)
nylon = mat('nylon', (.90, .88, .80), 0, .5); screen = mat('screen', (.05, .25, .35), 0, .3)
n = [0]
def nm():
    n[0] += 1; return 's%d' % n[0]
def b(x0, x1, y0, y1, z0, z1, m, p, bev=.003): return box(nm(), (x0+x1)/2, (y0+y1)/2, (z0+z1)/2, x1-x0, y1-y0, z1-z0, m, p, min(bev, (x1-x0)/4, (y1-y0)/4, (z1-z0)/4))
def t(a, c, r, m, p, seg=20, r1=None): return tube(nm(), a, c, r, r1, m, p, seg)

# --- The skate: three arms from a hub, a twin-roller caster under the end of each, the plate that turns on top
S = empty('skate', 0, 0, 0)
R = .140                                  # the casters' pivots from the middle
t((0, .066, 0), (0, .088, 0), .078, blue, S, 32)
for i in range(3):
    a = math.radians(90 + 120*i); cx, cz = R*math.cos(a), R*math.sin(a)
    for s in (-1, 1):                     # an arm: two bars from the hub to the caster's plate
        ox, oz = -math.sin(a)*.022*s, math.cos(a)*.022*s
        t((ox, .077, oz), (cx+ox, .077, cz+oz), .010, blue, S, 10)
    t((cx, .068, cz), (cx, .086, cz), .040, blue, S, 24)
    c = empty('skate_caster_%d' % i, cx, .068, cz, S)
    t((cx, .060, cz), (cx, .069, cz), .032, steel, c, 24)
    for s in (-1, 1):
        b(cx+s*.031-.002, cx+s*.031+.002, .020, .062, cz-.014, cz+.014, steel, c, .001)
        t((cx+s*.004, .027, cz), (cx+s*.027, .027, cz), .027, nylon, c, 24)
    b(cx-.033, cx+.033, .056, .062, cz-.020, cz+.020, steel, c, .001)
    t((cx-.036, .027, cz), (cx+.036, .027, cz), .006, steel, c, 10)
P = empty('skate_pad', 0, .088, 0, S)
t((0, .088, 0), (0, .102, 0), .084, steel, P, 36); t((0, .102, 0), (0, .110, 0), .080, rubber, P, 36)
for i in range(6):
    a = math.radians(60*i); t((.074*math.cos(a), .090, .074*math.sin(a)), (.074*math.cos(a), .1025, .074*math.sin(a)), .005, dark, P, 8)
empty('mark_grip_l', -.10, .078, 0, S); empty('mark_grip_r', .10, .078, 0, S)

# --- The toe jack: the toe looks at the machine (-z), he pumps from behind it (+z)
J = empty('toejack', 0, 0, 0)
b(-.115, .115, 0, .018, -.055, .145, red, J, .004)                    # its foot
for s in (-1, 1): b(*sorted((s*.115, s*.075)), 0, .014, -.120, -.050, red, J, .003)   # two tongues either side of the toe
b(-.062, .062, .018, .205, -.048, .062, red, J, .008)                 # the housing the toe's carriage runs down
for s in (-1, 1): b(*sorted((s*.062, s*.074)), .018, .235, -.052, .010, dark, J, .003)
t((0, .205, .008), (0, .222, .008), .036, dark, J, 24)
b(-.040, .040, .018, .085, .062, .125, red, J, .006)                  # the pump
t((0, .085, .098), (0, .118, .098), .013, chrome, J, 16)
b(.040, .058, .040, .056, .080, .096, steel, J, .002); t((.058, .048, .088), (.076, .048, .088), .009, black, J, 12)   # the release valve
t((-.050, .232, .036), (.050, .232, .036), .007, black, J, 12)        # the carrying handle
for s in (-1, 1): t((s*.050, .200, .036), (s*.050, .232, .036), .006, black, J, 10)
T = empty('jack_toe', 0, .027, -.052, J)
b(-.040, .040, .003, .027, -.120, -.048, steel, T, .003)              # the toe: its top is 27 mm up
b(-.055, .055, .003, .160, -.060, -.048, steel, T, .003)              # its carriage
t((0, .160, .008), (0, .226, .008), .024, chrome, T, 24)              # the ram, inside the housing until it goes up
b(-.045, .045, .150, .160, -.060, -.040, steel, T, .002); b(-.030, .030, .226, .238, -.060, .034, steel, T, .003)
b(-.030, .030, .155, .238, -.060, -.050, steel, T, .002)
L = empty('jack_lever', 0, .070, .125, J)
b(-.018, .018, .058, .082, .118, .140, dark, L, .002)
t((0, .070, .138), (0, .568, .946), .011, steel, L, 14); t((0, .463, .776), (0, .568, .946), .015, rubber, L, 16)   # 0.95 m long, so that he pumps standing: est.
b(-.004, .004, .076, .118, .096, .130, dark, L, .001)                 # the link to the pump's piston
empty('mark_lever_grip', 0, .516, .861, L); empty('mark_jack_grip', 0, .232, .036, J); empty('mark_toe', 0, .027, -.115, T)

# --- The tug: he walks behind its tiller (+z), what it moves is coupled at its front (-z)
G = empty('tug', 0, 0, 0)
W = .2465
b(-.175, .175, .075, .125, -.36, .17, dark, G, .006)                   # the frame
b(-.200, .200, .125, .400, -.33, .150, yellow, G, .022)                # the body: battery and motor
b(-.185, .185, .400, .425, -.30, .120, dark, G, .010)                  # its lid
for s in (-1, 1): b(*sorted((s*.200, s*.203)), .19, .34, -.24, .06, dark, G, .001)
for k in range(5): b(-.12, .12, .165+k*.030, .175+k*.030, .149, .152, dark, G, 0)   # the grille on his side
b(-.110, .110, .335, .385, -.333, -.329, black, G, 0)
b(-.030, .030, .075, .115, -.400, -.355, steel, G, .003)                # the coupling's arm and its hook
H = empty('tug_hook', 0, .110, -.400, G)
b(-.040, .040, .095, .125, -.440, -.395, steel, H, .004); t((0, .085, -.440), (0, .165, -.440), .014, chrome, H, 16)
t((0, .165, -.440), (0, .175, -.440), .020, red, H, 16)
for s, k in ((-1, 'l'), (1, 'r')):
    w = empty('tug_wheel_' + k, s*.205, .125, -.150, G)
    t((s*.1885, .125, -.150), (s*(W-.005), .125, -.150), .125, rubber, w, 36); t((s*.186, .125, -.150), (s*(W-.002), .125, -.150), .070, grey, w, 28)
    for i in range(5):
        a = math.radians(72*i); t((s*(W-.004), .125+.045*math.sin(a), -.150+.045*math.cos(a)), (s*W, .125+.045*math.sin(a), -.150+.045*math.cos(a)), .008, dark, w, 8)
t((-.186, .125, -.150), (.186, .125, -.150), .015, steel, G, 14)
for s in (-1, 1):                                                       # two casters at his end
    b(s*.130-.022, s*.130+.022, .070, .078, .100, .150, steel, G, .002)
    for e in (-1, 1): b(s*.130+e*.020-.002, s*.130+e*.020+.002, .030, .074, .108, .142, steel, G, .001)
    t((s*.130-.016, .040, .130), (s*.130+.016, .040, .130), .040, rubber, G, 24)
A = empty('tug_tiller', 0, .300, .150, G)
b(-.045, .045, .270, .335, .145, .185, dark, A, .006)
for s in (-1, 1): t((s*.030, .305, .170), (s*.030, 1.150, .400), .013, dark, A, 14)
b(-.075, .075, 1.115, 1.215, .375, .435, black, A, .014)                # its head: the display, the drive switch, the stop button
b(-.045, .045, 1.150, 1.200, .434, .4365, screen, A, 0); t((0, 1.210, .405), (0, 1.232, .405), .022, red, A, 20)
b(-.012, .012, 1.232, 1.272, .398, .412, yellow, A, .003)
for s in (-1, 1):
    t((s*.070, 1.160, .405), (s*.205, 1.160, .425), .016, rubber, A, 18); t((s*.075, 1.160, .400), (s*.075, 1.160, .425), .022, grey, A, 16)
    t((s*.205, 1.160, .425), (s*.212, 1.160, .426), .019, dark, A, 16)
    t((s*.200, 1.160, .428), (s*.200, 1.240, .485), .009, dark, A, 12); t((s*.200, 1.240, .485), (s*.070, 1.200, .428), .009, dark, A, 12)
b(-.05, .05, .905, .955, .325, .365, dark, A, .006)                     # the charger's lead goes in here
empty('mark_tug_l', -.140, 1.160, .415, A); empty('mark_tug_r', .140, 1.160, .415, A); empty('mark_hook', 0, .110, -.440, H)

# --- The short-fork hand pallet truck: he is behind its tiller (+z), the forks look at the machine (-z); its zero is at the forks' heel
K = empty('pallettruck', 0, 0, 0)
F = empty('pt_lift', 0, 0, 0, K)
for s in (-1, 1):
    c = s*.180
    b(c-.080, c+.080, .073, .085, -.755, .010, red, F, .004)                                   # a fork: its top, two sides, a sloped nose
    for e in (-1, 1): b(*sorted((c+e*.080, c+e*.074)), .035, .080, -.700, .010, red, F, .001)
    t((c-.062, .066, -.755), (c+.062, .066, -.755), .019, red, F, 18); b(c-.066, c+.066, .055, .082, -.800, -.750, red, F, .010)
    for e in (-1, 1): b(*sorted((c+e*.046, c+e*.040)), .032, .072, -.690, -.600, steel, F, .001)
    b(c-.075, c+.075, .073, .300, -.004, .022, red, F, .004)                                   # up to the frame
b(-.225, .225, .240, .380, .000, .030, red, F, .010); b(-.120, .120, .360, .430, .002, .110, red, F, .010)
for s in (-1, 1): b(*sorted((s*.105, s*.093)), .200, .400, .020, .110, red, F, .003)
W2 = empty('pt_steer', 0, 0, .130, K)
for s in (-1, 1):
    t((s*.022, .090, .130), (s*.075, .090, .130), .090, rubber, W2, 32); t((s*.020, .090, .130), (s*.077, .090, .130), .055, grey, W2, 24)
t((-.095, .090, .130), (.095, .090, .130), .011, steel, W2, 12)
b(-.060, .060, .186, .235, .085, .180, dark, W2, .006); t((0, .230, .130), (0, .330, .130), .034, grey, W2, 24)
t((0, .325, .130), (0, .400, .130), .022, chrome, W2, 20)                                      # the pump and its ram, up into the frame
for s in (-1, 1): b(*sorted((s*.050, s*.040)), .190, .285, .140, .215, dark, W2, .002)
T2 = empty('pt_tiller', 0, .260, .195, W2)
t((-.056, .260, .195), (.056, .260, .195), .013, steel, T2, 12); b(-.034, .034, .240, .330, .180, .218, dark, T2, .004)
t((0, .300, .205), (0, 1.030, .400), .019, red, T2, 18)
for s in (-1, 1):                                                                              # the loop he holds
    t((0, 1.020, .397), (s*.130, 1.095, .417), .012, red, T2, 12); t((s*.130, 1.095, .417), (s*.150, 1.205, .446), .012, red, T2, 12)
t((-.155, 1.205, .446), (.155, 1.205, .446), .016, rubber, T2, 18); t((.030, 1.060, .408), (.050, 1.185, .446), .007, black, T2, 10)
empty('mark_pt_l', -.095, 1.205, .446, T2); empty('mark_pt_r', .095, 1.205, .446, T2)
for s in (-1, 1):                                                                              # the rollers under the forks' ends
    r = empty('pt_roller_' + ('l' if s < 0 else 'r'), s*.180, .037, -.645, K)
    t((s*.180-.038, .037, -.645), (s*.180+.038, .037, -.645), .037, nylon, r, 24); t((s*.180-.046, .037, -.645), (s*.180+.046, .037, -.645), .008, steel, r, 10)

# --- Two skates on a tie bar, for the heavy machines (oven, placer, DEK: 90 mm under them): the pair is rolled in and out from the machine's side
# (from the machine's front: its own -x is the end he is at). The tie bar is a tube; pair_reach slides out of it along x (0 to -0.40 m) until the pull
# rod's hinge is before the machine's front, pair_rod on it turns about z there: flat out as it is here, upright at -90 degrees. mark_pair_l/r: his hands
def skate(p, x0, tag):
    t((x0, .066, 0), (x0, .088, 0), .078, blue, p, 32)
    for i in range(3):
        a = math.radians(90 + 120*i); cx, cz = x0 + R*math.cos(a), R*math.sin(a)
        for s in (-1, 1):
            ox, oz = -math.sin(a)*.022*s, math.cos(a)*.022*s; t((x0+ox, .077, oz), (cx+ox, .077, cz+oz), .010, blue, p, 10)
        t((cx, .068, cz), (cx, .086, cz), .040, blue, p, 24)
        c = empty('pair_caster_%s%d' % (tag, i), cx, .068, cz, p); t((cx, .060, cz), (cx, .069, cz), .032, steel, c, 24)
        for s in (-1, 1):
            b(cx+s*.031-.002, cx+s*.031+.002, .020, .062, cz-.014, cz+.014, steel, c, .001); t((cx+s*.004, .027, cz), (cx+s*.027, .027, cz), .027, nylon, c, 24)
        b(cx-.033, cx+.033, .056, .062, cz-.020, cz+.020, steel, c, .001); t((cx-.036, .027, cz), (cx+.036, .027, cz), .006, steel, c, 10)
    t((x0, .088, 0), (x0, .102, 0), .084, steel, p, 36); t((x0, .102, 0), (x0, .110, 0), .080, rubber, p, 36)
D = empty('skatepair', 0, 0, 0)
skate(D, -.45, 'l'); skate(D, .45, 'r')
t((-.560, .077, 0), (.372, .077, 0), .0125, blue, D, 18); t((-.575, .077, 0), (-.548, .077, 0), .017, steel, D, 18)      # the tie bar and its collar
Q = empty('pair_reach', -.575, .077, 0, D); t((-.575, .077, 0), (-.120, .077, 0), .0085, chrome, Q, 14)
V = empty('pair_rod', -.575, .077, 0, Q); t((-.575, .077, -.016), (-.575, .077, .016), .015, steel, V, 16)
t((-.575, .077, 0), (-1.505, .077, 0), .0095, chrome, V, 14); t((-1.505, .077, -.150), (-1.505, .077, .150), .014, rubber, V, 18)
empty('mark_pair_l', -1.505, .077, -.090, V); empty('mark_pair_r', -1.505, .077, .090, V)

groups = {}
for o in bpy.context.scene.objects:
    if o.type == 'MESH': groups.setdefault((o.parent.name if o.parent else '', o.data.materials[0].name), []).append(o)
for objs in groups.values():
    if len(objs) < 2: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
export('machine-mover')
