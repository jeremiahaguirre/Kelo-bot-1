import sys;from PIL import Image,ImageDraw
# sheet.py out w skins cells(cab:dir:phase:label,...)
out,w,skins,cells=sys.argv[1],int(sys.argv[2]),sys.argv[3].split(','),[c.split('|') for c in sys.argv[4].split(',')];h=w*3//4
im=Image.new('RGB',(w*len(cells),(h+18)*len(skins)),'white');d=ImageDraw.Draw(im)
for i,s in enumerate(skins):
  for j,(cab,dr,ph,lab) in enumerate(cells):
    x,y=j*w,i*(h+18);d.text((x+4,y+3),f'{s}  {cab}  {lab}',fill='black')
    try: im.paste(Image.open(f'{dr}/{cab}-{s}-{ph}.jpg').resize((w,h)),(x,y+18))
    except Exception as e: d.text((x+20,y+60),'none',fill='red')
im.save(out,quality=88)
