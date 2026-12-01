# LA expansion layout plan render (north up, legend, scale bar). Made-up shop names; no real brands.
from PIL import Image, ImageDraw, ImageFont
import sys
out = sys.argv[1]
W, H = 1600, 1250
X0, X1, Z0, Z1 = -400, 400, -330, 300
sx = lambda x: (x - X0) / (X1 - X0) * W
sz = lambda z: (z - Z0) / (Z1 - Z0) * H
im = Image.new('RGB', (W, H), (236, 230, 214)); d = ImageDraw.Draw(im)
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
def rect(x0, z0, x1, z1, fill, outline=(60, 60, 60), label=None, f=None, w=2):
    d.rectangle([sx(x0), sz(z0), sx(x1), sz(z1)], fill=fill, outline=outline, width=w)
    if label: d.multiline_text((sx(x0) + 4, sz(z0) + 3), label, fill=(20, 20, 20), font=f or FB)
def poly(pts, fill, outline=None, w=2): d.polygon([(sx(x), sz(z)) for x, z in pts], fill=fill, outline=outline, width=w)
def line(pts, col, w): d.line([(sx(x), sz(z)) for x, z in pts], fill=col, width=w, joint='curve')
def text(x, z, s, f=None, col=(20, 20, 20)): d.multiline_text((sx(x), sz(z)), s, fill=col, font=f or F)
def palms(pts):
    for x, z in pts: d.ellipse([sx(x) - 4, sz(z) - 4, sx(x) + 4, sz(z) + 4], fill=(70, 130, 70))
# ocean west, beach, hills north
poly([(-400, -330), (-300, -330), (-290, 300), (-400, 300)], (130, 185, 220), (90, 140, 170)); text(-395, 60, 'PACIFIC\nOCEAN', FB, (30, 70, 110))
poly([(-300, -330), (-262, -330), (-255, 300), (-290, 300)], (240, 222, 170))
poly([(-262, -330), (400, -330), (400, -210), (250, -190), (60, -230), (-120, -200), (-262, -215)], (176, 160, 130))
text(-20, -305, 'HOLLYWOOD HILLS', FB, (70, 55, 40))
rect(-40, -290, 80, -272, (250, 250, 250), (40, 40, 40), 'HOLLYWOOD sign (white letters on the hillside)', F)
# beach, pier, Ferris wheel
rect(-330, -15, -270, 5, (150, 120, 90), (80, 60, 40)); d.ellipse([sx(-325) - 14, sz(-5) - 14, sx(-325) + 14, sz(-5) + 14], outline=(200, 60, 60), width=3)
text(-262, -60, 'SANTA MONICA\nBEACH + PIER\n(Ferris wheel,\narcade, food\nstalls)', FB)
# boulevards (palm-lined)
blvds = [[(-262, -150), (400, -150)], [(-262, 30), (400, 30)], [(-262, 180), (400, 180)], [(-150, -200), (-150, 300)], [(100, -200), (100, 300)], [(260, -190), (260, 300)]]
for b in blvds:
    line(b, (90, 90, 90), 11); line(b, (230, 200, 70), 1)
for z in (-150, 30, 180): palms([(x, z - 9) for x in range(-250, 400, 26)] + [(x, z + 9) for x in range(-237, 400, 26)])
text(-240, -172, 'Sunset Boulevard (palm-lined)', F); text(-240, 10, 'Beachfront Boulevard', F); text(-240, 160, 'Ocean Avenue', F)
# Hollywood Blvd + Walk of Fame
rect(-120, -140, 240, -95, (245, 220, 200), (150, 90, 60), 'HOLLYWOOD BOULEVARD + WALK OF FAME (stars in the pavement, crowds)')
for x in range(-110, 235, 14): d.text((sx(x), sz(-112)), '*', fill=(200, 150, 40), font=FB)
# shops (made-up names)
shops = [(-120, -90, -40, -50, 'Sunset Threads\n(clothes, looks)'), (-30, -90, 50, -50, 'Bright Byte\n(gadgets)'), (60, -90, 140, -50, 'Casa Luz\n(decor)'), (150, -90, 240, -50, 'Star Lane\nSouvenirs')]
for x0, z0, x1, z1, n in shops: rect(x0, z0, x1, z1, (255, 238, 210), (140, 100, 60), n, F)
# studio lot
rect(-130, 45, 80, 165, (225, 225, 235), (70, 70, 120), 'STUDIO LOT\nsound stages 1-3, backlot street,\ncasting office, costume + make-up,\ncamera/lights store')
for i in range(3): rect(-120 + i * 62, 95, -68 + i * 62, 155, (200, 200, 215), (70, 70, 110), f'Stage {i + 1}', F)
# downtown + station + dealer
rect(115, 45, 245, 165, (210, 215, 225), (60, 70, 90), 'DOWNTOWN BLOCK\ntowers, plaza,\nbank, cafe')
rect(275, 45, 390, 165, (210, 200, 230), (90, 60, 140), 'LA STATION\n(the tunnel train\narrives here;\nplatform + hall)')
line([(330, 165), (330, 300)], (90, 60, 140), 6); d.rectangle([sx(318), sz(285), sx(342), sz(300)], fill=(40, 40, 40)); text(345, 270, 'tunnel portal\n(from home)', F, (90, 60, 140))
rect(115, 195, 245, 280, (230, 230, 210), (90, 90, 60), 'Pacific Motors\n(vehicle dealer)', F)
rect(-130, 195, 80, 280, (220, 235, 215), (80, 110, 80), 'PARK + crowds\n(street performers,\nfood trucks)', F)
rect(-250, 195, -160, 265, (240, 225, 200), (130, 100, 60), 'Beach shops\n(surf, ice cream)', F)
# legend and scale
lx, lz = -395, 200
text(lx + 3, lz - 5, 'Legend', FB)
for i, (c, n) in enumerate([((90, 90, 90), 'boulevard (2 lanes each way)'), ((70, 130, 70), 'palm'), ((90, 60, 140), 'rail (LA expansion)'), ((255, 238, 210), 'shop (made-up names)')]):
    d.rectangle([sx(lx + 3), sz(lz + 14 + i * 18), sx(lx + 15), sz(lz + 22 + i * 18)], fill=c); text(lx + 18, lz + 11 + i * 18, n)
bx = sx(-240); d.line([(bx, H - 20), (bx + sx(160) - sx(0), H - 20)], fill=(0, 0, 0), width=4); d.text((bx, H - 40), '0        100 m (160 units)', fill=(0, 0, 0), font=F)
ax, az = sx(370), sz(-300); d.polygon([(ax, az - 22), (ax - 10, az + 6), (ax + 10, az + 6)], fill=(20, 20, 20)); d.text((ax - 5, az + 8), 'N', fill=(20, 20, 20), font=FB)
text(X0 + 20, Z0 + 8, 'KELO-1 LA EXPANSION - layout plan (north up, compact real-LA districts; made-up shop names)', FB)
im.save(out)
