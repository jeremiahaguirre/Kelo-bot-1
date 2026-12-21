# One make-up remover wipe, folded in four: 0.10 x 0.10 x 0.003 m (est., a 20 x 20 cm wipe folded twice).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
cloth = mat('wipe', (0.97, 0.97, 0.95), rough=0.95)
box((0.10, 0.10, 0.0015), loc=(0, 0, 0.00075), m=cloth, bevel=0.0005)
box((0.098, 0.098, 0.0015), loc=(0.001, -0.001, 0.00225), m=cloth, bevel=0.0005)
export('makeup-wipe')
