# Sheet 3 of the penthouse, the great room: the drawing, then each spot by day and at 20:00, before (6b7e3f17) beside now. sheet3.py <A401.jpg> <was dir> <now dir> <out.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
A,W,N,O=sys.argv[1:]; w,h,g,t=1600,900,16,64; F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
d=Image.open(A).convert('RGB').crop((540,215,1440,900)); dh=int(d.height*(2*w+g)/d.width*.62); dw=int(d.width*dh/d.height); d=d.resize((dw,dh))
R=[('Seen from the drawing\'s side','draw_in'),('Towards library and stair','libstair'),('The sofa corner, close','cushions')]
S=Image.new('RGB',(2*w+3*g,g+t+dh+g+sum(2*(h+t+g) for _ in R)),(247,244,238)); D=ImageDraw.Draw(S); y=g
D.text((g,y+10),'LA penthouse, the great room. Your drawing A-401:',fill=(40,36,32),font=F(38)); y+=t; S.paste(d,((S.width-dw)//2,y)); y+=dh+g
for title,n in R:
    for hr,nm in ((13,'by day'),(20,'20:00')):
        for i,(p,lab) in enumerate(((W,'before'),(N,'now'))): x=g+i*(w+g); D.text((x,y+10),f'{title}, {nm}: {lab}',fill=(40,36,32),font=F(34)); S.paste(Image.open(f'{p}/{n}-{hr}.jpg').convert('RGB').resize((w,h),Image.LANCZOS),(x,y+t))
        y+=h+t+g
S.crop((0,0,S.width,y)).save(O,quality=88); print(S.size)
