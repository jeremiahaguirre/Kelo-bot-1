# The step stool he works at the wing roots from (PLANE-1; js/planetrip.js): one step, kept by the wing stands.
# blender -b --python tools/blender/vehicles/stepstool.py  ->  assets/models/vehicles/stepstool.glb
# After the one-step shop stools in welded steel tube (est. from pictures): top 40 x 30 cm, 25 cm high, ribbed rubber mat, legs of 22 mm tube splayed
# 8 degrees, a rung all round, a hand hole in the top at either side, rubber feet. About 3 kg.
# Origin: the middle, on the floor; metres; x is its width.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import look
from once import once
H, W, D = .25, .20, .15
colour('mat_black', 0x1b1d20, 0, .95); Y = 'paint_yellow'
begin()
for s in (-1, 1):
    box(-W, W, H - .034, H - .008, *sorted((s*(D - .012), s*D)), Y, .003)                                  # the rim, front and back
    box(*sorted((s*(W - .012), s*W)), H - .034, H - .008, -D + .010, D - .010, Y, .003)                    # and the sides
box(-W + .008, W - .008, H - .014, H - .005, -D + .008, D - .008, Y, .002)                                 # the plate
box(-.150, .150, H - .007, H - .001, -D + .018, D - .018, 'mat_black', .002)                              # the mat, ribs across
for i in range(11): box(-.146, .146, H - .003, H, -.116 + i*.0232 - .005, -.116 + i*.0232 + .005, 'mat_black', .001)
for s in (-1, 1): box(*sorted((s*.162, s*.184)), H - .0055, H - .0035, -.045, .045, 'black', .001)         # hand holes
top = lambda sx, sz: (sx*(W - .022), H - .018, sz*(D - .022))
foot = lambda sx, sz: (sx*(W + .010), .012, sz*(D + .008))
mid = lambda sx, sz, y: tuple(a + (b - a)*((H - .018 - y)/(H - .030)) for a, b in zip(top(sx, sz), foot(sx, sz)))
for sx in (-1, 1):
    for sz in (-1, 1):
        cyl(top(sx, sz), foot(sx, sz), .011, Y, seg=12); f = foot(sx, sz)
        cyl((f[0], .026, f[2]), (f[0], 0, f[2]), .0165, 'rubber', seg=14)
for sx in (-1, 1): cyl(mid(sx, -1, .085), mid(sx, 1, .085), .008, Y, seg=10)
for sz in (-1, 1): cyl(mid(-1, sz, .105), mid(1, sz, .105), .008, Y, seg=10)
try: finish('stepstool', share=True)
except SystemExit as e: print(e)
once(os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/vehicles/stepstool.glb')), 80)
