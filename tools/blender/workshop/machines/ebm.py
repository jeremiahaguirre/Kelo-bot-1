# Arcam Q10plus (electron beam melting in titanium powder): 2.06 x 1.066 x 2.608 m (as in js/workshopnorth.js), build 200 x 200 x 180 mm. A bare
# steel vacuum chamber with a thick clamped door and a small round lead-glass port, the electron gun's column standing on it, the white
# control cabinet and the vacuum pumps at the right; after the maker's pictures, cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['ebm']; F = M['doorHinge']['at'][2]; DX0, DX1, DY0, DY1 = -.7754, .2854, .195, 1.27; X0, X1, B = -1.03, .40, -.52; cx = -.245
box(X0+.02, X1-.01, 0, .09, B+.02, F-.04, 'black', .01); [foot(x, z, .04, .035) for x in (X0+.1, X1-.1) for z in (B+.1, F-.1)]
# the chamber's thick steel walls round the opening, ribs on them, its flange toward the door
SF = F-.075
box(X0+.09, DX0, .09, 1.44, B+.06, SF, 'alu', 0); box(DX1, X1-.04, .09, 1.44, B+.06, SF, 'alu', 0); box(DX0, DX1, .09, DY0, B+.06, SF, 'alu', 0); box(DX0, DX1, DY1, 1.44, B+.06, SF, 'alu', 0); box(DX0, DX1, DY0, DY1, B+.06, -.05, 'alu', 0)
frame(DX0-.055, DX1+.055, DY0-.05, DY1+.055, SF-.03, SF+.022, .055, 'steel', .006); frame(DX0-.006, DX1+.006, DY0-.004, DY1+.006, SF+.018, SF+.028, .012, 'rubber', 0)
box(DX0, DX1, .87, .9188, -.05, SF-.01, 'steel', 0); box(DX0, DX1, DY0, .88, SF-.05, SF-.03, 'grey', 0)
# inside: heat shields round the start plate, the two powder hoppers, the rake's rails
for s in (-1, 1): box(cx+s*.30-.004, cx+s*.30+.004, .92, 1.24, .0, .34, 'castIron', .001); prism([(.02, 1.24), (.32, 1.24), (.22, 1.0), (.12, 1.0)], cx+s*.42-.08, cx+s*.42+.08, 'alu', 'x', .004); box(cx+s*.42-.08, cx+s*.42+.08, 1.0-.09, 1.01, .14, .20, 'alu', .003)
for z in (.012, .344): box(-.70, .21, .9188, .94, z-.006, z+.006, 'dark', .002)
lathe([(.05, 0), (.11, .06), (.11, .09)], cx, .1776, 'copper', 1.185, 20)
with part('bed'): cyl((cx, .912, .1776), (cx, .9314, .1776), .15, 'tiPowder', seg=32); box(-.60, .11, .915, .9225, .0232, .3321, 'tiPowder', 0)
with part('recoater'): [box(-.535, -.506, .938, .96, *z, 'steel', .002) for z in ((.008, .030), (.326, .348))]; box(-.5332, -.5077, .933, .963, .0232, .3321, 'steel', .003); [box(-.5204-.002, -.5204+.002, .9315, .935, .03+i*.0375, .058+i*.0375, 'chrome', 0) for i in range(8)]
# the door: a thick steel slab with stiffening ribs, the port with its bolted ring and shutter, four clamps, a stout handle
with part('doorLeaf'):
    a, b, c, d = DX0+.004, DX1-.004, DY0+.005, DY1-.005; py = 1.0658
    box(a, b, c, py-.17, SF+.030, F, 'alu', .012, 2); box(a, b, py+.17, d, SF+.030, F, 'alu', .010, 2); box(a, cx-.17, py-.18, py+.18, SF+.030, F-.0005, 'alu', 0); box(cx+.17, b, py-.18, py+.18, SF+.030, F-.0005, 'alu', 0)
    n = 32
    for i in range(n):
        A0, A1 = (2*math.pi*k/n for k in (i, i+1)); o = lambda A: (max(-.175, min(.175, .30*math.cos(A))), max(-.175, min(.175, .30*math.sin(A))))
        (u0, v0), (u1, v1) = o(A0), o(A1); prism([(cx+u0, py+v0), (cx+u1, py+v1), (cx+.125*math.cos(A1), py+.125*math.sin(A1)), (cx+.125*math.cos(A0), py+.125*math.sin(A0))], SF+.030, F, 'alu', 'z', 0, fine=False)
        r0, r1 = .118, .165; prism([(cx+r1*math.cos(A0), py+r1*math.sin(A0)), (cx+r1*math.cos(A1), py+r1*math.sin(A1)), (cx+r0*math.cos(A1), py+r0*math.sin(A1)), (cx+r0*math.cos(A0), py+r0*math.sin(A0))], F-.004, F+.014, 'dark', 'z', 0, fine=False)
    screws([(cx+.142*math.cos(k*math.pi/6), py+.142*math.sin(k*math.pi/6)) for k in range(12)], F+.014, .007, 'steel')
    for y in (.36, .62): box(a+.09, b-.12, y-.012, y+.012, F-.004, F+.022, 'steel', .004)
    for x in (-.60, .02): box(x-.012, x+.012, .27, .80, F-.004, F+.022, 'steel', .004)
    box(-.44, -.05, .42, .56, F-.002, F+.004, 'dark', .002); label('name-q10', cx, .49, F+.0062, .34, .085)
    label('hot', -.69, .84, F+.0022, .07, .07); label('volt', -.69, .76, F+.0022, .07, .07); label('magnet', .14, .84, F+.0022, .07, .07)
    gx, gy, gz = M['grip']['at']; handle(gx, gy, F, .34, out=gz-F, r=.012, mat='black')
    for y in (.32, 1.14): box(DX0-.02, DX0+.22, y-.045, y+.045, F-.004, F+.024, 'dark', .008); cyl((DX0-.028, y-.07, F+.004), (DX0-.028, y+.07, F+.004), .02, 'steel', seg=14)
for y in (.32, 1.14):
    for s in (-1, 1): box(DX0-.10, DX0-.012, y+s*.092-.018, y+s*.092+.018, SF-.01, F+.022, 'dark', .005)
    cyl((DX0-.028, y-.11, F+.004), (DX0-.028, y+.11, F+.004), .010, 'chrome', fine=False)
for y in (.30, 1.17):   # (the clamps on the free side: a swing bolt with its hand wheel, turned clear)
    box(DX1+.035, DX1+.085, y-.03, y+.03, SF-.01, F-.01, 'dark', .005); cyl((DX1+.06, y, F-.02), (DX1+.06, y, F+.016), .010, 'chrome', fine=False); cyl((DX1+.06, y, F+.01), (DX1+.06, y, F+.028), .03, 'black', seg=10, bev=.004)
# the white frame round the chamber: posts, side covers, a dark head with a shoulder where the column stands
for x0, x1 in ((X0, X0+.09), (X1-.045, X1)): box(x0, x1, .09, 1.50, F-.13, F-.02, 'white', .012, 2); box(x0, x1, .09, 1.50, B, B+.10, 'white', .012, 2)
box(X0+.004, X0+.05, .30, 1.45, B+.09, F-.12, 'white', .006); louvre(X0+.004, .62, -.04, .46, .34, 9, '-x'); box(X0+.02, X1-.02, .09, 1.45, B, B+.03, 'white', .006)
prism([(F-.02, 1.45), (F-.02, 1.66), (F-.16, 1.95), (B, 1.95), (B, 1.45)], X0, X1, 'dark', 'x', .016, 2)
vx, vy, vz = M['vac']['at']
box(X0+.012, X0+.012+.10, .96, 1.14, F-.025, vz-.012, 'grey', .004); cyl((X0+.066, vy, vz-.014), (X0+.066, vy, vz-.010), .002, 'steel')
cyl((vx, vy, vz-.034), (vx, vy, vz-.004), .042, 'steel', seg=24, bev=.003); cyl((vx, vy, vz-.006), (vx, vy, vz-.002), .037, 'white', seg=24)
for k in range(11): A = math.radians(225-k*27); cbox(vx+.030*math.cos(A), vy+.030*math.sin(A), vz-.0015, .004, .004, .002, 'red' if k > 8 else 'black', 0, fine=True)
with part('vac'):
    with at(vx, vy, vz, rz=225): box(-.007, .028, -.0018, .0018, -.002, .002, 'black', 0, fine=True)
    cyl((vx, vy, vz-.003), (vx, vy, vz+.004), .005, 'black')
# the electron gun's column: flange, focusing coils between cooling rings, the high-voltage head and its cable
lathe([(.24, 0), (.24, .03), (.17, .032), (.17, .09), (.15, .095), (.15, .46), (.18, .462), (.18, .49), (.13, .494), (.13, .60), (.115, .625), (0, .625)], cx, -.05, 'steel', 1.945, 32)
for k in range(3): cyl((cx, 2.06+k*.115, -.05), (cx, 2.125+k*.115, -.05), .176, 'copper', seg=32, bev=.008); cyl((cx, 2.13+k*.115, -.05), (cx, 2.142+k*.115, -.05), .185, 'dark', seg=32)
for k in range(8): A = k*math.pi/4; cyl((cx+.215*math.cos(A), 1.97, -.05+.215*math.sin(A)), (cx+.215*math.cos(A), 1.988, -.05+.215*math.sin(A)), .012, 'steel', seg=6)
cyl((cx, 2.565, -.05), (cx, 2.608, -.05), .05, 'black', .042, 16); label('volt', cx, 2.50, .0815, .075, .075)
tube([(cx+.10, 2.53, -.05), (cx+.22, 2.56, -.08), (cx+.36, 2.44, -.18), (cx+.44, 2.15, -.28), (cx+.46, 1.94, -.30)], .022, 'rubber', 10, fine=False); cyl((cx+.46, 1.93, -.30), (cx+.46, 1.975, -.30), .036, 'steel', seg=14)
for z in (-.12, .02):   # (the coils' cooling water: a brass elbow on the column, a gland where it goes into the head)
    tube([(cx-.20, 2.10, z), (cx-.27, 2.10, z), (cx-.34, 2.04, z), (cx-.36, 1.96, z)], .010, 'blue' if z > 0 else 'red', fine=False)
    cyl((cx-.10, 2.10, z), (cx-.205, 2.10, z), .013, 'brass', seg=12, fine=False); cyl((cx-.188, 2.10, z), (cx-.212, 2.10, z), .019, 'brass', seg=6, fine=False)
    cyl((cx-.36, 1.945, z), (cx-.36, 1.957, z), .028, 'steel', seg=16, fine=False); cyl((cx-.36, 1.955, z), (cx-.36, 1.982, z), .019, 'brass', seg=6, fine=False)
# the control cabinet: white, the screen and keyboard on it, a drawer, the pumps in their bay below
Y0 = .74
box(.43, 1.02, Y0, 1.92, B, F-.03, 'dark', 0); box(.426, 1.03, Y0, 1.30, F-.04, F-.01, 'white', .010, 2); box(.426, 1.03, 1.306, 1.92, F-.04, F-.01, 'dark', .010, 2); box(.42, 1.03, 1.92, 1.945, B, F-.01, 'white', .008, 2); box(1.015, 1.03, Y0+.004, 1.916, B+.004, F-.044, 'white', .002)
box(.40, .436, 1.0, 1.10, B+.1, .2, 'dark', .004); box(.39, .44, 0.05, .09, B+.05, F-.10, 'black', .004)
with at(.73, 1.62, F+.02, rx=-5): screen(.42, .26, .02, .04)
prism([(F-.02, 1.28), (F+.068, 1.262), (F+.072, 1.275), (F-.02, 1.30)], .50, .96, 'black', 'x', .004)
for r in range(4):
    with at(.70, 1.2925-r*.003, F+.004+r*.015, rx=11): box(-.15, .15, -.002, .005, -.006, .006, 'grey', .001, fine=True)
estop(.50, 1.18, F-.01, .02); keyswitch(.59, 1.18, F-.01); button(.66, 1.18, F-.01, 'lampGreen'); button(.72, 1.18, F-.01, 'lampAmber'); label('plate', .90, 1.18, F-.0078, .13, .08); handle(.73, 1.03, F-.01, .20, 'x', .03, .007, 'black'); box(.47, .99, .80, 1.10, F-.012, F-.004, 'white', .004)
louvre(1.03, 1.45, -.06, .50, .40, 9, 'x')
# the pump bay: a frame on feet, the fore pump with its motor, the turbo pump's body and the pipe to the chamber
for x in (.445, 1.012):
    for z in (B+.02, F-.03): box(x-.018, x+.018, .02, Y0+.01, z-.018, z+.018, 'dark', .003); foot(x, z, .03, .026)
box(.43, 1.03, .07, .10, B, F-.012, 'dark', .003)
box(.50, .80, .13, .40, -.10, .32, 'green', .02, 2); [cbox(.65, .11, z, .24, .05, .04, 'dark', .003) for z in (-.04, .26)]; cyl((.65, .27, -.09), (.65, .27, -.40), .105, 'green', seg=24, bev=.01)
for k in range(9): cyl((.65, .27, -.15-k*.026), (.65, .27, -.158-k*.026), .118, 'green', seg=20, fine=False)
quad(.65, .28, .3215, .10, .10, 'label:dial'); cyl((.56, .20, .31), (.56, .20, .335), .016, 'brass', seg=6); cyl((.60, .39, .20), (.60, .52, .20), .032, 'steel', seg=16)
cyl((.90, .10, .08), (.90, .13, .08), .11, 'dark', seg=24); cyl((.90, .12, .08), (.90, .46, .08), .088, 'alu', seg=28, bev=.006); cyl((.90, .46, .08), (.90, .485, .08), .115, 'steel', seg=28, bev=.004)
for k in range(5): cyl((.90, .18+k*.05, .08), (.90, .192+k*.05, .08), .10, 'alu', seg=24, fine=False)
tube([(.90, .48, .08), (.90, .60, .06), (.80, .65, 0), (.60, .65, -.02), (X1-.05, .65, -.02)], .055, 'steel', 14, .05, .035, False); tube([(.60, .51, .20), (.64, .60, .20), (.80, .60, .22), (.88, .42, .19), (.90, .38, .16)], .018, 'rubber', 10, fine=False)
t = M['tower']['at']; tower(t[0], 1.948, t[2], 2.288)
with part('window'): cyl((cx, py, F-.030), (cx, py, F-.018), .13, 'glow', seg=32)
with part('dot'): ball(cx, .9356, .1776, .008, 'glow', 1, 8, False)
save('ebm')
