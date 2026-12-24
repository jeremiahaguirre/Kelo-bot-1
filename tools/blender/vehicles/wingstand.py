# A padded stand for one of his airplane's wings (PLANE-1; js/planetrip.js). It stands on its leading edge in two cradles, as on the trailer.
# blender -b --python tools/blender/vehicles/wingstand.py  ->  assets/models/vehicles/wingstand.glb
# After the wing stands home builders use (est. from pictures): a frame of 40 mm square tube 3.4 m long, 1.0 m wide, two uprights a side of
# each cradle with a pad against the wing's face, carpet-lined cradles, four castors with brakes.
# Origin: the middle, on the floor; metres; x along the wing, z through its thickness. The leading edge lies EDGE over the floor.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
import look
from once import once
EDGE, AT, FOOT = .60, (1.585, -1.585), .17
colour('seat_pad', 0x20242a, 0, .9); colour('rim', 0xb9bdc2, .6, .4)
Y = 'paint_yellow'
begin()
for s in (-1, 1): box(-1.75, 1.75, FOOT, FOOT + .04, *sorted((s*.46, s*.50)), Y, .004)
for x in (-1.73, -.4, .4, 1.73): box(x - .02, x + .02, FOOT + .002, FOOT + .038, -.47, .47, Y, .004)
for x in AT:
    box(x - .025, x + .025, FOOT + .002, FOOT + .045, -.47, .47, Y, .004)
    box(x - .09, x + .09, EDGE - .050, EDGE - .036, -.14, .14, Y, .003)
    for s in (-1, 1):
        box(x - .02, x + .02, FOOT + .04, EDGE - .045, *sorted((s*.075, s*.115)), Y, .004)
        box(x - .02, x + .02, FOOT + .04, 1.36, *sorted((s*.30, s*.34)), Y, .004)
        plate([(x, FOOT + .04, s*.46), (x, FOOT + .04, s*.335), (x, FOOT + .34, s*.335)], .008, Y)
        box(x - .018, x + .018, 1.24, 1.28, *sorted((s*.150, s*.31)), Y, .003)
        box(x - .10, x + .10, 1.16, 1.36, *sorted((s*.140, s*.152)), Y, .004); box(x - .095, x + .095, 1.165, 1.355, *sorted((s*.092, s*.142)), 'seat_pad', .012)
        box(x - .09, x + .09, EDGE - .05, EDGE + .09, *sorted((s*.128, s*.14)), Y, .003)
    prism([(-.127, EDGE - .037), (-.127, EDGE + .11), (-.10, EDGE + .115), (-.075, EDGE + .05), (-.03, EDGE + .008), (0, EDGE), (.03, EDGE + .008), (.075, EDGE + .05), (.10, EDGE + .115), (.127, EDGE + .11), (.127, EDGE - .037)], x - .085, x + .085, 'seat_pad', 'x', .004)
for x in (-1.60, 1.60):
    for s in (-1, 1):
        z = s*.48; box(x - .05, x + .05, FOOT - .010, FOOT + .002, z - .045, z + .045, 'steel', .003); cyl((x, FOOT - .008, z), (x, FOOT - .030, z), .022, 'steel', seg=12)
        for d in (-.024, .024): box(x - .02, x + .045, .060, FOOT - .028, z + d - .003, z + d + .003, 'steel', .002)
        box(x - .02, x + .045, FOOT - .034, FOOT - .026, z - .027, z + .027, 'steel', .002)
        lathe([(.012, -.018), (.056, -.018), (.0625, -.012), (.0625, .012), (.056, .018), (.012, .018)], 'rubber', 'z', x + .02, .0625, z, 18, ring=True); cyl((x + .02, .0625, z - .030), (x + .02, .0625, z + .030), .013, 'steel', seg=10)
        box(x + .035, x + .105, .118, .126, z - .02, z + .02, 'knob_red', .003); box(x + .030, x + .046, .10, .126, z - .02, z + .02, 'knob_red', .002)
with wall(0, FOOT + .02, .50, 'z'): text('WING', .026, 'decal_black')
try: finish('wingstand', share=True)
except SystemExit as e: print(e)
once(os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/models/vehicles/wingstand.glb')), 80)
