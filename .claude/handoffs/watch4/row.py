# row.py out width run/sheet... : all contact sheets under each other, smaller
import sys,glob
from PIL import Image
S='/tmp/claude-0/s/258945514140/scratchpad/'
out,w=sys.argv[1],int(sys.argv[2]); ims=[]
for r in sys.argv[3:]:
    for f in sorted(glob.glob(S+'runs/'+r+'/sheet-*.jpg')): a=Image.open(f); ims.append(a.resize((w,a.size[1]*w//a.size[0])))
h=sum(i.size[1] for i in ims); o=Image.new('RGB',(w,h)); y=0
for i in ims: o.paste(i,(0,y)); y+=i.size[1]
o.save(S+'o/'+out,quality=85); print(o.size)
