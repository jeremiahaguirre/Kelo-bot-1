# What the farm machines share (CC0, own work), on look.py: a tractor tyre with its slanting bars on a dished rim.
from look import *
def ag_wheel(r, w, rr, n=18, seg=26, rim='rim_cream', side=1, nuts=8, dish=.35, hub='steel', bar=.05, plain=False):
    """Tyre r by w with n bars a side in a V, on a rim rr whose dish lies `dish` of the half width out of the middle; its face to `side`; plain: straight bars and no holes."""
    with at(mirror=side < 0):
        h = w/2; k = r - rr; R = r - bar
        lathe([(rr*.98, -h*.80), (rr + k*.35, -h), (R - k*.10, -h*.97), (R, -h*.80), (R, h*.80), (R - k*.10, h*.97), (rr + k*.35, h), (rr*.98, h*.80)], 'tyre', seg=seg, ring=True)
        for s in (-1, 1):
            for i in range(n):
                a = 2*math.pi*(i + .5*(s > 0))/n; e = 2*math.pi/n; t = e*.17; p = lambda q, b, z: (q*math.cos(b), q*math.sin(b), z)
                loft([[p(R-.02-k*.05, a-t, s*h*.99), p(R-.02-k*.05, a+t, s*h*.99), p(r-k*.07, a+t*.8, s*h*.96), p(r-k*.07, a-t*.8, s*h*.96)], *([] if plain else [[p(R-.01, a+e*.45-t, s*h*.55), p(R-.01, a+e*.45+t, s*h*.55), p(r, a+e*.45+t*.8, s*h*.55), p(r, a+e*.45-t*.8, s*h*.55)]]), [p(R-.01, a+e*.85-t, -s*h*.02), p(R-.01, a+e*.85+t, -s*h*.02), p(r, a+e*.85+t*.8, -s*h*.02), p(r, a+e*.85-t*.8, -s*h*.02)]], 'tyre')
        f = h*dish
        lathe([(0, -h*.55), (rr*.93, -h*.55), (rr*.96, -h*.84), (rr*1.03, -h*.86), (rr*1.03, h*.86), (rr*.96, h*.84), (rr*.90, h*.60), (rr*.86, f+.02), (rr*.62, f), (rr*.40, f+.05), (0, f+.05)], rim, seg=16 if plain else 20, cap=False)
        lathe([(rr*.30, f+.045), (rr*.27, f+.11), (rr*.17, f+.13), (0, f+.13)], hub, seg=14, cap=False); ring(rr*.35, nuts, max(.010, rr*.032), hub, f+.05, .022)
        for i in range(0 if plain else 6): a = 2*math.pi*(i+.5)/6; lathe([(rr*.075, f+.012), (0, f+.012)], 'bit_black', x=rr*.74*math.cos(a), y=rr*.74*math.sin(a), seg=8, cap=False)
