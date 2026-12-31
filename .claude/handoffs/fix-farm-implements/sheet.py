# python3 sheet.py out.jpg "label=picture.jpg" ...   two in a row, 1600 wide each, the label under each
import sys
from PIL import Image, ImageDraw, ImageFont
L=[a.split('=',1) for a in sys.argv[2:]];W,H,T=1600,1000,90;f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',46)
im=Image.new('RGB',(2*W+20,((len(L)+1)//2)*(H+T)),'white');d=ImageDraw.Draw(im)
for i,(t,p) in enumerate(L):
    x,y=(i%2)*(W+20),(i//2)*(H+T);im.paste(Image.open(p).resize((W,H)),(x,y));d.text((x+24,y+H+16),t,font=f,fill='black')
im.save(sys.argv[1],quality=86)
