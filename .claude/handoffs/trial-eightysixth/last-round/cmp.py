import sys,json
for l in open(sys.argv[1]):
  if l[0]!='[': print(l.strip()[:200]); continue
  a,b=json.loads(l)[:2]
  print('---', {k:(a[k],b[k]) for k in a if k!='C'})
  c,d=a['C'],b['C']; print('  '.join(f'{k} {c.get(k,0)}>{d.get(k,0)}' for k in sorted(set(c)|set(d),key=lambda k:-abs(d.get(k,0)-c.get(k,0))) if abs(d.get(k,0)-c.get(k,0))>=1)); print('   GL all', sum(v for k,v in c.items() if k[0]!='z'), sum(v for k,v in d.items() if k[0]!='z'))
