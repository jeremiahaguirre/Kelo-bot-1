# Floor 2's bench-top selective solder machine and the test bench's own things, real size (original work, CC0). Metres,
# y up, +z toward him.
#   selective-solder.glb  940 W x 620 D x 442 H mm, about 120 kg (Manncorp ULTIMA TRZ, sellers' figures from a web search;
#                         maker's sheet not read), on a steel stand 1000 x 700 x 780 mm (est.). The lid and the inside: est.
#                         Nodes: lid (origin on its hinge, turned about x), pot (the solder pot, moved in x and z under the
#                         board), marks mark_board (the board's underside), mark_handle, mark_start.
#   test-bench.glb        the anti-static bench of electronics_benches.py, 1200 x 750 mm. Nodes base, deck, ground.
#   test-instruments.glb  dmm 231.6 x 107 x 290.5 mm (Rigol DM3058E, user's manual as quoted by a web search), fixture (a
#                         padded cradle with a clamp and its test plug, est.).
#   blender -b --python tools/blender/workshop/electronics_test_solder.py
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv.append('--no-build')
from electronics_benches import *

def solder():
    reset()
    white = mat('case_white', (0.86, 0.87, 0.87), rough=0.42)
    grey = mat('esd_frame', (0.74, 0.76, 0.77), metal=0.35, rough=0.45)
    dark = mat('plastic_dark', (0.09, 0.09, 0.10), rough=0.6)
    steel = mat('steel', (0.62, 0.64, 0.66), metal=0.8, rough=0.35)
    smoke = mat('lid_smoke', (0.16, 0.18, 0.20), rough=0.12)
    scr = mat('screen_black', (0.01, 0.02, 0.03), rough=0.15)
    green = mat('button_green', (0.08, 0.55, 0.20), rough=0.4)
    red = mat('button_red', (0.75, 0.06, 0.05), rough=0.4)
    tin = mat('solder', (0.80, 0.81, 0.83), metal=1.0, rough=0.12)
    T = 0.78
    g = empty('machine', 0, 0, 0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            box('leg', sx * 0.47, 0.385, sz * 0.32, 0.05, 0.73, 0.05, grey, g)
            tube('glide', (sx * 0.47, 0, sz * 0.32), (sx * 0.47, 0.02, sz * 0.32), 0.024, m=dark, parent=g, seg=14)
        box('rail', sx * 0.47, 0.20, 0, 0.04, 0.04, 0.60, grey, g)
    box('table', 0, T - 0.0175, 0, 1.0, 0.035, 0.70, grey, g, bevel=0.003)
    box('shelf', 0, 0.225, 0, 0.92, 0.02, 0.62, grey, g)
    # nitrogen generator and flux can on the lower shelf
    box('n2', -0.22, 0.405, -0.02, 0.36, 0.34, 0.42, white, g, bevel=0.008)
    for i in range(5): box('vent', -0.22, 0.32 + i * 0.03, 0.1915, 0.26, 0.008, 0.003, dark, g)
    tube('can', (0.24, 0.235, 0), (0.24, 0.43, 0), 0.08, m=steel, parent=g, seg=24)
    # the tub, the back housing and the side cheeks
    W, D, H = 0.94, 0.62, 0.442
    box('tub_front', 0, T + 0.105, D / 2 - 0.0125, W, 0.19, 0.025, white, g, bevel=0.004)
    box('floor', 0, T + 0.02, 0, W, 0.03, D - 0.05, dark, g)
    for s in (-1, 1): box('cheek', s * (W / 2 - 0.05), T + 0.225, 0.0, 0.10, 0.43, D - 0.05, white, g, bevel=0.006)
    box('back', 0, T + 0.225, -D / 2 + 0.075, W, 0.434, 0.15, white, g, bevel=0.006)
    for s in (-1, 1): box('foot', s * 0.40, T + 0.004, 0, 0.04, 0.008, 0.5, dark, g)
    box('panel', 0.29, T + 0.105, D / 2 - 0.0005, 0.26, 0.12, 0.003, dark, g)
    box('screen', 0.255, T + 0.105, D / 2 + 0.001, 0.15, 0.09, 0.002, scr, g)
    tube('start', (0.37, T + 0.125, D / 2), (0.37, T + 0.125, D / 2 + 0.010), 0.012, m=green, parent=g)
    tube('stop', (0.37, T + 0.080, D / 2), (0.37, T + 0.080, D / 2 + 0.016), 0.015, m=red, parent=g)
    # the board carrier: two rails and two cross bars, the board lying on their lips (103 mm opening for his board)
    y = T + 0.27
    for s in (-1, 1):
        box('rail_in', 0, y - 0.008, 0.06 + s * 0.17, 0.72, 0.016, 0.014, steel, g)
        box('bar', s * 0.048, y - 0.006, 0.06, 0.010, 0.012, 0.33, steel, g)
        tube('stay', (s * 0.35, T + 0.035, 0.06), (s * 0.35, y - 0.016, 0.06), 0.010, m=steel, parent=g, seg=12)
        box('stay_top', s * 0.35, y - 0.012, 0.06, 0.02, 0.010, 0.34, steel, g)
    # the pot on its table, the nozzle under the board
    p = empty('pot', 0, T, 0.06)
    box('potcase', 0, T + 0.115, 0.06, 0.15, 0.15, 0.17, grey, p, bevel=0.005)
    tube('lip', (0, T + 0.19, 0.06), (0, T + 0.198, 0.06), 0.045, m=steel, parent=p, seg=24)
    tube('nozzle', (0, T + 0.198, 0.06), (0, T + 0.246, 0.06), 0.012, 0.007, steel, p, seg=18)
    tube('melt', (0, T + 0.246, 0.06), (0, T + 0.252, 0.06), 0.006, 0.004, tin, p, seg=14)
    # the lid: top and front in one, on a hinge along the back housing
    hz = -D / 2 + 0.15; hy = T + 0.432
    l = empty('lid', 0, hy, hz)
    lw = W - 0.206
    box('top', 0, hy + 0.004, (hz + D / 2) / 2, lw, 0.010, D / 2 - hz, smoke, l)
    box('front', 0, (hy + T + 0.202) / 2, D / 2 - 0.006, lw, hy - T - 0.202, 0.010, smoke, l)
    box('grip', 0, T + 0.235, D / 2 + 0.012, 0.22, 0.018, 0.022, dark, l, bevel=0.004)
    empty('mark_handle', 0, T + 0.235, D / 2 + 0.02, l)
    empty('mark_board', 0, y, 0.06, g)
    empty('mark_start', 0.37, T + 0.125, D / 2 + 0.012, g)
    for n in ('machine', 'pot', 'lid'): join_by_material(bpy.data.objects[n])
    export('selective-solder')

def test_instruments():
    reset()
    body = mat('inst_grey', (0.78, 0.79, 0.78), rough=0.5)
    dark = mat('plastic_dark', (0.09, 0.09, 0.10), rough=0.6)
    scr = mat('screen_black', (0.01, 0.02, 0.03), rough=0.15)
    digits = mat('trace_yellow', (0.95, 0.85, 0.10), rough=0.5)
    red = mat('button_red', (0.75, 0.06, 0.05), rough=0.4)
    foam = mat('foam', (0.13, 0.13, 0.14), rough=0.95)
    steel = mat('steel', (0.62, 0.64, 0.66), metal=0.8, rough=0.35)
    g = empty('dmm', 0, 0, 0); f = 0.145
    box('case', 0, 0.0565, -0.002, 0.2316, 0.101, 0.284, body, g, bevel=0.006)
    for sx in (-1, 1):
        for sz in (-1, 1): box('foot', sx * 0.085, 0.004, sz * 0.10, 0.025, 0.008, 0.025, dark, g)
    box('panel', 0, 0.0565, f - 0.005, 0.220, 0.092, 0.003, dark, g)
    box('screen', -0.045, 0.066, f - 0.003, 0.110, 0.056, 0.0015, scr, g)
    for i in range(6): box('digit', -0.085 + i * 0.016, 0.070, f - 0.002, 0.010, 0.020, 0.0006, digits, g)
    for i in range(4):
        for j in range(2): tube('jack', (0.045 + i * 0.018, 0.040 + j * 0.028, f - 0.004), (0.045 + i * 0.018, 0.040 + j * 0.028, f), 0.006, m=(red if i % 2 else body), parent=g, seg=12)
    # the cradle: a padded tray for the gadget (his enclosure is 119 x 81 mm), a lead out to the plug
    g = empty('fixture', 0, 0, 0)
    box('plate', 0, 0.006, 0, 0.20, 0.012, 0.15, dark, g, bevel=0.003)
    box('pad', 0, 0.014, 0, 0.15, 0.004, 0.11, foam, g)
    for s in (-1, 1): box('side', s * 0.079, 0.024, 0, 0.006, 0.024, 0.09, steel, g)
    box('stop', 0, 0.024, -0.058, 0.12, 0.024, 0.006, steel, g)
    empty('seat', 0, 0.016, 0, g)
    for n in ('dmm', 'fixture'): join_by_material(bpy.data.objects[n])
    export('test-instruments')

solder(); test_instruments(); bench(1.2, 'test-bench')
