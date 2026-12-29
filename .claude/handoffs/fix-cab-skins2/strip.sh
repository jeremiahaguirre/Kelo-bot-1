# strip.sh <site> <out> cab:skin ... : 6 pictures in, 6 out, a row each
S=/tmp/claude-0/s/569413962350/scratchpad; cd /home/user/Kelo-bot-1; site=$1; o=$2; shift 2; mkdir -p $o; export KEEP=
P=$(node -e 'const a=[];for(let t=300;t<17500;t+=400)a.push(t);console.log(a.join())')
echo $@ | tr ' :' '\n ' | PIC=$P W=480 H=360 CAM=${CAM:-0.6:0.7:4.6} xargs -P2 -L1 sh -c "TAG=-\$1 timeout 280 node $S/own/cs.cjs $site $o \$0 \$1 > $o/\$0-\$1.txt 2>&1"
python3 - $o $@ <<'Q'
import sys,json,os
from PIL import Image,ImageDraw
d=sys.argv[1];L=[q.split(':') for q in sys.argv[2:]];T=list(range(300,17500,400))
im=Image.new('RGB',(12*240,194*len(L)),'white');dr=ImageDraw.Draw(im)
for i,(c,s) in enumerate(L):
  try: r=json.load(open(f'{d}/{c}-{s}.json'))['out'][0]
  except Exception as e: print(c,s,e);continue
  a=r['tin'];b=a+1.5;M=[.4+(a-.4)*k/5 for k in range(6)]+[b+.2+(r['tout']-.2)*k/5 for k in range(6)]
  for j,t in enumerate(M):
    m=min(T,key=lambda q:abs(q-t*1000));f=f'{d}/{c}-{s}-{m}.jpg'
    if os.path.exists(f): im.paste(Image.open(f).resize((240,180)),(j*240,i*194+14))
    dr.text((j*240+3,i*194+1),f'{c} {s} {"in" if j<6 else "out"} {m/1000:.1f}s',fill='black')
im.save(f'{d}/strip.jpg',quality=88)
Q
