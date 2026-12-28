# put.py tag cabs...: the fitted keys of these machines alone into js/kelo-cab.js KELO_BOW; hips never lower on the ground
import json,sys,re
S='/tmp/claude-0/s/631783120724/scratchpad/o/bow/';p='/home/user/Kelo-bot-1/js/kelo-cab.js';s=open(p).read();tag=sys.argv[1]
def side(f):
  K=json.load(open(f));o=[]
  for w in('in','out'):
    R=[[k[0]]+[0 if abs(x)<.03 else round(x,2) for x in k[1:]] for k in K[w]]
    R[0 if w=='in' else -1][4]=0
    if any(any(k[1:]) for k in R): o.append(w+': '+json.dumps(R))
  return ', '.join(o)
for c in sys.argv[2:]:
  new='  '+c+': { '+side(S+c+'.rest.'+tag)+',\n    big: { '+side(S+c+'.big.'+tag)+' } }'
  a=s.index('const KELO_BOW = {');i=s.index('\n  '+c+': {',a)+1;m=re.search(r',?\n(  [a-z0-9]+: \{|\};)',s[i+3:]);j=i+3+m.start();s=s[:i]+new+s[j:]
open(p,'w').write(s)
