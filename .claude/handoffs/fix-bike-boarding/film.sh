# sh film.sh <part> <out.jpg> [camera: degrees from its nose to his side, height, distance (u)] [in|out] [every ms]   pictures of the whole step over as one sheet (npm run build:site first; SKIN=nebula)
cd "$(dirname "$0")/../../.."; T=$(mktemp -d); F=scripts/film-over-$$.cjs
sed "s#...require('./solid-parts-out.cjs')}#...require('./solid-parts-out.cjs'),...require('../.claude/handoffs/fix-bike-boarding/parts.cjs')}#; s#if(C.now-from>=next&&#{const k=typeof keloStepOver!=='undefined'\&\&keloStepOver\&\&keloStepOver.dir==='${4:-in}';if(k\&\&!one){one=1;from=C.now;next=0}if(!k){if(one)break;continue}}if(C.now-from>=next\&\&#; s#let from=C.now;#let from=C.now;const OV='${3:-90,1.6,4.5}'.split(',').map(Number);let one=0;#; s#const O=off\[0\]==='clear'?clear(q):off;#const fr=keloStepOver.frame(),w=fr.yaw+keloStepOver.sd*OV[0]*Math.PI/180,O=[Math.sin(w)*OV[2],OV[1],Math.cos(w)*OV[2]];q.o=0;#" scripts/solid-film.cjs > $F
node $F _site $T/p $1 "0,2,4" ${5:-160} 0 400 | cut -c1-200; rm -f $F
N=$(ls $T | wc -l); python3 - "$T" "$2" <<'P'
import sys,glob
from PIL import Image,ImageDraw
f=sorted(glob.glob(sys.argv[1]+'/*.jpg'))[:int(__import__('os').environ.get('MAXP','24'))]; im=[Image.open(x) for x in f]; w,h=im[0].size; c=(int(w*.2),0,int(w*.8),h); im=[i.crop(c).resize((300,int(300*h/(w*.6)))) for i in im]; n=8; H=im[0].size[1]
s=Image.new('RGB',(300*n,H*((len(im)+n-1)//n)))
for i,p in enumerate(im): ImageDraw.Draw(p).text((4,4),str(i),fill=(255,0,0)); s.paste(p,(i%n*300,i//n*H))
s.save(sys.argv[2],quality=85)
P
rm -r $T
