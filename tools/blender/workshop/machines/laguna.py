# Laguna SmartShop II: a closed steel cabinet for a base, an HSD spindle, 8 tools in a rack at the table's end, a vacuum table; about 90 x 160 in over
# all (dealers' listings in search results). White panels, black gantry; every smaller shape and the colours est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from routerlib import *
s = Router('laguna'); X0, X1, Z0, Z1 = s.X0, s.X1, s.Z0, s.Z1; bt = s.by-.030; za, zb = Z0+.055, Z1-.055; K = 'white'
# --- the cabinet: a black kick, white sheet panels with seams, doors with latches, air slots; the side beams on top of it
box(X0+.06, X1-.12, .05, .15, Z0+.05, Z1-.05, 'black', .004); [s.stand_foot(X0+.14+(X1-X0-.36)*i/4, z, .055) for i in range(5) for z in (za, zb)]
box(X0+.02, X1-.08, .148, bt+.002, Z0+.025, Z1-.025, K, .010, 2)
P = 6
for z, o, f in ((Z1-.025, 1, 'z'), (Z0+.025, -1, '-z')):
    w = (X1-X0-.16)/P
    for i in range(P):
        a = X0+.05+w*i; box(a+.006, a+w-.006, .165, .735, *sorted((z-o*.002, z+o*.007)), K, .004, 1, False)
        if o > 0:
            if i in (1, 4): box(a+w-.075, a+w-.045, .42, .52, z+.006, z+.014, 'black', .004, fine=False); [box(a+.004, a+.022, y-.03, y+.03, z+.005, z+.014, 'steel', .003) for y in (.24, .66)]
            else: louvre(a+w/2, .28, z+.0065, w*.55, .12, 6)
            if i == 1: label('volt', a+w*.35, .60, z+.0075, .10, .10); label('plate', a+w*.62, .60, z+.0075, .15, .08)
for z, o in ((za, -1), (zb, 1)):
    box(X0, X1, s.ry-.200, s.ry-.032, z-.050, z+.050, 'anthracite', .010, 2, False); s.rail(z, s.ry-.032, .10, o, 'castIron'); box(X0+.10, X1-.10, s.ry-.125, s.ry-.105, *sorted((z+o*.049, z+o*.0515)), 'red', .001, fine=False)
    for x, q in ((X0, -1), (X1, 1)): box(*sorted((x-q*.004, x+q*.006)), s.ry-.196, s.ry-.036, z-.046, z+.046, 'black', .003, fine=False)
s.bed(True); s.rack(8, 'anthracite')
# --- four zone switches and a vacuum gauge on the near side, the cable chain behind
q = X0+.05+(X1-X0-.16)/P*2.5; box(q-.17, q+.17, .47, .63, Z1-.020, Z1-.006, 'black', .004)
for i in range(4): button(q-.12+i*.06, .55, Z1-.008, 'lampGreen' if i < 2 else 'grey', .009)
cyl((q+.12, .55, Z1-.010), (q+.12, .55, Z1+.006), .034, 'steel', seg=24, fine=False); label('dial', q+.12, .55, Z1+.0068, .058, .058)
s.chain_x(-s.D/2+.045, s.ry-.10, X0+.02, X0+(X1-X0)*.56); [box(x-.012, x+.012, s.ry-.125, s.ry-.105, -s.D/2+.01, za-.045, 'steel', .002, fine=False) for x in (X0+.10, X0+1.0, X0+(X1-X0)*.53)]
# --- the gantry: black cast uprights leaning in, a deep beam under a white cover with a red line
g = s.gx; h = .22; by = s.cy-.10; T = s.gt-.13
with part('gantry'):
    for z, o in ((za, -1), (zb, 1)):
        for d in (-.16, .16): box(g+d-.045, g+d+.045, s.ry-.012, s.ry+.024, z-.032, z+.032, 'dark', .004)
        prism([(g-.21, s.ry+.022), (g+.21, s.ry+.022), (g+.20, s.ry+.12), (g+.085, by-.14), (g+.085, by+h), (g-.115, by+h), (g-.115, by-.14), (g-.20, s.ry+.12)], z-.036, z+.036, 'anthracite', 'z', .010, 2, False)
        box(g-.10, g+.07, s.ry+.16, by-.02, *sorted((z+o*.034, z+o*.044)), K, .008, 2, False); cyl((g, s.ry-.054, z+o*.050), (g, s.ry+.050, z+o*.050), .014, 'steel', seg=14); box(g-.05, g+.05, s.ry+.045, s.ry+.125, *sorted((z+o*.030, z+o*.075)), 'black', .006)
    box(g-.105, g+.085, by, by+h, za+.034, zb-.034, 'black', .008, 2, False); s.beam_rails(by, h, g+.085, za+.045, zb-.045)
    box(g-.128, g-.100, by-.01, by+h+.004, za+.05, zb-.05, K, .010, 2, False); box(g-.1295, g-.127, by+.012, by+.024, za+.07, zb-.07, 'red', 0, fine=False); s.chain_z(g-.030, by+h+.004, za+.06, zb-.06); s.gantry_dress(by, h, g-.105, g+.085, za, zb, .036, K); quad(g-.1292, by+h*.58, s.z0+.45, .60, .15, 'label:name-smart', '-x')
s.carriage(by, h, g+.090, 'black', K); s.spindle(); s.bit(); s.shoe(.10); s.pendant(mat='black'); save('laguna')
