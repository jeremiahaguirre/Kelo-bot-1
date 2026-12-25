import sys
from PIL import Image
S='/tmp/claude-0/s/792433598853/scratchpad/p/'
out,w=sys.argv[1],int(sys.argv[2]); rows=[]
for n in sys.argv[3:]:
    rows.append([Image.open(S+n+'-classic-'+k+'.jpg').resize((w,w*8//7)) for k in ('in1v0','in2v0','in3v0','seatv0','out1v0','out2v0','out3v0')])
im=Image.new('RGB',(w*7,len(rows)*(w*8//7)))
for j,r in enumerate(rows):
    for i,q in enumerate(r): im.paste(q,(i*w,j*(w*8//7)))
im.save(out,quality=88)
