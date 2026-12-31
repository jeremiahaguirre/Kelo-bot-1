import sys,glob
from PIL import Image
o,cols,W=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); f=[]
for a in sys.argv[4:]:
    d,_,r=a.partition(':'); g=sorted(glob.glob(d+'/look-*.jpg')); f+=g if not r else [g[int(i)] for i in r.split(',') if int(i)<len(g)]
ims=[Image.open(p) for p in f]; H=int(W*ims[0].height/ims[0].width); s=Image.new('RGB',(W*cols,H*((len(f)+cols-1)//cols)))
for i,m in enumerate(ims): s.paste(m.resize((W,H)),((i%cols)*W,(i//cols)*H))
s.save(o,quality=86); print(len(f),s.size)
