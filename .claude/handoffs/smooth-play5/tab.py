# tab.py <files>: B (ours) against A (live) in %, sign turned for ba; mean +- standard error, medians, solid
import sys,re,collections,math
D=collections.defaultdict(list)
for f in sys.argv[1:]:
  for l in open(f):
    m=re.match(r'(ab|ba) (\d+) (\w+) (\w+): B against A (-?[\d.]+) %.*?median ([\d.]+) / ([\d.]+) ms, mean ([\d.]+) / ([\d.]+).*?solid.js mean ([\d.]+) / ([\d.]+)(.*)',l)
    if not m: continue
    d,h,lv,ar,v=m.group(1,2,3,4,5); v=float(v); q=[float(m.group(i)) for i in range(6,12)]
    if d=='ba': v=((1/(1+v/100))-1)*100; q=[q[1],q[0],q[3],q[2],q[5],q[4]]
    D[(ar,h,lv)].append((v,q))
for k in sorted(D):
  v=[x[0] for x in D[k]]; n=len(v); m=sum(v)/n; e=math.sqrt(sum((x-m)**2 for x in v)/max(1,n-1)/n); a=[sum(x[1][i] for x in D[k])/n for i in range(6)]
  print(f"{k[0]:8} {k[1]}h {k[2]:9} {m:+5.1f} % (+-{e:.1f}, n{n}: {' '.join('%+.1f'%x for x in v)})  median {a[0]:.2f}>{a[1]:.2f} mean {a[2]:.2f}>{a[3]:.2f} solid {a[4]:.2f}>{a[5]:.2f}")
