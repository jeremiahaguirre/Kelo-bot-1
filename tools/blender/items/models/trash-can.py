# Kitchen pedal bin: 0.3 m across, 0.65 m tall, brushed steel with a black lid and pedal.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
steel = mat('steel', (0.72, 0.73, 0.75), metal=1.0, rough=0.35)
black = mat('lid', (0.08, 0.08, 0.09), rough=0.5)
lathe([(0.0, 0.0), (0.14, 0.0), (0.15, 0.02), (0.15, 0.6), (0.0, 0.6)], steel, steps=24)
lathe([(0.0, 0.6), (0.152, 0.6), (0.15, 0.625), (0.12, 0.645), (0.0, 0.65)], black, steps=24)
box((0.08, 0.06, 0.02), loc=(0.17, 0, 0.03), m=black, bevel=0.005)
export('trash-can')
