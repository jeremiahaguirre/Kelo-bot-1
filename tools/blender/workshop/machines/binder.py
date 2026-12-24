# ExOne / Desktop Metal InnoventX (binder jetting in metal powder): 1.208 x 0.935 x 1.434 m, 500 kg, build box 160 x 65 x 65 mm (Desktop Metal's
# spec sheet 2023): a small build box in a cabinet that stands on the floor. White cabinet, black glazed front, the operator's screen at the right;
# colours, cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['binder']; F = M['doorHinge']['at'][2]; DX0, DX1, DY0, DY1 = -.4384, .3115, .152, .904; X0, X1, B = -.604, .604, -.4675; cx = -.0598; H = 1.19
box(X0+.03, X1-.03, .03, .085, B+.03, F-.04, 'black', .008)
for x in (X0+.10, X1-.10):
    for z in (B+.10, F-.12): caster(x, z, .026, False, top=.075)
for x in (X0+.16, X1-.16): foot(x, F-.10, .05, .03)
# the frame round the chamber's opening
box(X0+.012, DX0, .08, H-.02, B+.012, F-.014, 'dark', 0); box(DX1, X1-.012, .08, H-.02, B+.012, F-.014, 'dark', 0); box(DX0, DX1, .08, DY0, B+.012, F-.014, 'dark', 0); box(DX0, DX1, DY1, H-.02, B+.012, F-.014, 'dark', 0); box(DX0, DX1, DY0, DY1, B+.012, -.09, 'dark', 0)
# the chamber: steel deck, the feed box and the build box side by side in it, the roller's rails, the print head's beam, the lamp over the bed
box(DX0, DX1, .50, .5567, -.09, F-.06, 'steel', 0); box(DX0, DX1, DY0, .505, F-.09, F-.066, 'grey', 0)
for x in (DX0, DX1-.010): box(x, x+.010, .55, DY1, -.09, F-.055, 'white', 0)
box(DX0, DX1, .55, DY1, -.09, -.080, 'white', 0); box(DX0, DX1, DY1-.010, DY1, -.09, F-.055, 'white', 0)
for z in (-.05, .295): box(-.41, .29, .5567, .585, z-.009, z+.009, 'alu', .003)
box(-.405, -.29, .5567, .562, .02, .225, 'dark', .002); box(-.395, -.30, .5605, .566, .035, .21, 'metalPowder', 0)
box(.17, .29, .5567, .70, -.03, .275, 'plasticDark', .010, 2); box(.185, .275, .60, .66, .272, .279, 'blue', .003)   # (the print head at rest on its station)
box(-.42, .30, .74, .775, -.082, -.040, 'alu', .004); cyl((-.30, .84, -.02), (.18, .84, -.02), .012, 'glass', fine=False); [cbox(x, .85, -.045, .02, .05, .08, 'steel', .003) for x in (-.30, .18)]
tube([(.23, .70, .05), (.24, .80, .02), (.18, .85, -.05), (.10, .80, -.075)], .010, 'cable', 8, fine=False)
with part('bed'): box(-.2503, .1307, .5555, .5677, -.0275, .2725, 'metalPowder', .001)
with part('recoater'): cyl((-.2503, .5795, -.045), (-.2503, .5795, .29), .0115, 'chrome', seg=14, fine=False); [box(-.266, -.234, .5700, .612, *z, 'dark', .003) for z in ((-.060, -.044), (.288, .304))]; box(-.262, -.239, .5945, .61, -.05, .295, 'alu', .002)
with part('doorLeaf'):
    wx0, wx1, wy0, wy1 = -.2979, .1783, .5412, .8418; a, b, c, d = DX0+.004, DX1-.004, DY0+.004, DY1-.004
    box(a, wx0-.02, wy0-.05, d, F-.042, F+.004, 'black', .008, 2); box(wx1+.02, b, wy0-.05, d, F-.042, F+.004, 'black', .008, 2); box(wx0-.03, wx1+.03, wy0-.05, wy0-.016, F-.042, F+.003, 'black', 0); box(wx0-.03, wx1+.03, wy1+.012, d, F-.042, F+.003, 'black', 0)
    box(a, b, c, wy0-.056, F-.042, F+.004, 'white', .008, 2); box(a+.01, b-.01, wy0-.06, wy0-.046, F-.040, F-.002, 'dark', 0)
    frame(wx0-.03, wx1+.03, wy0-.028, wy1+.022, F-.02, F+.008, .026, 'dark', .004)
    label('mask', -.38, .80, F+.0056, .06, .06); label('glove', -.38, .725, F+.0056, .06, .06); label('hot', -.38, .65, F+.0056, .06, .06)
    box(-.36, .19, .20, .44, F+.002, F+.008, 'white', .003); label('name-innov', -.09, .38, F+.0092, .40, .10); louvre(-.09, .27, F+.008, .36, .09, 5)
    gx, gy, gz = M['grip']['at']; handle(gx, gy, F+.002, .30, out=gz-F-.002, r=.010); frame(a+.004, b-.004, c+.004, d-.004, F-.052, F-.038, .018, 'rubber', 0)
    for y in (.26, .80): cbox(DX0+.022, y, F+.006, .044, .07, .010, 'steel', .002)
for y in (.26, .80): cyl((DX0-.005, y-.038, F+.006), (DX0-.005, y+.038, F+.006), .010, 'steel', seg=12, fine=False); cbox(DX0-.026, y, F+.001, .042, .07, .010, 'steel', .002)
# the shell: white corners and panels, a black head across the front, a yellow line under it
def face(x0, x1, y0, y1, mat='white', o=0): box(x0, x1, y0, y1, F-.02, F+o, mat, .005)
face(X0, DX0-.004, .09, .985); face(DX1+.004, X1, .09, .475); face(DX1+.004, X1, .481, .985, 'dark'); face(DX0, DX1, .09, DY0-.004); face(DX0, DX1, DY1+.004, .985)
box(X0, X1, .992, 1.004, F-.02, F+.004, 'yellow', .002, fine=False)
prism([(F+.002, 1.010), (F-.055, 1.165), (F-.09, H), (B, H), (B, 1.010)], X0, X1, 'white', 'x', .012, 2)
prism([(F+.004, 1.030), (F-.045, 1.148), (F-.055, 1.148), (F-.02, 1.030)], X0+.03, X1-.03, 'black', 'x', .002)
for s, x, f in ((1, X0, '-x'), (-1, X1, 'x')):
    for z0, z1 in ((B, -.05), (-.044, F-.022)): box(min(x, x+s*.02), max(x, x+s*.02), .09, 1.004, z0, z1, 'white', .005)
    louvre(x, .30, -.26, .30, .22, 8, f)
box(X0+.01, X1-.01, .09, 1.004, B, B+.02, 'lightGrey', .004); louvre(0, .75, B, .5, .24, 8, '-z'); cbox(.40, .22, B-.004, .10, .07, .02, 'black', .003)
# the operator's place: screen, keys, emergency stop; below it the binder and cleaner bottles in a niche with their hoses
with at(.458, .845, F+.030, rx=-6): screen(.215, .155, .012, .026)
cbox(.458, .845, F+.004, .08, .08, .02, 'dark', .004); estop(.365, .66, F, .017); keyswitch(.43, .66, F); button(.49, .66, F, 'lampGreen'); button(.54, .66, F, 'white')
label('volt', .37, .56, F+.0013, .055, .055); label('plate', .53, .555, F+.0013, .09, .058)
box(.345, .575, .115, .445, F-.001, F+.004, 'black', .003); frame(.335, .585, .105, .455, F-.002, F+.012, .014, 'grey', .003); box(.35, .57, .118, .132, F, F+.058, 'steel', .003)
for x, m in ((.408, 'blue'), (.512, 'white')):
    lathe([(.040, 0), (.043, .008), (.043, .15), (.030, .178), (.017, .186), (.017, .20)], x, F+.012, 'offWhite', .131, 18); cyl((x, .328, F+.012), (x, .352, F+.012), .021, m, seg=14); tube([(x, .348, F+.012), (x, .40, F+.016), (x+.01, .43, F+.006), (x+.012, .435, F-.004)], .005, 'plasticGrey', 6, fine=False)
box(.35, .57, .20, .212, F+.048, F+.056, 'steel', .002); [box(x, x+.008, .125, .212, F, F+.056, 'steel', .001) for x in (.35, .562)]
# on top: the powder hopper with its clamped lid, the extraction's collar
lathe([(.075, 0), (.075, .01), (.12, .055), (.12, .16), (.127, .165), (.127, .178), (.045, .19)], -.20, -.12, 'steel', H-.006, 28); cyl((-.20, H+.18, -.12), (-.20, H+.205, -.12), .018, 'black', seg=12)
for k in range(3): a = k*2.094+.5; cbox(-.20+.127*math.cos(a), H+.155, -.12+.127*math.sin(a), .02, .05, .02, 'dark', .003)
cyl((.33, H-.01, -.22), (.33, H+.10, -.22), .055, 'alu', seg=24); cyl((.33, H+.03, -.22), (.33, H+.05, -.22), .060, 'steel', seg=24); cyl((.33, H+.092, -.22), (.33, H+.104, -.22), .060, 'steel', seg=24)
t = M['tower']['at']; tower(t[0], H, t[2], 1.434, .022)
with part('window'): box(wx0-.006, wx1+.006, wy0-.006, wy1+.002, F-.014, F-.006, 'glow', 0)
save('binder')
