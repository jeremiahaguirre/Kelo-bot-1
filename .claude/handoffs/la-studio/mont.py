import sys; from PIL import Image
import os; S=os.environ['S']+'/pics/'; out,w,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[]
for a in sys.argv[4:]: im=Image.open(S+a); im=im.resize((w,int(im.height*w/im.width))); ims.append(im)
h=ims[0].height; r=(len(ims)+cols-1)//cols; W=Image.new('RGB',(w*cols,h*r))
for i,im in enumerate(ims): W.paste(im,(i%cols*w,i//cols*h))
W.save(S+out)
