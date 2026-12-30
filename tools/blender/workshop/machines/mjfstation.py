# HP Jet Fusion 5200 processing station: 2.99 x 0.934 x 2.40 m (as in js/workshopnorth.js). The powder's mixing tower at the left, the hooded unpacking
# bench in the middle (the hood's front glass with two glove ports is the game's), the loading column with the screen at the right; after the maker's pictures, sizes in it est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
F, B, X0, X1 = .430, -.455, -1.495, 1.495; A, D = -1.02, .42     # (the bench stands from A to D)
box(X0+.02, X1-.02, 0, .08, B+.02, F-.04, 'black', .008); [foot(x, z, .03, .035) for x in (X0+.1, A, D, X1-.1) for z in (B+.08, F-.09)]
# the powder tower: two tanks standing on their cones behind a rounded frame, the mixer over them, pipes between
box(X0, A-.004, .08, .62, B, F, 'white', .018, 3); louvre((X0+A)/2, .32, F, .30, .26, 8); box(X0+.01, A-.01, .62, .645, B+.01, F-.01, 'dark', .004)
box(X0+.01, A-.01, .64, 2.10, B, B+.06, 'white', .008); [box(x-.02, x+.02, .64, 2.10, F-.06, F-.02, 'dark', .006) for x in (X0+.03, A-.03)]
for x in (-1.375, -1.14):
    lathe([(.03, 0), (.03, .07), (.105, .28), (.105, 1.10), (.09, 1.14), (.05, 1.16), (.05, 1.30)], x, .10, 'alu', .64, 24); [cyl((x, y, .10), (x, y+.016, .10), .110, 'steel', seg=24) for y in (.95, 1.45, 1.70)]
    box(x-.012, x+.012, 1.0, 1.42, .195, .211, 'black', .003); box(x-.007, x+.007, 1.02, 1.28 if x < -1.2 else 1.16, .210, .213, 'powder', 0, fine=True); box(x-.11, x+.11, 1.445, 1.47, B+.05, .10, 'dark', .003)
box(X0, A-.004, 1.93, 2.20, B, F, 'dark', .018, 3); label('name-station', (X0+A)/2, 2.06, F+.002, .42, .105); box(X0+.05, A-.05, 2.20, 2.235, B+.05, F-.15, 'black', .008)
cyl((-1.26, 2.22, -.12), (-1.26, 2.32, -.12), .09, 'steel', seg=24); lathe([(.11, 0), (.12, .02), (.12, .05), (.06, .08), (0, .08)], -1.26, -.12, 'dark', 2.32, 20)
# the bench: a cabinet, the perforated sieve table with its rim, the hood's posts, roof with the lamp and suction slot, glass round it
box(A, D, .08, .94, B, F-.012, 'dark', 0); w = (D-A)/3
for i in range(3): box(A+i*w+.003, A+(i+1)*w-.003, .085, .80, F-.03, F, 'white', .012, 2); handle(A+(i+.5)*w, .73, F, .20, 'x', .03, .008, 'dark')
box(A, D, .806, .935, F-.03, F, 'grey', .010, 2); label('mask', A+.08, .87, F+.002, .075, .075); label('glove', A+.17, .87, F+.002, .075, .075); label('plate', D-.12, .87, F+.002, .13, .08)
box(A, D, .935, .97, B, F, 'steel', .006); box(A+.06, D-.06, .968, .976, B+.10, F-.05, 'dark', 0)
for k in range(17): box(A+.07, D-.07, .974, .981, B+.12+k*.043, B+.135+k*.043, 'steel', 0, fine=False)
for x in (A+.02, D-.02):
    for z in (B+.03, F-.022): box(x-.02, x+.02, .96, 2.06, z-.02, z+.02, 'dark', .005)
box(A, D, .96, 2.06, B, B+.02, 'white', .004)
box(A-.004, D+.004, 2.05, 2.20, B, F, 'dark', .020, 3); box(A+.15, D-.15, 2.035, 2.052, .02, .10, 'white', .004); [box(A+.12, D-.12, y, y+.03, B+.018, B+.026, 'black', 0) for y in (1.62, 1.69, 1.76)]
box(A+.04, D-.04, 1.32, 2.05, F-.026, F-.020, 'glass', 0); [box(x-.003, x+.003, .97, 2.05, B+.05, F-.04, 'glass', 0) for x in (A+.02, D-.02)]
frame(A+.035, D-.035, .97, 1.33, F-.04, F-.008, .03, 'dark', .004); box(A+.06, D-.06, .99, 1.31, F-.026, F-.018, 'smoked', 0)
for x in (-.7297, -.0233):
    cyl((x, 1.115, F-.035), (x, 1.115, F+.014), .115, 'black', seg=32, bev=.006); cyl((x, 1.115, F+.008), (x, 1.115, F+.022), .092, 'rubber', seg=28, bev=.006)
    with part('gloves'): tube([(x, 1.115, F-.02), (x, 1.09, F-.12), (x+.02, 1.03, F-.26), (x+.03, 1.0, F-.34)], .06, 'rubber', 12, .04, .03, False); cbox(x+.03, .995, F-.38, .09, .035, .10, 'rubber', .012, 2)   # (off when his arms are in them, js/additive.js amPortArms)
with part('brush'): cyl((-.3765, 1.39, .3438), (-.3765, 1.60, .3438), .016, 'black', seg=12, fine=False); cyl((-.3765, 1.36, .3438), (-.3765, 1.40, .3438), .022, 'alu', .018, 14, fine=False); cyl((-.3765, 1.316, .3438), (-.3765, 1.365, .3438), .036, 'wax', .022, 14, fine=False); tube([(-.3765, 1.595, .3438), (-.3765, 1.72, .33), (-.36, 1.90, .28), (-.34, 2.06, .24)], .012, 'rubber', 8, fine=False)
# the loading column: the vacuum hose on its hook, the screen, the drawer for fresh powder, a cartridge port
box(D+.004, X1-.008, .08, 2.20, B+.008, F-.012, 'dark', 0); box(D+.004, X1, .085, .72, F-.03, F, 'white', .014, 3); box(D+.004, X1, .726, 1.56, F-.03, F, 'white', .014, 3); box(D+.004, X1, 1.566, 2.20, F-.03, F, 'dark', .014, 3); box(X1-.02, X1, .085, 1.56, B, F-.034, 'white', .008, 2); box(X1-.02, X1, 1.566, 2.20, B, F-.034, 'dark', .008, 2); box(D, X1, 2.20, 2.22, B, F-.01, 'black', .006)
with at(.977, 1.31, F+.034, rx=-12): screen(.34, .21, .018, .03)
cbox(.977, 1.29, F+.008, .10, .10, .03, 'dark', .006); estop(.62, 1.36, F); button(.62, 1.24, F, 'lampGreen'); button(.70, 1.24, F, 'blue')
box(.60, 1.36, .80, 1.10, F-.004, F+.008, 'grey', .010, 2); handle(.98, 1.04, F+.008, .24, 'x', .03, .008, 'dark'); box(.66, .72, .84, 1.0, F+.006, F+.012, 'black', .003); label('text', 1.22, .93, F+.0095, .16, .10)
box(.52, 1.42, .16, .62, F-.004, F+.006, 'grey', .008); louvre(.97, .39, F+.006, .70, .30, 9); louvre(X1, .50, -.02, .50, .50, 11, 'x')
# (the hose: out of the column's dark head, over its hook, its nozzle in the holder)
cbox(1.20, 1.93, F+.004, .13, .13, .012, 'steel', .003); screws([(1.20+a, 1.93+b) for a in (-.05, .05) for b in (-.05, .05)], F+.010, .006)
cbox(1.20, 1.93, F+.026, .062, .066, .044, 'grey', .010, 2); cyl((1.20, 1.90, F+.028), (1.20, 1.835, F+.028), .027, 'black', seg=16, bev=.003); cyl((1.20, 1.868, F+.028), (1.20, 1.858, F+.028), .030, 'steel', seg=16)
tube([(1.20, 1.845, F+.028), (1.195, 1.78, F+.028), (1.10, 1.68, F+.028), (.93, 1.64, F+.028), (.77, 1.68, F+.028), (.665, 1.78, F+.028), (.66, 1.845, F+.028)], .020, 'grey', 10, .04, .022, False)
cyl((.66, 1.835, F+.028), (.66, 1.90, F+.028), .027, 'black', seg=16, bev=.003); cyl((.66, 1.858, F+.028), (.66, 1.868, F+.028), .030, 'steel', seg=16); cyl((.66, 1.895, F+.028), (.66, 2.02, F+.028), .017, 'black', seg=14, fine=False); prism([(.640, 2.015), (.680, 2.015), (.700, 2.10), (.620, 2.10)], F+.018, F+.038, 'black', 'z', .003)
cbox(.66, 1.95, F+.003, .09, .07, .012, 'steel', .003); [cbox(.66+q*.024, 1.95, F+.022, .008, .04, .044, 'steel', .002) for q in (-1, 1)]
cyl((.97, 2.215, -.05), (.97, 2.40, -.05), .11, 'alu', seg=28); cyl((.97, 2.36, -.05), (.97, 2.392, -.05), .116, 'steel', seg=28); lathe([(.16, 0), (.14, .012), (.112, .03)], .97, -.05, 'steel', 2.215)
save('mjfstation')
