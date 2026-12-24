# HP Jet Fusion 5200 (nylon powder, fusing lamps): 2.21 x 1.268 x 1.804 m (as in js/workshopnorth.js). A long low printer, light panels under a dark
# hood, the build unit on its casters in the middle; after the maker's pictures, cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['mjf']; F = .545; X0, X1, B = -1.105, 1.105, -.634; bay, by = .375, .705
# two wings and a bridge round the bay, on a dark base with levelling feet
for s in (-1, 1):
    a, b = sorted((s*bay, s*(X1-.012))); box(a, b, .05, 1.19, B+.02, F-.014, 'dark', 0); box(a+.02, b-.02, .015, .06, B+.05, F-.04, 'black', .004); [foot(x, z, .03, .035) for x in (a+.08, b-.08) for z in (B+.1, F-.12)]
box(-bay-.01, bay+.01, by, 1.19, B+.02, F-.014, 'dark', 0); box(-bay-.01, bay+.01, .05, by, B+.02, -.16, 'dark', 0)
for s in (-1, 1): box(s*bay-.006, s*bay+.006, .03, by, -.16, F-.02, 'steel', 0); box(s*(bay-.0)-.008-(s*.004), s*bay+.004, .05, .075, -.15, F-.03, 'steel', .002)
box(-.10, .10, .45, .60, -.165, -.13, 'steel', .006)
# the light panels: left wing one tall door, right wing the agents' drawer under the screen, the bridge over the bay
box(X0, -bay-.004, .055, 1.185, F-.03, F, 'white', .014, 3); handle(-bay-.06, .72, F, .22, out=.03, r=.008, mat='dark'); label('plate', -.98, .14, F+.002, .12, .075); label('hot', -.50, .98, F+.002, .075, .075); label('hand', -.60, .98, F+.002, .075, .075)
box(bay+.004, X1, .055, .36, F-.03, F, 'white', .012, 2); box(bay+.004, X1, .366, .80, F-.03, F, 'dark', .012, 2); box(bay+.004, X1, .806, 1.185, F-.03, F, 'white', .012, 2)
box(-bay, bay, by+.006, 1.185, F-.03, F, 'white', .010, 2)
box(-bay+.02, bay-.02, by+.03, by+.045, F-.004, F+.003, 'lampGreen', .001, fine=False)
# the agents: four bottles side by side behind a smoked window, their necks and drip tray
box(.44, 1.04, .42, .745, F-.004, F+.004, 'black', .006)
for i, m in enumerate(('black', 'teal', 'teal', 'black')): x = .53+i*.14; box(x-.055, x+.055, .47, .66, F-.002, F+.016, m, .012, 2); cyl((x, .655, F+.006), (x, .69, F+.006), .02, 'white', seg=12, fine=False); quad(x, .56, F+.0172, .07, .07, 'label:text')
box(.44, 1.04, .435, .455, F, F+.022, 'grey', .004); frame(.425, 1.055, .405, .76, F, F+.026, .018, 'grey', .004)
louvre(.74, .205, F, .52, .16, 6)
with at(.72, 1.02, F+.045, rx=-14): screen(.30, .19, .018, .03)
cbox(.72, 1.0, F+.012, .08, .10, .04, 'dark', .006); estop(.98, 1.00, F); button(.98, .90, F, 'lampGreen'); keyswitch(.92, .90, F)
for s, f in ((X0, '-x'), (X1, 'x')):
    q = 1 if s > 0 else -1
    box(*sorted((s, s-q*.03)), .055, 1.185, B, -.10, 'white', .010, 2); box(*sorted((s, s-q*.03)), .055, 1.185, -.094, F-.034, 'white', .010, 2); louvre(s, .52, .20, .42, .36, 8, f); louvre(s, .52, -.37, .36, .36, 8, f)
# the hood: a long dark lid with a sloped front round the lamps' window, its seam, grips and two exhaust grilles on top
wx0, wx1, wy0, wy1 = -.8077, .0865, 1.2169, 1.44
def hood(x0, x1): prism([(F+.012, 1.20), (F+.012, 1.42), (F-.10, 1.52), (B, 1.52), (B, 1.20)], x0, x1, 'black', 'x', .014, 2)
hood(X0, wx0-.02); hood(wx1+.02, X1); prism([(.34, 1.20), (.34, 1.46), (F-.03, 1.455), (F-.10, 1.518), (B, 1.518), (B, 1.20)], wx0-.03, wx1+.03, 'black', 'x', 0)
box(X0+.01, X1-.01, 1.184, 1.204, B+.01, F-.004, 'grey', .003)
with part('bed'): box(wx0+.09, wx1-.09, 1.19, 1.1986, .361, .5073, 'powder', 0)
box(wx0, wx1, 1.186, 1.192, .335, F, 'steel', 0)
with part('recoater'): box(-.75, -.6923, 1.2017, 1.2524, .3537, .5146, 'dark', .006); box(-.742, -.70, 1.2, 1.206, .36, .505, 'copper', 0); tube([(-.72, 1.25, .37), (-.74, 1.30, .36), (-.70, 1.33, .35), (-.62, 1.33, .345)], .010, 'rubber', 6, fine=False)
frame(wx0-.022, wx1+.022, wy0-.026, wy1+.02, F-.02, F+.016, .024, 'grey', .005)
for x in (-.88, .30): box(x-.05, x+.05, 1.225, 1.245, F+.008, F+.026, 'grey', .005)
label('name-mjf5200', .66, 1.32, F+.0145, .60, .15)
for x in (-.55, .45): box(x-.30, x+.30, 1.515, 1.528, -.50, -.12, 'dark', .004); [box(x-.27, x+.27, 1.526, 1.533, -.475+k*.042, -.455+k*.042, 'black', 0, fine=True) for k in range(9)]
cyl((.95, 1.51, -.42), (.95, 1.66, -.42), .10, 'alu', seg=28); cyl((.95, 1.62, -.42), (.95, 1.665, -.42), .106, 'steel', seg=28)
t = M['tower']['at']; tower(t[0], t[1], t[2], 1.804)
# the build unit: a steel trolley with rounded grey sides, its lid with the powder port, bow handle, latch, casters
with part('unit'):
    x, z0, z1 = .3606, -.1146, .565; Y = .6693
    box(-x+.004, x-.004, .115, .60, z0+.004, z1-.022, 'dark', 0); box(-x, x, .115, .585, z1-.03, z1, 'grey', .016, 3); [box(*sorted((s*x, s*(x-.02))), .115, .585, z0, z1-.034, 'grey', .010, 2) for s in (-1, 1)]; box(-x+.024, x-.024, .115, .585, z0, z0+.02, 'grey', .006)
    box(-x, x, .59, .645, z0, z1, 'dark', .014, 2); box(-.25, .25, .64, .658, z0+.10, z1-.12, 'steel', .005); cyl((.27, .64, .02), (.27, Y, .02), .045, 'black', seg=20, bev=.004); [cyl((s*.30, .64, q), (s*.30, .652, q), .012, 'steel', seg=8) for s in (-1, 1) for q in (z0+.05, z1-.05)]
    tube([(-.22, .52, z1-.006), (-.22, .55, z1+.03), (-.19, .558, .5995), (.19, .558, .5995), (.22, .55, z1+.03), (.22, .52, z1-.006)], .0115, 'steel', 10, .05, fine=False); [cbox(s*.22, .515, z1+.003, .05, .05, .012, 'dark', .003) for s in (-1, 1)]
    box(-.20, .20, .19, .43, z1-.004, z1+.006, 'dark', .008); label('text', .0, .31, z1+.0075, .20, .12); label('hot', -.29, .25, z1+.002, .07, .07); label('mask', -.29, .35, z1+.002, .07, .07); cbox(.29, .38, z1+.008, .05, .10, .02, 'black', .005)
    box(-x+.02, x-.02, .10, .12, z0+.02, z1-.02, 'steel', .003)
    for sx in (-1, 1):
        for q in (z0+.075, z1-.085): caster(sx*(x-.07), q, .042, q > .2, 0, .106)
with part('window'): box(wx0, wx1, wy0, wy1, F-.012, F-.002, 'glow', 0)
with part('dot'): box(-.0216, .0216, 1.2017, 1.2422, .3537, .5146, 'glow', 0)
save('mjf')
