# Avid CNC PRO4896: a kit router of T-slot extrusion on bolted steel legs. Work area 1260 x 2508 x 203..304 mm and extended gantry (avidcnc.com, from
# search results), 3.66 x 2.03 x 2.03 m over all (a dealer's listing). Rack and pinion, motors and all smaller shapes and colours est.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from routerlib import *
def avid(key, name, legs, braced):
    s = Router(key); X0, X1, Z0, Z1 = s.X0, s.X1, s.Z0, s.Z1; bt = s.by-.030
    def ext(x0, x1, y0, y1, z0, z1, axis, n=2):
        """An aluminium profile: a slot line or more along each side that shows."""
        box(x0, x1, y0, y1, z0, z1, 'alu', .003, fine=False)
        for i in range(n):
            f = (i+.5)/n
            if axis == 'x':
                y = y0+(y1-y0)*f
                for z in (z0, z1): box(x0+.002, x1-.002, y-.004, y+.004, z-.0008, z+.0008, 'black', 0, fine=True)
            else:
                y = y0+(y1-y0)*f
                for x in (x0, x1): box(x-.0008, x+.0008, y-.004, y+.004, z0+.002, z1-.002, 'black', 0, fine=True)
    # --- the frame: two deep side profiles, cross profiles under the bed, the legs of folded steel with gussets
    for z, o in ((Z0+.04, -1), (Z1-.04, 1)):
        ext(X0, X1, s.ry-.185, s.ry-.032, z-.040, z+.040, 'x', 4); s.rail(z, s.ry-.032, .08, o)
        for x in (X0, X1): box(x-.004, x+.004, s.ry-.183, s.ry-.034, z-.038, z+.038, 'black', .002)
    n = 9 if braced else 7
    for i in range(n): x = X0+.10+(X1-X0-.20)*i/(n-1); ext(x-.020, x+.020, bt-.080, bt, Z0+.078, Z1-.078, 'z', 2)
    for i in range(legs):
        x = X0+.12+(X1-X0-.24)*i/(legs-1)
        for z, o in ((Z0+.045, -1), (Z1-.045, 1)):
            box(x-.045, x+.045, .05, s.ry-.184, z-.004, z+.004, 'black', .002); box(x-.045, x-.037, .05, s.ry-.184, z-.040, z+.040, 'black', .002); box(x+.037, x+.045, .05, s.ry-.184, z-.040, z+.040, 'black', .002)
            box(x-.045, x+.045, .046, .054, z-.040, z+.040, 'black', .002); s.stand_foot(x, z, .06)
            prism([(x-.12, s.ry-.186), (x+.12, s.ry-.186), (x+.045, s.ry-.33), (x-.045, s.ry-.33)], z-o*.0-.005 if o > 0 else z-.005, z+.005, 'black', 'z', .002, 1, False)
            screws([(x+a, s.ry-.21) for a in (-.08, 0, .08)], z+o*.0052 if o > 0 else z+.0052)
        box(x-.030, x+.030, .20, .26, Z0+.045, Z1-.045, 'black', .003); box(x-.030, x+.030, s.ry-.255, s.ry-.185, Z0+.045, Z1-.045, 'black', .003)
    for z in (Z0+.045, Z1-.045): box(X0+.09, X1-.09, .205, .255, z-.018, z+.018, 'black', .003)
    if braced:   # (the big one: diagonal braces along its sides)
        for z in (Z0+.045, Z1-.045):
            for i in range(legs-1):
                a = X0+.12+(X1-X0-.24)*i/(legs-1); b = X0+.12+(X1-X0-.24)*(i+1)/(legs-1); f = i % 2; cyl((a, .25 if f else .58, z), (b, .58 if f else .25, z), .014, 'black', seg=10, fine=False)
    s.bed(False, 7 if braced else 5)
    # --- the control box, plug and play, on a shelf at the far end; the leads up the leg; the cable chain behind
    a, b = X0+.12, X0+.62; box(a-.02, b+.02, .255, .270, Z0+.07, Z0+.52, 'steel', .003); box(a, b, .268, .70, Z0+.09, Z0+.48, 'anthracite', .008, 2)
    box(a+.012, b-.012, .285, .685, Z0+.478, Z0+.486, 'black', .004); label('volt', a+.09, .60, Z0+.4875, .08, .08); label('plate', b-.10, .60, Z0+.4875, .13, .08); louvre((a+b)/2, .36, Z0+.486, .30, .10, 5)
    handle(b-.05, .48, Z0+.486, .12); cbox(a+.09, .47, Z0+.492, .05, .05, .014, 'yellow', .002); cyl((a+.09, .47, Z0+.498), (a+.09, .47, Z0+.520), .016, 'red', seg=16)
    for k in range(5): tube([(a+.08+k*.05, .69, Z0+.14), (a+.08+k*.05, .76, Z0+.10), (a+.10+k*.03, s.ry-.10, Z0+.0-.012)], .007, 'cable', 8, .04, 0, True)
    s.chain_x(-s.D/2+.045, s.ry-.10, X0+.02, X0+(X1-X0)*.56); [box(x-.012, x+.012, s.ry-.125, s.ry-.105, -s.D/2+.01, Z0+.01, 'steel', .002, fine=False) for x in (X0+.10, X0+.9, X0+(X1-X0)*.53)]
    # --- the gantry: tall black plates on wheeled carriages, a double profile beam with rails and a rack, the leads' chain on top
    g = s.gx; top = s.gt; zi0, zi1 = Z0+.04, Z1-.04; by = s.cy-.085
    with part('gantry'):
        for z, o in ((zi0, -1), (zi1, 1)):
            for q in (-.13, .13): box(g+q-.040, g+q+.040, s.ry-.012, s.ry+.022, z-.028, z+.028, 'dark', .004)
            box(g-.19, g+.19, s.ry+.020, s.ry+.034, z-.05, z+.05, 'black', .003)
            prism([(g-.19, s.ry+.03), (g+.19, s.ry+.03), (g+.19, s.ry+.12), (g+.075, by+.0), (g+.075, by+.19), (g-.085, by+.19), (g-.085, by), (g-.19, s.ry+.12)], z-.007, z+.007, 'black', 'z', .003, 1, False)
            screws([(g+a, by+b) for a in (-.055, .045) for b in (.04, .15)], z+.0072); s.motor(g-.13, s.ry+.03, z+(.0 if o < 0 else -.0)-o*.055, .043, .12, 'y', 'black'); cyl((g-.13, s.ry-.055, z+o*.046), (g-.13, s.ry+.022, z+o*.046), .012, 'steel', seg=14)
            box(g-.165, g-.095, s.ry+.022, s.ry+.032, *sorted((z-o*.10, z+o*.060)), 'black', .002)
        ext(g-.070, g+.055, by, by+.19, zi0-.0, zi1+.0, 'z', 4)
        for y in (by+.025, by+.165): box(g+.054, g+.074, y-.010, y+.010, zi0+.03, zi1-.03, 'groundSteel', .002, fine=False)
        box(g+.054, g+.070, by+.085, by+.105, zi0+.03, zi1-.03, 'castIron', .002, fine=False)
        s.chain_z(g-.015, by+.195, zi0+.02, zi1-.02); quad(g-.0712, by+.095, s.z0+.45, .56, .14, 'label:name-'+name, '-x')
    with part('carriage'):
        c = s.cx; box(c-.004, c+.012, by-.02, by+.225, s.cz-.115, s.cz+.115, 'black', .004, 2)
        for y in (by+.025, by+.165):
            for z in (-.08, .08): box(g+.060, c-.002, y-.022, y+.022, s.cz+z-.026, s.cz+z+.026, 'dark', .003)
        s.motor(c-.010+.05, by+.222, s.cz-.06, .036, .10, 'y', 'black')
        for z in (-.055, .055): box(c+.010, c+.026, by-.06, by+.215, s.cz+z-.009, s.cz+z+.009, 'groundSteel', .002, fine=False)
    with part('zSlide'):
        x, z = s.sx, s.sz; c = s.cx; y0, y1 = s.sy0+.05, max(s.sy1+.05, by+.05)
        box(c+.024, c+.040, y0-.02, max(y1, s.cy+.02), z-.085, z+.085, 'alu', .003)
        for y in (y0+.03, s.sy1-.06): box(c+.038, x+.02, y-.022, y+.022, z-.062, z+.062, 'alu', .004); cyl((x, y-.020, z), (x, y+.020, z), .066, 'alu', seg=28, bev=.003, fine=False)
        cyl((x, s.sy1-.002, z), (x, s.sy1+.018, z), .050, 'black', seg=26, bev=.004, fine=False); box(x-.03, x+.03, s.sy1+.012, s.sy1+.052, z-.03, z+.03, 'black', .005)
        tube([(x, s.sy1+.045, z+.02), (x+.01, s.sy1+.14, z+.05), (c+.01, s.sy1+.20, z+.09)], .009, 'cable', 8, .03); lathe([(.018, -.035), (.026, -.030), (.030, -.008), (.030, .004)], x, z, 'steel', s.sy0, 20, False)
    with part('spindle'): cyl((s.sx, s.sy0, s.sz), (s.sx, s.sy1, s.sz), .054, 'steel', seg=32, bev=.004); [cyl((s.sx, y, s.sz), (s.sx, y+.004, s.sz), .0548, 'dark', seg=32, fine=True) for y in (s.sy0+.02, s.sy1-.025)]
    s.bit(); s.shoe(); s.pendant(); save(key)
if __name__ == '__main__': avid('avid4896', 'pro48', 3, False)
