# The average colour of every opaque picture in assets/textures/, written into js/picturestandins.js (BUG-741): what a
# surface shows until its file is there. Run it after adding or changing one: python3 scripts/picture-means.py
import glob, re, sys
from PIL import Image
out = []
for f in sorted(glob.glob('assets/textures/**/*.*', recursive=True)):
    if not re.search(r'\.(webp|jpg|png)$', f): continue
    if 'seafoam' in f: continue   # (a pattern the waves' shader lays foam by, js/lasurf.js: no foam until it is there)
    im = Image.open(f)
    if im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 250: continue   # (see-through: nothing until it is there)
    c = im.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
    out.append("  '%s': 0x%02x%02x%02x" % (f[len('assets/textures/'):], *c))
p = 'js/picturestandins.js'; s = open(p).read()
n = re.sub(r'(const PICTURE_MEANS = \{\n).*?(\};)', lambda m: m[1] + ',\n'.join(out) + '\n' + m[2], s, flags=re.S)
if '--check' in sys.argv: sys.exit(0 if n == s else 'js/picturestandins.js is not up to date')
open(p, 'w').write(n); print(len(out), 'pictures')
