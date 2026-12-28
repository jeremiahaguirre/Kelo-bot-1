import sys,glob,os
from PIL import Image,ImageDraw
d,out,w,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); fs=sorted(glob.glob(d+'/'+(sys.argv[5] if len(sys.argv)>5 else 'f*')+'.jpg')); a,b=map(int,(sys.argv[6] if len(sys.argv)>6 else '0:999').split(':')); fs=fs[a:b]
h=w*9//16; I=Image.new('RGB',(w*cols,h*((len(fs)+cols-1)//cols)))
for i,f in enumerate(fs):
    p=Image.open(f).resize((w,h)); ImageDraw.Draw(p).text((4,2),os.path.basename(f)[:-4],fill='yellow'); I.paste(p,(i%cols*w,i//cols*h))
I.save(out,quality=80); print(len(fs),I.size)
