# Steel shelving unit: 0.9 m wide, 0.4 m deep, 1.8 m tall, five shelves at real heights.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
steel = mat('upright', (0.35, 0.38, 0.42), metal=0.7, rough=0.4)
shelf = mat('shelf', (0.75, 0.77, 0.8), metal=0.6, rough=0.45)
for sx in (-1, 1):
    for sy in (-1, 1):
        box((0.035, 0.035, 1.8), loc=(sx * 0.43, sy * 0.18, 0.9), m=steel)
for z in (0.1, 0.5, 0.9, 1.3, 1.78):
    box((0.9, 0.4, 0.02), loc=(0, 0, z), m=shelf)
export('shelving-unit')
