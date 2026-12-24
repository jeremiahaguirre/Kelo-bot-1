# Sodick ALC400G (wire EDM): 2.115 x 2.50 x 2.23 m, work tank 850 x 610 mm, its table 995 mm up, 3400 kg (sodick.com). Tank at the front with
# its front wall lowered, the column with the wire's heads behind it, the dielectric's reservoir with paper filters along the back; colours, cuts
# and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['edm']; X0, X1 = -1.0575, 1.0575; T = .995; cx = -.1562; wz = .9883; BX0, BX1 = -.92, .60; F = 1.235
# the bed: casting on levelling pads, white sheet covers with gaps, a dark plinth, two service doors at the front
box(BX0+.03, BX1-.03, .05, .13, -.20, F-.03, 'dark', .008)
for x in (BX0+.12, -.16, BX1-.12):
    for z in (-.10, F-.12): foot(x, z, .06, .045)
box(BX0+.014, BX1-.014, .12, .90, -.215, F-.014, 'castIron', 0)
grid(BX0, BX1, .13, .86, F-.006, (.36, .72), (.80,), 'white', .006, .018, .006)
for x, f in ((BX0+.006, '-x'), (BX1-.006, 'x')):
    for z0, z1 in ((-.215, .49), (.496, F-.018)): box(x-.008, x+.008, .13, .86, z0, z1, 'white', .005)
louvre(-.10, .36, F+.003, .42, .22, 9); louvre(BX0-.002, .40, .15, .46, .26, 9, '-x')
for x in (-.42, .22): handle(x, .56, F+.003, .16, out=.032, r=.007, mat='black')
label('name-alc', -.62, .78, F+.0042, .42, .105); label('volt', .44, .60, F+.0042, .085, .085); label('hand', .44, .49, F+.0042, .085, .085); label('plate', .44, .36, F+.0042, .16, .10)
box(BX0, BX1, .866, .90, -.215, F, 'navy', .005)
# the work tank: a steel tray on the bed, three walls up and the front one lowered in its guides, the drain's grille, the frame of the table
TX0, TX1, TZ0, TZ1 = -.606, .294, .478, 1.175
box(TX0-.03, TX1+.03, .895, .940, TZ0-.03, TZ1+.03, 'steel', .006)
for x in (TX0, TX1): box(x-.014, x+.014, .93, 1.235, TZ0, TZ1, 'white', .005); box(x-.018, x+.018, 1.228, 1.246, TZ0-.004, TZ1+.004, 'rubber', .003)
box(TX0, TX1, .93, 1.235, TZ0-.014, TZ0+.014, 'white', .005); box(TX0-.004, TX1+.004, 1.228, 1.246, TZ0-.018, TZ0+.018, 'rubber', .003)
box(TX0+.012, TX1-.012, .70, 1.012, TZ1+.032, TZ1+.056, 'white', .006); box(TX0+.012, TX1-.012, 1.008, 1.022, TZ1+.028, TZ1+.058, 'rubber', .003); box(TX0+.012, TX1-.012, .93, .985, TZ1-.012, TZ1+.034, 'steel', .003)
for x in (TX0, TX1): box(x-.022, x+.022, .72, 1.23, TZ1+.006, TZ1+.036, 'steel', .004)
handle(cx, .86, TZ1+.056, .26, 'x', .030, .008, 'steel')
with part('tank'): box(TX0+.013, TX1-.013, .935, 1.0063, TZ0+.013, TZ1-.010, 'resin', 0)
for z0, z1 in ((.62, .69), (1.075, 1.135)): box(-.50, .19, .935, T+.0, z0, z1, 'steel', .003); [cyl((-.45+i*.0985, T-.004, (z0+z1)/2), (-.45+i*.0985, T+.0015, (z0+z1)/2), .007, 'dark', seg=8) for i in range(7)]
for x0, x1 in ((-.50, -.43), (.12, .19)): box(x0, x1, .935, T, .62, 1.135, 'steel', .003)
for x in (-.465, .155): cbox(x, T+.018, 1.10, .055, .036, .05, 'steel', .003); cyl((x, T+.03, 1.10), (x, T+.062, 1.10), .009, 'dark', seg=8, fine=False)
# the lower arm from the column through the tank's back wall to under the wire, its nozzle
box(cx-.055, cx+.055, .945, .990, .40, wz+.03, 'dark', .006); cyl((cx, .985, wz), (cx, 1.004, wz), .032, 'white', .018, 16, fine=False)
# the column: a wide white casting's cover with a navy face, the upper arm out over the tank, bellows between them
CX0, CX1, CZ0, CZ1 = -.60, .30, -.215, .40
box(CX0+.02, CX1-.02, .90, 2.20, CZ0+.02, CZ1-.02, 'castIron', 0)
for y0, y1 in ((.905, 1.30), (1.306, 1.86), (1.866, 2.205)): box(CX0, CX0+.03, y0, y1, CZ0, CZ1, 'white', .006); box(CX1-.03, CX1, y0, y1, CZ0, CZ1, 'white', .006); box(CX0+.03, CX1-.03, y0, y1, CZ0, CZ0+.03, 'white', .005)
box(CX0+.03, CX1-.03, 1.30, 2.205, CZ1-.04, CZ1-.004, 'navy', .005); box(CX0+.03, CX1-.03, .905, 1.294, CZ1-.04, CZ1-.004, 'steel', .004)
box(CX0, CX1, 2.20, 2.23, CZ0, CZ1, 'white', .010, 2)
for i in range(9): box(cx-.16, cx+.16, 1.78+i*.020, 1.792+i*.020, CZ1-.01, CZ1+.055, 'rubber', .003)
box(cx-.155, cx+.155, 1.775, 1.965, CZ1-.01, CZ1+.045, 'black', 0)
prism([(.44, 1.72), (1.06, 1.72), (1.09, 1.75), (1.09, 1.93), (1.02, 2.02), (.44, 2.02)], cx-.20, cx+.20, 'white', 'x', .012, 2)
box(cx-.203, cx+.203, 1.755, 1.775, .46, 1.07, 'navy', .003); label('text', cx, 1.86, 1.0912, .10, .10)
cyl((cx+.13, 1.78, 1.085), (cx+.13, 1.78, 1.12), .018, 'dark', seg=12); cyl((cx+.13, 1.78, 1.116), (cx+.13, 1.78, 1.122), .014, 'lampGreen', seg=12)
# the head: the Z slide with its cable, the automatic threader's pipe, the upper nozzle; the wire down into the lower one
with part('head'):
    box(cx-.075, cx+.075, 1.47, 1.76, wz-.075, wz+.075, 'grey', .008, 2); box(cx-.055, cx+.055, 1.44, 1.475, wz-.055, wz+.055, 'dark', .005)
    lathe([(.018, 0), (.036, .035), (.036, .075), (.045, .080), (.045, .11)], cx, wz, 'steel', 1.345, 20); cyl((cx, 1.335, wz), (cx, 1.35, wz), .016, 'white', .02, 16, fine=False)
    box(cx-.060, cx+.060, 1.56, 1.70, wz+.072, wz+.082, 'white', .003); screws([(cx+a*.05, 1.63+b*.06) for a in (-1, 1) for b in (-1, 1)], wz+.082, .005)
    tube([(cx+.04, 1.40, wz+.02), (cx+.085, 1.41, wz+.03), (cx+.10, 1.50, wz+.03), (cx+.09, 1.62, wz+.02), (cx+.07, 1.66, wz+.01)], .009, 'cable', 8, fine=False)
with part('wire'): cyl((cx, 1.0, wz), (cx, 1.345, wz), .0018, 'brass', seg=6, fine=True)
with part('spark'): ball(cx, 1.0625, wz, .011, 'glow', 1, 8, False)
# the wire's way on the column's right side: the 8 kg spool behind its cover plate, rollers, the tension arm, the wire from one to the next
sx = CX1
box(sx-.002, sx+.012, 1.34, 2.12, -.14, .33, 'grey', .004)
cyl((sx+.01, 1.80, .02), (sx+.11, 1.80, .02), .025, 'steel'); cyl((sx+.02, 1.80, .02), (sx+.028, 1.80, .02), .115, 'black', seg=32, bev=.002); cyl((sx+.095, 1.80, .02), (sx+.103, 1.80, .02), .115, 'black', seg=32, bev=.002); cyl((sx+.028, 1.80, .02), (sx+.095, 1.80, .02), .092, 'brass', seg=32); cyl((sx+.10, 1.80, .02), (sx+.125, 1.80, .02), .035, 'steel', seg=16, bev=.004)
R = [(2.05, .10, .035), (2.02, .27, .028), (1.55, .25, .045), (1.47, .02, .028)]
for y, z, r in R: cyl((sx+.01, y, z), (sx+.05, y, z), .009, 'steel', fine=False); cyl((sx+.040, y, z), (sx+.064, y, z), r, 'white', seg=20, bev=.004); cyl((sx+.063, y, z), (sx+.070, y, z), r*.4, 'steel', seg=12)
P = [(1.80+.09, .045)] + [(y, z+r*.9) for y, z, r in R]
for (y0, z0), (y1, z1) in zip(P, P[1:]): cyl((sx+.052, y0, z0), (sx+.052, y1, z1), .0016, 'brass', seg=5, fine=True)
# the used wire's bin at the left behind the tank: a steel box with its chopper
box(-.98, -.62, .905, 1.22, -.16, .20, 'grey', .008); box(-.96, -.64, 1.215, 1.235, -.14, .18, 'dark', .004); cyl((-.61, 1.10, .04), (-.56, 1.10, .04), .03, 'dark'); handle(-.80, 1.06, .20, .14, 'x', .03, .007, 'black'); box(-.98, -.90, .86, .91, -.16, .20, 'grey', .003)
# the control: a cabinet at the right, its wide screen in a dark face, keyboard shelf, switches, the hand pendant on its hook
a, b, z0, z1 = .735, X1, .28, .845
box(a+.012, b-.012, .02, .10, z0+.02, z1-.03, 'dark', .005); box(a, b, .10, 2.00, z0, z1-.012, 'white', .010, 2); box(a+.006, b-.006, .12, .98, z1-.016, z1, 'white', .006); box(a+.006, b-.006, .99, 1.99, z1-.016, z1, 'anthracite', .006)
with at((a+b)/2, 1.56, z1+.024, rx=-4): screen(.255, .20, .014, .03)
prism([(z1-.004, 1.03), (z1+.13, 1.015), (z1+.145, 1.03), (z1+.145, 1.045), (z1-.004, 1.085)], a+.02, b-.02, 'plasticDark', 'x', .005)
for r in range(4):
    with at((a+b)/2-.01, 1.0815-r*.0068, z1+.022+r*.024, rx=16): box(-.115, .115, -.003, .006, -.009, .009, 'grey', .001, fine=True)
estop(b-.06, 1.27, z1, .018); button(a+.05, 1.28, z1, 'lampGreen'); button(a+.10, 1.28, z1, 'blue'); button(a+.15, 1.28, z1, 'white'); keyswitch(a+.05, 1.21, z1)
box(a+.04, b-.04, 1.80, 1.93, z1-.002, z1+.004, 'dark', .003); label('volt', a+.075, .88, z1+.0014, .07, .07); label('plate', b-.085, .88, z1+.0014, .10, .065); louvre((a+b)/2, .34, z1, .20, .22, 8); handle(b-.05, .62, z1, .14, out=.028, r=.006, mat='black')
louvre(b, 1.70, (z0+z1)/2, .30, .16, 6, 'x')
cbox(a-.018, 1.32, z1-.09, .044, .15, .075, 'plasticDark', .006); cbox(a-.018, 1.42, z1-.09, .05, .06, .03, 'steel', .003); cyl((a-.041, 1.34, z1-.09), (a-.036, 1.34, z1-.09), .022, 'black', seg=14)
tube([(a-.018, 1.25, z1-.09), (a-.03, 1.02, z1-.10), (a-.03, .86, z1-.12), (a-.015, .92, z1-.16), (a+.004, .98, z1-.17)], .006, 'cable', 8, fine=False)
box(BX1-.02, a+.01, .22, .32, .36, .60, 'dark', .005); box(BX1-.02, a+.01, .60, .66, .40, .56, 'dark', .005)   # (the cable's bridge to the bed)
tx, tz = a+.06, z0+.10; tower(tx, 2.0, tz, 2.225, .022, False)
# the reservoir along the back: clean and dirty tank, two paper filters under clamps, the resin bottle, pump, chiller, its pipes to the machine
RZ0, RZ1 = -1.24, -.47
box(X0+.02, X1-.02, 0, .06, RZ0+.03, RZ1-.03, 'dark', .005); box(X0, X1, .05, .72, RZ0, RZ1, 'white', .010, 2)
for x in (-.35, .36): box(x-.003, x+.003, .06, .71, RZ1-.004, RZ1+.002, 'black', 0, fine=False); box(x-.003, x+.003, .06, .71, RZ0-.002, RZ0+.004, 'black', 0, fine=False)
box(X0+.03, .34, .715, .735, RZ0+.03, RZ1-.03, 'steel', .004)
for x in (-.72, -.28):
    cyl((x, .73, -.86), (x, .77, -.86), .185, 'steel', seg=32); cyl((x, .77, -.86), (x, 1.20, -.86), .165, 'white', seg=36, bev=.006)
    for y in (.80, 1.17): cyl((x, y, -.86), (x, y+.02, -.86), .170, 'navy', seg=36)
    cyl((x, 1.20, -.86), (x, 1.225, -.86), .175, 'steel', seg=32, bev=.004); cyl((x, 1.22, -.86), (x, 1.29, -.86), .014, 'steel', fine=False); cbox(x, 1.275, -.86, .16, .018, .024, 'black', .004)
    tube([(x, 1.215, -.78), (x, 1.27, -.75), (x, 1.24, -.64), (x, .95, -.60), (x, .73, -.60)], .024, 'blue', 10, fine=False)
bottle(.10, -.66, 'blue', .10, .62, .733)
box(.42, 1.00, .715, 1.18, -1.18, -.60, 'white', .010, 2); louvre(.71, .95, -.60, .44, .32, 9); cyl((.71, 1.175, -.89), (.71, 1.19, -.89), .20, 'dark', seg=32); [cyl((.71, 1.188, -.89), (.71, 1.193, -.89), r, 'steel', seg=24) for r in (.17, .06)]
cyl((.22, .73, -1.02), (.22, .96, -1.02), .075, 'anthracite', seg=20, bev=.006); cyl((.22, .95, -1.02), (.22, .985, -1.02), .06, 'dark', seg=20); box(.12, .32, .73, .75, -1.12, -.92, 'dark', .003)
for x, m in ((-.10, 'blue'), (-.02, 'cable'), (.06, 'grey')): tube([(x, .55, RZ1-.01), (x, .55, RZ1+.06), (x, .50, RZ1+.13), (x, .48, -.20)], .024, m, 10, .05, .02 if m == 'grey' else 0, False); cyl((x, .55, RZ1-.004), (x, .55, RZ1+.016), .034, 'steel', seg=14)
gauge(-.60, .60, RZ1+.012, .035); gauge(-.50, .60, RZ1+.012, .035)
save('edm')
