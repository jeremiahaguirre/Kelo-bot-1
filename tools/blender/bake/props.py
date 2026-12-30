# Small scanned things (Poly Haven models, CC0) on one picture: python3 -I tools/blender/bake/props.py <scans' folder>. Places: PROPS in tools/blender/penthouse/real.py
import sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/textures/scans'); W = 2048
P = {('pachira_aquatica_01', 'pachira_aquatica_01_leaves'): (0, 0, 1024), ('pachira_aquatica_01', 'pachira_aquatica_01_bark'): (1024, 0, 512), ('ceramic_vase_01',) * 2: (1536, 0, 512), ('ceramic_vase_03',) * 2: (1024, 512, 512), ('ceramic_vase_04',) * 2: (1536, 512, 512), ('wooden_bowl_01',) * 2: (0, 1024, 512), ('potted_plant_04',) * 2: (512, 1024, 512)}
c = Image.new('RGB', (W, 1536)); n = Image.new('RGB', (W, 1536), (128, 128, 200))
for (d, m), (x, y, s) in P.items():
    t = lambda k: f'{SRC}/{d}/textures/{m}_{k}_1k.jpg'; c.paste(Image.open(t('diff')).convert('RGB').resize((s, s), Image.LANCZOS), (x, y)); q = Image.open(t('nor_gl')).convert('RGB').resize((s, s), Image.LANCZOS)
    r = (Image.open(t('arm')).convert('RGB').split()[1] if os.path.exists(t('arm')) else Image.open(t('rough')).convert('L')).resize((s, s), Image.LANCZOS); a = q.split(); n.paste(Image.merge('RGB', (a[0], a[1], r)), (x, y))
c.save(OUT + '/props_c.webp', quality=86, method=6); n.save(OUT + '/props_n.webp', quality=86, method=6); print([os.path.getsize(f'{OUT}/props_{k}.webp') // 1024 for k in 'cn'], 'KB')
