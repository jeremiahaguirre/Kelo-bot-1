# Long heat-resistant gloves, lying slack as a pair, palms down: thick looped aramid (Kevlar) cloth, natural yellow, a
# canvas-backed gauntlet over the forearm. A person's pair is 15 to 18 in. long (est., the usual furnace and glass-shop
# range; no one maker's sheet read); these are 15.7 in. (400 mm) at a person's size, to the same measure as his welding
# gloves (14 in.): 1.12 of theirs. js/weldgloves.js puts them on: HEAT_GLOVE there has the same numbers, change both together.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from glove_lib import *
reset()
hide = mat('hide', (0.80, 0.60, 0.16), rough=1.0); cuff = mat('cuff', (0.76, 0.56, 0.17), rough=1.0); welt = mat('welt', (0.30, 0.24, 0.12), rough=0.9)
H, APART = 0.024, 0.126
HAND = [(0.06, 0.082, 0.0185), (0.03, 0.079, 0.0185), (0.0, 0.070, 0.0190), (-0.03, 0.063, 0.0200), (-0.06, 0.061, 0.0200), (-0.083, 0.058, 0.0180), (-0.094, 0.047, 0.0135)]
CUFF = [(0.026, 0.083, 0.0200), (0.05, 0.087, 0.0205), (0.08, 0.091, 0.0213), (0.14, 0.099, 0.0222), (0.20, 0.107, 0.0230), (0.285, 0.117, 0.0236)]
def pair(side):
    hand = skin(HAND, hide, 0.0078, 0.047, 0.0212, 0.0155, 0.0222, 0.0805, 0.0685)
    rings = []
    for i in range(23):
        y = CUFF[0][0] + (CUFF[-1][0] - CUFF[0][0]) * i / 22; j = max(k for k in range(len(CUFF) - 1) if CUFF[k][0] <= y + 1e-9); a, b = CUFF[j], CUFF[j + 1]; t = (y - a[0]) / (b[0] - a[0])
        rings.append((y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
    arm = tube(rings, cuff, 32); y, w, h = CUFF[-1]
    hem = tube([(y - 0.012, w - 0.004, h - 0.004), (y + 0.001, w - 0.004, h - 0.004), (y + 0.0035, w, h), (y + 0.001, w + 0.0025, h + 0.0004), (y - 0.014, w + 0.0014, h + 0.0004)], welt, 32)
    y, w, h = CUFF[0]; seam = tube([(y - 0.004, w - 0.004, h - 0.002), (y - 0.003, w + 0.002, h + 0.0020), (y + 0.003, w + 0.002, h + 0.0020), (y + 0.004, w - 0.002, h)], welt, 32)
    lay([hand, arm, hem, seam], side, H, APART)
pair(1); pair(-1)
export('heat-gloves')
