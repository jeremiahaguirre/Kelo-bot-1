# Leather work gloves, lying slack as a pair, palms down: tan grain leather, unlined, a short soft cuff of the
# same hide with a turned hem. A person's pair is about 10.5 in. (267 mm) long (est., the usual large work glove with a
# 2.5 in. cuff; no one maker's sheet read), to the same measure as his welding gloves (14 in.): 0.75 of theirs.
# js/weldgloves.js puts them on: LEATHER_GLOVE (js/leathergloves.js) has the same numbers, change both together.
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from glove_lib import *
reset()
hide = mat('hide', (0.62, 0.41, 0.19), rough=0.8); cuff = mat('cuff', (0.56, 0.36, 0.16), rough=0.8); welt = mat('welt', (0.33, 0.20, 0.09), rough=0.8)
H, APART = 0.0185, 0.106
HAND = [(0.045, 0.071, 0.0163), (0.03, 0.069, 0.0162), (0.0, 0.061, 0.0155), (-0.03, 0.058, 0.0160), (-0.06, 0.057, 0.0160), (-0.083, 0.054, 0.0145), (-0.094, 0.045, 0.0105)]
CUFF = [(0.026, 0.0695, 0.0170), (0.05, 0.073, 0.0172), (0.08, 0.077, 0.0175), (0.134, 0.084, 0.0180)]
def pair(side):
    hand = skin(HAND, hide, 0.0068, 0.036, 0.0190, 0.0128, 0.0198, 0.0798, 0.0678)
    bm = bmesh.new(); bm.from_mesh(hand.data)              # worn: soft dents, folds across the knuckles
    for v in bm.verts:
        x, y, z = v.co; k = math.sin(x * 61 + 1) * math.cos(y * 73) + 0.6 * math.sin(x * 117 - y * 91)
        v.co.z = H + (z - H) * (1 + 0.05 * k + 0.05 * math.sin(y * 240) * math.exp(-((y + 0.083) / 0.02) ** 2)) if abs(z) > 0.05 else z * (1 + 0.05 * k)
    bm.to_mesh(hand.data); bm.free()
    rings = []
    for i in range(14):
        y = CUFF[0][0] + (CUFF[-1][0] - CUFF[0][0]) * i / 13; j = max(k for k in range(len(CUFF) - 1) if CUFF[k][0] <= y + 1e-9); a, b = CUFF[j], CUFF[j + 1]; t = (y - a[0]) / (b[0] - a[0])
        rings.append((y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
    arm = tube(rings, cuff, 32); y, w, h = CUFF[-1]
    hem = tube([(y - 0.010, w - 0.003, h - 0.003), (y + 0.001, w - 0.003, h - 0.003), (y + 0.003, w, h), (y + 0.001, w + 0.0018, h + 0.0004), (y - 0.011, w + 0.0010, h + 0.0004)], welt, 32)
    y, w, h = CUFF[0]; seam = tube([(y - 0.004, w - 0.003, h - 0.002), (y - 0.003, w + 0.0014, h + 0.0014), (y + 0.003, w + 0.0014, h + 0.0014), (y + 0.004, w - 0.002, h)], welt, 32)
    lay([hand, arm, hem, seam], side, H, APART)
pair(1); pair(-1)
export('leather-gloves')
