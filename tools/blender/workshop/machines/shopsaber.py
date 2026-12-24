# ShopSabre IS 510: an industrial router welded of heavy steel tube, an HSD spindle that changes its tools itself (10 places), a vacuum table in four
# zones (dealers' listings in search results). Over all 3.2 x 2.2 x 1.8 m in the game; every smaller shape and the colours est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from routerlib import *
s = Router('shopsaber'); X0, X1, Z0, Z1 = s.X0, s.X1, s.Z0, s.Z1; bt = s.by-.030; za, zb = Z0+.055, Z1-.055; W = 'navy'
# --- the welded base: big tubes, weld seams at the corners, thick feet
for z, o in ((za, -1), (zb, 1)):
    box(X0, X1, s.ry-.232, s.ry-.032, z-.050, z+.050, W, .012, 2, False); s.rail(z, s.ry-.032, .10, o, 'castIron'); box(X0+.10, X1-.10, .14, .26, z-.050, z+.050, W, .012, 2, False)
    for i in range(4):
        x = X0+.10+(X1-X0-.20)*i/3; box(x-.060, x+.060, .06, s.ry-.230, z-.050, z+.050, W, .012, 2, False); box(x-.09, x+.09, .035, .062, z-.075, z+.075, 'dark', .004); s.stand_foot(x, z, .05)
        for y in (.262, s.ry-.234): tube([(x-.062, y, z+o*.0505), (x+.062, y, z+o*.0505)], .005, 'castIron', 6, .02, 0, True)
    for x, q in ((X0, -1), (X1, 1)): box(*sorted((x-q*.004, x+q*.006)), s.ry-.226, s.ry-.038, z-.044, z+.044, 'dark', .003, fine=False)
for i in range(6): x = X0+.12+(X1-X0-.24)*i/5; box(x-.040, x+.040, bt-.100, bt, za+.048, zb-.048, W, .006, 1, False)
for x in (X0+.10, X1-.10): box(x-.050, x+.050, .14, .24, za+.048, zb-.048, W, .010, 2, False)
s.bed(True); s.rack(10, 'dark')
# --- the four zones: a pipe and a ball valve each under the near side, the main down to the pump on the floor
m = zb-.17; xs = [X0+.55+(X1-X0-1.1)*i/3 for i in range(4)]; tube([(xs[0]-.05, .56, m), (xs[-1]+.05, .56, m)], .038, 'plasticGrey', 16, .08, 0, False)
for x in xs: cyl((x, .55, m), (x, bt+.002, m), .026, 'plasticGrey', seg=14, fine=False); cyl((x, .655, m), (x, .705, m), .036, 'brass', seg=16, fine=False); cyl((x, .68, m+.03), (x, .68, m+.055), .008, 'steel'); box(x-.010, x+.070, .674, .686, m+.052, m+.060, 'red', .003, fine=False)
px, pz = xs[1]+.22, 0; box(px-.36, px+.34, .10, .135, pz-.22, pz+.22, 'dark', .006); [box(px+a-.03, px+a+.03, 0, .102, pz+c-.03, pz+c+.03, 'rubber', .004) for a in (-.30, .28) for c in (-.17, .17)]
cyl((px-.32, .335, pz), (px+.02, .335, pz), .15, 'grey', seg=30, bev=.01); [cyl((px-.30+k*.035, .335, pz), (px-.288+k*.035, .335, pz), .158, 'grey', seg=30, fine=False) for k in range(8)]; box(px-.28, px-.02, .13, .20, pz-.10, pz+.10, 'grey', .006)
cyl((px+.018, .335, pz), (px+.13, .335, pz), .19, 'castIron', seg=32, bev=.012); cyl((px+.12, .335, pz), (px+.30, .335, pz), .085, 'dark', seg=22, bev=.006); box(px+.03, px+.12, .13, .22, pz-.10, pz+.10, 'castIron', .006)
tube([(px+.075, .515, pz), (px+.075, .60, pz+.04), (px+.075, .60, m-.20), (px+.075, .565, m-.02)], .038, 'plasticGrey', 16, .05, 0, False)
# --- the control cabinet on the far end, the cable chain behind
a, b, c0, c1 = X0+.18, X0+.62, za+.06, zb-.30; c1 = c0+.62; box(a, b, .27, .74, c0, c1, 'lightGrey', .008, 2); box(a+.012, b-.012, .285, .725, c1-.002, c1+.010, 'lightGrey', .005, 2); [hinge(a+.008, y, c1+.008, .06) for y in (.36, .65)]
box(b-.06, b-.03, .47, .55, c1+.008, c1+.022, 'black', .004); label('volt', a+.20, .62, c1+.0108, .09, .09); label('plate', b-.10, .64, c1+.0108, .13, .07); louvre((a+b)/2, .36, c1+.010, .26, .08, 4); [box(a-.0+.03, b-.03, .262, .275, *z, 'dark', .002) for z in ((c0+.03, c0+.07), (c1-.07, c1-.03))]; box(a-.02, b+.02, .235, .264, za+.04, c1+.01, W, .004)
for k in range(5): tube([(a+.08+k*.06, .735, c0+.06), (a+.08+k*.05, .80, c0-.0), (a+.10+k*.03, s.ry-.10, Z0+.0+.002)], .009, 'cable', 8, .05, 0, True)
s.chain_x(-s.D/2+.045, s.ry-.10, X0+.02, X0+(X1-X0)*.56); [box(x-.012, x+.012, s.ry-.125, s.ry-.105, -s.D/2+.01, za-.045, 'steel', .002, fine=False) for x in (X0+.10, X0+.9, X0+(X1-X0)*.53)]
# --- the gantry: welded uprights as deep as a door, a square steel beam, white covers over the drives
g = s.gx; h = .23; by = s.cy-.10
with part('gantry'):
    for z, o in ((za, -1), (zb, 1)):
        for q in (-.15, .15): box(g+q-.045, g+q+.045, s.ry-.012, s.ry+.024, z-.032, z+.032, 'dark', .004)
        prism([(g-.205, s.ry+.022), (g+.205, s.ry+.022), (g+.205, s.ry+.13), (g+.085, by-.08), (g+.085, by+h), (g-.105, by+h), (g-.105, by-.08), (g-.205, s.ry+.13)], z-.035, z+.035, W, 'z', .008, 2, False)
        box(g-.195, g+.195, s.ry+.045, s.ry+.115, *sorted((z+o*.034, z+o*.050)), 'white', .006, 2, False); label('hand', g+.10, s.ry+.08, z+.0505 if o > 0 else z-.0505, .05, .05, 'z' if o > 0 else '-z'); cyl((g, s.ry-.054, z+o*.050), (g, s.ry+.060, z+o*.050), .014, 'steel', seg=14)
        s.motor(g-.08, by+h-.004, z-o*.0, .040, .10, 'y', 'black')
    box(g-.105, g+.085, by, by+h, za+.033, zb-.033, W, .010, 2, False); s.beam_rails(by, h, g+.085, za+.045, zb-.045); s.chain_z(g-.030, by+h+.004, za+.06, zb-.06); s.gantry_dress(by, h, g-.105, g+.085, za, zb, .035, 'white'); quad(g-.1062, by+h/2, s.z0+.40, .60, .15, 'label:name-is510', '-x')
    box(g-.150, g-.104, by+.02, by+h-.02, s.z0-.75, s.z0-.35, 'white', .008, 2)
s.carriage(by, h, g+.090, W, 'white'); s.spindle(); s.bit(); s.shoe(.10); s.pendant(mat='navy'); save('shopsaber')
