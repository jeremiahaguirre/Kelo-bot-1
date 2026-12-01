# Simple mood sketches for the LA expansion (PIL only, made-up names).
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import sys, random, math
W, H = 1200, 675
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
FS = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
def sky(top, bot):
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        t = min(1, y / (H * 0.62)); d.line([(0, y), (W, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    return im, d
def palm(d, x, base, h, col=(40, 60, 45)):
    d.line([(x, base), (x + h * 0.08, base - h)], fill=(90, 70, 50), width=max(3, int(h / 28)))
    tx, ty = x + h * 0.08, base - h
    for a in range(0, 360, 40):
        r = math.radians(a); ex, ey = tx + math.cos(r) * h * 0.28, ty + abs(math.sin(r)) * h * 0.16 - h * 0.02
        d.line([(tx, ty), ((tx + ex) / 2, ty - h * 0.05), (ex, ey)], fill=col, width=max(2, int(h / 40)), joint='curve')
def person(d, x, y, s, col):
    d.ellipse([x - s * .22, y - s, x + s * .22, y - s * .56], fill=(200, 160, 130)); d.rounded_rectangle([x - s * .3, y - s * .58, x + s * .3, y], radius=int(s * .12), fill=col)
def kelo(d, x, y, s):
    d.rounded_rectangle([x - s * .35, y - s, x + s * .35, y - s * .35], radius=int(s * .1), fill=(225, 228, 232), outline=(60, 70, 80), width=2)
    d.rectangle([x - s * .22, y - s * .85, x + s * .22, y - s * .62], fill=(40, 170, 220))
    d.rounded_rectangle([x - s * .3, y - s * .35, x + s * .3, y], radius=int(s * .08), fill=(180, 185, 190), outline=(60, 70, 80), width=2)
def label(im, t):
    d = ImageDraw.Draw(im); d.rectangle([0, H - 44, W, H], fill=(15, 15, 20)); d.text((18, H - 37), t, fill=(240, 240, 240), font=FS)
random.seed(4)
cols = [(200, 70, 70), (60, 110, 190), (240, 200, 70), (70, 160, 110), (180, 90, 170), (230, 130, 60)]
# 1 station arrival
im, d = sky((120, 170, 225), (245, 215, 170))
d.polygon([(0, 250), (250, 150), (520, 210), (760, 130), (1200, 220), (1200, 400), (0, 400)], fill=(170, 150, 115))
d.text((600, 180), 'H O L L Y W O O D', fill=(250, 250, 250), font=FS)
d.rectangle([0, 400, W, H], fill=(150, 145, 140))
d.polygon([(0, 260), (W, 260), (W, 300), (0, 300)], fill=(235, 230, 220)); d.rectangle([0, 300, W, 312], fill=(90, 60, 140))
for x in range(40, W, 160): d.rectangle([x, 300, x + 14, 470], fill=(210, 205, 195))
d.text((470, 268), 'LA STATION', fill=(90, 60, 140), font=FB)
d.rounded_rectangle([-40, 380, 640, 520], radius=30, fill=(235, 235, 240), outline=(60, 60, 70), width=3)
for x in range(20, 620, 90): d.rectangle([x, 405, x + 60, 450], fill=(80, 120, 150))
d.rectangle([-40, 470, 640, 480], fill=(90, 60, 140))
d.polygon([(0, 540), (W, 540), (W, H), (0, H)], fill=(195, 190, 180)); d.line([(0, 540), (W, 540)], fill=(240, 210, 60), width=6)
for i in range(14): person(d, random.randint(680, 1180), random.randint(560, 620), random.randint(55, 80), random.choice(cols))
kelo(d, 600, 625, 110)
for x in (720, 1150): palm(d, x, 400, 170)
label(im, 'Concept 1: arriving at LA Station. The tunnel train pulls in; Kelo steps onto a busy platform, hills and sign behind.')
im.save('la-concept-station.png')
# 2 Hollywood Boulevard
im, d = sky((90, 150, 220), (250, 225, 190))
vx, vy = 600, 330
d.polygon([(0, H), (W, H), (vx + 40, vy), (vx - 40, vy)], fill=(70, 70, 75))
d.polygon([(0, H), (250, H), (vx - 40, vy), (vx - 60, vy)], fill=(205, 175, 160)); d.polygon([(W, H), (W - 250, H), (vx + 40, vy), (vx + 60, vy)], fill=(205, 175, 160))
for i in range(9):
    t = i / 9; y = vy + (H - vy) * (1 - t) ** 2 * 0.95; x = vx - 60 - (vx - 60 - 125) * (1 - t) ** 2
    d.text((x, y), '*', fill=(235, 190, 60), font=FB)
names = [('SUNSET THREADS', (200, 70, 80)), ('BRIGHT BYTE', (60, 140, 200)), ('CASA LUZ', (220, 160, 60)), ('STAR LANE', (150, 90, 180))]
for side in (-1, 1):
    for i in range(4):
        t0 = i / 4; t1 = (i + 1) / 4
        x0 = vx + side * (60 + (540 - 60) * (1 - t0) ** 1.6); x1 = vx + side * (60 + (540 - 60) * (1 - t1) ** 1.6)
        h0 = 40 + 380 * (1 - t0) ** 1.6; h1 = 40 + 380 * (1 - t1) ** 1.6
        y0 = vy + (H - 40 - vy) * (1 - t0) ** 1.6; y1 = vy + (H - 40 - vy) * (1 - t1) ** 1.6
        n, c = names[(0 if side < 0 else 1)] if i == 0 else names[0]
        d.polygon([(x0 + side * 200, y0), (x1 + side * 200, y1), (x1 + side * 200, y1 - h1), (x0 + side * 200, y0 - h0)], fill=(235, 220, 200), outline=(120, 100, 80))
        if False: d.text((min(x0, x1) + side * 200 + (10 if side > 0 else -150), y0 - h0 * 0.8), n, fill=c, font=FS)
for (x, y, n, c) in [(20, 300, 'SUNSET THREADS', (200, 70, 80)), (230, 410, 'CASA LUZ', (220, 160, 60)), (1000, 300, 'BRIGHT BYTE', (60, 140, 200)), (860, 410, 'STAR LANE', (150, 90, 180))]:
    tw = d.textlength(n, font=FS); d.rectangle([x - 6, y - 4, x + tw + 6, y + 22], fill=(30, 30, 35), outline=c, width=3); d.text((x, y), n, fill=c, font=FS)
for t in (0.0, 0.3, 0.55, 0.72):
    s = 1 - t
    for side in (-1, 1): palm(d, vx + side * (70 + 330 * s * s), vy + (H - vy) * s * s * 0.9, 40 + 230 * s * s)
for i in range(22):
    side = random.choice((-1, 1)); t = random.random() ** 0.7; s = 1 - t
    person(d, vx + side * (65 + 380 * s * s), vy + (H - 20 - vy) * s * s, 12 + 70 * s * s, random.choice(cols))
kelo(d, 610, 625, 120)
label(im, 'Concept 2: Hollywood Boulevard. Walk of Fame stars, palms, crowds, made-up shops (Sunset Threads, Bright Byte, Casa Luz, Star Lane).')
im.save('la-concept-boulevard.png')
# 3 pier at sunset
im, d = sky((70, 60, 120), (250, 150, 80))
d.ellipse([760, 280, 900, 420], fill=(255, 200, 110))
d.rectangle([0, 360, W, H], fill=(60, 80, 120))
for y in range(370, H, 9): d.line([(random.randint(600, 760), y), (random.randint(880, 1060), y)], fill=(230, 150, 90), width=2)
d.polygon([(0, 470), (430, 360), (470, 360), (180, H), (0, H)], fill=(230, 205, 160))
d.polygon([(380, 410), (1200, 330), (1200, 350), (380, 440)], fill=(110, 80, 60))
for x in range(400, 1200, 40):
    y = 440 - (x - 380) * 0.11; d.line([(x, y - 5), (x, y + 40)], fill=(70, 50, 40), width=3)
cx, cy, r = 980, 210, 110
d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(40, 30, 50), width=5)
for a in range(0, 360, 30):
    rr = math.radians(a); d.line([(cx, cy), (cx + math.cos(rr) * r, cy + math.sin(rr) * r)], fill=(40, 30, 50), width=2)
    d.ellipse([cx + math.cos(rr) * r - 8, cy + math.sin(rr) * r - 8, cx + math.cos(rr) * r + 8, cy + math.sin(rr) * r + 8], fill=random.choice(cols))
d.line([(cx, cy), (cx - 40, 345)], fill=(40, 30, 50), width=5); d.line([(cx, cy), (cx + 40, 336)], fill=(40, 30, 50), width=5)
d.rectangle([620, 335, 760, 385], fill=(60, 45, 60)); d.text((630, 345), 'ARCADE', fill=(255, 210, 90), font=FS)
for x in (90, 260): palm(d, x, 520, 260, (25, 25, 35))
for i in range(10): person(d, random.randint(450, 900), random.randint(395, 420), 28, (35, 30, 45))
kelo(d, 330, 615, 110)
label(im, 'Concept 3: Santa Monica pier at sunset. Ferris wheel, arcade, food stalls; warm low sun and long reflections on the water.')
im.save('la-concept-pier.png')
