import json,sys,base64,io,glob,os
from PIL import Image,ImageChops
import numpy as np
d=sys.argv[1]; names=(sys.argv[2] if len(sys.argv)>2 else 'well,shed,hayshed,coop').split(',')
for f in sorted(glob.glob(d+'/*.txt')):
    k=os.path.basename(f)[:-4]; L=[json.loads(l) for l in open(f) if l.startswith('[')]
    print(k,[l.strip() for l in open(f) if 'page err' in l])
    for n,(a,b) in zip(names,L):
        A,B=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB') for x in(a,b)]
        D=np.abs(np.asarray(A).astype(int)-np.asarray(B)).max(2); A.save(f'{d}/{k}_{n}_a.png'); B.save(f'{d}/{k}_{n}_b.png')
        Image.fromarray((np.clip(D*4,0,255)).astype('uint8')).save(f'{d}/{k}_{n}_d.png')
        ys,xs=np.where(D>24); print('  ',n,A.size,'mean',round(D.mean(),3),'over 24:',round(100*(D>24).mean(),3),'%','box',(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else '')
