# sheet4.py <dir with A402.jpg, s4, s4a, f3> <out.jpg>: his drawing beside the game (made by sheet4.sh)
import sys
from PIL import Image, ImageDraw, ImageFont
D,O=sys.argv[1:3]; W,H,T=1500,940,44; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
A=Image.open(D+'/A402.jpg').convert('RGB')
def fit(i): k=max(W/i.width,H/i.height); i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS); x,y=(i.width-W)//2,(i.height-H)//2; return i.crop((x,y,x+W,y+H))
g=lambda f:Image.open(f'{D}/{f}').convert('RGB')
L=[('The drawing',A.crop((150,170,2250,1110))),('On his pad, 15:00',g('s4/draw-15.jpg')),
 ('The drawing: the cabin',A.crop((806,1172,1500,1628))),('The cabin by day',g('s4/cabin-15.jpg')),
 ('The cabin by night',g('s4/cabin-21.jpg')),('His armchair',g('s4/chair-15.jpg')),
 ('Towards the front',g('s4/fwd-15.jpg')),('What he sees from his chair, 16:00',g('f3/p-0002.jpg')),
 ('Lamps on the nose',g('s4/lamps-15.jpg')),('Turbine: intake and exhaust',g('s4/engine-15.jpg')),
 ('Landing gear at night, its lights on',g('s4/gear-21.jpg')),('In the air by night, gear down, landing lights on',g('s4a/big-17.jpg'))]
R=(len(L)+1)//2; S=Image.new('RGB',(2*W+30,R*(H+T+10)),'#faf8f4'); d=ImageDraw.Draw(S)
for i,(t,p) in enumerate(L): x,y=(i%2)*(W+30),(i//2)*(H+T+10); d.text((x+8,y+6),t,'#222',F); S.paste(fit(p),(x,y+T))
S.save(O,quality=84)
