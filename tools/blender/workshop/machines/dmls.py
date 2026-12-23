# EOS M 290 (laser melting in metal powder): 2.50 x 1.30 x 2.19 m (EOS's published size, as in js/workshopnorth.js), 250 mm square build plate.
# The wide white cabinet with the chamber door at the left and the operator's place at the right after the maker's pictures; the argon rack,
# panel cuts and everything smaller est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
M = MARKS['dmls']; F = .5558; DX0, DX1, DY0, DY1 = -.9776, .1288, .2, 1.36; X0, X1 = -1.25, .84
# the frame it stands on and the inner body round the chamber
box(X0+.03, X1-.03, 0, .085, -.62, F-.05, 'black', .01)
for x in (X0+.12, -.2, X1-.12):
    for z in (-.55, F-.12): foot(x, z, .05)
box(X0+.01, DX0, .08, 1.60, -.64, F-.012, 'dark', 0); box(DX1, X1-.01, .08, 1.60, -.64, F-.012, 'dark', 0)
box(DX0, DX1, .08, DY0, -.64, F-.012, 'dark', 0); box(DX0, DX1, DY1, 1.60, -.64, F-.012, 'dark', 0); box(DX0, DX1, DY0, DY1, -.64, .0, 'dark', 0)
# the chamber: steel lined, its floor round the powder bed, the recoater's rails, the gas nozzle along the back, lamps
box(DX0, DX1, .80, .864, 0, F-.07, 'steel', 0); box(DX0, DX1, DY0, .81, F-.10, F-.075, 'grey', 0)
box(DX0, DX0+.012, .86, DY1, 0, F-.06, 'steel', 0); box(DX1-.012, DX1, .86, DY1, 0, F-.06, 'steel', 0); box(DX0, DX1, .86, DY1, 0, .012, 'steel', 0); box(DX0, DX1, DY1-.012, DY1, 0, F-.06, 'steel', 0)
box(-.92, .07, .864, .884, .012, .03, 'dark', .003); box(-.92, .07, .864, .884, .42, .435, 'dark', .003)
box(-.80, -.05, .95, 1.0, .01, .05, 'alu', .006); cyl((-.4244, DY1-.03, .2166), (-.4244, DY1-.01, .2166), .075, 'dark', bev=.004); cyl((-.4244, DY1-.034, .2166), (-.4244, DY1-.028, .2166), .055, 'glass')
box(-.93, .08, DY1-.045, DY1-.012, .015, .045, 'white', .006)
with part('bed'): box(-.5494, -.2994, .866, .8845, .0916, .3416, 'metalPowder', .001); box(-.80, -.05, .862, .8715, .035, .415, 'metalPowder', 0)
with part('recoater'): box(-.7345, -.7097, .886, .917, .0282, .405, 'steel', .004); box(-.75, -.694, .905, .945, .024, .41, 'dark', .006); [box(-.745, -.70, .882, .915, *z, 'dark', .003) for z in ((.016, .034), (.404, .428))]; box(-.728, -.716, .8845, .89, .035, .40, 'rubber', 0)
# the chamber door
with part('doorLeaf'):
    wx0, wx1, wy0, wy1 = -.7965, -.0523, .85, 1.3222; a, b, c, d = DX0+.006, DX1-.006, DY0+.006, DY1-.006
    box(a, wx0-.02, c, d, F-.055, F, 'white', .008, 2); box(wx1+.02, b, c, d, F-.055, F, 'white', .008, 2); box(wx0-.03, wx1+.03, c, wy0-.02, F-.055, F-.001, 'white', 0); box(wx0-.03, wx1+.03, wy1+.018, d, F-.055, F-.001, 'white', 0)
    frame(wx0-.035, wx1+.035, wy0-.035, wy1+.03, F-.05, F+.012, .042, 'black', .008)
    screws([(x, y) for x in (wx0-.017, (wx0+wx1)/2, wx1+.017) for y in (wy0-.017, wy1+.012)] + [(wx0-.017, 1.086), (wx1+.017, 1.086)], F+.012)
    # the lower half: a grey panel with the two glove ports, their covers on hinges, and a rubber seal round the leaf
    box(-.86, .01, .30, .74, F-.004, F+.006, 'grey', .004)
    for x in (-.61, -.23):
        cyl((x, .54, F), (x, .54, F+.03), .115, 'black', seg=32, bev=.006); cyl((x, .54, F+.028), (x, .54, F+.042), .092, 'steel', seg=32, bev=.004); cyl((x, .54, F+.04), (x, .54, F+.048), .06, 'dark', seg=28, bev=.003)
        for k in range(6): cyl((x+.104*math.cos(k*math.pi/3), .54+.104*math.sin(k*math.pi/3), F+.028), (x+.104*math.cos(k*math.pi/3), .54+.104*math.sin(k*math.pi/3), F+.034), .006, 'steel', seg=6)
        cbox(x, .54, F+.054, .10, .02, .014, 'steel', .004)
    frame(a+.004, b-.004, c+.004, d-.004, F-.064, F-.05, .02, 'rubber', 0)
    gx, gy, gz = M['grip']['at']; handle(gx, gy, F, .46, out=gz-F, r=.011); cbox(gx, gy-.30, F+.01, .05, .09, .02, 'black', .006); cyl((gx, gy-.30, F+.02), (gx, gy-.30, F+.028), .012, 'chrome')
    label('laser', -.905, 1.29, F+.0022, .07, .07); label('gas', -.905, 1.20, F+.0022, .07, .07); label('mask', -.905, .97, F+.0022, .065, .065); label('glove', -.905, .895, F+.0022, .065, .065)
    for y in (.34, .78, 1.24): cbox(DX0+.03, y, F+.004, .06, .10, .014, 'steel', .003)
for y in (.34, .78, 1.24): cyl((DX0-.004, y-.05, F+.006), (DX0-.004, y+.05, F+.006), .013, 'steel', seg=12, fine=False); cbox(DX0-.03, y, F+.001, .05, .10, .012, 'steel', .003)
# the outside: white sheet panels with dark gaps, a dark band over the door with the name, the scanner's housing on top
box(X0, DX0-.006, .09, 1.40, F-.03, F, 'white', .010, 2); box(DX0, DX1, .09, DY0-.006, F-.03, F, 'white', .006)
box(X0, X1, 1.41, 1.58, F-.03, F+.004, 'dark', .008, 2); label('name-m290', -.98, 1.495, F+.006, .48, .12)
prism([(F+.002, 1.59), (F-.05, 1.86), (F-.12, 1.89), (-.64, 1.89), (-.64, 1.59)], X0, DX1+.02, 'white', 'x', .012, 2)
prism([(F+.002, 1.59), (F-.045, 1.83), (F-.10, 1.86), (-.64, 1.86), (-.64, 1.59)], DX1+.026, X1, 'white', 'x', .012, 2)
for s, x in (('-x', X0), ('x', X1)):
    for z0, z1 in ((-.645, -.05), (-.044, F-.036)): box(x-.012, x+.004 if x > 0 else x+.012, .09, 1.40, z0, z1, 'white', .006); box(x-.016, x+.002 if x > 0 else x+.012, 1.41, 1.58, z0, z1, 'dark', .004)
louvre(X0-.012, .42, -.34, .42, .30, 9, '-x'); louvre(X0-.012, 1.2, -.34, .30, .14, 5, '-x')
for x0, x1 in ((-1.0, -.35), (-.25, .35)):
    box(x0, x1, 1.885, 1.905, -.45, .22, 'grey', .006); cyl(((x0+x1)/2-.12, 1.915, -.12), ((x0+x1)/2+.12, 1.915, -.12), .008, 'steel', fine=False)
    for q in (-.12, .12): cyl(((x0+x1)/2+q, 1.90, -.12), ((x0+x1)/2+q, 1.917, -.12), .007, 'steel')
# the operator's place: the screen in a dark panel, keyboard on its shelf, switches, two doors of the filter cabinet below
ox0, ox1 = .165, X1
box(ox0, ox1, .09, .80, F-.03, F, 'white', .008, 2); box(ox0, ox1, .81, 1.40, F-.03, F, 'dark', .008, 2)
box((ox0+ox1)/2-.0025, (ox0+ox1)/2+.0025, .10, .79, F-.001, F+.0008, 'black', 0, fine=True)
with at(.50, 1.19, F+.05, rx=-6): screen(.43, .27, .02, .035)
box(.44, .56, 1.12, 1.26, F-.01, F+.025, 'steel', .006)
prism([(F-.004, .90), (F+.075, .885), (F+.084, .895), (F+.084, .905), (F-.004, .925)], .27, .73, 'black', 'x', .004)
for r in range(4):
    with at(.50, .9195-r*.0042, F+.018+r*.016, rx=14): box(-.19, .19, -.002, .005, -.0065, .0065, 'grey', .001, fine=True)
estop(.235, 1.00, F); keyswitch(.31, 1.00, F); button(.71, 1.0, F, 'lampGreen'); button(.76, 1.0, F, 'blue')
louvre(.335, .28, F, .24, .20, 7); louvre(.67, .28, F, .24, .20, 7)
for x in (.475, .53): handle(x, .62, F, .16, out=.03, r=.007, mat='black')
label('volt', .235, .72, F+.0022, .07, .07); label('plate', .74, .72, F+.0022, .12, .075)
# the argon: two bottles chained in their rack at the right, the pressure reducer with its gauge and the copper line into the chamber
rx = 1.045
box(X1, 1.25, 0, .03, -.46, .20, 'dark', .005); box(X1-.01, X1+.03, .03, 1.30, -.44, .18, 'dark', .005)
for z in (-.30, .035):
    bottle(rx, z, 'argon', .115, 1.12, .03); quad(rx+.1165, .80, z, .20, .05, 'label:name-argon', 'x')
    for y in (.42, .95): tube([(X1+.02, y, z-.13), (rx, y+.004, z-.121), (rx+.121, y, z), (rx, y+.004, z+.121), (X1+.02, y, z+.13)], .007, 'steel', 6, fine=False)
gx, gy, gz = M['gauge']['at']
tube([(rx+.03, 1.18, -.30), (gx, 1.21, -.27), (gx, 1.225, gz), (gx, 1.21, 0), (rx+.03, 1.18, .035)], .009, 'copper', fine=False); cyl((gx, 1.215, gz-.03), (gx, 1.30, gz-.03), .02, 'brass'); cbox(gx, 1.31, gz-.03, .07, .05, .05, 'brass', .008)
cyl((gx, gy, gz-.035), (gx, gy, gz-.004), .05, 'steel', seg=24, bev=.003); cyl((gx, gy, gz-.006), (gx, gy, gz-.002), .044, 'white', seg=24)
for k in range(11): a = math.radians(225-k*27); cbox(gx+.036*math.cos(a), gy+.036*math.sin(a), gz-.0015, .005, .005, .002, 'red' if k > 8 else 'black', 0, fine=True)
with part('gauge'):
    with at(gx, gy, gz, rz=225): box(-.008, .034, -.002, .002, -.002, .002, 'black', 0, fine=True)
    cyl((gx, gy, gz-.003), (gx, gy, gz+.004), .006, 'black')
tube([(gx-.03, 1.32, gz-.03), (.95, 1.40, -.2), (.90, 1.66, -.22), (X1-.02, 1.70, -.22)], .009, 'copper', fine=False); cyl((X1-.01, 1.70, -.22), (X1+.02, 1.70, -.22), .022, 'brass')
# the filter's thick hose down the back of the right side
tube([(X1-.04, 1.50, -.50), (X1+.07, 1.50, -.52), (X1+.09, 1.36, -.53), (X1+.09, .60, -.53), (X1+.05, .35, -.53), (X1-.04, .33, -.53)], .055, 'grey', 12, .06, .03, False)
tx = M['tower']['at']; tower(tx[0], tx[1], tx[2], 2.19)
with part('window'): box(-.7965, -.0523, .85, 1.3222, F-.03, F-.02, 'glow', 0)
with part('dot'): ball(-.4244, .8888, .2166, .009, 'glow', 1, 8, False)
save('dmls')
