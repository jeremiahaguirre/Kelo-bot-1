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
def linkage(tx, ty, px, py, long, zp, hx, m='frame_dark', zb=.4825):
    """The three-point linkage behind, its parts on pivots of their own (js/farmhitch.js moves them): ctl_link_low, the two lower links from (px, py, +-zp) to
    their balls `long` behind it, +-zb apart (the pins of every tool: farmtoolkit.py); ctl_link_lift, the lift arms over them; ctl_link_rod, the rods between;
    ctl_link_top, the top link from its bracket (tx, ty), drawn as long as from there to the mast's pin at the hitch hx, its turnbuckle's handle out to the left, where he takes it (FARM_GRIPS.link)."""
    ly = ty + .12; a = long*.5
    with same(steel=m):
        box(tx-.03, tx+.06, ty-.07, ly+.05, -.05, .05, m, 0); cyl((px-long*.12, ly, -zp-.05), (px-long*.12, ly, zp+.05), .040, m, seg=10)
        for s in both(): box(px-.05, px+.09, py-.07, py+.08, zp-.045, zp+.030, m, .008)
        with on(empty('ctl_link_low', (px, py, 0))):
            for s in both():
                loft([[(x, y-h, z-.016), (x, y-h, z+.016), (x, y+h, z+.016), (x, y+h, z-.016)] for x, y, z, h in ((.02, 0, zp, .035), (-long*.5, .01, (zp+zb)/2, .050), (-long+.03, 0, zb, .036))], m)
                cyl((-long, 0, zb-.030), (-long, 0, zb+.030), .055, 'steel', seg=12); cyl((0, 0, zp-.04), (0, 0, zp+.04), .032, 'steel', seg=8)
        with on(empty('ctl_link_lift', (px-long*.12, ly, 0))):
            for s in both(): loft([[(x, -.034*k, zp-.02), (x, -.034*k, zp+.02), (x, .034*k, zp+.02), (x, .034*k, zp-.02)] for x, k in ((.05, 1.5), (-a*.7, 1), (-long*.38-.03, .8))], m)
        with on(empty('ctl_link_rod', (px-long*.5, py, 0))):
            h = ly - py; z = (zp+zb)/2
            for s in both(): cyl((0, 0, z), (0, h, zp), .016, 'steel', seg=8); cyl((0, h*.35, z), (0, h*.66, zp), .030, m, seg=8); cyl((0, 0, z-.03), (0, 0, z+.03), .028, 'steel', seg=8); cyl((0, h, zp-.03), (0, h, zp+.03), .026, 'steel', seg=8)
        d = math.hypot(tx - hx, .15)
        with on(empty('ctl_link_top', (tx, ty, 0))):
            cyl((0, 0, 0), (-d, 0, 0), .019, 'steel', seg=8); cyl((-d*.27, 0, 0), (-d*.73, 0, 0), .032, m, seg=10); rail([(-d*.5, 0, -.02), (-d*.5, -.02, -.09), (-d*.5, -.055, -.21)], .008, 'steel', .03); cyl((-d*.5, -.040, -.155), (-d*.5, -.058, -.222), .013, m, seg=8); cyl((-d*.5-.022, 0, 0), (-d*.5+.022, 0, 0), .040, m, seg=6)
            for x in (0, -d): cyl((x, 0, -.028), (x, 0, .028), .040, 'steel', seg=10)
