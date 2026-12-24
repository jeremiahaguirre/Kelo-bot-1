# Floor 2's hand benches at real size (original work, CC0). Metres, y up, +z toward him.
#   esd-bench.glb        a height-adjustable anti-static bench, 1500 x 750 mm, top 700 to 1100 mm (Treston Concept Ergo
#                        size and range, maker's page as quoted by a web search; the page itself was not read). Nodes:
#                        base (feet and outer leg tubes, on the floor), deck (all that goes up and down: its origin is
#                        the TOP of the mat; the inner tubes reach 0.62 m below it), ground (the wrist strap's stud).
#   bench-instruments.glb  each a node at its own origin (its foot's middle): scope 313 x 161 x 122 mm (Rigol DS1054Z
#                        datasheet), psu 239 x 157 x 418 mm (Rigol DP832 user's guide), station 100 x 120 x 120 mm
#                        (Hakko FX-888D), microscope and fume (sizes est.: no maker's figure found).
#   parts-storage.glb    steel shelving 900 x 450 x 1800 mm (est. common size) with a 64-drawer cabinet
#                        508 x 162 x 402 mm (Akro-Mils 10164, maker's sheet), reels and bins.
#   blender -b --python tools/blender/workshop/electronics_benches.py
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def join_by_material(parent):
    """One mesh per material under a node: fewer draw calls."""
    groups = {}
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.parent is parent: groups.setdefault(o.data.materials[0].name, []).append(o)
    for name, objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = parent.name + '_' + name

def bench(W=1.5, name='esd-bench'):
    reset()
    grey = mat('esd_frame', (0.74, 0.76, 0.77), metal=0.35, rough=0.45)
    lam = mat('esd_laminate', (0.80, 0.82, 0.82), rough=0.55)
    edge = mat('edge_black', (0.05, 0.05, 0.055), rough=0.6)
    matm = mat('esd_mat', (0.16, 0.38, 0.52), rough=0.85)
    steel = mat('steel', (0.62, 0.64, 0.66), metal=0.8, rough=0.35)
    led = mat('led_diffuser', (0.95, 0.96, 0.93), rough=0.4)
    dark = mat('plastic_dark', (0.09, 0.09, 0.10), rough=0.6)
    D = 0.75; X = W / 2 - 0.09          # (the legs, 90 mm in from the ends)
    b = empty('base', 0, 0, 0)
    for s in (-1, 1):
        x = s * X
        box('foot', x, 0.03, 0, 0.07, 0.035, 0.70, grey, b, bevel=0.004)
        for z in (-0.31, 0.31): tube('glide', (x, 0, z), (x, 0.0125, z), 0.02, m=edge, parent=b, seg=12)
        box('outer', x, 0.335, -0.06, 0.08, 0.575, 0.08, grey, b, bevel=0.004)
    d = empty('deck', 0, 0, 0)
    M = 0.002                                   # the mat's thickness: y 0 is its top
    box('top', 0, -M - 0.0125, 0, W - 0.004, 0.025, D - 0.004, lam, d)
    for s in (-1, 1):
        box('edge', 0, -M - 0.0125, s * (D / 2 - 0.001), W, 0.025, 0.002, edge, d)
        box('edge', s * (W / 2 - 0.001), -M - 0.0125, 0, 0.002, 0.025, D, edge, d)
        x = s * X
        box('inner', x, -0.345, -0.06, 0.06, 0.55, 0.06, steel, d)
        box('arm', x, -0.05, 0, 0.06, 0.045, 0.62, grey, d, bevel=0.003)
        box('upright', s * (W / 2 - 0.05), 0.45, -0.345, 0.045, 0.95, 0.03, grey, d, bevel=0.003)
        box('bracket', s * (W / 2 - 0.05), 0.435, -0.20, 0.02, 0.03, 0.29, grey, d)
        box('light_arm', s * (W / 2 - 0.05), 0.905, -0.17, 0.025, 0.025, 0.36, grey, d)
    box('beam', 0, -0.05, -0.06, W - 0.24, 0.045, 0.05, grey, d)
    box('mat', 0, -M / 2, 0.04, W - 0.30, M, 0.60, matm, d)
    box('shelf', 0, 0.459, -0.20, W - 0.14, 0.018, 0.30, lam, d)
    box('shelf_lip', 0, 0.459, -0.049, W - 0.14, 0.022, 0.003, edge, d)
    box('lamp', 0, 0.905, 0.0, W - 0.30, 0.03, 0.09, grey, d, bevel=0.004)
    box('lamp_glass', 0, 0.888, 0.0, W - 0.34, 0.005, 0.075, led, d)
    box('sockets', 0, 0.10, -0.345, 1.0, 0.055, 0.045, dark, d, bevel=0.003)
    for i in range(8): box('socket', -0.42 + i * 0.12, 0.10, -0.3215, 0.045, 0.035, 0.003, edge, d)
    dx = W / 2 - 0.35
    # a drawer unit hung under the top at the right
    box('drawers', dx, -0.16, 0.02, 0.36, 0.24, 0.50, grey, d, bevel=0.003)
    for i in range(3):
        box('front', dx, -0.082 - i * 0.078, 0.272, 0.35, 0.072, 0.006, lam, d)
        box('pull', dx, -0.066 - i * 0.078, 0.281, 0.12, 0.008, 0.014, dark, d)
    # the earth point: a stud on the front edge for the wrist strap's cord
    box('stud_box', 0.132, -0.022, D / 2 + 0.010, 0.07, 0.03, 0.022, dark, d, bevel=0.002)
    for s in (-1, 1): tube('stud', (0.132 + s * 0.018, -0.022, D / 2 + 0.020), (0.132 + s * 0.018, -0.022, D / 2 + 0.028), 0.005, m=steel, parent=d, seg=12)
    empty('ground', 0.150, -0.022, D / 2 + 0.028, d)
    join_by_material(b); join_by_material(d)
    export(name)

def instruments():
    reset()
    body = mat('inst_grey', (0.78, 0.79, 0.78), rough=0.5)
    dark = mat('plastic_dark', (0.09, 0.09, 0.10), rough=0.6)
    blue = mat('station_blue', (0.05, 0.20, 0.52), rough=0.45)
    yellow = mat('station_yellow', (0.90, 0.72, 0.08), rough=0.45)
    scr = mat('screen_black', (0.01, 0.02, 0.03), rough=0.15)
    trace = mat('trace_yellow', (0.95, 0.85, 0.10), rough=0.5)
    steel = mat('steel', (0.62, 0.64, 0.66), metal=0.8, rough=0.35)
    white = mat('scope_white', (0.88, 0.88, 0.86), rough=0.4)
    glass = mat('lens', (0.03, 0.05, 0.08), metal=0.2, rough=0.08)
    sponge = mat('sponge', (0.80, 0.66, 0.25), rough=0.95)
    # oscilloscope
    g = empty('scope', 0, 0, 0); f = 0.0612
    box('case', 0, 0.0854, -0.004, 0.3131, 0.1508, 0.1144, body, g, bevel=0.006)
    for s in (-1, 1): box('foot', s * 0.12, 0.005, 0, 0.03, 0.010, 0.08, dark, g)
    box('panel', 0, 0.0854, f - 0.0055, 0.300, 0.138, 0.004, dark, g)
    box('screen', -0.055, 0.094, f - 0.003, 0.156, 0.090, 0.002, scr, g)
    pts = [(-0.128 + i * 0.0061, 0.094 + 0.024 * math.sin(i * 0.75)) for i in range(25)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): tube('trace', (x0, y0, f - 0.0018), (x1, y1, f - 0.0018), 0.0008, m=trace, parent=g, seg=4)
    for i in range(3):
        for j in range(3): tube('knob', (0.055 + i * 0.036, 0.068 + j * 0.03, f - 0.005), (0.055 + i * 0.036, 0.068 + j * 0.03, f), 0.008, m=body, parent=g, seg=14)
    for i in range(4): tube('bnc', (-0.10 + i * 0.04, 0.029, f - 0.006), (-0.10 + i * 0.04, 0.029, f), 0.007, m=steel, parent=g, seg=12)
    # power supply
    g = empty('psu', 0, 0, 0); f = 0.209
    box('case', 0, 0.0825, -0.004, 0.239, 0.149, 0.410, body, g, bevel=0.005)
    for sx in (-1, 1):
        for sz in (-1, 1): box('foot', sx * 0.09, 0.004, sz * 0.16, 0.025, 0.008, 0.025, dark, g)
    box('panel', 0, 0.0825, f - 0.004, 0.228, 0.138, 0.003, dark, g)
    box('screen', -0.045, 0.105, f - 0.0018, 0.105, 0.062, 0.0015, scr, g)
    for i in range(3): box('reading', -0.075 + i * 0.03, 0.112, f - 0.0008, 0.018, 0.010, 0.0006, trace, g)
    tube('knob', (0.075, 0.115, f - 0.004), (0.075, 0.115, f), 0.014, m=body, parent=g)
    for i in range(6): tube('post', (-0.085 + i * 0.032, 0.036, f - 0.005), (-0.085 + i * 0.032, 0.036, f), 0.006, m=(steel if i % 2 else yellow), parent=g, seg=12)
    # soldering station, its iron holder beside it
    g = empty('station', 0, 0, 0); f = 0.06
    box('case', 0, 0.062, -0.002, 0.100, 0.116, 0.116, blue, g, bevel=0.008)
    box('foot', 0, 0.002, 0, 0.085, 0.004, 0.10, dark, g)
    box('face', 0, 0.062, f - 0.003, 0.088, 0.100, 0.003, yellow, g)
    box('screen', 0, 0.085, f - 0.001, 0.052, 0.026, 0.0015, scr, g)
    for s in (-1, 1): box('key', s * 0.018, 0.052, f - 0.001, 0.016, 0.010, 0.002, blue, g)
    tube('socket', (0, 0.026, f - 0.003), (0, 0.026, f), 0.009, m=dark, parent=g, seg=14)
    h = empty('holder', 0, 0, 0)
    box('base', 0, 0.006, 0, 0.09, 0.012, 0.16, dark, h, bevel=0.003)
    box('sponge', 0, 0.015, 0.045, 0.06, 0.008, 0.05, sponge, h)
    for i in range(9):
        t = i / 8; tube('coil', (-0.014, 0.05 + 0.055 * t, 0.0 - 0.085 * t), (0.014, 0.05 + 0.055 * t, 0.0 - 0.085 * t), 0.0135, m=steel, parent=h, seg=12)
    tube('stem', (0, 0.012, -0.045), (0, 0.075, -0.045), 0.005, m=steel, parent=h, seg=10)
    # stereo microscope on a boom: base, pillar, arm, head over the work (its lens 0.11 m above the mat: est.)
    m = empty('microscope', 0, 0, 0)
    box('base', 0, 0.02, 0, 0.21, 0.04, 0.26, dark, m, bevel=0.005)
    tube('pillar', (0, 0.04, -0.06), (0, 0.42, -0.06), 0.0125, m=steel, parent=m)
    box('clamp', 0, 0.36, -0.06, 0.05, 0.055, 0.05, dark, m, bevel=0.004)
    tube('boom', (0, 0.36, -0.14), (0, 0.36, 0.27), 0.011, m=steel, parent=m)
    box('focus', 0, 0.325, 0.27, 0.05, 0.12, 0.045, white, m, bevel=0.004)
    for s in (-1, 1):
        tube('focus_knob', (s * 0.025, 0.31, 0.27), (s * 0.055, 0.31, 0.27), 0.018, m=dark, parent=m)
        tube('eye', (s * 0.028, 0.315, 0.35), (s * 0.031, 0.385, 0.42), 0.014, 0.0165, white, m)
        tube('cup', (s * 0.031, 0.385, 0.42), (s * 0.0315, 0.400, 0.435), 0.0185, m=dark, parent=m)
    tube('body', (0, 0.17, 0.33), (0, 0.30, 0.33), 0.036, 0.045, white, m)
    box('head', 0, 0.312, 0.335, 0.11, 0.05, 0.085, white, m, bevel=0.006)
    tube('ring', (0, 0.145, 0.33), (0, 0.170, 0.33), 0.044, m=dark, parent=m, seg=28)
    tube('objective', (0, 0.143, 0.33), (0, 0.145, 0.33), 0.026, m=glass, parent=m)
    empty('eyes', 0, 0.40, 0.435, m); empty('lens', 0, 0.143, 0.33, m)
    # fume absorber: a fan behind a carbon filter, 166 x 230 x 104 mm (est.: the size of a bench-top smoke absorber)
    g = empty('fume', 0, 0, 0)
    box('case', 0, 0.122, 0, 0.166, 0.216, 0.080, dark, g, bevel=0.006)
    for s in (-1, 1): box('foot', s * 0.065, 0.007, 0, 0.02, 0.014, 0.104, dark, g)
    box('filter', 0, 0.125, 0.041, 0.135, 0.135, 0.003, scr, g)
    for i in range(7): box('grille', 0, 0.068 + i * 0.019, 0.0435, 0.140, 0.003, 0.003, body, g)
    for i in range(7): box('grille', -0.060 + i * 0.020, 0.125, 0.0435, 0.003, 0.140, 0.003, body, g)
    for n in ('scope', 'psu', 'station', 'holder', 'microscope', 'fume'): join_by_material(bpy.data.objects[n])
    export('bench-instruments')

def storage():
    reset()
    grey = mat('esd_frame', (0.74, 0.76, 0.77), metal=0.35, rough=0.45)
    black = mat('esd_black', (0.05, 0.05, 0.055), rough=0.6)
    clear = mat('drawer_smoke', (0.42, 0.45, 0.47), rough=0.25)
    white = mat('label', (0.92, 0.92, 0.90), rough=0.8)
    blue = mat('reel_blue', (0.10, 0.28, 0.60), rough=0.5)
    g = empty('storage', 0, 0, 0)
    W, D, H = 0.90, 0.45, 1.80
    for sx in (-1, 1):
        for sz in (-1, 1): box('post', sx * (W / 2 - 0.0175), H / 2, sz * (D / 2 - 0.0175), 0.035, H, 0.035, grey, g)
    levels = [0.12, 0.52, 0.94, 1.36, 1.775]
    for y in levels: box('shelf', 0, y, 0, W - 0.004, 0.03, D - 0.004, grey, g)
    # reels standing on edge (180 mm, the 7-inch reel) on the lowest two shelves
    for k in (0, 1):
        for i in range(18):
            x = -0.36 + i * 0.0425
            tube('reel', (x, levels[k] + 0.105, 0.06), (x + 0.012, levels[k] + 0.105, 0.06), 0.09, m=(blue if (i + k) % 3 == 0 else black), parent=g, seg=24)
            tube('hub', (x - 0.0005, levels[k] + 0.105, 0.06), (x + 0.0125, levels[k] + 0.105, 0.06), 0.03, m=white, parent=g, seg=16)
    # the drawer cabinet on the third shelf, bins on the top; the fourth stays free for two cartons of reels (js/liftpallets.js)
    y0 = levels[2] + 0.015
    box('cabinet', 0, y0 + 0.19, 0.10, 0.508, 0.378, 0.160, black, g)
    for c in range(8):
        for r in range(8):
            x, y = -0.2205 + c * 0.063, y0 + 0.0245 + r * 0.047
            box('drawer', x, y, 0.1815, 0.054, 0.038, 0.003, clear, g)
            box('tag', x, y + 0.008, 0.1833, 0.030, 0.009, 0.0006, white, g)
    y0 = levels[4] + 0.015
    for i in range(6):
        x = -0.345 + i * 0.138
        box('bin', x, y0 + 0.05, 0.02, 0.105, 0.10, 0.30, (blue if i % 2 else black), g, bevel=0.003)
        box('tag', x, y0 + 0.05, 0.1705, 0.06, 0.025, 0.0006, white, g)
    join_by_material(g)
    export('parts-storage')

if '--no-build' not in sys.argv:
    bench(); instruments(); storage()
