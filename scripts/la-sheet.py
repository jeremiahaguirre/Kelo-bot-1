# LA surfaces, before beside now: python3 scripts/la-sheet.py <port of before> <port of now> <out.jpg> [work dir]
# Both sites open in scripts/la-live.cjs (VW=800 VH=450 DPR=2). Ten places: eight dry, one in falling rain, one in the arcade with him in it
import json, os, sys, urllib.request
from PIL import Image, ImageDraw, ImageFont
A, B, OUT = sys.argv[1:4]; D = sys.argv[4] if len(sys.argv) > 4 else '/tmp/la-sheet'
V = [('Ice cream shop', 13, [-251, 3.3, 89, -240, 3.2, 106, 52]), ('Food stalls', 13, [-243, 3.0, -47.5, -238, 2.9, -63, 55]), ('Cafe', 13, [193, 3.2, 176, 204, 2.9, 150, 55]), ('Casa Luz', 13, [63, 3.6, -178, 84, 4.6, -200, 60]),
     ('Hill behind the shops', 13, [205, 12, -152, 216, 8.5, -200, 60]), ('Bank, in the shade', 13, [106.6, 3.0, 163.8, 114, 3.0, 153.5, 62]), ('Roofs and land', 13, [120, 60, 40, 60, 0, -30, 50]), ('Beach shops, evening', 17.2, [-248.6, 3.1, 66.5, -239, 3.3, 79, 66]),
     ('Inside the arcade', 13, [-262, 3.8, -72.5, -238, 2.0, -86, 62]), ('Boulevard in the rain', 13, [70, 4, -165, 94, 4, -200, 55])]
RAIN = 'rainOverride=true;clearInterval(window.__r);window.__r=setInterval(()=>{wetShown=1;rainShown=1},20);0'; DRY = 'rainOverride=false;clearInterval(window.__r);window.__r=setInterval(()=>{wetShown=0;rainShown=0},20);0'
def ask(port, q): return urllib.request.urlopen(urllib.request.Request(f'http://localhost:{port}', json.dumps(q).encode()), timeout=300).read().decode()
def one(port, side):
    ask(port, {'eval': DRY}); ask(port, {'eval': 'laShowRoomOf(laWorld.arcade,false);0'})
    for i, (name, h, v) in enumerate(V):
        if 'rain' in name: ask(port, {'eval': RAIN})
        if 'arcade' in name: ask(port, {'eval': 'laShowRoomOf(laWorld.arcade,true);0'})
        if 'rain' in name: ask(port, {'eval': 'laShowRoomOf(laWorld.arcade,false);0'})
        r = ask(port, {'views': [[f'p{i}'] + v], 'hours': [h], 'out': f'{D}/{side}'})
        if 'rain' in name or 'ERR' in r: ask(port, {'views': [[f'p{i}'] + v], 'hours': [h], 'out': f'{D}/{side}'})
        print(side, name, r.strip(), flush=True)
from threading import Thread
T = [Thread(target=one, args=(A, 'a')), Thread(target=one, args=(B, 'b'))]; [t.start() for t in T]; [t.join() for t in T]
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 40); W, H, G = 1600, 900, 20; S = Image.new('RGB', (2 * W + G, len(V) * (H + G)), 'white'); d = ImageDraw.Draw(S)
for i, (name, h, v) in enumerate(V):
    for k, (side, label) in enumerate((('a', 'Before (live): '), ('b', 'Now: '))):
        x, y = k * (W + G), i * (H + G); S.paste(Image.open(f'{D}/{side}/p{i}-{h}.jpg').convert('RGB').resize((W, H)), (x, y)); d.text((x + 24, y + 18), label + name, fill='white', font=f, stroke_width=5, stroke_fill='black')
S.save(OUT, quality=86); print(OUT, S.size, os.path.getsize(OUT) // 1024, 'KB')
