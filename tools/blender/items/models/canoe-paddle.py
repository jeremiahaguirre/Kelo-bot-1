# Single-bladed canoe paddle: 1.45 m (57 in), blade 0.50 x 0.20 m, 28 mm ash shaft, T grip (est. from common catalogue sizes). Blade down.
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from kelo_lib import *
reset()
ash = mat('ash', (0.80, 0.62, 0.40), rough=0.45)
dark = mat('walnut', (0.38, 0.23, 0.13), rough=0.45)
tip = mat('resin', (0.12, 0.12, 0.13), rough=0.4)
def w(z):
    t = z / 0.50
    return 0.1 * min(1, math.sqrt(max(0, t * 9)) * 0.62 + 0.3) if t < 0.18 else 0.1 * (1 - max(0, (t - 0.55) / 0.45) ** 2 * 0.84)
zs = [0.5 * k / 28 for k in range(29)]
def blade(x0, x1, th, m):
    pts = [(max(-w(z), min(w(z), x0)), z) for z in zs] + [(max(-w(z), min(w(z), x1)), z) for z in reversed(zs)]
    o = extrude_poly(pts, th, m, rot=(math.pi / 2, 0, 0))
    bevel_obj(o, 0.0015)
blade(-0.1, -0.034, 0.009, ash); blade(-0.034, -0.02, 0.0095, dark); blade(-0.02, 0.02, 0.0115, ash); blade(0.02, 0.034, 0.0095, dark); blade(0.034, 0.1, 0.009, ash)
extrude_poly([(-0.032, 0), (0.032, 0), (0.045, 0.016), (-0.045, 0.016)], 0.0105, tip, rot=(math.pi / 2, 0, 0))
cyl(0.005, 0.28, loc=(0, 0, 0.30), m=ash, verts=14, r2=0.0135)                    # the shaft runs into the blade
cyl(0.0140, 0.97, loc=(0, 0, 0.92), m=ash, verts=18)
g = cyl(0.0165, 0.115, loc=(0, 0, 1.433), m=dark, verts=18, rot=(0, math.pi / 2, 0)); bevel_obj(g, 0.006, 2)
cyl(0.0142, 0.03, loc=(0, 0, 1.405), m=dark, verts=18, r2=0.017)
export('canoe-paddle')
