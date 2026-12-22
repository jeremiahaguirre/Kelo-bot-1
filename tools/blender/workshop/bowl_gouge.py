# Kelo-1 — tools/blender/workshop/bowl_gouge.py  (CC0, own work)
# A 5/8 in bowl gouge in a long ash handle, as sold for bowl turning (est. from catalogue photos: 16 mm round
# high-speed-steel bar about 250 mm out of the ferrule, a 400 mm handle; about 0.65 m overall).
# Its own frame (three.js metres): the tool lies along +x, butt at x = 0, cutting tip at x = 0.65; the flute
# opens toward +y. Marks: grip_r (the back hand, on the handle 0.2 m from its end), grip_l (the front hand, at the ferrule just
# behind the tool rest), tip (the cutting edge).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from workshop_lib import *

reset()
ash = mat('ash_handle', (0.80, 0.66, 0.45), rough=0.55)
brass = mat('brass', (0.80, 0.62, 0.30), metal=0.9, rough=0.35)
hss = mat('hss', (0.66, 0.67, 0.70), metal=0.95, rough=0.25)
tube('handle_butt', (0.0, 0, 0), (0.03, 0, 0), 0.014, 0.017, m=ash)
tube('handle', (0.03, 0, 0), (0.37, 0, 0), 0.017, 0.016, m=ash)
tube('handle_neck', (0.37, 0, 0), (0.39, 0, 0), 0.016, 0.0145, m=ash)
tube('ferrule', (0.39, 0, 0), (0.40, 0, 0), 0.0145, m=brass)
tube('bar', (0.40, 0, 0), (0.62, 0, 0), 0.008, m=hss, seg=16)
# the ground tip: the bar swept back to the cutting edge, the flute's lip open upward
tube('tip', (0.62, 0, 0), (0.65, 0.004, 0), 0.008, 0.0035, m=hss, seg=16)
box('flute', 0.55, 0.0065, 0.0, 0.18, 0.003, 0.009, mat('flute_dark', (0.25, 0.25, 0.27), metal=0.9, rough=0.4))
empty('grip_r', 0.20, 0, 0)
empty('grip_l', 0.41, 0, 0)
empty('tip_mark', 0.65, 0.004, 0)
export('bowl-gouge')
