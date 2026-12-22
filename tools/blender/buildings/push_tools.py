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
#   Walk-behind roller, BOMAG BW 65 H: 2200 x 762 x 960 mm, two drums 650 mm wide and 400 mm across, about 700 kg.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kb
from chore_tools import rod, shell, ring

OUT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'assets', 'models', 'buildings'))


def mats():
    return dict(
        tray=kb.mat('pt_tray', 0x1f5fa8, 0.42, 0.45), wood=kb.mat('pt_wood', 0xa9794a, 0.7), black=kb.mat('pt_black', 0x1b1e22, 0.6),
        rubber=kb.mat('pt_rubber', 0x17181b, 0.92), steel=kb.mat('pt_steel', 0x8b9198, 0.4, 0.85), plate=kb.mat('pt_plate', 0x4a5057, 0.45, 0.8),
        yellow=kb.mat('pt_yellow', 0xeab308, 0.42), grey=kb.mat('pt_grey', 0x5b6168, 0.55), load=kb.mat('pt_load', 0x8d8a84, 0.96))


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
            kb.cyl(part, 0.05, 0.02, s * 0.33, R, z, M['black'], axis='x', verts=12)
            for i in range(4):
                q = i * math.pi / 2
                kb.box(part, 0.012, 0.05, 0.05, s * 0.326, R + math.sin(q) * 0.13, z + math.cos(q) * 0.13, M['black'])
    for s in (-1, 1):
        kb.box('body', 0.035, 0.15, 0.92, s * 0.3635, 0.29, (ZR + ZF) / 2, M['yellow'])            # side frames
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
        rod('body', (s * 0.14, 0.58, 0.80), (s * 0.10, 0.92, 0.04), 0.02, M['black'])
        kb.cyl('body', 0.02, 0.14, s * 0.20, 0.93, 0, M['rubber'], axis='x', verts=12)
    rod('body', (-0.28, 0.93, 0), (0.28, 0.93, 0), 0.014, M['black'])
    kb.box('body', 0.16, 0.10, 0.08, 0, 0.90, 0.07, M['grey'])                                     # control head
    done('push-roller', {'grip': [0.20, 0.93, 0], 'axle': [R, ZR]})


for f in (barrow, compactor, roller):
    f()
