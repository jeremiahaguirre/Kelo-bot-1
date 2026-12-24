import json,glob,re
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/618176735498/scratchpad'; q=S+'/q/'
ids=json.load(open(S+'/ids.json')); t=open('/home/user/Kelo-bot-1/js/skins.js').read(); nm=dict(re.findall(r"id: '([a-z_0-9]+)', name: '([^']+)'",t))
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
W=2560; w=W//6; h=w*3//4; lab=30; big=['classic','ember','spark','aegis','sunflower_field']; bw=W//2; bh=bw*3//4-160
H=60+5*(bh+44)+70+10*(h+lab); T=Image.new('RGB',(W,H),(18,20,24)); d=ImageDraw.Draw(T); y=8
d.text((16,y),'Asleep in his bed, evening: live now (left), update 3 (right)',font=F(34),fill='white'); y=60
for i in big:
    for k,n in enumerate(['bl','bn']):
        m=Image.open(f'{q}{n}-{i}.jpg').convert('RGB').resize((bw,bw*3//4)).crop((0,120,bw,120+bh)); T.paste(m,(k*bw,y+44)); d.text((k*bw+16,y+4),f"{nm[i]}, {'live now' if k==0 else 'update 3'}",font=F(28),fill='white')
    y+=bh+44
d.text((16,y+16),'All 30 skins in update 3, from the side and from the foot of the bed',font=F(34),fill='white'); y+=70
for j,i in enumerate(ids):
    x=(j%3)*2*w; yy=y+(j//3)*(h+lab); d.text((x+8,yy+4),nm[i],font=F(20),fill='white')
    for k,s in enumerate('sf'): T.paste(Image.open(f'{q}n-{i}-{s}.jpg').convert('RGB').resize((w,h)),(x+k*w,yy+lab))
T.save('/home/user/Kelo-bot-1/.claude/handoffs/trial-eightysixth/bed.jpg',quality=86); print(T.size)
T.crop((0,0,W,60+5*(bh+44))).resize((1100,round(1100*(60+5*(bh+44))/W))).save(S+'/a.jpg')
T.crop((0,y-70,W,H)).resize((1900,round(1900*(H-y+70)/W))).save(S+'/b.jpg')
w=[]
for f in sorted(glob.glob(q+'s?.2.txt')):
    for l in open(f):
        if l[0]!='{': print(l[:150]); continue
        D=json.loads(l); w.append((max(tuple(map(float,r.split('/')))[1] for r in D['rows'].split() if -0.56<=float(r.split('/')[0])<=0.35),D['skin']))
print(sorted(w)[-8:])
