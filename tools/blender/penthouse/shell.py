# The LA penthouse's shell after Jeremiah's sheet A-401: floors, terraces, pool, fire pit, outriggers, curtain walls, roof, helipad.
#   PYTHONPATH=<numpy> blender -b --python tools/blender/penthouse/shell.py        (LOOK=<dir>: quick pictures too)
# Original work, CC0. Sizes: .claude/plans/la-penthouse-sizes.md ("est." there where the sheet gives none).
# Nodes: base (always there), front (the glass and piers), roof (hidden while he is inside), pad (helipad and drum),
#        door_w1..4, door_s1..2, door_k1..2 (sliding leaves), pool_water, spa_water
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plib import *
IW, ID = 30.0, 22.1            # the interior
WX, SZ = -4.6, 24.7            # the tower's west and south faces
CX, CZ, SHW, SHD = 19.48125, 12.3525, 1.9125, 1.7125   # the lift's shaft (js/ladowntown.js laShaftSize), left open in every floor
EX = 24.0                      # east of here the front runs out flush with the tower
B = 'base'
def holed(P, x0, x1, y0, y1, z0, z1, k, h=(CX - SHW / 2, CX + SHW / 2, CZ - SHD / 2, CZ + SHD / 2)):
    a, b, c, d = h
    slab(P, x0, x1, y0, y1, z0, c, k); slab(P, x0, x1, y0, y1, d, z1, k); slab(P, x0, a, y0 + .0004, y1 - .0004, c - .01, d + .01, k); slab(P, b, x1, y0 + .0004, y1 - .0004, c - .01, d + .01, k)
# --- the floor and the terraces' slab ---
holed(B, 0, 30.25, -1.1, -.02, -.25, 22.1, 'concrete'); slab(B, EX, 30.25, -1.1, -.02, 22.1, 24.95, 'concrete')
holed(B, .1, IW - .1, -.02, 0, .1, ID - .1, 'oak'); slab(B, EX + .1, IW - .1, -.02, 0, ID - .1, SZ - .1, 'oak')
slab(B, WX, 0, -1.1, -.04, -.25, 22.1, 'concrete'); slab(B, WX + .1, -.1, -.04, 0, 0, 22.1, 'paving')
PX0, PX1, PZ0, PZ1, PD = -3.4, 2.8, 23.0, 28.2, .45        # the fire pit
for a, b, c, d in ((WX, 11, 22.1, PZ0), (WX, 11, PZ1, 29.1), (WX, PX0, PZ0, PZ1), (PX1, 11, PZ0, PZ1)):
    slab(B, a, b, -1.1, -.04, c, d, 'concrete'); slab(B, a, b, -.04, 0, c, d, 'paving')
slab(B, PX0, PX1, -1.1, -PD - .04, PZ0, PZ1, 'concrete'); slab(B, PX0, PX1, -PD - .04, -PD, PZ0, PZ1, 'travertine')
slab(B, 11, EX, -1.1, -.04, 22.1, 24.4, 'concrete'); slab(B, 11, EX, -.04, 0, 22.1, 24.4, 'paving')
# --- the pool: a trough 4.8 m out from the tower, clear on three sides ---
W0, W1, Z0, Z1 = -9.1, -4.9, 3.6, 15.6
slab(B, W0 - .6, WX, -2.7, -1.6, Z0 - .4, 18.9, 'concrete')                        # its floor, standing out as a ledge
mesh(B, [(W0 - .6, -2.7, Z0 - .4), (WX, -2.7, Z0 - .4), (WX, -3.4, Z0 - .4), (W0 - .6, -2.7, 18.9), (WX, -2.7, 18.9), (WX, -3.4, 18.9)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 5, 3)], 'concrete')
slab(B, W1, WX, -1.6, 0, Z0 - .15, 18.9, 'concrete')                                # the wall on the deck's side
slab(B, W0, W1, -1.6, -1.58, Z0, Z1, 'pooltile'); slab(B, W1 - .02, W1, -1.58, -.05, Z0, Z1, 'pooltile')
for a in ((W0 - .15, W0, Z0 - .15, Z1 + .15), (W0, W1, Z0 - .15, Z0), (W0, W1, Z1, Z1 + .15)): slab(B, a[0], a[1], -1.6, 0, a[2], a[3], 'acrylic')
for a in ((W0 - .2, W0 + .06, Z0 - .2, Z1 + .2), (W0 + .06, WX, Z0 - .2, Z0 + .06), (W0 + .06, WX, Z1 - .06, Z1 + .2), (W1 - .06, WX, Z0 + .06, Z1 - .06)): slab(B, a[0], a[1], 0, .05, a[2], a[3], 'travertine')
# broad steps over the whole north end: a first one 0.9 deep to step down on from the deck, then four of 0.32, six risers of 0.25 and 0.27
STEP, TREAD = .25, .32
for i in range(5): slab(B, W0, W1 - .02, -1.58, -STEP - .266 * i, Z0 if i == 0 else Z0 + .9 + TREAD * (i - 1), Z0 + .9 + TREAD * i, 'pooltile')
# their handrail, one bent steel tube of 42 mm: from the deck over the rim, then down along the steps (his left hand on it, js/lapenthouserooms.js)
RX, RZ = -5.6, 4.42
def rod(pts, r=.021): tube(B, pts, r, 'steel', 12)
rod([(-4.42, .0, RZ), (-4.42, .82, RZ), (-4.44, .87, RZ), (-4.49, .9, RZ), (-5.45, .68, RZ), (-5.54, .66, RZ + .02), (RX, .645, RZ + .09), (RX, .58, RZ + .2), (RX, -.46, RZ + 1.46), (RX, -.52, RZ + 1.5), (RX, -.6, RZ + 1.51), (RX, -1.58, RZ + 1.51)])
rod([(RX, .63, RZ + .11), (RX, -.25, RZ + .05)])
for x, y, z in ((-4.42, 0, RZ), (RX, -1.58, RZ + 1.51), (RX, -.25, RZ + .05)): cyl(B, .05, y, y + .012, x, z, 'steel', 16)
# the ladder at the deep end: two steel rails over the rim, four treads
LZ = 14.55
for z in (LZ - .25, LZ + .25): rod([(-4.42, 0, z), (-4.42, .62, z), (-4.45, .7, z), (-4.52, .755, z), (-4.62, .775, z), (-4.86, .775, z), (-4.96, .755, z), (-5.03, .7, z), (-5.06, .62, z), (-5.06, -1.22, z)]); cyl(B, .05, 0, .012, -4.42, z, 'steel', 16); rod([(-5.06, -1.0, z), (-4.92, -1.0, z)], .014)
for i in range(4): slab(B, -5.12, -5.03, -.34 - .27 * i, -.315 - .27 * i, LZ - .24, LZ + .24, 'steel')
for z in (7.0, 9.2, 11.4, 13.4): kb.cyl(B, .13, .02, W1 - .03, -.75, z, M('steel'), verts=18, axis='x'); kb.cyl(B, .1, .03, W1 - .035, -.75, z, M('poollamp'), verts=18, axis='x')   # underwater lamps in the deck's side
kb.cyl(B, .1, .03, -4.92, -.3, 18.2, M('poollamp'), verts=18, axis='x')
slab('pool_water', W0 + .005, W1 - .025, -1.57, -.07, Z0 + .005, Z1 - .005, 'water')
# --- the spa pool beside it ---
SX0, SX1, SZ0, SZ1 = -7.5, -4.9, 16.0, 18.6
slab(B, SX0 - .15, SX1, -1.6, -.95, SZ0 - .2, SZ1 + .3, 'concrete'); slab(B, SX0, SX1, -.95, -.93, SZ0, SZ1, 'pooltile')
for a in ((SX0 - .15, SX0, SZ0 - .2, SZ1 + .15), (SX0, SX1, SZ1, SZ1 + .15)): slab(B, a[0], a[1], -.95, 0, a[2], a[3], 'acrylic')
slab(B, SX0, SX1, -.95, 0, SZ0 - .2, SZ0, 'concrete')
slab(B, SX0 - .15, W1 - .02, -1.58, -.05, Z1 - .02, Z1, 'pooltile')                  # (the pool's end wall where the spa stands behind it: tiled, or its bare concrete is seen through the clear wall)
for a in ((SX0, SX0 + .4, SZ0, SZ1), (SX1 - .4, SX1, SZ0, SZ1), (SX0 + .4, SX1 - .4, SZ1 - .4, SZ1)): slab(B, a[0], a[1], -.93, -.5, a[2], a[3], 'pooltile')
for a in ((SX0 - .2, SX0 + .06, SZ0, SZ1 + .2), (SX0 + .06, WX, SZ1 - .06, SZ1 + .2), (SX1 - .06, WX, SZ0, SZ1 - .06)): slab(B, a[0], a[1], 0, .05, a[2], a[3], 'travertine')
for i in range(3): slab(B, SX1 - .3 * (i + 1), SX1 - .3 * i, -.93, -.25 - .23 * i, 16.75, 17.75, 'pooltile')          # its steps, four risers of about 0.23, and their rail
rod([(-4.42, 0, 16.6), (-4.42, .82, 16.6), (-4.45, .88, 16.6), (-4.52, .9, 16.6), (-5.75, .22, 16.6), (-5.8, .16, 16.6), (-5.81, .08, 16.6), (-5.81, -.93, 16.6)]); cyl(B, .05, 0, .012, -4.42, 16.6, 'steel', 16)
slab('spa_water', SX0 + .005, SX1 - .005, -.92, -.07, SZ0 + .005, SZ1 - .005, 'water')
# --- fire pit: two steps down on the house's side, travertine seats, gas fire, fire bowl ---
for k in range(2): slab(B, PX0 + .75, PX1 - .75, -PD, -PD * (k + 1) / 3, PZ0, PZ0 + (.8 if k else .4), 'travertine')   # three risers of 0.15, right across between the seats
def seat(x0, x1, z0, z1, back):                             # (their cushions are in terrace.py)
    slab(B, x0, x1, -PD, -PD + .3, z0, z1, 'travertine')
    b = dict(w=(x0, x0 + .06, z0, z1), e=(x1 - .06, x1, z0, z1), s=(x0, x1, z1 - .06, z1))[back]
    slab(B, b[0], b[1], -PD + .3, .36, b[2], b[3], 'travertine')
seat(PX0, PX0 + .85, PZ0 + .1, 26.9, 'w'); seat(PX1 - .85, PX1, PZ0 + .1, PZ1, 'e'); seat(-.2, PX1 - .85, PZ1 - .85, PZ1, 's')
FX, FZ = -.3, 25.7
FY = -PD + .42                                               # the pit's table: a tray 12 cm deep with a gas pipe under the stones (its flames: js/lapenthouselook.js)
for a in ((FX - .85, FX + .85, FZ - .5, FZ - .25), (FX - .85, FX + .85, FZ + .25, FZ + .5), (FX - .85, FX - .6, FZ - .25, FZ + .25), (FX + .6, FX + .85, FZ - .25, FZ + .25)): slab(B, a[0], a[1], -PD, FY, a[2], a[3], 'travertine')
slab(B, FX - .6, FX + .6, FY - .14, FY - .12, FZ - .25, FZ + .25, 'black'); lava(B, FX - .57, FX + .57, FZ - .22, FZ + .22, FY - .1, 190); rod([(FX - .5, FY - .02, FZ), (FX + .5, FY - .02, FZ)], .011)
BX, BZ = -2.35, 27.45
turned(B, ((.3, -PD), (.34, -PD + .03), (.47, -PD + .3), (.56, -PD + .5), (.545, -PD + .51), (.5, -PD + .44), (.0001, -PD + .42)), BX, BZ, 'bronze', 32)
lava(B, BX - .46, BX + .46, BZ - .46, BZ + .46, -PD + .43, 190, inside=lambda x, z: math.hypot(x - BX, z - BZ) < .45)
# --- planting beds (the plants are the game's own, js/lapenthouserooms.js) ---
for a in ((WX + .15, -3.1, 19.4, 22.4), (3.4, 10.8, 25.4, 28.9), (WX + .15, -2.8, .15, 1.6)):
    slab(B, *a[:2], 0, .35, *a[2:], 'travertine'); slab(B, a[0] + .1, a[1] - .1, .35, .38, a[2] + .1, a[3] - .1, 'soil')
# --- glass guards round the terraces ---
rail(B, 'z', WX + .06, .06, Z0 - .25); rail(B, 'x', .06, WX + .06, -.1); rail(B, 'z', WX + .06, 18.95, 29.04); rail(B, 'x', 29.04, WX + .06, 10.94)
rail(B, 'z', 10.94, 24.46, 29.04); rail(B, 'x', 24.34, 10.94, EX - .1)
# --- outriggers, cross beams, the services chase between them ---
for x in (12.6, 17.2, 21.8): slab(B, x - .5, x + .5, -1.75, -.35, 23.6, 29.6, 'concrete')
for z in (26.0, 27.9): slab(B, 11.2, 23.2, -1.35, -.45, z - .3, z + .3, 'concrete')
for x in (-3.4, 1.0, 5.4, 9.8): mesh(B, [(x - .3, -1.1, SZ - .1), (x - .3, -1.1, 28.9), (x - .3, -2.6, SZ - .1), (x + .3, -1.1, SZ - .1), (x + .3, -1.1, 28.9), (x + .3, -2.6, SZ - .1)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 5, 3)], 'concrete')
slab(B, 11.0, 12.1, -1.1, -.6, 24.4, 25.7, 'concrete')
for x0 in (13.1, 17.7): slab(B, x0, x0 + 3.6, -1.3, -1.2, 24.4, 25.7, 'steel'); slab(B, x0 + .3, x0 + 1.9, -1.2, -.55, 24.6, 25.5, 'steel'); slab(B, x0 + 2.2, x0 + 3.2, -1.2, -.7, 24.6, 25.5, 'zinc')
for z in (24.55, 24.75): kb.cyl(B, .06, 9.4, 17.4, -.42, z, M('bronze'), verts=8, axis='x')
# --- piers and the open sides' glass, closed (the sheet's model is a cutaway) ---
G = 'front'; H, H1, L2, RF = 7.2, 3.4, 3.8, 7.9
for x, z in ((0, 13.5), (0, 21.8), (9.6, 21.8)): slab(G, x - .4, x + .4, 0, H, z - .4, z + .4, 'plaster')
T = (2.5, 3.6, 6.1)
wall_glass(G, 'z', 0, .25, 13.1, 0, H, T, bay=2.45, door=(5.2, 11.2, 2.4), over=3.0); wall_glass(G, 'z', 0, 13.9, 21.4, 0, H, T, bay=1.9)
wall_glass(G, 'x', 21.9, .4, 9.2, 0, H, T, bay=1.9, door=(3.3, 6.3, 2.4), over=3.0); wall_glass(G, 'x', 21.9, 10.0, 20.4, 0, H1, (2.5,), door=(12.6, 15.6, 2.4))
wall_glass(G, 'x', 21.9, 10.0, EX, L2, H, (4.8,))
slab(G, 10.0, EX, H1, L2, 21.6, 22.1, 'plaster')
for i in range(4): leaf('door_w%d' % (i + 1), 'z', .05 if i in (0, 3) else -.05, 5.2 + i * 1.5, 6.7 + i * 1.5, 0, 2.4)
for n, x0 in (('s', 3.3), ('k', 12.6)):
    for i in range(2): leaf('door_%s%d' % (n, i + 1), 'x', 21.85 if i else 21.95, x0 + i * 1.5, x0 + 1.5 + i * 1.5, 0, 2.4)
# (the wine room's window in its plastered wall, and the end wall where the front steps out to the tower's face)
for a in ((20.4, EX, 0, .5), (20.4, EX, 2.9, H1), (20.4, 20.7, .5, 2.9), (23.6, EX, .5, 2.9)): slab(G, a[0], a[1], a[2], a[3], 21.7, 22.1, 'plaster')
wall_glass(G, 'x', 21.9, 20.7, 23.6, .5, 2.9, (2.1,), bay=1)
slab(G, EX - .15, EX + .25, 0, RF + .7, 22.1, SZ, 'plaster')
wall_glass(G, 'x', SZ - .1, EX + .25, IW - .1, 0, RF + .4, (3.4, 3.8, 7.2)); wall_glass(G, 'z', IW - .1, .1, SZ - .1, 0, RF + .4, (3.4, 3.8, 7.2))
for ax, at, a, b in (('x', SZ - .16, EX + .25, IW - .1), ('z', IW - .16, .1, SZ - .1), ('x', .16, 10.6, IW - .1)):
    for y0, y1 in ((H1, L2), (H, RF)): slab(G, *((a, b, y0, y1, at - .02, at + .02) if ax == 'x' else (at - .02, at + .02, y0, y1, a, b)), 'spandrel')
# (the north side: plastered at the salon, two tall windows each side of the chimney, then the curtain wall)
fr = kb.Frame(5.3, .15, 0); win = [dict(x=x - 5.3, w=1.7, y0=.1, y1=7.0) for x in (1.75, 7.35)]
kb.wall(G, 10.6, RF + .4, .3, win, M('plaster'), fr=fr)
for x in (1.75, 7.35): wall_glass(G, 'x', .15, x - .85, x + .85, .1, 7.0, (3.2, 4.0, 6.1), bay=.85); slab(G, x - .85, x + .85, 3.2, 4.0, .13, .19, 'plaster')
wall_glass(G, 'x', .1, 10.6, IW - .1, 0, RF + .4, (3.4, 3.8, 7.2))
# --- the upper floor: its slab, the mezzanine's edge (the rooms' own files bring the rest) ---
U = 'upper'
holed(U, 14.2, IW - .2, H1, L2 - .02, .3, 21.6, 'plaster'); slab(U, 10.0, 14.2, H1, L2 - .02, .3, 10.4, 'plaster'); slab(U, 10.0, 14.2, H1, L2 - .02, 16.4, 21.6, 'plaster'); slab(U, EX + .25, IW - .2, H1, L2 - .02, 21.6, SZ - .2, 'plaster')
holed(U, 14.2, IW - .2, L2 - .02, L2, .3, 21.6, 'oak'); slab(U, 10.0, 14.2, L2 - .02, L2, .3, 10.4, 'oak'); slab(U, 10.0, 14.2, L2 - .02, L2, 16.4, 21.6, 'oak'); slab(U, EX + .25, IW - .2, L2 - .02, L2, 21.6, SZ - .2, 'oak')
# --- the roof ---
R = 'roof'
ST = (18.5, 23.4, 8.4, 13.7)                                     # the lift and the fire stair come up here, inside the drum
holed(R, -.1, IW, H + .02, RF - .02, -.1, 22.1, 'concrete', ST); slab(R, EX, IW, H + .02, RF - .02, 22.1, SZ, 'concrete')
holed(R, .2, IW - .2, H, H + .02, .3, 21.7, 'plaster', ST); slab(R, EX + .2, IW - .2, H, H + .02, 21.69, SZ - .2, 'plaster'); holed(R, .2, IW - .2, RF - .02, RF, .2, 21.8, 'gravel', ST)
for i in range(4):
    for j in range(8): kb.cyl(R, .06, .012, 1.6 + i * 2.4, H - .006, 1.6 + j * 2.6, M('downlight'), verts=12)
for a in ((-.25, .15, -.25, 22.35), (.15, IW + .1, -.25, .15), (.15, EX + .25, 21.95, 22.35)): slab(R, a[0], a[1], H + .02, 8.6, a[2], a[3], 'plaster')
slab(R, -.28, .18, 8.6, 8.64, -.28, 22.38, 'zinc'); slab(R, .18, IW + .1, 8.6, 8.64, -.28, .18, 'zinc'); slab(R, .18, EX + .25, 8.6, 8.64, 21.92, 22.38, 'zinc')
for a in ((IW - .15, IW + .1, .15, SZ + .1), (EX - .15, IW - .15, SZ - .15, SZ + .1)): slab(R, a[0], a[1], RF + .3, 8.6, a[2], a[3], 'plaster')
# (the raised block over the library and the stair, with its rooflight)
for a in ((9.6, 9.95, 4.0, 14.4), (15.7, 16.05, 4.0, 14.4), (9.95, 15.7, 4.0, 4.35), (9.95, 15.7, 14.05, 14.4)): slab(R, a[0], a[1], RF, 9.45, a[2], a[3], 'plaster')
slab(R, 10.6, 15.0, RF, RF + .3, 5.0, 7.0, 'zinc'); slab(R, 10.7, 14.9, RF + .3, RF + .33, 5.1, 6.9, 'glass')   # (open above: the plant stands sunk in it, roof.py)
# (the green roof, a timber deck, windbreaks)
slab(R, 14.6, 20.0, RF, RF + .16, 15.0, 21.8, 'sedum'); slab(R, 23.4, IW - .3, RF, RF + .16, 19.0, SZ - .3, 'sedum'); slab(R, 20.0, 23.4, RF, RF + .1, 15.7, 21.8, 'deck'); slab(R, 20.0, IW - .3, RF, RF + .03, 14.4, 15.7, 'deck'); slab(R, 27.5, IW - .3, RF, RF + .03, 15.7, 18.6, 'deck')   # (the path from the drum's door to the steel stair)
rail(R, 'x', 22.1, 14.4, EX - .2, 8.64, .55); rail(R, 'z', 14.4, 15.0, 21.9, RF, 1.3)
# --- the helipad: 16.2 m across, on its drum, a safety net all round, a stair up ---
P, HX, HZ, HY = 'pad', 21.3, 9.4, 11.6
A = math.degrees(.55 / 4.75)
ring(P, 4.6, 4.9, RF, HY - .5, HX, HZ, 'plaster', 90 + A, 450 - A, n=44); ring(P, 4.6, 4.9, RF + 2.15, HY - .5, HX, HZ, 'plaster', 90 - A, 90 + A, n=3)
DP = 'door_pad'                                                   # it turns about its west edge, outwards
slab(DP, HX - .46, HX + .46, RF + .03, RF + 2.1, HZ + 4.70, HZ + 4.75, 'zinc')
for q in (-1, 1): f = HZ + 4.725 + q * .025; slab(DP, HX + .34, HX + .38, RF + .97, RF + 1.13, *sorted((f, f + q * .008)), 'steel'); slab(DP, HX + .22, HX + .37, RF + 1.05, RF + 1.07, *sorted((f + q * .045, f + q * .061)), 'steel'); kb.cyl(DP, .009, .05, HX + .36, RF + 1.06, f + q * .03, M('steel'), verts=10, axis='z')
for x in (-.5, .46): slab(P, HX + x, HX + x + .04, RF + .02, RF + 2.15, HZ + 4.62, HZ + 4.8, 'black')
cyl(P, 8.1, HY - .35, HY - .005, HX, HZ, 'concrete', 64); cyl(P, 5.6, HY - .75, HY - .35, HX, HZ, 'concrete', 48, r2=7.6)
cyl(P, 8.08, HY - .005, HY, HX, HZ, 'padwhite', 64)
ring(P, 3.9, 4.25, HY, HY + .006, HX, HZ, 'padred', n=64); ring(P, 7.6, 7.8, HY, HY + .006, HX, HZ, 'padwhite', n=64)
for a in (-30, 150): ring(P, 5.0, 5.35, HY, HY + .006, HX, HZ, 'padyellow', a, a + 60, n=16)
for x in (-.95, .95): slab(P, HX + x - .2, HX + x + .2, HY, HY + .006, HZ - 1.5, HZ + 1.5, 'padred')
slab(P, HX - .75, HX + .75, HY, HY + .006, HZ - .2, HZ + .2, 'padred')
for a in (20, 200):                                                # two fire monitors on brackets outside the edge, lower than the deck's lights can be hit
    c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); mx, mz = HX + c * 8.75, HZ + q * 8.75
    bar(P, (HX + c * 8.0, HY - .3, HZ + q * 8.0), (mx, HY - .3, mz), .1, 'steel'); cyl(P, .07, HY - .3, HY + .1, mx, mz, 'padred', 10); cyl(P, .12, HY - .02, HY + .08, mx, mz, 'padred', 12)
    bar(P, (mx, HY + .06, mz), (mx - c * .55, HY + .22, mz - q * .55), .09, 'padred')
GAP = (59, 96)                                                    # degrees: where the stair comes up, 2.1 m of air over its steps
N = 24
for i in range(N):
    a = math.radians(i * 15 + 7.5); c, s = math.cos(a), math.sin(a)
    if GAP[0] - 4 < i * 15 + 7.5 < GAP[1] + 4: continue
    bar(P, (HX + c * 8.05, HY - .2, HZ + s * 8.05), (HX + c * 9.6, HY - .02, HZ + s * 9.6), .07, 'steel')
ring(P, 8.12, 9.55, HY - .2, HY - .17, HX, HZ, 'net', GAP[1], 360 + GAP[0], n=48, lift=.17); ring(P, 9.55, 9.62, HY - .06, HY + .02, HX, HZ, 'steel', GAP[1], 360 + GAP[0], n=48)
for i in range(16):
    a = math.radians(i * 22.5); cyl(P, .07, HY, HY + .05, HX + math.cos(a) * 7.95, HZ + math.sin(a) * 7.95, 'padlight', 10)
SX = 20.4                                                         # the stair: 22 risers of 0.168, treads 0.28, going up from east to west
slab(P, SX - .1, SX + 1.3, HY - .12, HY - .006, 16.7, 18.3, 'steel')
for i in range(21): slab(P, SX + 1.3 + i * .28, SX + 1.6 + i * .28, HY - (i + 1) * 3.7 / 22 - .04, HY - (i + 1) * 3.7 / 22, 17.2, 18.3, 'steel')
for z in (17.17, 18.33):
    bar(P, (SX + 1.3, HY - .15, z), (SX + 1.3 + 21 * .28, RF + .05, z), .05, 'zinc'); bar(P, (SX + 1.3, HY + .95, z), (SX + 1.3 + 21 * .28, RF + 1.12, z), .04, 'steel')
    for i in range(0, 22, 3): slab(P, SX + 1.4 + i * .28, SX + 1.43 + i * .28, HY - (i + 1) * 3.7 / 22, HY + .95 - i * 3.53 / 21, z - .015, z + .015, 'steel')
for x, z in ((SX - .1, 18.27), (SX + .58, 18.27), (SX + 1.27, 18.27), (SX - .1, 17.6)): slab(P, x, x + .03, HY - .006, HY + 1.0, z, z + .03, 'steel')
slab(P, SX - .1, SX - .07, HY + .97, HY + 1.0, 17.6, 18.27, 'steel'); slab(P, SX - .1, SX - .07, HY + .48, HY + .5, 17.6, 18.27, 'steel'); slab(P, SX - .1, SX + 1.3, HY + .48, HY + .5, 18.28, 18.295, 'steel')
slab(P, SX - .1, SX + 1.3, HY + .97, HY + 1.0, 18.27, 18.3, 'steel')
slab(P, SX + .1, SX + .18, RF, HY - .12, 18.1, 18.18, 'steel'); slab(P, SX + 1.1, SX + 1.18, RF, HY - .12, 18.1, 18.18, 'steel')
out('shell', smooth=30, source='sheet A-401')
if os.environ.get('LOOK'):
    d = os.environ['LOOK']; look(d + '/shell-a.png', (-31, 28, 50), (10, 1.5, 13.5), 31); look(d + '/shell-b.png', (-31, 28, 50), (10, 1.5, 13.5), 31, hide=('roof', 'pad'))
