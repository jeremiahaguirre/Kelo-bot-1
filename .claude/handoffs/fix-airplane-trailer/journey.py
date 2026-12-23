# The journey on one sheet: python3 journey.py <folder of haul.cjs STRIP=1> <out.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
D, out = sys.argv[1:3]
N = [('01-a-wing-off-by-the-crane', 'The hangar crane takes a wing off'), ('02-the-pin-by-its-handle', 'He pulls the wing pins'), ('03-the-trailer-backed-round', 'The trailer backs up to the hangar'), ('04-pushed-out', 'Both wings off, the body goes out'),
     ('05-hook-on', 'The trailer\'s winch hooked on'), ('06-up-the-ramp-on-the-winch', 'Winched up the ramp'), ('07-strap-over-the-wheel', 'Wheels strapped down'), ('08-the-wing-into-its-rack', 'Trailer backed in, wings loaded by crane'),
     ('09-out-of-the-hangar', 'Out of the Workshop hangar'), ('10-over-Pass-Road', 'On Pass Road'), ('11-under-the-bridge', 'Under the bridge'), ('12-backed-into-the-big-hangar', 'Backed into the north hangar'),
     ('13-down-the-ramp-again', 'Let down the ramp'), ('14-wings-on-again', 'Wings on again'), ('15-off-from-the-field', 'Off from the field'), ('16-home-in-its-bay', 'Back in its bay')]
W, H, C = 800, 450, 44; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
S = Image.new('RGB', (4 * W + 50, 4 * (H + C) + 50), (24, 28, 34)); d = ImageDraw.Draw(S)
for i, (f, t) in enumerate(N):
    x, y = 10 + i % 4 * (W + 10), 10 + i // 4 * (H + C + 10)
    try: S.paste(Image.open(f'{D}/{f}.jpg').convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
    except FileNotFoundError: d.text((x + 20, y + 200), 'missing: ' + f, font=F, fill=(255, 80, 80))
    d.text((x + 6, y + H + 6), f'{i + 1}. {t}', font=F, fill=(240, 240, 240))
S.save(out, quality=88)
