import json,re,glob
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/618176735498/scratchpad'; q=S+'/q/'; H='/home/user/Kelo-bot-1/.claude/handoffs/trial-eightysixth/'
ids=json.load(open(S+'/ids.json')); t=open('/home/user/Kelo-bot-1/js/skins.js').read(); nm=dict(re.findall(r"id: '([a-z_0-9]+)', name: '([^']+)'",t))
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
big=['classic','ember','spark','aegis','sunflower_field']; w,h,l=640,480,52
T=Image.new('RGB',(2560,3*(h+l)),(18,20,24)); d=ImageDraw.Draw(T)
for j,i in enumerate(big):
    x,y=(j%2)*2*w,(j//2)*(h+l)
    for k,n in enumerate(['bl','bn']):
        m=Image.open(f'{q}{n}-{i}.jpg').convert('RGB').crop((160,110,1280,950)).resize((w-6,h),Image.LANCZOS); T.paste(m,(x+k*w,y+l)); d.text((x+k*w+12,y+9),f"{nm[i]}, {'live now' if k==0 else 'update 3'}",font=F(28),fill='white')
d.text((2*w+30,2*(h+l)+l+190),'Asleep in his bed in the evening.\nLeft: live now. Right: update 3.',font=F(34),fill='white',spacing=14); T.save(H+'bed.jpg',quality=88)
w=426; h=320; l=34; A=Image.new('RGB',(2560,10*(h+l)),(18,20,24)); d=ImageDraw.Draw(A)
for j,i in enumerate(ids):
    x,y=(j%3)*2*w,(j//3)*(h+l); d.text((x+8,y+5),nm[i],font=F(20),fill='white')
    for k,s in enumerate('sf'): A.paste(Image.open(f'{q}n-{i}-{s}.jpg').convert('RGB').resize((w-4,h),Image.LANCZOS),(x+k*w,y+l))
A.save(H+'bed-all.jpg',quality=86); print(T.size,A.size); T.resize((1920,round(1920*T.height/2560))).save(S+'/a.jpg'); A.resize((1800,round(1800*A.height/2560))).save(S+'/b.jpg')
n=0
for f in ['s1.2.txt','s2.2.txt','bn.2.txt']:
    for L in open(q+f):
        if L[0]!='{': print(L[:200]); continue
        D=json.loads(L); n+=1; g=[tuple(map(float,r.split('/'))) for r in D['rows'].split()]
        for r in g:
            if -0.5<=r[0]<=0.35 and r[1]>2: print(D['skin'],r)
        if D['board_cm']<10 or D['tilt']>15: print(D['skin'],'board',D['board_cm'],'tilt',D['tilt'])
print(n)
