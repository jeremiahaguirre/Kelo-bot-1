import sys
from PIL import Image
fs=sys.argv[2:];n=min(3,len(fs));w,h=700,407
o=Image.new('RGB',(n*w,((len(fs)+n-1)//n)*h))
for i,f in enumerate(fs):o.paste(Image.open(f).resize((w,h)),((i%n)*w,(i//n)*h))
o.save(sys.argv[1],quality=85)
