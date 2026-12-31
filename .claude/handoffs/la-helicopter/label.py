# label.py <picture.jpg> "<plain words>" <out.jpg>: one picture, its words under it
import sys
from PIL import Image, ImageDraw, ImageFont
i=Image.open(sys.argv[1]).convert('RGB'); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',28); s=Image.new('RGB',(i.width,i.height+56),'#faf8f4'); s.paste(i,(0,0)); ImageDraw.Draw(s).text((16,i.height+11),sys.argv[2],'#222',F); s.save(sys.argv[3],quality=88)
