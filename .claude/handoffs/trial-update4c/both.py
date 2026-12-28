# keeps both sides of a notes conflict: theirs first or ours first, lines that are the same once
import sys
first=sys.argv[1]
for p in sys.argv[2:]:
  out=[];m=0;a=[];b=[]
  for l in open(p).read().split('\n'):
    if l.startswith('<<<<<<< '): m=1;a=[];b=[];continue
    if m==1 and l=='=======': m=2;continue
    if m==2 and l.startswith('>>>>>>> '):
      x,y=(b,a) if first=='theirs' else (a,b); out+=x+[q for q in y if not q.strip() or q not in x]; m=0;continue
    (out if m==0 else a if m==1 else b).append(l)
  assert m==0; open(p,'w').write('\n'.join(out))
