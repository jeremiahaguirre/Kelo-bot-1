# Sheet 2 of the penthouse for Jeremiah (every room, the way up, the pad): python3 sheet2.py; pictures in $TMPDIR/s3 by rooms.py and views.py (DPR=2), the drawing as $TMPDIR/A401.jpg
from PIL import Image, ImageDraw, ImageFont
import os
S = os.environ['TMPDIR'] + '/'; W, H, G, T = 1000, 562, 20, 46; f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
PARTS = [('Main floor', [('hearth-13', 'The great room'), ('lib-13', 'The great room, library and spiral stair'), ('dine-13', 'The dining table for fourteen'), ('kit-13', 'The kitchen'), ('scullery-13', 'The scullery behind the kitchen'), ('wine-13', 'The wine room'), ('winehall-13', 'The hall by the wine room'),
      ('lobby-13', 'The lift lobby'), ('hall-13', 'The hall, the bar at its end'), ('bar-13', 'The bar'), ('family2-13', 'The family lounge'), ('sauna-13', 'The spa room: sauna, cold shower, warm couches'), ('study2-13', 'The study'), ('wash-13', 'The washroom')]),
  ('Upper floor', [('corridor-13', 'The corridor by the lift'), ('gallery-13', 'The gallery'), ('media2-13', 'The media room, its seven seats'), ('media-13', 'The media room, its screen'), ('guest1-13', 'Guest suite 1'), ('gbath1-13', 'Its bath'), ('guest2-13', 'Guest suite 2'), ('gbath2-13', 'Its bath'),
      ('master-13', 'The master bedroom'), ('master2-13', 'The master bedroom, over the great room to the sea'), ('dressing-13', 'The dressing room'), ('bath-13', 'The marble bath'), ('bath2-13', 'The tub at the window'), ('lounge2-13', 'The private lounge')]),
  ('The way up to the helipad', [('spiral-13', '1  The spiral stair'), ('arrive-13', '2  At its head: the upper floor'), ('cstair-13', '3  The stair in the core, up to the roof'), ('drum-13', '4  The room under the pad: pump, switchboard'), ('drum2-13', 'The same room, its door to the roof'), ('path-13', '5  Out on the roof, the path to the steel stair'),
      ('steel-13', '6  The steel stair up to the pad'), ('padsea-13', '7  On the pad: the sea'), ('padhills-13', 'On the pad: the hills'), ('padcity-13', 'On the pad: the south')]),
  ('Under and beside the pad', [('shade-13', 'The shaded deck under the pad'), ('shade2-13', 'The shaded deck, to the south'), ('bay2-13', 'The sunken bay with the machines for air and heat'), ('sedum-13', 'The planted roof')]),
  ('At 20:00', [(n + '-20', t) for n, t in (('hearth', 'The great room'), ('lib', 'The great room, library and spiral stair'), ('master', 'The master bedroom'), ('bar', 'The bar'))])]
rows = sum((len(p) + 1) // 2 for _, p in PARTS); hb = 2000; s = Image.new('RGB', (2 * W + G, len(PARTS) * 70 + rows * (H + T) + 70 + hb), 'white'); d = ImageDraw.Draw(s)
def put(m, t, x, y, h=H): d.text((x + 8, y + 9), t, fill='black', font=f(24)); s.paste(m.resize((W, h), Image.LANCZOS), (x, y + T))
y = 0
def head(t):
    global y
    d.rectangle((0, y + 8, 2 * W + G, y + 62), fill='#22303a'); d.text((14, y + 17), t, fill='white', font=f(30)); y += 70
head('Your drawing and the game, from the same side'); D = Image.open(S + 'A401.jpg').convert('RGB'); k = D.width / 2314; m = Image.open(S + 's3/draw-13.jpg').convert('RGB'); c = m.height * 1.44 / 2
put(D.crop(tuple(int(v * k) for v in (420, 215, 1860, 1215))), 'Your drawing A-401', 0, y, 694); put(m.crop((int(m.width / 2 - c), 0, int(m.width / 2 + c), m.height)), 'The game, cut open the same way', W + G, y, 694); y += 694 + T
d.text((8, y + 9), 'The game, closed as it is built', fill='black', font=f(24)); m2 = Image.open(S + 's3/closed-13.jpg').convert('RGB'); hh = (2 * W + G) * 9 // 16; s.paste(m2.resize((2 * W + G, hh), Image.LANCZOS), (0, y + T)); y += hh + T + 10
for t, P in PARTS:
    head(t)
    for i, (p, u) in enumerate(P): put(Image.open(f'{S}s3/{p}.jpg').convert('RGB'), u, i % 2 * (W + G), y + i // 2 * (H + T))
    y += (len(P) + 1) // 2 * (H + T)
s = s.crop((0, 0, s.width, y)); s.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sheet-2.jpg'), quality=82); print(s.size)
