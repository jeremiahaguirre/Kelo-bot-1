# sheet.py <A402.jpg> <dir of pictures> <out.jpg>: the drawing beside the game
import sys
from PIL import Image, ImageDraw, ImageFont
D=Image.open(sys.argv[1]).convert('RGB'); S=sys.argv[2]; W=1000; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
def fit(im,h):
    k=max(W/im.width,h/im.height); im=im.resize((round(im.width*k),round(im.height*k)),1); x,y=(im.width-W)//2,(im.height-h)//2; return im.crop((x,y,x+W,y+h))
g=lambda f:Image.open(f'{S}/{f}.jpg').convert('RGB')
rows=[('The drawing (A-402)','In the game, same angle',D.crop((100,172,2250,1130)),g('o/big-15'),470),('Side view: drawing','Side view: game',D.crop((1540,1178,2260,1466)),(lambda i:i.crop((round(i.width*.08),round(i.height*.27),round(i.width*.86),round(i.height*.27+i.width*.78*.4))))(g('side-15')),400),
 ('Cabin: drawing','Cabin: game',D.crop((806,1172,1498,1630)),g('o/cabin-15'),640),('Cockpit: drawing (from above)','Cockpit: game, from the cabin door; it flies itself',D.crop((60,1245,360,1545)),g('cock-15'),560)]
H=sum(r[4]+44 for r in rows)+44+430; A=Image.new('RGB',(2*W+12,H),(250,248,242)); d=ImageDraw.Draw(A); y=0
for a,b,p,q,h in rows:
    d.text((10,y+6),a,(20,20,20),F); d.text((W+22,y+6),b,(20,20,20),F); y+=44
    if 'above' in a: k=h/p.height; p=p.resize((round(p.width*k),h),1); c=Image.new('RGB',(W,h),(250,248,242)); c.paste(p,((W-p.width)//2,0)); p=c
    A.paste(fit(p,h),(0,y)); A.paste(fit(q,h),(W+12,y)); y+=h
d.text((10,y+6),'On the penthouse\'s pad: 13:00, 17:00 and 22:00',(20,20,20),F); y+=44; w=(2*W+12)//3
for i,f in enumerate(('big-13','big-17','big-22')): p=g(f); A.paste(p.resize((w-4,round((w-4)*p.height/p.width)),1),(i*w,y))
A.save(sys.argv[3],quality=88); print(A.size)
