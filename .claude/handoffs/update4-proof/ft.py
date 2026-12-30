# ft.py <folder>: mean of the readings (ours slower +), its error, live against itself beside it
import sys,glob,re,math,collections as C
R=C.defaultdict(list);N=C.defaultdict(list);bad=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.txt')):
    t=open(f).read();w=re.search(r'-(ab|ba|null)-',f).group(1)
    if 'DONE' not in t or 'page errors 0;' not in t: bad.append(f.split('/')[-1])
    for l,a,p,ma,mb in re.findall(r'^(\w+) (\S+): B against A (-?[\d.]+) % .*?mean ([\d.]+) / ([\d.]+)',t,re.M):
        p=float(p);ma=float(ma);mb=float(mb)
        if w=='null': N[l,a].append(p)
        else: R[l,a].append((p if w=='ab' else 100*(1/(1+p/100)-1),(ma,mb) if w=='ab' else (mb,ma)))
def st(v): m=sum(v)/len(v);s=math.sqrt(sum((x-m)**2 for x in v)/max(1,len(v)-1));return m,s,s/math.sqrt(len(v))
print('| level | place | live mean ms | ours mean ms | ours slower % (frame by frame) | +/- error | each reading | live against itself |\n|---|---|---|---|---|---|---|---|')
for k in sorted(R):
    v=[x for x,_ in R[k]];m,s,e=st(v);a=[sum(q[1][i] for q in R[k])/len(v) for i in (0,1)]
    print(f"| {k[0]} | {k[1]} | {a[0]:.1f} | {a[1]:.1f} | {m:+.1f} | {e:.1f} | {' '.join(f'{x:+.1f}' for x in v)} | {' '.join(f'{x:+.1f}' for x in N.get(k,[]))} |")
if bad: print('not whole or page errors:',bad)
