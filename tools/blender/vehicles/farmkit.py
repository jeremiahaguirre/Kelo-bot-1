# What the farm machines share (CC0, own work), on look.py: a tractor tyre with its slanting bars on a dished rim.
from look import *
def ag_wheel(r, w, rr, n=18, seg=26, rim='rim_cream', side=1, nuts=8, dish=.35, hub='steel', bar=.05, plain=False, straight=False):
    """Tyre r by w with n bars a side in a V, on a rim rr whose dish lies `dish` of the half width out of the middle; its face to `side`; straight: bars in one piece; plain: no holes either."""
    with at(mirror=side < 0):
        h = w/2; k = r - rr; R = r - bar
        lathe([(rr*.98, -h*.80), (rr + k*.35, -h), (R - k*.10, -h*.97), (R, -h*.80), (R, h*.80), (R - k*.10, h*.97), (rr + k*.35, h), (rr*.98, h*.80)], 'tyre', seg=seg, ring=True)
        for s in (-1, 1):
            for i in range(n):
                a = 2*math.pi*(i + .5*(s > 0))/n; e = 2*math.pi/n; t = e*.17; p = lambda q, b, z: (q*math.cos(b), q*math.sin(b), z)
                loft([[p(R-.02-k*.05, a-t, s*h*.99), p(R-.02-k*.05, a+t, s*h*.99), p(r-k*.07, a+t*.8, s*h*.96), p(r-k*.07, a-t*.8, s*h*.96)], *([] if plain or straight else [[p(R-.01, a+e*.45-t, s*h*.55), p(R-.01, a+e*.45+t, s*h*.55), p(r, a+e*.45+t*.8, s*h*.55), p(r, a+e*.45-t*.8, s*h*.55)]]), [p(R-.01, a+e*.85-t, -s*h*.02), p(R-.01, a+e*.85+t, -s*h*.02), p(r, a+e*.85+t*.8, -s*h*.02), p(r, a+e*.85-t*.8, -s*h*.02)]], 'tyre')
        f = h*dish
        lathe([(0, -h*.55), (rr*.93, -h*.55), (rr*.96, -h*.84), (rr*1.03, -h*.86), (rr*1.03, h*.86), (rr*.96, h*.84), (rr*.90, h*.60), (rr*.86, f+.02), (rr*.62, f), (rr*.40, f+.05), (0, f+.05)], rim, seg=16 if plain else 20, cap=False)
        lathe([(rr*.30, f+.045), (rr*.27, f+.11), (rr*.17, f+.13), (0, f+.13)], hub, seg=14, cap=False); ring(rr*.35, nuts, max(.010, rr*.032), hub, f+.05, .022)
        for i in range(0 if plain else 6): a = 2*math.pi*(i+.5)/6; lathe([(rr*.075, f+.012), (0, f+.012)], 'bit_black', x=rr*.74*math.cos(a), y=rr*.74*math.sin(a), seg=8, cap=False)
def arc_fender(cx, cy, r, a0, a1, z0, z1, m, n=12, lip=.055, t=.022, brace=None):
    """A mudguard round a wheel from a0 to a1 degrees, z0 its inner edge, a lip turned down at the outer one; brace: arms in to that z."""
    f = lambda a: [(cx + q*math.cos(a), cy + q*math.sin(a), z) for q, z in ((r, z0), (r+t, z0), (r+t, z1-.012), (r+t-.012, z1), (r-lip, z1), (r-lip, z1-.012), (r, z1-.016))]
    loft([f(math.radians(a0 + (a1-a0)*i/n)) for i in range(n+1)], m)
def linkage(x0, x1, y_low, z0, z1, y_top, m='frame_dark'):
    """The three-point linkage behind: two lower links with ball ends, lift arms and rods over them, the top link in its bracket."""
    for s in both():
        loft([[(x, y-.040, z-.016), (x, y-.040, z+.016), (x, y+.040, z+.016), (x, y+.040, z-.016)] for x, y, z in ((x0, y_low+.10, z0), ((x0+x1)/2, y_low+.04, (z0+z1)/2), (x1+.05, y_low, z1))], m); cyl((x1+.05, y_low, z1-.030), (x1+.05, y_low, z1+.030), .050, 'steel', seg=10); cyl((x0+.02, y_low+.10, z0-.04), (x0+.02, y_low+.10, z0+.04), .035, 'steel', seg=8)
        h = y_top + .16; loft([[(x, y-.03, z0-.022), (x, y-.03, z0+.022), (x, y+.03, z0+.022), (x, y+.03, z0-.022)] for x, y in ((x0+.08, h), ((x0+x1)/2, h+.03))], m); cyl(((x0+x1)/2, h+.02, z0), ((x0+x1)/2, y_low+.04, (z0+z1)/2), .018, 'steel', seg=8); cyl(((x0+x1)/2, (h+y_low)/2-.07, (3*z0+z1)/4), ((x0+x1)/2, (h+y_low)/2+.09, (3*z0+z1)/4), .030, m, seg=8)
    cyl((x0+.02, y_top, 0), (x1+.10, y_top-.10, 0), .020, 'steel', seg=8); cyl(((x0*2+x1)/3, y_top-.033, 0), ((x0+x1*2)/3, y_top-.066, 0), .032, m, seg=10); cyl((x1+.10, y_top-.10, -.03), (x1+.10, y_top-.10, .03), .038, 'steel', seg=10); box(x0-.03, x0+.06, y_top-.06, y_top+.06, -.05, .05, m, 0)
