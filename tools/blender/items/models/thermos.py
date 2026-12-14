# Stainless vacuum flask: 0.3 m tall, 85 mm across, cup-lid on top.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
steel = mat('steel', (0.75, 0.76, 0.78), metal=1.0, rough=0.3)
green = mat('paint', (0.15, 0.4, 0.3), metal=0.3, rough=0.5)
black = mat('black', (0.07, 0.07, 0.08), rough=0.6)
lathe([(0.0, 0.0), (0.04, 0.0), (0.0425, 0.008), (0.0425, 0.22), (0.035, 0.235), (0.0, 0.235)], green, steps=24)
lathe([(0.035, 0.235), (0.033, 0.245), (0.0, 0.245)], black, steps=24)
lathe([(0.0, 0.24), (0.04, 0.24), (0.042, 0.3), (0.0, 0.3)], steel, steps=24)  # cup-lid
torus(0.042, 0.002, loc=(0, 0, 0.05), m=steel, maj=24, mn=4)
export('thermos')
