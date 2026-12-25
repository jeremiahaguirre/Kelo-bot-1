import sys,json
for l in open(sys.argv[1]):
  if l[0]!='[': print(l.strip()[:200]); continue
  a,b=json.loads(l)[:2]
  for w in 'DV':
    c,d=a[w],b[w]; g=lambda x,k:(x.get(k,0)) if w=='V' else (round(x.get(k,[0,0])[0]/30,1), round(x.get(k,[0,0])[1]/30))
    z=0 if w=='V' else (0,0); r=[(k,g(c,k),g(d,k)) for k in set(c)|set(d)]; r=[q for q in r if q[1]!=q[2]]
    n=lambda q:q if w=='V' else q[0]
    print('==',w,len(r)); [print('  ',k[:110],p,'>',q) for k,p,q in sorted(r,key=lambda q:-abs(n(q[2])-n(q[1])))[:26]]
