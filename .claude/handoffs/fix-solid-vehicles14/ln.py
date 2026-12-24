import json,sys
for f in sys.argv[1:]:
  d=json.load(open(f+'.json'))[0]; print('==',f,d.get('fail'),d['errors'][:2],'hits',sum(h['s'] for h in d['hits'] if h.get('vehicle')))
  for l in d['log'][1:]:
    a,_,b=l['end'].partition(' LONG '); print(l['s'],l['what'],a[:230])
    for q in b.split(' ;; ')[:60]: 
      if q: print('     ',q[:150])
