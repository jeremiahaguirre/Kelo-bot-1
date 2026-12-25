import sys; from PIL import Image, ImageDraw
out, cols, *fs = sys.argv[1:]; cols=int(cols); ims=[Image.open(f) for f in fs]; w,h=ims[0].size; k=min(1,1600/cols/w); w,h=int(w*k),int(h*k)
s=Image.new('RGB',(w*cols,(h+14)*((len(ims)+cols-1)//cols)),'white'); d=ImageDraw.Draw(s)
for i,(f,m) in enumerate(zip(fs,ims)): x,y=i%cols*w,i//cols*(h+14); s.paste(m.resize((w,h)),(x,y)); d.text((x+4,y+h+1),f.split('/')[-1][:-4],fill='black')
s.save(out,quality=88)
