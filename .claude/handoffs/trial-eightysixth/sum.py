import re,sys
from collections import defaultdict
D=defaultdict(list)
for l in open(sys.argv[1]):
  m=re.match(r'(\S+) sign (-?1) high (\S+): B against A (-?[\d.]+).*?median ([\d.]+) / ([\d.]+).*?solid.js mean ([\d.]+) / ([\d.]+).*?draws (\d+) / (\d+), triangles (\w+) / (\w+)',l)
  if not m: print('?',l[:200]); continue
  s=int(m[2]); a,b=(5,6) if s>0 else (6,5)
  D[m[3],m[1]].append((float(m[b])/float(m[a])*100-100,float(m[b])-float(m[a]),m[8 if s>0 else 7],m[10 if s>0 else 9],m[12 if s>0 else 11]))
for k,v in D.items(): x=sorted(q[0] for q in v); print(*k,'median %.1f %%'%((x[(len(x)-1)//2]+x[len(x)//2])/2),['%.1f'%q[0] for q in v],'ms %.2f'%(sum(q[1] for q in v)/len(v)),'solid',v[0][2],'draws',v[0][3],'tris',v[0][4])
