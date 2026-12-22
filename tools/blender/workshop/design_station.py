# Kelo-1 — tools/blender/workshop/design_station.py  (CC0, own work)
# The electronics bench's design station and programmer, each its own GLB at real size (three.js metres, +y up,
# +z toward the person using it):
#   laptop.glb         an 11.6-inch class laptop: 290 x 204 x 20 mm closed (Lenovo 100e class, maker's spec sheet
#                      290 x 204 x 19.9 mm); the lid is the node 'lid' with its pivot on the hinge line (closed at
#                      rotation 0, opened by turning it about x, negative = up). Marks: 'screen_mark' (the screen's
#                      centre, child of the lid, its face toward -y while closed), 'keys_l' / 'keys_r' (where the
#                      left and right hands type), 'pad' (the touchpad's centre), 'lid_edge' (front edge of the lid).
#   isp-programmer.glb an in-system programmer / debugger box: 75 x 18 x 52 mm (est., the size class of a
#                      Microchip Atmel-ICE); mark 'port' where its ribbon cable leaves, 'led' its status LED.
#   isp-clip.glb       the 2 x 5 IDC plug at the cable's end: 16 x 9 x 24 mm (est., 2.54 mm pitch plug body); mark
#                      'cord' where the cable goes in (its back, -z) and 'pins' its contact face (+z).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def laptop():
    reset()
    shell = mat('laptop_shell', (0.20, 0.21, 0.23), metal=0.3, rough=0.45)
    keys = mat('keys_black', (0.03, 0.03, 0.035), rough=0.7)
    pad = mat('touchpad', (0.12, 0.12, 0.13), rough=0.35)
    glass = mat('screen_black', (0.01, 0.012, 0.015), rough=0.15)
    W, D, T = 0.290, 0.204, 0.012       # the base: 12 mm thick, the lid 8 mm (19.9 mm closed)
    box('base', 0, T / 2, 0, W, T, D, shell, bevel=0.003)
    box('keyboard', 0, T + 0.0004, -0.028, 0.262, 0.0008, 0.095, keys)
    box('touchpad', 0, T + 0.0004, 0.062, 0.095, 0.0008, 0.055, pad)
    # (the lid's parts are placed where they are when it is shut, then hung on the hinge, which keeps them there)
    hinge = empty('lid', 0, T, -D / 2)
    box('lid_shell', 0, T + 0.004, 0, W, 0.008, D, shell, parent=hinge, bevel=0.003)
    box('screen', 0, T - 0.0002, -0.004, 0.256, 0.0008, 0.146, glass, parent=hinge)
    empty('screen_mark', 0, T - 0.0008, -0.004, parent=hinge)
    empty('lid_edge', 0, T + 0.004, D / 2, parent=hinge)
    empty('keys_l', -0.06, T + 0.002, -0.02)
    empty('keys_r', 0.06, T + 0.002, -0.02)
    empty('pad', 0, T + 0.002, 0.062)
    export('laptop')

def programmer():
    reset()
    body = mat('prog_body', (0.25, 0.30, 0.38), rough=0.55)
    black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.6)
    green = mat('led_green', (0.1, 0.8, 0.25), rough=0.4)
    box('body', 0, 0.009, 0, 0.075, 0.018, 0.052, body, bevel=0.003)
    box('port', 0, 0.009, 0.027, 0.022, 0.008, 0.004, black)
    box('led_lens', 0.025, 0.0182, 0.015, 0.004, 0.0008, 0.004, green)
    empty('port_mark', 0, 0.009, 0.029)
    empty('led', 0.025, 0.019, 0.015)
    export('isp-programmer')

def clip():
    reset()
    black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.6)
    box('plug', 0, 0.0045, 0, 0.016, 0.009, 0.024, black, bevel=0.001)
    box('latch', 0, 0.0095, -0.004, 0.006, 0.001, 0.008, black)
    empty('cord', 0, 0.0045, -0.012)
    empty('pins', 0, 0.0045, 0.012)
    export('isp-clip')

laptop(); programmer(); clip()
