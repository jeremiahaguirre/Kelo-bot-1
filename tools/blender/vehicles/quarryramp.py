# The ramp the dump truck backs up to tip into the jaw crusher's hopper (js/quarryramp.js, QUARRY_RAMP).
# blender -b --python tools/blender/vehicles/quarryramp.py  ->  assets/models/vehicles/quarryramp.glb
#
# Sizes (metres; 1.6 units a metre). Walls of precast interlocking concrete blocks 1.6 x 0.8 x 0.8 m (the common "lego" block, 2.4 t), laid in bond;
# the drive way between them 4.0 m wide (the truck is 2.5 m), 2.75 m up at the hopper (its rim is 3.4 m up: the truck's tray hangs over it and its
# lamp bar passes above it), level for 7.0 m, then 15 % down to the yard. The top course is the guard beside the wheels (0.45 m at the top; half a wheel).
# Origin: on the yard at the hopper's end, in the middle; the ramp goes off to -x. The crushed rock it is filled with is laid by the game (js/floors.js).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *

TOP, LEVEL, RUN, HALF, B = 2.75, 7.0, 2.75 / .15, 2.0, .8
begin()
colour('concrete_a', 0xa9a69e, 0, .92); colour('concrete_b', 0x9c988f, 0, .93); colour('concrete_c', 0xb3b0a8, 0, .92); colour('timber', 0x6b5138, 0, .9); colour('plate', 0x5b6067, .6, .55)
CON = ['concrete_a', 'concrete_b', 'concrete_c']
def fill(x): return TOP if x > -LEVEL else max(0, TOP - (-LEVEL - x) * .15)
def block(x0, x1, y, z0, z1, k, top):
    # (its chamfered edges run through from side to side: the joint shows on both faces, and the blocks sit right on one another)
    c = .055; prism([(x0+c, y), (x1-c, y), (x1, y+c), (x1, y+B-c), (x1-c, y+B), (x0+c, y+B), (x0, y+B-c), (x0, y+c)], z0, z1, CON[k % 3], b=0)
    if top:      # the knobs the next course would sit on
        n = max(1, round((x1-x0)/.8))
        for i in range(n):
            x = x0 + (i+.5)*(x1-x0)/n; loft([[(x+r*a, y+h, (z0+z1)/2+r*b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, h in ((.20, B-.005), (.15, B+.09))], m=CON[k % 3], b=0)
end = -LEVEL - RUN
for s in (-1, 1):
    z0, z1 = (HALF, HALF+B) if s > 0 else (-HALF-B, -HALF)
    for c in range(4):
        # (a course goes on as far as the fill beside it is within 40 cm of its foot: the wall stands at least that much over the wheels' way)
        far = end if c == 0 else -LEVEL - (TOP - max(0, c*B - .42)) / .15
        x, i = -.0, 0
        while x > far + .5:
            w = .8 if i == 0 and c % 2 else 1.6
            nx = x - w; above = c < 3 and nx > (-LEVEL - (TOP - max(0, (c+1)*B - .42)) / .15)
            block(nx, x, c*B, z0, z1, i*5 + c*3 + (s > 0), not above); x = nx; i += 1
# the head wall under the truck's tail, with a steel edge, and the timber the wheels come up against
for c in range(3):
    for i, (a, b) in enumerate(((-2.0, -.4), (-.4, 1.2), (1.2, 2.0)) if c % 2 else ((-2.0, -1.2), (-1.2, .4), (.4, 2.0))): block(-B, 0, c*B, a, b, i + c, False)
box(-B, 0, 2.4, TOP, -2.0, 2.0, 'concrete_b', .02); box(-.10, .012, TOP-.16, TOP+.012, -1.99, 1.99, 'plate', .006)
box(-.21, -.015, TOP-.004, TOP+.20, -1.55, 1.55, 'timber', .02)
for z in (-1.3, 0, 1.3): box(-.225, .0, TOP+.05, TOP+.13, z-.04, z+.04, 'plate', .004)
finish('quarryramp', angle=30)
