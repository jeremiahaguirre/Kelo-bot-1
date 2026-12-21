# Hand-painted tile (Talavera-style) ceramic vase: 0.26 m tall, 0.16 m across the belly, 0.09 m across the lip
# (est., from typical 10 in Talavera vases sold by Mexican pottery importers). White tin glaze, cobalt bands and
# a yellow band, painted flowers on the belly. Hollow neck (the opening is real).
import sys, os, math; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from kelo_lib import *
reset()
white = mat('tin glaze', (0.95, 0.93, 0.86), rough=0.3)
blue = mat('cobalt', (0.1, 0.22, 0.6), rough=0.3)
yellow = mat('ochre', (0.93, 0.7, 0.15), rough=0.3)
inside = mat('inside', (0.55, 0.38, 0.28), rough=0.8)
S = 32
# outside profile (radius, z), split into painted bands
lathe([(0.0, 0.0), (0.05, 0.0), (0.052, 0.006), (0.048, 0.014), (0.055, 0.03)], blue, steps=S)          # foot
lathe([(0.055, 0.03), (0.068, 0.05), (0.076, 0.07)], white, steps=S)
lathe([(0.076, 0.07), (0.079, 0.08), (0.08, 0.095)], blue, steps=S)                                     # lower band
lathe([(0.08, 0.095), (0.08, 0.115), (0.078, 0.13), (0.073, 0.145)], white, steps=S)                     # belly (flowers)
lathe([(0.073, 0.145), (0.068, 0.155), (0.062, 0.163)], yellow, steps=S)                                # shoulder band
lathe([(0.062, 0.163), (0.05, 0.178), (0.04, 0.195)], blue, steps=S)                                    # shoulder
lathe([(0.04, 0.195), (0.035, 0.215), (0.036, 0.235)], white, steps=S)                                  # neck
lathe([(0.036, 0.235), (0.042, 0.25), (0.045, 0.26), (0.039, 0.26)], blue, steps=S)                     # flared lip
lathe([(0.039, 0.26), (0.032, 0.245), (0.03, 0.215), (0.0, 0.205)], inside, steps=S)                    # the opening
# painted flowers on the belly: a yellow centre and five cobalt petals, six of them round the vase
for k in range(6):
    a = 2 * math.pi * k / 6
    cx, cy, z = 0.0805 * math.cos(a), 0.0805 * math.sin(a), 0.112
    c = sphere(0.006, loc=(cx, cy, z), m=yellow, seg=8, rings=4, scale=(0.35, 1, 1)); c.rotation_euler = (0, 0, a); apply(c)
    for p in range(5):
        b = 2 * math.pi * p / 5
        dz, dt = 0.012 * math.cos(b), 0.012 * math.sin(b)
        q = sphere(0.0065, loc=(0, 0, 0), m=blue, seg=8, rings=4, scale=(0.3, 0.8, 1.0))
        q.rotation_euler = (b, 0, a); q.location = ((0.0805 - 0.001) * math.cos(a) - dt * math.sin(a), (0.0805 - 0.001) * math.sin(a) + dt * math.cos(a), z + dz); apply(q)
export('ceramic-vase')
