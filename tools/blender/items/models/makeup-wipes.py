# Make-up remover wipes, a soft pack of 25: 0.19 x 0.12 x 0.035 m (est., typical 25-count packs are about 19 x 12 cm),
# rounded, with a resealable flip lid over the opening.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
pack = mat('pack', (0.85, 0.93, 0.96), rough=0.45)
band = mat('band', (0.2, 0.55, 0.75), rough=0.45)
lid = mat('lid', (0.95, 0.95, 0.95), rough=0.35)
box((0.19, 0.12, 0.035), loc=(0, 0, 0.0175), m=pack, bevel=0.012)
box((0.191, 0.03, 0.0352), loc=(0.0, -0.035, 0.0175), m=band, bevel=0.011)
box((0.085, 0.055, 0.004), loc=(0, 0.01, 0.036), m=lid, bevel=0.0015)
export('makeup-wipes')
