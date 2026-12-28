# lab.py out cols width "file|label"... : a sheet with labels
import sys
from PIL import Image,ImageDraw,ImageFont
o,c,w,*f=sys.argv[1:]; c=int(c); w=int(w); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',max(14,w//38)); I=[]
for x in f:
    p,l=x.split('|'); i=Image.open(p).convert('RGB'); i=i.resize((w,int(i.height*w/i.width))); d=ImageDraw.Draw(i); b=d.textbbox((8,5),l,font=F); d.rectangle((0,0,b[2]+8,b[3]+6),fill='black'); d.text((8,5),l,font=F,fill='white'); I.append(i)
h=max(i.height for i in I); S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for n,i in enumerate(I): S.paste(i,(n%c*w,n//c*h))
S.save(o,quality=86)
