# sheet2.py <A402.jpg> <dir of pictures (pic.py, VW=1600 VH=900)> <out.jpg>: sheet 2, the drawing beside the game
import sys
from PIL import Image, ImageDraw, ImageFont
D=Image.open(sys.argv[1]).convert('RGB'); S=sys.argv[2]; W=1000; G=12; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); g=lambda f:Image.open(f'{S}/{f}.jpg').convert('RGB')
def draw(b,f):      # the same pixels of the drawing's own camera
    k=1600/2150; q=[round(v) for v in ((b[0]-1152)*k+800,(b[1]-650)*k+450,(b[2]-1152)*k+800,(b[3]-650)*k+450)]; h=round(W*(b[3]-b[1])/(b[2]-b[0])); return D.crop(b).resize((W,h),1),g(f).crop(q).resize((W,h),1)
def cut(im,h,w=W):
    k=max(w/im.width,h/im.height); im=im.resize((round(im.width*k),round(im.height*k)),1); x,y=(im.width-w)//2,(im.height-h)//2; return im.crop((x,y,x+w,y+h))
rows=[('The drawing (A-402)','In the game, same angle, over LA at 17:00',*draw((100,190,2200,1010),'draw-17')),('The drawing','On the penthouse\'s pad, 15:00',*draw((540,250,1940,1010),'pad-15')),('Nose, lamps, shield, sill: drawing','Game',*draw((560,640,1300,1010),'pad-15')),('Turbine, wedge over the wheels: drawing','Game',*draw((1000,380,1680,920),'pad-15')),
 ('Side view: drawing','Side view: game',cut(D.crop((1590,1230,2220,1430)),330),cut(g('side2-15').crop((0,180,1600,708)),330)),('Cabin: drawing','Cabin: game, from its front wall',cut(D.crop((806,1172,1498,1500)),500),cut(g('cabin-15'),500)),
 ('All four chairs (front wall taken away for the picture)','From his own chair, flying',cut(g('cabinall-15'),562),cut(g('his-17'),562)),('On the pad at 22:00','In flight, as Follow shows it',cut(g('draw-22'),562),cut(g('follow-17'),562))]
A=Image.new('RGB',(2*W+G,sum(r[2].height+44 for r in rows)),(250,248,242)); d=ImageDraw.Draw(A); y=0
for a,b,p,q in rows: d.text((10,y+6),a,(20,20,20),F); d.text((W+G+10,y+6),b,(20,20,20),F); y+=44; A.paste(p,(0,y)); A.paste(q,(W+G,y)); y+=p.height
A.save(sys.argv[3],quality=88); print(A.size)
