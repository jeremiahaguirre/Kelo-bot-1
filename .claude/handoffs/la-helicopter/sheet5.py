# sheet5.py <his drawing A402.jpg> <dir of pic.py's pictures> <out.jpg>: his drawing beside the game (15:00, 19:12 with dayOfYear 172, 21:00; renderer.setPixelRatio(2))
import sys
from PIL import Image, ImageDraw, ImageFont
D,P,O=sys.argv[1:4]; W,H,T=1500,844,44; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); A=Image.open(D).convert('RGB')
def fit(i): k=max(W/i.width,H/i.height); i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); x,y=(i.width-W)//2,(i.height-H)//2; return i.crop((x,y,x+W,y+H))
g=lambda f:Image.open(f'{P}/{f}.jpg').convert('RGB')
L=[('Your drawing',A.crop((150,190,2250,1110))),('On your pad, by day',g('draw-15')),('In the evening',g('draw-19.2')),('By night',g('draw-21')),('The nose',g('nose2-15')),('Titanium intake',g('in1-15')),('Landing gear by day',g('gear-15')),('Landing gear by night, its lights on',g('gear-21')),
 ('Your drawing: the cabin',A.crop((806,1172,1500,1628))),('The cabin by day (new)',g('cabin-15')),('The cabin by night (new)',g('cabin-21')),('The door from inside, his chair, the table (new)',g('gull-15'))]
R=(len(L)+1)//2; S=Image.new('RGB',(2*W+30,R*(H+T+10)),'#faf8f4'); d=ImageDraw.Draw(S)
for i,(t,p) in enumerate(L): x,y=(i%2)*(W+30),(i//2)*(H+T+10); d.text((x+8,y+6),t,'#222',F); S.paste(fit(p),(x,y+T))
S.save(O,quality=84)
