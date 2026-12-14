# Felling axe: 0.76 m hickory handle, 1.4 kg head about 0.19 m long.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
wood = mat('hickory', (0.82, 0.64, 0.4), rough=0.6)
steel = mat('head', (0.25, 0.27, 0.3), metal=0.85, rough=0.45)
edge = mat('edge', (0.8, 0.8, 0.82), metal=1.0, rough=0.25)
# handle with a slight S-curve: a chain of tapered segments
prof = [(0.0, 0.0), (0.019, 0.0), (0.02, 0.03), (0.016, 0.12)] + [(0.016, 0.12 + 0.62 * k / 8) for k in range(1, 9)] + [(0.0, 0.745)]
o = lathe(prof, wood, steps=10, name='handle')
for v in o.data.vertices:
    v.co.y *= 0.65
    v.co.x += 0.012 * math.sin(v.co.z / 0.76 * math.pi * 1.5)
# head: wedge outline in X/Z, thick at the eye, thin at the bit
prof = [(-0.04, 0.0), (0.03, 0.0), (0.12, -0.035), (0.15, -0.04), (0.15, 0.07), (0.12, 0.065), (0.03, 0.05), (-0.04, 0.05)]
o = extrude_poly(prof, 0.034, steel, loc=(0, 0, 0.69), rot=(math.pi / 2, 0, 0))
for v in o.data.vertices:
    t = max(0.0, (v.co.x - 0.02) / 0.13)
    v.co.y *= (1 - 0.9 * t)
box((0.012, 0.006, 0.108), loc=(0.146, 0, 0.705), m=edge)
export('axe')
