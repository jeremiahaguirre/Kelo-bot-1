# Kelo-1 — tools/blender/workshop/bench_tools.py  (CC0, own work)
# The hand tools of the electronics bench and the printer bench, each its own GLB, at real size (three.js metres):
#   soldering-iron.glb   a pencil iron like the Hakko FX-8801 with a conical tip: 0.19 m overall, grip 16 mm across (est.
#                        from catalogue photos)
#   flush-cutter.glb     side cutters like the Hakko CHP-170: 125 mm long (maker's spec), jaws closed
#   precision-driver.glb a precision screwdriver like a Wiha PicoFinish: 0.16 m overall, handle 15 mm across (est.)
#   print-scraper.glb    a print removal spatula: 0.20 m overall, blade 60 x 25 mm (est.)
# Each lies along +x, butt at x = 0, working end at +x. Marks: grip (where the hand holds it), tip (the working end).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

def iron():
    reset()
    blue = mat('iron_grip', (0.10, 0.20, 0.55), rough=0.7)
    black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.6)
    steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
    tube('cord_boot', (0.0, 0, 0), (0.03, 0, 0), 0.005, 0.007, m=black)
    tube('body', (0.03, 0, 0), (0.09, 0, 0), 0.007, 0.0075, m=black)
    tube('grip_sleeve', (0.09, 0, 0), (0.135, 0, 0), 0.008, 0.007, m=blue)
    tube('nut', (0.135, 0, 0), (0.145, 0, 0), 0.0065, 0.0055, m=steel)
    tube('sleeve', (0.145, 0, 0), (0.175, 0, 0), 0.0035, 0.003, m=steel, seg=14)
    tube('tip', (0.175, 0, 0), (0.19, 0, 0), 0.0025, 0.0004, m=steel, seg=14)
    empty('grip', 0.11, 0, 0)
    empty('tip_mark', 0.19, 0, 0)
    export('soldering-iron')

def cutter():
    reset()
    red = mat('stop_red', (0.75, 0.12, 0.10), rough=0.6)
    steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
    for s in (-1, 1):
        tube('handle_%s' % ('l' if s < 0 else 'r'), (0.0, 0, s * 0.022), (0.075, 0, s * 0.008), 0.0055, 0.0045, m=red)
        tube('jaw_%s' % ('l' if s < 0 else 'r'), (0.075, 0, s * 0.008), (0.125, 0, s * 0.0015), 0.0045, 0.0015, m=steel, seg=12)
    tube('pivot', (0.082, -0.005, 0), (0.082, 0.005, 0), 0.006, m=steel)
    empty('grip', 0.035, 0, 0)
    empty('tip_mark', 0.125, 0, 0)
    export('flush-cutter')

def driver():
    reset()
    black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.6)
    red = mat('stop_red', (0.75, 0.12, 0.10), rough=0.6)
    steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
    tube('cap', (0.0, 0, 0), (0.012, 0, 0), 0.006, 0.0075, m=red)
    tube('handle', (0.012, 0, 0), (0.095, 0, 0), 0.0075, 0.006, m=black)
    tube('shaft', (0.095, 0, 0), (0.157, 0, 0), 0.0015, m=steel, seg=10)
    tube('blade', (0.157, 0, 0), (0.16, 0, 0), 0.0015, 0.0006, m=steel, seg=10)
    empty('grip', 0.05, 0, 0)
    empty('tip_mark', 0.16, 0, 0)
    export('precision-driver')

def scraper():
    reset()
    black = mat('black_plastic', (0.05, 0.05, 0.06), rough=0.6)
    steel = mat('steel', (0.70, 0.71, 0.73), metal=0.95, rough=0.3)
    box('handle', 0.065, 0, 0, 0.13, 0.016, 0.026, black, bevel=0.004)
    box('shank', 0.14, 0, 0, 0.02, 0.006, 0.02, steel)
    box('blade', 0.17, 0, 0, 0.06, 0.0012, 0.025, steel)
    empty('grip', 0.06, 0, 0)
    empty('tip_mark', 0.2, 0, 0)
    export('print-scraper')

iron(); cutter(); driver(); scraper()
