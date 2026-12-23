# The routers' dust collector on north floor 4: a two-stage cyclone on casters as the Laguna P|Flux 1 is (1.07 x 0.64 x 1.73 m, js/workshopnorth.js
# NORTH_ROWS): drum, cone, cyclone, blower and motor on the left, the pleated filter with its pan on the right. No maker's badge; smaller shapes est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
a, f, z = -.27, .315, .03
# --- the stand: a folded frame on four casters, two posts at the back that carry the cyclone and the filter
for x in (-.46, .46):
    for q in (-.245, .245): caster(x, q, .04, q > 0, 0, .11)
box(-.525, .525, .105, .135, -.29, -.24, 'dark', .004); box(-.525, .525, .105, .135, .24, .29, 'dark', .004)
for x in (-.50, 0, .50): box(x-.025, x+.025, .105, .135, -.27, .27, 'dark', .004)
for x in (-.50, .02): box(x-.020, x+.020, .13, 1.34, -.285, -.245, 'dark', .004)
box(-.52, .04, 1.30, 1.34, -.285, -.245, 'dark', .004); box(-.52, .04, .72, .76, -.285, -.245, 'dark', .004)
# --- drum with its lid, clamps, grips and the window that shows how full it is
with part('body'):
    box(-.50, 0, .134, .150, -.23, .27, 'dark', .003); lathe([(.195, .149), (.205, .16), (.205, .30), (.210, .305), (.210, .315), (.205, .32), (.205, .55), (.212, .555), (.212, .575)], a, z, 'anthracite', 0, 36, False)
    cyl((a, .574, z), (a, .600, z), .216, 'black', seg=36, bev=.005, fine=False); box(a-.028, a+.028, .22, .50, z+.196, z+.210, 'smoked', .004, fine=False)
    for s in (-1, 1): handle(a+s*.105, .44, z+.176, .10, 'x', .05, .008, 'black'); box(a+s*.150-.012, a+s*.150+.012, .53, .61, z+.150, z+.172, 'steel', .003, fine=False)
# --- the cone, the cyclone, the ring it hangs in
cyl((a, .595, z), (a, .66, z), .075, 'steel', seg=24, fine=False); cyl((a, .655, z), (a, 1.03, z), .078, 'offWhite', .190, 36, fine=False); cyl((a, 1.025, z), (a, 1.045, z), .200, 'dark', seg=36, bev=.003, fine=False)
cyl((a, 1.04, z), (a, 1.32, z), .188, 'offWhite', seg=36, fine=False); cyl((a, 1.315, z), (a, 1.335, z), .200, 'dark', seg=36, bev=.003, fine=False); screws([(a+q, 1.18) for q in (-.02, .02)], z+.187)
for y in (.74, 1.32): box(a-.10, a+.10, y-.020, y+.0, -.262, z-.10, 'dark', .003)
box(a-.045, a+.045, .70, .76, -.262, z-.075, 'dark', .003)
# --- blower and motor on top; the elbow over to the filter
cyl((a, 1.33, z), (a, 1.47, z), .175, 'dark', seg=36, bev=.010, fine=False); cyl((a, 1.468, z), (a, 1.70, z), .098, 'black', seg=28, bev=.010, fine=False); [cyl((a, 1.50+k*.025, z), (a, 1.508+k*.025, z), .104, 'black', seg=28, fine=False) for k in range(6)]; cyl((a, 1.695, z), (a, 1.73, z), .080, 'dark', seg=28, bev=.008, fine=False)
box(a+.08, a+.15, 1.55, 1.64, z-.04, z+.04, 'black', .006); tube([(a+.10, 1.40, z), (a+.30, 1.40, z), (f-.12, 1.41, z), (f-.02, 1.40, z), (f, 1.32, z), (f, 1.22, z)], .064, 'duct', 20, .03, 0, False); cyl((a+.165, 1.40, z), (a+.195, 1.40, z), .074, 'dark', seg=24, fine=False)
# --- the filter: a pleated cartridge between two rings, its cleaning crank, the pan under it
cyl((f, 1.20, z), (f, 1.24, z), .205, 'dark', seg=36, bev=.006, fine=False)
bm_n = 44
for k in range(bm_n):
    with at(f, 0, z, ry=360*k/bm_n): box(.150, .192, .60, 1.205, -.0055, .0055, 'powder', 0, fine=False)
cyl((f, .59, z), (f, 1.21, z), .165, 'powder', seg=30, fine=False); cyl((f, .565, z), (f, .605, z), .205, 'dark', seg=36, bev=.006, fine=False); cyl((f, 1.235, z+.12), (f, 1.275, z+.12), .008, 'steel', fine=False); cyl((f-.04, 1.275, z+.12), (f+.04, 1.275, z+.12), .009, 'black', fine=False)
with part('bag'): lathe([(.180, .135), (.196, .15), (.199, .40), (.202, .57)], f, z, 'smoked', 0, 32, False); cyl((f, .545, z), (f, .568, z), .206, 'steel', seg=36, fine=False)
box(f-.17, f+.17, .130, .142, z-.17, z+.17, 'dark', .003)
box(-.0, .04, 1.20, 1.23, -.262, z-.0, 'dark', .003); box(.02, f-.17, 1.205, 1.235, z-.03, z+.03, 'dark', .003)
# --- the inlet, on the cyclone's side at the back: an elbow up to the duct (its end: ROUTER_DUCT_IN in js/routerhose.js)
tube([(a-.09, 1.20, z-.02), (a-.09, 1.20, -.18), (a-.09, 1.235, -.232), (a-.09, 1.32, -.235), (a-.09, 1.50, -.235)], .070, 'duct', 20, .03, 0, False); cyl((a-.09, 1.44, -.235), (a-.09, 1.50, -.235), .076, 'dark', seg=24, fine=False)
# --- the switch box on the post, the lead down to the floor
box(-.04, .08, .92, 1.10, -.255, -.215, 'black', .006); button(-.005, 1.05, -.215, 'lampGreen', .012); button(.045, 1.05, -.215, 'red', .012); label('volt', .02, .97, -.2143, .06, .06); box(-.02, .06, 1.10, 1.115, -.262, -.22, 'black', .002)
tube([(.05, .925, -.235), (.055, .60, -.30), (.055, .14, -.302), (.080, .020, -.30), (.22, .012, -.29)], .007, 'cable', 8, .04, 0, True)
label('plate', a+.0, 1.40, z+.1765, .10, .06); save('dust')
