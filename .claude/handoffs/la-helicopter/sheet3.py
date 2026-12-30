# sheet3.py <A402.jpg> <dir with draw-15, draw-17, draw-22, door-15 .jpg (pic.py, VW=1600 VH=900, the door open)> <out.jpg>: the door, the drawing beside the game
import sys
from PIL import Image, ImageDraw, ImageFont
D=Image.open(sys.argv[1]).convert('RGB'); S=sys.argv[2]; W=1000; G=12; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); g=lambda f:Image.open(f'{S}/{f}.jpg').convert('RGB')
def draw(b,f):
    k=1600/2150; q=[round(v) for v in ((b[0]-1152)*k+800,(b[1]-650)*k+450,(b[2]-1152)*k+800,(b[3]-650)*k+450)]; h=round(W*(b[3]-b[1])/(b[2]-b[0])); return D.crop(b).resize((W,h),1),g(f).crop(q).resize((W,h),1)
fit=lambda f:g(f).resize((W,round(W*9/16)),1)
rows=[('The drawing (A-402)','On the penthouse\'s pad, 15:00',*draw((540,250,1940,1010),'draw-15')),('Door, turbine, wedge: drawing','Game',*draw((1000,380,1680,920),'draw-15')),('The door from closer by, 15:00','Over LA at 17:00',fit('door-15'),fit('draw-17')),('On the pad at 22:00','The same, closer',fit('draw-22'),fit('door-22'))]
A=Image.new('RGB',(2*W+G,sum(r[2].height+44 for r in rows)),(250,248,242)); d=ImageDraw.Draw(A); y=0
for a,b,p,q in rows: d.text((10,y+6),a,(20,20,20),F); d.text((W+G+10,y+6),b,(20,20,20),F); y+=44; A.paste(p,(0,y)); A.paste(q,(W+G,y)); y+=p.height
A.save(sys.argv[3],quality=86); print(A.size)
