# The wheeled tools of the road jobs, pushed or guided by their handles (js/pushtools.js). Original work, CC0.
# Run: blender -b --python tools/blender/buildings/push_tools.py   (writes the three GLBs below)
#
# Model units are metres (the game scales by 1.6). Each origin is on the ground straight under the middle of
# the grips; the tool points along +z (the way he pushes it).
#
# Published sizes (retailer and maker listings, read through a web search 2026-12-22):
#   Wheelbarrow, Jackson M6T22 6 cu ft: 58.75 in long, 25.5 in wide, 27 in high (1.492 x 0.648 x 0.686 m),
#     16 in (406 mm) wheel, 57 lb (26 kg, Do it Best; other shops list 21.5 lb).
#   Plate compactor, Wacker Neuson VP1550: plate 500 x 590 mm, 86 kg. Handle 0.93 m up, whole length 1.07 m
#     and the transport wheels' size are est.
#   Line striper, Graco LineLazer 3400 (graco.com 25M224): 66.3 x 26.0 in (1.684 x 0.660 m), 73 kg; height 40.5 in
#     (1.03 m) from the listing of its older version 248861. Wheel sizes and the frame's shape are est.
#   Emulsion sprayer cart: a standard 205 L drum (585 mm across, 880 mm high) on a two-wheeled cart with a front
#     caster, a pump engine and a spray bar; no maker publishes the size of such a cart, so all of it but the drum is est.
#   Walk-behind roller, BOMAG BW 65 H: 2200 x 762 x 960 mm, two drums 650 mm wide and 400 mm across, about 700 kg.
#   Hand truck, Harper 50T60 (webstaurantstore.com): dual handle, 50 in high, 20 in wide, base 14 in wide, 10 x 2.5 in
#     solid rubber wheels, 600 lb (272 kg). Its nose plate's depth, 9 in, and the frame's bends are est.
#   Pallet truck with long forks, RS PRO 2 m x 540 mm, 2 t (docs.rs-online.com, through a web search 2026-12-22): forks
#     2.0 m, 540 mm over both, each 160 wide, 85 mm low and 200 mm raised, 200 x 50 mm steer wheels, 82 mm fork rollers.
#     Handle height (1.2 m) and the pump's shape are est. The part `fork` is what rises (js/heavygoods.js).
#   Cylinder cart: the hand truck's frame (est.) round a 125 cu ft steel cylinder: 178 mm across, 43 in high, 58 to 64 lb
#     empty (Airgas, Matheson, Norris Cylinder, read through a web search 2026-12-22).
#   Wheelie bin, 240 L (testvalley.gov.uk, ajproducts.co.uk): 1.07 m high, 0.58 wide, 0.74 deep, 200 mm wheels, 10 to 16 kg.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
from chore_tools import rod, shell, ring

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings'))


def mats():
    return dict(
        tray=kb.mat('pt_tray', 0x1f5fa8, 0.42, 0.45), wood=kb.mat('pt_wood', 0xa9794a, 0.7), black=kb.mat('pt_black', 0x1b1e22, 0.6),
        rubber=kb.mat('pt_rubber', 0x17181b, 0.92), steel=kb.mat('pt_steel', 0x8b9198, 0.4, 0.85), plate=kb.mat('pt_plate', 0x4a5057, 0.45, 0.8),
        yellow=kb.mat('pt_yellow', 0xeab308, 0.42), grey=kb.mat('pt_grey', 0x5b6168, 0.55), load=kb.mat('pt_load', 0x8d8a84, 0.96),
        blue=kb.mat('pt_blue', 0x1d4f91, 0.42, 0.35), green=kb.mat('pt_green', 0x2c5a37, 0.6))


def rect(w, y, z0, z1):
    return [(-w / 2, y, z0), (w / 2, y, z0), (w / 2, y, z1), (-w / 2, y, z1)]


def done(name, meta):
    kb.FOOT_STEP = 0.1
    r = os.environ.get('KELO_RENDER')
    kb.finish(os.path.join(OUT, name + '.glb'), render=r and r + '-' + name + '.png', meta={'prop': name.replace('-', '_'), 'units_per_model': 1.0, **meta})


def barrow():
    kb.reset(1.0)
    M = mats()
    R, ZA = 0.203, 1.227
    # tray: four sloping steel sides and a floor, each 4 mm thick, with a rolled rim
    lo, hi = (0.42, 0.405, 0.50, 0.97), (0.636, 0.676, 0.36, 1.27)
    a, b = rect(*lo), rect(*hi)
    t = 0.004
    ia, ib = rect(lo[0] - 2 * t, lo[1] + t, lo[2] + t, lo[3] - t), rect(hi[0] - 2 * t, hi[1], hi[2] + t, hi[3] - t)
    shell('body', [a, rect(lo[0], lo[1] + t, lo[2], lo[3])], M['tray'])
    for i in range(4):
        j = (i + 1) % 4
        shell('body', [[a[i], a[j], ia[j], ia[i]], [b[i], b[j], ib[j], ib[i]]], M['tray'])
        rod('body', b[i], b[j], 0.008, M['tray'], 8)
    for s in (-1, 1):
        rod('body', (s * 0.10, 0.203, 1.30), (s * 0.292, 0.585, 0.07), 0.018, M['wood'], 8)       # handle, 60 in of hardwood
        rod('body', (s * 0.288, 0.577, 0.095), (s * 0.302, 0.605, -0.058), 0.021, M['rubber'], 12)  # grip
        rod('body', (s * 0.225, 0.43, 0.56), (s * 0.245, 0.012, 0.44), 0.011, M['steel'], 8)      # leg
        rod('body', (s * 0.20, 0.40, 0.83), (s * 0.245, 0.012, 0.44), 0.009, M['steel'], 8)       # its brace
        rod('body', (s * 0.245, 0.012, 0.40), (s * 0.245, 0.012, 0.50), 0.012, M['steel'], 8)     # its foot
        rod('body', (s * 0.10, 0.22, 1.25), (s * 0.18, 0.41, 0.95), 0.009, M['steel'], 8)
    rod('body', (-0.245, 0.20, 0.49), (0.245, 0.20, 0.49), 0.008, M['steel'], 8)
    rod('body', (-0.12, R, ZA), (0.12, R, ZA), 0.008, M['steel'], 8)
    kb.cyl('wheel', R, 0.09, 0, R, ZA, M['rubber'], verts=28, axis='x')
    kb.cyl('wheel', 0.115, 0.096, 0, R, ZA, M['steel'], verts=20, axis='x')
    kb.cyl('wheel', 0.03, 0.15, 0, R, ZA, M['black'], verts=10, axis='x')
    for i in range(14):
        q = i * math.pi / 7
        kb.box('wheel', 0.085, 0.012, 0.012, 0, R + math.sin(q) * (R - 0.005), ZA + math.cos(q) * (R - 0.005), M['black'])
    # what is in it: a heap level with the rim, rounded on top (js/pushtools.js scales and colours it)
    z = 0.80
    shell('load', [ring(0.40, 0.44, 0.411, 0.735, 0.03), ring(0.60, 0.84, 0.645, 0.81, 0.05), ring(0.50, 0.68, 0.72, 0.81, 0.10),
                   ring(0.32, 0.44, 0.775, 0.82, 0.10), ring(0.10, 0.16, 0.80, 0.82, 0.03)], M['load'])
    done('push-barrow', {'grip': [0.297, 0.596, 0], 'axle': [R, ZA]})


def compactor():
    kb.reset(1.0)
    M = mats()
    # the plate, 500 x 590 mm, its two ends turned up
    prof = [(0.48, 0.055), (0.54, 0.0), (0.98, 0.0), (1.07, 0.075)]
    for (za, ya), (zb, yb) in zip(prof, prof[1:]):
        shell('body', [[(-0.25, ya, za), (0.25, ya, za), (0.25, ya + 0.022, za), (-0.25, ya + 0.022, za)],
                       [(-0.25, yb, zb), (0.25, yb, zb), (0.25, yb + 0.022, zb), (-0.25, yb + 0.022, zb)]], M['plate'])
    kb.cyl('body', 0.075, 0.30, 0, 0.105, 0.86, M['plate'], axis='x', verts=18)                   # exciter
    for s in (-1, 1):
        for z in (0.58, 0.92):
            kb.cyl('body', 0.03, 0.09, s * 0.17, 0.065, z, M['rubber'], verts=12)                 # rubber mounts
    kb.box('body', 0.42, 0.03, 0.44, 0, 0.165, 0.75, M['yellow'])                                 # deck
    kb.box('body', 0.27, 0.19, 0.25, 0, 0.275, 0.74, M['black'])                                  # engine
    kb.cyl('body', 0.085, 0.07, -0.165, 0.275, 0.74, M['grey'], axis='x', verts=20)               # recoil starter
    kb.box('body', 0.22, 0.10, 0.18, 0, 0.42, 0.76, M['yellow'])                                  # fuel tank
    kb.cyl('body', 0.022, 0.02, 0.05, 0.48, 0.76, M['black'], verts=12)
    kb.cyl('body', 0.045, 0.13, 0.17, 0.33, 0.80, M['steel'], axis='z', verts=14)                 # muffler
    kb.box('body', 0.04, 0.14, 0.34, 0.205, 0.22, 0.76, M['yellow'])                              # belt guard
    # guard frame round the engine
    for s in (-1, 1):
        rod('body', (s * 0.20, 0.17, 0.95), (s * 0.20, 0.50, 0.90), 0.012, M['black'])
        rod('body', (s * 0.20, 0.50, 0.90), (s * 0.20, 0.50, 0.58), 0.012, M['black'])
        rod('body', (s * 0.20, 0.17, 0.54), (s * 0.20, 0.52, 0.42), 0.014, M['black'])            # handle, bent back
        rod('body', (s * 0.20, 0.52, 0.42), (s * 0.23, 0.93, 0.0), 0.014, M['black'])
        rod('body', (s * 0.15, 0.09, 0.44), (s * 0.18, 0.16, 0.54), 0.012, M['steel'])            # wheel bracket
        kb.cyl('wheel', 0.09, 0.04, s * 0.18, 0.09, 0.44, M['rubber'], axis='x', verts=22)
        kb.cyl('wheel', 0.05, 0.044, s * 0.18, 0.09, 0.44, M['yellow'], axis='x', verts=14)
        kb.box('wheel', 0.042, 0.015, 0.08, s * 0.18, 0.09, 0.44, M['black'])
        kb.cyl('body', 0.019, 0.13, s * 0.155, 0.93, 0, M['rubber'], axis='x', verts=12)          # grips
    rod('body', (-0.20, 0.50, 0.90), (0.20, 0.50, 0.90), 0.012, M['black'])
    rod('body', (-0.20, 0.09, 0.44), (0.20, 0.09, 0.44), 0.010, M['steel'])
    rod('body', (-0.23, 0.93, 0), (0.23, 0.93, 0), 0.013, M['black'])
    done('push-compactor', {'grip': [0.155, 0.93, 0], 'axle': [0.09, 0.44]})


def roller():
    kb.reset(1.0)
    M = mats()
    R, ZR, ZF = 0.20, 1.45, 1.975
    for part, z in (('drum_rear', ZR), ('drum_front', ZF)):
        kb.cyl(part, R, 0.65, 0, R, z, M['steel'], axis='x', verts=36)
        for s in (-1, 1):
            kb.cyl(part, 0.05, 0.05, s * 0.335, R, z, M['black'], axis='x', verts=12)
            for i in range(4):
                q = i * math.pi / 2
                kb.box(part, 0.012, 0.05, 0.05, s * 0.326, R + math.sin(q) * 0.13, z + math.cos(q) * 0.13, M['black'])
    for s in (-1, 1):
        kb.box('body', 0.035, 0.235, 0.92, s * 0.3635, 0.3325, (ZR + ZF) / 2, M['yellow'])            # side frames
        kb.box('body', 0.035, 0.17, 0.12, s * 0.3635, 0.21, ZR, M['yellow'])
        kb.box('body', 0.035, 0.17, 0.12, s * 0.3635, 0.21, ZF, M['yellow'])
    kb.box('body', 0.70, 0.05, 0.92, 0, 0.435, (ZR + ZF) / 2, M['yellow'])
    shell('body', [ring(0.66, 0.86, 0.46, 1.71, 0.05), ring(0.66, 0.86, 0.80, 1.71, 0.05), ring(0.54, 0.72, 0.94, 1.71, 0.08)], M['yellow'])
    kb.box('body', 0.40, 0.02, 0.40, 0, 0.95, 1.71, M['black'])
    kb.box('body', 0.50, 0.20, 0.02, 0, 0.64, 1.28, M['black'])                                    # rear grille
    kb.box('body', 0.50, 0.20, 0.02, 0, 0.64, 2.14, M['black'])
    kb.box('body', 0.60, 0.01, 0.03, 0, 0.415, ZR + 0.262, M['black'])
    # the drawbar he guides it by: two tubes to a cross bar
    for s in (-1, 1):
        rod('body', (s * 0.14, 0.40, 1.30), (s * 0.14, 0.58, 0.80), 0.02, M['black'])
        rod('body', (s * 0.14, 0.58, 0.80), (s * 0.10, 0.928, 0.004), 0.02, M['black'])
        kb.cyl('body', 0.02, 0.14, s * 0.20, 0.93, 0, M['rubber'], axis='x', verts=12)
    rod('body', (-0.28, 0.93, 0), (0.28, 0.93, 0), 0.014, M['black'])
    kb.box('body', 0.22, 0.10, 0.08, 0, 0.90, 0.07, M['grey'])                                     # control head
    done('push-roller', {'grip': [0.20, 0.93, 0], 'axle': [R, ZR]})


def striper():
    kb.reset(1.0)
    M = mats()
    red, white, hose = kb.mat('pt_red', 0xc62828, 0.42), kb.mat('pt_pail', 0xf1f1ec, 0.6), M['black']
    R, ZR, ZF = 0.20, 0.72, 1.55                       # two rear wheels, one front caster
    for s in (-1, 1):
        kb.cyl('wheel', R, 0.07, s * 0.29, R, ZR, M['rubber'], axis='x', verts=28)
        kb.cyl('wheel', 0.11, 0.076, s * 0.29, R, ZR, M['steel'], axis='x', verts=18)
        for i in range(7):
            q = i * math.pi * 2 / 7
            kb.box('wheel', 0.078, 0.02, 0.02, s * 0.29, R + math.sin(q) * 0.085, ZR + math.cos(q) * 0.085, M['black'])
        rod('body', (s * 0.20, 0.30, 0.52), (s * 0.20, 0.30, 1.30), 0.018, M['black'])                 # frame rails
        rod('body', (s * 0.20, 0.30, 1.30), (s * 0.03, 0.36, 1.53), 0.018, M['black'])
        kb.box('body', 0.03, 0.15, 0.06, s * 0.20, 0.25, ZR, M['black'])                               # the axle's brackets
        rod('body', (s * 0.20, 0.30, 0.52), (s * 0.24, 0.62, 0.36), 0.018, M['black'])                 # handle
        rod('body', (s * 0.24, 0.62, 0.36), (s * 0.24, 0.93, 0.05), 0.018, M['black'])
        kb.cyl('body', 0.02, 0.14, s * 0.22, 0.95, 0, M['rubber'], axis='x', verts=12)                 # grips
        rod('body', (s * 0.24, 0.93, 0.05), (s * 0.24, 0.95, 0), 0.018, M['black'])
    rod('body', (-0.31, 0.95, 0), (0.31, 0.95, 0), 0.014, M['black'])
    rod('body', (-0.26, R, ZR), (0.26, R, ZR), 0.012, M['steel'])
    rod('body', (0, 0.36, 1.53), (0, 0.29, 1.55), 0.02, M['black'])
    kb.box('body', 0.11, 0.02, 0.04, 0, 0.288, 1.55, M['black'])
    for s in (-1, 1):
        rod('body', (s * 0.045, 0.29, 1.55), (s * 0.045, 0.125, ZF), 0.008, M['steel'], 8)             # the caster's fork
    kb.cyl('wheel_front', 0.125, 0.05, 0, 0.125, ZF, M['rubber'], axis='x', verts=22)
    kb.cyl('wheel_front', 0.05, 0.056, 0, 0.125, ZF, M['steel'], axis='x', verts=12)
    kb.cyl('wheel_front', 0.008, 0.10, 0, 0.125, ZF, M['steel'], axis='x', verts=8)
    kb.box('body', 0.42, 0.03, 0.66, 0, 0.325, 0.92, M['black'])                                       # deck
    kb.box('body', 0.26, 0.21, 0.25, -0.04, 0.445, 0.70, M['black'])                                   # engine
    kb.box('body', 0.22, 0.09, 0.20, -0.04, 0.595, 0.70, red)                                          # its tank
    kb.cyl('body', 0.075, 0.06, -0.19, 0.445, 0.70, M['grey'], axis='x', verts=18)
    kb.cyl('body', 0.06, 0.30, 0.15, 0.50, 0.93, M['steel'], verts=16)                                 # pump
    kb.box('body', 0.12, 0.16, 0.14, 0.15, 0.68, 0.93, red)
    kb.cyl('body', 0.15, 0.36, -0.03, 0.52, 1.14, white, verts=26)                                     # 5 gal paint pail
    kb.cyl('body', 0.154, 0.02, -0.03, 0.69, 1.14, white, verts=26)
    rod('body', (0.15, 0.76, 0.93), (0.02, 0.80, 1.10), 0.012, M['steel'], 8)                          # suction tube into it
    rod('body', (0.02, 0.80, 1.10), (0.0, 0.40, 1.13), 0.012, M['steel'], 8)
    rod('body', (0.20, 0.33, 1.25), (0.305, 0.30, 1.25), 0.012, M['steel'], 8)                         # gun arm and the gun
    kb.box('body', 0.04, 0.14, 0.05, 0.305, 0.24, 1.25, M['steel'])
    kb.cyl('body', 0.012, 0.05, 0.305, 0.150, 1.25, M['black'], verts=10)
    pts = [(0.20, 0.55, 0.93), (0.27, 0.48, 1.02), (0.29, 0.40, 1.14), (0.305, 0.31, 1.25)]
    for a, b in zip(pts, pts[1:]):
        rod('body', a, b, 0.009, hose, 8)
    rod('body', (0, 0.36, 1.53), (0, 0.72, 1.60), 0.005, M['steel'], 6)                                # pointer to sight along
    kb.box('body', 0.012, 0.03, 0.05, 0, 0.72, 1.60, red)
    kb.box('body', 0.16, 0.14, 0.06, 0, 0.955, 0.07, M['grey'])                                        # display
    kb.box('body', 0.06, 0.04, 0.07, 0, 0.945, 0.02, M['black'])
    kb.box('body', 0.12, 0.004, 0.04, 0, 1.026, 0.07, M['black'])
    done('push-striper', {'grip': [0.22, 0.95, 0], 'axle': [R, ZR]})


def sprayer():
    kb.reset(1.0)
    M = mats()
    drum, red = kb.mat('pt_drum', 0x22262b, 0.45, 0.4), kb.mat('pt_red', 0xc62828, 0.42)
    R, ZR, ZF = 0.20, 0.78, 1.36
    for s in (-1, 1):
        kb.cyl('wheel', R, 0.08, s * 0.345, R, ZR, M['rubber'], axis='x', verts=28)
        kb.cyl('wheel', 0.11, 0.086, s * 0.345, R, ZR, M['steel'], axis='x', verts=18)
        for i in range(7):
            q = i * math.pi * 2 / 7
            kb.box('wheel', 0.088, 0.02, 0.02, s * 0.345, R + math.sin(q) * 0.085, ZR + math.cos(q) * 0.085, M['black'])
        rod('body', (s * 0.27, 0.27, 0.50), (s * 0.27, 0.27, 1.42), 0.02, M['yellow'])                 # frame rails
        rod('body', (s * 0.27, 0.27, 0.50), (s * 0.24, 0.93, 0.06), 0.018, M['yellow'])                # handle
        rod('body', (s * 0.24, 0.93, 0.06), (s * 0.24, 0.95, 0), 0.018, M['yellow'])
        kb.cyl('body', 0.02, 0.14, s * 0.22, 0.95, 0, M['rubber'], axis='x', verts=12)
        rod('body', (s * 0.045, 0.26, 1.36), (s * 0.045, 0.125, ZF), 0.008, M['steel'], 8)
    rod('body', (-0.31, 0.95, 0), (0.31, 0.95, 0), 0.014, M['yellow'])
    rod('body', (-0.31, R, ZR), (0.31, R, ZR), 0.014, M['steel'])
    rod('body', (-0.27, 0.27, 1.42), (0.27, 0.27, 1.42), 0.02, M['yellow'])
    rod('body', (-0.27, 0.27, 0.50), (0.27, 0.27, 0.50), 0.02, M['yellow'])
    kb.cyl('wheel_front', 0.125, 0.05, 0, 0.125, ZF, M['rubber'], axis='x', verts=22)
    kb.cyl('wheel_front', 0.05, 0.056, 0, 0.125, ZF, M['steel'], axis='x', verts=12)
    kb.cyl('wheel_front', 0.008, 0.10, 0, 0.125, ZF, M['steel'], axis='x', verts=8)
    kb.box('body', 0.56, 0.02, 0.92, 0, 0.29, 0.96, M['black'])                                        # deck
    for s in (-1, 1): kb.box('body', 0.03, 0.12, 0.06, s * 0.27, 0.235, ZR, M['yellow'])                # the axle's brackets
    kb.cyl('body', 0.2925, 0.88, 0, 0.74, 0.93, drum, verts=36)                                        # the 205 L drum
    for y in (0.31, 0.60, 0.88, 1.17):
        kb.cyl('body', 0.298, 0.022, 0, y, 0.93, drum, verts=36)
    kb.cyl('body', 0.03, 0.03, 0.18, 1.19, 0.93, M['steel'], verts=12)
    kb.box('body', 0.20, 0.17, 0.16, -0.14, 0.385, 1.33, M['black'])                                   # pump and its engine
    kb.box('body', 0.16, 0.06, 0.13, -0.14, 0.50, 1.33, red)
    kb.cyl('body', 0.05, 0.14, 0.08, 0.37, 1.33, M['steel'], axis='x', verts=16)
    for a, b in [((0.18, 1.20, 0.93), (0.18, 1.24, 1.05)), ((0.18, 1.24, 1.05), (0.14, 1.10, 1.27)), ((0.14, 1.10, 1.27), (0.10, 0.42, 1.31)), ((0.10, 0.36, 1.38), (0.10, 0.20, 1.52))]:
        rod('body', a, b, 0.014, M['rubber'], 8)
    for s in (-1, 1):
        rod('body', (s * 0.22, 0.27, 1.42), (s * 0.22, 0.20, 1.52), 0.010, M['steel'], 8)
    rod('body', (-0.37, 0.20, 1.52), (0.37, 0.20, 1.52), 0.014, M['steel'])                            # the spray bar and its nozzles
    for i in range(6):
        kb.cyl('body', 0.012, 0.05, -0.33 + i * 0.132, 0.175, 1.52, M['steel'], verts=8)
    done('push-sprayer', {'grip': [0.22, 0.95, 0], 'axle': [R, ZR]})


def handtruck():
    """Upright, on its wheels and its nose plate. The load leans on the front of its frame (z 0.195) and stands on the plate."""
    kb.reset(1.0)
    M = mats()
    R, ZA = 0.127, 0.10
    for s in (-1, 1):
        x = s * 0.165
        rod('body', (x, 0.02, 0.18), (x, 0.92, 0.18), 0.014, M['blue'], 12)                        # the uprights
        rod('body', (x, 0.92, 0.18), (s * 0.18, 1.10, 0.115), 0.014, M['blue'], 12)                # bent back to the handles
        rod('body', (s * 0.18, 1.10, 0.115), (s * 0.18, 1.257, 0.09), 0.013, M['blue'], 12)
        rod('body', (s * 0.18, 1.257, 0.09), (s * 0.18, 1.18, 0.0), 0.013, M['blue'], 12)          # down over the grip
        rod('body', (s * 0.18, 1.225, 0.053), (s * 0.18, 1.145, -0.045), 0.0185, M['rubber'], 14)  # grip
        rod('body', (s * 0.18, 1.145, -0.045), (s * 0.18, 1.02, 0.143), 0.012, M['blue'], 12)      # and back to the upright
        rod('body', (x, 0.42, 0.18), (s * 0.165, R, ZA), 0.010, M['blue'], 10)                     # axle brace
        rod('body', (x, 0.05, 0.18), (s * 0.165, R, ZA), 0.010, M['blue'], 10)
        kb.cyl('wheel', R, 0.056, s * 0.226, R, ZA, M['rubber'], axis='x', verts=30)
        kb.cyl('wheel', 0.066, 0.0575, s * 0.226, R, ZA, M['steel'], axis='x', verts=22)
        for i in range(5):
            q = i * math.tau / 5
            kb.box('wheel', 0.0578, 0.014, 0.014, s * 0.226, R + math.sin(q) * 0.042, ZA + math.cos(q) * 0.042, M['black'])
        kb.box('body', 0.014, 0.10, 0.10, s * 0.166, 0.058, 0.215, M['blue'])                      # gusset to the plate
    for y in (0.16, 0.42, 0.68, 0.90):
        rod('body', (-0.165, y, 0.18), (0.165, y, 0.18), 0.011, M['blue'], 10)
    for x in (-0.055, 0.055):
        kb.box('body', 0.028, 0.74, 0.005, x, 0.53, 0.193, M['blue'])                              # straps the load leans on
    rod('body', (-0.254, R, ZA), (0.254, R, ZA), 0.008, M['steel'], 10)
    kb.box('body', 0.356, 0.006, 0.229, 0, 0.003, 0.31, M['plate'])                                # nose plate, 14 x 9 in
    done('push-handtruck', {'grip': [0.18, 1.185, 0], 'axle': [R, ZA]})


def cylindercart():
    """The hand truck for one gas cylinder (178 mm across): it leans in two curved rests and a chain goes round it. Upright, on its wheels and plate."""
    kb.reset(1.0)
    M = mats()
    R, ZA, RC, ZC = 0.127, 0.10, 0.089, 0.195 + 0.089                                              # the cylinder's radius and middle
    for s in (-1, 1):
        x = s * 0.14
        rod('body', (x, 0.02, 0.165), (x, 0.92, 0.165), 0.014, M['blue'], 12)                      # the uprights
        rod('body', (x, 0.92, 0.165), (s * 0.18, 1.10, 0.115), 0.014, M['blue'], 12)
        rod('body', (s * 0.18, 1.10, 0.115), (s * 0.18, 1.257, 0.09), 0.013, M['blue'], 12)
        rod('body', (s * 0.18, 1.257, 0.09), (s * 0.18, 1.18, 0.0), 0.013, M['blue'], 12)
        rod('body', (s * 0.18, 1.225, 0.053), (s * 0.18, 1.145, -0.045), 0.0185, M['rubber'], 14)  # grip
        rod('body', (s * 0.18, 1.145, -0.045), (s * 0.18, 1.02, 0.143), 0.012, M['blue'], 12)
        rod('body', (x, 0.42, 0.165), (s * 0.165, R, ZA), 0.010, M['blue'], 10)
        rod('body', (x, 0.05, 0.165), (s * 0.165, R, ZA), 0.010, M['blue'], 10)
        kb.cyl('wheel', R, 0.056, s * 0.226, R, ZA, M['rubber'], axis='x', verts=30)
        kb.cyl('wheel', 0.066, 0.0575, s * 0.226, R, ZA, M['steel'], axis='x', verts=22)
        for i in range(5):
            q = i * math.tau / 5
            kb.box('wheel', 0.0578, 0.014, 0.014, s * 0.226, R + math.sin(q) * 0.042, ZA + math.cos(q) * 0.042, M['black'])
    for y in (0.16, 0.90):
        rod('body', (-0.14, y, 0.165), (0.14, y, 0.165), 0.011, M['blue'], 10)
    for y in (0.34, 0.80):                                                                         # the curved rests
        arc = [(math.sin(a) * (RC + 0.009), y, ZC - math.cos(a) * (RC + 0.009)) for a in [math.radians(d) for d in range(-75, 76, 15)]]
        for a, b in zip(arc, arc[1:]):
            rod('body', a, b, 0.008, M['blue'], 8)
        for s in (-1, 1):
            rod('body', (s * 0.14, y, 0.165), (s * 0.070, y, 0.212), 0.009, M['blue'], 8)
    links = [(math.sin(a) * (RC + 0.007), 0.80, ZC - math.cos(a) * (RC + 0.007)) for a in [math.radians(d) for d in range(75, 286, 7)]]
    for i, (a, b) in enumerate(zip(links, links[1:])):                                             # the chain round its front
        rod('chain', a, b, 0.0055 if i % 2 else 0.0035, M['steel'], 6)
    rod('body', (-0.254, R, ZA), (0.254, R, ZA), 0.008, M['steel'], 10)
    kb.box('body', 0.28, 0.006, 0.235, 0, 0.003, 0.2875, M['plate'])                               # the plate it stands on
    done('push-cylindercart', {'grip': [0.18, 1.185, 0], 'axle': [R, ZA]})


def pallettruck():
    """Its forks low: goods on a pallet are run into, pumped up 11 cm and rolled off."""
    kb.reset(1.0)
    M = mats()
    R, ZA = 0.10, 0.42
    for s in (-1, 1):
        kb.cyl('wheel', R, 0.050, s * 0.055, R, ZA, M['rubber'], axis='x', verts=28)               # steer wheels
        kb.cyl('wheel', 0.055, 0.052, s * 0.055, R, ZA, M['steel'], axis='x', verts=18)
        for i in range(5):
            q = i * math.tau / 5
            kb.box('wheel', 0.0525, 0.012, 0.012, s * 0.055, R + math.sin(q) * 0.036, ZA + math.cos(q) * 0.036, M['black'])
        x = s * 0.19
        kb.box('fork', 0.160, 0.030, 1.94, x, 0.070, 1.55, M['yellow'])                            # fork, its top at 85 mm
        for e in (-1, 1):
            kb.box('fork', 0.008, 0.045, 1.94, x + e * 0.076, 0.055, 1.55, M['yellow'])
        shell('fork', [[(x - 0.08, 0.085, 2.52), (x + 0.08, 0.085, 2.52), (x + 0.08, 0.034, 2.52), (x - 0.08, 0.034, 2.52)],
                       [(x - 0.045, 0.060, 2.58), (x + 0.045, 0.060, 2.58), (x + 0.045, 0.040, 2.58), (x - 0.045, 0.040, 2.58)]], M['yellow'])   # its nose
        kb.cyl('wheel_front', 0.041, 0.090, x, 0.041, 2.36, M['rubber'], axis='x', verts=20)       # fork roller
        rod('body', (s * 0.12, 0.98, 0.0), (s * 0.20, 0.98, 0.0), 0.0165, M['rubber'], 14)         # grip
        rod('body', (s * 0.20, 0.98, 0.0), (s * 0.17, 0.90, 0.045), 0.012, M['black'], 12)         # the loop of the handle
        rod('body', (s * 0.17, 0.90, 0.045), (0, 0.80, 0.085), 0.012, M['black'], 12)
    kb.box('fork', 0.54, 0.045, 0.10, 0, 0.0625, 0.60, M['yellow'])                                # the frame the forks hang on
    kb.box('fork', 0.40, 0.30, 0.012, 0, 0.235, 0.558, M['yellow'], rx=-0.10)
    rod('body', (0, 0.10, ZA), (0, 0.42, ZA), 0.038, M['black'], 18)                               # pump
    rod('fork', (0, 0.30, ZA), (0, 0.45, ZA), 0.024, M['steel'], 16)                               # its ram
    kb.box('fork', 0.09, 0.030, 0.16, 0, 0.395, 0.49, M['yellow'])                                 # the ram's shoe on the frame
    kb.box('body', 0.12, 0.07, 0.10, 0, 0.225, ZA, M['black'])
    rod('body', (-0.085, R, ZA), (0.085, R, ZA), 0.010, M['steel'], 10)
    rod('body', (0, 0.24, 0.385), (0, 0.80, 0.085), 0.016, M['black'], 14)                         # the handle's shaft
    rod('body', (-0.12, 0.98, 0.0), (0.12, 0.98, 0.0), 0.012, M['black'], 12)                      # crossbar between the grips
    done('push-pallettruck', {'grip': [0.16, 0.98, 0], 'axle': [R, ZA]})


def bin240():
    kb.reset(1.0)
    M = mats()
    R, ZA = 0.10, 0.085
    r = lambda w, y, z0, z1: ring(w, z1 - z0, y, (z0 + z1) / 2, 0.05)
    shell('body', [r(0.44, 0.03, 0.10, 0.62), r(0.46, 0.055, 0.085, 0.64), r(0.545, 0.93, 0.035, 0.70)], M['green'])
    shell('body', [r(0.575, 0.925, 0.02, 0.715), r(0.58, 0.935, 0.018, 0.72), r(0.58, 0.965, 0.018, 0.72)], M['green'])   # its comb rim
    shell('body', [r(0.58, 0.968, 0.02, 0.725), r(0.575, 0.995, 0.024, 0.72), r(0.50, 1.035, 0.06, 0.66), r(0.30, 1.05, 0.16, 0.52)], M['green'])   # the lid
    for s in (-1, 1):
        kb.box('body', 0.030, 0.060, 0.075, s * 0.255, 0.965, 0.0, M['green'])                     # handle brackets
        kb.cyl('body', 0.022, 0.05, s * 0.255, 1.0, 0.028, M['green'], axis='x', verts=14)          # hinge
        kb.box('body', 0.03, 0.40, 0.012, s * 0.10, 0.40, 0.055, M['green'], rx=-0.05)              # ribs down its back
        kb.cyl('wheel', R, 0.048, s * 0.250, R, ZA, M['rubber'], axis='x', verts=28)
        kb.cyl('wheel', 0.062, 0.050, s * 0.250, R, ZA, M['black'], axis='x', verts=18)
        for i in range(6):
            q = i * math.tau / 6
            kb.box('wheel', 0.0505, 0.012, 0.012, s * 0.250, R + math.sin(q) * 0.05, ZA + math.cos(q) * 0.05, M['grey'])
        kb.box('body', 0.05, 0.03, 0.05, s * 0.16, 0.015, 0.585, M['green'])                       # its two feet in front
    rod('body', (-0.26, 0.965, -0.005), (0.26, 0.965, -0.005), 0.0145, M['green'], 14)               # the handle bar
    rod('body', (-0.25, R, ZA), (0.25, R, ZA), 0.010, M['steel'], 10)
    done('push-bin', {'grip': [0.18, 0.965, 0], 'axle': [R, ZA]})


TOOLS = dict(barrow=barrow, compactor=compactor, roller=roller, striper=striper, sprayer=sprayer, handtruck=handtruck, cylindercart=cylindercart, pallettruck=pallettruck, bin=bin240)
for f in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else TOOLS):
    TOOLS[f]()
