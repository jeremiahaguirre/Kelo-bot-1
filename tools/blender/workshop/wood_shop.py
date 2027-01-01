# Kelo-1 — tools/blender/workshop/wood_shop.py  (CC0, own work, no brand marks)
# The rest of the woodshop (north building, floor 3) at real size, one GLB each (wood-<name>.glb):
#   bandsaw      an 18 in bandsaw: 36 x 30 in overall, 77-3/4 in high, table 20 x 26 in at 38 in (Laguna 18BX, lagunatools.com,
#                woodcraft.com). Its throat faces him: he feeds the board across in front of him, left to right
#   drillpress   a 17 in floor drill press: 19 in wide, 28-1/2 in deep, 65 in high, table 14 x 19 in (JET JDP-17, jettools.com)
#   routertable  a 24 x 32 in router table with a 36 in fence (Kreg PRS1045, kregtool.com); height 0.92 m, inside its stand's
#                31-39 in range
#   sanders      an oscillating edge sander: 51 x 26-1/2 x 44 in (JET OES-80CS, woodcraft.com)
#   bench        a cabinetmaker's bench, 1945 x 740 x 900 mm (Sjöbergs Elite 2000, sautershop.com)
#   dust         a cyclone dust collector, 47 x 30 x 87 in (Oneida V-1500, leevalley.com)
#   lumberrack 2.40 x 0.75 x 2.20 m, clamprack 1.60 x 0.22 x 1.85, spraybooth 2.40 x 1.50 x 2.40, dryingrack
#   0.90 x 0.55 x 1.60 m, assemblytable 1.20 x 0.50 x 0.35: est., no sheet found
# Three.js axes, metres, he stands at +z. Marks as in wood_milling.py (mark_feed_a / mark_feed_b, mark_stand).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

IN = 0.0254
def mats():
    return dict(
        iron=mat('cast_iron', (0.20, 0.21, 0.23), metal=0.55, rough=0.55),
        paint=mat('machine_paint', (0.26, 0.29, 0.33), metal=0.3, rough=0.45),
        top=mat('machined_iron', (0.62, 0.63, 0.65), metal=0.8, rough=0.35),
        steel=mat('steel', (0.72, 0.73, 0.75), metal=0.9, rough=0.3),
        black=mat('black_plastic', (0.05, 0.05, 0.06), rough=0.5),
        red=mat('stop_red', (0.75, 0.08, 0.06), rough=0.45),
        wood=mat('ash_handle', (0.72, 0.55, 0.36), rough=0.6),
        maple=mat('bench_maple', (0.80, 0.66, 0.46), rough=0.5),
        cherry=mat('cherry', (0.55, 0.28, 0.16), rough=0.6),
        rack=mat('rack_navy', (0.10, 0.16, 0.30), metal=0.3, rough=0.5),
        mdf=mat('mdf_top', (0.58, 0.44, 0.30), rough=0.8),
        belt=mat('sanding_belt', (0.55, 0.34, 0.20), rough=0.95),
        white=mat('booth_white', (0.86, 0.87, 0.88), rough=0.5),
        filt=mat('booth_filter', (0.70, 0.74, 0.76), rough=0.95),
        lamp=mat('booth_lamp', (1.0, 0.96, 0.85), rough=0.4),
        duct=mat('duct_steel', (0.66, 0.68, 0.70), metal=0.8, rough=0.35),
        yellow=mat('guard_yellow', (0.85, 0.65, 0.10), rough=0.5),
    )
L = 24 * IN            # the board as the mitre saw leaves it: 24 x 3-1/2 x 3/4 in

# --- Bandsaw: the wheels' plane is across his view (z, y); the column at the back, the blade in front of it ---
reset(); M = mats()
T = 38 * IN; H = 77.75 * IN; BZ = 0.10; WZ = BZ - 9 * IN       # table top, height, the blade's line, the wheels' middle
box('base', 0, 0.02, -0.10, 27 * IN, 0.04, 20 * IN, M['iron'])
box('lower_housing', 0, 0.44, WZ, 0.20, 0.80, 0.62, M['paint'], bevel=0.015)
box('column', 0, 1.10, -0.385, 0.16, 0.90, 0.13, M['paint'], bevel=0.01)
box('upper_housing', 0, H - 0.27, WZ, 0.20, 0.54, 0.62, M['paint'], bevel=0.02)
box('motor', 0, 0.45, -0.475, 0.22, 0.24, 0.07, M['black'])
tube('motor_can', (-0.29, 0.45, -0.30), (-0.10, 0.45, -0.30), 0.10, m=M['black'])
tube('tension_wheel', (0.10, H - 0.25, -0.30), (0.17, H - 0.25, -0.30), 0.06, m=M['black'])
box('table', 0, T - 0.025, 0.096, 26 * IN, 0.05, 20 * IN, M['top'], bevel=0.004)
box('trunnion', 0, T - 0.09, 0.02, 0.24, 0.09, 0.26, M['iron'])
box('front_rail', 0, T - 0.03, 0.375, 30 * IN, 0.05, 0.05, M['steel'])
box('fence', 0, T + 0.06, BZ - 1.75 * IN - 0.012, 22.5 * IN, 0.12, 0.024, M['steel'], bevel=0.003)
box('blade_strip', 0, (T + H - 0.54) / 2, BZ, 0.019, H - 0.54 - T + 0.04, 0.0012, M['steel'])
tube('guide_post', (0.03, T + 0.18, BZ - 0.03), (0.03, H - 0.50, BZ - 0.03), 0.014, m=M['steel'])
box('guide_block', 0.01, T + 0.17, BZ - 0.01, 0.07, 0.07, 0.06, M['black'])
wh = empty('wheel_top', 0, H - 0.27, WZ)
tube('wheel_disc', (0.102, H - 0.27, WZ), (0.108, H - 0.27, WZ), 0.05, m=M['steel'], parent=wh)
box('switch', 0.10, 1.30, -0.36, 0.05, 0.10, 0.06, M['red'])
empty('mark_feed_a', -0.03 - L / 2, T, BZ - 1.75 * IN)
empty('mark_feed_b', 0.03 + L / 2, T, BZ - 1.75 * IN)
empty('mark_stand', -0.24, 0, 0.50)
export('wood-bandsaw')

# --- Drill press: the quill comes down (the node arm) ---
reset(); M = mats()
T = 0.90; H = 65 * IN; SZ = 0.035; CZ = SZ - 0.215
box('base', 0, 0.025, -0.05, 0.483, 0.05, 0.50, M['iron'], bevel=0.008)
tube('column', (0, 0.05, CZ), (0, H - 0.12, CZ), 0.0365, m=M['steel'])
box('table', 0, T - 0.02, SZ, 19 * IN, 0.04, 14 * IN, M['top'], bevel=0.004)
box('table_arm', 0, T - 0.07, -0.09, 0.09, 0.07, 0.22, M['iron'])
box('fence', 0, T + 0.03, SZ - 1.75 * IN - 0.01, 0.46, 0.06, 0.02, M['wood'])
box('head', 0, H - 0.20, -0.06, 0.22, 0.24, 0.40, M['paint'], bevel=0.03)
box('belt_cover', 0, H - 0.05, -0.13, 0.24, 0.10, 0.62, M['paint'], bevel=0.03)
tube('motor', (0, H - 0.32, -0.40), (0, H - 0.10, -0.40), 0.09, m=M['black'])
box('switch', 0.05, H - 0.16, 0.145, 0.05, 0.05, 0.01, M['red'])
hub = empty('feed_hub', 0.12, H - 0.25, SZ)
tube('feed_shaft', (0.05, H - 0.25, SZ), (0.145, H - 0.25, SZ), 0.022, m=M['steel'], parent=hub)
for i in range(3):
    a = i * 2.0944 + 0.5
    e = (0.135, H - 0.25 + 0.20 * math.sin(a), SZ + 0.20 * math.cos(a))
    tube('feed_handle_%d' % i, (0.135, H - 0.25, SZ), e, 0.006, m=M['steel'], parent=hub)
    tube('feed_knob_%d' % i, e, (0.165, e[1], e[2]), 0.016, m=M['black'], parent=hub)
arm = empty('arm', 0, T + 0.22, SZ)
tube('quill', (0, T + 0.26, SZ), (0, H - 0.30, SZ), 0.026, m=M['steel'], parent=arm)
tube('chuck', (0, T + 0.15, SZ), (0, T + 0.26, SZ), 0.028, m=M['top'], parent=arm)
b = empty('bit', 0, T + 0.10, SZ, parent=arm)
tube('bit_shank', (0, T + 0.05, SZ), (0, T + 0.15, SZ), 0.005, m=M['steel'], parent=b)
empty('mark_feed_a', 0.12, T, SZ - 1.75 * IN)
empty('mark_feed_b', 0.0, T, SZ - 1.75 * IN)
empty('mark_stand', 0, 0, 0.36)
export('wood-drillpress')

# --- Router table: fed right to left along the fence ---
reset(); M = mats()
T = 0.92; FZ = 0.075
for i, (x, z) in enumerate(((-0.33, -0.23), (0.33, -0.23), (-0.33, 0.23), (0.33, 0.23))):
    box('leg_%d' % i, x, (T - 0.03) / 2, z, 0.05, T - 0.03, 0.05, M['black'])
for i, z in enumerate((-0.23, 0.23)):
    box('stretcher_%d' % i, 0, 0.18, z, 0.64, 0.05, 0.03, M['black'])
    box('apron_%d' % i, 0, T - 0.07, z, 0.64, 0.07, 0.03, M['black'])
box('table', 0, T - 0.0143, 0, 32 * IN, 0.0286, 24 * IN, M['mdf'], bevel=0.004)
box('insert_plate', 0, T - 0.003, FZ, 0.298, 0.0064, 0.235, M['top'])
for s, n in ((-1, 'l'), (1, 'r')):
    box('fence_' + n, s * 0.249, T + 0.045, FZ - 0.02, 0.416, 0.09, 0.04, M['steel'], bevel=0.003)
box('fence_back', 0, T + 0.04, FZ - 0.052, 36 * IN, 0.08, 0.03, M['steel'])
box('dust_box', 0, T + 0.05, FZ - 0.108, 0.12, 0.09, 0.09, M['black'])
tube('router_body', (0, T - 0.32, FZ - 0.005), (0, T - 0.03, FZ - 0.005), 0.055, m=M['black'])
b = empty('bit', 0, T + 0.015, FZ - 0.005)
box('bit_wings', 0, T + 0.012, FZ - 0.005, 0.030, 0.022, 0.006, M['steel'], parent=b)
tube('bit_shank', (0, T - 0.02, FZ - 0.005), (0, T + 0.02, FZ - 0.005), 0.006, m=M['steel'], parent=b)
box('switch', 0.30, T - 0.08, 0.25, 0.09, 0.07, 0.03, M['red'])
empty('mark_feed_a', 0.04 + L / 2, T, FZ)
empty('mark_feed_b', -0.04 - L / 2, T, FZ)
empty('mark_stand', 0.30, 0, 0.445)
export('wood-routertable')

# --- Edge sander: the belt stands on edge, its face toward him over the table ---
reset(); M = mats()
W, D, H = 51 * IN, 26.5 * IN, 44 * IN; T = 0.92
box('cabinet', 0, 0.3, -0.05, 21.5 * IN, 0.60, 16.5 * IN, M['paint'], bevel=0.01)
box('body', 0, 0.74, -0.08, 0.96, 0.28, 0.30, M['paint'], bevel=0.015)
box('table', 0, T - 0.02, 0.19, 30 * IN, 0.04, 10 * IN, M['top'], bevel=0.004)
box('table_bracket', 0, T - 0.09, 0.12, 0.30, 0.10, 0.14, M['iron'])
R = 0.065; BX = W / 2 - R - 0.004
belt = empty('belt', 0, T + 0.09, 0)
for s, n in ((1, 'front'), (-1, 'back')):
    box('belt_' + n, 0, T + 0.10, s * R, 2 * BX, 6 * IN, 0.003, M['belt'], parent=belt)
sp = empty('spindle', BX, T + 0.10, 0)
tube('drum_r', (BX, T + 0.024, 0), (BX, T + 0.176, 0), R + 0.0015, m=M['belt'], parent=sp)
tube('drum_l', (-BX, T + 0.024, 0), (-BX, T + 0.176, 0), R + 0.0015, m=M['belt'])
box('platen', 0, T + 0.10, 0, 2 * BX - 0.14, 0.14, 0.11, M['iron'])
box('belt_cover', 0, H - 0.012, -0.03, 1.10, 0.024, 0.16, M['paint'], bevel=0.006)
tube('motor', (0, 0.62, -0.30), (0, 0.90, -0.30), 0.085, m=M['black'])
tube('axle_l', (-BX, 0.86, 0), (-BX, T + 0.19, 0), 0.016, m=M['steel'])
tube('axle_r', (BX, 0.86, 0), (BX, T + 0.19, 0), 0.016, m=M['steel'])
box('axle_arm', 0, 0.862, 0, 2 * BX + 0.06, 0.03, 0.06, M['iron'], bevel=0.004)
box('platen_post', 0, 0.92, 0, 0.30, 0.14, 0.09, M['iron'])
box('dust_neck', -0.42, 0.90, -0.17, 0.08, 0.10, 0.09, M['black'])
box('dust_hood', -0.50, T + 0.08, -0.16, 0.18, 0.16, 0.16, M['black'])
box('handle_rear', 0, 0.75, -0.355, 0.20, 0.10, 0.01, M['iron'])
box('switch', 0.30, 0.70, 0.08, 0.08, 0.10, 0.03, M['red'])
# (the board lies on the table, its fence edge on the belt, and goes to and fro along it)
empty('mark_feed_a', 0.12, T, R + 0.004)
empty('mark_feed_b', -0.12, T, R + 0.004)
empty('mark_stand', 0, 0, 0.45)
export('wood-sanders')

# --- The cabinetmaker's bench: walked round, shoulder vise at the left front, tail vise at the right ---
reset(); M = mats()
T = 0.90
box('top', -0.045, T - 0.0425, 0, 1.805, 0.085, 0.60, M['maple'], bevel=0.005)
box('front_apron', -0.045, T - 0.055, 0.285, 1.805, 0.11, 0.03, M['maple'])
for i, x in enumerate((-0.62, 0.50)):
    for j, z in enumerate((-0.22, 0.22)):
        box('leg_%d%d' % (i, j), x, (T - 0.085) / 2, z, 0.09, T - 0.085, 0.09, M['maple'], bevel=0.005)
    box('foot_%d' % i, x, 0.04, 0, 0.10, 0.08, 0.60, M['maple'], bevel=0.01)
    box('trestle_%d' % i, x, T - 0.13, 0, 0.09, 0.09, 0.56, M['maple'])
for i, y in enumerate((0.25, 0.62)):
    box('rail_stile_%d' % i, -0.62 if i == 0 else 0.50, 0.36, 0, 0.07, 0.62, 0.07, M['maple'])   # (the trestles' middle posts: the rails are tenoned into them)
    box('rail_%d' % i, -0.06, y, 0, 1.12, 0.12, 0.035, M['maple'])
box('tail_jaw', 0.89, T - 0.055, 0, 0.055, 0.11, 0.60, M['maple'], bevel=0.005)
tube('tail_screw', (0.80, T - 0.06, 0), (0.95, T - 0.06, 0), 0.015, m=M['steel'])
tube('tail_handle', (0.945, T - 0.06, -0.14), (0.945, T - 0.06, 0.14), 0.013, m=M['wood'])
box('front_jaw', -0.72, T - 0.055, 0.345, 0.40, 0.11, 0.045, M['maple'], bevel=0.005)
tube('front_screw', (-0.72, T - 0.06, 0.28), (-0.72, T - 0.06, 0.405), 0.015, m=M['steel'])
tube('front_handle', (-0.86, T - 0.06, 0.398), (-0.58, T - 0.06, 0.398), 0.013, m=M['wood'])
for i in range(7):
    tube('dog_hole_%d' % i, (-0.60 + i * 0.2, T - 0.004, 0.235), (-0.60 + i * 0.2, T + 0.0006, 0.235), 0.0127, m=M['black'])
empty('mark_work', 0.10, T, 0.02)
empty('mark_stand', 0.10, 0, 0.50)   # (js/woodtools.js WOOD_TOOL_STAND: bent over the board from 0.45 his chest was in the bench's edge, BUG-806)
export('wood-bench')

# --- Low assembly table: furniture is glued up on it, its top within his reach (on the bench a table's top is over it) ---
reset(); M = mats()
box('top', 0, 0.33, 0, 1.20, 0.04, 0.50, M['mdf'], bevel=0.004)
for i, (x, z) in enumerate(((-0.54, -0.19), (0.54, -0.19), (-0.54, 0.19), (0.54, 0.19))):
    box('leg_%d' % i, x, 0.155, z, 0.07, 0.31, 0.07, M['wood'])
for i, z in enumerate((-0.19, 0.19)):
    box('rail_%d' % i, 0, 0.27, z, 1.08, 0.08, 0.03, M['wood'])
empty('mark_work', 0, 0.35, 0)
empty('mark_stand', 0, 0, 0.52)   # (his knees bend at a table this low: at 0.45 his thighs were in its edge)
export('wood-assemblytable')

# --- Lumber rack: three posts, arms at four levels, long rough boards; what he takes is at waist height ---
reset(); M = mats()
for i, x in enumerate((-1.12, 0.0, 1.12)):
    box('post_%d' % i, x, 1.10, -0.32, 0.08, 2.20, 0.10, M['rack'])
    box('foot_%d' % i, x, 0.04, 0.0, 0.08, 0.08, 0.75, M['rack'])
    for j, y in enumerate((0.42, 0.88, 1.40, 1.86)):
        box('arm_%d%d' % (i, j), x, y, -0.02, 0.05, 0.05, 0.60, M['rack'])
box('back_rail', 0, 2.10, -0.32, 2.28, 0.06, 0.05, M['rack'])
TK, WD = 1 * IN, 6 * IN
def boards(tag, y, rows, layers, m, length=2.40, z0=-0.22):
    for r in range(rows):
        for k in range(layers):
            ln = length - 0.05 * ((r + k) % 3)
            box('%s_%d%d' % (tag, r, k), 0.02 * ((r * 2 + k) % 3 - 1), y + 0.025 + TK * (k + 0.5), z0 + r * (WD + 0.012), ln, TK * 0.96, WD, m)
boards('stock_low', 0.42, 3, 5, M['maple'])
boards('stock_high', 1.40, 3, 3, M['cherry'])
boards('stock_top', 1.86, 2, 3, M['maple'])
# (rough 4/4 x 6 x 36 in: wood-board.glb's rough stage. In front the stack the forklift brought up, three bundles of
# four, shown while the shop has it; behind it a few loose ones)
for k in range(3):
    box('rough_board_%d' % k, -0.70, 0.905 + TK * (k + 0.5), 0.03, 36 * IN, TK * 0.98, WD, M['maple'])
    bn = empty('bundle_%d' % k, -0.70, 0.905 + TK * 4 * k, 0.19)
    for j in range(4):
        box('bundle_%d_b%d' % (k, j), -0.70 + 0.006 * ((k + j) % 3 - 1), 0.905 + TK * (4 * k + j + 0.5), 0.19, 36 * IN, TK * 0.96, WD, M['maple'], parent=bn)
# (cherry bowl blanks, 8 x 3 in, on edge)
for k in range(3):
    x = 0.05 + k * 0.10
    tube('blank_%d' % k, (x, 0.905 + 0.1016, 0.14), (x + 0.0762, 0.905 + 0.1016, 0.14), 0.1016, m=M['cherry'], seg=32)
box('blank_shelf', 0.18, 0.895, 0.10, 0.36, 0.02, 0.36, M['mdf'])
box('meter_hook', 1.04, 1.225, -0.272, 0.18, 0.02, 0.025, M['rack'])
box('meter', 0.98, 1.16, -0.255, 0.06, 0.12, 0.03, M['yellow'])
empty('mark_stand', -0.70, 0, 0.52)
export('wood-lumberrack')

# --- Clamp rack on the wall ---
reset(); M = mats()
box('board', 0, 1.35, -0.10, 1.60, 0.90, 0.02, M['mdf'])
box('shelf', 0, 1.732, -0.03, 1.60, 0.04, 0.14, M['wood'])
for i in range(12):
    x = -0.72 + i * 0.131; ln = (0.85, 1.05, 1.25)[i % 3]
    box('bar_%d' % i, x, 1.80 - ln / 2, 0.055, 0.028, ln, 0.009, M['steel'])
    box('head_%d' % i, x, 1.80, 0.06, 0.05, 0.10, 0.10, M['red'])
    box('jaw_%d' % i, x, 1.80 - ln + 0.12 + 0.07 * (i % 2), 0.06, 0.05, 0.07, 0.10, M['red'])
    tube('screw_%d' % i, (x, 1.80 - ln + 0.02, 0.085), (x, 1.80 - ln + 0.12 + 0.07 * (i % 2), 0.085), 0.012, m=M['wood'], seg=10)
empty('mark_stand', 0, 0, 0.45)
export('wood-clamprack')

# --- Spray booth: open to him, filters at the back, a turntable (node stand) near its front ---
reset(); M = mats()
W, D, H = 2.40, 1.50, 2.40
for s, n in ((-1, 'l'), (1, 'r')):
    box('side_' + n, s * (W / 2 - 0.02), 1.05, 0, 0.04, 2.10, D, M['white'])
box('roof', 0, 2.12, 0, W, 0.04, D, M['white'])
box('back', 0, 1.05, -D / 2 + 0.03, W, 2.10, 0.06, M['white'])
for i in range(4):
    for j in range(3):
        box('filter_%d%d' % (i, j), -0.81 + i * 0.54, 0.45 + j * 0.54, -D / 2 + 0.07, 0.51, 0.51, 0.03, M['filt'])
for s in (-1, 1):
    box('lamp_%d' % (s + 1), s * 0.62, 2.09, 0.05, 0.90, 0.025, 0.16, M['lamp'])
box('fan_box', 0, 2.27, -0.45, 0.60, 0.26, 0.55, M['duct'])
tube('table_foot', (0, 0, 0.50), (0, 0.03, 0.50), 0.22, m=M['black'])
tube('table_post', (0, 0.03, 0.50), (0, 0.35, 0.50), 0.025, m=M['black'])
st = empty('stand', 0, 0.35, 0.50)      # (low: furniture up to a table's height within his reach)
tube('turntable', (0, 0.35, 0.50), (0, 0.38, 0.50), 0.24, m=M['wood'], parent=st, seg=32)
box('gun_hook', 1.07, 1.2205, 0.70, 0.18, 0.012, 0.03, M['black'])
gn = empty('gun', 0.98, 1.17, 0.70)      # (its grip: he takes it here; the nozzle toward -z)
tube('gun_grip', (0.98, 1.11, 0.715), (0.98, 1.19, 0.70), 0.014, m=M['black'], parent=gn)
tube('gun_body', (0.98, 1.20, 0.72), (0.98, 1.20, 0.60), 0.016, m=M['steel'], parent=gn)
tube('gun_cup', (0.98, 1.215, 0.63), (0.98, 1.30, 0.63), 0.032, m=M['steel'], parent=gn)
for y, z in ((1.02, 0.6968), (0.55, 0.6474), (0.14, 0.6042)): box('hose_clip_%d' % (y * 100), 1.152, y, z, 0.03, 0.02, 0.022, M['black'])
tube('hose', (1.14, 1.05, 0.70), (1.14, 0.10, 0.60), 0.006, m=M['black'])
empty('mark_work', 0, 0.38, 0.50)
empty('mark_stand', 0, 0, 0.90)
export('wood-spraybooth')

# --- Drying rack: four shelves of dowels on a frame ---
reset(); M = mats()
for i, x in enumerate((-0.43, 0.43)):
    for j, z in enumerate((-0.25, 0.25)):
        box('post_%d%d' % (i, j), x, 0.80, z, 0.04, 1.60, 0.05, M['wood'])
    for k, y in enumerate((0.36, 1.10, 1.56)):
        box('side_%d%d' % (i, k), x, y, 0, 0.03, 0.04, 0.46, M['wood'])
for k, y in enumerate((0.36, 1.10, 1.56)):
    for j in range(6):
        tube('dowel_%d%d' % (k, j), (-0.42, y + 0.02, -0.20 + j * 0.08), (0.42, y + 0.02, -0.20 + j * 0.08), 0.009, m=M['wood'], seg=8)
empty('mark_work', 0, 0.389, 0.02)
empty('mark_stand', 0, 0, 0.45)
export('wood-dryingrack')

# --- Cyclone dust collector: fan and cone on a stand over its drum, the filter beside it ---
reset(); M = mats()
W, D, H = 47 * IN, 30 * IN, 87 * IN; CX = -0.22
tube('drum', (CX, 0.04, 0), (CX, 0.74, 0), 0.24, m=M['black'], seg=28)
tube('drum_lid', (CX, 0.74, 0), (CX, 0.77, 0), 0.25, m=M['steel'], seg=28)
for i, (x, z) in enumerate(((-0.345, -0.345), (0.345, -0.345), (-0.345, 0.345), (0.345, 0.345))):
    tube('barrel_stay_%d' % i, (CX + x, 1.66, z), (CX + x * 0.52, 1.66, z * 0.52), 0.014, m=M['iron'], seg=10)
tube('cone', (CX, 0.77, 0), (CX, 1.45, 0), 0.09, 0.27, m=M['paint'], seg=28)
tube('barrel', (CX, 1.45, 0), (CX, 1.80, 0), 0.27, m=M['paint'], seg=28)
tube('fan_housing', (CX, 1.80, 0), (CX, 1.96, 0), 0.34, m=M['paint'], seg=32)
tube('motor', (CX, 1.96, 0), (CX, H, 0), 0.12, m=M['black'])
for i, (x, z) in enumerate(((-0.345, -0.345), (0.345, -0.345), (-0.345, 0.345), (0.345, 0.345))):
    box('post_%d' % i, CX + x, 0.92, z, 0.05, 1.84, 0.05, M['iron'])
box('cross_l', CX - 0.345, 1.42, 0, 0.04, 0.05, 0.66, M['iron'])
box('cross_r', CX + 0.345, 1.42, 0, 0.04, 0.05, 0.66, M['iron'])
tube('filter', (0.385, 0.75, 0), (0.385, 1.70, 0), 0.20, m=M['filt'], seg=28)
tube('filter_pan', (0.385, 0.60, 0), (0.385, 0.75, 0), 0.20, m=M['paint'], seg=28)
box('outlet', 0.16, 1.88, 0, 0.45, 0.15, 0.18, M['duct'])
tube('filter_neck', (0.385, 1.70, 0), (0.385, 1.95, 0), 0.10, m=M['duct'])
tube('inlet', (CX, 1.62, -0.20), (CX, 1.62, -D / 2), 0.076, m=M['duct'])
box('switch', CX + 0.345, 1.25, 0.372, 0.09, 0.14, 0.018, M['red'])
empty('mark_inlet', CX, 1.62, -D / 2)
empty('mark_stand', 0, 0, 0.60)
export('wood-dust')
