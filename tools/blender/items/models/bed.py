# Single bed: 2.0 x 1.0 m, mattress top 0.55 m, headboard 1.0 m, pillow and duvet.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
wood = mat('frame', (0.6, 0.42, 0.26), rough=0.6)
sheet = mat('mattress', (0.95, 0.95, 0.93), rough=0.9)
duvet = mat('duvet', (0.3, 0.45, 0.7), rough=0.95)
box((2.0, 1.0, 0.25), loc=(0, 0, 0.2), m=wood, bevel=0.01)
for sx in (-1, 1):
    for sy in (-1, 1):
        box((0.07, 0.07, 0.1), loc=(sx * 0.95, sy * 0.45, 0.05), m=wood)
box((1.95, 0.95, 0.2), loc=(0, 0, 0.42), m=sheet, bevel=0.03)
box((0.06, 1.0, 0.7), loc=(-0.99, 0, 0.65), m=wood, bevel=0.01)       # headboard
box((0.04, 1.0, 0.25), loc=(0.99, 0, 0.42), m=wood, bevel=0.01)       # footboard
box((0.35, 0.6, 0.12), loc=(-0.75, 0, 0.57), m=sheet, bevel=0.04)    # pillow
box((1.35, 1.0, 0.06), loc=(0.3, 0, 0.54), m=duvet, bevel=0.02)
export('bed')
