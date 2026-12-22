# Workshop funnel: 6 in (0.152 m) mouth, 0.22 m high (est.), spout down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
red = mat('plastic', (0.8, 0.13, 0.1), rough=0.45)
lathe([(0.0065, 0), (0.0105, 0.085), (0.02, 0.1), (0.07, 0.165), (0.0745, 0.215), (0.076, 0.22), (0.0735, 0.22), (0.072, 0.214), (0.0675, 0.167), (0.018, 0.103), (0.0088, 0.086), (0.005, 0)], m=red, steps=32)
torus(0.012, 0.003, loc=(0.088, 0, 0.212), m=red, maj=16, mn=6)
export('oil-funnel')
