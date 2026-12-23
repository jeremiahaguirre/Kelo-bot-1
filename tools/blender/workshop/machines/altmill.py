# Sienci Labs AltMill 4x8: a hobby shop's router with rack and pinion and NEMA 23 motors, 1.88 m high on its open stand (dealers' listings in search
# results). Black steel with green plates; all smaller shapes and colours est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from routerlib import *
s = Router('altmill'); X0, X1, Z0, Z1 = s.X0, s.X1, s.Z0, s.Z1; bt = s.by-.030; za, zb = Z0+.04, Z1-.04
# --- two long side rails of folded steel with cut-outs, green end plates, cross tubes, the bed's five boards
for z, o in ((za, -1), (zb, 1)):
    box(X0, X1, s.ry-.15, s.ry-.032, z-.032, z+.032, 'black', .006, 2, False); s.rail(z, s.ry-.032, .064, o, 'castIron')
    for i in range(7): x = X0+.25+(X1-X0-.5)*i/6; box(x-.09, x+.09, s.ry-.115, s.ry-.070, *sorted((z+o*.0315, z+o*.0328)), 'dark', .004, fine=False)
    for x, q in ((X0, -1), (X1, 1)): box(*sorted((x-q*.010, x+q*.003)), s.ry-.158, s.ry-.026, z-.038, z+.038, 'sienci', .003, fine=False)
for i in range(7): x = X0+.10+(X1-X0-.20)*i/6; box(x-.020, x+.020, bt-.050, bt, za+.030, zb-.030, 'black', .003, fine=False)
s.bed(False, 6)
# --- the stand: splayed legs of square tube in pairs, a rail low along each side, a shelf with the control box and a bin of clamps
for x, q in ((X0+.20, -1), ((X0+X1)/2, 0), (X1-.20, 1)):
    for z, o in ((za, -1), (zb, 1)):
        zt = z-o*.05; prism([(z-o*.055-.025, s.ry-.145), (z-o*.055+.025, s.ry-.145), (z-o*.005+.025, .05), (z-o*.005-.025, .05)], x-.025, x+.025, 'black', 'x', .003, 1, False)
        s.stand_foot(x, z-o*.005, .06); box(x-.06, x+.06, s.ry-.158, s.ry-.146, z-.075, z+.075, 'black', .002, fine=False); screws([(x+a, s.ry-.105) for a in (-.045, .045)], z+.0325)
    box(x-.020, x+.020, .24, .28, za+.02, zb-.02, 'black', .003)
for z, o in ((za, -1), (zb, 1)): box(X0+.18, X1-.18, .24, .28, z-o*.032-.018, z-o*.032+.018, 'black', .003)
box(X0+.18, X1-.18, .278, .292, za+.05, zb-.05, 'ply', .002)
a = X0+.32; box(a, a+.38, .290, .47, zb-.36, zb-.07, 'black', .008, 2); box(a+.02, a+.36, .310, .450, zb-.073, zb-.066, 'sienci', .004); louvre(a+.26, .38, zb-.065, .14, .08, 4); label('volt', a+.09, .40, zb-.0645, .06, .06); button(a+.09, .335, zb-.068, 'lampGreen', .008)
for k in range(4): tube([(a+.08+k*.05, .465, zb-.34), (a+.08+k*.04, .56, zb-.40), (a+.05+k*.03, s.ry-.17, za+.13), (a+.04+k*.03, s.ry-.10, za+.028)], .006, 'cable', 8, .06, 0, True)
b = (X0+X1)/2+.30; box(b, b+.42, .291, .305, zb-.40, zb-.08, 'plasticGrey', .004); [box(b, b+.42, .30, .42, *z, 'plasticGrey', .004) for z in ((zb-.40, zb-.390), (zb-.09, zb-.08))]; [box(*x, .30, .42, zb-.40, zb-.08, 'plasticGrey', .004) for x in ((b, b+.010), (b+.41, b+.42))]
for k in range(5): box(b+.05+k*.07, b+.085+k*.07, .303, .44+.02*(k % 2), zb-.30, zb-.27, 'steel', .003)
s.chain_x(-s.D/2+.045, s.ry-.10, X0+.02, X0+(X1-X0)*.56); [box(x-.012, x+.012, s.ry-.125, s.ry-.105, -s.D/2+.01, Z0+.02, 'steel', .002, fine=False) for x in (X0+.10, X0+(X1-X0)*.5)]
# --- the gantry: a closed low beam between two green plates
g = s.gx; by = s.cy-.075; h = .15
with part('gantry'):
    for z, o in ((za, -1), (zb, 1)):
        for q in (-.10, .10): box(g+q-.036, g+q+.036, s.ry-.012, s.ry+.022, z-.026, z+.026, 'dark', .004)
        prism([(g-.155, s.ry+.020), (g+.155, s.ry+.020), (g+.155, s.ry+.10), (g+.085, by-.06), (g+.085, by+h+.02), (g-.085, by+h+.02), (g-.085, by-.06), (g-.155, s.ry+.10)], z-.008, z+.008, 'sienci', 'z', .004, 1, False)
        prism([(g-.05, s.ry+.16), (g+.05, s.ry+.16), (g+.035, by-.10), (g-.035, by-.10)], *sorted((z+o*.0075, z+o*.0092)), 'black', 'z', .002, 1, False); screws([(g+a, by+b) for a in (-.05, .05) for b in (.03, .12)], z+.0085); screws([(g+a, s.ry+.045) for a in (-.13, -.07, .07, .13)], z+.0085)
        s.motor(g, s.ry+.045, z-o*.052, .029, .078, 'y', 'black'); cyl((g, s.ry-.054, z+o*.040), (g, s.ry+.022, z+o*.040), .012, 'steel', seg=14); box(g-.036, g+.036, s.ry+.022, s.ry+.046, *sorted((z-o*.085, z+o*.055)), 'black', .002)
    box(g-.060, g+.055, by, by+h, za+.004, zb-.004, 'black', .008, 2, False); s.beam_rails(by, h, g+.055, za+.03, zb-.03); s.chain_z(g-.010, by+h+.004, za+.02, zb-.02); box(g-.050, g+.030, by+h-.004, by+h+.002, za+.01, zb-.01, 'black', .001, fine=False); quad(g-.0612, by+h/2, s.z0+.38, .44, .11, 'label:name-altmill', '-x')
box(X1-.10, X1-.05, .60, s.ry-.145, zb-.020, zb+.020, 'black', .003)   # (what the screen's arm hangs on)
s.carriage(by, h, g+.060, 'sienci'); s.spindle(.040, False); s.bit(); s.shoe(.085); s.pendant(mat='black', keys=False); save('altmill')
