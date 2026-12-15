# The grain bins: three corrugated steel bins 9.1 m across, eight 1.1 m rings (8.8 m to the eave), a 2.8 m
# roof cone, on ring-wall pads (js/farmdata.js FARM_BUILDINGS.bins: lot 30 x 11 m, diaM 9.1, count 3, 470 t
# each). Reference: a 30 ft (9.1 m) 8-ring farm bin (GSI/Sukup class) holds about 18 000 bu (~470 t of wheat).
# Jack-built: the jacks (frame stage) hold the roof while each ring goes on under it, and come away once done.
# blender -b --python tools/blender/farm/bins.py  ->  assets/models/farm/bins.glb
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fkit import *

reset()
galv = mat('bin_galv', 0xc7ccd0, metal=0.7, rough=0.3)
galv2 = mat('bin_galv_dark', 0xa9b1b5, metal=0.7, rough=0.35)
jack = mat('jack_orange', 0xd04a1a, rough=0.6)
dark = mat('ladder_dark', 0x2f3337, metal=0.4, rough=0.6)
fanm = mat('fan_grey', 0x4b5563, metal=0.4, rough=0.5)
W, N, R, RING, RINGS = 30.0, 3, 9.1 / 2, 1.1, 8
H = RING * RINGS
gap = (W - N * 2 * R) / (N - 1)
for i in range(N):
    cx = -W / 2 + R + i * (2 * R + gap)
    j = piece('frame', 'jacks%d' % i)
    for k in range(6):
        a = k / 6 * 2 * math.pi
        box('jack', (0.2, 2.2, 0.2), (cx + math.cos(a) * (R + 0.3), FY + 1.1, math.sin(a) * (R + 0.3)), jack, j)
    w = piece('walls', 'bin%d_round' % i)
    for k in range(RINGS):
        cyl('ring', R, RING, (cx, FY + (k + 0.5) * RING, 0), galv2 if k % 2 else galv, 'y', w, 48)
    for k in range(16):  # the wall stiffeners outside the sheets
        a = k / 16 * 2 * math.pi
        box('stiffener', (0.08, H, 0.08), (cx + math.cos(a) * (R + 0.04), FY + H / 2, math.sin(a) * (R + 0.04)), galv2, w, rot=(0, -a, 0))
    r = piece('roof', 'roof%d' % i)
    cyl('roof_cone', R + 0.2, 2.8, (cx, FY + H + 1.4, 0), galv, 'y', r, 48, r2=0.0)
    cyl('roof_vent', 0.6, 0.4, (cx, FY + H + 2.9, 0), galv2, 'y', r, 16, r2=0.5)
    f = piece('fit', 'ladder%d' % i)
    lx, lz = cx + R * 0.7, R * 0.72
    for s in (-1, 1):
        box('rail', (0.05, H, 0.05), (lx + s * 0.2 * 0.72, FY + H / 2, lz - s * 0.2 * 0.7), dark, f)
    for k in range(int(H / 0.3)):
        rod('rung', (lx - 0.144, FY + 0.3 + k * 0.3, lz + 0.14), (lx + 0.144, FY + 0.3 + k * 0.3, lz - 0.14), 0.015, dark, f, 6)
    fn = piece('fit', 'fan%d_solid' % i)
    cyl('fan_housing', 0.5, 0.8, (cx, FY + 0.6, R + 0.3), fanm, 'z', fn, 20)
    box('fan_duct', (0.7, 0.7, 0.3), (cx, FY + 0.6, R - 0.05), galv2, fn)
save('bins')
