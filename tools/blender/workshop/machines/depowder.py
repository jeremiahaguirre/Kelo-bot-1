# Formlabs Fuse Sift (parts out of the powder, powder sifted): 1.015 x 0.61 x 1.545 m, 93 kg (Formlabs), here with the glove box panel that is
# sold for it. A dark cabinet, the clear hood over its steel work deck, the fresh powder's cartridges beside; cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['depowder']; X0, X1, B, F = -.5075, .5075, -.305, .280; D = .975; P = [(-.2719, 1.1144), (.0906, 1.1144)]
box(X0+.03, X1-.03, .035, .09, B+.03, F-.04, 'black', .006)
for x in (X0+.08, X1-.08):
    for z in (B+.08, F-.10): caster(x, z, .030, z > 0, top=.075)
box(X0+.014, X1-.014, .08, D-.03, B+.012, F-.016, 'dark', 0)
# the cabinet: two doors (the build chamber goes in behind the left one), the used powder's drawer, side panels
for a, b, c, d, m in ((X0, .10, .095, .72, 'anthracite'), (.106, X1, .095, .40, 'anthracite'), (.106, X1, .406, .72, 'anthracite'), (X0, X1, .726, .93, 'grey')): box(a, b, c, d, F-.02, F, m, .008, 2)
for x, f in ((X0, '-x'), (X1, 'x')): box(min(x, x+(.018 if x < 0 else -.018)), max(x, x+(.018 if x < 0 else -.018)), .095, .93, B, F-.022, 'anthracite', .006); louvre(x, .30, -.03, .36, .22, 7, f)
box(X0+.01, X1-.01, .095, .93, B, B+.02, 'anthracite', .004); louvre(.0, .55, B, .5, .26, 8, '-z')
handle(.055, .45, F, .24, out=.030, r=.008); handle(.305, .66, F, .18, 'x', .026, .007); handle(.305, .345, F, .18, 'x', .026, .007)
box(-.40, -.10, .20, .62, F-.002, F+.003, 'dark', .003); label('name-sift', -.25, .55, F+.0042, .24, .06); label('mask', -.33, .29, F+.0042, .07, .07); label('glove', -.25, .29, F+.0042, .07, .07); label('hand', -.17, .29, F+.0042, .07, .07)
box(.20, .225, .44, .60, F-.001, F+.004, 'black', .002); box(.206, .219, .445, .53, F+.003, F+.0052, 'powder', 0, fine=False)   # (how full the used powder's drawer is)
label('plate', .44, .15, F+.0014, .08, .05); label('volt', .44, .24, F+.0014, .06, .06)
# the operator's panel in the belt: screen, knob, stop
with at(.33, .83, F+.018, rx=-6): screen(.17, .115, .010, .022)
cyl((.20, .83, F-.002), (.20, .83, F+.018), .024, 'black', seg=20, bev=.004); cyl((.20, .83, F+.017), (.20, .83, F+.0195), .017, 'steel', seg=20); estop(.465, .83, F, .015)
box(X0+.05, -.02, .77, .885, F-.002, F+.006, 'dark', .003); louvre(-.24, .828, F+.005, .36, .07, 4)
# the work deck: a steel tray with a rim, the sieve's round grate in it, the build chamber's lift under the part
box(X0, X1, .93, D-.002, B, F, 'white', .010, 2); box(X0+.05, .28, D-.004, D+.0055, B+.04, .115, 'steel', .002)
cyl((M['plate']['at'][0], D+.003, .0183), (M['plate']['at'][0], D+.0075, .0183), .115, 'steel', seg=36)
for r in (.105, .08, .055, .03): lathe([(r, 0), (r+.002, .0012), (r+.004, 0)], M['plate']['at'][0], .0183, 'dark', D+.0072, 32, True)
for x, z, w, k in ((-.38, .02, .10, .9), (.17, -.05, .12, 1), (.10, .07, .07, .7)): ball(x, D+.004, z, w*.5, 'powder', .22*k, 14)
# the hood: clear walls in a dark frame, the front one leaning back with the glove box panel in it, a lit strip under the roof, hinges at the back
HX0, HX1, zt, zb = X0+.012, .300, -.045, .222; yt = 1.50
fz = lambda y: zb + (zt - zb) * (y - D) / (yt - D)
side = [(B+.02, D), (zb, D), (zt, yt), (B+.02, yt)]
for x in (HX0, HX1): prism(side, x-.0025, x+.0025, 'glass', 'x', 0)
box(HX0, HX1, D, yt, B+.018, B+.023, 'glass', 0); box(HX0, HX1, yt-.005, yt, B+.02, zt, 'dark', 0)
prism([(fz(D+.0)-.005, D), (fz(D), D), (fz(yt), yt), (fz(yt)-.005, yt)], HX0, HX1, 'glass', 'x', 0)
for x in (HX0, HX1):
    prism([(zb-.004, D-.002), (zb+.014, D-.002), (zt+.014, yt+.01), (zt-.008, yt+.01)], x-.011, x+.011, 'dark', 'x', .002)
    box(x-.011, x+.011, D-.002, yt+.01, B+.008, B+.032, 'dark', .003); box(x-.011, x+.011, D-.002, D+.018, B+.01, zb+.008, 'dark', .003); box(x-.011, x+.011, yt-.012, yt+.012, B+.008, zt+.012, 'dark', .003)
box(HX0, HX1, D-.002, D+.016, zb-.006, zb+.013, 'dark', .003); box(HX0-.011, HX1+.011, yt-.010, yt+.014, zt-.012, zt+.016, 'dark', .004); box(HX0, HX1, yt-.010, yt+.014, B+.006, B+.034, 'dark', .004); box(HX0, HX1, yt, yt+.012, B+.02, zt, 'anthracite', .003)
box(HX0+.06, HX1-.06, yt-.022, yt-.004, zt-.05, zt-.018, 'white', .003); box(HX0+.07, HX1-.07, yt-.026, yt-.021, zt-.046, zt-.022, 'lampAmber', .001)
for x in (-.38, .18): cyl((x-.04, yt+.004, B+.006), (x+.04, yt+.004, B+.006), .010, 'steel', seg=10, fine=False)
handle_z = fz(1.44)
tube([(-.19, 1.44, handle_z-.002), (-.19, 1.452, handle_z+.03), (-.17, 1.455, handle_z+.034), (-.01, 1.455, handle_z+.034), (.01, 1.452, handle_z+.03), (.01, 1.44, handle_z-.002)], .008, 'steel', 8, fine=False)
# the glove box panel: a light plate across the leaning front with two rings, long rubber gloves hanging in from them
lean = math.degrees(math.atan2(zb-zt, yt-D))
with at((HX0+HX1)/2, 1.1144, fz(1.1144), rx=-lean):
    w = (HX1-HX0)/2-.012; cxm = (HX0+HX1)/2
    for px, py in P:
        for i in range(24):
            A0, A1 = (2*math.pi*k/24 for k in (i, i+1)); e = lambda A, r: (px-cxm+r*math.cos(A), r*math.sin(A)); prism([e(A0, .098), e(A1, .098), e(A1, .078), e(A0, .078)], -.006, .014, 'dark', 'z', 0, fine=False)
        for k in range(8): cyl((px-cxm+.088*math.cos(k*.785), .088*math.sin(k*.785), .010), (px-cxm+.088*math.cos(k*.785), .088*math.sin(k*.785), .018), .0045, 'steel', seg=6)
    box(-w, w, -.118, -.095, -.004, .004, 'grey', .001); box(-w, w, .095, .118, -.004, .004, 'grey', .001)
for px, py in P:
    s = .02 if px > -.09 else -.02
    with part('gloves'): tube([(px, py, fz(py)+.002), (px+s*.3, py-.006, .10), (px+s, py-.03, .045), (px+s*1.2, py-.065, -.01)], .066, 'rubber', 14, .03, .02, False)
    with part('gloves'): ball(px+s*1.2, py-.075, -.022, .058, 'rubber', .7, 14, False); [ball(px+s*1.2+(i-1.5)*.028, py-.098, -.062, .0145, 'rubber', .9, 8, False) for i in range(4)]
# the brush and air nozzle he cleans with, on its coiled hose from the roof
with part('nozzle'): cyl((-.137, 1.20, -.0719), (-.050, 1.325, -.0719), .008, 'steel', fine=False); cyl((-.143, 1.190, -.0719), (-.134, 1.204, -.0719), .012, 'black', seg=10, fine=False); cyl((-.080, 1.281, -.0719), (-.050, 1.325, -.0719), .012, 'yellow', seg=10, fine=False)
tube([(-.0906, yt-.004, -.12), (-.08, 1.46, -.12), (-.06, 1.40, -.10), (-.045, 1.36, -.085), (-.052, 1.322, -.0719)], .006, 'yellow', 8, .02, fine=False)
# beside the hood: the powder cartridge upside down in its dock, the fresh hopper under it, the extraction's filter and its short duct
box(.318, X1-.008, D-.004, 1.055, B+.02, .16, 'grey', .010, 2)
lathe([(.030, 0), (.030, .03), (.072, .075), (.080, .085), (.080, .285), (.074, .30), (.0, .303)], .410, .06, 'offWhite', 1.05, 28); cyl((.410, 1.052, .06), (.410, 1.080, .06), .040, 'orange', seg=20); quad(.410, 1.24, .1408, .085, .05, 'label:plate')
box(.335, .485, D+.07, 1.38, -.27, -.075, 'anthracite', .008, 2); louvre(.410, 1.25, -.075, .11, .12, 5); box(.335, .485, 1.375, 1.39, -.27, -.075, 'dark', .003)
tube([(.41, 1.385, -.18), (.41, 1.45, -.18), (.38, 1.475, -.18), (.295, 1.475, -.18)], .034, 'grey', 12, .03, .016, False); cyl((.292, 1.475, -.18), (.312, 1.475, -.18), .042, 'dark', seg=18)
cyl((-.42, yt+.008, B+.07), (-.42, 1.545, B+.07), .010, 'lampGreen', seg=12, fine=False)   # (the ready light)
save('depowder')
