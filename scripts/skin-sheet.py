# python3 scripts/skin-sheet.py <dir of skin-sheets.cjs, SIZE=400> <out.jpg> "<Name>,<Name>": Jeremiah's sheet, a row a skin (views angle,side,back,walk,sit,shoulderup; the names in the order of the ids; needs Pillow)
import sys
from PIL import Image, ImageDraw, ImageFont
d,out,names=sys.argv[1:4]; names=names.split(','); v=['angle','side','back','walk','sit','shoulderup']; T=['Front','Side','Back','Walking','Sitting','Shoulder, arm up']
im=[Image.open(f'{d}/day-{x}.jpg') for x in v]; n=len(names); W=im[0].width//n; H=im[0].height-16; S=Image.new('RGB',(W*6,(H)*n+40),'white'); g=ImageDraw.Draw(S)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
for i,t in enumerate(T): g.text((i*W+10,8),t,fill='#111',font=f)
for r in range(n):
    for i,m in enumerate(im): S.paste(m.crop((r*W,0,r*W+W,H)),(i*W,40+r*H))
    g.rectangle((0,40+r*H,18+g.textlength(names[r],font=f),72+r*H),fill='white'); g.text((9,43+r*H),names[r],fill='#111',font=f)
S.save(out,quality=88); print(S.size)
