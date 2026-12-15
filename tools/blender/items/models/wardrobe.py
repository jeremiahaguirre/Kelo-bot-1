# Two-door wardrobe: 1.0 m wide, 0.6 m deep, 2.0 m tall, with a plinth, cornice and handles.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
wood = mat('wood', (0.75, 0.6, 0.42), rough=0.55)
dark = mat('trim', (0.45, 0.32, 0.2), rough=0.55)
steel = mat('handles', (0.75, 0.75, 0.77), metal=1.0, rough=0.3)
box((1.0, 0.6, 1.88), loc=(0, 0, 1.0), m=wood, bevel=0.005)
box((1.0, 0.6, 0.06), loc=(0, 0, 0.03), m=dark)
box((1.04, 0.64, 0.06), loc=(0, 0, 1.97), m=dark, bevel=0.01)
box((0.004, 0.02, 1.8), loc=(0, -0.3, 1.0), m=dark)
for sx in (-1, 1):
    box((0.02, 0.02, 0.2), loc=(sx * 0.04, -0.31, 1.05), m=steel, bevel=0.004)
export('wardrobe')
