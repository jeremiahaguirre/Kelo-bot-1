import sys
from PIL import Image
o,w,*f=sys.argv[1:];w=int(w);I=[Image.open(x).convert('RGB') for x in f];h=int(w*I[0].height/I[0].width);n=2
s=Image.new('RGB',(n*w,-(-len(I)//n)*h))
for i,m in enumerate(I): s.paste(m.resize((w,h)),(i%n*w,i//n*h))
s.save(o,quality=86)
