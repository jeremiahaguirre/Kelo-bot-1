# EOS Formiga P 110 (laser sintering in nylon powder): 1.32 x 1.067 x 2.204 m (EOS datasheet, as in js/workshopnorth.js), build 200 x 250 x 330 mm.
# A tall slim one-piece cabinet with rounded corners after the maker's pictures; cuts, stripe and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['sls']; F = M['doorHinge']['at'][2]; DX0, DX1, DY0, DY1 = -.515, .195, .222, 1.35; X0, X1, B = -.655, .655, -.525
def outline(o, c=.07): return [(X0+o, B+c), (X0+o+c*.3, B+c*.3+o), (X0+c, B+o), (X1-c, B+o), (X1-o-c*.3, B+c*.3+o), (X1-o, B+c), (X1-o, F-c), (X1-o-c*.3, F-c*.3-o), (X1-c, F-o), (X0+c, F-o), (X0+o+c*.3, F-c*.3-o), (X0+o, F-c)]
prism(outline(.03), 0, .09, 'black', 'y', .006); [foot(x, z, .03, .035) for x in (X0+.1, X1-.1) for z in (B+.1, F-.1)]
# the carcass round the door's opening, then the rounded shell in rings: a dark gap between each
def ring(y0, y1, mat, o=0.):
    P = outline(o); prism([p for p in P if p[0] < X0+.08], y0, y1, mat, 'y', .004); prism([p for p in P if p[0] > X1-.08], y0, y1, mat, 'y', .004)
    box(X0+.069, X1-.069, y0, y1, B+o, B+o+.02, mat, .004)
box(X0+.02, DX0, .08, 1.815, B+.02, F-.02, 'dark', 0); box(DX1, X1-.02, .08, 1.815, B+.02, F-.02, 'dark', 0); box(DX0, DX1, .08, DY0, B+.02, F-.02, 'dark', 0); box(DX0, DX1, DY1, 1.815, B+.02, F-.02, 'dark', 0); box(DX0, DX1, DY0, DY1, B+.02, -.06, 'dark', 0)
for a, b in ((.095, .70), (.706, 1.38), (1.386, 1.80)): ring(a, b, 'white')
prism([(F-.002, 1.806), (F-.06, 1.862), (F-.16, 1.868), (B+.08, 1.868), (B+.002, 1.83), (B+.002, 1.806)], X0+.004, X1-.004, 'white', 'x', .014, 2)
# the front beside and over the door: white, the operator's column grey, an orange line between
box(X0+.069, DX0-.004, .095, 1.38, F-.03, F-.001, 'white', 0); box(DX0-.004, DX1+.004, .095, DY0-.005, F-.03, F, 'white', .004); box(DX0-.004, DX1+.004, DY1+.005, 1.38, F-.03, F, 'white', .004)
box(X0+.069, X1-.069, 1.386, 1.80, F-.03, F, 'white', .004); label('name-p110', -.27, 1.70, F+.002, .52, .13)
box(DX1+.008, X1-.069, .095, 1.38, F-.03, F, 'grey', .004); box(DX1+.010, DX1+.022, .10, 1.79, F-.004, F+.004, 'orange', .002, fine=False); box(X0+.069, DX1+.022, 1.60, 1.612, F-.004, F+.004, 'orange', .002, fine=False)
# the exchange window of the laser's head: smoked glass over the door, lit scanner behind
box(-.42, .10, 1.44, 1.56, F-.002, F+.006, 'black', .012, 2); quad(-.16, 1.50, F+.0068, .49, .09, 'black')
# the chamber: steel, its floor, the removal frame under it
box(DX0, DX1, .80, .8646, -.06, F-.07, 'steel', 0); box(DX0, DX1, DY0, .81, F-.10, F-.075, 'grey', 0)
for x in (DX0, DX1-.012): box(x, x+.012, .86, DY1, -.06, F-.06, 'steel', 0)
box(DX0, DX1, .86, DY1, -.06, -.045, 'steel', 0); box(DX0, DX1, DY1-.012, DY1, -.06, F-.06, 'steel', 0)
for z in (-.035, .315): box(-.36, .075, .8646, .885, z-.006, z+.006, 'dark', .002)
for x in (-.30, .02): cyl((x, DY1-.05, -.02), (x, DY1-.05, .30), .012, 'copper', fine=False); cbox(x, DY1-.022, .14, .06, .03, .34, 'alu', .004)
with part('bed'): box(-.36, .075, .860, .8791, -.0314, .3109, 'powder', .001)
with part('recoater'): box(-.3333, -.3132, .881, .915, -.0314, .3109, 'steel', .003); cyl((-.3232, .905, -.03), (-.3232, .905, .31), .022, 'alu', seg=14)
with part('doorLeaf'):
    wx0, wx1, wy0, wy1 = -.3684, .0831, .8405, 1.3075; a, b, c, d = DX0+.005, DX1-.005, DY0+.005, DY1-.005
    box(a, wx0-.02, c, d, F-.05, F+.006, 'white', .012, 2); box(wx1+.02, b, c, d, F-.05, F+.006, 'white', .012, 2); box(wx0-.034, wx1+.034, c, wy0-.02, F-.05, F+.005, 'white', 0); box(wx0-.034, wx1+.034, wy1+.012, d, F-.05, F+.005, 'white', 0)
    P = lambda o, k: [(wx0-o, wy0-o+k), (wx0-o+k*.3, wy0-o+k*.3), (wx0-o+k, wy0-o), (wx1+o-k, wy0-o), (wx1+o-k*.3, wy0-o+k*.3), (wx1+o, wy0-o+k), (wx1+o, wy1+o-k), (wx1+o-k*.3, wy1+o-k*.3), (wx1+o-k, wy1+o), (wx0-o+k, wy1+o), (wx0-o+k*.3, wy1+o-k*.3), (wx0-o, wy1+o-k)]
    O, I = P(.034, .07), P(0, .05)
    for i in range(12): j = (i+1) % 12; prism([O[i], O[j], I[j], I[i]], F-.03, F+.016, 'dark', 'z', 0, fine=False)
    # the lower door panel: the frame with the powder's bin behind it, a bow handle at the side, labels
    box(-.43, .09, .30, .74, F+.002, F+.012, 'grey', .006); box(-.36, .02, .34, .46, F+.008, F+.018, 'black', .006); box(-.33, -.01, .45, .47, F+.012, F+.03, 'steel', .004)
    label('mask', -.38, .67, F+.0135, .07, .07); label('hot', -.29, .67, F+.0135, .07, .07); label('laser', -.20, .67, F+.0135, .07, .07); label('plate', .02, .67, F+.0135, .10, .065)
    gx, gy, gz = M['grip']['at']; handle(gx, gy, F+.005, .50, out=gz-F-.005, r=.010); frame(a+.004, b-.004, c+.004, d-.004, F-.058, F-.045, .018, 'rubber', 0)
    for y in (.38, 1.18): cbox(DX0+.02, y, F+.008, .04, .09, .012, 'steel', .003)
for y in (.38, 1.18): cyl((DX0-.006, y-.045, F+.008), (DX0-.006, y+.045, F+.008), .012, 'steel', seg=12, fine=False)
# the operator's column: screen on a short arm, switches, the powder drawer with its sight glass
cbox(.41, 1.22, F+.012, .09, .09, .03, 'dark', .006)
with at(.41, 1.22, F+.055, rx=-8): screen(.26, .20, .016, .034)
estop(.32, 1.02, F, .018); keyswitch(.41, 1.02, F); button(.49, 1.02, F, 'lampGreen')
box(.245, .565, .52, .92, F-.004, F+.012, 'white', .008, 2); box(.30, .33, .58, .84, F+.010, F+.016, 'black', .004); box(.306, .324, .585, .76, F+.0155, F+.0175, 'powder', 0, fine=True); handle(.45, .87, F+.012, .13, 'x', .03, .007, 'dark')
box(.245, .565, .12, .50, F-.004, F+.012, 'white', .008, 2); louvre(.405, .30, F+.012, .24, .22, 8)
for x, f in ((X0-.004, '-x'), (X1+.004, 'x')): louvre(x, .40, -.05, .50, .26, 8, f); louvre(x, 1.60, -.05, .34, .16, 5, f)
# on top: the exhaust pipe with its band, the lifting eyes
cyl((.25, 1.85, -.25), (.25, 2.05, -.25), .075, 'alu', seg=24); cyl((.25, 1.95, -.25), (.25, 1.975, -.25), .080, 'steel', seg=24); cyl((.25, 2.045, -.25), (.25, 2.06, -.25), .081, 'steel', seg=24); lathe([(.12, 0), (.10, .012), (.078, .03)], .25, -.25, 'steel', 1.862)
for x in (-.45, .50): cyl((x, 1.86, .15), (x, 1.88, .15), .02, 'steel', seg=12); tube([(x-.018, 1.878, .15), (x-.016, 1.91, .15), (x+.016, 1.91, .15), (x+.018, 1.878, .15)], .006, 'steel', 6)
t = M['tower']['at']; tower(t[0], t[1], t[2], 2.204)
with part('window'): box(-.3684, .0831, .8405, 1.3075, F-.02, F-.010, 'glow', 0)
with part('dot'): ball(-.1426, .8839, .1398, .008, 'glow', 1, 8, False)
save('sls')
