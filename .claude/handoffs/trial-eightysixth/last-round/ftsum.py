# ftsum.py <ft.txt>: per place the mean of B against A over the rounds, signs put right
import re,sys,collections,math
D=collections.OrderedDict(); err=0
for l in open(sys.argv[1]):
  m=re.match(r'(\S+) sign (-?1) (h\d+-\w+) (\w+): B against A (-?[\d.]+) %.*?median ([\d.]+) / ([\d.]+)',l)
  if m:
    w,s,k,a,p,x,y=m.groups(); s=int(s); D.setdefault((k,a),{}).setdefault(w,[]).append((s*float(p),float(x if s<0 else y),float(y if s<0 else x)))
  elif 'rror' in l and not re.search(r'page errors 0;',l): err+=1; print('!!',l[:200])
for k,v in D.items(): print(*k,' | '.join(f"{w}: {sum(q[0] for q in r)/len(r):+.1f} % ({', '.join('%+.1f'%q[0] for q in r)}) median {sum(q[1] for q in r)/len(r):.2f} vs live {sum(q[2] for q in r)/len(r):.2f} ms" for w,r in v.items()))
print('error lines',err)
