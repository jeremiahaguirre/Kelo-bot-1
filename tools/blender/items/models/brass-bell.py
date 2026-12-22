# Brass hand bell: 0.09 m across the mouth, 0.17 m tall with a turned walnut handle (est. from common school and desk bells).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
brass = mat('brass', (0.83, 0.64, 0.26), metal=1.0, rough=0.22)
wood = mat('walnut', (0.33, 0.18, 0.09), rough=0.4)
iron = mat('iron', (0.12, 0.12, 0.13), metal=0.8, rough=0.5)
lathe([(0.045, 0.0), (0.0455, 0.004), (0.037, 0.016), (0.031, 0.034), (0.028, 0.052), (0.021, 0.064), (0.0, 0.069), (0.0, 0.066), (0.019, 0.061), (0.026, 0.05), (0.029, 0.033), (0.035, 0.015), (0.0425, 0.002), (0.045, 0.0)], brass, steps=32)
cyl(0.0022, 0.055, loc=(0, 0, 0.036), m=iron, verts=6)
sphere(0.008, loc=(0, 0, 0.011), m=iron, seg=12, rings=8)
lathe([(0.0, 0.066), (0.012, 0.067), (0.012, 0.073), (0.007, 0.078), (0.0, 0.08)], brass, steps=20)
lathe([(0.0, 0.076), (0.0075, 0.078), (0.007, 0.088), (0.012, 0.108), (0.0125, 0.13), (0.008, 0.15), (0.0105, 0.16), (0.007, 0.169), (0.0, 0.171)], wood, steps=20)
export('brass-bell')
