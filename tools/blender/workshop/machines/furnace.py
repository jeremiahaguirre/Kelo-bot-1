# Nabertherm LH 120/12 (chamber furnace to 1200 C): 0.89 x 1.18 x 1.47 m outside, a 500 mm cube inside, heated from five sides, 12 kW, 410 kg
# (nabertherm.com). The slotted double housing on its stand, the swing door and the controller after the maker's kind; everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['furnace']; F = M['doorHinge']['at'][2] - .0062; X0, X1, B = -.437, .445, -.565; cx = .0058; IX0, IX1, IY0, IY1 = cx-.25, cx+.25, .632, 1.125
# the stand: square tube, levelling feet, a shelf with the switchgear's box under the housing
for x in (X0+.05, X1-.05):
    for z in (B+.08, F-.08): box(x-.022, x+.022, .05, .375, z-.022, z+.022, 'dark', .003); foot(x, z, .055, .032)
    box(x-.018, x+.018, .335, .372, B+.08, F-.08, 'dark', .003); box(x-.014, x+.014, .10, .128, B+.08, F-.08, 'dark', .003)
for z in (B+.08, F-.08): box(X0+.05, X1-.05, .335, .372, z-.018, z+.018, 'dark', .003)
box(X0+.05, X1-.05, .125, .135, B+.08, F-.08, 'grey', .002)
box(-.33, .10, .134, .325, B+.12, F-.13, 'anthracite', .006); louvre(-.115, .235, F-.13, .30, .10, 5)
# the inner shell and the brick lining round the chamber: five sides with the wire coils on their rods in the grooves
box(X0+.015, IX0-.07, .375, 1.40, B+.02, F-.012, 'grey', 0); box(IX1+.07, X1-.015, .375, 1.40, B+.02, F-.012, 'grey', 0)
box(IX0-.07, IX1+.07, .375, IY0-.05, B+.02, F-.012, 'grey', 0); box(IX0-.07, IX1+.07, IY1+.05, 1.40, B+.02, F-.012, 'grey', 0); box(IX0-.07, IX1+.07, IY0-.05, IY1+.05, B+.02, .0, 'grey', 0)
box(IX0-.071, IX0, IY0-.05, IY1+.05, 0, F-.004, 'powder', .002); box(IX1, IX1+.071, IY0-.05, IY1+.05, 0, F-.004, 'powder', .002)
box(IX0, IX1, IY0-.05, IY0, 0, F-.004, 'powder', .002); box(IX0, IX1, IY1, IY1+.05, 0, F-.004, 'powder', .002); box(IX0, IX1, IY0, IY1, 0, .032, 'powder', 0)
for i in range(5):
    y = IY0 + .07 + i*.088
    for s, x in ((1, IX0), (-1, IX1)): tube([(x+s*.006, y, .045), (x+s*.006, y, .27), (x+s*.006, y, F-.05)], .010, 'castIron', 6, .05, .018, False)
box(IX0+.03, IX1-.03, IY0-.001, IY0+.006, .06, F-.05, 'castIron', .002)   # (the floor plate of silicon carbide)
cyl((cx, 1.03, .030), (cx, 1.03, .13), .006, 'white', seg=8, fine=False)   # (the thermocouple)
with part('inside'): box(IX0+.02, IX1-.02, IY0+.02, IY1-.02, .031, .042, 'glow', 0)
# the outer housing: sheet panels with air gaps between them, slots along the sides for the cooling draught
def sheet(y0, y1, mat='lightGrey'):
    box(X0, X0+.016, y0, y1, B, F-.02, mat, .004); box(X1-.016, X1, y0, y1, B, F-.02, mat, .004); box(X0+.01, X1-.01, y0, y1, B, B+.022, mat, .004)
sheet(.378, .60); sheet(.606, 1.15); sheet(1.156, 1.395)
for s, f in ((X0, '-x'), (X1, 'x')):
    for y in (.485, 1.275): louvre(s, y, -.03, .72, .10, 5, f, 'dark')
box(X0, X1, .378, .568, F-.02, F, 'lightGrey', .005); box(X0, X1, 1.19, 1.395, F-.02, F, 'lightGrey', .005); box(X0, -.304, .574, 1.184, F-.02, F, 'lightGrey', .005); box(.316, X1, .574, 1.184, F-.02, F, 'lightGrey', .005)
frame(IX0-.052, IX1+.052, IY0-.045, IY1+.045, F-.008, F+.004, .035, 'steel', .002)
box(X0, X1, 1.40, 1.425, B, F, 'anthracite', .008); box(X0+.03, X1-.03, 1.39, 1.402, B+.03, F-.02, 'dark', 0)
# on top: the vent's pipe with its flap and the lever that sets it, the lifting eyes
lathe([(.085, 0), (.085, .006), (.055, .008)], -.12, -.25, 'steel', 1.424); cyl((-.12, 1.425, -.25), (-.12, 1.47, -.25), .05, 'alu', seg=24); cyl((-.18, 1.447, -.25), (-.04, 1.447, -.25), .005, 'steel', fine=False); ball(-.035, 1.447, -.25, .010, 'black', seg=10)
for x in (X0+.07, X1-.07):
    for z in (B+.09, F-.09): cyl((x, 1.42, z), (x, 1.432, z), .018, 'steel', seg=12); tube([(x-.013, 1.43, z), (x-.013, 1.455, z), (x+.013, 1.455, z), (x+.013, 1.43, z)], .0045, 'steel', 6)
# the door: a thick sheet box with a lighter panel let in, the brick plug behind it, a long pull and two latches
with part('doorLeaf'):
    a, b, c, d = -.302, .313, .577, 1.181; z0, z1 = F+.008, F+.052
    box(a, b, c, d, z0, z1, 'lightGrey', .010, 2); frame(a+.035, b-.075, c+.035, d-.035, z1-.002, z1+.004, .010, 'grey', .002); box(a+.045, b-.085, c+.045, d-.045, z1-.002, z1+.002, 'anthracite', .002)
    box(IX0+.006, IX1-.006, IY0+.006, IY1-.006, F-.045, z0+.002, 'powder', .010); frame(a+.015, b-.015, c+.015, d-.015, F+.0045, z0+.002, .022, 'white', 0)
    gx, gy, gz = M['grip']['at']; handle(gx, gy, z1, .30, out=max(.03, gz-z1+.008), r=.011, mat='steel')
    for y in (c+.09, d-.09): box(gx-.028, b+.004, y-.018, y+.018, z1-.002, z1+.012, 'steel', .003); cyl((gx, y, z1+.010), (gx, y, z1+.020), .013, 'black', seg=12)
    for y in (.70, 1.06): cbox(a+.03, y, z1+.002, .07, .06, .010, 'steel', .003)
    label('hot', -.02, 1.09, z1+.0035, .085, .085); label('glove', .075, 1.09, z1+.0035, .075, .075)
for y in (.70, 1.06): cyl((-.316, y-.05, F+.034), (-.316, y+.05, F+.034), .013, 'steel', seg=12, fine=False); box(-.36, -.316, y-.028, y+.028, F-.004, F+.036, 'steel', .004)
box(.317, .340, .82, .94, F-.004, F+.03, 'steel', .004)   # (the door's safety switch)
# the controller at the upper right, its display the machine's own; name, plate, main switch, the cable down to the switchgear
t = M['temp']['at']; box(t[0]-.10, t[0]+.105, 1.205, 1.340, F-.004, t[2]-.0085, 'plasticDark', .008, 2); box(t[0]-.078, t[0]+.078, 1.258, 1.319, t[2]-.012, t[2]-.0075, 'black', .002)
for i in range(4): cyl((t[0]-.06+i*.04, 1.232, t[2]-.010), (t[0]-.06+i*.04, 1.232, t[2]-.004), .011, 'grey' if i < 3 else 'lampGreen', seg=12, fine=True)
label('name-lh', -.235, 1.29, F+.0015, .32, .08); label('volt', .02, 1.29, F+.0015, .06, .06); label('hot', .10, 1.29, F+.0015, .06, .06); label('plate', .385, .47, F+.0015, .085, .055)
cbox(.385, .72, F+.004, .07, .07, .012, 'yellow', .003); cyl((.385, .72, F+.006), (.385, .72, F+.026), .02, 'red', seg=14, bev=.003); cbox(.385, .72, F+.030, .010, .042, .012, 'red', .002)
tube([(X1-.10, .60, B+.004), (X1-.10, .60, B-.018), (X1-.10, .45, B-.018), (X1-.12, .24, B+.02), (X1-.25, .20, B+.10), (.08, .20, B+.16)], .011, 'cable', 8, fine=False)
save('furnace')
