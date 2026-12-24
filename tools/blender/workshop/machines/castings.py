# The GM-2-5AX's castings (js/gmcasting.js): a bronze ship propeller and a grey bar for the long parts, each as it comes from the foundry and as the
# mill leaves it, and the lifting eye they come with. Metres, lying on z up in the game's y, the origin at the bottom middle.
#   <form>_skin: what stays as cast (undersides, edges); <form>_raw: the cast top, <allowance> higher than <form>_cut, the milled top.
# raw and cut have the same faces, so the job uncovers one where it covers the other. Sizes est.: 1.75 m across, four blades of 0.4 m, hub 0.3 m.
#   blender -b -P tools/blender/workshop/machines/castings.py     (prints the volumes: js/workshopnorth.js weighs the propeller by it)
import os, sys, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from machinelib import *
from machinelib import _put
H, CUT, R, HUB, BORE = .227, .010, .875, .150, .042
vol = {}
def surf(name, mat, rows, close=False, flip=False):
    """Faces between rows of points."""
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rows]
    for a, b in zip(V, V[1:]):
        n = len(a)
        for i in range(n if close else n - 1):
            q = [a[i], a[(i+1) % n], b[(i+1) % n], b[i]]
            bm.faces.new(q[::-1] if flip else q)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    with part(name): _put(bm, mat, False)
rnd = random.Random(4); W = [(rnd.uniform(8, 30), rnd.uniform(8, 30), rnd.uniform(0, 6)) for _ in range(6)]
def sand(x, z): return .0011 * sum(math.sin(a*x + b*z + c) for a, b, c in W) / 2      # (a sand mould is never quite even: 1 mm)
def smooth(a, b, v): v = min(1, max(0, (v-a)/(b-a))); return v*v*(3-2*v)

# --- the propeller: blades by radius: half their width, their pitch, their thickness; hollow into the hub by a fillet
def halfw(s): t = (s-.10)/(R-.10); return (.112 + .138*math.sin(math.pi*min(1, t*.86)**.9)) * math.sqrt(max(0, 1 - max(0, (t-.62)/.38)**2.6))
def slope(s): return math.tan(math.radians(27 - 15*(s-.1)/(R-.1)))
def thick(s, e): return 1.27*((.062 - .036*(s-.1)/(R-.1)) * (1 - .78*abs(e)**2.4) + .012) + .05*(1 - smooth(.10, .24, s))
def blade(k):
    A = math.radians(45 + 90*k); NS, NT = 30, 16; top, cut, bot = [], [], []
    for i in range(NS+1):
        s = .10 + (R-.10)*i/NS; hw = max(.004, halfw(s)); T, U, B = [], [], []
        for j in range(NT+1):
            e = -1 + 2*j/NT; t = hw*e; sw = -.10*max(0, (s-.35)/(R-.35))**2; x, z = s*math.cos(A) - (t+sw)*math.sin(A), s*math.sin(A) + (t+sw)*math.cos(A)
            mid = H/2 + t*slope(s); th = thick(s, e)
            y = min(H-.004, mid + th/2); lo = max(.003, mid - th/2)
            T.append((x, y + sand(x, z), z)); U.append((x, y - CUT*min(1, th/.03), z)); B.append((x, lo + sand(z, x), z))
        top.append(T); cut.append(U); bot.append(B)
    surf('propeller_raw', 'bronzeCast', top); surf('propeller_cut', 'bronzeMilled', cut); surf('propeller_skin', 'bronzeCast', bot, flip=True)
    for j, f in ((0, True), (NT, False)): surf('propeller_skin', 'bronzeCast', [[r[j] for r in bot], [r[j] for r in cut]], flip=f); surf('propeller_raw', 'bronzeCast', [[r[j] for r in cut], [r[j] for r in top]], flip=f)
    surf('propeller_skin', 'bronzeCast', [bot[-1], cut[-1]], flip=True); surf('propeller_raw', 'bronzeCast', [cut[-1], top[-1]], flip=True)
    vol['propeller'] = vol.get('propeller', 0) + sum(2*halfw(.10+(R-.10)*(i+.5)/NS)*(R-.10)/NS*sum(thick(.10+(R-.10)*(i+.5)/NS, -1+2*(j+.5)/40) for j in range(40))/40 for i in range(NS) if .10+(R-.10)*(i+.5)/NS > HUB)
for k in range(4): blade(k)
def rings(name, mat, prof, seg=72, flip=False): surf(name, mat, [[(r*math.cos(2*math.pi*i/seg), y, r*math.sin(2*math.pi*i/seg)) for i in range(seg)] for r, y in prof], True, flip)
rings('propeller_raw', 'bronzeCast', [(BORE, H-CUT), (BORE, H-.002), (BORE+.004, H), (.07, H), (.09, H), (.11, H), (HUB-.02, H), (HUB-.007, H-.003), (HUB-.001, H-CUT)], flip=False)
rings('propeller_cut', 'bronzeMilled', [(BORE, H-CUT), (.06, H-CUT), (.08, H-CUT), (.10, H-CUT), (.12, H-CUT), (HUB-.001, H-CUT)])
rings('propeller_skin', 'bronzeCast', [(HUB-.001, H-CUT), (HUB+.004, H*.6), (HUB+.008, H*.3), (HUB+.004, .012), (HUB-.008, 0), (BORE, 0), (BORE, H-CUT)])
vol['propeller'] += math.pi*(HUB**2-BORE**2)*H

# --- the bar: a long casting with ribs' pads for spars, beams and housings; lies across the table
BW, BL = .17, .677
def bar():
    NX, NZ = 14, 54
    def pt(i, j, y, r=.0):
        x = -BW + 2*BW*i/NX; z = -BL + 2*BL*j/NZ; return (x, y, z)
    keep = lambda i, j: math.hypot(-BW+2*BW*(i+.5)/NX, -BL+2*BL*(j+.5)/NZ) > BORE+.012
    def y0(i, j): x = -BW+2*BW*i/NX; e = min(1, (BW-abs(x))/.012, (BL-abs(-BL+2*BL*j/NZ))/.012); return H - .006*(1-e)
    for name, mat, f in (('bar_raw', 'ironCast', lambda i, j: y0(i, j) + (sand(i*.03, j*.03) if 0 < i < NX and 0 < j < NZ else 0) - .002), ('bar_cut', 'ironMilled', lambda i, j: H-CUT)):
        bm = bmesh.new(); V = [[bm.verts.new(pt(i, j, f(i, j))) for j in range(NZ+1)] for i in range(NX+1)]
        for i in range(NX):
            for j in range(NZ):
                if keep(i, j): bm.faces.new((V[i][j], V[i][j+1], V[i+1][j+1], V[i+1][j]))
        bmesh.ops.triangulate(bm, faces=list(bm.faces))
        with part(name): _put(bm, mat, False)
    P = lambda y, g: [(-BW-g, y, -BL-g), (-BW-g, y, BL+g), (BW+g, y, BL+g), (BW+g, y, -BL-g)]
    def ring(y, g, n=20):
        c = P(y, g); return [tuple(c[k][a] + (c[(k+1) % 4][a]-c[k][a])*i/n for a in range(3)) for k in range(4) for i in range(n)]
    surf('bar_raw', 'ironCast', [ring(H-CUT, 0), ring(H-.008, 0)], True, True)
    surf('bar_skin', 'ironCast', [ring(H-CUT, 0), ring(H*.55, .004), ring(H*.5, .012), ring(H*.45, .004), ring(.012, 0), ring(0, -.010)], True, True)      # (its parting line half way up)
    with part('bar_skin'): box(-BW+.012, BW-.012, 0, .004, -BL+.012, BL-.012, 'ironCast', 0, fine=False)
    # the hole for the eye, bored
    n = 28; c = [(math.cos(2*math.pi*i/n), math.sin(2*math.pi*i/n)) for i in range(n)]
    surf('bar_skin', 'ironMilled', [[(q*.085, H-CUT+.0005, r*.085) for q, r in c], [(q*BORE, H-CUT+.0005, r*BORE) for q, r in c], [(q*BORE, .02, r*BORE) for q, r in c]], True, True)
bar()

# --- the lifting eye: a forged ring on a shank with a collar, its origin where the collar sits on the metal (the shank goes into the hole)
with part('eye'):
    lathe([(.030, -.120), (.034, -.112), (.034, -.002), (.075, -.002), (.075, .014), (.040, .020), (.026, .034), (.026, .050)], 0, 0, 'yellow', 0, 28, False)
    tube([(.052*math.cos(a), .092+.052*math.sin(a), 0) for a in [i*math.pi/14 - math.pi/2 for i in range(29)]], .016, 'yellow', 12, .02, fine=False)
print('VOLUME', {k: round(v, 4) for k, v in vol.items()}, 'propeller kg', round(vol['propeller']*7600))
save('castings')
