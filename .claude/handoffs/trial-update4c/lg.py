import json,sys
R=json.load(open(sys.argv[1]+'/results.json'))
for k,q in R.items():
  for s,r in q.items():
    print('##',k,s,r['r'][:150],r['s'],r.get('errs'))
    a,b=(float(sys.argv[2]),float(sys.argv[3])) if len(sys.argv)>3 else (0,1e9)
    for l in r.get('lg',[]):
      if a<=float(l.split()[0])<=b: print(l[:int(sys.argv[4]) if len(sys.argv)>4 else 230])
