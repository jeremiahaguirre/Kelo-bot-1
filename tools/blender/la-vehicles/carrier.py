# The car carrier that unloads behind Pacific Motors (js/lamotors.js, la-motors-carrier).
# blender -b --python tools/blender/la-vehicles/carrier.py  ->  assets/models/la-vehicles/car-carrier.glb
#
# A tractor with a two-deck car trailer, 14.5 m, standing on y 0: lower deck's top 1.00 m, upper 2.84 m (js/lamotors.js puts four sedans on them), posts at
# x -1.875 and every 2.5 m behind, 1.02 m off the middle, so a sedan with its mirrors passes; axles at x 0.875, -1.125, -8.875, -10.875, tyres 0.75 m.
# The look is est. from pictures: a hooded cab with its barred grille, stacks behind perforated guards, tanks with steps, fenders, a ladder; decks of
# open wheel tracks with holes, cross beams, side channels, rams that lift the upper deck, ramps slid in at the tail, straps, lamps along the side.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carkit import *
W, ST, S, D, BL = 'CarrierCab', 'CarrierSteel', 'CarChrome', 'CarrierDark', 'CarrierStripe'
colour(W, 0xf1f5f9, .3, .34); colour(BL, 0x2a69b4, .1, .4); colour(ST, 0x8794a5, .35, .45); colour(S, 0xd8dee6, .88, .2); colour(D, 0x171a20, .25, .6); colour('CarrierHead', 0xfff8e6, 0, .2)
letters_apart(); body = start(); AXL = (.875, -1.125, -8.875, -10.875); HB = .94
# --- the tractor: hood, cab, sleeper in one skin with the front wheels' arches cut in
st = outline([(1.84, 0), (1.835, .55), (1.80, .72), (1.70, .83)], [1.50, .43, .40, .02, -.02, -.10, -.14, -.74], (.875,), .375, .06, .50, lambda x: .88 + .12*max(0, min(1, (.45-x)/.12)), [(-.80, .99), (-.82, .93), (-.82, 0)], 9)
crest = lambda x, z: 1.50 + .10*min(1, (1.84-x)/1.2) if x > .415 else 2.40
inset = lambda y, x: (.14*max(0, (y-1.25)/.35)**2 if x > .415 else .05*max(0, (y-1.6)/.8))
def kind(x, y, z):
    if x > 1.72 and z > .56 and .725 < y < .935: return T if y < .74 or y > .92 else 'CarrierHead' if x > 1.76 else 'lamp_amber'
    if x > 1.76: return T if .70 < y < 1.42 and z < .56 else W
    if x < .40 and y > 1.0:
        if .02 < x < .36 and 1.62 < y < 2.12: return G
        if -.02 < x < .40 and 1.56 < y < 2.18: return T
        if -.14 < x < -.10: return D
    return BL if 1.02 < y < 1.14 else W
E = skin(st, [.70, .725, .74, .92, .935, 1.02, 1.14, 1.25, 1.42, 1.56, 1.62, 2.12, 2.18], crest, inset, kind, .24)
deck([e for e in E if e[0] > .41], .06, (0, .5, .85, 1), lambda x, f: W)
FR = [(.41, 1.585, 0), (.41, 1.585, .72), (.40, 1.585, .90), (.36, 1.585, .955)]; TO = [(.20, 2.38, 0), (.20, 2.38, .66), (.19, 2.38, .82), (.16, 2.38, .90)]
house(FR + [(-.80, 1.585, .95), (-.80, 1.585, 0)], TO + [(-.80, 2.38, .92), (-.80, 2.38, 0)], (0, .06, .74, .80, 1), lambda i, k: (G if .06 < k < .74 and i < 2 else T if k < .8 and i < 3 else W) if i < 3 else None)
loft([[(x, y, z) for x, z in ((.27, 0.90), (.27, -.90), (-.80, -.93), (-.80, .93))] for y in (2.37,)] + [[(.10, 2.50, .78), (.10, 2.50, -.78), (-.80, 2.62, -.84), (-.80, 2.62, .84)]], W, b=.02)
with wall(1.838, 1.06, 0, 'x'):
    for x in (-.55, .55): box(x-.02, x+.02, -.37, .37, -.03, .024, S, 0)
    for y in (-.36, .36): box(-.55, .55, y-.02, y+.02, -.03, .024, S, 0)
    for i in range(9): x = -.44 + i*.11; box(x-.010, x+.010, -.35, .35, -.01, .018, S, 0)
loft([[(x + dx, y, z) for dx, y in ((-.10, .36), (0, .36), (.02, .42), (.02, .62), (0, .66), (-.10, .66))] for x, z in ((1.55, -1.0), (1.80, -.96), (1.90, -.75), (1.92, 0), (1.90, .75), (1.80, .96), (1.55, 1.0))], S)
plate_on(1.941, .51, 'x', 'KELO 2')
for i in range(5):
    with wall(.10, 2.46, -.60 + i*.30, 'x'): box(-.045, .045, -.018, .018, -.05, .06, 'lamp_amber', 0)
box(-.70, 1.78, .44, .60, -.60, .60, D, 0)
for s in both():
    box(-.70, 1.70, .52, 1.2, .56, .62, D, 0)
    with wall(1.55, 1.13, .85): louvre(.26, .16, 4, D)
    # stacks in their guards, tanks with their straps and steps, the mirrors, the door's handle and grab rail
    cyl((-.95, .60, .80), (-.95, 2.60, .80), .052, S, seg=12); cyl((-.95, 2.58, .80), (-1.03, 2.74, .80), .052, S, seg=12); cyl((-.95, 1.10, .80), (-.95, 1.95, .80), .078, T, seg=14); box(-.99, -.80, 1.96, 2.0, .60, .78, D, 0); box(-.99, -.80, 1.10, 1.14, .60, .78, D, 0)
    cyl((-.52, .55, .86), (.34, .55, .86), .205, S, seg=20, b=.02)
    for x in (-.34, .14): lathe([(.207, -.022), (.212, -.022), (.212, .022), (.207, .022)], D, 'x', x, .55, .86, 20, cap=False)
    step(-.08, .78, .99, .40, .16, D); box(-.12, .12, .52, .70, .55, .70, D, 0)
    west = 1.02; rail([(.12, 2.20, .90), (.50, 2.22, 1.12), (.50, 1.72, 1.12), (.30, 1.70, .92)], .013, S, .05, 5); box(.455, .515, 1.76, 2.18, 1.03, 1.21, D, .015); flat([(.4535, y, z) for y, z in ((1.79, 1.05), (1.79, 1.19), (2.15, 1.19), (2.15, 1.05))], S)
    handle(.06, 1.46, .985, S, .14); rail([(-.06, 1.30, .985), (-.06, 1.30, 1.03), (-.06, 2.0, 1.02), (-.06, 2.0, .965)], .012, S, .03, 5)
    # quarter fenders over the drive wheels
    n = 7; loft([[(-1.125 + r*math.cos(t), .375 + r*math.sin(t), z) for r, z in ((.425, .70), (.425, 1.0), (.437, 1.0), (.437, .70))] for t in [math.radians(20 + 140*i/n) for i in range(n+1)]], D); box(-1.15, -1.10, .60, .80, .44, .72, D, 0)
    with wall(-.41, 1.30, 1.0): text('PACIFIC AUTO', .055, 'decal_blue', .003)   # (on the sleeper's side: it stood in the skin and out behind it)
# --- the frame of the tractor and the trailer: rails, cross members, the turntable
for s in both(): box(-12.35, 1.70, .44, .64, .38, .54, D, 0)
for i in range(9): x = -1.9 - i*1.25; box(x-.05, x+.05, .48, .62, -.40, .40, D, 0)
lathe([(.42, .62), (.42, .70), (0, .70)], D, 'y', -1.35, 0, 0, 18, cap=False); box(-1.80, -.90, .60, .82, -.50, .50, D, 0)
# --- the decks: channels along the sides, cross beams, two wheel tracks of pressed plate with holes
X0, X1 = -12.50, -1.26
def lay(top, t):
    for s in both():
        box(X0, X1, top-t, top+.10, 1.04, 1.10, BL, .008); box(X0, X1, top-t, top-t+.03, .94, 1.05, ST, 0)
        box(X0+.02, X1-.02, top-.035, top, .42, 1.045, ST, 0); box(X0+.02, X1-.02, top-.001, top+.035, .415, .435, ST, 0)
        for i in range(27): x = X0 + .28 + i*.413; quad_up(x-.13, x+.13, .50, .62, top+.0015); quad_up(x-.13, x+.13, .80, .92, top+.0015)
    for i in range(10): x = X0 + .10 + i*(X1-X0-.20)/9; box(x-.045, x+.045, top-t, top-.034, -1.045, 1.045, ST, 0)
def quad_up(x0, x1, z0, z1, y): flat([(x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)], D)
lay(1.0, .20); lay(2.84375, .18)
box(X1-.03, X1, .80, 1.45, -1.04, 1.04, ST, 0); box(X1-.03, X1, 2.66, 3.0, -1.04, 1.04, ST, 0)
for s in both():
    for k in range(5):
        x = -1.875 - k*2.5; box(x-.055, x+.055, .82, 2.68, .985, 1.075, ST, .01); box(x-.10, x+.10, 1.0, 1.10, .96, 1.04, ST, 0); box(x-.10, x+.10, 2.56, 2.67, .96, 1.04, ST, 0)
        if k < 4: ram((x-.02, 1.09, 1.02), (x-2.5+.03, 2.62, 1.02), .032, .55); box(x-.045, x+.02, 1.04, 1.14, .985, 1.055, D, 0); box(x-2.5, x-2.42, 2.58, 2.68, .985, 1.055, D, 0)
    for i in range(6): x = -2.6 - i*1.9; box(x-.05, x+.05, .865, .905, 1.098, 1.112, 'lamp_amber' if i < 5 else 'lamp_red', 0)
    for i in range(4):
        with wall(-3.1 - i*2.5, 2.74, 1.10): lathe([(.05, -.01), (.05, .03), (.02, .035), (0, .035)], D, seg=8, cap=False)      # the straps' winches
    box(X0-.02, X0+.03, .52, .80, .60, 1.02, D, 0); box(X0-.034, X0-.018, .60, .72, .66, .80, 'lamp_red', 0); box(X0-.034, X0-.018, .60, .72, .82, .96, 'lamp_red', 0)
    box(-12.46, -10.2, .72, .78, .50, .80, S, 0)      # a ramp, slid in under the lower deck
    for x in (-11.37, -1.71): box(x-.025, x+.025, .585, .635, .50, .99, D, 0)
    box(-11.38, -11.36, .20, .62, .70, .98, 'rubber', 0); box(-1.72, -1.70, .20, .62, .70, .98, 'rubber', 0)
    for x in (-8.875, -10.875): box(x-.42, x+.42, .40, .46, .44, .50, D, 0); box(x-.07, x+.07, .34, .50, .42, .52, D, 0)
box(X0-.02, X0+.02, .50, .60, -1.0, 1.0, D, 0); plate_on(X0-.021, .55, '-x', 'KELO 3', .26, .10)
for a in AXL:
    cyl((a, .375, -.80), (a, .375, .80), .06, D, seg=10); 
    for s in both():
        with at(a, .375, .85):
            lathe([(.205, -.115), (.225, -.13), (.345, -.125), (.371, -.095), (.375, -.04), (.375, .04), (.371, .095), (.345, .125), (.225, .13), (.205, .115)], 'CarTyre', seg=24, cap=False)
            for z in (-.045, .045): lathe([(.376, z-.007), (.3735, z), (.376, z+.007)], D, seg=24, cap=False)
            lathe([(.212, .118), (.206, .127), (.19, .120), (.18, .045), (.14, .035), (.10, .045), (.10, .10), (.08, .11), (0, .112)], S, seg=18, cap=False); ring(.09, 6, .011, D, .106, .010); lathe([(0, -.08), (.21, -.08)], D, seg=12, cap=False)
            for i in range(6):
                with at(.160*math.cos(i*math.pi/3), .160*math.sin(i*math.pi/3), .041): flat([(.017*math.cos(b*math.pi/3), .017*math.sin(b*math.pi/3), .002) for b in range(6)], D)
end('car-carrier')
