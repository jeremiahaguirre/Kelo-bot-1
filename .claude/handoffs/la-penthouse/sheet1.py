# Sheet 1 of the penthouse for Jeremiah (pool, fire, materials): python3 sheet1.py; pictures in $TMPDIR/s1 (now) and $TMPDIR/s0 (before), by views.py
from PIL import Image, ImageDraw, ImageFont
import os
S = os.environ['TMPDIR'] + '/'; W, H = 1000, 562; f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
R = [('s0/steps-13', 'Before: the pool'), ('s1/steps-13', 'Now: tiles, broad steps, a rail'), ('s1/tiles-13', 'The tiles through the water'), ('s1/ladder-13', 'The ladder at the deep end, the spa behind it'),
     ('s1/steps-17.3', 'The pool in the evening'), ('s1/steps-21', 'The pool at night, its lamps on'), ('s0/fire1-21', 'Before: the fire'), ('s1/fire1-21', 'Now: the fire at night'), ('s1/fire2-17.3', 'The fire pit in the evening'), ('s1/hearth1-21', 'The hearth at night'),
     ('s0/hearth-13', 'Before: the great room'), ('s1/hearth-13', 'Now: the great room by day'), ('s1/hearth-17.3', 'The great room in the evening'), ('s1/stone-13', 'Travertine on the deck'), ('s1/books-13', 'The library'), ('s1/kit-13', 'The kitchen')]
n = len(R) // 2; s = Image.new('RGB', (2 * W + 20, (n + 1) * (H + 48) + 130), 'white'); d = ImageDraw.Draw(s)
def put(m, t, x, y, h=H): d.text((x + 8, y + 9), t, fill='black', font=f(25)); s.paste(m.resize((W, h), Image.LANCZOS), (x, y + 46))
for i, (p, t) in enumerate(R): put(Image.open(f'{S}{p}.jpg').convert('RGB'), t, i % 2 * (W + 20), i // 2 * (H + 48))
y = n * (H + 48); put(Image.open(S + 'a401.jpg').convert('RGB').crop((420, 215, 1860, 1215)), 'Your drawing A-401', 0, y, 694); m = Image.open(S + 's1/draw-13.jpg').convert('RGB'); c = m.height * 1.44 / 2; put(m.crop((int(m.width / 2 - c), 0, int(m.width / 2 + c), m.height)), 'The game, cut open the same way', W + 20, y, 694)
s.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sheet-1.jpg'), quality=88); print(s.size)
