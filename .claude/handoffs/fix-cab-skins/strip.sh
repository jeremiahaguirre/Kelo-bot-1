#!/bin/bash
# strip.sh site tag "cabs" "skins": 12 pictures of the whole way in (6) and out (6), one strip each
S=/tmp/claude-0/s/631783120724/scratchpad; cd /home/user/Kelo-bot-1; mkdir -p $S/strip/$2
P=$(node -e 'const a=[];for(let t=300;t<22000;t+=400)a.push(t);console.log(a.join())')
for c in $3; do for s in $4; do echo $c $s; done; done | PIC=$P W=480 H=360 CAM=${CAM:-0.6:0.7:4.6} xargs -P4 -L1 sh -c "TAG=-\$1 timeout 580 node scripts/cab-skins.cjs $1 $S/strip/$2 \$0 \$1 > $S/strip/$2/\$0-\$1.txt 2>&1"
python3 - $S/strip/$2 "$3" "$4" <<'Q'
import sys,json,os
from PIL import Image,ImageDraw
d,cabs,skins=sys.argv[1],sys.argv[2].split(),sys.argv[3].split()
T=list(range(300,22000,400))
for c in cabs:
  im=Image.new('RGB',(12*240,(180+14)*len(skins)),'white');dr=ImageDraw.Draw(im)
  for i,s in enumerate(skins):
    try: r=json.load(open(f'{d}/{c}-{s}.json'))['out'][0]
    except Exception as e: print(c,s,'none');continue
    a=r['tin'];b=a+1.5;L=[.4+(a-.4)*k/5 for k in range(6)]+[b+.2+(r['tout']-.2)*k/5 for k in range(6)]
    for j,t in enumerate(L):
      m=min(T,key=lambda q:abs(q-t*1000));f=f'{d}/{c}-{s}-{m}.jpg'
      if os.path.exists(f): im.paste(Image.open(f).resize((240,180)),(j*240,i*194+14))
      dr.text((j*240+3,i*194+1),f'{c} {s} {"in" if j<6 else "out"} {m/1000:.1f}s',fill='black')
  im.save(f'{d}/strip-{c}.jpg',quality=88)
Q
cat $S/strip/$2/*.txt | grep -v 'real s' | cut -c1-200
