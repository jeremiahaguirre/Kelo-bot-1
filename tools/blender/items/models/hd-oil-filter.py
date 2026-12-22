# Heavy-duty spin-on oil filter: Fleetguard LF9009, 11.88 in high, 4.66 in across (0.302 x 0.118 m, finditparts.com),
# standing on its gasket end, where the thread is.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
black = mat('can', (0.09, 0.1, 0.12), metal=0.3, rough=0.35)
white = mat('label', (0.9, 0.91, 0.92), rough=0.5)
red = mat('stripe', (0.75, 0.08, 0.07), rough=0.5)
rubber = mat('gasket', (0.03, 0.03, 0.03), rough=0.9)
steel = mat('plate', (0.65, 0.66, 0.68), metal=1.0, rough=0.4)
lathe([(0.03, 0.012), (0.03, 0.004), (0.05, 0.004), (0.0585, 0.004), (0.0592, 0.012), (0.0575, 0.018), (0.0575, 0.268), (0.054, 0.284), (0.044, 0.295), (0.018, 0.299), (0, 0.3)], m=black, steps=36)
torus(0.054, 0.004, loc=(0, 0, 0.004), m=rubber, maj=36, mn=6); lathe([(0.0285, 0.03), (0.0285, 0.003), (0.031, 0.003)], m=steel, steps=24)
lathe([(0.0578, 0.075), (0.0578, 0.225)], m=white, steps=36); lathe([(0.0581, 0.175), (0.0581, 0.2)], m=red, steps=36); lathe([(0.0581, 0.1), (0.0581, 0.106)], m=red, steps=36)
export('hd-oil-filter')
